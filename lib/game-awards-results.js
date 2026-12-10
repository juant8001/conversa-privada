'use strict';

// Resultado automático do The Game Awards (v60). Lê os vencedores na página
// do evento na Wikipédia (atualizada ao vivo durante a cerimônia), casa com
// as categorias de lib/game-awards.js e, quando o show acaba, entrega tudo de
// uma vez pro server.js apurar a aposta e avisar no chat.
//
// Nada aqui toca a conversa: só informação pública. O que foi apurado fica em
// DATA_DIR/game-awards-results.json, sem cifra de propósito, porque a chave da
// conversa só existe na RAM depois que alguém entra. Assim, se o servidor
// reiniciar no meio da noite, o aviso sai no próximo login.

const fs = require('fs');
const path = require('path');

const DAGGER_RE = /\{\{\s*(?:double[- ]?dagger|ddagger)\s*(?:\|[^}]*)?\}\}|‡/i;

// Nome da categoria na Wikipédia (normalizado) -> id da nossa enquete.
const WIKI_CATEGORY = {
  'game of the year': 'goty',
  'best game direction': 'direcao',
  'best narrative': 'narrativa',
  'best art direction': 'arte',
  'best score and music': 'trilha',
  'best audio design': 'audio',
  'best performance': 'atuacao',
  'innovation in accessibility': 'acessibilidade',
  'games for impact': 'impacto',
  'best ongoing game': 'continuo',
  'best community support': 'comunidade',
  'best independent game': 'indie',
  'best debut indie game': 'indie-estreia',
  'best mobile game': 'mobile',
  'best vr ar game': 'vr',
  'best action game': 'acao',
  'best action adventure game': 'acao-aventura',
  'best role playing game': 'rpg',
  'best fighting game': 'luta',
  'best family game': 'familia',
  'best sim strategy game': 'sim-estrategia',
  'best sports racing game': 'esporte-corrida',
  'best multiplayer game': 'multiplayer',
  'best adaptation': 'adaptacao',
  'best user creation': 'criacao-usuario',
  'content creator of the year': 'criador-conteudo',
  'best esports athlete': 'esports-atleta',
  'best esports game': 'esports-jogo',
  'best esports team': 'esports-equipe',
  'most anticipated game': 'mais-aguardado',
};

// Wikitexto -> texto simples, o bastante pra comparar nomes.
function plain(wikitext) {
  let s = String(wikitext || '');
  s = s.replace(/<!--[\s\S]*?-->/g, ' ');
  s = s.replace(/<ref[^>]*\/>/gi, ' ').replace(/<ref[\s\S]*?<\/ref>/gi, ' ');
  s = s.replace(/\{\{--\)\}\}/g, ')').replace(/\{\{nbs[^}]*\}\}/gi, ' ');
  // Links antes dos modelos: o "|" do link não pode virar separador do modelo.
  s = s.replace(/\[\[(?:[^\][|]*\|)?([^\][|]*)\]\]/g, '$1');
  for (let i = 0; i < 6; i += 1) { // de dentro pra fora
    const before = s;
    s = s.replace(/\{\{\s*(?:efn|refn|small|sfn)\b[^{}]*\}\}/gi, ' ');
    s = s.replace(/\{\{\s*(?:color|ill|nowrap|nobr|lang|sort)\s*\|([^{}]*)\}\}/gi, (_, a) => ` ${a.split('|').join(' ')} `);
    if (s === before) {
      s = s.replace(/\{\{[^{}]*\}\}/g, ' ');
      if (s === before) break;
    }
  }
  return s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/'{2,}/g, '');
}

const ROMAN = { ii: '2', iii: '3', iv: '4', vi: '6', vii: '7', viii: '8' };
function norm(text) {
  return String(text || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
    .split(' ').map((w) => ROMAN[w] || w).join(' ');
}

// Tabelas da seção "Awards": uma linha de cabeçalhos (! ...) e, embaixo, uma
// célula de lista por categoria, na mesma ordem.
function parseAwards(wikitext) {
  const out = []; // [{ name, entries: [{ text, winner }] }]
  let pending = [];
  let cell = -1;
  for (const raw of String(wikitext || '').split('\n')) {
    const line = raw.trim();
    if (line.startsWith('{|') || line.startsWith('|}')) { pending = []; cell = -1; continue; }
    if (line.startsWith('|-')) { if (cell >= 0) { pending = []; cell = -1; } continue; }
    if (line.startsWith('!')) {
      for (const h of line.slice(1).split('!!')) {
        // tira os atributos (style="...", colspan) antes do primeiro "|" solto
        const cat = { name: norm(plain(h.replace(/^\s*(?:[a-z-]+\s*=\s*"[^"]*"\s*)+\|/i, '')).replace(/^\s*black\b/i, '')), entries: [] };
        pending.push(cat);
        out.push(cat);
      }
      continue;
    }
    if (line.startsWith('|')) { cell += 1; continue; }
    if (line.startsWith('*') && cell >= 0 && pending[cell]) {
      pending[cell].entries.push({ text: norm(plain(line.replace(/^\*+/, ''))), winner: DAGGER_RE.test(line) });
    }
  }
  return out;
}

// O que precisa aparecer na linha da Wikipédia pra ser este indicado. O
// "(...)" e o " — ..." da nossa lista só entram se forem precisos pra separar
// dois indicados com o mesmo nome (Team Falcons concorre duas vezes).
function nomineeKeys(nominees) {
  const heads = nominees.map((n) => norm(n.split(' — ')[0].replace(/\s*\([^)]*\)\s*$/, '')));
  return nominees.map((n, i) => {
    const keys = [heads[i]];
    const extra = /\(([^)]*)\)\s*$/.exec(n);
    if (extra && heads.filter((h) => h === heads[i]).length > 1) keys.push(norm(extra[1]));
    return keys;
  });
}

function matchNominee(text, nominees) {
  const padded = ` ${text} `;
  const hits = [];
  nomineeKeys(nominees).forEach((keys, i) => {
    if (keys.every((k) => k && padded.includes(` ${k} `))) hits.push(i);
  });
  return hits.length === 1 ? hits[0] : -1;
}

// { results: { id: índice do indicado }, matched, problems }
function readWinners(wikitext, categories) {
  const results = {};
  const problems = [];
  const seen = new Set();
  for (const block of parseAwards(wikitext)) {
    const id = WIKI_CATEGORY[block.name];
    const cat = id && categories.find((c) => c.id === id);
    if (!cat || seen.has(id)) continue;
    seen.add(id);
    const winners = block.entries.filter((e) => e.winner);
    if (!winners.length) continue;
    // Empate ou nome que não bate: não chuta, fica pra marcar na mão.
    const idx = winners.length === 1 ? matchNominee(winners[0].text, cat.nominees) : -1;
    if (idx < 0) problems.push(id);
    else results[id] = idx;
  }
  return { results, problems, matched: [...seen] };
}

function createWatcher(opts) {
  const {
    categories, file, url, startAt, earliestFinal, stopAt,
    pollMs = 90 * 1000, confirmMs = 4 * 60 * 1000, partialMs = 60 * 60 * 1000,
    onFinal, log = console.log,
  } = opts;
  const since = new Map(); // id -> { idx, at }: desde quando a página diz isso
  let gotyConfirmedAt = 0;
  let timer = null;

  function readFinal() {
    try {
      const j = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!j || !j.final || !j.results) return null;
      const results = {};
      for (const c of categories) {
        const v = j.results[c.id];
        if (Number.isInteger(v) && v >= 0 && v < c.nominees.length) results[c.id] = v;
      }
      return Object.keys(results).length ? { results } : null;
    } catch (e) {
      return null;
    }
  }

  function digest(wikitext, now) {
    const { results } = readWinners(wikitext, categories);
    const confirmed = {};
    for (const c of categories) {
      const idx = results[c.id];
      const prev = since.get(c.id);
      if (idx === undefined) { since.delete(c.id); continue; }
      if (!prev || prev.idx !== idx) since.set(c.id, { idx, at: now });
      if (now - since.get(c.id).at >= confirmMs) confirmed[c.id] = idx;
    }
    if (confirmed.goty === undefined) gotyConfirmedAt = 0;
    else if (!gotyConfirmedAt) gotyConfirmedAt = now;
    // Jogo do Ano é sempre o último prêmio: sem ele, o show não acabou.
    if (!gotyConfirmedAt || now < earliestFinal) return null;
    const n = Object.keys(confirmed).length;
    if (n === categories.length || now - gotyConfirmedAt >= partialMs) return confirmed;
    return null;
  }

  async function tick() {
    timer = null;
    if (readFinal()) { onFinal(); return; }
    if (Date.now() >= stopAt) return;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'conversa-privada/1.0 (https://github.com/juant8001/conversa-privada)' },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = await res.json();
      const final = digest(j && j.parse && j.parse.wikitext, Date.now());
      if (final) {
        const tmp = `${file}.tmp`;
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(tmp, JSON.stringify({ final: true, at: new Date().toISOString(), revid: j.parse.revid, results: final }, null, 2), { mode: 0o600 });
        fs.renameSync(tmp, file);
        log(`Game Awards: resultado fechado (${Object.keys(final).length}/${categories.length} categorias)`);
        onFinal();
        return;
      }
    } catch (e) {
      log(`Game Awards: não consegui ler os vencedores agora (${e.message})`);
    }
    schedule(pollMs);
  }

  function schedule(ms) {
    timer = setTimeout(tick, Math.max(ms, 0));
    timer.unref();
  }

  return {
    start() { if (!timer && Date.now() < stopAt) schedule(startAt - Date.now()); },
    readFinal,
    digest,
  };
}

module.exports = { createWatcher, readWinners, parseAwards, matchNominee };
