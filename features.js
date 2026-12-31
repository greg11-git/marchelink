'use strict';
const sharp = require('sharp');

function createFeatures(sqlite) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS product_photos (product_id TEXT PRIMARY KEY, mime TEXT NOT NULL, image BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS promo_codes (code TEXT PRIMARY KEY, percent INTEGER NOT NULL, max_uses INTEGER NOT NULL, used INTEGER NOT NULL DEFAULT 0, expires_at TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1);
  `);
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
    }
  };
}
module.exports = { createFeatures };
