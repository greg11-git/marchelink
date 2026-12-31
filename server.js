const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const security = require('./security');
const { createFeatures } = require('./features');
const { createAuthenticator } = require('./authenticator');
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const { origin: ORIGIN, database: STORE_PATH, port: PORT, host: HOST } = security.configuration();
const DEMO_IDS = new Set(['usr_admin', 'usr_buyer', 'usr_producer', 'usr_courier', 'usr_supplier_ng']);
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const LEGACY_JSON_PATH = path.join(path.dirname(STORE_PATH), 'store.json');
if (process.platform !== 'win32') process.umask(0o077);
const sqlite = new DatabaseSync(STORE_PATH);
const features = createFeatures(sqlite);
const authenticator = createAuthenticator(sqlite, STORE_PATH);
if (process.platform !== 'win32') fs.chmodSync(STORE_PATH, 0o600);
sqlite.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA trusted_schema = OFF;
  PRAGMA secure_delete = ON;
  PRAGMA busy_timeout = 3000;
  CREATE TABLE IF NOT EXISTS store_version (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL);
  INSERT OR IGNORE INTO store_version VALUES(1,0);
  CREATE TABLE IF NOT EXISTS store_mode (id INTEGER PRIMARY KEY CHECK(id=1), environment TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, role TEXT NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, supplier_id TEXT NOT NULL REFERENCES users(id), category TEXT NOT NULL, status TEXT NOT NULL, currency TEXT NOT NULL, data TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS idx_products_market ON products(category, status, currency);
  CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, number TEXT NOT NULL, buyer_id TEXT NOT NULL REFERENCES users(id), seller_id TEXT NOT NULL REFERENCES users(id), product_id TEXT NOT NULL, status TEXT NOT NULL, currency TEXT NOT NULL, total INTEGER NOT NULL, created_at TEXT NOT NULL, data TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS idx_orders_parties ON orders(buyer_id, seller_id, created_at);
  CREATE TABLE IF NOT EXISTS conversations (id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), buyer_id TEXT NOT NULL REFERENCES users(id), seller_id TEXT NOT NULL REFERENCES users(id), data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS deliveries (id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), courier_id TEXT REFERENCES users(id), status TEXT NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS payments (id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), status TEXT NOT NULL, currency TEXT NOT NULL, amount INTEGER NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS disputes (id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), status TEXT NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), status TEXT NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS audit_logs (id TEXT PRIMARY KEY, actor_id TEXT NOT NULL REFERENCES users(id), entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS notifications (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), created_at TEXT NOT NULL, data TEXT NOT NULL);
`);

const now = () => new Date().toISOString();
const id = (prefix) => `${prefix}_${crypto.randomBytes(16).toString('hex')}`;
const asText = (value, max = 240) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const validNewPassword = value => typeof value === 'string' && value.trim().length >= 15 && value.length <= 256;
const money = (value) => Math.round(Number(value) * 100) / 100;
const sessions = security.createSecurityStore(sqlite);
const recovery = require('./recovery').createRecoveryStore(sqlite);
const monitor = require('./monitor')(sqlite);
const SUPPORTED_CURRENCIES = new Set([
  'DZD', 'AOA', 'BWP', 'BIF', 'CVE', 'KMF', 'CDF', 'DJF', 'EGP', 'ERN', 'ETB', 'GMD',
  'GHS', 'GNF', 'KES', 'LSL', 'LRD', 'LYD', 'MAD', 'MGA', 'MWK', 'MUR', 'MZN', 'NAD',
  'NGN', 'RWF', 'STN', 'SCR', 'SLE', 'SOS', 'ZAR', 'SSP', 'SDG', 'SZL', 'TZS', 'TND',
  'UGX', 'XAF', 'XOF', 'ZMW', 'ZWG', 'USD'
]);

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return { salt, hash: crypto.scryptSync(password, salt, 64, security.scryptOptions).toString('hex'), passwordVersion: 2 };
}

function seedDatabase() {
  const seller = { id: 'usr_producer', name: 'Nadine Moukouri', email: 'fournisseur@marchelink.demo', company: 'Sawa Distribution', role: 'seller', businessType: 'Grossiste agroalimentaire', country: 'Cameroun', currency: 'XAF', location: 'Akwa, Douala', phone: '+237 6 70 00 00 01', verificationStatus: 'APPROVED', status: 'ACTIVE', createdAt: now(), requiresSetup: true };
  const seller2 = { id: 'usr_supplier_ng', name: 'Chidi Okafor', email: 'lagos@marchelink.demo', company: 'Atlantic Trade & Supply', role: 'seller', businessType: 'Importateur et distributeur', country: 'Nigeria', currency: 'NGN', location: 'Apapa, Lagos', phone: '+234 801 000 0001', verificationStatus: 'APPROVED', status: 'ACTIVE', createdAt: now(), requiresSetup: true };
  const buyer = { id: 'usr_buyer', name: 'Moussa Tchoumi', email: 'acheteur@marchelink.demo', company: 'Marché Bonapriso', role: 'buyer', businessType: 'Commerce de détail', country: 'Cameroun', currency: 'XAF', location: 'Bonapriso, Douala', phone: '+237 6 90 00 00 02', status: 'ACTIVE', createdAt: now(), requiresSetup: true };
  const courier = { id: 'usr_courier', name: 'Patrick Ebanda', email: 'transport@marchelink.demo', company: 'Express Littoral', role: 'courier', businessType: 'Transporteur partenaire', country: 'Cameroun', currency: 'XAF', location: 'Douala', phone: '+237 6 90 00 00 03', status: 'ACTIVE', createdAt: now(), requiresSetup: true };
  const admin = { id: 'usr_admin', name: 'Équipe Marchélink', email: 'admin@marchelink.demo', company: 'Marchélink', role: 'admin', businessType: 'Administration', country: 'Afrique', currency: 'XAF', location: 'Douala', phone: '', status: 'ACTIVE', createdAt: now(), requiresSetup: true };
  const products = [
    { id: 'prd_rice_xaf', supplierId: seller.id, comparisonKey: 'riz-parfume-25kg', name: 'Riz parfumé — sac de 25 kg', category: 'Agroalimentaire', price: 18500, currency: 'XAF', unit: 'sac', minQuantity: 5, stock: 240, deliveryFee: 2500, location: 'Akwa, Douala · Cameroun', updatedAt: now(), description: 'Riz parfumé sélectionné pour la distribution et la restauration. Stock grossiste mis à jour chaque semaine.', emoji: '🍚', accent: 'millet', featured: true, status: 'ACTIVE' },
    { id: 'prd_rice_ngn', supplierId: seller2.id, comparisonKey: 'riz-parfume-25kg', name: 'Riz parfumé — sac de 25 kg', category: 'Agroalimentaire', price: 71500, currency: 'NGN', unit: 'sac', minQuantity: 10, stock: 480, deliveryFee: 0, location: 'Apapa, Lagos · Nigeria', updatedAt: now(), description: 'Riz parfumé pour acheteurs en volume. Retrait entrepôt ou devis transport transfrontalier.', emoji: '🍚', accent: 'millet', featured: true, status: 'ACTIVE' },
    { id: 'prd_oil_xaf', supplierId: seller.id, name: 'Huile végétale — bidon de 20 L', category: 'Agroalimentaire', price: 23800, currency: 'XAF', unit: 'bidon', minQuantity: 6, stock: 96, deliveryFee: 2500, location: 'Akwa, Douala · Cameroun', updatedAt: now(), description: 'Huile alimentaire scellée, conditionnée pour commerces, hôtels et cuisines professionnelles.', emoji: '🫙', accent: 'honey', featured: true, status: 'ACTIVE' },
    { id: 'prd_sugar_xaf', supplierId: seller.id, name: 'Sucre blanc raffiné — sac de 50 kg', category: 'Agroalimentaire', price: 32500, currency: 'XAF', unit: 'sac', minQuantity: 4, stock: 110, deliveryFee: 3000, location: 'Bonabéri, Douala · Cameroun', updatedAt: now(), description: 'Sucre raffiné pour boulangeries, grossistes et unités de transformation.', emoji: '🧂', accent: 'cashew', featured: true, status: 'ACTIVE' },
    { id: 'prd_water_xaf', supplierId: seller.id, name: 'Eau minérale — carton de 12 × 1,5 L', category: 'Boissons', price: 4200, currency: 'XAF', unit: 'carton', minQuantity: 20, stock: 350, deliveryFee: 1500, location: 'Douala · Cameroun', updatedAt: now(), description: 'Cartons prêts pour commerces, bureaux, événements et hôtellerie.', emoji: '💧', accent: 'okra', featured: false, status: 'ACTIVE' },
    { id: 'prd_soap_xaf', supplierId: seller2.id, name: 'Savon multiusage — carton de 24', category: 'Hygiène', price: 28900, currency: 'NGN', unit: 'carton', minQuantity: 8, stock: 75, deliveryFee: 0, location: 'Lagos · Nigeria', updatedAt: now(), description: 'Cartons scellés pour détaillants, distributeurs et acheteurs institutionnels.', emoji: '🧼', accent: 'hibiscus', featured: false, status: 'ACTIVE' },
    { id: 'prd_boxes_xof', supplierId: seller.id, name: 'Cartons d’expédition — lot de 100', category: 'Emballage', price: 37500, currency: 'XOF', unit: 'lot', minQuantity: 2, stock: 62, deliveryFee: 5000, location: 'Douala · Cameroun', updatedAt: now(), description: 'Emballages kraft pour expédition, commerce en ligne et préparation de commandes.', emoji: '📦', accent: 'mango', featured: false, status: 'ACTIVE' },
    { id: 'prd_cement_xaf', supplierId: seller.id, name: 'Ciment Portland — sac de 50 kg', category: 'BTP & industrie', price: 5100, currency: 'XAF', unit: 'sac', minQuantity: 40, stock: 900, deliveryFee: 12000, location: 'Bassa, Douala · Cameroun', updatedAt: now(), description: 'Stock chantier pour distributeurs, entreprises de construction et grands projets.', emoji: '🧱', accent: 'peanut', featured: false, status: 'ACTIVE' },
    { id: 'prd_lube_ngn', supplierId: seller2.id, name: 'Lubrifiant industriel — fût de 20 L', category: 'BTP & industrie', price: 145000, currency: 'NGN', unit: 'fût', minQuantity: 2, stock: 32, deliveryFee: 0, location: 'Lagos · Nigeria', updatedAt: now(), description: 'Fûts scellés pour ateliers, flottes et opérations industrielles. Certificat disponible sur demande.', emoji: '⚙️', accent: 'tomato', featured: false, status: 'ACTIVE' }
  ];
  const order = { id: 'ord_80421', number: 'ML-DLA-2026-00421', buyerId: buyer.id, sellerId: seller.id, productId: products[0].id, productName: products[0].name, quantity: 12, unit: 'sac', unitPrice: products[0].price, currency: 'XAF', subtotal: 222000, deliveryFee: products[0].deliveryFee, platformFee: 0, total: 224500, status: 'preparing', deliveryMethod: 'delivery', location: buyer.location, note: 'Livraison souhaitée en matinée.', createdAt: new Date(Date.now() - 86400000 * 2).toISOString() };
  const history = [
    { product: products[2], quantity: 12 }, { product: products[3], quantity: 8 },
    { product: products[4], quantity: 40 }, { product: products[5], quantity: 10 },
    { product: products[6], quantity: 40 }
  ].map((entry, index) => {
    const date = new Date(); date.setMonth(date.getMonth() - (index + 1)); date.setDate(10 + index);
    const subtotal = money(entry.product.price * entry.quantity); const deliveryFee = entry.product.deliveryFee || 0;
    return { id: `ord_demo_${index + 1}`, number: `ML-DLA-2026-00${422 + index}`, buyerId: buyer.id, sellerId: seller.id, productId: entry.product.id, productName: entry.product.name, quantity: entry.quantity, unit: entry.product.unit, unitPrice: entry.product.price, currency: entry.product.currency, subtotal, deliveryFee, platformFee: 0, total: subtotal + deliveryFee, status: 'completed', deliveryMethod: 'pickup', location: buyer.location, note: '', createdAt: date.toISOString() };
  });
  const conversations = [{ id: 'cnv_80421', orderId: order.id, buyerId: buyer.id, sellerId: seller.id, updatedAt: now(), messages: [
    { id: id('msg'), senderId: buyer.id, text: 'Bonjour Nadine, pouvez-vous confirmer le créneau de livraison pour les sacs de riz ?', createdAt: new Date(Date.now() - 3600000 * 4).toISOString() },
    { id: id('msg'), senderId: seller.id, text: 'Bonjour Moussa, la préparation sera terminée demain. Je vous confirme le départ.', createdAt: new Date(Date.now() - 3600000 * 3).toISOString() }
  ] }];
  return { seedVersion: 2, users: [seller, seller2, buyer, courier, admin], products, orders: [order, ...history], conversations, deliveries: [{ id: 'dlv_80421', orderId: order.id, courierId: courier.id, status: 'assigned', fee: order.deliveryFee, pickup: seller.location, destination: buyer.location, createdAt: order.createdAt }], payments: [{ id: 'pay_80421', orderId: order.id, method: 'Virement', amount: order.total, currency: order.currency, reference: 'TRF-8841', status: 'declared', declaredAt: order.createdAt, verifiedAt: null }], disputes: [], auditLogs: [], notifications: [] };
}

function migrateState(loaded) {
  if ((loaded.seedVersion || 0) < 2 && loaded.users?.some((user) => ['usr_producer', 'usr_buyer'].includes(user.id))) {
    const seeded = seedDatabase();
    const oldDemoProducts = new Set(['prd_mangue', 'prd_cajou', 'prd_bissap', 'prd_mil', 'prd_miel', 'prd_gombo', 'prd_tomate', 'prd_arachide']);
    const oldDemoOrders = new Set(['ord_80421', 'ord_demo_1', 'ord_demo_2', 'ord_demo_3', 'ord_demo_4', 'ord_demo_5']);
    const oldDemoConversations = new Set(['cnv_80421']);
    seeded.users.push(...(loaded.users || []).filter((user) => !['usr_producer', 'usr_buyer', 'usr_courier', 'usr_admin', 'usr_supplier_ng'].includes(user.id)));
    seeded.products.push(...(loaded.products || []).filter((product) => !oldDemoProducts.has(product.id)));
    seeded.orders.push(...(loaded.orders || []).filter((order) => !oldDemoOrders.has(order.id)));
    seeded.conversations.push(...(loaded.conversations || []).filter((conversation) => !oldDemoConversations.has(conversation.id)));
    seeded.auditLogs = loaded.auditLogs || []; seeded.notifications = loaded.notifications || []; seeded.reviews = loaded.reviews || [];
    return seeded;
  }
  loaded.seedVersion ||= 2;
  loaded.deliveries ||= []; loaded.payments ||= []; loaded.disputes ||= []; loaded.reviews ||= []; loaded.auditLogs ||= []; loaded.notifications ||= [];
  return loaded;
}

const versionQuery = sqlite.prepare('SELECT revision FROM store_version WHERE id=1');
let loadedRevision;
function readTable(table) { return sqlite.prepare(`SELECT data FROM ${table}`).all().map((row) => JSON.parse(row.data)); }
function readSqliteState() {
  sqlite.exec('BEGIN');
  try {
    const { revision } = versionQuery.get();
    const state = { seedVersion: 2, users: readTable('users'), products: readTable('products'), orders: readTable('orders'), conversations: readTable('conversations'), deliveries: readTable('deliveries'), payments: readTable('payments'), disputes: readTable('disputes'), reviews: readTable('reviews'), auditLogs: readTable('audit_logs'), notifications: readTable('notifications') };
    sqlite.exec('COMMIT');
    loadedRevision = revision;
    return state;
  } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
}
function persistState(state, beforeCommit) {
  const tables = ['notifications', 'audit_logs', 'reviews', 'disputes', 'payments', 'deliveries', 'conversations', 'orders', 'products', 'users'];
  const insert = {
    users: sqlite.prepare('INSERT INTO users (id,email,role,data) VALUES (?,?,?,?)'),
    products: sqlite.prepare('INSERT INTO products (id,supplier_id,category,status,currency,data) VALUES (?,?,?,?,?,?)'),
    orders: sqlite.prepare('INSERT INTO orders (id,number,buyer_id,seller_id,product_id,status,currency,total,created_at,data) VALUES (?,?,?,?,?,?,?,?,?,?)'),
    conversations: sqlite.prepare('INSERT INTO conversations (id,order_id,buyer_id,seller_id,data) VALUES (?,?,?,?,?)'),
    deliveries: sqlite.prepare('INSERT INTO deliveries (id,order_id,courier_id,status,data) VALUES (?,?,?,?,?)'),
    payments: sqlite.prepare('INSERT INTO payments (id,order_id,status,currency,amount,data) VALUES (?,?,?,?,?,?)'),
    disputes: sqlite.prepare('INSERT INTO disputes (id,order_id,status,data) VALUES (?,?,?,?)'),
    reviews: sqlite.prepare('INSERT INTO reviews (id,order_id,status,data) VALUES (?,?,?,?)'),
    audit_logs: sqlite.prepare('INSERT INTO audit_logs (id,actor_id,entity_type,entity_id,data) VALUES (?,?,?,?,?)'),
    notifications: sqlite.prepare('INSERT INTO notifications (id,user_id,created_at,data) VALUES (?,?,?,?)')
  };
  sqlite.exec('BEGIN IMMEDIATE');
  try {
    const written = sqlite.prepare('UPDATE store_version SET revision=revision+1 WHERE id=1 AND revision=?').run(loadedRevision);
    if (!written.changes) throw security.problem(409, 'Les données viennent de changer. Actualisez puis réessayez.');
    for (const table of tables) sqlite.exec(`DELETE FROM ${table}`);
    for (const row of state.users) insert.users.run(row.id, row.email.toLowerCase(), row.role, JSON.stringify(row));
    for (const row of state.products) insert.products.run(row.id, row.supplierId, row.category, row.status || 'ACTIVE', row.currency || 'XAF', JSON.stringify(row));
    for (const row of state.orders) insert.orders.run(row.id, row.number || row.id, row.buyerId, row.sellerId, row.productId, row.status, row.currency || 'XAF', Math.round(Number(row.total) || 0), row.createdAt || now(), JSON.stringify(row));
    for (const row of state.conversations) insert.conversations.run(row.id, row.orderId, row.buyerId, row.sellerId, JSON.stringify(row));
    for (const row of state.deliveries || []) insert.deliveries.run(row.id, row.orderId, row.courierId || null, row.status, JSON.stringify(row));
    for (const row of state.payments || []) insert.payments.run(row.id, row.orderId, row.status, row.currency || 'XAF', Math.round(Number(row.amount) || 0), JSON.stringify(row));
    for (const row of state.disputes || []) insert.disputes.run(row.id, row.orderId, row.status, JSON.stringify(row));
    for (const row of state.reviews || []) insert.reviews.run(row.id, row.orderId, row.status, JSON.stringify(row));
    for (const row of state.auditLogs || []) insert.audit_logs.run(row.id, row.actorId, row.entityType, row.entityId, JSON.stringify(row));
    for (const row of state.notifications || []) insert.notifications.run(row.id, row.userId, row.createdAt || now(), JSON.stringify(row));
    if (beforeCommit) beforeCommit();
    sqlite.exec('COMMIT');
    loadedRevision++;
  } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
}
function loadDatabase() {
  try {
    const stored = readSqliteState();
    const environment = IS_PRODUCTION ? 'production' : 'demo';
    const mode = sqlite.prepare('SELECT environment FROM store_mode WHERE id=1');
    if (mode.get() && mode.get().environment !== environment) throw new Error('Cette base appartient à un autre environnement.');
    if (IS_PRODUCTION && stored.users.some(u => DEMO_IDS.has(u.id) || u.email.toLowerCase().endsWith('@marchelink.demo'))) {
      throw new Error('Base de démonstration refusée en production. Utilisez une base de production distincte.');
    }
    sqlite.prepare('INSERT OR IGNORE INTO store_mode VALUES(1,?)').run(environment);
    if (mode.get().environment !== environment) throw new Error('Cette base appartient à un autre environnement.');
    if (stored.users.length) {
      const migrated = migrateState(stored);
      if (migrated !== stored) persistState(migrated);
      return migrated;
    }
    let initial;
    if (IS_PRODUCTION) {
      const email = asText(process.env.INITIAL_ADMIN_EMAIL, 254).toLowerCase();
      const password = process.env.INITIAL_ADMIN_PASSWORD || '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.endsWith('@marchelink.demo') || !validNewPassword(password)) {
        throw new Error('Première initialisation : fournissez INITIAL_ADMIN_EMAIL et INITIAL_ADMIN_PASSWORD (15 à 256 caractères).');
      }
      initial = stored;
      initial.users.push({ id: id('usr'), role: 'admin', status: 'ACTIVE', email, name: 'Administration', company: 'Marchélink', currency: 'XAF', createdAt: now(), ...hashPassword(password) });
    } else if (fs.existsSync(LEGACY_JSON_PATH)) initial = migrateState(JSON.parse(fs.readFileSync(LEGACY_JSON_PATH, 'utf8')));
    else initial = seedDatabase();
    persistState(initial); return initial;
  } catch (error) { throw new Error(`Cannot open database at ${STORE_PATH}: ${error.message}`); }
}

let db = loadDatabase();
delete process.env.INITIAL_ADMIN_PASSWORD;
// Old fixture credentials were shared publicly. Require individual enrollment.
const expiredFixtures = db.users.filter(u => DEMO_IDS.has(u.id) && !u.passwordVersion && !u.requiresSetup);
if (expiredFixtures.length) {
  for (const user of expiredFixtures) {
    delete user.hash;
    delete user.salt;
    user.requiresSetup = true;
  }
  persistState(db, () => {
    for (const user of expiredFixtures) sessions.revoke(user.id);
  });
}
function refreshState() {
  if (versionQuery.get().revision !== loadedRevision) db = readSqliteState();
}
function persist(beforeCommit) {
  try { persistState(db, beforeCommit); }
  catch (error) { db = readSqliteState(); throw error; }
}

function safeUser(user) {
  if (!user) return null;
  const fields = ['id', 'email', 'name', 'company', 'role', 'businessType', 'country', 'currency', 'location', 'phone', 'requiresSetup', 'verificationStatus', 'status', 'createdAt', 'verificationReason', 'reviewedAt', 'reviewedBy'];
  return Object.fromEntries(fields.map(key => [key, user[key]]));
}

function currentUser(req) {
  const userId = sessions.userId(req);
  return db.users.find(user => user.id === userId && user.status === 'ACTIVE' && !user.requiresSetup) || null;
}

function send(res, status, data, headers = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(body);
}

function fail(res, status, message) { send(res, status, { error: message }); }

function requireAuth(req, res) {
  const user = currentUser(req);
  if (!user) fail(res, 401, 'Connectez-vous pour continuer.');
  return user;
}

function orderForUser(order, user) {
  const other = db.users.find((entry) => entry.id === (user.id === order.buyerId ? order.sellerId : order.buyerId));
  const payment = (db.payments || []).find((entry) => entry.orderId === order.id);
  const review = (db.reviews || []).find((entry) => entry.orderId === order.id && entry.reviewerId === order.buyerId);
  const delivery = (db.deliveries || []).find((entry) => entry.orderId === order.id);
  return { ...order, counterparty: other ? other.company : 'Partenaire', payment: payment || null, review: review || null, delivery: delivery || null };
}

function unreadMessageCount(userId, conversations = db.conversations) {
  return conversations.reduce((total, conversation) => {
    if (conversation.buyerId !== userId && conversation.sellerId !== userId) return total;
    return total + conversation.messages.filter((message) => message.senderId !== userId && !message.readAt).length;
  }, 0);
}

function missionOrder(orderId) {
  const order = db.orders.find(item => item.id === orderId);
  return order ? { number: order.number, productName: order.productName, status: order.status } : null;
}

function bootstrap(user) {
  const products = db.products.filter((product) => {
    if (user.role === 'admin') return true;
    const supplier = db.users.find((entry) => entry.id === product.supplierId);
    return product.status !== 'INACTIVE' && supplier?.status === 'ACTIVE' && supplier.verificationStatus === 'APPROVED';
  }).map((product) => {
    const supplier = db.users.find((entry) => entry.id === product.supplierId);
    return { ...product, supplierCompany: supplier?.company || 'Partenaire Marchélink', supplierName: supplier?.name || '' };
  });
  const orders = db.orders.filter((item) => user.role === 'admin' || item.buyerId === user.id || item.sellerId === user.id).map((item) => orderForUser(item, user)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const conversations = db.conversations.filter((item) => item.buyerId === user.id || item.sellerId === user.id).map((item) => {
    const other = db.users.find((entry) => entry.id === (item.buyerId === user.id ? item.sellerId : item.buyerId));
    const order = db.orders.find((entry) => entry.id === item.orderId);
    return { ...item, unreadCount: item.messages.filter((message) => message.senderId !== user.id && !message.readAt).length, messages: item.messages.slice(-30), participant: other ? other.company : 'Partenaire', participantName: other ? other.name : '', productName: order ? order.productName : 'Échange Marchélink' };
  }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const unreadMessages = unreadMessageCount(user.id);
  const unreadNotifications = (db.notifications || []).filter((item) => item.userId === user.id && !item.read).length;
  const suppliers = user.role === 'buyer' ? db.users.filter((item) => item.role === 'seller' && item.verificationStatus === 'APPROVED' && item.status === 'ACTIVE').map((supplier) => {
    const offers = products.filter((product) => product.supplierId === supplier.id);
    const finalOrders = db.orders.filter((order) => order.sellerId === supplier.id && ['completed', 'rejected', 'disputed'].includes(order.status));
    const completedOrders = finalOrders.filter((order) => order.status === 'completed').length;
    const approvedReviews = (db.reviews || []).filter((review) => review.targetId === supplier.id && review.status === 'approved');
    const averageRating = approvedReviews.length ? Math.round(approvedReviews.reduce((sum, review) => sum + review.rating, 0) / approvedReviews.length * 10) / 10 : null;
    const completionRate = finalOrders.length ? Math.round(completedOrders / finalOrders.length * 100) : null;
    const reliabilityScore = finalOrders.length >= 5 && approvedReviews.length >= 3
      ? Math.round((averageRating / 5 * 0.7 + completedOrders / finalOrders.length * 0.3) * 100)
      : null;
    return {
      id: supplier.id, company: supplier.company, businessType: supplier.businessType || 'Entreprise', country: supplier.country || 'Afrique',
      location: supplier.location || supplier.country || 'Afrique', createdAt: supplier.createdAt,
      offerCount: offers.length, categories: [...new Set(offers.map((product) => product.category))],
      completedOrders, finalOrderCount: finalOrders.length, completionRate, averageRating,
      reviewCount: approvedReviews.length, reliabilityScore
    };
  }).sort((a, b) => (b.reliabilityScore ?? -1) - (a.reliabilityScore ?? -1) || (b.averageRating ?? -1) - (a.averageRating ?? -1) || b.completedOrders - a.completedOrders) : undefined;
  const ownProducts = db.products.filter((item) => item.supplierId === user.id);
  const received = db.orders.filter((item) => item.sellerId === user.id);
  const placed = db.orders.filter((item) => item.buyerId === user.id);
  const relevant = user.role === 'seller' ? received : user.role === 'buyer' ? placed : orders;
  const month = now().slice(0, 7);
  const monthValue = relevant.filter(item => item.createdAt.startsWith(month) && item.currency === (user.currency || 'XAF') &&
    !['cancelled', 'rejected'].includes(item.status)).reduce((sum, item) => sum + item.total, 0);
  const result = { revision: loadedRevision, user: safeUser(user), totpEnabled: authenticator.enabled(user.id), products, orders, conversations, stats: {
    productCount: user.role === 'seller' ? ownProducts.length : products.length,
    activeOrders: orders.filter((item) => ['pending_supplier', 'awaiting_buyer_approval', 'accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery'].includes(item.status)).length,
    pendingOrders: user.role === 'seller' ? received.filter((item) => item.status === 'pending_supplier').length : 0,
    monthValue, currency: user.currency || 'XAF', totalOrders: user.role === 'seller' ? received.length : user.role === 'buyer' ? placed.length : orders.length,
    unreadMessages, unreadNotifications
  } };
  result.notifications = (db.notifications || []).filter((item) => item.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
  if (suppliers) result.suppliers = suppliers;
  if (user.role === 'admin') {
    result.admin = { securityEvents: monitor.recent(), promoCodes: features.promos(), users: db.users.map(safeUser), pendingSuppliers: db.users.filter((item) => item.role === 'seller' && item.verificationStatus === 'PENDING_REVIEW').map(safeUser), payments: db.payments || [], disputes: db.disputes || [], reviews: db.reviews || [], auditLogs: (db.auditLogs || []).slice(-40).reverse(), deliveryQueue: db.deliveries || [] };
  }
  if (user.role === 'courier') result.missions = (db.deliveries || []).filter((item) => item.courierId === user.id).map((delivery) => ({ ...delivery, order: missionOrder(delivery.orderId) }));
  return result;
}

function cancelDelivery(orderId) {
  const delivery = db.deliveries.find(item => item.orderId === orderId);
  if (delivery) {
    delivery.status = 'cancelled';
    delivery.courierId = null;
  }
}

function statusChange(order, user, status) {
  const sellerTransitions = { pending_supplier: ['accepted', 'rejected'], accepted: ['preparing'], preparing: [order.deliveryMethod === 'delivery' ? 'out_for_delivery' : 'ready_for_pickup'] };
  const buyerTransitions = { pending_supplier: ['cancelled'], ready_for_pickup: ['completed'], delivered: ['completed'] };
  if (order.sellerId === user.id && (sellerTransitions[order.status] || []).includes(status)) return true;
  if (order.buyerId === user.id && (buyerTransitions[order.status] || []).includes(status)) return true;
  return false;
}

function audit(actor, action, entityType, entityId, before = null, after = null) {
  db.auditLogs ||= [];
  db.auditLogs.push({ id: id('aud'), actorId: actor.id, action, entityType, entityId, before, after, createdAt: now() });
  if (db.auditLogs.length > 1000) db.auditLogs.splice(0, db.auditLogs.length - 1000);
}

async function api(req, res, url) {
  const route = url.pathname;
  const ip = req.clientAddress;
  const origin = ORIGIN?.origin || 'http://' + req.headers.host;
  const mutation = ['POST', 'PATCH', 'DELETE'].includes(req.method);
  req.area = 'csrf';
  if (req.headers.origin !== undefined && req.headers.origin !== origin) return fail(res, 403, 'Origine refusée.');
  if (mutation) {
    security.checkMutationHeaders(req, origin);
    sessions.limit('write:' + ip, 240, 60_000);
    if (route.startsWith('/api/auth/') && route !== '/api/auth/logout') sessions.limit('auth:' + ip, 60, 15 * 60_000);
  } else sessions.limit('read:' + ip, 600, 60_000);
  // Finish reading the request before checking ownership, stock and state transitions.
  const input = mutation ? await security.readMutation(req) : {};
  refreshState();
  if (mutation && sessions.userId(req)) sessions.checkCsrf(req);
  req.area = 'private';
  if (mutation) security.validateForm(input, route);

  if (route === '/api/health' && req.method === 'GET') return send(res, 200, { ok: true, name: 'Marchélink' });
  let photoMatch = route.match(/^\/api\/products\/([^/]+)\/photo$/);
  if (photoMatch && req.method === 'GET') {
    const product = db.products.find(item => item.id === photoMatch[1]);
    const supplier = product && db.users.find(item => item.id === product.supplierId);
    if (!product || product.status === 'INACTIVE' || supplier?.status !== 'ACTIVE' || supplier.verificationStatus !== 'APPROVED') return fail(res, 404, 'Photo introuvable.');
    const photo = features.readPhoto(product.id);
    if (!photo) return fail(res, 404, 'Photo introuvable.');
    res.writeHead(200, { 'Content-Type': photo.mime, 'Content-Length': photo.image.length, 'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' });
    res.end(photo.image); return;
  }
  if (route === '/api/session' && req.method === 'GET') {
    const user = currentUser(req);
    return send(res, 200, { user: safeUser(user), demoEnabled: false }, user ? { 'X-CSRF-Token': sessions.csrf(req) } : {});
  }
  if (route === '/api/auth/login' && req.method === 'POST') {
    req.area = 'login';
    security.onlyFields(input, ['email', 'password']);
    const body = input;
    const email = asText(body.email, 254).toLowerCase();
    const password = body.password;
    if (typeof password !== 'string' || !password || password.length > 256) return fail(res, 401, 'Adresse e-mail ou mot de passe incorrect.');
    const key = 'login:' + email;
    sessions.limit(key, 8, 15 * 60_000);
    const user = db.users.find(entry => entry.email.toLowerCase() === email && !entry.requiresSetup);
    const legacy = !!user && !user.passwordVersion;
    const derived = await security.derive(password, user?.salt || 'marchelink-unknown-account', legacy);
    const expected = user ? Buffer.from(user.hash, 'hex') : Buffer.alloc(64);
    const valid = expected.length === derived.length && crypto.timingSafeEqual(derived, expected);
    const upgrade = legacy && valid ? await security.passwordRecord(password) : null;
    refreshState();
    const active = user && db.users.find(entry => entry.id === user.id && entry.hash === user.hash && entry.status === 'ACTIVE');
    if (!valid || !active) {
      return fail(res, 401, 'Adresse e-mail ou mot de passe incorrect.');
    }
    if (upgrade) { Object.assign(active, upgrade); persist(); }
    sessions.reset(key);
    if (authenticator.enabled(active.id)) return send(res, 200, { requiresOtp: true, challenge: authenticator.challenge(active.id) });
    return send(res, 200, { user: safeUser(active) }, sessions.login(req, active.id));
  }
  if (route === '/api/auth/totp/complete' && req.method === 'POST') {
    req.area = 'login';
    security.onlyFields(input, ['token', 'otp']);
    sessions.limit('totp-complete:' + ip, 20, 15 * 60_000);
    const owner = authenticator.complete(input.token, input.otp);
    const account = owner && db.users.find(item => item.id === owner && item.status === 'ACTIVE' && !item.requiresSetup);
    if (!account) return fail(res, 401, 'Code incorrect ou expiré.');
    audit(account, 'totp_login', 'user', account.id); persist();
    return send(res, 200, { user: safeUser(account) }, sessions.login(req, account.id));
  }
  if (route === '/api/auth/reset' && req.method === 'POST') {
    req.area = 'reset';
    security.onlyFields(input, ['token', 'password']);
    sessions.limit('reset:' + ip, 10, 15 * 60_000);
    if (!validNewPassword(input.password)) return fail(res, 400, 'Choisissez un mot de passe de 15 à 256 caractères.');
    const owner = recovery.owner(input.token);
    const credentials = await security.passwordRecord(input.password);
    refreshState();
    const user = db.users.find(u => u.id === owner && u.status === 'ACTIVE');
    if (!user) return fail(res, 400, 'Lien invalide ou expiré.');
    Object.assign(user, credentials);
    delete user.requiresSetup;
    audit(user, 'password_reset', 'user', user.id);
    persist(() => {
      recovery.consume(owner, input.token);
      authenticator.disable(owner);
      sessions.revoke(owner);
      sessions.reset('login:' + user.email.toLowerCase());
    });
    return send(res, 200, { ok: true }, { 'Set-Cookie': sessions.logout(req) });
  }
  if (route === '/api/auth/register' && req.method === 'POST') {
    const body = input;
    const name = asText(body.name, 80);
    const company = asText(body.company, 100);
    const email = asText(body.email, 254).toLowerCase();
    security.onlyFields(body, ['name', 'company', 'email', 'password', 'role', 'currency', 'country', 'location', 'businessType', 'phone']);
    sessions.limit('register:' + ip, 8, 60 * 60_000);
    const password = typeof body.password === 'string' ? body.password : '';
    const role = body.role === 'seller' ? 'seller' : body.role === 'buyer' ? 'buyer' : '';
    const currency = asText(body.currency || 'XAF', 3).toUpperCase();
    if (name.length < 2 || company.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.endsWith('@marchelink.demo') || !validNewPassword(password) || !role || !SUPPORTED_CURRENCIES.has(currency)) return fail(res, 400, 'Vérifiez les informations, le mot de passe et la devise.');
    const credentials = await security.passwordRecord(password);
    refreshState();
    if (db.users.some((entry) => entry.email.toLowerCase() === email)) return fail(res, 409, 'Cette adresse e-mail possède déjà un compte.');
    const user = { id: id('usr'), name, company, email, role, businessType: asText(body.businessType || 'Entreprise', 80), country: asText(body.country || 'Cameroun', 60), currency, location: asText(body.location || 'Douala', 100), phone: asText(body.phone, 30), verificationStatus: role === 'seller' ? 'PENDING_REVIEW' : undefined, status: 'ACTIVE', createdAt: now(), ...credentials };
    db.users.push(user); persist();
    return send(res, 201, { user: safeUser(user) }, sessions.login(req, user.id));
  }
  if (route === '/api/auth/logout' && req.method === 'POST') {
    security.onlyFields(input, []);
    return send(res, 200, { ok: true }, { 'Set-Cookie': sessions.logout(req) });
  }

  if (route.startsWith('/api/admin/')) req.area = 'admin';
  const user = requireAuth(req, res);
  if (!user) return;
  if (route === '/api/auth/totp/setup' && req.method === 'POST') {
    security.onlyFields(input, ['currentPassword']);
    sessions.limit('totp-setup:' + user.id, 5, 15 * 60_000);
    if (typeof input.currentPassword !== 'string' || !input.currentPassword) return fail(res, 400, 'Mot de passe actuel requis.');
    const derived = await security.derive(input.currentPassword, user.salt, !user.passwordVersion);
    if (!crypto.timingSafeEqual(derived, Buffer.from(user.hash, 'hex'))) return fail(res, 403, 'Mot de passe actuel incorrect.');
    const setup = authenticator.begin(user.id, user.email);
    audit(user, 'totp_setup_started', 'user', user.id); persist();
    return send(res, 200, setup);
  }
  if (route === '/api/auth/totp/confirm' && req.method === 'POST') {
    security.onlyFields(input, ['otp']);
    sessions.limit('totp-confirm:' + user.id, 8, 15 * 60_000);
    if (!authenticator.confirm(user.id, input.otp)) return fail(res, 400, 'Code incorrect. Vérifiez l’heure de votre téléphone.');
    audit(user, 'totp_enabled', 'user', user.id); persist();
    return send(res, 200, { ok: true });
  }
  if (route === '/api/auth/totp/disable' && req.method === 'POST') {
    security.onlyFields(input, ['currentPassword']);
    sessions.limit('totp-disable:' + user.id, 5, 15 * 60_000);
    if (typeof input.currentPassword !== 'string' || !input.currentPassword) return fail(res, 400, 'Mot de passe actuel requis.');
    const derived = await security.derive(input.currentPassword, user.salt, !user.passwordVersion);
    if (!crypto.timingSafeEqual(derived, Buffer.from(user.hash, 'hex'))) return fail(res, 403, 'Mot de passe actuel incorrect.');
    authenticator.disable(user.id);
    audit(user, 'totp_disabled', 'user', user.id); persist(() => sessions.revoke(user.id));
    return send(res, 200, { ok: true }, { 'Set-Cookie': sessions.logout(req) });
  }
  if (route === '/api/auth/password' && req.method === 'POST') {
    req.area = 'login';
    security.onlyFields(input, ['currentPassword', 'password']);
    sessions.limit('change:' + user.id, 5, 15 * 60_000);
    if (!input.currentPassword || !validNewPassword(input.password) || input.password === input.currentPassword) {
      return fail(res, 400, 'Choisissez un nouveau mot de passe différent de 15 à 256 caractères.');
    }
    const previousHash = user.hash;
    const derived = await security.derive(input.currentPassword, user.salt, !user.passwordVersion);
    if (!crypto.timingSafeEqual(derived, Buffer.from(previousHash, 'hex'))) return fail(res, 400, 'Mot de passe actuel incorrect.');
    const next = await security.passwordRecord(input.password);
    refreshState();
    const active = currentUser(req);
    if (!active || active.hash !== previousHash) return fail(res, 401, 'Session expirée.');
    Object.assign(active, next);
    audit(active, 'password_changed', 'user', active.id);
    persist(() => {
      sessions.revoke(active.id);
      recovery.revoke(active.id);
      sessions.reset('change:' + active.id);
    });
    return send(res, 200, { ok: true }, { 'Set-Cookie': sessions.logout(req) });
  }
  if (route === '/api/bootstrap' && req.method === 'GET') return send(res, 200, bootstrap(user));
  if (route === '/api/inbox/summary' && req.method === 'GET') {
    const unreadConversations = db.conversations.filter((item) => item.buyerId === user.id || item.sellerId === user.id);
    const recentUnreadMessages = unreadConversations.flatMap((conversation) => {
      const other = db.users.find((entry) => entry.id === (conversation.buyerId === user.id ? conversation.sellerId : conversation.buyerId));
      return conversation.messages.filter((message) => message.senderId !== user.id && !message.readAt).map((message) => ({
        id: message.id, conversationId: conversation.id, text: message.text, createdAt: message.createdAt,
        senderName: other?.name || 'Partenaire', senderCompany: other?.company || 'Marchélink'
      }));
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
    return send(res, 200, {
      userId: user.id, revision: loadedRevision,
      unreadMessages: unreadMessageCount(user.id),
      unreadNotifications: (db.notifications || []).filter((item) => item.userId === user.id && !item.read).length,
      conversationCounts: unreadConversations.map((conversation) => ({
        id: conversation.id,
        unreadCount: conversation.messages.filter((message) => message.senderId !== user.id && !message.readAt).length
      })),
      recentUnreadMessages
    });
  }
  const readConversationMatch = route.match(/^\/api\/conversations\/([^/]+)\/read$/);
  if (readConversationMatch && req.method === 'POST') {
    security.onlyFields(input, []);
    const conversation = db.conversations.find((item) => item.id === readConversationMatch[1] && (item.buyerId === user.id || item.sellerId === user.id));
    if (!conversation) return fail(res, 404, 'Conversation introuvable.');
    const readAt = now();
    for (const message of conversation.messages) if (message.senderId !== user.id && !message.readAt) message.readAt = readAt;
    for (const notification of db.notifications || []) if (notification.userId === user.id && notification.conversationId === conversation.id) notification.read = true;
    persist();
    return send(res, 200, { ok: true, unreadMessages: unreadMessageCount(user.id) });
  }
  if (route === '/api/notifications/read' && req.method === 'POST') {
    security.onlyFields(input, []);
    for (const notification of db.notifications || []) if (notification.userId === user.id) notification.read = true;
    persist(); return send(res, 200, { ok: true });
  }
  if (route.startsWith('/api/admin/') && user.role !== 'admin') return fail(res, 403, 'Accès réservé à l’équipe d’administration.');
  if (route === '/api/admin/promos' && req.method === 'GET') return send(res, 200, { promoCodes: features.promos() });
  if (route === '/api/admin/promos' && req.method === 'POST') {
    security.onlyFields(input, ['code', 'percent', 'maxUses', 'expiresAt']);
    const code = asText(input.code, 32).toUpperCase();
    const percent = security.integer(input.percent);
    const maxUses = security.integer(input.maxUses);
    const expiresAt = asText(input.expiresAt, 30);
    if (!/^[A-Z0-9_-]{4,32}$/.test(code) || percent < 1 || percent > 50 || maxUses < 1 || maxUses > 100000 || !Number.isInteger(percent) || !Number.isInteger(maxUses) || !Number.isFinite(Date.parse(expiresAt)) || Date.parse(expiresAt) <= Date.now()) return fail(res, 400, 'Code, remise, limite ou expiration invalide.');
    if (features.promos().some(item => item.code === code)) return fail(res, 409, 'Ce code existe déjà.');
    audit(user, 'promo_created', 'promo', code); persist(() => features.addPromo(code, percent, maxUses, new Date(expiresAt).toISOString()));
    return send(res, 201, { code });
  }
  if (route === '/api/admin/security' && req.method === 'GET') return send(res, 200, { events: monitor.recent() });
  if (route === '/api/admin/users' && req.method === 'GET') return send(res, 200, { users: db.users.map(safeUser) });
  if (route === '/api/admin/couriers' && req.method === 'POST') {
    security.onlyFields(input, ['name', 'email', 'company', 'location']);
    const name = asText(input.name, 80);
    const company = asText(input.company, 100);
    const location = asText(input.location, 100);
    const email = asText(input.email, 254).toLowerCase();
    if (name.length < 2 || company.length < 2 || location.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.endsWith('@marchelink.demo')) {
      return fail(res, 400, 'Vérifiez les informations du transporteur.');
    }
    if (db.users.some(item => item.email.toLowerCase() === email)) return fail(res, 409, 'Cette adresse est déjà enregistrée.');
    const courier = { id: id('usr'), name, company, location, email, role: 'courier', status: 'ACTIVE', requiresSetup: true,
      businessType: 'Transporteur partenaire', currency: user.currency, createdAt: now() };
    db.users.push(courier);
    audit(user, 'courier_invited', 'user', courier.id);
    let token;
    persist(() => { token = recovery.issue(courier.id); });
    return send(res, 201, { user: safeUser(courier), invitation: origin + '/#reset=' + token });
  }
  let adminMatch = route.match(/^\/api\/admin\/users\/([^/]+)\/verification$/);
  if (adminMatch && req.method === 'PATCH') {
    security.onlyFields(input, ['status', 'reason']);
    const target = db.users.find((item) => item.id === adminMatch[1] && item.role === 'seller');
    if (!target) return fail(res, 404, 'Dossier fournisseur introuvable.');
    const body = input; const nextStatus = asText(body.status, 20);
    if (!['APPROVED', 'REJECTED', 'SUSPENDED'].includes(nextStatus)) return fail(res, 400, 'Décision de validation invalide.');
    const before = target.verificationStatus; target.verificationStatus = nextStatus; target.status = nextStatus === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE';
    target.verificationReason = asText(body.reason, 300); target.reviewedAt = now(); target.reviewedBy = user.id;
    audit(user, `supplier_${nextStatus.toLowerCase()}`, 'user', target.id, { verificationStatus: before }, { verificationStatus: nextStatus, reason: target.verificationReason });
    persist(() => {
      if (nextStatus === 'SUSPENDED') { sessions.revoke(target.id); recovery.revoke(target.id); }
    });
    return send(res, 200, { user: safeUser(target) });
  }
  adminMatch = route.match(/^\/api\/admin\/payments\/([^/]+)\/verify$/);
  if (adminMatch && req.method === 'PATCH') {
    security.onlyFields(input, ['status', 'note']);
    const payment = (db.payments || []).find((item) => item.id === adminMatch[1]);
    if (!payment) return fail(res, 404, 'Déclaration de paiement introuvable.');
    const body = input; const nextStatus = body.status;
    if (!['verified', 'failed'].includes(nextStatus)) return fail(res, 400, 'Décision de paiement invalide.');
    if (payment.status !== 'declared') return fail(res, 409, 'Cette déclaration a déjà été traitée.');
    const order = db.orders.find(item => item.id === payment.orderId);
    if (nextStatus === 'verified' && (!order || order.total !== payment.amount || order.currency !== payment.currency ||
        !Number.isSafeInteger(order.total) || order.total < 1 || ['cancelled', 'rejected', 'disputed'].includes(order.status))) {
      return fail(res, 409, 'Vérifiez le montant, la devise et le statut de cette commande.');
    }
    const previous = payment.status; payment.status = nextStatus; payment.verifiedAt = now(); payment.verifiedBy = user.id; payment.reviewNote = asText(body.note, 300);
    audit(user, 'payment_reviewed', 'payment', payment.id, { status: previous }, { status: nextStatus, note: payment.reviewNote });
    persist(); return send(res, 200, { payment });
  }
  adminMatch = route.match(/^\/api\/admin\/disputes\/([^/]+)$/);
  if (adminMatch && req.method === 'PATCH') {
    security.onlyFields(input, ['status', 'resolution']);
    const dispute = (db.disputes || []).find((item) => item.id === adminMatch[1]);
    if (!dispute) return fail(res, 404, 'Signalement introuvable.');
    if (dispute.status !== 'open') return fail(res, 409, 'Ce dossier est déjà clôturé.');
    const body = input; const nextStatus = ['resolved', 'rejected'].includes(body.status) ? body.status : '';
    if (!nextStatus) return fail(res, 400, 'État du dossier invalide.');
    const order = db.orders.find(item => item.id === dispute.orderId);
    if (order?.status === 'disputed') order.status = dispute.previousStatus || (order.deliveredAt ? 'delivered' : 'completed');
    const previous = dispute.status; dispute.status = nextStatus; dispute.resolution = asText(body.resolution, 500); dispute.resolvedBy = user.id; dispute.resolvedAt = now();
    audit(user, 'dispute_resolved', 'dispute', dispute.id, { status: previous }, { status: nextStatus, resolution: dispute.resolution });
    persist(); return send(res, 200, { dispute });
  }
  adminMatch = route.match(/^\/api\/admin\/reviews\/([^/]+)$/);
  if (adminMatch && req.method === 'PATCH') {
    security.onlyFields(input, ['status']);
    const review = (db.reviews || []).find((item) => item.id === adminMatch[1]);
    if (!review) return fail(res, 404, 'Avis introuvable.');
    const body = input; const nextStatus = ['approved', 'rejected'].includes(body.status) ? body.status : '';
    if (!nextStatus) return fail(res, 400, 'Décision de modération invalide.');
    review.status = nextStatus; review.moderatedBy = user.id; review.moderatedAt = now(); audit(user, 'review_moderated', 'review', review.id, null, { status: nextStatus });
    persist(); return send(res, 200, { review });
  }
  if (route === '/api/admin/orders.csv' && req.method === 'GET') {
    const values = [['Numéro', 'Date', 'Acheteur', 'Fournisseur', 'Statut', 'Sous-total', 'Livraison', 'Total', 'Devise']];
    for (const order of db.orders) {
      const buyer = db.users.find((item) => item.id === order.buyerId); const seller = db.users.find((item) => item.id === order.sellerId);
      values.push([order.number || order.id, order.createdAt, buyer?.company || '', seller?.company || '', order.status, order.subtotal ?? order.total, order.deliveryFee || 0, order.total, order.currency || 'XAF']);
    }
    const csvText = value => {
      const text = String(value ?? '');
      return (/^\s*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text).replaceAll('"', '""');
    };
    const csv = values.map((row) => row.map((value) => `"${csvText(value)}"`).join(',')).join('\r\n');
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="marchelink-commandes.csv"', 'Cache-Control': 'no-store' }); res.end(`\uFEFF${csv}`); return;
  }
  if (route === '/api/products' && req.method === 'GET') {
    const query = asText(url.searchParams.get('q'), 100).toLowerCase();
    const category = asText(url.searchParams.get('category'), 60);
    const items = db.products.filter((item) => {
      const supplier = db.users.find((entry) => entry.id === item.supplierId);
      return (user.role === 'admin' || (item.status !== 'INACTIVE' && supplier?.status === 'ACTIVE' && supplier.verificationStatus === 'APPROVED')) && (!category || category === 'Tout' || item.category === category) && (!query || `${item.name} ${item.category} ${item.location} ${item.description}`.toLowerCase().includes(query));
    }).map((product) => {
      const supplier = db.users.find((entry) => entry.id === product.supplierId);
      return { ...product, supplierCompany: supplier?.company || 'Partenaire Marchélink', supplierName: supplier?.name || '' };
    });
    return send(res, 200, { products: items });
  }
  if (route === '/api/products' && req.method === 'POST') {
    security.onlyFields(input, ['name', 'unit', 'currency', 'category', 'price', 'stock', 'minQuantity', 'deliveryFee', 'location', 'description', 'emoji', 'accent']);
    if (user.role !== 'seller') return fail(res, 403, 'Seuls les fournisseurs peuvent publier des offres.');
    if (user.verificationStatus !== 'APPROVED') return fail(res, 403, 'Votre dossier fournisseur doit être validé avant publication.');
    const body = input;
    const currency = asText(body.currency || user.currency || 'XAF', 3).toUpperCase();
    const product = { id: id('prd'), supplierId: user.id, name: asText(body.name, 90), category: asText(body.category, 60), price: security.integer(body.price), currency, unit: asText(body.unit || 'unité', 24), minQuantity: security.integer(body.minQuantity), stock: security.integer(body.stock), deliveryFee: security.integer(body.deliveryFee ?? 0), location: asText(body.location || user.location, 100), description: asText(body.description, 600), emoji: asText(body.emoji || '📦', 8), accent: asText(body.accent || 'okra', 20), featured: false, status: 'ACTIVE', updatedAt: now() };
    if (!SUPPORTED_CURRENCIES.has(currency) || product.name.length < 2 || !product.category || !Number.isInteger(product.price) || product.price <= 0 || !Number.isInteger(product.deliveryFee) || product.deliveryFee < 0 || !Number.isInteger(product.minQuantity) || product.minQuantity < 1 || !Number.isInteger(product.stock) || product.stock < product.minQuantity) return fail(res, 400, 'Vérifiez le nom, le prix, la devise, le stock et la quantité minimale.');
    db.products.unshift(product); audit(user, 'offer_created', 'product', product.id, null, { name: product.name, price: product.price, currency }); persist();
    return send(res, 201, { product });
  }
  let match = route.match(/^\/api\/products\/([^/]+)$/);
  if (photoMatch && req.method === 'POST') {
    security.onlyFields(input, ['image']);
    const product = db.products.find(item => item.id === photoMatch[1]);
    if (!product) return fail(res, 404, 'Offre introuvable.');
    if (product.supplierId !== user.id || user.role !== 'seller' || user.verificationStatus !== 'APPROVED') return fail(res, 403, 'Cette photo appartient à une autre offre.');
    const photo = await features.photo(input.image);
    if (!photo) return fail(res, 400, 'Photo PNG, JPEG ou WebP de 1 Mio maximum requise.');
    product.photoUrl = '/api/products/' + encodeURIComponent(product.id) + '/photo';
    product.updatedAt = now();
    audit(user, 'photo_uploaded', 'product', product.id);
    persist(() => features.savePhoto(product.id, photo));
    return send(res, 200, { photoUrl: product.photoUrl });
  }
  if (match && req.method === 'PATCH') {
    security.onlyFields(input, ['id', 'name', 'unit', 'currency', 'category', 'price', 'stock', 'minQuantity', 'deliveryFee', 'location', 'description']);
    if (input.id !== undefined && input.id !== match[1]) return fail(res, 400, 'Offre incorrecte.');
    const product = db.products.find((item) => item.id === match[1]);
    if (!product) return fail(res, 404, 'Produit introuvable.');
    if (product.supplierId !== user.id && user.role !== 'admin') return fail(res, 403, 'Vous ne pouvez modifier que vos propres offres.');
    const body = input;
    if (user.role !== 'admin' && user.verificationStatus !== 'APPROVED') return fail(res, 403, 'Un compte fournisseur validé est requis.');
    const before = { name: product.name, price: product.price, currency: product.currency, stock: product.stock };
    const next = { ...product, name: asText(body.name, 90), category: asText(body.category, 60), price: security.integer(body.price), currency: asText(body.currency || product.currency || user.currency || 'XAF', 3).toUpperCase(), minQuantity: security.integer(body.minQuantity), stock: security.integer(body.stock), deliveryFee: security.integer(body.deliveryFee ?? product.deliveryFee ?? 0), location: asText(body.location, 100), description: asText(body.description, 600), updatedAt: now() };
    if (!next.name || !next.category || !Number.isInteger(next.price) || next.price <= 0 || !SUPPORTED_CURRENCIES.has(next.currency) || !Number.isInteger(next.deliveryFee) || next.deliveryFee < 0 || !Number.isInteger(next.minQuantity) || next.minQuantity < 1 || !Number.isInteger(next.stock) || next.stock < 0) return fail(res, 400, 'Informations d’offre invalides.');
    if (body.unit !== undefined) {
      const unit = asText(body.unit, 24);
      if (!unit) return fail(res, 400, 'Précisez l’unité.');
      next.unit = unit;
    }
    Object.assign(product, next); audit(user, 'offer_updated', 'product', product.id, before, { name: product.name, price: product.price, currency: product.currency, stock: product.stock }); persist(); return send(res, 200, { product });
  }
  if (match && req.method === 'DELETE') {
    security.onlyFields(input, []);
    const index = db.products.findIndex((item) => item.id === match[1]);
    if (index < 0) return fail(res, 404, 'Produit introuvable.');
    if (db.products[index].supplierId !== user.id && user.role !== 'admin') return fail(res, 403, 'Vous ne pouvez supprimer que vos propres offres.');
    if (db.orders.some((order) => order.productId === match[1] && !['completed', 'rejected', 'cancelled'].includes(order.status))) return fail(res, 409, 'Cette offre est liée à une commande en cours.');
    const removed = db.products.splice(index, 1)[0]; audit(user, 'offer_deleted', 'product', removed.id, { name: removed.name }, null); persist(() => features.deletePhoto(removed.id)); return send(res, 200, { ok: true });
  }
  if (route === '/api/orders' && req.method === 'POST') {
    if (user.role !== 'buyer') return fail(res, 403, 'Seuls les acheteurs peuvent passer commande.');
    const body = input;
    security.onlyFields(body, ['productId', 'offerVersion', 'quantity', 'deliveryMethod', 'deliveryAddress', 'note', 'code']);
    if (body.deliveryMethod !== undefined && !['pickup', 'delivery'].includes(body.deliveryMethod)) return fail(res, 400, 'Mode de remise invalide.');
    const product = db.products.find((item) => item.id === body.productId);
    const quantity = security.integer(body.quantity);
    if (!product || product.supplierId === user.id) return fail(res, 404, 'Produit introuvable.');
    if (body.offerVersion !== undefined && body.offerVersion !== (product.updatedAt || '')) {
      return fail(res, 409, 'Le fournisseur a modifié l’offre. Fermez la fenêtre et actualisez le marché avant de commander.');
    }
    const seller = db.users.find((entry) => entry.id === product.supplierId);
    if (!seller || seller.status !== 'ACTIVE' || seller.verificationStatus !== 'APPROVED' || product.status === 'INACTIVE') return fail(res, 409, 'Cette offre n’est plus disponible.');
    if (!Number.isSafeInteger(product.price) || product.price < 1 || !Number.isSafeInteger(product.stock) ||
        !Number.isSafeInteger(product.minQuantity) || product.minQuantity < 1 ||
        !Number.isSafeInteger(product.deliveryFee ?? 0) || (product.deliveryFee ?? 0) < 0) {
      return fail(res, 409, 'Cette offre doit être mise à jour par son fournisseur.');
    }
    if (!Number.isInteger(quantity) || quantity < product.minQuantity) return fail(res, 400, `La quantité minimum est de ${product.minQuantity} ${product.unit}.`);
    if (quantity > product.stock) return fail(res, 409, 'Le stock disponible est insuffisant.');
    const deliveryMethod = body.deliveryMethod === 'delivery' ? 'delivery' : 'pickup';
    if (deliveryMethod === 'delivery' && !asText(body.deliveryAddress ?? user.location, 150)) return fail(res, 400, 'Précisez une adresse de livraison.');
    const subtotal = product.price * quantity; const deliveryFee = deliveryMethod === 'delivery' ? product.deliveryFee || 0 : 0;
    const promoCode = asText(body.code, 32).toUpperCase();
    const promo = promoCode ? features.promo(promoCode) : null;
    if (promoCode && !promo) return fail(res, 400, 'Code promotionnel invalide, expiré ou épuisé.');
    const discount = promo ? Math.floor(subtotal * promo.percent / 100) : 0;
    if (!Number.isSafeInteger(subtotal + deliveryFee)) return fail(res, 400, 'Montant de commande trop élevé.');
    const serial = String(db.orders.length + 1).padStart(5, '0'); const regionCode = (user.country || '').normalize('NFD').replace(/[^a-z]/gi, '').slice(0, 3).toUpperCase() || 'AF';
    const order = { id: id('ord'), number: `ML-${regionCode}-${new Date().getFullYear()}-${serial}`, buyerId: user.id, sellerId: seller.id, productId: product.id, productName: product.name, quantity, unit: product.unit, unitPrice: product.price, currency: product.currency || seller.currency || 'XAF', subtotal, deliveryFee, discount, promoCode: promoCode || null, discountPercent: promo?.percent || 0, platformFee: 0, total: subtotal + deliveryFee - discount, status: 'pending_supplier', deliveryMethod, deliveryAddress: asText(body.deliveryAddress || user.location, 150), location: user.location, note: asText(body.note, 300), createdAt: now() };
    product.stock -= quantity;
    db.orders.unshift(order);
    const conversation = { id: id('cnv'), orderId: order.id, buyerId: user.id, sellerId: seller.id, updatedAt: now(), messages: [] };
    if (order.note) conversation.messages.push({ id: id('msg'), senderId: user.id, text: order.note, createdAt: now() });
    db.conversations.unshift(conversation);
    if (deliveryMethod === 'delivery') { db.deliveries ||= []; db.deliveries.unshift({ id: id('dlv'), orderId: order.id, courierId: null, status: 'requested', fee: deliveryFee, pickup: seller.location, destination: order.deliveryAddress, createdAt: now() }); }
    db.notifications ||= []; db.notifications.push({ id: id('ntf'), userId: seller.id, type: 'order_received', orderId: order.id, read: false, createdAt: now() });
    audit(user, 'order_created', 'order', order.id, null, { number: order.number, total: order.total, currency: order.currency }); persist(() => { if (promoCode) features.usePromo(promoCode); });
    return send(res, 201, { order: orderForUser(order, user) });
  }
  match = route.match(/^\/api\/orders\/([^/]+)\/status$/);
  if (match && req.method === 'PATCH') {
    const order = db.orders.find(item => item.id === match[1] && (item.buyerId === user.id || item.sellerId === user.id));
    if (!order) return fail(res, 404, 'Commande introuvable.');
    const { status } = input;
    security.onlyFields(input, ['status']);
    const nextStatus = asText(status, 30).toLowerCase();
    if (!statusChange(order, user, nextStatus)) return fail(res, 403, 'Cette étape n’est pas disponible pour votre compte.');
    const previous = order.status;
    order.status = nextStatus;
    if (nextStatus === 'cancelled' || nextStatus === 'rejected') {
      cancelDelivery(order.id);
      const product = db.products.find((item) => item.id === order.productId);
      if (product) product.stock += order.quantity;
    }
    if (nextStatus === 'delivered') { const delivery = (db.deliveries || []).find((item) => item.orderId === order.id); if (delivery) delivery.status = 'delivered'; }
    audit(user, 'order_status_changed', 'order', order.id, { status: previous }, { status: nextStatus }); persist(); return send(res, 200, { order: orderForUser(order, user) });
  }
  match = route.match(/^\/api\/orders\/([^/]+)\/proposal$/);
  if (match && req.method === 'POST') {
    const order = db.orders.find(item => item.id === match[1] && (item.buyerId === user.id || item.sellerId === user.id));
    if (!order) return fail(res, 404, 'Commande introuvable.');
    if (order.sellerId !== user.id || order.status !== 'pending_supplier') return fail(res, 403, 'Cette commande ne peut plus recevoir de proposition.');
    security.onlyFields(input, ['orderId', 'quantity', 'unitPrice']);
    const body = input; const product = db.products.find((item) => item.id === order.productId);
    const quantity = security.integer(body.quantity); const unitPrice = security.integer(body.unitPrice);
    if (!product || !Number.isInteger(quantity) || quantity < product.minQuantity || !Number.isInteger(unitPrice) || unitPrice <= 0) return fail(res, 400, 'Proposition de quantité ou de prix invalide.');
    if (!Number.isSafeInteger(quantity * unitPrice + order.deliveryFee)) return fail(res, 400, 'Montant proposé trop élevé.');
    const additional = quantity - order.quantity;
    if (additional > product.stock) return fail(res, 409, 'Stock insuffisant pour la quantité proposée.');
    product.stock -= additional;
    const proposedSubtotal = quantity * unitPrice;
    const proposedDiscount = Math.floor(proposedSubtotal * (order.discountPercent || 0) / 100);
    order.proposal = { quantity, unitPrice, subtotal: proposedSubtotal, deliveryFee: order.deliveryFee, discount: proposedDiscount, total: proposedSubtotal + order.deliveryFee - proposedDiscount, createdAt: now() };
    order.status = 'awaiting_buyer_approval'; audit(user, 'order_proposed', 'order', order.id, null, { proposal: order.proposal }); persist();
    return send(res, 200, { order: orderForUser(order, user) });
  }
  if (match && req.method === 'PATCH') {
    const order = db.orders.find(item => item.id === match[1] && (item.buyerId === user.id || item.sellerId === user.id));
    if (!order) return fail(res, 404, 'Commande introuvable.');
    if (order.buyerId !== user.id || order.status !== 'awaiting_buyer_approval' || !order.proposal) return fail(res, 403, 'Aucune proposition n’attend votre accord.');
    security.onlyFields(input, ['decision']);
    const body = input;
    if (body.decision === 'accept') Object.assign(order, { quantity: order.proposal.quantity, unitPrice: order.proposal.unitPrice, subtotal: order.proposal.subtotal, deliveryFee: order.proposal.deliveryFee, discount: order.proposal.discount || 0, total: order.proposal.total, status: 'accepted' });
    else if (body.decision === 'reject') { const product = db.products.find((item) => item.id === order.productId); if (product) product.stock += order.proposal.quantity; order.status = 'rejected'; cancelDelivery(order.id); }
    else return fail(res, 400, 'Choisissez d’accepter ou de refuser la proposition.');
    audit(user, `order_proposal_${body.decision}`, 'order', order.id, null, { status: order.status }); persist();
    return send(res, 200, { order: orderForUser(order, user) });
  }
  match = route.match(/^\/api\/orders\/([^/]+)\/reviews$/);
  if (match && req.method === 'POST') {
    const order = db.orders.find(item => item.id === match[1] && (item.buyerId === user.id || item.sellerId === user.id));
    if (!order) return fail(res, 404, 'Commande introuvable.');
    if (order.buyerId !== user.id || order.status !== 'completed') return fail(res, 403, 'Un avis est possible après confirmation de réception.');
    if ((db.reviews || []).some((item) => item.orderId === order.id)) return fail(res, 409, 'Un avis existe déjà pour cette commande.');
    security.onlyFields(input, ['orderId', 'rating', 'comment']);
    const body = input; const rating = security.integer(body.rating); const comment = asText(body.comment, 500);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail(res, 400, 'La note doit être comprise entre 1 et 5.');
    const review = { id: id('rev'), orderId: order.id, reviewerId: user.id, targetId: order.sellerId, rating, comment, status: 'pending_moderation', createdAt: now() };
    db.reviews ||= []; db.reviews.unshift(review); audit(user, 'review_submitted', 'review', review.id, null, { rating }); persist();
    return send(res, 201, { review });
  }
  match = route.match(/^\/api\/orders\/([^/]+)\/payment-record$/);
  if (match && req.method === 'POST') {
    const order = db.orders.find(item => item.id === match[1] && (item.buyerId === user.id || item.sellerId === user.id));
    if (!order) return fail(res, 404, 'Commande introuvable.');
    if (order.buyerId !== user.id) return fail(res, 403, 'Seul l’acheteur peut déclarer son paiement.');
    req.area = 'payment';
    if (!['accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'completed'].includes(order.status)) return fail(res, 409, 'Le paiement peut être déclaré après l’accord sur la commande.');
    const body = input;
    security.onlyFields(body, ['orderId', 'amount', 'method', 'reference']);
    if (body.orderId !== undefined && body.orderId !== order.id) return fail(res, 400, 'La déclaration doit correspondre à la commande.');
    const amount = security.integer(body.amount);
    if (!['Virement', 'Espèces', 'Paiement partenaire'].includes(body.method) || !Number.isInteger(amount) || amount !== order.total) return fail(res, 400, 'Le mode de paiement et le montant déclaré doivent correspondre au récapitulatif.');
    const existing = (db.payments || []).find((item) => item.orderId === order.id);
    if (existing && existing.status !== 'failed') return fail(res, 409, 'Un paiement a déjà été déclaré pour cette commande.');
    const previousStatus = existing?.status;
    const payment = existing || { id: id('pay'), orderId: order.id };
    Object.assign(payment, { method: body.method, amount: order.total, currency: order.currency, reference: asText(body.reference, 100), status: 'declared', declaredAt: now(), verifiedAt: null });
    if (existing) { delete payment.verifiedBy; delete payment.reviewNote; }
    db.payments ||= []; if (!existing) db.payments.unshift(payment);
    audit(user, 'payment_declared', 'payment', payment.id, existing ? { status: previousStatus } : null, { amount, currency: order.currency, method: payment.method }); persist();
    return send(res, 201, { payment });
  }
  match = route.match(/^\/api\/orders\/([^/]+)\/disputes$/);
  if (match && req.method === 'POST') {
    const order = db.orders.find(item => item.id === match[1] && (item.buyerId === user.id || item.sellerId === user.id));
    if (!order) return fail(res, 404, 'Commande introuvable.');
    if (order.buyerId !== user.id || !['delivered', 'completed'].includes(order.status)) return fail(res, 403, 'Un signalement est possible après la livraison.');
    if ((db.disputes || []).some((item) => item.orderId === order.id && item.status === 'open')) return fail(res, 409, 'Un dossier est déjà ouvert pour cette commande.');
    security.onlyFields(input, ['orderId', 'reason', 'description']);
    const body = input; const reason = asText(body.reason, 60); const description = asText(body.description, 1000);
    if (!reason || description.length < 10) return fail(res, 400, 'Choisissez un motif et décrivez le problème en quelques mots.');
    const dispute = { id: id('dsp'), orderId: order.id, openedBy: user.id, reason, description, previousStatus: order.status, status: 'open', createdAt: now(), resolution: '' };
    db.disputes ||= []; db.disputes.unshift(dispute); const previous = order.status; order.status = 'disputed';
    audit(user, 'dispute_opened', 'dispute', dispute.id, { orderStatus: previous }, { reason }); persist(); return send(res, 201, { dispute });
  }
  match = route.match(/^\/api\/deliveries\/([^/]+)\/assign$/);
  if (match && req.method === 'PATCH') {
    if (user.role !== 'admin') return fail(res, 403, 'Seule l’administration peut affecter une livraison.');
    const delivery = (db.deliveries || []).find((item) => item.id === match[1]);
    if (!delivery) return fail(res, 404, 'Demande de livraison introuvable.');
    security.onlyFields(input, ['courierId']);
    const body = input; const courier = db.users.find((item) => item.id === body.courierId && item.role === 'courier' && item.status === 'ACTIVE' && !item.requiresSetup);
    if (!courier) return fail(res, 400, 'Choisissez un transporteur partenaire actif.');
    const linkedOrder = db.orders.find(item => item.id === delivery.orderId);
    if (!linkedOrder || !['accepted', 'preparing', 'out_for_delivery'].includes(linkedOrder.status) || !['requested', 'assigned'].includes(delivery.status)) {
      return fail(res, 409, 'Cette livraison ne peut plus être affectée.');
    }
    const previous = delivery.courierId; delivery.courierId = courier.id; delivery.status = 'assigned'; delivery.assignedAt = now();
    db.notifications.push({ id: id('ntf'), userId: courier.id, type: 'delivery_assigned', orderId: delivery.orderId, read: false, createdAt: now() });
    audit(user, 'delivery_assigned', 'delivery', delivery.id, { courierId: previous }, { courierId: courier.id }); persist(); return send(res, 200, { delivery });
  }
  match = route.match(/^\/api\/deliveries\/([^/]+)\/status$/);
  if (match && req.method === 'PATCH') {
    const delivery = (db.deliveries || []).find((item) => item.id === match[1]);
    if (!delivery) return fail(res, 404, 'Mission introuvable.');
    if (user.role !== 'courier' || delivery.courierId !== user.id) return fail(res, 404, 'Mission introuvable.');
    security.onlyFields(input, ['status']);
    const body = input; const next = asText(body.status, 20).toLowerCase();
    const transitions = { assigned: ['picked_up'], picked_up: ['in_transit'], in_transit: ['delivered'] };
    if (!(transitions[delivery.status] || []).includes(next)) return fail(res, 409, 'Cette étape de livraison n’est pas disponible.');
    const order = db.orders.find((item) => item.id === delivery.orderId);
    if (next === 'picked_up' && order?.status !== 'out_for_delivery') return fail(res, 409, 'Le fournisseur doit confirmer que la commande est prête avant le retrait.');
    const previous = delivery.status; delivery.status = next; delivery.updatedAt = now();
    if (order && next === 'in_transit') order.status = 'out_for_delivery';
    if (order && next === 'delivered') { order.status = 'delivered'; order.deliveredAt = now(); }
    audit(user, 'delivery_status_changed', 'delivery', delivery.id, { status: previous }, { status: next }); persist(); return send(res, 200, { delivery, order: missionOrder(delivery.orderId) });
  }
  match = route.match(/^\/api\/conversations\/([^/]+)\/messages$/);
  if (match && req.method === 'POST') {
    const conversation = db.conversations.find(item => item.id === match[1] && (item.buyerId === user.id || item.sellerId === user.id));
    if (!conversation) return fail(res, 404, 'Conversation introuvable.');
    security.onlyFields(input, ['text']);
    const { text } = input;
    const createdAt = now();
    const message = { id: id('msg'), senderId: user.id, text: asText(text, 1500), createdAt };
    if (!message.text) return fail(res, 400, 'Écrivez un message avant de l’envoyer.');
    conversation.messages.push(message); conversation.updatedAt = createdAt;
    const recipientId = conversation.buyerId === user.id ? conversation.sellerId : conversation.buyerId;
    db.notifications ||= [];
    db.notifications.push({ id: id('ntf'), userId: recipientId, type: 'new_message', conversationId: conversation.id, messageId: message.id, read: false, createdAt });
    persist();
    return send(res, 201, { message });
  }
  if (route === '/api/settings' && req.method === 'PATCH') {
    security.onlyFields(input, ['name', 'company', 'businessType', 'country', 'location', 'currency']);
    const body = input;
    const name = asText(body.name, 80); const company = asText(body.company, 100); const location = asText(body.location, 100);
    if (name.length < 2 || company.length < 2 || location.length < 2) return fail(res, 400, 'Vérifiez le nom, l’entreprise et la localisation.');
    const currency = asText(body.currency || user.currency || 'XAF', 3).toUpperCase();
    if (!SUPPORTED_CURRENCIES.has(currency)) return fail(res, 400, 'Devise de référence invalide.');
    const businessType = asText(body.businessType || user.businessType || 'Entreprise', 80); const country = asText(body.country || user.country || 'Cameroun', 60);
    const before = { name: user.name, company: user.company, location: user.location, country: user.country, currency: user.currency };
    Object.assign(user, { name, company, location, country, currency, businessType }); audit(user, 'profile_updated', 'user', user.id, before, { name, company, location, country, currency }); persist(); return send(res, 200, { user: safeUser(user) });
  }
  return fail(res, 404, 'Route inconnue.');
}

const PUBLIC_FILES = new Set(['/index.html', '/app.js', '/styles.css', '/premium.css', '/experience.css', '/experience.js', '/manifest.webmanifest', '/sw.js']);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };
function staticFile(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'Méthode non prise en charge.');
  let requested;
  try { requested = decodeURIComponent(url.pathname); } catch { return fail(res, 400, 'Adresse invalide.'); }
  if (requested !== '/' && !PUBLIC_FILES.has(requested)) return fail(res, 404, 'Page introuvable.');
  const file = path.resolve(PUBLIC, `.${requested === '/' ? '/index.html' : requested}`);
  if (!file.startsWith(`${PUBLIC}${path.sep}`) && file !== path.join(PUBLIC, 'index.html')) return fail(res, 403, 'Accès refusé.');
  if (!fs.existsSync(file) || !fs.lstatSync(file).isFile()) return fail(res, 404, 'Page introuvable.');
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

const server = http.createServer({ requestTimeout: 15000, headersTimeout: 10000, connectionsCheckingInterval: 5000, maxHeaderSize: 16384 }, (req, res) => {
  security.securityHeaders(res);
  monitor.observe(req, res);
  try { req.clientAddress = security.clientAddress(req); }
  catch { return fail(res, 403, 'Connexion non autorisée.'); }
  if (!security.checkHost(req, ORIGIN, PORT)) return fail(res, 403, 'Hôte non autorisé.');
  let url;
  try { url = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`); }
  catch { return fail(res, 400, 'Adresse invalide.'); }
  if (url.pathname.startsWith('/api/')) {
    api(req, res, url).catch((error) => { if (!res.headersSent) fail(res, error.status || 500, error.status ? error.message : 'Une erreur serveur est survenue.'); });
  } else staticFile(req, res, url);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') console.error(`Le port ${PORT} est déjà utilisé. Arrêtez l’autre serveur ou lancez Marchélink avec PORT=${PORT + 1}.`);
  else console.error(error);
  process.exitCode = 1;
});
server.on('close', () => sqlite.close());
if (require.main === module) server.listen(PORT, HOST, () => console.log(`Marchélink prêt sur http://${HOST}:${PORT}`));
module.exports = server;
