'use strict';

// Apuração automática do The Game Awards (v60), com uma Wikipédia de mentira.
//   node test/game-awards.js
// Nunca vai à internet nem toca no .env / data/ reais.

const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { CATEGORIES } = require('../lib/game-awards');
const { readWinners } = require('../lib/game-awards-results');

const WIKI_NAMES = {
  goty: '[[The Game Award for Game of the Year|Game of the Year]]', direcao: 'Best Game Direction', narrativa: 'Best Narrative', arte: 'Best Art Direction',
  trilha: 'Best Score and Music}}{{efn|Com [[Spotify]]<ref name="x"/>', audio: 'Best Audio Design', atuacao: 'Best Performance', acessibilidade: 'Innovation in Accessibility',
  impacto: 'Games for Impact', continuo: 'Best Ongoing Game', comunidade: 'Best Community Support', indie: 'Best Independent Game', 'indie-estreia': 'Best Debut Indie Game',
  mobile: 'Best Mobile Game', vr: 'Best VR&nbsp;/ AR Game', acao: 'Best Action Game', 'acao-aventura': 'Best Action&nbsp;/ Adventure Game', rpg: 'Best Role Playing Game',
  luta: 'Best Fighting Game', familia: 'Best Family Game', 'sim-estrategia': 'Best Sim&nbsp;/ Strategy Game', 'esporte-corrida': 'Best Sports&nbsp;/ Racing Game',
  multiplayer: 'Best Multiplayer Game', adaptacao: 'Best Adaptation{{efn|Baseado em jogo<ref name="y"/>}}', 'criacao-usuario': 'Best User Creation',
  'criador-conteudo': 'Content Creator of the Year', 'esports-atleta': 'Best Esports Athlete', 'esports-jogo': 'Best Esports Game', 'esports-equipe': 'Best Esports Team', 'mais-aguardado': 'Most Anticipated Game',
};
function wiki(winners) { // { id: índice | [índices] }
  let t = '=== Awards ===\n{| class=wikitable\n';
  for (let i = 0; i < CATEGORIES.length; i += 2) {
    const pair = CATEGORIES.slice(i, i + 2);
    t += '|-\n';
    for (const c of pair) t += `! style="background:#eedd82" | {{color|black|${WIKI_NAMES[c.id]}}}\n`;
    t += '|-\n';
    for (const c of pair) {
      t += '| valign="top" |\n';
      const w = [].concat(winners[c.id] === undefined ? [] : winners[c.id]);
      const line = (n) => n.includes(' — ') ? `[[${n.split(' — ')[0]}]] as Alguém – ''[[${n.split(' — ')[1]}]]''` : `''[[X|${n.replace(/ \(([^)]*)\)$/, "]]'' <small>(''$1''{{--)}}</small>")}${/\)$/.test(n) ? '' : "]]''"} – [[Estúdio]]`;
      c.nominees.forEach((n, k) => { if (w.includes(k)) t += `* '''${line(n)}'''{{double-dagger}}\n`; });
      c.nominees.forEach((n, k) => { if (!w.includes(k)) t += `** ${line(n)}\n`; });
    }
  }
  return `${t}|}\n`;
}

let passed = 0; let failed = 0;
const check = (n, c, x) => { if (c) { passed += 1; console.log(`  ok  ${n}`); } else { failed += 1; console.log(`FAIL  ${n}`, x === undefined ? '' : JSON.stringify(x)); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const allAt = (f) => Object.fromEntries(CATEGORIES.map((c, i) => [c.id, f(c, i)]));

(async () => {
  console.log('# leitura da página');
  const truth = allAt((c, i) => i % c.nominees.length);
  let r = readWinners(wiki(truth), CATEGORIES);
  check('acha os 30 vencedores certos', JSON.stringify(Object.entries(r.results).sort()) === JSON.stringify(Object.entries(truth).sort()), r);
  r = readWinners(wiki({ ...truth, goty: [0, 1] }), CATEGORIES);
  check('dois vencedores na mesma categoria: não chuta', r.results.goty === undefined && r.problems.includes('goty'));
  check('página vazia ou estranha não quebra', Object.keys(readWinners(undefined, CATEGORIES).results).length === 0 && Object.keys(readWinners('{| ! || |}', CATEGORIES).results).length === 0);

  let page = wiki({}); let hits = 0; let down = false;
  const fake = http.createServer((req, res) => { hits += 1; if (down) { res.statusCode = 503; res.end('x'); return; } res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ parse: { revid: 1, wikitext: page } })); });
  await new Promise((ok) => fake.listen(0, '127.0.0.1', ok));

  function boot(dir, extra = {}) {
    const port = 4900 + Math.floor(Math.random() * 600);
    const slug = 'game-awards-slug-0123456789abcdef';
    const base = `http://127.0.0.1:${port}/c/${slug}`;
    const proc = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
      cwd: dir, stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, PORT: String(port), ROOM_SLUG: slug, DATA_DIR: dir, COOKIE_INSECURE: '1', VAULT_OWNER: 'Juan', GAME_AWARDS_URL: `http://127.0.0.1:${fake.address().port}/`, GAME_AWARDS_START_AT: '1', GAME_AWARDS_EARLIEST_FINAL: '1', GAME_AWARDS_POLL_MS: '150', GAME_AWARDS_CONFIRM_MS: '700', ...extra },
    });
    const s = { proc, err: '', cookie: '' };
    proc.stderr.on('data', (d) => { s.err += d; });
    s.up = new Promise((ok) => proc.stdout.on('data', (d) => { if (String(d).includes('rodando')) ok(); }));
    s.call = async (m, p, body) => {
      const res = await fetch(base + p, { method: m, headers: { 'Content-Type': 'application/json', Cookie: s.cookie }, body: body ? JSON.stringify(body) : undefined });
      const sc = res.headers.get('set-cookie'); if (sc) s.cookie = sc.split(';')[0];
      let json = null; try { json = await res.json(); } catch (e) { /* sem corpo */ }
      return { status: res.status, json };
    };
    s.login = () => s.call('POST', '/api/login', { code: 'codigo' });
    s.all = async () => ((await s.call('GET', '/api/messages?limit=200')).json.messages || []).filter((x) => x.kind === 'game-awards');
    s.card = async () => (await s.all()).filter((x) => !x.breakdown);
    s.breakdown = async () => (await s.all()).filter((x) => x.breakdown);
    s.stream = async () => { // SSE de quem está com a conversa aberta
      s.events = []; const ac = new AbortController(); s.stop = () => ac.abort();
      const res = await fetch(`${base}/api/stream?name=Teo`, { headers: { Cookie: s.cookie }, signal: ac.signal });
      (async () => { try { for await (const ch of res.body) s.events.push(Buffer.from(ch).toString()); } catch (e) { /* fechado */ } })();
    };
    s.kill = () => new Promise((ok) => { if (s.stop) s.stop(); proc.once('exit', ok); proc.kill(); });
    return s;
  }
  // votos direto no servidor exigem votação aberta: depois do show, o teste grava pelo store
  const { Store } = require('../lib/store');
  async function seedVotes(dir, votes) {
    const st = new Store(dir); const out = await st.unlock('codigo');
    const key = out.key || out; const data = JSON.parse(require('../lib/crypto').decryptBuffer(key, fs.readFileSync(st.storePath)).toString('utf8'));
    data.gameAwards = { votes: votes.flatMap(([name, pick]) => CATEGORIES.map((c, i) => ({ name, categoryId: c.id, nomineeIndex: pick(c, i), ts: 1 }))), results: {} };
    st.persist(key, data);
  }
  const right = (c) => truth[c.id]; const wrong = (c) => (truth[c.id] + 1) % c.nominees.length;
  const mk = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pc-ga-'));
  const dirs = [];

  console.log('# conversa aberta durante o show');
  let dir = mk(); dirs.push(dir);
  await seedVotes(dir, [['Juan', (c, i) => (i < 10 ? right(c) : wrong(c))], ['Teo', (c, i) => (i >= 8 && i < 25 ? right(c) : wrong(c))]]);
  let s = boot(dir); await s.up; await s.login(); await s.stream();
  const { goty, ...noGoty } = truth;
  page = wiki(noGoty); await sleep(1500);
  check('consulta a página', hits > 2, hits);
  check('sem Jogo do Ano, não anuncia nada', (await s.card()).length === 0);
  let st = (await s.call('GET', '/api/game-awards?name=Teo')).json;
  check('nem entrega parcial no painel', st.decided === 0, st.decided);
  page = wiki({ ...truth, goty: 3 }); await sleep(400); page = wiki(truth); await sleep(500);
  check('edição falsa rápida não conta', (await s.card()).length === 0);
  down = true; await sleep(300); down = false;
  await sleep(1400);
  let cards = await s.card();
  check('anuncia sozinho, uma vez só', cards.length === 1, cards.length);
  check('diz quem ganhou a aposta', cards[0] && cards[0].title === 'Teo ganhou a aposta!', cards[0]);
  check('com o placar certo', cards[0] && cards[0].items[0] === 'Placar: Teo 17 x Juan 10 (30 categorias).', cards[0] && cards[0].items);
  check('com o Jogo do Ano', cards[0] && cards[0].items[1] === `Jogo do Ano: ${CATEGORIES[0].nominees[truth.goty]} (Juan acertou).`, cards[0] && cards[0].items);
  check('e quantas os dois acertaram', cards[0] && /^Os dois acertaram em 2, ninguém acertou em 5\.$/.test(cards[0].items[2]), cards[0] && cards[0].items);
  check('chegou na hora pra quem estava com a conversa aberta', s.events.join('').includes('ganhou a aposta'));
  {
    const bd = await s.breakdown();
    const all = await s.all();
    check('v62: sai também o "quem votou em quê", uma vez só', bd.length === 1, bd.length);
    check('v62: logo depois do cartão da apuração', all.length === 2 && all[1].breakdown === true, all.map((x) => x.title));
    check('v62: título diz quem fez mais pontos', bd[0] && bd[0].title === 'Quem votou em quê — Teo fez mais pontos', bd[0] && bd[0].title);
    check('v62: placar em pontos com medalha', bd[0] && bd[0].items[0] === '🥇 Teo: 17 pontos  ·  🥈 Juan: 10 pontos', bd[0] && bd[0].items[0]);
    check('v62: uma linha por categoria com o palpite de cada um', bd[0] && bd[0].items.length === 31 && bd[0].items[1].startsWith(`Jogo do Ano: ${CATEGORIES[0].nominees[truth.goty]} — `) && /Juan ✅/.test(bd[0].items[1]) && /Teo (❌ \(|não votou)/.test(bd[0].items[1]), bd[0] && bd[0].items.slice(0, 3));
  }
  st = (await s.call('GET', '/api/game-awards?name=Juan')).json;
  check('painel com as 30 decididas e os dois palpites', st.decided === 30 && st.revealed.goty && Object.keys(st.revealed.goty).length === 2);
  await s.kill();
  if (s.err.trim()) check('servidor sem erro', false, s.err.slice(0, 300));
  s = boot(dir); await s.up; await s.login(); await sleep(600);
  check('reiniciar não repete o anúncio', (await s.card()).length === 1);
  await s.kill();

  console.log('# servidor reiniciado, ninguém logado quando o show acaba');
  dir = mk(); dirs.push(dir);
  await seedVotes(dir, [['Juan', right], ['Teo', right]]);
  s = boot(dir); await s.up; await sleep(1600);
  check('guarda o resultado em arquivo', fs.existsSync(path.join(dir, 'game-awards-results.json')));
  await s.login(); cards = await s.card();
  check('anuncia no primeiro acesso; empate', cards.length === 1 && cards[0].title === 'Deu empate entre Juan e Teo!', cards);
  await s.kill();

  console.log('# categoria que a página não resolve');
  dir = mk(); dirs.push(dir);
  await seedVotes(dir, [['Juan', right], ['Teo', wrong]]);
  page = wiki({ ...truth, vr: [0, 1] });
  s = boot(dir, { GAME_AWARDS_PARTIAL_MS: '900' }); await s.up; await s.login(); await sleep(1200);
  check('espera antes de desistir dela', (await s.card()).length === 0);
  await sleep(1300); cards = await s.card();
  check('fecha sem ela e avisa qual faltou', cards.length === 1 && cards[0].items.some((x) => x === 'Sem resultado confirmado, fora da conta: Melhor Jogo de RV/RA.') && cards[0].items[0].includes('29 categorias'), cards);
  await s.kill();

  console.log('# antes da hora e marcação na mão');
  dir = mk(); dirs.push(dir); page = wiki(truth);
  await seedVotes(dir, [['Juan', wrong], ['Teo', right]]);
  s = boot(dir, { GAME_AWARDS_EARLIEST_FINAL: String(Date.now() + 3600e3) }); await s.up; await s.login(); await sleep(1500);
  check('antes da hora mínima, nada', (await s.card()).length === 0);
  for (const c of CATEGORIES) r = await s.call('POST', '/api/game-awards/result', { name: 'Juan', categoryId: c.id, nomineeIndex: truth[c.id] });
  cards = await s.card();
  check('dono marcou todas na mão: anuncia também', cards.length === 1 && cards[0].title === 'Teo ganhou a aposta!', cards);
  await s.kill();

  fake.close();
  for (const d of dirs) fs.rmSync(d, { recursive: true, force: true });
  console.log(`\n${passed} ok, ${failed} falharam`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
