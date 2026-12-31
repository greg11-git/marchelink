'use strict';
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const security = require('./security');

const lifetime = 15 * 60_000;
const digest = token => crypto.createHash('sha256').update(token).digest('hex');
const expired = () => security.problem(400, 'Lien invalide ou expiré. Demandez un nouveau lien.');

function createRecoveryStore(sqlite) {
  sqlite.exec(`CREATE TABLE IF NOT EXISTS password_links (
    user_id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL UNIQUE, expires INTEGER NOT NULL
  )`);
  const lookup = sqlite.prepare('SELECT user_id FROM password_links WHERE fingerprint=? AND expires>?');
  const consume = sqlite.prepare('DELETE FROM password_links WHERE user_id=? AND fingerprint=? AND expires>?');
  const save = sqlite.prepare('INSERT OR REPLACE INTO password_links(user_id,fingerprint,expires) VALUES(?,?,?)');
  return {
    issue(userId) {
      const token = crypto.randomBytes(32).toString('base64url');
      sqlite.prepare('DELETE FROM password_links WHERE expires<=?').run(Date.now());
      save.run(userId, digest(token), Date.now() + lifetime);
      return token;
    },
    owner(token) {
      if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw expired();
      const userId = lookup.get(digest(token), Date.now())?.user_id;
      if (!userId) throw expired();
      return userId;
    },
    consume(userId, token) {
      if (!consume.run(userId, digest(token), Date.now()).changes) throw expired();
    },
    revoke(userId) { sqlite.prepare('DELETE FROM password_links WHERE user_id=?').run(userId); }
  };
}

// Only an operator with access to the database can issue a link. Never log it on the HTTP server.
function printLink(email) {
  if (!process.stdout.isTTY || !email) throw new Error('Exécutez npm run reset-link -- adresse@entreprise.com dans un terminal privé.');
  const { database, origin, port, host } = security.configuration();
  const sqlite = new DatabaseSync(database, { open: false });
  if (!require('node:fs').existsSync(database)) throw new Error('Démarrez d’abord Marchélink.');
  sqlite.open();
  try {
    sqlite.exec('PRAGMA busy_timeout=3000; PRAGMA trusted_schema=OFF; BEGIN IMMEDIATE');
    const mode = sqlite.prepare('SELECT environment FROM store_mode WHERE id=1').get();
    if (mode?.environment !== (origin ? 'production' : 'demo')) throw new Error('Environnement incompatible.');
    const row = sqlite.prepare('SELECT id, data FROM users WHERE email=?').get(email.trim().toLowerCase());
    if (!row || JSON.parse(row.data).status !== 'ACTIVE') throw new Error('Vérifiez le compte et son statut.');
    const token = createRecoveryStore(sqlite).issue(row.id);
    sqlite.exec('COMMIT');
    const base = origin?.origin || 'http://' + (host === '::1' ? '[::1]' : host) + ':' + port;
    console.log('Lien personnel à usage unique, valable 15 minutes.\n' + base + '/#reset=' + token);
  } finally { sqlite.close(); }
}

if (require.main === module) {
  try { printLink(process.argv[2]); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { createRecoveryStore };
