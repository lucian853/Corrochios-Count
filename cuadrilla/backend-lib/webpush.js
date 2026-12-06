/* ===== web push engine v2 (no BigInt — Apps Script's V8 lacks it) =====
 * RFC 8292 VAPID (ES256) + RFC 8291/8188 aes128gcm.
 * P-256 math comes from the bundled `elliptic` library (WPLIB, pure JS);
 * SHA-256/HMAC come from its hash.js; AES-128-GCM is hand-rolled with
 * 32-bit-word GHASH. Tested in Node against the official RFC 8291 vector.
 */

/* ---- bytes + base64url ---- */
function wpU8(arr) { return (arr instanceof Uint8Array) ? arr : new Uint8Array(arr); }
function wpCat() { let n = 0; for (const a of arguments) n += a.length; const o = new Uint8Array(n); let i = 0; for (const a of arguments) { o.set(a, i); i += a.length; } return o; }
function wpStr(s) { const o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i) & 255; return o; }
const WP_B64C = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function wpB64u(u8) {
  let s = ""; for (let i = 0; i < u8.length; i += 3) {
    const a = u8[i], b = i + 1 < u8.length ? u8[i + 1] : -1, c = i + 2 < u8.length ? u8[i + 2] : -1;
    s += WP_B64C[a >> 2] + WP_B64C[((a & 3) << 4) | (b < 0 ? 0 : b >> 4)];
    if (b >= 0) s += WP_B64C[((b & 15) << 2) | (c < 0 ? 0 : c >> 6)];
    if (c >= 0) s += WP_B64C[c & 63];
  } return s;
}
function wpB64d(s) {
  s = s.replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  const idx = {}; for (let i = 0; i < 64; i++) idx[WP_B64C[i]] = i;
  const out = [];
  for (let i = 0; i < s.length; i += 4) {
    const a = idx[s[i]], b = idx[s[i + 1]], c = s[i + 2] !== undefined ? idx[s[i + 2]] : -1, d = s[i + 3] !== undefined ? idx[s[i + 3]] : -1;
    out.push((a << 2) | (b >> 4));
    if (c >= 0) out.push(((b & 15) << 4) | (c >> 2));
    if (d >= 0) out.push(((c & 3) << 6) | d);
  } return new Uint8Array(out);
}

/* ---- SHA-256 / HMAC via the bundle's hash.js ---- */
function WP_SHA256(b) { return new Uint8Array(WPLIB.hash.sha256().update(Array.prototype.slice.call(wpU8(b))).digest()); }
function WP_HMAC(k, b) { return new Uint8Array(WPLIB.hash.hmac(WPLIB.hash.sha256, Array.prototype.slice.call(wpU8(k))).update(Array.prototype.slice.call(wpU8(b))).digest()); }

/* ---- HKDF-SHA256 ---- */
function wpHkdf(salt, ikm, info, len) {
  const prk = WP_HMAC(salt, ikm);
  const t = WP_HMAC(prk, wpCat(info, new Uint8Array([1])));
  return t.slice(0, len);
}

/* ---- P-256 via elliptic (WPLIB) ---- */
function wpEcPub(privBytes) { // 65-byte uncompressed public key
  const key = WPLIB.ec.keyFromPrivate(Array.prototype.slice.call(wpU8(privBytes)));
  return new Uint8Array(key.getPublic().encode('array', false));
}
function wpEcdsaSignRaw(privBytes, msgBytes) { // raw r||s, 64 bytes; RFC 6979 deterministic
  const h = WP_SHA256(msgBytes);
  const key = WPLIB.ec.keyFromPrivate(Array.prototype.slice.call(wpU8(privBytes)));
  const sig = key.sign(Array.prototype.slice.call(h), { canonical: true });
  return wpCat(new Uint8Array(sig.r.toArray('be', 32)), new Uint8Array(sig.s.toArray('be', 32)));
}
function wpEcdh(privBytes, peerPub65) { // 32-byte shared X coordinate
  const key = WPLIB.ec.keyFromPrivate(Array.prototype.slice.call(wpU8(privBytes)));
  const pt = WPLIB.ec.curve.decodePoint(Array.prototype.slice.call(wpU8(peerPub65)));
  if (!WPLIB.ec.curve.validate(pt)) throw new Error("point not on curve");
  return new Uint8Array(key.derive(pt).toArray('be', 32));
}
function wpEcScalar(randBytes) { // random bytes -> valid private scalar, 32 bytes
  const n1 = WPLIB.ec.n.subn(1);
  const bn = new WPLIB.BN(Array.prototype.slice.call(wpU8(randBytes))).umod(n1).addn(1);
  return new Uint8Array(bn.toArray('be', 32));
}

/* ---- AES-128 core ---- */
const WP_SBOX = (function () {
  const s = new Uint8Array(256), inv = new Uint8Array(256);
  let p = 1, q = 1;
  do {
    p = (p ^ (p << 1) ^ (p & 0x80 ? 0x1b : 0)) & 255;
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 0x80) q ^= 0x09; q &= 255;
    const v = (q ^ ((q << 1) | (q >> 7)) ^ ((q << 2) | (q >> 6)) ^ ((q << 3) | (q >> 5)) ^ ((q << 4) | (q >> 4)) ^ 0x63) & 255;
    s[p] = v; inv[v] = p;
  } while (p !== 1);
  s[0] = 0x63;
  return s;
})();
function wpAesExpand(key) { // 16-byte key -> 176-byte schedule
  const w = new Uint8Array(176); w.set(key);
  let rcon = 1;
  for (let i = 16; i < 176; i += 4) {
    let t = [w[i - 4], w[i - 3], w[i - 2], w[i - 1]];
    if (i % 16 === 0) {
      t = [WP_SBOX[t[1]] ^ rcon, WP_SBOX[t[2]], WP_SBOX[t[3]], WP_SBOX[t[0]]];
      rcon = ((rcon << 1) ^ (rcon & 0x80 ? 0x1b : 0)) & 255;
    }
    for (let j = 0; j < 4; j++) w[i + j] = w[i - 16 + j] ^ t[j];
  }
  return w;
}
function wpAesBlock(w, inp) {
  const st = Uint8Array.from(inp);
  const xt = x => ((x << 1) ^ (x & 0x80 ? 0x1b : 0)) & 255;
  for (let j = 0; j < 16; j++) st[j] ^= w[j];
  for (let r = 1; r <= 10; r++) {
    for (let j = 0; j < 16; j++) st[j] = WP_SBOX[st[j]];
    // ShiftRows
    [st[1], st[5], st[9], st[13]] = [st[5], st[9], st[13], st[1]];
    [st[2], st[10]] = [st[10], st[2]]; [st[6], st[14]] = [st[14], st[6]];
    [st[3], st[7], st[11], st[15]] = [st[15], st[3], st[7], st[11]];
    if (r < 10) for (let c = 0; c < 16; c += 4) {
      const a = st[c], b = st[c + 1], cc = st[c + 2], d = st[c + 3];
      st[c] = xt(a) ^ xt(b) ^ b ^ cc ^ d;
      st[c + 1] = a ^ xt(b) ^ xt(cc) ^ cc ^ d;
      st[c + 2] = a ^ b ^ xt(cc) ^ xt(d) ^ d;
      st[c + 3] = xt(a) ^ a ^ b ^ cc ^ xt(d);
    }
    for (let j = 0; j < 16; j++) st[j] ^= w[16 * r + j];
  }
  return st;
}

/* ---- GHASH with 32-bit words (no BigInt) + GCM encrypt ---- */
function wpW4(bytes16) { // 16 bytes -> [w0..w3], w0 most significant, each unsigned 32-bit
  const w = [0, 0, 0, 0];
  for (let i = 0; i < 16; i++) w[i >> 2] = ((w[i >> 2] << 8) | bytes16[i]) >>> 0;
  return w;
}
function wpW4Bytes(w) {
  const o = new Uint8Array(16);
  for (let i = 0; i < 16; i++) o[i] = (w[i >> 2] >>> (8 * (3 - (i & 3)))) & 255;
  return o;
}
function wpGhashMul(X, Y) { // GF(2^128) product, bit-reflected per the GCM spec
  const Z = [0, 0, 0, 0];
  const V = [Y[0], Y[1], Y[2], Y[3]];
  for (let i = 0; i < 128; i++) {
    if ((X[i >> 5] >>> (31 - (i & 31))) & 1) {
      Z[0] = (Z[0] ^ V[0]) >>> 0; Z[1] = (Z[1] ^ V[1]) >>> 0; Z[2] = (Z[2] ^ V[2]) >>> 0; Z[3] = (Z[3] ^ V[3]) >>> 0;
    }
    const lsb = V[3] & 1;
    V[3] = ((V[3] >>> 1) | ((V[2] & 1) << 31)) >>> 0;
    V[2] = ((V[2] >>> 1) | ((V[1] & 1) << 31)) >>> 0;
    V[1] = ((V[1] >>> 1) | ((V[0] & 1) << 31)) >>> 0;
    V[0] = V[0] >>> 1;
    if (lsb) V[0] = (V[0] ^ 0xe1000000) >>> 0;
  }
  return Z;
}
function wpGcmEncrypt(key16, iv12, plain) {
  const w = wpAesExpand(key16);
  const H = wpW4(wpAesBlock(w, new Uint8Array(16)));
  const J0 = wpCat(iv12, new Uint8Array([0, 0, 0, 1]));
  const C = new Uint8Array(plain.length);
  const ctr = Uint8Array.from(J0);
  const inc = () => { for (let j = 15; j >= 12; j--) { ctr[j] = (ctr[j] + 1) & 255; if (ctr[j]) break; } };
  for (let i = 0; i < plain.length; i += 16) {
    inc();
    const ks = wpAesBlock(w, ctr);
    for (let j = 0; j < 16 && i + j < plain.length; j++) C[i + j] = plain[i + j] ^ ks[j];
  }
  // GHASH over ciphertext (no AAD) + lengths
  let S = [0, 0, 0, 0];
  for (let i = 0; i < C.length; i += 16) {
    const blk = new Uint8Array(16); blk.set(C.slice(i, i + 16));
    const B = wpW4(blk);
    S = wpGhashMul([(S[0] ^ B[0]) >>> 0, (S[1] ^ B[1]) >>> 0, (S[2] ^ B[2]) >>> 0, (S[3] ^ B[3]) >>> 0], H);
  }
  const bits = C.length * 8; // stays well under 2^53
  const L = [0, 0, Math.floor(bits / 4294967296) >>> 0, bits >>> 0];
  S = wpGhashMul([(S[0] ^ L[0]) >>> 0, (S[1] ^ L[1]) >>> 0, (S[2] ^ L[2]) >>> 0, (S[3] ^ L[3]) >>> 0], H);
  const tagKs = wpAesBlock(w, J0);
  const tag = wpW4Bytes(S).map((b, i) => b ^ tagKs[i]);
  return wpCat(C, tag);
}

/* ---- RFC 8291 payload encryption ---- */
function wpEncryptPayload(uaPubB64, authB64, payloadStr, asPrivBytes, salt16) {
  const uaPubBytes = wpB64d(uaPubB64);
  if (uaPubBytes[0] !== 4 || uaPubBytes.length !== 65) throw new Error("bad public key");
  const auth = wpB64d(authB64);
  const asPubBytes = wpEcPub(asPrivBytes);
  const ecdh = wpEcdh(asPrivBytes, uaPubBytes);
  const keyInfo = wpCat(wpStr("WebPush: info"), new Uint8Array([0]), uaPubBytes, asPubBytes);
  const ikm = wpHkdf(auth, ecdh, keyInfo, 32);
  const cek = wpHkdf(salt16, ikm, wpStr("Content-Encoding: aes128gcm\u0000"), 16);
  const nonce = wpHkdf(salt16, ikm, wpStr("Content-Encoding: nonce\u0000"), 12);
  const padded = wpCat(wpStr(payloadStr), new Uint8Array([2])); // 0x02 = last record
  const ct = wpGcmEncrypt(cek, nonce, padded);
  const header = wpCat(salt16, new Uint8Array([0, 0, 16, 0]), new Uint8Array([65]), asPubBytes); // rs=4096
  return wpCat(header, ct);
}

/* ---- VAPID (RFC 8292) ---- */
function wpVapidAuth(endpoint, vapidPrivB64, vapidPubB64, sub) {
  const aud = endpoint.replace(/^(https:\/\/[^\/]+).*/, "$1");
  const head = wpB64u(wpStr(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = wpB64u(wpStr(JSON.stringify({ aud: aud, exp: Math.floor(WP_NOW() / 1000) + 12 * 3600, sub: sub })));
  const signing = head + "." + claims;
  const sig = wpEcdsaSignRaw(wpB64d(vapidPrivB64), wpStr(signing));
  return "vapid t=" + signing + "." + wpB64u(sig) + ", k=" + vapidPubB64;
}

/* ---- top level: build one push request ---- */
function wpBuildPush(subscription, payloadStr, vapidPrivB64, vapidPubB64, contactSub) {
  const asPriv = wpEcScalar(WP_RANDOM(32));
  const salt = WP_RANDOM(16);
  const body = wpEncryptPayload(subscription.keys.p256dh, subscription.keys.auth, payloadStr, asPriv, salt);
  return {
    url: subscription.endpoint,
    headers: {
      "Authorization": wpVapidAuth(subscription.endpoint, vapidPrivB64, vapidPubB64, contactSub),
      "Content-Encoding": "aes128gcm",
      "TTL": "86400",
      "Urgency": "normal",
    },
    body: body,
  };
}

/* ---- environment bindings ---- */
function wpGas(u8) { const a = []; for (let i = 0; i < u8.length; i++) a.push(u8[i] > 127 ? u8[i] - 256 : u8[i]); return a; }
function WP_RANDOM(n) { // UUIDs as entropy (GAS has no crypto RNG); hashed to mix
  let pool = '';
  const grain = (typeof Utilities !== 'undefined')
    ? function () { return Utilities.getUuid(); }
    : function () { return String(Math.random()) + Date.now(); };
  while (pool.length < n * 4) pool += grain();
  return WP_SHA256(wpStr(pool + Date.now() + Math.random())).slice(0, n);
}
function WP_NOW() { return Date.now(); }
