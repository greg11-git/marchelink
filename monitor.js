'use strict';
const crypto = require('node:crypto');

function categoryFor(status, area) {
  if (status >= 500) return 'server_error';
  if (status === 429) return 'limited';
  if (status === 413 || status === 415) return 'body_denied';
  if (area === 'login' && [400, 401].includes(status)) return 'login_failed';
  if (area === 'reset' && status === 400) return 'reset_denied';
  if (area === 'payment' && [400, 409].includes(status)) return 'payment_denied';
  if (area === 'admin' && [401, 403].includes(status)) return 'admin_denied';
  if (status === 403) return area === 'csrf' ? 'csrf_denied' : 'access_denied';
  if (status === 404 && area === 'private') return 'resource_denied';
  return null;
}

module.exports = function createMonitor(sqlite) {
  const salt = crypto.randomBytes(32);
  sqlite.exec(`CREATE TABLE IF NOT EXISTS security_events (
    window INTEGER NOT NULL, category TEXT NOT NULL, source TEXT NOT NULL,
    hits INTEGER NOT NULL, last_seen INTEGER NOT NULL, request_id TEXT NOT NULL,
    PRIMARY KEY (window, category, source)
  );
  CREATE INDEX IF NOT EXISTS security_events_recent ON security_events(last_seen);`);
  const record = sqlite.prepare(`INSERT INTO security_events VALUES(?,?,?,1,?,?)
    ON CONFLICT(window,category,source) DO UPDATE SET hits=hits+1,
    last_seen=excluded.last_seen, request_id=excluded.request_id RETURNING hits`);
  const recent = sqlite.prepare(`SELECT category, source, hits, last_seen AS lastSeen, request_id AS requestId
    FROM security_events WHERE last_seen>=? ORDER BY last_seen DESC LIMIT 40`);
  const prune = sqlite.prepare('DELETE FROM security_events WHERE last_seen<?');
  const cap = sqlite.prepare('DELETE FROM security_events WHERE rowid IN (SELECT rowid FROM security_events ORDER BY last_seen DESC LIMIT -1 OFFSET 2000)');
  const cutoff = () => Date.now() - 30 * 86400000;
  let lastCleanup = 0;
  function cleanup() {
    if (Date.now() - lastCleanup < 60000) return;
    prune.run(cutoff());
    lastCleanup = Date.now();
  }
  cleanup();
  return {
    observe(req, res) {
      res.once('finish', () => {
        const category = categoryFor(res.statusCode, req.area);
        if (!category) return;
        try {
          const time = Date.now();
          const source = crypto.createHmac('sha256', salt).update(req.clientAddress || req.socket.remoteAddress || 'unknown').digest('hex').slice(0, 12);
          const requestId = res.getHeader('X-Request-ID');
          const { hits } = record.get(Math.floor(time / 900000), category, source, time, requestId);
          cleanup();
          if (hits === 1) cap.run();
          if (hits === 5 || (hits === 1 && ['limited', 'server_error', 'admin_denied'].includes(category))) {
            console.warn(JSON.stringify({ level: 'warn', category, source, requestId, hits, time }));
          }
        } catch {
          console.error('Journal de sécurité indisponible.');
        }
      });
    },
    recent() { cleanup(); return recent.all(cutoff()); }
  };
};
