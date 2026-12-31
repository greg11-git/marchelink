'use strict';
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32(bytes) {
  let buffer = 0, bits = 0, result = '';
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) { bits -= 5; result += alphabet[(buffer >>> bits) & 31]; }
  }
  if (bits) result += alphabet[(buffer << (5 - bits)) & 31];
  return result;
}
function totp(bytes, step) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = crypto.createHmac('sha1', bytes).update(counter).digest();
  const offset = hash[19] & 15;
  return String((hash.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, '0');
}
function createAuthenticator(sqlite, databasePath) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS totp_accounts (user_id TEXT PRIMARY KEY, encrypted_secret TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 0, last_step INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS totp_challenges (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS totp_challenges_expiry ON totp_challenges(expires);
  `);
  const keyPath = path.join(path.dirname(databasePath), '.totp-encryption-key');
  let key;
  function encryptionKey() {
    if (key) return key;
    try { fs.writeFileSync(keyPath, crypto.randomBytes(32), { flag: 'wx', mode: 0o600 }); }
    catch (error) { if (error.code !== 'EEXIST') throw error; }
    key = fs.readFileSync(keyPath);
    if (key.length !== 32) throw new Error('Clé locale de codes invalide.');
    return key;
  }
  function encrypt(secret) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
    const bytes = Buffer.concat([cipher.update(secret), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString('base64');
  }
  function decrypt(value) {
    const bytes = Buffer.from(value, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey(), bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]);
  }
  const hash = value => crypto.createHash('sha256').update(value).digest('hex');
  const find = sqlite.prepare('SELECT encrypted_secret,enabled,last_step FROM totp_accounts WHERE user_id=?');
  function verify(userId, code, pending = false) {
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return false;
    const row = find.get(userId);
    if (!row || Boolean(row.enabled) === pending) return false;
    let secret;
    try { secret = decrypt(row.encrypted_secret); } catch { return false; }
    const current = Math.floor(Date.now() / 30000);
    for (const step of [current - 1, current, current + 1]) {
      if (step <= row.last_step) continue;
      const expected = Buffer.from(totp(secret, step));
      if (crypto.timingSafeEqual(expected, Buffer.from(code))) {
        return sqlite.prepare('UPDATE totp_accounts SET enabled=1,last_step=? WHERE user_id=? AND last_step<?').run(step, userId, step).changes === 1;
      }
    }
    return false;
  }
  return {
    enabled(userId) { return find.get(userId)?.enabled === 1; },
    begin(userId, email) {
      const secret = crypto.randomBytes(20);
      sqlite.prepare('INSERT INTO totp_accounts(user_id,encrypted_secret,enabled,last_step) VALUES(?,?,0,0) ON CONFLICT(user_id) DO UPDATE SET encrypted_secret=excluded.encrypted_secret,enabled=0,last_step=0').run(userId, encrypt(secret));
      const label = encodeURIComponent('Marchélink:' + email);
      const uri = `otpauth://totp/${label}?secret=${base32(secret)}&issuer=March%C3%A9link&algorithm=SHA1&digits=6&period=30`;
      return { secret: base32(secret), uri };
    },
    confirm(userId, code) { return verify(userId, code, true); },
    disable(userId) { sqlite.prepare('DELETE FROM totp_accounts WHERE user_id=?').run(userId); sqlite.prepare('DELETE FROM totp_challenges WHERE user_id=?').run(userId); },
    challenge(userId) {
      sqlite.prepare('DELETE FROM totp_challenges WHERE user_id=? OR expires<?').run(userId, Date.now());
      const token = crypto.randomBytes(32).toString('base64url');
      sqlite.prepare('INSERT INTO totp_challenges(token_hash,user_id,expires) VALUES(?,?,?)').run(hash(token), userId, Date.now() + 5 * 60000);
      return token;
    },
    complete(token, code) {
      if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
      const fingerprint = hash(token);
      const row = sqlite.prepare('SELECT user_id,expires,attempts FROM totp_challenges WHERE token_hash=?').get(fingerprint);
      if (!row || row.expires <= Date.now() || row.attempts >= 5) return null;
      sqlite.prepare('UPDATE totp_challenges SET attempts=attempts+1 WHERE token_hash=?').run(fingerprint);
      if (!verify(row.user_id, code)) return null;
      sqlite.prepare('DELETE FROM totp_challenges WHERE token_hash=?').run(fingerprint);
      return row.user_id;
    },
    codeForTest: totp
  };
}
module.exports = { createAuthenticator, totp };
