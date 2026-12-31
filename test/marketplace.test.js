'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { DatabaseSync } = require('node:sqlite');
const { promisify } = require('node:util');

const origin = 'https://marchelink.example';
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'marchelink-test-'));
const password = () => crypto.randomBytes(24).toString('base64url');
Object.assign(process.env, {
  NODE_ENV: 'production', APP_ORIGIN: origin, DATABASE_PATH: path.join(directory, 'test.sqlite'),
  HOST: '127.0.0.1', INITIAL_ADMIN_EMAIL: 'admin@example.test', INITIAL_ADMIN_PASSWORD: password()
});
const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;
const server = require('../server');
const security = require('../security');
const { checkPages, checkBindings } = require('./interface');
let port;
let admin;
const csrf = new Map();

async function request(method, route, cookie, body, overrides = {}) {
  const headers = { host: new URL(origin).host, 'x-forwarded-proto': 'https' };
  if (cookie) headers.cookie = cookie;
  if (csrf.has(cookie)) headers['x-csrf-token'] = csrf.get(cookie);
  if (method !== 'GET') Object.assign(headers, { origin, 'x-marchelink-request': '1', 'content-type': 'application/json' });
  Object.assign(headers, overrides);
  const outgoing = http.request({ host: '127.0.0.1', port, method, path: route, headers });
  const response = once(outgoing, 'response');
  outgoing.end(body == null ? undefined : JSON.stringify(body));
  const [incoming] = await response;
  const chunks = [];
  for await (const chunk of incoming) chunks.push(chunk);
  const cookies = incoming.headers['set-cookie'];
  const current = cookies?.[0].split(';')[0];
  if (current && incoming.headers['x-csrf-token']) csrf.set(current, incoming.headers['x-csrf-token']);
  const text = Buffer.concat(chunks).toString();
  const data = incoming.headers['content-type'].startsWith('application/json') ? JSON.parse(text) : text;
  return { status: incoming.statusCode, headers: incoming.headers, cookie: current, data };
}
async function register(role, email, address = '192.0.2.1') {
  const result = await request('POST', '/api/auth/register', null, { role, name: 'Camille Martin', company: 'Entreprise de test', email, password: password() }, { 'x-real-ip': address });
  assert.equal(result.status, 201);
  return result;
}

before(async () => {
  await promisify(server.listen.bind(server))(0, '127.0.0.1');
  port = server.address().port;
  admin = await request('POST', '/api/auth/login', null, { email: process.env.INITIAL_ADMIN_EMAIL, password: adminPassword });
  assert.equal(admin.status, 200);
});
after(async () => {
  await promisify(server.close.bind(server))();
  fs.rmSync(directory, { recursive: true, force: true });
});

test('la production commence avec un seul administrateur et protège les cookies et les pages', async () => {
  const session = await request('GET', '/api/session');
  assert.deepEqual(session.data, { user: null, demoEnabled: false });
  const response = await request('GET', '/api/admin/users', admin.cookie);
  assert.deepEqual(response.data.users.map(user => user.email), [process.env.INITIAL_ADMIN_EMAIL]);
  assert.equal('hash' in response.data.users[0], false);
  assert.equal('salt' in response.data.users[0], false);
  assert.match(admin.headers['set-cookie'][0], /^__Host-/);
  for (const flag of ['HttpOnly', 'Secure', 'SameSite=Lax']) assert.ok(admin.headers['set-cookie'][0].includes(flag));
  assert.equal(session.headers['cache-control'], 'no-store');
  assert.match(session.headers['content-security-policy'], /script-src 'self'/);
  assert.match(session.headers['strict-transport-security'], /max-age=/);
  assert.equal(session.headers['access-control-allow-origin'], undefined);
  assert.ok(csrf.has(admin.cookie));
});

test('la production exige HTTPS et une origine de confiance', async () => {
  const plain = await request('GET', '/api/session', null, null, { 'x-forwarded-proto': 'http' });
  assert.equal(plain.status, 403);
  const foreign = await request('GET', '/api/session', null, null, { origin: 'https://autre.example' });
  assert.equal(foreign.status, 403);
  assert.equal(foreign.headers['access-control-allow-origin'], undefined);
});

test('les fichiers privés sont exclus de la publication', async () => {
  assert.equal((await request('GET', '/')).status, 200);
  for (const file of ['/.env', '/server.js', '/data/marchelink.sqlite', '/admin']) {
    assert.equal((await request('GET', file)).status, 404);
  }
});

test('les rôles publics, les sessions et les espaces personnels restent séparés', async () => {
  const buyer = await register('buyer', 'buyer-roles@example.test');
  const seller = await register('seller', 'seller-roles@example.test');
  assert.equal(seller.data.user.verificationStatus, 'PENDING_REVIEW');
  assert.equal((await request('GET', '/api/admin/users', buyer.cookie)).status, 403);
  assert.equal((await request('GET', '/api/bootstrap')).status, 401);
  assert.equal((await request('GET', '/api/bootstrap', buyer.cookie)).data.admin, undefined);
  const refused = await request('POST', '/api/notifications/read', buyer.cookie, {}, { 'x-csrf-token': '' });
  assert.equal(refused.status, 403);
  assert.equal((await request('POST', '/api/notifications/read', buyer.cookie, {})).status, 200);
  assert.equal((await request('GET', '/api/admin/security', buyer.cookie)).status, 403);
  const log = await request('GET', '/api/admin/security', admin.cookie);
  assert.ok(log.data.events.some(event => event.category === 'admin_denied'));
  assert.ok(log.data.events.some(event => event.category === 'csrf_denied'));
  assert.equal(JSON.stringify(log.data).includes(buyer.data.user.email), false);
  assert.equal((await request('POST', '/api/auth/logout', buyer.cookie)).status, 200);
  assert.equal((await request('GET', '/api/session', buyer.cookie)).data.user, null);
  const suspended = await request('PATCH', '/api/admin/users/' + seller.data.user.id + '/verification', admin.cookie, { status: 'SUSPENDED' });
  assert.equal(suspended.status, 200);
  assert.equal((await request('GET', '/api/session', seller.cookie)).data.user, null);
});

test('le catalogue fixe le total, le paiement est déclaré puis vérifié une seule fois', async () => {
  const buyer = await register('buyer', 'buyer-orders@example.test');
  const seller = await register('seller', 'seller-orders@example.test');
  const other = await register('buyer', 'buyer-independent@example.test');
  const approved = await request('PATCH', '/api/admin/users/' + seller.data.user.id + '/verification', admin.cookie, { status: 'APPROVED' });
  assert.equal(approved.status, 200);
  const offer = await request('POST', '/api/products', seller.cookie, { name: 'Carton de café', category: 'Boissons', price: 9800, minQuantity: 2, stock: 8, deliveryFee: 600 });
  assert.equal(offer.status, 201);
  const placed = await request('POST', '/api/orders', buyer.cookie, { productId: offer.data.product.id, quantity: '2', deliveryMethod: 'delivery', deliveryAddress: 'Douala' });
  assert.equal(placed.status, 201);
  const order = placed.data.order;
  const orderPath = '/api/orders/' + order.id;
  assert.equal((await request('PATCH', orderPath + '/status', other.cookie, { status: 'cancelled' })).status, 404);
  assert.equal(order.total, 20200);
  assert.equal(order.currency, 'XAF');
  const unrelated = await request('GET', '/api/bootstrap', other.cookie);
  assert.deepEqual(unrelated.data.orders, []);
  assert.deepEqual(unrelated.data.conversations, []);
  const accepted = await request('PATCH', '/api/orders/' + order.id + '/status', seller.cookie, { status: 'accepted' });
  assert.equal(accepted.data.order.status, 'accepted');
  const paymentPath = '/api/orders/' + order.id + '/payment-record';
  const declaration = { method: 'Virement', amount: String(order.total), reference: 'Virement de test', orderId: order.id };
  assert.equal((await request('POST', paymentPath, buyer.cookie, { ...declaration, amount: '10' })).status, 400);
  const declarations = await Promise.all([request('POST', paymentPath, buyer.cookie, declaration), request('POST', paymentPath, buyer.cookie, declaration)]);
  assert.deepEqual(declarations.map(r => r.status).sort(), [201, 409]);
  const payment = declarations.find(r => r.status === 201).data.payment;
  assert.equal(payment.status, 'declared');
  const decisionPath = '/api/admin/payments/' + payment.id + '/verify';
  assert.equal((await request('PATCH', decisionPath, buyer.cookie, { status: 'verified' })).status, 403);
  const rejected = await request('PATCH', decisionPath, admin.cookie, { status: 'failed', note: 'Référence à corriger' });
  assert.equal(rejected.data.payment.status, 'failed');
  const correction = await request('POST', paymentPath, buyer.cookie, { ...declaration, reference: 'Référence corrigée' });
  assert.equal(correction.status, 201);
  assert.equal(correction.data.payment.id, payment.id);
  assert.equal(correction.data.payment.verifiedBy, undefined);
  const verified = await request('PATCH', decisionPath, admin.cookie, { status: 'verified' });
  assert.equal(verified.data.payment.status, 'verified');
  assert.equal((await request('PATCH', decisionPath, admin.cookie, { status: 'verified' })).status, 409);
  const snapshot = await request('GET', '/api/bootstrap', buyer.cookie);
  assert.equal(snapshot.data.orders[0].payment.status, 'verified');
  assert.equal(snapshot.data.products.find(p => p.id === offer.data.product.id).stock, 6);
});

test('photos et remises sont contrôlées de bout en bout', async () => {
  const seller = await register('seller', 'seller-features@example.test');
  const buyer = await register('buyer', 'buyer-features@example.test');
  assert.equal((await request('PATCH', '/api/admin/users/' + seller.data.user.id + '/verification', admin.cookie, { status: 'APPROVED' })).status, 200);
  const offer = await request('POST', '/api/products', seller.cookie, { name: 'Café torréfié', category: 'Boissons', price: 10000, minQuantity: 1, stock: 8, deliveryFee: 1000 });
  assert.equal(offer.status, 201);
  const photoPath = '/api/products/' + offer.data.product.id + '/photo';
  const validImage = 'data:image/png;base64,' + (await require('sharp')({ create: { width: 2, height: 2, channels: 3, background: '#b1d274' } }).png().toBuffer()).toString('base64');
  assert.equal((await request('POST', photoPath, buyer.cookie, { image: validImage })).status, 403);
  assert.equal((await request('POST', photoPath, seller.cookie, { image: 'data:image/svg+xml;base64,PHN2Zz4=' })).status, 400);
  assert.equal((await request('POST', photoPath, seller.cookie, { image: validImage })).status, 200);
  assert.equal((await request('GET', photoPath)).headers['content-type'], 'image/webp');
  const promo = { code: 'ACHAT20', percent: '20', maxUses: '1', expiresAt: new Date(Date.now() + 86400000).toISOString() };
  assert.equal((await request('POST', '/api/admin/promos', buyer.cookie, promo)).status, 403);
  assert.equal((await request('POST', '/api/admin/promos', admin.cookie, promo)).status, 201);
  const order = await request('POST', '/api/orders', buyer.cookie, { productId: offer.data.product.id, quantity: '2', code: 'ACHAT20' });
  assert.equal(order.status, 201);
  assert.equal(order.data.order.discount, 4000);
  assert.equal(order.data.order.total, 16000);
  assert.equal((await request('POST', '/api/orders', buyer.cookie, { productId: offer.data.product.id, quantity: '1', code: 'ACHAT20' })).status, 400);
  assert.equal((await request('GET', '/api/bootstrap', buyer.cookie)).data.products.find(p => p.id === offer.data.product.id).photoUrl, photoPath);
});

test('un compte peut activer un authentificateur et doit présenter le code après son mot de passe', async () => {
  const pass = password();
  const email = 'totp-user@example.test';
  const account = await request('POST', '/api/auth/register', null, { role: 'buyer', name: 'Camille Martin', company: 'Entreprise test', email, password: pass });
  assert.equal(account.status, 201);
  assert.equal((await request('POST', '/api/auth/totp/setup', account.cookie, { currentPassword: 'incorrect' })).status, 403);
  const setup = await request('POST', '/api/auth/totp/setup', account.cookie, { currentPassword: pass });
  assert.equal(setup.status, 200);
  assert.match(setup.data.uri, /^otpauth:\/\/totp\//);
  const secret = setup.data.secret;
  let bits = 0, value = 0;
  const bytes = [];
  for (const character of secret) {
    value = (value << 5) | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(character);
    bits += 5;
    if (bits >= 8) { bits -= 8; bytes.push((value >>> bits) & 255); }
  }
  const { totp } = require('../authenticator');
  const moment = Date.now();
  const current = Math.floor(moment / 30000);
  assert.equal((await request('POST', '/api/auth/totp/confirm', account.cookie, { otp: totp(Buffer.from(bytes), current) })).status, 200);
  assert.equal((await request('GET', '/api/bootstrap', account.cookie)).data.totpEnabled, true);
  const first = await request('POST', '/api/auth/login', null, { email, password: pass });
  assert.equal(first.data.requiresOtp, true);
  assert.equal(first.cookie, undefined);
  assert.equal((await request('POST', '/api/auth/totp/complete', null, { token: first.data.challenge, otp: '000000' })).status, 401);
  const originalNow = Date.now;
  Date.now = () => moment + 31000;
  try {
    const verified = await request('POST', '/api/auth/totp/complete', null, { token: first.data.challenge, otp: totp(Buffer.from(bytes), current + 1) });
    assert.equal(verified.status, 200);
    assert.equal(verified.data.user.id, account.data.user.id);
    assert.equal((await request('POST', '/api/auth/totp/complete', null, { token: first.data.challenge, otp: totp(Buffer.from(bytes), current + 1) })).status, 401);
    assert.equal((await request('POST', '/api/auth/totp/disable', verified.cookie, { currentPassword: pass })).status, 200);
  } finally { Date.now = originalNow; }
  assert.equal((await request('POST', '/api/auth/login', null, { email, password: pass })).data.user.id, account.data.user.id);
});

test('les commandes utilisent des entiers exacts et une liste de champs fermée', () => {
  assert.equal(security.integer('15'), 15);
  assert.equal(security.integer(0), 0);
  for (const value of [-1, 1.5, '', null, true, Number.MAX_SAFE_INTEGER + 1]) assert.ok(Number.isNaN(security.integer(value)));
  assert.throws(() => security.onlyFields({ quantity: 3, total: 0 }, ['quantity']), { status: 400 });
});

test('les inscriptions publiques excluent les rôles internes et les changements de rôle', async () => {
  const profile = { email: 'interne@example.test', role: 'admin', name: 'Équipe', company: 'Organisation', password: password() };
  assert.equal((await request('POST', '/api/auth/register', null, profile)).status, 400);
  const patch = { name: 'Camille', company: 'Entreprise', location: 'Lagos', role: 'seller' };
  assert.equal((await request('PATCH', '/api/settings', admin.cookie, patch)).status, 400);
  assert.equal((await request('POST', '/api/auth/demo', null, { role: 'buyer' })).status, 401);
});

test('la réinitialisation remplace les liens précédents, expire et ferme les sessions', async () => {
  const account = await register('buyer', 'recovery@example.test');
  const db = new DatabaseSync(process.env.DATABASE_PATH);
  try {
    const recovery = require('../recovery').createRecoveryStore(db);
    const userId = account.data.user.id;
    const previous = recovery.issue(userId);
    const expired = recovery.issue(userId);
    assert.throws(() => recovery.owner(previous), { status: 400 });
    db.prepare('UPDATE password_links SET expires=? WHERE user_id=?').run(Date.now() - 1, userId);
    assert.throws(() => recovery.owner(expired), { status: 400 });
    const token = recovery.issue(userId);
    const row = db.prepare('SELECT fingerprint, expires FROM password_links WHERE user_id=?').get(userId);
    assert.notEqual(row.fingerprint, token);
    assert.ok(row.expires > Date.now() && row.expires <= Date.now() + 900000);
    const next = password();
    const agent = (await request('GET', '/api/session', account.cookie)).data.user;
    assert.equal(agent.id, userId);
    const response = await request('POST', '/api/auth/reset', null, { token, password: next });
    assert.equal(response.status, 200);
    assert.throws(() => recovery.owner(token), { status: 400 });
    assert.equal((await request('GET', '/api/session', account.cookie)).data.user, null);
    const login = await request('POST', '/api/auth/login', null, { email: account.data.user.email, password: next });
    assert.equal(login.status, 200);
    const session = await request('GET', '/api/session', login.cookie);
    assert.equal(session.headers['x-csrf-token'], csrf.get(login.cookie));
    const data = JSON.parse(db.prepare('SELECT data FROM users WHERE id=?').get(userId).data);
    assert.equal(data.passwordVersion, 2);
    assert.equal(JSON.stringify(data).includes(next), false);
    db.prepare('UPDATE web_sessions SET expires=0 WHERE user_id=?').run(userId);
    assert.equal((await request('GET', '/api/session', login.cookie)).data.user, null);
  } finally { db.close(); }
});

test('le serveur refuse les formats de fichier et les formulaires surdimensionnés', async () => {
  const upload = await request('POST', '/api/settings', admin.cookie, {}, { 'content-type': 'multipart/form-data' });
  assert.equal(upload.status, 415);
  assert.equal((await request('POST', '/api/settings', admin.cookie, { name: 'a'.repeat(16400) })).status, 413);
  assert.equal((await request('PATCH', '/api/settings', admin.cookie, { name: 'a'.repeat(81) })).status, 400);
  assert.equal((await request('POST', '/api/notifications/read', admin.cookie, {}, { origin: '' })).status, 403);
});

test('les paramètres de production refusent les valeurs dangereuses', () => {
  for (const [key, value] of Object.entries({ DEBUG: '1', NODE_ENV: 'inconnu', PORT: '0', HOST: '0.0.0.0',
    NODE_TLS_REJECT_UNAUTHORIZED: '0', APP_ORIGIN: 'http://marchelink.example', DATABASE_PATH: './public/test.sqlite' })) {
    const original = process.env[key];
    try {
      process.env[key] = value;
      assert.throws(() => security.configuration(), Error);
    } finally {
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    }
  }
});

test('les écritures vérifient leur provenance, leur format et la taille annoncée', () => {
  const headers = { origin, 'content-type': 'application/json', 'x-marchelink-request': '1' };
  assert.doesNotThrow(() => security.checkMutationHeaders({ headers }, origin));
  assert.throws(() => security.checkMutationHeaders({ headers: { ...headers, origin: 'https://autre.example' } }, origin), { status: 403 });
  assert.throws(() => security.checkMutationHeaders({ headers: { ...headers, 'content-type': 'image/png' } }, origin), { status: 415 });
  assert.throws(() => security.checkMutationHeaders({ headers: { ...headers, 'content-length': '17000' } }, origin), { status: 413 });
});

test('les compteurs de tentatives persistent et ne mélangent pas les comptes', () => {
  const database = new DatabaseSync(':memory:');
  try {
    const first = security.createSecurityStore(database);
    first.limit('compte A', 1, 60000);
    const reopened = security.createSecurityStore(database);
    assert.throws(() => reopened.limit('compte A', 1, 60000), { status: 429 });
    assert.doesNotThrow(() => reopened.limit('compte B', 1, 60000));
    reopened.reset('compte A');
    assert.doesNotThrow(() => first.limit('compte A', 1, 60000));
  } finally { database.close(); }
});

test('les boutons et formulaires déclarés disposent de leurs traitements', checkBindings);

test('les quatre espaces suivent une vente, les messages, la livraison, le litige et les avis', async () => {
  const buyer = await register('buyer', 'customer@example.test', '192.0.2.10');
  const seller = await register('seller', 'supplier@example.test', '192.0.2.11');
  const get = async account => (await request('GET', '/api/bootstrap', account.cookie)).data;
  const submit = async (account, method, path, body, expected = 200) => {
    const result = await request(method, path, account.cookie, body);
    assert.equal(result.status, expected, method + ' ' + path + ' · ' + (result.data.error || result.status));
    return result.data;
  };
  const profile = { name: 'Jean Test', email: 'courier@example.test', company: "L'équipe & Cie <Lagos>", location: 'Lagos' };
  await submit(buyer, 'POST', '/api/admin/couriers', profile, 403);
  const { invitation, user } = await submit(admin, 'POST', '/api/admin/couriers', profile, 201);
  await submit(admin, 'POST', '/api/admin/couriers', profile, 409);
  const link = new URL(invitation);
  assert.equal(link.origin, origin);
  const firstPass = password();
  const token = new URLSearchParams(link.hash.slice(1)).get('reset');
  assert.equal((await request('POST', '/api/auth/reset', null, { token, password: firstPass })).status, 200);
  const courier = await request('POST', '/api/auth/login', null, { email: profile.email, password: firstPass });
  assert.equal(courier.data.user.role, 'courier');
  const verification = '/api/admin/users/' + seller.data.user.id + '/verification';
  const offer = { name: 'Farine', price: '1000', minQuantity: '2', stock: '24', category: 'Agriculture', unit: 'lot', currency: 'XOF', deliveryFee: '100' };
  await submit(seller, 'POST', '/api/products', offer, 403);
  await submit(admin, 'PATCH', verification, { status: 'REJECTED' });
  await submit(admin, 'PATCH', verification, { status: 'APPROVED' });
  const { product } = await submit(seller, 'POST', '/api/products', offer, 201);
  const productPath = '/api/products/' + product.id;
  const edited = await submit(seller, 'PATCH', productPath, { ...offer, id: product.id, unit: 'sac', price: '1200' });
  assert.equal(edited.product.unit, 'sac');
  assert.ok((await get(buyer)).suppliers.some(item => item.id === seller.data.user.id && item.offerCount === 1));
  const search = await request('GET', '/api/products?q=Farine', buyer.cookie);
  assert.equal(search.data.products[0].price, 1200);
  const basket = { productId: product.id, deliveryMethod: 'delivery', quantity: '3', deliveryAddress: 'Zone 4' };
  await submit(buyer, 'POST', '/api/orders', { ...basket, offerVersion: 'ancienne' }, 409);
  basket.offerVersion = edited.product.updatedAt;
  await submit(buyer, 'POST', '/api/orders', { ...basket, quantity: -1 }, 400);
  await submit(buyer, 'POST', '/api/orders', { ...basket, price: 1 }, 400);
  await submit(buyer, 'POST', '/api/orders', { ...basket, quantity: 25 }, 409);
  const { order } = await submit(buyer, 'POST', '/api/orders', basket, 201);
  const orderPath = '/api/orders/' + order.id;
  await submit(seller, 'DELETE', productPath, undefined, 409);
  const thread = (await get(seller)).conversations.find(item => item.orderId === order.id);
  const conversation = '/api/conversations/' + thread.id;
  for (const text of ['Bonjour', 'Deux sacs de plus, merci.']) await submit(buyer, 'POST', conversation + '/messages', { text }, 201);
  assert.equal((await get(seller)).stats.unreadMessages, 2);
  await submit(courier, 'POST', conversation + '/read', {}, 404);
  await submit(seller, 'POST', conversation + '/read', {});
  assert.equal((await get(seller)).stats.unreadMessages, 0);
  assert.ok((await get(buyer)).conversations[0].messages.every(item => item.readAt));
  await submit(seller, 'POST', '/api/notifications/read', {});
  assert.equal((await get(seller)).stats.unreadNotifications, 0);
  await submit(seller, 'POST', orderPath + '/proposal', { quantity: 5, unitPrice: 1100, orderId: order.id });
  const accepted = await submit(buyer, 'PATCH', orderPath + '/proposal', { decision: 'accept' });
  assert.equal(accepted.order.total, 5600);
  const mission = '/api/deliveries/' + order.delivery.id;
  await submit(admin, 'PATCH', mission + '/assign', { courierId: user.id });
  const dashboard = await get(courier);
  for (const account of [buyer, seller, admin, courier]) checkPages(await get(account), product.id, order.id);
  assert.equal(dashboard.missions.length, 1);
  assert.equal(dashboard.missions[0].order.total, undefined);
  assert.equal(dashboard.orders.length, 0);
  await submit(seller, 'PATCH', orderPath + '/status', { status: 'preparing' });
  await submit(seller, 'PATCH', orderPath + '/status', { status: 'out_for_delivery' });
  for (const status of ['picked_up', 'in_transit', 'delivered']) await submit(courier, 'PATCH', mission + '/status', { status });
  const { dispute } = await submit(buyer, 'POST', orderPath + '/disputes', { reason: 'Retard', description: 'Horaire à confirmer' }, 201);
  await submit(admin, 'PATCH', '/api/admin/disputes/' + dispute.id, { status: 'resolved', resolution: 'Horaire confirmé' });
  const completed = await submit(buyer, 'PATCH', orderPath + '/status', { status: 'completed' });
  assert.equal(completed.order.status, 'completed');
  const { review } = await submit(buyer, 'POST', orderPath + '/reviews', { rating: 4, comment: 'Bonne prestation' }, 201);
  const moderation = '/api/admin/reviews/' + review.id;
  await submit(admin, 'PATCH', moderation, { status: 'approved' });
  const supplier = (await get(buyer)).suppliers.find(item => item.id === seller.data.user.id);
  assert.equal(supplier.averageRating, 4);
  const csv = await request('GET', '/api/admin/orders.csv', admin.cookie);
  assert.match(csv.headers['content-type'], /text\/csv/);
  assert.ok(csv.data.includes(order.number));
  assert.equal((await request('GET', '/api/admin/orders.csv', seller.cookie)).status, 403);
  await submit(seller, 'DELETE', productPath);
  const nextPass = password();
  await submit(courier, 'POST', '/api/auth/password', { currentPassword: firstPass, password: nextPass });
  assert.equal((await request('GET', '/api/session', courier.cookie)).data.user, null);
  assert.equal((await request('POST', '/api/auth/login', null, { email: profile.email, password: nextPass })).status, 200);
});

test('annulation, refus, contre-proposition et retrait préservent les stocks et les livraisons', async () => {
  const buyer = await register('buyer', 'pickup@example.test', '192.0.2.20');
  const seller = await register('seller', 'warehouse@example.test', '192.0.2.21');
  const approval = '/api/admin/users/' + seller.data.user.id + '/verification';
  await request('PATCH', approval, admin.cookie, { status: 'APPROVED' });
  const offer = { name: 'Avoine', category: 'Agriculture', stock: 8, price: 800, minQuantity: 1 };
  const { product } = (await request('POST', '/api/products', seller.cookie, offer)).data;
  const create = async deliveryMethod => (await request('POST', '/api/orders', buyer.cookie, { productId: product.id, quantity: 2, deliveryMethod })).data.order;
  const statusUpdate = async (order, actor, status) => {
    const result = await request('PATCH', '/api/orders/' + order.id + '/status', actor.cookie, { status });
    assert.equal(result.status, 200);
    return result.data.order;
  };
  for (const [actor, status] of [[buyer, 'cancelled'], [seller, 'rejected']]) {
    const result = await statusUpdate(await create('delivery'), actor, status);
    assert.equal(result.delivery.status, 'cancelled');
  }
  const proposed = await create('delivery');
  const path = '/api/orders/' + proposed.id + '/proposal';
  await request('POST', path, seller.cookie, { quantity: 5, unitPrice: 740 });
  const refused = await request('PATCH', path, buyer.cookie, { decision: 'reject' });
  assert.equal(refused.data.order.delivery.status, 'cancelled');
  const stock = (await request('GET', '/api/products?q=Avoine', buyer.cookie)).data.products[0].stock;
  assert.equal(stock, 8);
  const pickup = await create('pickup');
  for (const status of ['accepted', 'preparing', 'ready_for_pickup']) await statusUpdate(pickup, seller, status);
  assert.equal((await statusUpdate(pickup, buyer, 'completed')).status, 'completed');
  const pathForPickup = '/api/orders/' + pickup.id;
  const review = await request('POST', pathForPickup + '/reviews', buyer.cookie, { rating: 5 });
  assert.equal(review.status, 201);
  const rejected = await request('PATCH', '/api/admin/reviews/' + review.data.review.id, admin.cookie, { status: 'rejected' });
  assert.equal(rejected.data.review.status, 'rejected');
  const claim = await request('POST', pathForPickup + '/disputes', buyer.cookie, { reason: 'Retrait', description: 'Vérification des quantités' });
  assert.equal(claim.status, 201);
  assert.equal((await request('PATCH', '/api/admin/disputes/' + claim.data.dispute.id, admin.cookie, { status: 'rejected' })).status, 200);
  const result = await request('GET', '/api/bootstrap', buyer.cookie);
  assert.equal(result.data.orders.find(item => item.id === pickup.id).status, 'completed');
});
