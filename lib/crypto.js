'use strict';

const crypto = require('crypto');
const fs = require('fs');
const { Transform } = require('stream');
const { promisify } = require('util');

const scryptAsync = promisify(crypto.scrypt);

const SCRYPT_OPTS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const KEY_LEN = 32; // AES-256
const IV_LEN = 12; // GCM standard
const TAG_LEN = 16;

/**
 * Derives a 256-bit key from the access code and a (public) salt.
 * The access code itself is never stored anywhere.
 */
async function deriveKey(code, salt) {
  return scryptAsync(String(code), salt, KEY_LEN, SCRYPT_OPTS);
}

/**
 * AES-256-GCM encrypt. Output layout: [iv(12)][authTag(16)][ciphertext...]
 */
function encryptBuffer(key, plaintextBuf) {
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintextBuf), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]);
}

/**
 * Reverses encryptBuffer. Throws if the key is wrong or the data was tampered with
 * (GCM authentication failure) — this is also how we verify the access code is correct.
 */
function decryptBuffer(key, blob) {
  if (blob.length < IV_LEN + TAG_LEN) throw new Error('corrupt_blob');
  const iv = blob.subarray(0, IV_LEN);
  const tag = blob.subarray(IV_LEN, IV_LEN + TAG_LEN);
  const ciphertext = blob.subarray(IV_LEN + TAG_LEN);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Mesmo formato do encryptBuffer, mas pedaço por pedaço direto pro disco: um
 * vídeo de 2 GB nunca fica inteiro na memória. A tag só existe no fim, então
 * o começo do arquivo é gravado por último.
 */
async function encryptPartsToFile(key, parts, filePath) {
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const fh = await fs.promises.open(filePath, 'w', 0o600);
  try {
    let pos = IV_LEN + TAG_LEN;
    const put = async (buf) => {
      let off = 0;
      while (off < buf.length) {
        const { bytesWritten } = await fh.write(buf, off, buf.length - off, pos);
        off += bytesWritten;
        pos += bytesWritten;
      }
    };
    for await (const part of parts) await put(cipher.update(part));
    await put(cipher.final());
    await fh.write(Buffer.concat([iv, cipher.getAuthTag()]), 0, IV_LEN + TAG_LEN, 0);
    return pos - IV_LEN - TAG_LEN;
  } finally {
    await fh.close();
  }
}

/**
 * Lê só os bytes [start, end] de um arquivo do encryptBuffer. O GCM é AES-CTR
 * com o contador começando em 2, então dá pra entrar em qualquer bloco de 16
 * bytes. Não confere a tag (precisaria ler tudo): use só pra entregar mídia
 * com uma chave que já abriu a conversa.
 */
function decryptRangeStream(key, filePath, start, end) {
  const head = Buffer.alloc(IV_LEN);
  const fd = fs.openSync(filePath, 'r');
  try {
    fs.readSync(fd, head, 0, IV_LEN, 0);
  } finally {
    fs.closeSync(fd);
  }
  const block = Math.floor(start / 16);
  const counter = Buffer.alloc(16);
  head.copy(counter);
  counter.writeUInt32BE(block + 2, 12);
  const ctr = crypto.createDecipheriv('aes-256-ctr', key, counter);
  const base = IV_LEN + TAG_LEN;
  let skip = start - block * 16;
  const trim = new Transform({
    transform(chunk, _enc, cb) {
      const cut = Math.min(skip, chunk.length);
      skip -= cut;
      cb(null, cut ? chunk.subarray(cut) : chunk);
    },
  });
  const file = fs.createReadStream(filePath, { start: base + block * 16, end: base + end, highWaterMark: 1024 * 1024 });
  return [file, ctr, trim];
}

function randomId(bytes = 16) {
  return crypto.randomBytes(bytes).toString('hex');
}

module.exports = {
  deriveKey, encryptBuffer, decryptBuffer, encryptPartsToFile, decryptRangeStream, randomId, KEY_LEN, OVERHEAD: IV_LEN + TAG_LEN,
};
