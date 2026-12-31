'use strict';
const crypto = require('node:crypto');
const sharp = require('sharp');

function createFeatures(sqlite) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS product_photos (product_id TEXT PRIMARY KEY, mime TEXT NOT NULL, image BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS promo_codes (code TEXT PRIMARY KEY, percent INTEGER NOT NULL, max_uses INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, expires_at TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE IF NOT EXISTS email_otps (email TEXT PRIMARY KEY, nonce TEXT NOT NULL, digest TEXT NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0);
  `);
  const digest = value => crypto.createHash('sha256').update(value).digest('hex');
  async function photo(data) {
    if (typeof data !== 'string' || data.length > 1400000) return null;
    const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);
    if (!match) return null;
    const bytes = Buffer.from(match[2], 'base64');
    if (!bytes.length || bytes.length > 1024 * 1024 || bytes.toString('base64') !== match[2]) return null;
    try {
      const picture = sharp(bytes, { failOn: 'warning', limitInputPixels: 20_000_000 });
      const meta = await picture.metadata();
      if (meta.format !== match[1] || !meta.width || !meta.height || meta.width > 6000 || meta.height > 6000 || (meta.pages || 1) !== 1) return null;
      const clean = await picture.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
      return clean.length <= 1024 * 1024 ? { mime: 'image/webp', bytes: clean } : null;
    } catch { return null; }
  }
  return {
    photo,
    savePhoto(productId, image) {
      sqlite.prepare('INSERT INTO product_photos(product_id,mime,image) VALUES(?,?,?) ON CONFLICT(product_id) DO UPDATE SET mime=excluded.mime,image=excluded.image').run(productId, image.mime, image.bytes);
    },
    readPhoto(productId) { return sqlite.prepare('SELECT mime,image FROM product_photos WHERE product_id=?').get(productId); },
    deletePhoto(productId) { sqlite.prepare('DELETE FROM product_photos WHERE product_id=?').run(productId); },
    promos() { return sqlite.prepare('SELECT code,percent,max_uses AS maxUses,used,expires_at AS expiresAt,active FROM promo_codes ORDER BY code').all(); },
    addPromo(code, percent, maxUses, expiresAt) {
      sqlite.prepare('INSERT INTO promo_codes(code,percent,max_uses,expires_at) VALUES(?,?,?,?)').run(code, percent, maxUses, expiresAt);
    },
    promo(code) {
      return sqlite.prepare('SELECT * FROM promo_codes WHERE code=? AND active=1 AND used<max_uses AND expires_at>?').get(code, new Date().toISOString());
    },
    usePromo(code) {
      const result = sqlite.prepare('UPDATE promo_codes SET used=used+1 WHERE code=? AND active=1 AND used<max_uses AND expires_at>?').run(code, new Date().toISOString());
      if (!result.changes) throw new Error('Code promotionnel épuisé.');
    },
    issueOtp(email, code) {
      const nonce = crypto.randomBytes(16).toString('hex');
      sqlite.prepare('INSERT INTO email_otps(email,nonce,digest,expires,attempts) VALUES(?,?,?,?,0) ON CONFLICT(email) DO UPDATE SET nonce=excluded.nonce,digest=excluded.digest,expires=excluded.expires,attempts=0')
        .run(email, nonce, digest(nonce + code), Date.now() + 10 * 60_000);
    },
    consumeOtp(email, code) {
      const row = sqlite.prepare('SELECT * FROM email_otps WHERE email=?').get(email);
      if (!row || row.expires < Date.now() || row.attempts >= 5) return false;
      sqlite.prepare('UPDATE email_otps SET attempts=attempts+1 WHERE email=?').run(email);
      const actual = Buffer.from(digest(row.nonce + code), 'hex');
      const expected = Buffer.from(row.digest, 'hex');
      if (!crypto.timingSafeEqual(actual, expected)) return false;
      sqlite.prepare('DELETE FROM email_otps WHERE email=?').run(email);
      return true;
    }
  };
}
module.exports = { createFeatures };
