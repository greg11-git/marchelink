'use strict';
const crypto = require('node:crypto');
const net = require('node:net');
const path = require('node:path');
const fs = require('node:fs');
const inspector = require('node:inspector');
const { promisify } = require('node:util');

const scrypt = promisify(crypto.scrypt);
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const sessionLifetime = 12 * 60 * 60 * 1000;
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const production = process.env.NODE_ENV === 'production';
const renderHost = production && process.env.RENDER_EXTERNAL_URL ? new URL(process.env.RENDER_EXTERNAL_URL) : null;
const localHosts = new Set(['localhost', '127.0.0.1', '[::1]']);
const cookieName = production ? '__Host-ml_session' : 'ml_session';
const cookieFlags = '; Path=/; HttpOnly; SameSite=Lax' + (production ? '; Secure' : '');
const problem = (status, message) => Object.assign(new Error(message), { status });

function publicOrigin() {
  if (!production) return null;
  const origin = process.env.APP_ORIGIN || renderHost?.origin;
  const url = origin && URL.canParse(origin) ? new URL(origin) : null;
  if (!url || url.protocol !== 'https:' || url.origin !== origin) {
    throw new Error('APP_ORIGIN doit être une origine HTTPS, sans chemin ni barre finale.');
  }
  return url;
}

function configuration() {
  const env = process.env;
  if (env.NODE_ENV !== undefined && !['development', 'test', 'production'].includes(env.NODE_ENV)) throw new Error('NODE_ENV invalide.');
  if (!production && (env.APP_ORIGIN || env.INITIAL_ADMIN_PASSWORD || env.INITIAL_ADMIN_EMAIL)) throw new Error('Les paramètres de production nécessitent NODE_ENV=production.');
  if (production && (inspector.url() || /(?:^|\s)--(?:inspect|debug)(?:-brk|-wait)?(?:=|\s|$)/.test([env.NODE_OPTIONS, ...process.execArgv].join(' ')))) throw new Error('Inspecteur Node interdit en production.');
  if (production && (env.DEBUG || env.NODE_DEBUG)) throw new Error('Désactivez DEBUG et NODE_DEBUG en production.');
  if (production && env.NODE_TLS_REJECT_UNAUTHORIZED === '0') throw new Error('La vérification TLS est requise en production.');
  const host = env.HOST ?? '127.0.0.1';
  if (!['127.0.0.1', 'localhost', '::1'].includes(host) && !(renderHost && host === '0.0.0.0')) throw new Error('Le serveur doit écouter sur la boucle locale ou sur le réseau privé de Render.');
  const port = integer(env.PORT ?? '4175');
  if (!port || port > 65535) throw new Error('PORT invalide.');
  const origin = publicOrigin();
  const configured = env.DATABASE_PATH ?? (production ? 'data/marchelink.production.sqlite' : 'data/marchelink.sqlite');
  if (!configured.trim()) throw new Error('DATABASE_PATH invalide.');
  const database = path.resolve(__dirname, configured);
  const directory = path.dirname(database);
  fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  const resolved = path.join(fs.realpathSync(directory), path.basename(database));
  const relative = path.relative(fs.realpathSync(path.join(__dirname, 'public')), resolved);
  if ((!relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)) ||
      (fs.existsSync(database) && !fs.lstatSync(database).isFile())) throw new Error('Emplacement de base de données refusé.');
  return { host, port, database, origin };
}

function clientAddress(req) {
  const address = req.socket.remoteAddress;
  if (!renderHost && !['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(address)) throw problem(403, 'Connexion refusée.');
  if (!production) return address;
  // The local TLS terminator must overwrite these headers, never append to them.
  if (req.headers['x-forwarded-proto'] !== 'https') throw problem(403, 'Connexion HTTPS requise.');
  const client = renderHost ? (req.headers['cf-connecting-ip'] ?? address) : (req.headers['x-real-ip'] ?? address);
  if (!net.isIP(client)) throw problem(403, 'Adresse réseau invalide.');
  return net.isIPv6(client) ? new URL('http://[' + client + ']').hostname : client;
}

function checkHost(req, configuredOrigin, port) {
  const host = req.headers.host;
  if (production) return host === configuredOrigin.host;
  // Only the loopback demo may use the published fixture accounts.
  return [...localHosts].some(name => host === name + ':' + port || (port === 80 && host === name))
    && ['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
    && !['forwarded', 'x-forwarded-for', 'x-forwarded-host', 'x-forwarded-proto'].some(name => name in req.headers);
}

function securityHeaders(res) {
  res.setHeader('Content-Security-Policy', [
    "default-src 'none'", "script-src 'self'", "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'",
    "base-uri 'none'", "object-src 'none'", "frame-ancestors 'none'", "form-action 'self'"
  ].join('; '));
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('X-Request-ID', crypto.randomUUID());
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (production) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
}

function checkMutationHeaders(req, expectedOrigin) {
  if (req.headers['x-marchelink-request'] !== '1' ||
      req.headers.origin !== expectedOrigin ||
      req.headers['sec-fetch-site'] === 'cross-site') {
    throw problem(403, 'Origine de la requête refusée. Actualisez Marchélink.');
  }
  const type = req.headers['content-type']?.split(';')[0].trim().toLowerCase();
  if (type !== undefined && type !== 'application/json') throw problem(415, 'Seul le format JSON est accepté.');
  const maximum = /^\/api\/products\/[^/]+\/photo$/.test(new URL(req.url, expectedOrigin).pathname) ? 1450000 : 16384;
  if (Number(req.headers['content-length']) > maximum) throw problem(413, 'Requête trop volumineuse.');
}

async function readMutation(req) {
  const maximum = /^\/api\/products\/[^/]+\/photo$/.test(new URL(req.url, 'http://localhost').pathname) ? 1450000 : 16384;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maximum) throw problem(413, 'Requête trop volumineuse.');
    chunks.push(chunk);
  }
  if (!size) return {};
  if (!req.headers['content-type']) throw problem(415, 'Précisez le format JSON.');
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  } catch { /* Report the same error for malformed input and an invalid root. */ }
  throw problem(400, 'Objet JSON invalide.');
}

function integer(value) {
  if (typeof value !== 'number' && !(typeof value === 'string' && /^\d{1,16}$/.test(value))) return NaN;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
}
function onlyFields(object, allowed) {
  if (Object.keys(object).some(key => !allowed.includes(key))) throw problem(400, 'Champ non accepté pour cette opération.');
}

// Validate all submitted fields before mutating any in-memory entity.
const sizes = {
  name: 90, company: 100, businessType: 80, country: 60, phone: 30, location: 100,
  email: 254, password: 256, currentPassword: 256, role: 16, currency: 3, token: 43, id: 80, courierId: 80, code: 32, otp: 6, image: 1400000, expiresAt: 30,
  category: 60, unit: 24, emoji: 8, accent: 20, description: 1000, productId: 80,
  orderId: 80, offerVersion: 40, deliveryMethod: 16, deliveryAddress: 150, note: 300, status: 30,
  decision: 12, comment: 500, reference: 100, method: 40, text: 1500, reason: 300, resolution: 500
};
const amounts = new Set(['price', 'deliveryFee', 'minQuantity', 'quantity', 'unitPrice', 'stock', 'rating', 'amount', 'percent', 'maxUses']);
function validateForm(body, route) {
  const product = route.startsWith('/api/products');
  for (const [field, value] of Object.entries(body)) {
    if (amounts.has(field)) {
      if (!Number.isSafeInteger(integer(value))) throw problem(400, 'Valeur numérique invalide.');
      continue;
    }
    if (!Object.hasOwn(sizes, field) || typeof value !== 'string' || value.length > sizes[field] ||
        (!['password', 'currentPassword'].includes(field) && /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value))) {
      throw problem(400, 'Champ ou longueur de saisie invalide.');
    }
  }
  if ((!product && body.name?.length > 80) || (product && body.description?.length > 600) ||
      (route.endsWith('/disputes') && body.reason?.length > 60)) throw problem(400, 'Saisie trop longue.');
  if (body.orderId !== undefined && !route.startsWith('/api/orders/' + body.orderId + '/')) {
    throw problem(400, 'La commande doit correspondre au formulaire.');
  }
  if (body.currency !== undefined && !/^[a-z]{3}$/i.test(body.currency)) throw problem(400, 'Devise invalide.');
  if (body.accent && !/^[a-z-]+$/.test(body.accent)) throw problem(400, 'Style de produit invalide.');
}

function createSecurityStore(sqlite) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS web_sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS session_user ON web_sessions(user_id);
    CREATE INDEX IF NOT EXISTS session_expiry ON web_sessions(expires);
    CREATE TABLE IF NOT EXISTS auth_limits (bucket TEXT PRIMARY KEY, hits INTEGER NOT NULL, expires INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS limit_expiry ON auth_limits(expires);
  `);
  const lookup = sqlite.prepare('SELECT user_id FROM web_sessions WHERE token_hash=? AND expires>?');
  const now = Date.now();
  sqlite.prepare('DELETE FROM web_sessions WHERE expires<=? OR expires>?').run(now, now + sessionLifetime);
  const remove = sqlite.prepare('DELETE FROM web_sessions WHERE token_hash=?');
  const record = sqlite.prepare(`INSERT INTO auth_limits(bucket,hits,expires) VALUES(?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits`);
  const sweep = sqlite.prepare('DELETE FROM auth_limits WHERE expires<=?');
  function sessionToken(req) {
    const token = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : '';
  }
  const tokenKey = req => digest(sessionToken(req));
  const csrf = token => digest('marchelink:csrf:' + token);
  return {
    userId(req) { return lookup.get(tokenKey(req), Date.now())?.user_id; },
    csrf(req) { return csrf(sessionToken(req)); },
    checkCsrf(req) {
      const supplied = req.headers['x-csrf-token'];
      if (!sessionToken(req) || !/^[a-f0-9]{64}$/.test(supplied || '') ||
          !crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(csrf(sessionToken(req))))) {
        throw problem(403, 'Session modifiée. Actualisez cette page.');
      }
    },
    login(req, userId) {
      remove.run(tokenKey(req));
      sqlite.prepare('DELETE FROM web_sessions WHERE expires<=?').run(Date.now());
      const token = crypto.randomBytes(32).toString('base64url');
      sqlite.prepare('INSERT INTO web_sessions VALUES(?,?,?)').run(digest(token), userId, Date.now() + sessionLifetime);
      return { 'Set-Cookie': cookieName + '=' + token + cookieFlags + '; Max-Age=' + sessionLifetime / 1000, 'X-CSRF-Token': csrf(token) };
    },
    logout(req) { remove.run(tokenKey(req)); return cookieName + '=' + cookieFlags + '; Max-Age=0'; },
    revoke(userId) { sqlite.prepare('DELETE FROM web_sessions WHERE user_id=?').run(userId); },
    limit(key, maximum, duration) {
      const time = Date.now();
      sweep.run(time);
      if (record.get(digest(key), time + duration).hits > maximum) throw problem(429, 'Trop de tentatives. Réessayez plus tard.');
    },
    reset(key) { sqlite.prepare('DELETE FROM auth_limits WHERE bucket=?').run(digest(key)); }
  };
}

let hashing = 0;
async function derive(password, salt, legacy = false) {
  if (hashing >= 4) throw problem(429, 'Le service de connexion est occupé. Réessayez dans un instant.');
  hashing++;
  try { return await scrypt(password, salt, 64, legacy ? {} : scryptOptions); }
  finally { hashing--; }
}
async function passwordRecord(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await derive(password, salt)).toString('hex');
  return { salt, hash, passwordVersion: 2 };
}
module.exports = { configuration, clientAddress, checkHost, securityHeaders, checkMutationHeaders, readMutation, integer, onlyFields, validateForm, createSecurityStore, derive, passwordRecord, scryptOptions, problem };
