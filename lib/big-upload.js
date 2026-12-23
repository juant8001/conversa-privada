'use strict';
// Arquivo grande em pedaços (v70). O túnel da Cloudflare recusa qualquer
// pedido com mais de 100 MB, então o navegador corta o arquivo e manda um
// pedaço por vez; aqui eles ficam esperando, já cifrados com a chave da sala,
// até o POST /api/media juntar tudo. Se a internet cair, só o que falta é
// mandado de novo. Quem está em andamento fica só em memória: um restart
// limpa a pasta e o cliente recomeça.

const fs = require('fs');
const path = require('path');
const { encryptBuffer, decryptBuffer, randomId } = require('./crypto');

const PART_BYTES = 5 * 1024 * 1024;
const IDLE_MS = 6 * 60 * 60 * 1000;
const MAX_OPEN = 8;

class BigUploads {
  constructor(dataDir) {
    this.dir = path.join(dataDir, 'tmp-uploads');
    this.open = new Map();
    fs.rmSync(this.dir, { recursive: true, force: true });
    setInterval(() => this.sweep(), 10 * 60 * 1000).unref();
  }

  sweep() {
    for (const up of [...this.open.values()]) {
      if (Date.now() - up.at > IDLE_MS) this.drop(up);
    }
  }

  // Devolve o envio já aberto pro mesmo clientId (retomada) ou abre um novo.
  // null = já tem envio demais aberto.
  start({ clientId, name, mime, size }) {
    if (clientId) {
      for (const up of this.open.values()) {
        if (up.clientId === clientId && up.size === size) {
          up.at = Date.now();
          return up;
        }
      }
    }
    this.sweep();
    if (this.open.size >= MAX_OPEN) return null;
    const up = {
      id: randomId(16), clientId, name, mime, size,
      count: Math.ceil(size / PART_BYTES), have: new Set(), at: Date.now(),
    };
    fs.mkdirSync(path.join(this.dir, up.id), { recursive: true, mode: 0o700 });
    this.open.set(up.id, up);
    return up;
  }

  get(id) {
    return this.open.get(String(id));
  }

  partLength(up, n) {
    return n === up.count - 1 ? up.size - n * PART_BYTES : PART_BYTES;
  }

  async savePart(up, n, key, buf) {
    const file = path.join(this.dir, up.id, String(n));
    // Nome próprio por tentativa: um reenvio não se mistura com o original.
    const tmp = `${file}.${randomId(4)}.tmp`;
    await fs.promises.writeFile(tmp, encryptBuffer(key, buf), { mode: 0o600 });
    await fs.promises.rename(tmp, file);
    up.have.add(n);
    up.at = Date.now();
  }

  complete(up) {
    return up.have.size === up.count;
  }

  async* parts(up, key) {
    for (let n = 0; n < up.count; n++) {
      up.at = Date.now();
      yield decryptBuffer(key, await fs.promises.readFile(path.join(this.dir, up.id, String(n))));
    }
  }

  drop(up) {
    this.open.delete(up.id);
    fs.rmSync(path.join(this.dir, up.id), { recursive: true, force: true });
  }
}

module.exports = { BigUploads, PART_BYTES };
