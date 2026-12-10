'use strict';

// Enquete de palpites do The Game Awards (v58), só pros dois: cada um vota
// em quem acha que ganha em cada categoria antes do show ao vivo; quando o
// Juan bate o resultado real de uma categoria, os dois palpites daquela
// categoria aparecem (antes disso, cada um só vê o próprio) e o placar
// soma quem acertou mais. Lista de categorias e indicados do TGA 2026
// (anunciados em 17/11/2026, cobertura: thegameawards.com / imprensa
// especializada). O show ao vivo é dia 10/12/2026, Peacock Theater (LA),
// 19h30 ET (~21h30 em Brasília).
const EVENT_NAME = 'The Game Awards 2026';

// Ninguém vota mais em NADA depois desse horário, decidido ou não - sem
// isso, dava pra "palpitar" depois de já ter visto o resultado ao vivo
// rolando. Cada categoria individual também trava assim que o Juan bate o
// resultado dela (antes mesmo desse prazo geral).
const VOTING_DEADLINE = new Date('2026-12-10T21:00:00-03:00').getTime();

// Depois de um tempo o show já é passado há muito - o banner no topo da
// conversa some sozinho (a aba continua acessível pra sempre, só o aviso
// que para de aparecer).
const BANNER_HIDE_AT = VOTING_DEADLINE + 30 * 24 * 60 * 60 * 1000;

// Apuração automática (v60, ver lib/game-awards-results.js): a cerimônia
// principal começa às 22h de Brasília e dura umas 2h30. Antes de 23h30 nenhum
// "fim de show" é aceito, e depois de 3 dias desiste de procurar.
const RESULTS_START_AT = new Date('2026-12-10T22:30:00-03:00').getTime();
const RESULTS_EARLIEST_FINAL = new Date('2026-12-10T23:30:00-03:00').getTime();
const RESULTS_STOP_AT = RESULTS_START_AT + 3 * 24 * 60 * 60 * 1000;
const RESULTS_URL = 'https://en.wikipedia.org/w/api.php?action=parse&page=The_Game_Awards_2026&prop=wikitext%7Crevid&format=json&formatversion=2&redirects=1';

const CATEGORIES = [
  { id: 'goty', name: 'Jogo do Ano', nominees: ['007 First Light', 'CONTROL Resonant', 'Grand Theft Auto VI', 'The Legend of Zelda: Ocarina of Time', 'Phantom Blade Zero', 'Resident Evil Requiem'] },
  { id: 'direcao', name: 'Melhor Direção de Jogo', nominees: ['CONTROL Resonant', 'Grand Theft Auto VI', 'Phantom Blade Zero', 'PRAGMATA', 'Resident Evil Requiem'] },
  { id: 'narrativa', name: 'Melhor Narrativa', nominees: ['007 First Light', 'The Blood of Dawnwalker', 'CONTROL Resonant', 'Grand Theft Auto VI', 'Resident Evil Requiem'] },
  { id: 'arte', name: 'Melhor Direção de Arte', nominees: ['CONTROL Resonant', 'Grand Theft Auto VI', 'MOUSE: P.I. for Hire', 'The Legend of Zelda: Ocarina of Time', 'Phantom Blade Zero'] },
  { id: 'trilha', name: 'Melhor Trilha Sonora', nominees: ['Ace Combat 8: Wings of Theve', 'Grand Theft Auto VI', 'Mixtape', 'The Legend of Zelda: Ocarina of Time', 'Phantom Blade Zero'] },
  { id: 'audio', name: 'Melhor Design de Áudio', nominees: ['Ace Combat 8: Wings of Theve', 'CONTROL Resonant', 'Grand Theft Auto VI', 'Resident Evil Requiem', 'Star Wars: Galactic Racer'] },
  { id: 'atuacao', name: 'Melhor Atuação', nominees: ["Angela Sant'Albano — Resident Evil Requiem", 'Liam McIntyre — Marvel\'s Wolverine', 'Manni L. Perez — Grand Theft Auto VI', 'Patrick Gibson — 007 First Light', 'Rahul Kohli — Saros'] },
  { id: 'acessibilidade', name: 'Inovação em Acessibilidade', nominees: ['Assassin\'s Creed Black Flag Resynced', 'Forza Horizon 6', 'Gears of War: E-Day', 'Marvel\'s Wolverine', 'Rhythm Heaven Groove'] },
  { id: 'impacto', name: 'Jogo de Impacto', nominees: ['Big Walk', 'Cairn', 'Forever Ago', 'Life is Strange: Reunion', "Lily's World XD", 'Mixtape'] },
  { id: 'continuo', name: 'Melhor Jogo Contínuo', nominees: ['ARC Raiders', 'Final Fantasy XIV', 'Fortnite', "No Man's Sky", 'The Witcher 3: Wild Hunt'] },
  { id: 'comunidade', name: 'Melhor Suporte à Comunidade', nominees: ['Crimson Desert', 'Helldivers II', "No Man's Sky", 'The Witcher 3: Wild Hunt', 'Warframe'] },
  { id: 'indie', name: 'Melhor Jogo Independente', nominees: ['Big Walk', 'Cairn', 'Denshattack!', 'Mewgenics', 'Mina the Hollower'] },
  { id: 'indie-estreia', name: 'Melhor Estreia Indie', nominees: ['Dressmaker', 'Esoteric Ebb', 'Orbitals', 'REPLACED', 'Silver Pines'] },
  { id: 'mobile', name: 'Melhor Jogo Mobile', nominees: ['Arknights: Endfield', 'Monster Hunter Outlanders', 'Neverness to Everness', 'Pokemon Champions', 'Where Winds Meet'] },
  { id: 'vr', name: 'Melhor Jogo de RV/RA', nominees: ['Forefront', 'Into the Radius 2', 'Little Nightmares VR: Altered Echoes', 'Teenage Mutant Ninja Turtles: Empire City', 'Thief VR: Legacy of Shadow'] },
  { id: 'acao', name: 'Melhor Jogo de Ação', nominees: ['Ace Combat 8: Wings of Theve', 'Gears of War: E-Day', 'Onimusha: Way of the Sword', 'Phantom Blade Zero', 'Saros'] },
  { id: 'acao-aventura', name: 'Melhor Ação/Aventura', nominees: ['007 First Light', 'CONTROL Resonant', 'Grand Theft Auto VI', 'PRAGMATA', 'Resident Evil Requiem', 'The Legend of Zelda: Ocarina of Time'] },
  { id: 'rpg', name: 'Melhor RPG', nominees: ['The Blood of Dawnwalker', 'Final Fantasy Resonance', "Fire Emblem: Fortune's Weave", 'Monster Hunter Stories 3: Twisted Reflection', 'Trails in the Sky 2nd Chapter'] },
  { id: 'luta', name: 'Melhor Jogo de Luta', nominees: ['2XKO', 'Avatar Legends: The Fighting Game', 'Invincible VS', 'MARVEL Tokon: Fighting Souls', "My Hero Academia: All's Justice"] },
  { id: 'familia', name: 'Melhor Jogo para a Família', nominees: ['Big Walk', 'LEGO Batman: Legacy of the Dark Knight', 'Nintendo Switch Sports Resort', 'Pokemon Pokopia', 'Yoshi and the Mysterious Book'] },
  { id: 'sim-estrategia', name: 'Melhor Simulação/Estratégia', nominees: ['Mewgenics', 'Planet Zoo 2', 'Pokemon Pokopia', 'Slay the Spire 2', 'Star Wars Zero Company'] },
  { id: 'esporte-corrida', name: 'Melhor Esporte/Corrida', nominees: ['EA Sports FC 27', 'Forza Horizon 6', 'Nintendo Switch Sports Resort', 'Screamer', 'Star Wars: Galactic Racer'] },
  { id: 'multiplayer', name: 'Melhor Multiplayer', nominees: ['Big Walk', 'Call of Duty: Modern Warfare 4', 'Gears of War: E-Day', 'Marathon', 'Meccha Chameleon', 'Orbitals'] },
  { id: 'adaptacao', name: 'Melhor Adaptação', nominees: ['Cyberpunk: Edgerunners 2', 'Fallout (temporada 2)', 'Mortal Kombat II', 'Resident Evil', 'The Super Mario Galaxy Movie'] },
  { id: 'criacao-usuario', name: 'Melhor Criação de Usuário', nominees: ['A Dream of Silence: Revamped (Baldur\'s Gate III)', 'Create Aeronautics (Minecraft)', 'Nopixel V (GTA Online)', 'Star Wars Droid Tycoon (Fortnite)', 'TTK (Roblox)'] },
  { id: 'criador-conteudo', name: 'Criador de Conteúdo do Ano', nominees: ['CDawg', 'Cellbit', 'iShowSpeed', 'LilSimsie', 'OhnePixel'] },
  { id: 'esports-atleta', name: 'Melhor Atleta de eSports', nominees: ['Chovy (Gen.G)', 'Donk (Team Spirit)', 'Erde (LOUD)', 'Yatoro (Team Spirit)', 'ZywOo (Team Vitality)'] },
  { id: 'esports-jogo', name: 'Melhor Jogo de eSports', nominees: ['Counter-Strike 2', 'Dota 2', 'League of Legends', 'Mobile Legends: Bang Bang', 'VALORANT'] },
  { id: 'esports-equipe', name: 'Melhor Equipe de eSports', nominees: ['Gen.G (League of Legends)', 'LOUD (VALORANT)', 'Team Falcons (Counter-Strike 2)', 'Team Falcons (Rocket League)', 'Team Spirit (Dota 2)', 'Team Vitality (Counter-Strike 2)'] },
  { id: 'mais-aguardado', name: 'Jogo Mais Aguardado', nominees: ['Fable', 'Final Fantasy VII Revelation', 'God of War Laufey', 'Resident Evil Veronica', 'The Witcher IV'] },
];

module.exports = {
  EVENT_NAME, VOTING_DEADLINE, BANNER_HIDE_AT, CATEGORIES,
  RESULTS_START_AT, RESULTS_EARLIEST_FINAL, RESULTS_STOP_AT, RESULTS_URL,
};
