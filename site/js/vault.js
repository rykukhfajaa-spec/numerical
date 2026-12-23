'use strict';
/* Opens one student's record with the student's ID; tools/build_data.py seals them.
   Written without crypto.subtle, which browsers switch off on plain http pages. */
const Vault = (() => {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
  const START = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const W = new Uint32Array(64);

  // SHA-256 of forty bytes: the eight words of `s`, then a and b.
  function mix(s, a, b) {
    for (let i = 0; i < 8; i++) W[i] = s[i];
    W[8] = a; W[9] = b; W[10] = 0x80000000; W[11] = W[12] = W[13] = W[14] = 0; W[15] = 320;
    for (let i = 16; i < 64; i++) {
      const x = W[i - 15], y = W[i - 2];
      W[i] = W[i - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + W[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10);
    }
    let [A, B, C, D, E, F, G, H] = START;
    for (let i = 0; i < 64; i++) {
      const t = H + ((E >>> 6 | E << 26) ^ (E >>> 11 | E << 21) ^ (E >>> 25 | E << 7)) + (E & F ^ ~E & G) + K[i] + W[i] | 0;
      const u = ((A >>> 2 | A << 30) ^ (A >>> 13 | A << 19) ^ (A >>> 22 | A << 10)) + (A & B ^ A & C ^ B & C) | 0;
      H = G; G = F; F = E; E = D + t | 0; D = C; C = B; B = A; A = t + u | 0;
    }
    return Uint32Array.of(START[0] + A, START[1] + B, START[2] + C, START[3] + D, START[4] + E, START[5] + F, START[6] + G, START[7] + H);
  }

  const bytes = Uint8Array.from(atob(VAULT.sealed), c => c.charCodeAt(0));
  const index = new Map();
  for (let i = 0; i < bytes.length; i += 5 + bytes[i + 4])
    index.set((bytes[i] << 24 | bytes[i + 1] << 16 | bytes[i + 2] << 8 | bytes[i + 3]) >>> 0, i);
  const salt = Uint32Array.from(VAULT.salt.match(/.{8}/g), h => parseInt(h, 16));

  function open(id) { // → { rank, seats: [[sheet, number]], name } or null
    if (!/^\d{7,8}$/.test(id)) return null;
    const c = i => id.charCodeAt(i) || 0, a = c(0) << 24 | c(1) << 16 | c(2) << 8 | c(3), b = c(4) << 24 | c(5) << 16 | c(6) << 8 | c(7);
    let key = salt;
    for (let i = 0; i < VAULT.rounds; i++) key = mix(key, a, b);
    const at = index.get(mix(key, 0, 0xffffffff)[0]);
    if (at === undefined) return null;
    const n = bytes[at + 4], out = new Uint8Array(n);
    for (let i = 0, pad; i < n; i++) {
      if (i % 32 === 0) pad = mix(key, i / 32 + 1, 0xffffffff);
      out[i] = bytes[at + 5 + i] ^ pad[i % 32 >> 2] >>> 24 - i % 4 * 8;
    }
    const seats = [], count = out[2]; let p = 3;
    for (let i = 0; i < count; i++, p += 3) seats.push([out[p] << 8 | out[p + 1], out[p + 2]]);
    const name = []; let word = '';
    const flush = () => { if (word) name.push(word); word = ''; };
    for (; p < n; p++) {
      if (out[p] >= 128) { flush(); name.push(VAULT.words[out[p] - 128]); }
      else if (!out[p]) flush();
      else word += VAULT.letters[out[p] - 1];
    }
    flush();
    return { rank: out[0] << 8 | out[1], seats, name: name.join(' ') };
  }
  return { open };
})();
