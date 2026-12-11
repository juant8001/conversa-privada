'use strict';

// Novidades de cada versão (v54; lista em lib/changelog.json desde a v62).
// Toda vez que aparece uma versão nova no topo da lista, a primeira leitura
// da conversa faz surgir um cartão "Atualização do sistema" no chat (uma
// mensagem do tipo "system", ver announceChangelog em server.js). Só na
// conversa a dois - o portal do Hermes nunca recebe isso.
//
// Para lançar uma versão nova: ponha a entrada dela NO TOPO de
// lib/changelog.json, com `version` diferente de todas as outras. Escreva
// pra quem usa o chat, não pra quem programa.
//
// O arquivo é relido sempre que muda (sem cache do require), então uma
// versão só de front-end também ganha cartão sem reiniciar o servidor nem
// deslogar ninguém - o auto-deploy não reinicia por causa deste arquivo.
//
// Só nos testes: CHANGELOG_JSON aponta pra um arquivo que substitui esta lista.

const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'changelog.json');
let cache = { mtimeMs: -1, list: [] };

function readList(file) {
  const list = JSON.parse(fs.readFileSync(file, 'utf8'));
  return Array.isArray(list) ? list : null;
}

function loadChangelog() {
  const override = process.env.CHANGELOG_JSON;
  if (override) {
    try {
      const list = readList(override);
      if (list) return list;
    } catch (e) {
      // arquivo de teste ruim: cai na lista de verdade
    }
  }
  try {
    const { mtimeMs } = fs.statSync(FILE);
    if (mtimeMs !== cache.mtimeMs) {
      const list = readList(FILE);
      if (list) cache = { mtimeMs, list };
    }
  } catch (e) {
    // JSON quebrado no meio de uma cópia: fica com a última lista boa
  }
  return cache.list;
}

module.exports = { loadChangelog };
