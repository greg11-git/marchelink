const app = document.querySelector('#app');
const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  market: '<path d="M3 10h18l-1.5 10h-15L3 10Z"/><path d="m5 10 1.5-6h11L19 10M8 14v2m4-2v2m4-2v2"/>',
  orders: '<path d="M6 3h12l2 4v14H4V7l2-4Z"/><path d="M4 7h16M8 12h8m-8 4h5"/>',
  messages: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.7 8.7 0 0 1-4-.97L3 21l1.97-5.5a8.5 8.5 0 1 1 16.03-4Z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
  chart: '<path d="M3 3v18h18M8 15l4-4 3 3 6-7"/><path d="M17 7h4v4"/>',
  settings: '<path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.8-.6a8 8 0 0 1-1.7 1l-.3 1.9h-2.8l-.3-1.9a8 8 0 0 1-1.7-1l-1.8.6-1.4-2.4 1.5-1.1a8 8 0 0 1 0-2l-1.5-1.1 1.4-2.4 1.8.6a8 8 0 0 1 1.7-1l.3-1.9h2.8l.3 1.9a8 8 0 0 1 1.7 1l1.8-.6 1.4 2.4-1.5 1.1a8 8 0 0 1 0 2Z" transform="translate(-1 -1) scale(1.08)"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.7"/><path d="m16 16 4.4 4.4"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 13h4"/>',
  plus: '<path d="M12 5v14m-7-7h14"/>',
  arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  arrowUp: '<path d="M7 17 17 7M7 7h10v10"/>',
  location: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  box: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 8 9 5 9-5m-18 0v9l9 5 9-5V8m-9 5v9"/>',
  truck: '<path d="M3 6h11v12H3zM14 10h4l3 3v5h-7z"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="18" cy="19" r="1.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7ZM22 2 11 13"/>',
  leaf: '<path d="M20 4c-8 0-14 3-14 10a6 6 0 0 0 6 6c7 0 10-6 8-16Z"/><path d="M4 21c2-5 6-9 12-12"/>',
  heart: '<path d="M20.8 8.7c0 5.6-8.8 11.3-8.8 11.3S3.2 14.3 3.2 8.7a4.7 4.7 0 0 1 8.8-2.3 4.7 4.7 0 0 1 8.8 2.3Z"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18Z"/>',
  shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  star: '<path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6-5.4-2.9-5.4 2.9 1-6-4.4-4.3 6.1-.9L12 3Z"/>'
};
const icon = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.grid}</svg>`;
const state = { user: null, data: null, tab: 'overview', authMode: 'login', totpChallenge: '', registerRole: 'buyer', category: 'Tout', supplierId: null, search: '', supplierSearch: '', supplierCategory: 'Tous les secteurs', orderFilter: 'Toutes', conversation: null, modal: null, saving: false, inboxTimer: null, inboxBusy: false, seenMessageIds: new Set() };
const esc = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase();
const fmtMoney = (value, currency = 'XAF') => `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Number(value || 0))} ${currency === 'XAF' || currency === 'XOF' ? 'FCFA' : currency}`;
const fmtNumber = (value) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Number(value || 0));
const fmtDate = (value, options = { day: 'numeric', month: 'short' }) => value ? new Intl.DateTimeFormat('fr-FR', options).format(new Date(value)) : 'À définir';
const todayLabel = () => { const value = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); return value[0].toLocaleUpperCase('fr-FR') + value.slice(1); };
const timeAgo = (value) => { const diff = Math.max(0, Date.now() - new Date(value).getTime()); const hours = Math.floor(diff / 3600000); if (hours < 1) return 'À l’instant'; if (hours < 24) return `${hours} h`; const days = Math.floor(hours / 24); return `${days} j`; };
const roleLabel = (role) => ({ seller: 'Fournisseur', buyer: 'Acheteur', courier: 'Transporteur', admin: 'Administration', support: 'Support' })[role] || 'Membre';
const statusLabel = (status) => ({ pending_supplier: 'Chez le fournisseur', awaiting_buyer_approval: 'À valider', accepted: 'Acceptée', preparing: 'En préparation', ready_for_pickup: 'Prête au retrait', out_for_delivery: 'En livraison', delivered: 'Livrée', completed: 'Terminée', disputed: 'Signalée', rejected: 'Refusée', cancelled: 'Annulée' })[status] || status;
const statusClass = (status) => `status-${status}`;
const AFRICAN_COUNTRIES = 'Afrique du Sud|Algérie|Angola|Bénin|Botswana|Burkina Faso|Burundi|Cabo Verde|Cameroun|Comores|Congo|Côte d’Ivoire|Djibouti|Égypte|Érythrée|Eswatini|Éthiopie|Gabon|Gambie|Ghana|Guinée|Guinée équatoriale|Guinée-Bissau|Kenya|Lesotho|Liberia|Libye|Madagascar|Malawi|Mali|Maroc|Maurice|Mauritanie|Mozambique|Namibie|Niger|Nigeria|Ouganda|République centrafricaine|République démocratique du Congo|Rwanda|Sao Tomé-et-Principe|Sénégal|Seychelles|Sierra Leone|Somalie|Soudan|Soudan du Sud|Tanzanie|Tchad|Togo|Tunisie|Zambie|Zimbabwe'.split('|');
const AFRICAN_CURRENCIES = [
  ['DZD','Dinar algérien'],['AOA','Kwanza angolais'],['BWP','Pula botswanais'],['BIF','Franc burundais'],['CVE','Escudo capverdien'],['KMF','Franc comorien'],['CDF','Franc congolais'],['DJF','Franc djiboutien'],['EGP','Livre égyptienne'],['ERN','Nakfa érythréen'],['ETB','Birr éthiopien'],['GMD','Dalasi gambien'],['GHS','Cedi ghanéen'],['GNF','Franc guinéen'],['KES','Shilling kényan'],['LSL','Loti lésothan'],['LRD','Dollar libérien'],['LYD','Dinar libyen'],['MAD','Dirham marocain'],['MGA','Ariary malgache'],['MWK','Kwacha malawite'],['MUR','Roupie mauricienne'],['MZN','Metical mozambicain'],['NAD','Dollar namibien'],['NGN','Naira nigérian'],['RWF','Franc rwandais'],['STN','Dobra santoméen'],['SCR','Roupie seychelloise'],['SLE','Leone sierra-léonais'],['SOS','Shilling somalien'],['ZAR','Rand sud-africain'],['SSP','Livre sud-soudanaise'],['SDG','Livre soudanaise'],['SZL','Lilangeni eswatinien'],['TZS','Shilling tanzanien'],['TND','Dinar tunisien'],['UGX','Shilling ougandais'],['XAF','FCFA · Afrique centrale'],['XOF','FCFA · Afrique de l’Ouest'],['ZMW','Kwacha zambien'],['ZWG','ZiG zimbabwéen'],['USD','Dollar américain']
];
const currencyOptions = (selected = 'XAF') => AFRICAN_CURRENCIES.map(([code, label]) => `<option value="${code}" ${code === selected ? 'selected' : ''}>${code} · ${label}</option>`).join('');
const countryOptions = (selected = 'Cameroun') => AFRICAN_COUNTRIES.map((country) => `<option ${country === selected ? 'selected' : ''}>${country}</option>`).join('');
const categories = ['Tout','Agroalimentaire','Boissons','Hygiène','Emballage','BTP & industrie'];
const productCategories = ['Agriculture & élevage','Agroalimentaire','Automobile & pièces','Boissons','BTP & industrie','BTP & matériaux','Commerce & distribution','Énergie & mines','Emballage','Emballage & conditionnement','Équipements industriels','Finance & assurance','Hygiène','Hygiène & entretien','Industrie & fabrication','Mines & matières premières','Santé & équipements','Santé & pharmacie','Technologies & télécoms','Textile & habillement','Transport & logistique','Services','Services professionnels','Autre'];

let csrfToken = '';
let resetToken = '';
async function request(url, options = {}) {
  const headers = new Headers(options.headers);
  if (options.method && options.method !== 'GET') {
    headers.set('X-Marchelink-Request', '1');
    if (csrfToken) headers.set('X-CSRF-Token', csrfToken);
    if (options.body) headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(url, { credentials: 'same-origin', ...options, headers });
  const token = response.headers.get('X-CSRF-Token');
  if (response.ok && token) csrfToken = token;
  let data = {};
  try { data = await response.json(); } catch { /* the caller receives a useful fallback */ }
  if (!response.ok) {
    if (response.status === 401 && state.user) showLogin();
    throw new Error(data.error || 'Une erreur est survenue.');
  }
  return data;
}
async function refresh(keepTab = true) {
  const previousUser = state.user?.id;
  const data = await request('/api/bootstrap');
  if (previousUser !== state.user?.id) return;
  if (previousUser && data.user.id !== previousUser) {
    showLogin();
    throw new Error('Compte modifié. Actualisez la page.');
  }
  state.data = data;
  state.user = data.user;
  if (!keepTab) state.tab = 'overview';
  if (!state.conversation || !state.data.conversations.some((item) => item.id === state.conversation)) state.conversation = state.data.conversations[0]?.id || null;
}
function setInboxBadgeCount(selector, count) {
  for (const badge of document.querySelectorAll(selector)) {
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.hidden = count < 1;
  }
}
function updateInboxSummary(summary, announce = true) {
  if (!state.data?.stats) return;
  const oldMessages = state.data.stats.unreadMessages || 0;
  const oldNotifications = state.data.stats.unreadNotifications || 0;
  state.data.stats.unreadMessages = summary.unreadMessages || 0;
  state.data.stats.unreadNotifications = summary.unreadNotifications || 0;
  for (const item of summary.conversationCounts || []) {
    const conversation = state.data.conversations.find((entry) => entry.id === item.id);
    if (conversation) conversation.unreadCount = item.unreadCount;
    for (const row of document.querySelectorAll('[data-conversation]')) {
      if (row.dataset.conversation !== item.id) continue;
      row.classList.toggle('unread', item.unreadCount > 0);
      row.setAttribute('aria-label', `Conversation avec ${conversation?.participant || 'Partenaire'}${item.unreadCount ? ` · ${item.unreadCount} message(s) non lu(s)` : ''}`);
      const badge = row.querySelector('[data-conversation-count]');
      if (badge) { badge.textContent = item.unreadCount > 99 ? '99+' : String(item.unreadCount); badge.hidden = item.unreadCount < 1; }
    }
  }
  setInboxBadgeCount('[data-unread-count]', state.data.stats.unreadMessages);
  setInboxBadgeCount('[data-notification-count]', state.data.stats.unreadNotifications);
  for (const button of document.querySelectorAll('[data-action="notifications"]')) {
    button.classList.toggle('has-dot', state.data.stats.unreadNotifications > 0);
    button.setAttribute('aria-label', `Notifications${state.data.stats.unreadNotifications ? ` · ${state.data.stats.unreadNotifications} non lue(s)` : ''}`);
  }
  for (const button of document.querySelectorAll('[data-tab="inbox"]')) {
    button.setAttribute('aria-label', `Messages${state.data.stats.unreadMessages ? ` · ${state.data.stats.unreadMessages} non lu(s)` : ''}`);
  }
  if (announce && (oldMessages !== state.data.stats.unreadMessages || oldNotifications !== state.data.stats.unreadNotifications)) {
    const live = document.querySelector('#inbox-live-status');
    if (live) live.textContent = `${state.data.stats.unreadMessages} message(s) non lu(s), ${state.data.stats.unreadNotifications} notification(s) non lue(s).`;
  }
}
async function pollInbox() {
  if (!state.user || state.inboxBusy || document.visibilityState === 'prerender') return;
  const account = state.user.id;
  state.inboxBusy = true;
  try {
    const summary = await request('/api/inbox/summary');
    if (state.user?.id !== account) return;
    if (summary.userId !== account) { showLogin(); return; }
    if (state.user?.role === 'admin' && state.tab === 'admin') {
      const { events } = await request('/api/admin/security');
      const panel = document.querySelector('[data-security-events]');
      if (panel && state.data?.admin) {
        state.data.admin.securityEvents = events;
        panel.innerHTML = securityRows(events);
      }
    }
    const newMessages = (summary.recentUnreadMessages || []).filter((message) => !state.seenMessageIds.has(message.id));
    for (const message of summary.recentUnreadMessages || []) state.seenMessageIds.add(message.id);
    updateInboxSummary(summary);
    if (newMessages.length) {
      const latest = newMessages[0];
      const notice = newMessages.length === 1
        ? `Nouveau message de ${latest.senderCompany}`
        : `${newMessages.length} nouveaux messages dans votre boîte de réception`;
      toast(notice, 'message');
      if (document.visibilityState === 'hidden' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('Marchélink', { body: 'Vous avez reçu un nouveau message.' });
      }
    }
    if (!state.user || state.saving || state.modal || document.visibilityState !== 'visible') return;
    const current = state.conversation;
    const openUnread = state.tab === 'inbox' && summary.conversationCounts.some(item => item.id === current && item.unreadCount);
    if (openUnread) await request(`/api/conversations/${encodeURIComponent(current)}/read`, { method: 'POST' });
    if (summary.revision === state.data?.revision && !openUnread) return;
    if (state.tab === 'settings' || (state.tab !== 'inbox' && document.activeElement?.matches('input,textarea,select'))) return;
    const tab = state.tab;
    const snapshot = await request('/api/bootstrap');
    if (!state.user || state.tab !== tab || state.conversation !== current || state.saving || state.modal) return;
    if (snapshot.user.id !== state.user.id) { showLogin(); return; }
    const input = document.querySelector('[data-message-input]');
    const focused = input && document.activeElement === input;
    const selection = focused ? [input.selectionStart, input.selectionEnd] : null;
    state.data = snapshot;
    state.user = snapshot.user;
    if (!current) state.conversation = snapshot.conversations[0]?.id || null;
    renderApp();
    const restored = document.querySelector('[data-message-input]');
    if (restored && input && current === state.conversation) {
      restored.value = input.value;
      if (focused) { restored.focus(); restored.setSelectionRange(...selection); }
    }
    if (openUnread) document.querySelector('.chat-messages')?.scrollTo({ top: 999999 });
  } catch { /* temporary connectivity issues are retried on the next poll */ }
  finally { state.inboxBusy = false; }
}
async function startInboxPolling() {
  clearInterval(state.inboxTimer);
  state.seenMessageIds = new Set((state.data?.conversations || []).flatMap((conversation) => conversation.messages.map((message) => message.id)));
  try {
    const summary = await request('/api/inbox/summary');
    for (const message of summary.recentUnreadMessages || []) state.seenMessageIds.add(message.id);
    updateInboxSummary(summary, false);
  } catch { /* the regular poll retries after startup */ }
  if (state.user) state.inboxTimer = setInterval(pollInbox, 10000);
}
async function markConversationRead(conversationId = state.conversation) {
  const conversation = state.data?.conversations.find((item) => item.id === conversationId);
  if (!conversation || !conversation.unreadCount) return;
  await request(`/api/conversations/${encodeURIComponent(conversationId)}/read`, { method: 'POST' });
  await refresh();
  renderApp();
}
function toast(message, kind = 'success') {
  let stack = document.querySelector('.toast-stack');
  if (!stack) { stack = document.createElement('div'); stack.className = 'toast-stack'; stack.setAttribute('role', 'status'); stack.setAttribute('aria-live', 'polite'); stack.setAttribute('aria-atomic', 'false'); document.body.append(stack); }
  const item = document.createElement('div'); item.className = `toast ${kind}`; item.textContent = message; stack.append(item);
  setTimeout(() => item.remove(), 3400);
}
function initialsAvatar(name, extra = '') { return `<span class="avatar ${extra}">${esc(initials(name))}</span>`; }
function productGlyph(product) {
  const type = `${product.category || ''} ${product.name || ''}`.toLocaleLowerCase('fr');
  if (/agric|agro|élevage|riz|huile|sucre|mangue|mil|miel/.test(type)) return 'leaf';
  if (/hygiène|santé|pharmacie|savon|entretien/.test(type)) return 'shield';
  if (/transport|logistique|livraison|automobile/.test(type)) return 'truck';
  if (/boisson|eau|minérale/.test(type)) return 'globe';
  return 'box';
}
function productCard(product) {
  return `<article class="product-card" data-product="${esc(product.id)}" tabindex="0" role="button" aria-label="Voir ${esc(product.name)}">
    <div class="product-visual ${esc(product.accent)}">${product.photoUrl ? `<img class="product-photo" src="${esc(product.photoUrl)}" alt="" loading="lazy">` : `<span class="product-illustration">${icon(productGlyph(product), 56)}</span>`}<span class="product-category">${esc(product.category)}</span></div>
    <div class="product-info"><h3 class="product-title">${esc(product.name)}</h3><div class="product-origin">${icon('location', 12)} ${esc(product.location || 'Afrique')}</div><div class="product-origin" style="margin-top:4px">${icon('box', 11)} ${esc(product.supplierCompany || 'Fournisseur vérifié')}</div>
      <div class="product-bottom"><div><div class="price">${fmtMoney(product.price, product.currency)} <small>/ ${esc(product.unit)}</small></div><div class="product-stock">${fmtNumber(product.stock)} ${esc(product.unit)} disponibles</div></div><div class="min-order">Minimum<br><strong>${fmtNumber(product.minQuantity)} ${esc(product.unit)}</strong></div></div>
    </div>
  </article>`;
}
function emptyState(title, message, button = '') { return `<div class="empty-state"><strong>${esc(title)}</strong><p>${esc(message)}</p>${button ? `<div style="margin-top:14px">${button}</div>` : ''}</div>`; }
function paymentAction(order) {
  if (!['accepted','preparing','ready_for_pickup','out_for_delivery','delivered','completed'].includes(order.status)) return '';
  if (!order.payment || order.payment.status === 'failed') return `<button class="mini-action" data-action="record-payment" data-id="${esc(order.id)}">${order.payment ? 'Paiement refusé · corriger la déclaration' : 'Déclarer paiement'}</button>`;
  return order.payment.status === 'verified' ? `<span class="status-pill status-confirmed">Paiement vérifié</span>` : `<span class="status-pill status-pending">Paiement à vérifier</span>`;
}
function orderActions(order) {
  if (state.user.role === 'seller' && order.sellerId === state.user.id) {
    if (order.status === 'pending_supplier') return `<button class="mini-action" data-order-status="${esc(order.id)}" data-status="accepted">Accepter</button><button class="mini-action" data-order-status="${esc(order.id)}" data-status="rejected">Refuser</button><button class="mini-action" data-action="propose-order" data-id="${esc(order.id)}">Proposer</button>`;
    if (order.status === 'accepted') return `<button class="mini-action" data-order-status="${esc(order.id)}" data-status="preparing">Préparer</button>`;
    if (order.status === 'preparing') return `<button class="mini-action" data-order-status="${esc(order.id)}" data-status="${order.deliveryMethod === 'delivery' ? 'out_for_delivery' : 'ready_for_pickup'}">${order.deliveryMethod === 'delivery' ? 'Prête au départ' : 'Prête au retrait'}</button>`;
  }
  if (state.user.role === 'buyer' && order.status === 'pending_supplier') return `<button class="mini-action" data-order-status="${esc(order.id)}" data-status="cancelled">Annuler</button>`;
  if (state.user.role === 'buyer' && order.status === 'awaiting_buyer_approval') return `<button class="mini-action" data-proposal="${esc(order.id)}" data-decision="accept">Accepter ${fmtNumber(order.proposal?.quantity)} ${esc(order.unit)} · ${fmtMoney(order.proposal?.total, order.currency)}</button><button class="mini-action" data-proposal="${esc(order.id)}" data-decision="reject">Refuser</button>`;
  if (state.user.role === 'buyer' && order.status === 'ready_for_pickup') return `<button class="mini-action" data-order-status="${esc(order.id)}" data-status="completed">Confirmer le retrait</button>${paymentAction(order)}`;
  if (state.user.role === 'buyer' && order.status === 'delivered') return `<button class="mini-action" data-order-status="${esc(order.id)}" data-status="completed">Confirmer réception</button><button class="mini-action" data-action="open-dispute" data-id="${esc(order.id)}">Signaler</button>${paymentAction(order)}`;
  if (state.user.role === 'buyer' && order.status === 'completed') {
    const payment = paymentAction(order);
    const reviewLabel = order.review?.status === 'approved' ? 'publié' : order.review?.status === 'rejected' ? 'refusé' : 'en modération';
    const review = !order.review ? `<button class="mini-action" data-action="leave-review" data-id="${esc(order.id)}">Laisser un avis</button>` : `<span class="status-pill status-confirmed">Avis ${reviewLabel}</span>`;
    return `${payment}${review}<button class="mini-action" data-action="open-dispute" data-id="${esc(order.id)}">Signaler</button>`;
  }
  if (state.user.role === 'buyer') return paymentAction(order) || '—';
  return '—';
}
function orderRows(orders) {
  if (!orders.length) return '';
  return orders.map((order) => { const product = state.data.products.find((item) => item.id === order.productId); return `<tr><td><div class="table-product"><span class="table-emoji">${icon(product ? productGlyph(product) : 'box', 16)}</span><div><span class="primary-cell">${esc(order.productName)}</span><br><span style="font-size:8px;color:#848d80">${esc(order.number || `#${order.id.slice(-5).toUpperCase()}`)}</span></div></div></td>
    <td>${esc(order.counterparty)}</td><td>${fmtNumber(order.quantity)} ${esc(order.unit)}</td><td>${fmtMoney(order.total, order.currency)}</td><td><span class="status-pill ${statusClass(order.status)}">${statusLabel(order.status)}</span></td><td>${fmtDate(order.createdAt)}</td><td><div class="table-actions">${orderActions(order)}</div></td></tr>`; }).join('');
}
function table(orders, compact = false) {
  if (!orders.length) return emptyState('Aucune commande pour le moment', 'Les prochaines demandes apparaîtront ici.');
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Commande</th><th>${state.user.role === 'seller' ? 'Acheteur' : 'Fournisseur'}</th><th>Quantité</th><th>Montant</th><th>État</th><th>Date</th><th>Action</th></tr></thead><tbody>${orderRows(compact ? orders.slice(0, 4) : orders)}</tbody></table></div>`;
}
function pageHeading(kicker, title, subtitle, actions = '') { return `<div class="page-heading"><div><div class="eyebrow">${esc(kicker)}</div><h1>${title}</h1><p>${subtitle}</p></div>${actions ? `<div class="heading-actions">${actions}</div>` : ''}</div>`; }
function topbar() {
  const title = { overview: 'Vue d’ensemble', suppliers: 'Fournisseurs', market: 'Marché', orders: 'Commandes', inbox: 'Messages', analytics: 'Analytique', settings: 'Paramètres', admin: 'Administration', missions: 'Mes missions' }[state.tab];
  const directorySearch = state.tab === 'suppliers';
  const notificationCount = state.data.stats.unreadNotifications || 0;
  return `<header class="topbar"><div class="topbar-identity"><span class="topbar-mark">m.</span><div><div class="topbar-brand">marché<span>link</span></div><div class="crumb">${title}</div></div></div><div class="topbar-right">${['buyer','seller'].includes(state.user.role) && !directorySearch ? `<label class="global-search">${icon('search', 15)}<input data-global-search placeholder="Rechercher une offre…" value="${esc(state.tab === 'market' ? state.search : '')}" aria-label="Rechercher une offre"/><span class="keycap">⌘ K</span></label>` : ''}<button class="icon-btn notification-trigger ${notificationCount ? 'has-dot' : ''}" data-action="notifications" aria-label="Notifications${notificationCount ? ` · ${notificationCount} non lue(s)` : ''}">${icon('bell', 16)}<span class="notification-count" data-notification-count ${notificationCount ? '' : 'hidden'}>${notificationCount || ''}</span></button><button class="topbar-profile" data-tab="settings" aria-label="Ouvrir le profil de ${esc(state.user.company)}">${initialsAvatar(state.user.name, state.user.role === 'buyer' ? 'blue' : '')}<span>${esc(state.user.company)}</span>${icon('arrowRight', 13)}</button></div></header>`;
}
function bottomNavigation() {
  const items = state.user.role === 'admin' ? [['overview','grid','Vue d’ensemble','Accueil'],['admin','shield','Administration','Admin'],['orders','orders','Commandes','Commandes'],['settings','settings','Paramètres','Profil']] : state.user.role === 'courier' ? [['overview','grid','Vue d’ensemble','Accueil'],['missions','truck','Mes missions','Missions'],['settings','settings','Paramètres','Profil']] : state.user.role === 'buyer' ? [['overview','grid','Vue d’ensemble','Accueil'],['suppliers','globe','Fournisseurs','Fourniss.'],['market','market','Marché','Marché'],['orders','orders','Commandes','Commandes'],['inbox','messages','Messages','Messages'],['analytics','chart','Analytique','Analytique'],['settings','settings','Paramètres','Profil']] : [['overview','grid','Vue d’ensemble','Accueil'],['market','market','Marché','Marché'],['orders','orders','Commandes','Commandes'],['inbox','messages','Messages','Messages'],['analytics','chart','Analytique','Analytique'],['settings','settings','Paramètres','Profil']];
  return `<nav class="mobile-bottom" aria-label="Navigation principale">${items.map(([key, ico, label, short]) => {
    const unread = key === 'inbox' ? state.data.stats.unreadMessages || 0 : 0;
    const pending = key === 'orders' ? state.data.stats.pendingOrders || 0 : 0;
    const count = unread || pending;
    return `<button class="mobile-nav-item ${state.tab === key ? 'active' : ''}" data-tab="${key}" ${state.tab === key ? 'aria-current="page"' : ''} aria-label="${label}${count ? ` · ${count} ${unread ? 'message(s) non lu(s)' : 'en attente'}` : ''}" title="${label}">${icon(ico, 19)}<span class="mobile-nav-label">${label}</span><span class="mobile-nav-short" aria-hidden="true">${short}</span>${key === 'inbox' || count ? `<span class="mobile-unread-count ${key === 'inbox' ? 'message-count' : 'order-count'}" ${key === 'inbox' ? 'data-unread-count' : ''} ${count ? '' : 'hidden'}>${count > 99 ? '99+' : count}</span>` : ''}</button>`;
  }).join('')}</nav>`;
}
function trendChart() {
  const months = Array.from({ length: 6 }, (_, index) => { const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (5 - index)); return { date, total: 0 }; });
  for (const order of state.data.orders) {
    const date = new Date(order.createdAt); const slot = months.find((entry) => entry.date.getMonth() === date.getMonth() && entry.date.getFullYear() === date.getFullYear()); if (slot && !['cancelled', 'rejected'].includes(order.status) && (order.currency || 'XAF') === (state.user.currency || 'XAF')) slot.total += order.total;
  }
  const max = Math.max(...months.map((entry) => entry.total), 1); const points = months.map((entry, index) => ({ x: 25 + index * 88, y: 152 - (entry.total / max) * 115 }));
  const line = points.map((point, i) => `${i ? 'L' : 'M'}${point.x},${point.y}`).join(' '); const fill = `${line} L${points.at(-1).x},164 L${points[0].x},164 Z`;
  return `<div class="chart-area"><svg viewBox="0 0 520 175" preserveAspectRatio="none" role="img" aria-label="Montant des commandes par mois"><defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#c3f45b" stop-opacity=".2"/><stop offset="100%" stop-color="#c3f45b" stop-opacity="0"/></linearGradient></defs>${[35,75,115,155].map((y) => `<path d="M18 ${y}H510" stroke="rgba(226,238,218,.075)" stroke-dasharray="3 5"/>`).join('')}<path d="${fill}" fill="url(#chartFill)"/><path d="${line}" fill="none" stroke="#c3f45b" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${points.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.4" fill="#c3f45b" stroke="#192018" stroke-width="2"/>`).join('')}</svg></div><div class="chart-labels">${months.map((item) => `<span>${new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(item.date).replace('.', '')}</span>`).join('')}</div>`;
}
function activityList() {
  const latestOrder = state.data.orders[0]; const latestMessage = state.data.conversations[0]?.messages.at(-1);
  const items = [];
  if (latestMessage) items.push({ text: `<strong>${esc(state.data.conversations[0].participant)}</strong> vous a écrit au sujet de ${esc(state.data.conversations[0].productName)}.`, time: timeAgo(latestMessage.createdAt) });
  if (latestOrder) items.push({ text: `<strong>${state.user.role === 'seller' ? 'Nouvelle activité' : 'Votre commande'}</strong> · ${esc(latestOrder.productName)} — ${statusLabel(latestOrder.status).toLowerCase()}.`, time: timeAgo(latestOrder.createdAt) });
  if (state.data.stats.productCount) items.push({ text: `<strong>${fmtNumber(state.data.stats.productCount)} références</strong> sont disponibles sur votre marché.`, time: 'Aujourd’hui' });
  if (!items.length) items.push({ text: 'Votre espace Marchélink est prêt. Ajoutez votre premier produit ou explorez le marché.', time: 'Aujourd’hui' });
  return `<div class="activity-list">${items.map((item) => `<div class="activity-item"><i class="activity-dot"></i><div class="activity-text">${item.text}</div><time class="activity-time">${item.time}</time></div>`).join('')}</div>`;
}
function adminOverview() {
  const admin = state.data.admin; const awaitingPayments = admin.payments.filter((item) => item.status === 'declared').length; const openDisputes = admin.disputes.filter((item) => item.status === 'open').length;
  const cards = [['Comptes actifs', admin.users.filter((item) => item.status === 'ACTIVE').length, 'Tous les profils', 'user'], ['Fournisseurs à valider', admin.pendingSuppliers.length, 'Dossiers en attente', 'clock'], ['Paiements à vérifier', awaitingPayments, 'Déclarations reçues', 'shield'], ['Signalements ouverts', openDisputes, 'À traiter par l’équipe', 'messages']];
  return `${pageHeading(todayLabel(), 'Le réseau sous contrôle.', 'Administration Marchélink · accès et opérations de la plateforme.', `<button class="btn btn-secondary" data-tab="admin">${icon('shield', 14)} Ouvrir la console</button><a class="btn btn-primary" href="/api/admin/orders.csv">${icon('arrowUp', 14)} Exporter les commandes</a>`)}
    <section class="metric-grid">${cards.map(([label, value, foot, ico]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon(ico)}</span></div><div class="metric-value">${value}</div><div class="metric-foot">${foot}</div></article>`).join('')}</section>
    <section class="overview-grid"><article class="panel"><div class="panel-head"><div><div class="panel-title">Validation des fournisseurs</div><div class="panel-subtitle">Les offres publiques dépendent de ce statut.</div></div><button class="action-link" data-tab="admin">Tout traiter ${icon('arrowRight', 12)}</button></div>${admin.pendingSuppliers.length ? `<div class="activity-list">${admin.pendingSuppliers.slice(0, 4).map((item) => `<div class="activity-item"><i class="activity-dot"></i><div class="activity-text"><strong>${esc(item.company)}</strong><br>${esc(item.businessType || 'Entreprise')} · ${esc(item.location)}</div><button class="mini-action" data-supplier-review="${esc(item.id)}" data-status="APPROVED">Valider</button></div>`).join('')}</div>` : `<div style="padding:0 17px 17px">${emptyState('Aucun dossier en attente', 'Les prochaines demandes apparaîtront ici.')}</div>`}</article><article class="panel"><div class="panel-head"><div><div class="panel-title">Activité récente</div><div class="panel-subtitle">Journal des actions sensibles</div></div></div>${admin.auditLogs.length ? `<div class="activity-list">${admin.auditLogs.slice(0, 4).map((item) => `<div class="activity-item"><i class="activity-dot"></i><div class="activity-text"><strong>${esc(item.action)}</strong> · ${esc(item.entityType)} ${esc(item.entityId)}</div><time class="activity-time">${timeAgo(item.createdAt)}</time></div>`).join('')}</div>` : `<div style="padding:0 17px 17px">${emptyState('Aucune action enregistrée', 'Les opérations sensibles seront consignées ici.')}</div>`}</article></section>
    <section class="section-block"><div class="section-toolbar"><div><h2>Vue d’ensemble de l’activité</h2><span>Accès à la modération, aux livraisons et aux exports.</span></div></div><div class="quick-stack" style="padding:0;grid-template-columns:repeat(3,minmax(0,1fr))"><div role="button" tabindex="0" class="quick-card" data-tab="admin"><span class="quick-icon">${icon('user')}</span><span class="quick-copy"><strong>Comptes & validation</strong><span>${admin.users.length} entreprises et partenaires</span></span></div><div role="button" tabindex="0" class="quick-card" data-tab="admin"><span class="quick-icon">${icon('truck')}</span><span class="quick-copy"><strong>Demandes de livraison</strong><span>${admin.deliveryQueue.length} missions enregistrées</span></span></div><a class="quick-card" href="/api/admin/orders.csv"><span class="quick-icon">${icon('chart')}</span><span class="quick-copy"><strong>Exporter les commandes</strong><span>Fichier CSV des transactions</span></span></a></div></section>`;
}
function courierOverview() {
  const missions = state.data.missions || []; const pending = missions.filter((item) => !['delivered', 'cancelled', 'failed'].includes(item.status));
  return `${pageHeading(todayLabel(), `Bonjour ${esc(state.user.name.split(/\s+/)[0])}.`, 'Votre espace transporteur · missions de livraison et suivi des étapes.', `<button class="btn btn-primary" data-tab="missions">${icon('truck', 14)} Voir mes missions</button>`)}<section class="metric-grid"><article class="metric-card"><div class="metric-top">Missions attribuées<span class="metric-icon">${icon('truck')}</span></div><div class="metric-value">${missions.length}</div><div class="metric-foot">Historique de vos courses</div></article><article class="metric-card"><div class="metric-top">À effectuer<span class="metric-icon">${icon('clock')}</span></div><div class="metric-value">${pending.length}</div><div class="metric-foot">Étapes encore ouvertes</div></article><article class="metric-card"><div class="metric-top">Livrées<span class="metric-icon">${icon('check')}</span></div><div class="metric-value">${missions.filter((item) => item.status === 'delivered').length}</div><div class="metric-foot">Missions terminées</div></article><article class="metric-card"><div class="metric-top">Zone<span class="metric-icon">${icon('location')}</span></div><div class="metric-value" style="font-size:16px">${esc(state.user.location)}</div><div class="metric-foot">Votre zone partenaire</div></article></section><article class="panel">${missionCards(missions.slice(0, 3))}</article>`;
}
function missionCards(missions) {
  if (!missions.length) return `<div style="padding:20px">${emptyState('Aucune mission attribuée', 'Les missions affectées par l’administration apparaîtront ici.')}</div>`;
  return `<div class="activity-list">${missions.map((mission) => { const waiting = mission.status === 'assigned' && mission.order?.status !== 'out_for_delivery'; const next = { assigned: 'picked_up', picked_up: 'in_transit', in_transit: 'delivered' }[mission.status]; const label = { assigned: 'Confirmer le retrait', picked_up: 'Démarrer le trajet', in_transit: 'Confirmer la livraison', delivered: 'Livraison terminée' }[mission.status]; return `<div class="activity-item"><i class="activity-dot"></i><div class="activity-text"><strong>${esc(mission.order?.number || mission.orderId)}</strong> · ${esc(mission.order?.productName || 'Commande')}<br><span style="color:#939c8f">Retrait : ${esc(mission.pickup || 'À confirmer')} → Livraison : ${esc(mission.destination || 'À confirmer')}</span></div>${waiting ? '<span class="status-pill status-pending">En préparation</span>' : next ? `<button class="mini-action" data-delivery-status="${esc(mission.id)}" data-status="${next}">${label}</button>` : `<span class="status-pill status-delivered">Livrée</span>`}</div>`; }).join('')}</div>`;
}
function missionsPage() {
  const missions = state.data.missions || [];
  return `${pageHeading('Espace transporteur', 'Vos missions de livraison.', 'Consultez les points de collecte et confirmez chaque étape de la course.') }<article class="panel">${missionCards(missions)}</article>`;
}
function securityRows(events) {
  const labels = {
    admin_denied: 'Accès administrateur refusé', login_failed: 'Connexion refusée',
    csrf_denied: 'Origine ou jeton de session refusé', payment_denied: 'Déclaration de paiement refusée',
    reset_denied: 'Lien de réinitialisation refusé', body_denied: 'Format ou taille refusés',
    resource_denied: 'Ressource inaccessible', limited: 'Limite de requêtes atteinte',
    access_denied: 'Accès refusé', server_error: 'Erreur du serveur'
  };
  if (!events.length) return emptyState('Aucun incident enregistré', 'Les refus et les alertes apparaîtront ici.');
  return `<div class="activity-list">${events.map(event => {
    const alert = event.hits >= 5 || ['admin_denied', 'server_error', 'limited'].includes(event.category);
    return `<div class="activity-item"><i class="activity-dot"></i><div class="activity-text">
      <strong>${alert ? 'Alerte · ' : ''}${esc(labels[event.category] || 'Incident')}</strong> · ${fmtNumber(event.hits)} fois
      <br>Source ${esc(event.source)} · Suivi ${esc(event.requestId.slice(0, 8))}</div>
      <time class="activity-time">${fmtDate(event.lastSeen, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</time></div>`;
  }).join('')}</div>`;
}
function adminPage() {
  const admin = state.data.admin; const couriers = admin.users.filter((item) => item.role === 'courier' && item.status === 'ACTIVE' && !item.requiresSetup);
  const partners = admin.users.filter(user => user.role === 'seller' && user.verificationStatus !== 'PENDING_REVIEW');
  const partnerRows = partners.map(supplier => {
    const enabled = supplier.verificationStatus === 'APPROVED';
    const label = { APPROVED: 'Validé', SUSPENDED: 'Suspendu', REJECTED: 'Refusé' }[supplier.verificationStatus];
    return `<tr><td>${esc(supplier.company)}</td><td>${esc(label)}</td><td><button class="mini-action" data-supplier-review="${esc(supplier.id)}" data-status="${enabled ? 'SUSPENDED' : 'APPROVED'}">${enabled ? 'Suspendre' : 'Valider'}</button></td></tr>`;
  }).join('');
  const supplierRows = admin.pendingSuppliers.map((item) => `<tr><td class="primary-cell">${esc(item.company)}</td><td>${esc(item.businessType || 'Entreprise')}</td><td>${esc(item.location)}, ${esc(item.country || '')}</td><td>${fmtDate(item.createdAt)}</td><td><div class="table-actions"><button class="mini-action" data-supplier-review="${esc(item.id)}" data-status="APPROVED">Valider</button><button class="mini-action" data-supplier-review="${esc(item.id)}" data-status="REJECTED">Refuser</button></div></td></tr>`).join('');
  const paymentRows = admin.payments.filter((payment) => payment.status === 'declared').map((payment) => {
    const order = state.data.orders.find((item) => item.id === payment.orderId);
    return `<tr><td>${esc(order?.number || payment.orderId)}</td><td>${esc(payment.method)} · ${esc(payment.reference || 'Sans référence')}</td><td>${fmtMoney(payment.amount, payment.currency)}</td><td><button class="mini-action" data-payment-review="${esc(payment.id)}" data-status="verified">Confirmer la réception</button> <button class="mini-action" data-payment-review="${esc(payment.id)}" data-status="failed">Refuser</button></td></tr>`;
  }).join('');
  const deliveries = admin.deliveryQueue.filter((item) => !['delivered','cancelled','failed'].includes(item.status));
  const deliveryRows = deliveries.map(delivery => {
    const order = state.data.orders.find(item => item.id === delivery.orderId);
    const canAssign = ['requested', 'assigned'].includes(delivery.status) && ['accepted', 'preparing', 'out_for_delivery'].includes(order?.status);
    const current = couriers.find(item => item.id === delivery.courierId);
    let action = esc(current?.company || 'En attente de confirmation');
    if (canAssign) {
      action = couriers.length ? `<select class="admin-select" aria-label="Transporteur de ${esc(order.number)}" data-assign-delivery="${esc(delivery.id)}">
        <option disabled ${current ? '' : 'selected'} value="">Affecter…</option>${couriers.map(item => `<option value="${esc(item.id)}" ${item.id === delivery.courierId ? 'selected' : ''}>${esc(item.company)}</option>`).join('')}</select>` : 'Aucun transporteur activé';
    }
    return `<tr><td>${esc(order?.number || delivery.orderId)}</td><td>${esc(delivery.pickup)} → ${esc(delivery.destination)}</td><td>${esc(delivery.status)}</td><td>${action}</td></tr>`;
  }).join('');
  const disputeRows = admin.disputes.filter((item) => item.status === 'open').map((item) => `<tr><td>${esc(item.orderId)}</td><td>${esc(item.reason)}</td><td>${esc(item.description)}</td><td><button class="mini-action" data-dispute-review="${esc(item.id)}" data-status="resolved">Marquer résolu</button> <button class="mini-action" data-dispute-review="${esc(item.id)}" data-status="rejected">Rejeter</button></td></tr>`).join('');
  const reviewRows = admin.reviews.filter((item) => item.status === 'pending_moderation').map((item) => `<tr><td>${esc(item.orderId)}</td><td>${'★'.repeat(item.rating)}${'☆'.repeat(5-item.rating)}</td><td>${esc(item.comment || 'Sans commentaire')}</td><td><button class="mini-action" data-review-status="${esc(item.id)}" data-status="approved">Publier</button><button class="mini-action" data-review-status="${esc(item.id)}" data-status="rejected">Masquer</button></td></tr>`).join('');
  return `${pageHeading('Opérations Marchélink', 'Administration du réseau.', 'Validation des entreprises, flux de commandes, frais et historique.', `<a class="btn btn-secondary" href="/api/admin/orders.csv">${icon('arrowUp',14)} Export CSV</a>`)}
    <section class="section-block"><div class="section-toolbar"><div><h2>Sécurité</h2><span>Activité regroupée par source sur 15 minutes · actualisation toutes les 10 secondes</span></div></div>
      <article class="panel" data-security-events style="max-height:290px;overflow:auto">${securityRows(admin.securityEvents)}</article></section>
    ${partnerRows ? `<details class="section-block"><summary>Gérer les fournisseurs déjà examinés (${partners.length})</summary><article class="panel"><div class="table-wrap"><table class="data-table"><thead><tr><th>Entreprise</th><th>État</th><th>Décision</th></tr></thead><tbody>${partnerRows}</tbody></table></div></article></details>` : ''}
    <section class="metric-grid"><article class="metric-card"><div class="metric-top">Comptes fournisseurs en attente<span class="metric-icon">${icon('clock')}</span></div><div class="metric-value">${admin.pendingSuppliers.length}</div></article><article class="metric-card"><div class="metric-top">Paiements à vérifier<span class="metric-icon">${icon('shield')}</span></div><div class="metric-value">${admin.payments.filter((item) => item.status === 'declared').length}</div></article><article class="metric-card"><div class="metric-top">Livraisons ouvertes<span class="metric-icon">${icon('truck')}</span></div><div class="metric-value">${deliveries.length}</div></article><article class="metric-card"><div class="metric-top">Dossiers signalés<span class="metric-icon">${icon('messages')}</span></div><div class="metric-value">${admin.disputes.filter((item) => item.status === 'open').length}</div></article></section>
    <section class="section-block"><div class="section-toolbar"><div><h2>Validation des fournisseurs</h2><span>Les offres publiques sont réservées aux comptes approuvés.</span></div></div><article class="panel">${supplierRows ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Entreprise</th><th>Activité</th><th>Zone</th><th>Inscription</th><th>Décision</th></tr></thead><tbody>${supplierRows}</tbody></table></div>` : emptyState('Aucun dossier en attente', 'Les nouvelles demandes seront listées ici.')}</article></section>
    <section class="section-block"><div class="section-toolbar"><div><h2>Déclarations de paiement</h2><span>Les paiements restent entre les parties ou un prestataire autorisé.</span></div></div><article class="panel">${paymentRows ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Commande</th><th>Mode & référence</th><th>Montant déclaré</th><th>Vérification</th></tr></thead><tbody>${paymentRows}</tbody></table></div>` : emptyState('Aucun paiement à vérifier', 'Les déclarations des acheteurs apparaîtront ici.')}</article></section>
    <section class="section-block"><div class="section-toolbar"><div><h2>Codes promotionnels</h2><span>Remise sur les produits, plafonnée à 50 %.</span></div><button class="btn btn-secondary btn-sm" data-action="create-promo">Créer un code</button></div><article class="panel">${(admin.promoCodes || []).length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Code</th><th>Remise</th><th>Utilisations</th><th>Expiration</th></tr></thead><tbody>${admin.promoCodes.map(item => `<tr><td class="primary-cell">${esc(item.code)}</td><td>${item.percent} %</td><td>${item.used} / ${item.maxUses}</td><td>${fmtDate(item.expiresAt)}</td></tr>`).join('')}</tbody></table></div>` : emptyState('Aucun code', 'Créez un code pour accorder une remise limitée.')}</article></section>
    <section class="section-block"><div class="section-toolbar"><div><h2>Demandes de livraison</h2><span>Affectation manuelle aux transporteurs actifs.</span></div><button class="btn btn-secondary btn-sm" data-action="invite-courier">Inviter un transporteur</button></div><article class="panel">${deliveryRows ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Commande</th><th>Trajet</th><th>État</th><th>Transporteur</th></tr></thead><tbody>${deliveryRows}</tbody></table></div>` : emptyState('Aucune livraison à affecter', 'Les demandes de livraison des commandes apparaîtront ici.')}</article></section>
    <section class="section-block"><div class="section-toolbar"><div><h2>Litiges & avis à modérer</h2><span>Traitement encadré et historique conservé.</span></div></div><article class="panel">${disputeRows || reviewRows ? `<div class="table-wrap"><table class="data-table"><tbody>${disputeRows}${reviewRows}</tbody></table></div>` : emptyState('Aucun dossier en attente', 'Les signalements et avis à modérer apparaîtront ici.')}</article></section>
    <section class="section-block"><div class="section-toolbar"><div><h2>Journal d’audit</h2><span>Actions sensibles consignées par acteur.</span></div></div><article class="panel">${admin.auditLogs.length ? `<div class="activity-list">${admin.auditLogs.slice(0, 12).map((item) => `<div class="activity-item"><i class="activity-dot"></i><div class="activity-text"><strong>${esc(item.action)}</strong> · ${esc(item.entityType)} · ${esc(item.entityId)}</div><time class="activity-time">${fmtDate(item.createdAt, {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time></div>`).join('')}</div>` : emptyState('Journal vide', 'Les opérations apparaîtront après les premières actions.')}</article></section>`;
}
function overview() {
  const firstName = state.user.name.trim().split(/\s+/)[0]; const seller = state.user.role === 'seller';
  if (state.user.role === 'admin') return adminOverview();
  if (state.user.role === 'courier') return courierOverview();
  const metrics = seller ? [
    ['Volume du mois', fmtMoney(state.data.stats.monthValue, state.data.stats.currency), `${state.data.stats.totalOrders} commande(s) au total`, 'chart'],
    ['Commandes actives', state.data.stats.activeOrders, `${state.data.stats.pendingOrders} en attente de réponse`, 'box'],
    ['Produits au catalogue', state.data.stats.productCount, 'Références disponibles', 'leaf'],
    ['Conversations', state.data.conversations.length, 'Échanges avec vos partenaires', 'messages']
  ] : [
    ['Achats ce mois', fmtMoney(state.data.stats.monthValue, state.data.stats.currency), `${state.data.stats.totalOrders} commande(s) au total`, 'chart'],
    ['Commandes en cours', state.data.stats.activeOrders, 'De la demande à la livraison', 'box'],
    ['Produits à découvrir', state.data.products.length, 'Fournisseurs sélectionnés', 'leaf'],
    ['Partenaires validés', (state.data.suppliers || []).length, 'Entreprises vérifiées sur le réseau', 'shield']
  ];
  const products = [...state.data.products].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))).slice(0, 4);
  const supplierPending = seller && state.user.verificationStatus !== 'APPROVED';
  return `${pageHeading(todayLabel(), `Bonjour ${esc(firstName)}.`, `${esc(state.user.businessType || roleLabel(state.user.role))} · ${esc(state.user.location)} · ${esc(state.user.country || 'Afrique')}`, `<button class="btn btn-secondary" data-tab="orders">${icon('calendar', 14)} Voir les commandes</button>${!seller ? `<button class="btn btn-secondary" data-tab="suppliers">${icon('globe', 14)} Trouver un fournisseur</button>` : ''}<button class="btn btn-primary" data-tab="market">${icon('market', 14)} ${seller ? 'Gérer mes offres' : 'Parcourir les offres'}</button>`)}
    ${supplierPending ? `<div class="notice" style="margin-bottom:15px">${icon('clock', 13)} &nbsp; ${state.user.verificationStatus === 'REJECTED' ? 'Dossier refusé. Contactez l’administration pour un nouvel examen.' : 'Votre dossier est en cours de vérification. La publication sera disponible après validation.'}</div>` : ''}
    ${networkStory(seller)}
    <section class="metric-grid">${metrics.map(([label, value, foot, ico]) => `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon">${icon(ico, 15)}</span></div><div class="metric-value">${value}</div><div class="metric-foot"><span class="metric-up">${label === 'Commandes actives' || label === 'Commandes en cours' ? '● ' : ''}</span>${foot}</div></article>`).join('')}</section>
    <section class="overview-grid"><article class="panel chart-panel"><div class="panel-head"><div><div class="panel-title">Activité commerciale</div><div class="panel-subtitle">Montant de vos commandes · 6 derniers mois</div></div><div class="chart-legend"><span><i></i>Volume</span></div></div>${trendChart()}</article><article class="panel"><div class="quick-head">À portée de main</div><div class="quick-stack"><div role="button" tabindex="0" class="quick-card" ${seller && !supplierPending ? 'data-action="create-product"' : `data-tab="${seller ? 'market' : 'suppliers'}"`}><span class="quick-icon">${icon(seller ? 'market' : 'globe')}</span><span class="quick-copy"><strong>${seller ? (supplierPending ? 'Voir le marché' : 'Ajouter une offre') : 'Trouver un fournisseur'}</strong><span>${seller ? (supplierPending ? 'Parcourez les offres disponibles' : 'Présentez vos produits et services') : 'Comparez les profils, secteurs et avis'}</span></span><span class="quick-arrow">${icon('arrowRight')}</span></div><div role="button" tabindex="0" class="quick-card" data-tab="orders"><span class="quick-icon">${icon('orders')}</span><span class="quick-copy"><strong>Suivre les commandes</strong><span>${state.data.stats.activeOrders} transaction(s) en cours</span></span><span class="quick-arrow">${icon('arrowRight')}</span></div><div role="button" tabindex="0" class="quick-card" data-tab="inbox"><span class="quick-icon">${icon('messages')}</span><span class="quick-copy"><strong>Vos conversations</strong><span>${state.data.conversations.length} fil(s) de discussion</span></span><span class="quick-arrow">${icon('arrowRight')}</span></div></div></article></section>
    <section class="section-block"><div class="section-toolbar"><div><h2>À découvrir cette semaine</h2><span>Offres d’entreprises sur plusieurs marchés</span></div><button class="action-link" data-tab="market">Tout le catalogue ${icon('arrowRight', 12)}</button></div><div class="product-grid">${products.map(productCard).join('')}</div></section>
    <section class="section-block"><div class="section-toolbar"><div><h2>Activité récente</h2><span>Les dernières nouvelles de votre espace</span></div></div><article class="panel">${activityList()}</article></section>`;
}
function market() {
  const availableCategories = ['Tout', ...new Set(state.data.products.map((item) => item.category).filter(Boolean).sort((a, b) => a.localeCompare(b, 'fr')))];
  const filtered = state.data.products.filter((item) => (!state.supplierId || item.supplierId === state.supplierId) && (state.category === 'Tout' || item.category === state.category) && (!state.search || `${item.name} ${item.category} ${item.location} ${item.description} ${item.supplierCompany}`.toLowerCase().includes(state.search.toLowerCase())));
  const seller = state.user.role === 'seller';
  const supplierPending = seller && state.user.verificationStatus !== 'APPROVED';
  return `${pageHeading('Offres professionnelles', 'Un marché à l’échelle du continent.', 'Des biens, des matières premières et des services proposés par des entreprises africaines.', seller ? (supplierPending ? '' : `<button class="btn btn-primary" data-action="create-product">${icon('plus')} Publier une offre</button>`) : `<button class="btn btn-secondary" data-tab="orders">${icon('orders')} Mes commandes</button>`)}
    ${supplierPending ? `<div class="notice" style="margin-bottom:15px">${state.user.verificationStatus === 'REJECTED' ? 'Dossier refusé. Contactez l’administration pour un nouvel examen.' : 'Votre dossier attend une validation administrative avant publication.'}</div>` : ''}
    <div class="catalog-controls">${state.supplierId ? `<button class="filter-chip active" data-action="clear-supplier">${esc(state.data.suppliers?.find(item => item.id === state.supplierId)?.company || "Fournisseur")} ×</button>` : ""}${availableCategories.map((item) => `<button class="filter-chip ${state.category === item ? 'active' : ''}" data-category="${esc(item)}">${esc(item)}</button>`).join('')}<label class="catalog-search">${icon('search', 14)}<input data-catalog-search placeholder="Produit, région, filière…" value="${esc(state.search)}" aria-label="Filtrer le catalogue"/></label></div>
    <div class="section-toolbar"><span>${filtered.length} offre(s) disponibles</span><span>Chaque prix reste dans la devise indiquée par le fournisseur.</span></div>
    ${filtered.length ? `<div class="product-grid">${filtered.map(productCard).join('')}</div>` : emptyState('Aucun résultat pour le moment', 'Modifiez votre recherche ou choisissez une autre filière.')}`;
}
function supplierDirectory() {
  const suppliers = state.data.suppliers || [];
  const availableCategories = ['Tous les secteurs', ...new Set(suppliers.flatMap((supplier) => supplier.categories).filter(Boolean).sort((a, b) => a.localeCompare(b, 'fr')))];
  const query = state.supplierSearch.trim().toLocaleLowerCase('fr');
  const filtered = suppliers.filter((supplier) => {
    const matchesQuery = !query || `${supplier.company} ${supplier.businessType} ${supplier.country} ${supplier.location} ${supplier.categories.join(' ')}`.toLocaleLowerCase('fr').includes(query);
    const matchesCategory = state.supplierCategory === 'Tous les secteurs' || supplier.categories.includes(state.supplierCategory);
    return matchesQuery && matchesCategory;
  });
  const cards = filtered.map((supplier, index) => `<article class="supplier-card" style="--card-index:${Math.min(index, 7)}">
    <div class="supplier-card-top"><span class="supplier-monogram">${esc(initials(supplier.company))}</span><span class="verified-label">${icon('shield', 13)} Fournisseur vérifié</span></div>
    <div class="supplier-title-block"><p>${esc(supplier.businessType)}</p><h2>${esc(supplier.company)}</h2><span class="supplier-location">${icon('location', 14)} ${esc(supplier.location)} · ${esc(supplier.country)}</span></div>
    <div class="supplier-score ${supplier.reliabilityScore ? 'scored' : ''}">${supplier.reliabilityScore !== null ? `<strong>${supplier.reliabilityScore}<small>/100</small></strong><span>Indice de fiabilité</span>` : supplier.averageRating !== null ? `<strong class="rating-value">${icon('star', 16)} ${supplier.averageRating}<small>/5</small></strong><span>${supplier.reviewCount} avis approuvé(s) · Indice en construction</span>` : `<strong class="new-partner">Évaluation en cours</strong><span>Avis publiés après modération</span>`}</div>
    <div class="supplier-evidence"><div><strong>${fmtNumber(supplier.completedOrders)}</strong><span>commande(s) terminée(s)</span></div><div><strong>${fmtNumber(supplier.offerCount)}</strong><span>offre(s) active(s)</span></div>${supplier.completionRate !== null ? `<div><strong>${supplier.completionRate}%</strong><span>taux de réalisation</span></div>` : ''}</div>
    <div class="supplier-sectors">${supplier.categories.length ? supplier.categories.slice(0, 3).map((category) => `<span>${esc(category)}</span>`).join('') : '<span>Profil professionnel</span>'}</div>
    <div class="supplier-card-bottom"><span class="supplier-rating-note">${supplier.reviewCount ? `${supplier.reviewCount} avis vérifié(s) · ${supplier.averageRating}/5` : 'Pas encore d’avis modéré'}</span><button class="btn btn-secondary supplier-offers" data-supplier-offers="${esc(supplier.id)}">Voir les offres ${icon('arrowRight', 14)}</button></div>
  </article>`).join('');
  return `${pageHeading('Partenaires du réseau', 'Choisir un fournisseur avec confiance.', 'Comparez des entreprises vérifiées, leurs offres et les résultats de leurs commandes sur Marchélink.', `<button class="btn btn-secondary" data-tab="market">${icon('market', 14)} Parcourir les offres</button>`)}
    <section class="supplier-intro"><div><span class="eyebrow">Des entreprises de tout le continent</span><h2>Le bon partenaire,<br /><em>à la bonne échelle.</em></h2><p>PME, grossistes, prestataires et groupes industriels : explorez les profils validés et leurs preuves d’activité.</p></div><div class="supplier-intro-stats"><div><strong>${suppliers.length}</strong><span>entreprises vérifiées</span></div><div><strong>${new Set(suppliers.map((supplier) => supplier.country)).size}</strong><span>marchés représentés</span></div></div></section>
    <div class="directory-controls"><label class="directory-search">${icon('search', 17)}<input data-supplier-search placeholder="Entreprise, secteur ou pays…" value="${esc(state.supplierSearch)}" aria-label="Rechercher un fournisseur" /></label><label class="directory-filter">${icon('filter', 16)}<select data-supplier-category aria-label="Filtrer par secteur">${availableCategories.map((category) => `<option ${state.supplierCategory === category ? 'selected' : ''}>${esc(category)}</option>`).join('')}</select></label><span class="directory-result-count">${filtered.length} partenaire(s)</span></div>
    ${filtered.length ? `<div class="supplier-grid">${cards}</div>` : emptyState('Aucun partenaire dans cette sélection', 'Essayez un autre terme ou changez le secteur d’activité.')}
    <p class="reliability-method">L’indice apparaît après au moins 5 commandes clôturées et 3 avis approuvés. Il combine la note moyenne (70 %) et le taux de commandes terminées (30 %). Les commandes refusées ou en litige entrent dans le calcul ; les annulations acheteur en sont exclues.</p>`;
}
function ordersPage() {
  const filtered = state.data.orders.filter((order) => state.orderFilter === 'Toutes' || (state.orderFilter === 'En cours' ? ['pending_supplier', 'awaiting_buyer_approval', 'accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'disputed'].includes(order.status) : state.orderFilter === 'Terminées' ? ['completed', 'rejected', 'cancelled'].includes(order.status) : true));
  const actions = state.user.role === 'buyer' ? `<button class="btn btn-primary" data-tab="market">${icon('plus')} Nouvelle commande</button>` : state.user.role === 'seller' ? `<button class="btn btn-secondary" data-tab="market">${icon('market')} Voir mes offres</button>` : state.user.role === 'admin' ? `<a class="btn btn-primary" href="/api/admin/orders.csv">${icon('arrowUp')} Exporter CSV</a>` : `<button class="btn btn-secondary" data-tab="missions">${icon('truck')} Voir mes missions</button>`;
  return `${pageHeading('Transactions', 'Commandes & livraisons.', 'Suivez chaque étape de vos échanges professionnels.', actions)}
    <div class="catalog-controls">${['Toutes', 'En cours', 'Terminées'].map((item) => `<button class="filter-chip ${state.orderFilter === item ? 'active' : ''}" data-order-filter="${item}">${item}</button>`).join('')}</div>
    <article class="panel">${filtered.length ? table(filtered) : emptyState('Aucune commande dans cette sélection', 'Les nouvelles transactions s’afficheront ici.', actions)}</article>
    <section class="section-block"><div class="section-toolbar"><div><h2>Un parcours clair, étape par étape</h2><span>Montants, frais et conditions enregistrés sur chaque commande.</span></div></div><article class="panel" style="padding:19px"><div class="status-steps"><b class="done"></b> Demande envoyée <i></i><b class="${state.data.orders.some((o) => ['accepted','preparing','ready_for_pickup','out_for_delivery','delivered','completed'].includes(o.status)) ? 'done' : ''}"></b> Accord fournisseur <i></i><b class="${state.data.orders.some((o) => ['ready_for_pickup','out_for_delivery','delivered','completed'].includes(o.status)) ? 'done' : ''}"></b> Préparation / retrait <i></i><b class="${state.data.orders.some((o) => ['delivered','completed'].includes(o.status)) ? 'done' : ''}"></b> Réception</div></article></section>`;
}
function inboxPage() {
  const conversations = state.data.conversations; const selected = conversations.find((item) => item.id === state.conversation);
  const messages = selected?.messages || [];
  return `${pageHeading('Échanges directs', 'La conversation continue.', 'Parlez commandes, délais et prochaines récoltes au même endroit.')}
    <section class="panel inbox-layout"><div class="inbox-list"><div class="inbox-title">Vos échanges <span class="conversation-total">${conversations.length}</span></div>${conversations.length ? conversations.map((conversation) => { const last = conversation.messages.at(-1); return `<button type="button" class="conversation-row ${selected?.id === conversation.id ? 'active' : ''} ${conversation.unreadCount ? 'unread' : ''}" data-conversation="${esc(conversation.id)}" aria-label="Conversation avec ${esc(conversation.participant)}${conversation.unreadCount ? ` · ${conversation.unreadCount} message(s) non lu(s)` : ''}">${initialsAvatar(conversation.participantName || conversation.participant, 'blue')}<span class="conversation-info"><span class="conversation-top"><strong>${esc(conversation.participant)}</strong><time>${timeAgo(conversation.updatedAt)}</time></span><span class="conversation-preview">${esc(last?.text || conversation.productName)}</span><span class="conversation-product">${esc(conversation.productName)}</span></span><span class="conversation-unread" data-conversation-count="${esc(conversation.id)}" ${conversation.unreadCount ? '' : 'hidden'}>${conversation.unreadCount > 99 ? '99+' : conversation.unreadCount || ''}</span></button>`; }).join('') : `<div style="padding:19px">${emptyState('Pas encore de conversation', 'Une discussion se crée dès votre première commande.')}</div>`}</div>
      <div class="chat-pane">${selected ? `<div class="chat-head">${initialsAvatar(selected.participantName || selected.participant, 'blue')}<div><strong>${esc(selected.participant)}</strong><span>${esc(selected.participantName)} · Partenaire professionnel</span></div><span class="chat-context">${esc(selected.productName)}</span></div><div class="chat-messages" aria-live="polite" aria-relevant="additions text">${messages.map((message) => `<div class="message ${message.senderId === state.user.id ? 'mine' : ''}"><div class="message-bubble">${esc(message.text)}</div><time>${message.senderId === state.user.id ? 'Vous' : esc(selected.participant)} · ${fmtDate(message.createdAt, { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}${message.senderId === state.user.id ? `<span class="message-receipt">${message.readAt ? 'Lu' : 'Envoyé'}</span>` : ''}</time></div>`).join('')}</div><form class="chat-compose" data-form="message"><textarea data-message-input name="text" placeholder="Écrivez votre message…" aria-label="Votre message" required maxlength="1500"></textarea><button class="send-btn" aria-label="Envoyer le message">${icon('send', 16)}</button></form>` : `<div class="chat-pane" style="display:grid;place-items:center;padding:24px">${emptyState('Votre prochain échange commence ici', 'Passez une commande ou découvrez un fournisseur sur le marché.', `<button class="btn btn-primary btn-sm" data-tab="market">Explorer le marché</button>`)}</div>`}</div></section>`;
}
function analyticsPage() {
  const currency = state.data.stats.currency || state.user.currency || 'XAF'; const orders = state.data.orders.filter((item) => !['cancelled', 'rejected'].includes(item.status) && (item.currency || 'XAF') === currency); const delivered = orders.filter((item) => ['delivered', 'completed'].includes(item.status)); const volume = orders.reduce((sum, item) => sum + item.total, 0); const units = orders.reduce((sum, item) => sum + item.quantity, 0);
  const monthly = Array.from({ length: 6 }, (_, index) => { const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (5 - index)); return { date, total: 0 }; });
  for (const order of orders) { const date = new Date(order.createdAt); const month = monthly.find((entry) => entry.date.getMonth() === date.getMonth() && entry.date.getFullYear() === date.getFullYear()); if (month) month.total += order.total; }
  const max = Math.max(...monthly.map((item) => item.total), 1);
  const share = state.user.role === 'seller' ? 'Ventes enregistrées' : 'Achats enregistrés';
  return `${pageHeading('Performance', 'Votre activité, en perspective.', 'Un aperçu lisible de vos transactions sur Marchélink.')}
    <div class="analytics-grid"><article class="analytics-hero"><div><div class="eyebrow">${share}</div><h2>Des échanges qui prennent racine.</h2><p>Le volume est calculé en ${esc(currency)} ; les devises sont suivies séparément.</p></div><div class="analytics-total">${fmtMoney(volume, currency)}<small>Volume total des commandes</small></div></article>
      <article class="panel"><div class="panel-head"><div><div class="panel-title">Volume mensuel</div><div class="panel-subtitle">Commandes par mois · 6 derniers mois</div></div></div><div class="analytics-bars">${monthly.map((month) => `<div class="bar-column"><span class="bar-value">${month.total ? `${Math.round(month.total / 1000)}k` : '—'}</span><div class="bar-stack"><div class="bar-fill" style="height:${Math.max(4, month.total / max * 100)}%"></div></div><span class="bar-label">${new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(month.date).replace('.', '')}</span></div>`).join('')}</div></article>
      <article class="panel"><div class="panel-head"><div><div class="panel-title">Repères de votre activité</div><div class="panel-subtitle">En ${esc(currency)} · sans conversion de change</div></div></div><div class="metric-list"><div class="metric-line"><span>Transactions enregistrées</span><strong>${orders.length}</strong></div><div class="metric-line"><span>Commandes réceptionnées</span><strong>${delivered.length}</strong></div><div class="metric-line"><span>Unités commandées</span><strong>${fmtNumber(units)}</strong></div><div class="metric-line"><span>Panier moyen</span><strong>${fmtMoney(orders.length ? volume / orders.length : 0, currency)}</strong></div><div class="metric-line"><span>Partenaires engagés</span><strong>${new Set(orders.map((o) => o.counterparty)).size}</strong></div></div></article>
      <article class="panel"><div class="panel-head"><div><div class="panel-title">Des échanges plus proches</div><div class="panel-subtitle">Votre activité sur le réseau</div></div><span class="metric-icon">${icon('globe')}</span></div><div class="metric-list"><div class="metric-line"><span>Produits au catalogue</span><strong>${state.user.role === 'seller' ? state.data.stats.productCount : state.data.products.length}</strong></div><div class="metric-line"><span>Commandes en cours</span><strong>${state.data.stats.activeOrders}</strong></div><div class="metric-line"><span>Fils de discussion</span><strong>${state.data.conversations.length}</strong></div></div></article>
      <article class="panel"><div class="panel-head"><div><div class="panel-title">Vos transactions récentes</div><div class="panel-subtitle">Les dernières commandes enregistrées en ${esc(currency)}</div></div><button class="action-link" data-tab="orders">Tout voir ${icon('arrowRight', 12)}</button></div>${orders.length ? `<div class="activity-list">${orders.slice(0, 4).map((item) => `<div class="activity-item"><i class="activity-dot"></i><div class="activity-text"><strong>${esc(item.productName)}</strong> · ${fmtMoney(item.total, item.currency)}<br><span style="color:#818a7e">${esc(item.counterparty)}</span></div><time class="activity-time">${fmtDate(item.createdAt)}</time></div>`).join('')}</div>` : `<div style="padding:0 17px 17px">${emptyState('Aucune donnée à afficher', 'Les indicateurs se mettront à jour avec vos commandes.')}</div>`}</article>
    </div>`;
}
function settingsPage() {
  const user = state.user;
  const totpButton = `<button class="btn btn-secondary" data-action="totp-note">${state.data.totpEnabled ? 'Gérer le code de connexion' : 'Activer le code de connexion'}</button>`;
  return `${pageHeading('Votre entreprise', 'Les bons détails font le lien.', 'Gérez votre profil, votre secteur et votre marché de référence.', totpButton)}
    <section class="settings-grid"><aside class="panel settings-menu"><button class="settings-link active" data-action="profile-focus">${icon('user', 14)} &nbsp; Profil entreprise</button><button class="settings-link" data-action="security-note">${icon('shield', 14)} &nbsp; Connexion & sécurité</button></aside>
      <article class="panel settings-card"><h2>Informations professionnelles</h2><p>Ces informations apparaissent dans vos échanges et vos offres.</p><form data-form="settings"><div class="form-grid"><div class="field"><label for="setting-name">Votre nom</label><input id="setting-name" name="name" value="${esc(user.name)}" required maxlength="80" /></div><div class="field"><label for="setting-company">Nom de l’entreprise</label><input id="setting-company" name="company" value="${esc(user.company)}" required maxlength="100" /></div><div class="field"><label for="setting-email">Adresse e-mail</label><input id="setting-email" value="${esc(user.email)}" disabled /></div><div class="field"><label for="setting-role">Votre rôle</label><input id="setting-role" value="${roleLabel(user.role)}" disabled /></div><div class="field"><label for="setting-type">Secteur d’activité</label><input id="setting-type" name="businessType" value="${esc(user.businessType || 'Entreprise')}" maxlength="80" /></div><div class="field"><label for="setting-country">Pays</label><select id="setting-country" name="country">${countryOptions(user.country)}</select></div><div class="field"><label for="setting-location">Ville, région ou zone</label><input id="setting-location" name="location" value="${esc(user.location)}" required maxlength="100" /></div><div class="field"><label for="setting-currency">Devise de référence</label><select id="setting-currency" name="currency">${currencyOptions(user.currency || 'XAF')}</select></div></div><div class="notice">${icon('globe', 13)} &nbsp; La devise de référence sert aux indicateurs de votre compte. Les offres gardent la devise publiée par le fournisseur.</div><div class="settings-actions"><button class="btn btn-primary">Enregistrer les modifications</button></div></form><div style="border-top:1px solid var(--line);margin-top:18px;padding-top:16px;display:flex;justify-content:space-between;align-items:center"><div><strong style="font-size:10px">Session Marchélink</strong><div style="color:#8a9486;font-size:9px;margin-top:4px">Connecté en tant que ${esc(user.email)}</div></div><button class="btn btn-danger btn-sm" data-action="logout">${icon('arrowRight', 13)} Se déconnecter</button></div></article></section>`;
}
function pageContent() {
  return ({ overview, suppliers: supplierDirectory, market, orders: ordersPage, inbox: inboxPage, analytics: analyticsPage, settings: settingsPage, admin: adminPage, missions: missionsPage })[state.tab]?.() || overview();
}
function refreshOrderPreview() {
  const form = document.querySelector('#order-form');
  if (form) updateOrderQuote(form, state.data.products.find(item => item.id === form.elements.productId.value));
}
function renderApp() {
  app.innerHTML = `<a class="skip-link" href="#workspace-content">Aller au contenu</a><div class="app-shell"><main class="main-area" id="workspace-content">${topbar()}<div class="page-content">${pageContent()}</div></main></div>${bottomNavigation()}<span class="sr-only" id="inbox-live-status" role="status" aria-live="polite" aria-atomic="true"></span>${state.modal ? renderModal() : ''}`;
  bindNetworkStory();
  refreshOrderPreview();
}
function renderAuth() {
  disposeStory();
  if (resetToken) {
    app.innerHTML = `<main class="auth-shell"><section class="auth-visual"><div class="auth-brand"><span class="brand-icon">m.</span>marchélink</div><div class="auth-model" aria-hidden="true">${cargoScene()}</div></section>
      <section class="auth-form-side"><form class="auth-form" data-form="reset">
        <div class="eyebrow">Sécurité du compte</div><h2>Nouveau mot de passe</h2>
        <p>Choisissez au moins 15 caractères. Vos autres sessions seront fermées.</p>
        <div class="field"><label for="reset-password">Mot de passe</label><input id="reset-password" name="password" type="password" autocomplete="new-password" minlength="15" maxlength="256" required></div>
        <div class="field"><label for="confirm-password">Confirmation</label><input id="confirm-password" name="confirmation" type="password" autocomplete="new-password" minlength="15" maxlength="256" required></div>
        <button class="btn btn-primary auth-submit">Enregistrer le mot de passe</button>
        <div class="auth-switch"><button type="button" data-auth-mode="login">Retour à la connexion</button></div>
      </form></section></main>`;
    return;
  }
  if (state.authMode === 'totp-challenge') {
    app.innerHTML = `<main class="auth-shell"><section class="auth-visual"><div class="auth-brand"><span class="brand-icon">m.</span>marchélink</div><div class="auth-model" aria-hidden="true">${cargoScene()}</div></section><section class="auth-form-side"><form class="auth-form" data-form="totp-challenge"><div class="eyebrow">Deuxième étape</div><h2>Code de votre application</h2><p>Ouvrez votre application d’authentification et saisissez son code à six chiffres. Cette demande expire dans cinq minutes.</p><div class="field"><label for="totp-code">Code à six chiffres</label><input id="totp-code" name="otp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required autofocus></div><button class="btn btn-primary auth-submit">Terminer la connexion</button><div class="auth-switch"><button type="button" data-auth-mode="login">Recommencer</button></div></form></section></main>`;
    return;
  }
  const registering = state.authMode === 'register';
  app.innerHTML = `<main class="auth-shell"><section class="auth-visual"><div class="auth-brand"><span class="brand-icon">m.</span><span>marché<span style="color:var(--lime)">link</span></span></div><div class="auth-model" aria-hidden="true">${cargoScene()}</div><div class="auth-copy"><div class="eyebrow">Le marché africain à portée de main</div><h1>Le continent échange.<br />Les entreprises grandissent.</h1><p>Des offres professionnelles, des partenaires de confiance et une nouvelle façon de s’approvisionner à l’échelle africaine.</p><div class="auth-stat"><div><strong>Tous secteurs</strong><span>commerce, services, industrie</span></div><div><strong>Multi-marchés</strong><span>du local au transfrontalier</span></div><div><strong>En confiance</strong><span>à chaque transaction</span></div></div></div></section><section class="auth-form-side"><form class="auth-form" data-form="auth"><div class="eyebrow">Marchélink professionnel</div><h2>${registering ? 'Entrez dans le réseau.' : 'Ravi de vous retrouver.'}</h2><p>${registering ? 'Créez un espace pour votre entreprise et votre activité.' : 'Connectez-vous pour retrouver votre activité.'}</p>${registering ? `<div class="auth-tabs"><button type="button" class="auth-tab ${state.registerRole === 'buyer' ? 'active' : ''}" data-role="buyer">Je suis acheteur</button><button type="button" class="auth-tab ${state.registerRole === 'seller' ? 'active' : ''}" data-role="seller">Je suis fournisseur</button></div><div class="field"><label for="auth-name">Votre nom</label><input id="auth-name" name="name" placeholder="Votre nom complet" required minlength="2" maxlength="80" /></div><div class="field"><label for="auth-company">Entreprise</label><input id="auth-company" name="company" placeholder="Nom de votre entreprise" required minlength="2" maxlength="100" /></div><div class="field"><label for="auth-business">Secteur d’activité</label><input id="auth-business" name="businessType" placeholder="Commerce, restauration, construction, industrie…" maxlength="80" /></div>` : ''}<div class="field"><label for="auth-email">Adresse e-mail</label><input id="auth-email" name="email" type="email" autocomplete="email" placeholder="vous@entreprise.com" required /></div><div class="field"><label for="auth-password">Mot de passe</label><input id="auth-password" name="password" type="password" autocomplete="${registering ? 'new-password' : 'current-password'}" placeholder="${registering ? '15 caractères minimum' : 'Votre mot de passe'}" required ${registering ? 'minlength="15" maxlength="256"' : ''} /></div>${registering ? `<div class="form-grid"><div class="field"><label for="auth-phone">Téléphone professionnel</label><input id="auth-phone" name="phone" type="tel" placeholder="+237 …" maxlength="30" /></div><div class="field"><label for="auth-country">Pays</label><select id="auth-country" name="country">${countryOptions('Cameroun')}</select></div><div class="field"><label for="auth-location">Ville, région ou zone</label><input id="auth-location" name="location" placeholder="Douala, Littoral" value="Douala, Cameroun" maxlength="100" /></div><div class="field"><label for="auth-currency">Devise de référence</label><select id="auth-currency" name="currency">${currencyOptions('XAF')}</select></div></div>` : ''}<button class="btn btn-primary auth-submit">${registering ? 'Créer mon espace' : 'Se connecter'} ${icon('arrowRight', 14)}</button><div class="auth-switch">${registering ? 'Vous avez déjà un compte ?' : 'Vous découvrez Marchélink ?'} <button type="button" data-auth-mode="${registering ? 'login' : 'register'}">${registering ? 'Se connecter' : 'Créer un compte'}</button></div>${registering ? `<div class="notice">Les fournisseurs sont validés manuellement avant publication de leurs offres. Les comptes acheteurs peuvent explorer le marché immédiatement.</div>` : `<details class="auth-switch"><summary>Mot de passe oublié ?</summary><p>Demandez un lien personnel à l’administrateur de Marchélink. Il sera valable 15 minutes et utilisable une seule fois.</p></details>`}</form></section></main>`;
}
function modalShell(title, subtitle, body, footer = '', wide = false) {
  return `<div class="modal-backdrop" data-action="backdrop"><section class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><header class="modal-head"><div><h2>${esc(title)}</h2><p>${esc(subtitle)}</p></div><button class="close-btn" data-action="close-modal" aria-label="Fermer">${icon('close', 14)}</button></header><div class="modal-body">${body}</div>${footer ? `<footer class="modal-foot">${footer}</footer>` : ''}</section></div>`;
}
function renderModal() {
  const modal = state.modal; const product = state.data.products.find((item) => item.id === modal.productId);
  if (modal.type === 'totp-setup') {
    const body = `<form data-form="totp-setup" id="totp-setup-form"><p>Votre mot de passe est demandé avant d’activer la deuxième étape de connexion.</p><div class="field"><label for="totp-password">Mot de passe actuel</label><input id="totp-password" type="password" name="currentPassword" autocomplete="current-password" required></div></form>`;
    return modalShell('Application d’authentification', 'Les codes fonctionnent sans courriel et changent toutes les 30 secondes.', body, '<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-primary" type="submit" form="totp-setup-form">Continuer</button>');
  }
  if (modal.type === 'totp-enroll') {
    const body = `<p>Ajoutez un compte Marchélink dans votre application d’authentification avec cette clé personnelle. Conservez-la en privé.</p><div class="notice" style="overflow-wrap:anywhere"><strong>${esc(modal.secret)}</strong></div><form data-form="totp-confirm" id="totp-confirm-form"><div class="field"><label for="totp-confirm-code">Code affiché dans l’application</label><input id="totp-confirm-code" name="otp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></div></form>`;
    return modalShell('Confirmer votre application', 'Votre code sera exigé après le mot de passe lors des prochaines connexions.', body, '<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-primary" type="submit" form="totp-confirm-form">Activer la protection</button>');
  }
  if (modal.type === 'totp-disable') {
    const body = `<form data-form="totp-disable" id="totp-disable-form"><div class="field"><label for="totp-disable-password">Mot de passe actuel</label><input id="totp-disable-password" type="password" name="currentPassword" autocomplete="current-password" required></div></form>`;
    return modalShell('Désactiver les codes', 'Toutes vos sessions seront fermées.', body, '<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-danger" type="submit" form="totp-disable-form">Désactiver</button>');
  }
  if (modal.type === 'create-promo') {
    const body = `<form data-form="create-promo" id="promo-form"><div class="form-grid"><div class="field"><label for="promo-code">Code</label><input id="promo-code" name="code" minlength="4" maxlength="32" pattern="[A-Za-z0-9_-]{4,32}" required placeholder="BIENVENUE10"></div><div class="field"><label for="promo-percent">Remise en %</label><input id="promo-percent" name="percent" type="number" min="1" max="50" required></div><div class="field"><label for="promo-uses">Nombre maximum d’utilisations</label><input id="promo-uses" name="maxUses" type="number" min="1" max="100000" required></div><div class="field"><label for="promo-expires">Expiration</label><input id="promo-expires" name="expiresAt" type="datetime-local" required></div></div></form>`;
    return modalShell('Créer un code promotionnel', 'La remise est calculée sur les produits au moment de la commande.', body, '<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-primary" type="submit" form="promo-form">Créer le code</button>');
  }
  if (modal.type === 'password') {
    const form = `<form id="password-form" data-form="password" class="form-grid">
      <div class="field full"><label for="old-password">Mot de passe actuel</label><input id="old-password" type="password" name="currentPassword" autocomplete="current-password" maxlength="256" required></div>
      <div class="field full"><label for="new-password">Nouveau mot de passe · 15 caractères minimum</label><input id="new-password" type="password" name="password" autocomplete="new-password" minlength="15" maxlength="256" required></div>
      <div class="field full"><label for="repeat-password">Confirmer le nouveau mot de passe</label><input id="repeat-password" type="password" name="confirmation" autocomplete="new-password" required></div>
    </form>`;
    return modalShell('Connexion et sécurité', 'La modification fermera toutes les sessions de ce compte.', form,
      '<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-primary" type="submit" form="password-form">Changer le mot de passe</button>');
  }
  if (modal.type === 'invite-courier') {
    const form = `<form id="courier-form" data-form="courier" class="form-grid">
      <div class="field"><label for="courier-name">Nom du transporteur</label><input id="courier-name" name="name" minlength="2" maxlength="80" required></div>
      <div class="field"><label for="courier-company">Entreprise</label><input id="courier-company" name="company" minlength="2" maxlength="100" required></div>
      <div class="field"><label for="courier-email">Adresse e-mail</label><input type="email" id="courier-email" name="email" maxlength="254" required></div>
      <div class="field"><label for="courier-location">Zone desservie</label><input id="courier-location" name="location" minlength="2" maxlength="100" required></div>
    </form>`;
    return modalShell('Inviter un transporteur', 'Le transporteur choisira son mot de passe avec un lien personnel.', form,
      '<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-primary" type="submit" form="courier-form">Créer le lien</button>');
  }
  if (modal.type === 'invitation') {
    return modalShell('Invitation de ' + modal.name, 'Transmettez ce lien en privé au transporteur. Il expire dans 15 minutes.',
      `<div class="field"><label for="invitation-link">Lien à usage unique · affiché une seule fois</label><input type="text" id="invitation-link" readonly value="${esc(modal.link)}"></div>`,
      '<button class="btn btn-secondary" data-action="close-modal">Fermer</button><button class="btn btn-primary" data-action="copy-invitation">Copier le lien</button>');
  }
  if (modal.type === 'product' && product) {
    const own = product.supplierId === state.user.id;
    const comparisons = product.comparisonKey ? state.data.products.filter((item) => item.comparisonKey === product.comparisonKey && item.id !== product.id) : [];
    const body = `<div class="product-detail-top"><div class="product-detail-art ${esc(product.accent)}">${icon(productGlyph(product), 38)}</div><div><h3>${esc(product.name)}</h3><p>${esc(product.category)} · ${esc(product.location)}</p><p style="margin-top:7px">${own ? 'Votre offre' : `Fournisseur vérifié : ${esc(dbCompany(product.supplierId))}`}</p></div></div><div class="detail-price">${fmtMoney(product.price, product.currency)} <small>/ ${esc(product.unit)}</small></div><p class="detail-desc">${esc(product.description || 'Offre publiée par une entreprise Marchélink.')}</p><div class="detail-stats"><div class="detail-stat"><span>Stock indicatif</span><strong>${fmtNumber(product.stock)} ${esc(product.unit)}</strong></div><div class="detail-stat"><span>Minimum de commande</span><strong>${fmtNumber(product.minQuantity)} ${esc(product.unit)}</strong></div><div class="detail-stat"><span>Frais de livraison</span><strong>${fmtMoney(product.deliveryFee || 0, product.currency)}</strong></div></div><div class="notice">Mis à jour ${product.updatedAt ? fmtDate(product.updatedAt) : 'récemment'} · Le prix sera figé dans votre récapitulatif à l’envoi de la commande.</div>${comparisons.length ? `<div class="section-toolbar" style="margin-top:18px"><div><h2>Autres offres comparables</h2><span>Les montants restent dans la devise de chaque fournisseur.</span></div></div><div class="comparison-list">${comparisons.map((item) => `<button class="comparison-row" data-product="${esc(item.id)}"><span><strong>${esc(item.supplierCompany || 'Fournisseur')}</strong><small>${esc(item.location)}</small></span><b>${fmtMoney(item.price, item.currency)} / ${esc(item.unit)}</b></button>`).join('')}</div>` : ''}`;
    const footer = own ? `<button class="btn btn-danger btn-sm" data-action="delete-product" data-id="${esc(product.id)}">Retirer l’offre</button><button class="btn btn-secondary" data-action="edit-product" data-id="${esc(product.id)}">Modifier l’offre</button>` : state.user.role === 'buyer' ? `<button class="btn btn-secondary" data-action="close-modal">Continuer à explorer</button><button class="btn btn-primary" data-action="order-product" ${product.stock < product.minQuantity ? 'disabled' : ''} data-id="${esc(product.id)}">${icon('box', 14)} ${product.stock < product.minQuantity ? 'Stock insuffisant' : 'Préparer une commande'}</button>` : `<button class="btn btn-secondary" data-action="close-modal">Fermer</button>`;
    return modalShell(own ? 'Votre offre' : 'Détail de l’offre', `${product.currency} · ${product.supplierCompany || 'Marchélink'}`, body, footer, true);
  }
  if (modal.type === 'order' && product) {
    return modalShell('Configurer la commande', product.supplierCompany || dbCompany(product.supplierId), orderConfigurator(product),
      `<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-primary" type="submit" form="order-form">${icon('arrowRight', 14)} Envoyer la demande</button>`, true);
  }
  if (modal.type === 'proposal') {
    const order = state.data.orders.find((item) => item.id === modal.orderId); const source = state.data.products.find((item) => item.id === order?.productId);
    if (!order) return '';
    const body = `<form data-form="proposal" id="proposal-form"><div class="notice">Le prix initial est figé. Toute modification de quantité ou prix attend l’accord de l’acheteur.</div><div class="form-grid"><div class="field"><label for="proposal-quantity">Quantité (${esc(order.unit)})</label><input id="proposal-quantity" name="quantity" type="number" min="${source?.minQuantity || 1}" max="${(source?.stock || 0) + order.quantity}" value="${order.quantity}" required/></div><div class="field"><label for="proposal-price">Prix unitaire · ${esc(order.currency)}</label><input id="proposal-price" name="unitPrice" type="number" min="1" value="${order.unitPrice}" required/></div><input type="hidden" name="orderId" value="${esc(order.id)}"/></div></form>`;
    return modalShell('Proposer un ajustement', order.number || 'Commande', body, `<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-primary" type="submit" form="proposal-form">Envoyer à l’acheteur</button>`);
  }
  if (modal.type === 'payment') {
    const order = state.data.orders.find((item) => item.id === modal.orderId); if (!order) return '';
    const body = `<form data-form="payment" id="payment-form"><div class="notice">Le règlement se fait directement entre les parties ou via un prestataire autorisé. Aucun portefeuille ni fonds client n’est conservé par Marchélink.</div><div class="form-grid"><div class="field"><label>Montant du récapitulatif</label><input name="amount" value="${order.total}" readonly/><small>${fmtMoney(order.total, order.currency)}</small></div><div class="field"><label for="payment-method">Mode de paiement</label><select id="payment-method" name="method"><option>Virement</option><option>Espèces</option><option>Paiement partenaire</option></select></div><div class="field full"><label for="payment-reference">Référence (facultatif)</label><input id="payment-reference" name="reference" maxlength="100" placeholder="Référence de transaction"/></div><input type="hidden" name="orderId" value="${esc(order.id)}"/></div></form>`;
    return modalShell('Déclarer un paiement', order.number || 'Commande', body, `<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-primary" type="submit" form="payment-form">Enregistrer la déclaration</button>`);
  }
  if (modal.type === 'review') {
    const order = state.data.orders.find((item) => item.id === modal.orderId); if (!order) return '';
    const body = `<form data-form="review" id="review-form"><div class="notice">Votre retour aide les entreprises à choisir leurs partenaires sur le réseau.</div><div class="form-grid"><div class="field"><label for="review-rating">Votre note</label><select id="review-rating" name="rating"><option value="5">5 · Excellent</option><option value="4">4 · Très bien</option><option value="3">3 · Bien</option><option value="2">2 · À améliorer</option><option value="1">1 · Décevant</option></select></div><div class="field full"><label for="review-comment">Votre commentaire (facultatif)</label><textarea id="review-comment" name="comment" maxlength="500" placeholder="Décrivez votre expérience avec ce fournisseur…"></textarea></div><input type="hidden" name="orderId" value="${esc(order.id)}"/></div></form>`;
    return modalShell('Évaluer votre commande', order.number || 'Commande terminée', body, `<button class="btn btn-secondary" data-action="close-modal">Plus tard</button><button class="btn btn-primary" type="submit" form="review-form">Envoyer mon avis</button>`);
  }
  if (modal.type === 'dispute') {
    const body = `<form data-form="dispute" id="dispute-form"><div class="field"><label for="dispute-reason">Motif</label><select id="dispute-reason" name="reason"><option>Quantité reçue</option><option>Qualité du produit</option><option>Retard de livraison</option><option>Écart de prix</option><option>Autre problème</option></select></div><div class="field" style="margin-top:13px"><label for="dispute-description">Description</label><textarea id="dispute-description" name="description" minlength="10" maxlength="1000" required placeholder="Expliquez ce qui s’est passé afin que l’équipe puisse examiner le dossier."></textarea></div><input type="hidden" name="orderId" value="${esc(modal.orderId)}"/></form>`;
    return modalShell('Signaler un problème', 'Le signalement sera transmis à la modération Marchélink.', body, `<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-primary" type="submit" form="dispute-form">Ouvrir le dossier</button>`);
  }
  if (modal.type === 'create-product' || modal.type === 'edit-product') {
    const editing = modal.type === 'edit-product'; const source = editing ? product : {};
    const body = `<form data-form="${editing ? 'edit-product' : 'create-product'}" id="product-form">${editing ? `<input type="hidden" name="id" value="${esc(source.id)}"/>` : ''}<div class="form-grid"><div class="field"><label for="product-name">Nom de l’offre</label><input id="product-name" name="name" value="${esc(source.name || '')}" placeholder="Produit, matière première ou service" required maxlength="90"/></div><div class="field"><label for="product-unit">Unité de vente</label><input id="product-unit" name="unit" value="${esc(source.unit || 'unité')}" required maxlength="24" placeholder="tonne, heure, lot…"/></div><div class="field"><label for="product-currency">Devise du prix</label><select id="product-currency" name="currency">${currencyOptions(source.currency || state.user.currency || 'XAF')}</select></div><div class="field"><label for="product-category">Secteur</label><select id="product-category" name="category" required>${productCategories.map((item) => `<option ${source.category === item ? 'selected' : ''}>${item}</option>`).join('')}</select></div><div class="field"><label for="product-price">Prix unitaire · ${esc(source.currency || state.user.currency || 'XAF')}</label><input id="product-price" type="number" name="price" min="1" step="1" value="${esc(source.price || '')}" placeholder="18 500" required/></div><div class="field"><label for="product-stock">Stock ou capacité indicatif</label><input id="product-stock" type="number" name="stock" min="0" step="1" value="${esc(source.stock || '')}" placeholder="500" required/></div><div class="field"><label for="product-min">Quantité minimale</label><input id="product-min" type="number" name="minQuantity" min="1" step="1" value="${esc(source.minQuantity || '')}" placeholder="10" required/></div><div class="field"><label for="product-fee">Frais de livraison · ${esc(source.currency || state.user.currency || 'XAF')}</label><input id="product-fee" type="number" name="deliveryFee" min="0" step="1" value="${esc(source.deliveryFee || 0)}" required/></div><div class="field"><label for="product-location">Zone ou entrepôt</label><input id="product-location" name="location" value="${esc(source.location || state.user.location)}" required maxlength="100"/></div><div class="field full"><label for="product-description">Description & conditions</label><textarea id="product-description" name="description" placeholder="Spécifications, conditionnement, délais et conditions de vente…" maxlength="600">${esc(source.description || '')}</textarea></div></div></form>`;
    return modalShell(editing ? 'Modifier l’offre' : 'Publier une offre professionnelle', editing ? 'Les changements de prix seront historisés.' : 'Les acheteurs verront le prix, la devise, les frais et la quantité minimale.', body.replace('</div></form>', '<div class="field full"><label for="product-photo">Photo de l’offre (PNG, JPEG ou WebP, 1 Mio maximum)</label><input id="product-photo" name="photo" type="file" accept="image/png,image/jpeg,image/webp"></div></div></form>'), `<button class="btn btn-secondary" data-action="close-modal">Annuler</button><button class="btn btn-primary" type="submit" form="product-form">${icon('check', 14)} ${editing ? 'Enregistrer' : 'Publier l’offre'}</button>`, true);
  }
  if (modal.type === 'notifications') { const notes = state.data.notifications || []; return modalShell('Notifications', 'Les mises à jour de votre espace Marchélink', notes.length ? `<div class="activity-list">${notes.map((item) => { const participant = state.data.conversations.find((conversation) => conversation.id === item.conversationId)?.participant || 'Un partenaire'; return item.type === 'new_message' ? `<button class="notification-row ${item.read ? '' : 'unread'}" data-notification-conversation="${esc(item.conversationId)}"><span class="notification-glyph">${icon('messages', 16)}</span><span class="notification-copy"><strong>Nouveau message · ${esc(participant)}</strong><span>Ouvrir la conversation pour lire le message.</span><time>${timeAgo(item.createdAt)}</time></span></button>` : `<div class="activity-item"><i class="activity-dot"></i><div class="activity-text"><strong>${esc(item.type.replaceAll('_',' '))}</strong><br>Commande ${esc(item.orderId || '')}</div><time class="activity-time">${timeAgo(item.createdAt)}</time></div>`; }).join('')}</div>` : emptyState('Aucune notification', 'Les nouveaux messages et les mises à jour des commandes apparaîtront ici.'), `<button class="btn btn-primary" data-action="close-modal">Fermer</button>`); }
  return '';
}
function dbCompany(userId) { return state.data?.products?.find((item) => item.supplierId === userId)?.supplierCompany || 'votre partenaire'; }

async function start() {
  try {
    if (location.hash.startsWith('#reset=')) {
      resetToken = location.hash.slice(7);
      history.replaceState(null, '', location.pathname);
    }
    const session = await request('/api/session');
    if (resetToken) renderAuth();
    else if (session.user) { await refresh(false); renderApp(); startInboxPolling(); }
    else renderAuth();
  } catch (error) { app.innerHTML = `<div class="boot-screen"><strong>Marchélink est momentanément indisponible.</strong><span>${esc(error.message)}</span></div>`; }
}
function switchTab(tab) { state.modal = null; state.tab = tab; renderApp(); window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); if (tab === 'inbox') markConversationRead().catch((error) => toast(error.message, 'error')); }
function formObject(form) { return Object.fromEntries(new FormData(form).entries()); }
function photoDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('La photo ne peut pas être lue.'));
    reader.readAsDataURL(file);
  });
}
async function setOrderStatus(orderId, status) {
  await request(`/api/orders/${encodeURIComponent(orderId)}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
  await refresh(); renderApp(); toast(`Commande ${statusLabel(status).toLowerCase()}.`);
}
async function submitProduct(form, editing = false) {
  const values = formObject(form);
  const file = values.photo;
  delete values.photo;
  if (file?.size && (file.size > 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))) throw new Error('Choisissez une photo PNG, JPEG ou WebP de 1 Mio maximum.');
  const result = editing ? await request(`/api/products/${encodeURIComponent(values.id)}`, { method: 'PATCH', body: JSON.stringify(values) }) : await request('/api/products', { method: 'POST', body: JSON.stringify(values) });
  if (file?.size) await request(`/api/products/${encodeURIComponent(result.product.id)}/photo`, { method: 'POST', body: JSON.stringify({ image: await photoDataUrl(file) }) });
  state.modal = null; await refresh(); renderApp(); toast(editing ? 'Annonce mise à jour.' : 'Votre produit est en ligne.');
}
function showLogin() {
  csrfToken = '';
  resetToken = '';
  state.category = 'Tout'; state.supplierId = null; state.search = ''; state.orderFilter = 'Toutes';
  state.supplierSearch = ''; state.supplierCategory = 'Tous les secteurs';
  clearInterval(state.inboxTimer); state.seenMessageIds.clear();
  state.user = null; state.data = null; state.conversation = null; state.tab = 'overview'; state.modal = null; state.authMode = 'login'; renderAuth();
}
async function logout() {
  await request('/api/auth/logout', { method: 'POST' });
  showLogin();
}

document.addEventListener('click', async (event) => {
  const target = event.target.closest('button,[data-tab],[data-product],[data-conversation],[data-action]');
  if (!target) return;
  try {
    if (target.matches('[data-tab]')) { event.preventDefault(); if (target.dataset.tab === 'market') { state.supplierId = null; state.category = 'Tout'; state.search = ''; } switchTab(target.dataset.tab); return; }
    if (target.dataset.authMode) { resetToken = ''; state.authMode = target.dataset.authMode; renderAuth(); return; }
    if (target.dataset.role) { state.registerRole = target.dataset.role; renderAuth(); return; }
    if (target.dataset.category) { state.category = target.dataset.category; renderApp(); return; }
    if (target.dataset.orderFilter) { state.orderFilter = target.dataset.orderFilter; renderApp(); return; }
    if (target.dataset.supplierOffers) { state.supplierId = target.dataset.supplierOffers; state.search = ''; state.category = 'Tout'; state.tab = 'market'; renderApp(); window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); return; }
    if (target.dataset.conversation) { state.conversation = target.dataset.conversation; state.tab = 'inbox'; if (state.data.conversations.find((item) => item.id === state.conversation)?.unreadCount) await markConversationRead(); else renderApp(); return; }
    if (target.dataset.notificationConversation) { state.modal = null; state.tab = 'inbox'; state.conversation = target.dataset.notificationConversation; if (state.data.conversations.find((item) => item.id === state.conversation)?.unreadCount) await markConversationRead(); else renderApp(); return; }
    if (target.dataset.product) { state.modal = { type: 'product', productId: target.dataset.product }; renderApp(); return; }
    if (target.dataset.orderStatus) { await setOrderStatus(target.dataset.orderStatus, target.dataset.status); return; }
    if (target.dataset.proposal) {
      await request(`/api/orders/${encodeURIComponent(target.dataset.proposal)}/proposal`, { method: 'PATCH', body: JSON.stringify({ decision: target.dataset.decision }) });
      await refresh(); renderApp(); toast(target.dataset.decision === 'accept' ? 'Proposition acceptée.' : 'Proposition refusée.'); return;
    }
    if (target.dataset.deliveryStatus) {
      await request(`/api/deliveries/${encodeURIComponent(target.dataset.deliveryStatus)}/status`, { method: 'PATCH', body: JSON.stringify({ status: target.dataset.status }) });
      await refresh(); renderApp(); toast('Étape de livraison enregistrée.'); return;
    }
    if (target.dataset.supplierReview) {
      const label = { APPROVED: 'Valider ce fournisseur ?', REJECTED: 'Refuser ce dossier fournisseur ?', SUSPENDED: 'Suspendre ce fournisseur et fermer ses sessions ?' }[target.dataset.status];
      if (!window.confirm(label)) return;
      await request(`/api/admin/users/${encodeURIComponent(target.dataset.supplierReview)}/verification`, { method: 'PATCH', body: JSON.stringify({ status: target.dataset.status }) });
      await refresh(); renderApp(); toast(target.dataset.status === 'APPROVED' ? 'Fournisseur validé.' : 'Décision enregistrée.'); return;
    }
    if (target.dataset.paymentReview) {
      const status = target.dataset.status;
      const question = status === 'verified' ? 'Avez-vous confirmé la réception de ce montant auprès de la banque ou du prestataire de paiement ?' : 'Refuser cette déclaration et permettre à l’acheteur de la corriger ?';
      if (!window.confirm(question)) return;
      await request(`/api/admin/payments/${encodeURIComponent(target.dataset.paymentReview)}/verify`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await refresh(); renderApp(); toast(status === 'verified' ? 'Paiement marqué comme vérifié.' : 'Déclaration refusée.'); return;
    }
    if (target.dataset.disputeReview) {
      const status = target.dataset.status;
      if (!window.confirm(status === 'resolved' ? 'Clôturer ce dossier comme résolu ?' : 'Rejeter ce signalement ?')) return;
      await request(`/api/admin/disputes/${encodeURIComponent(target.dataset.disputeReview)}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await refresh(); renderApp(); toast(status === 'resolved' ? 'Dossier résolu.' : 'Signalement rejeté.'); return;
    }
    if (target.dataset.reviewStatus) {
      await request(`/api/admin/reviews/${encodeURIComponent(target.dataset.reviewStatus)}`, { method: 'PATCH', body: JSON.stringify({ status: target.dataset.status }) });
      await refresh(); renderApp(); toast(target.dataset.status === 'approved' ? 'Avis publié.' : 'Avis masqué.'); return;
    }
    switch (target.dataset.action) {
      case 'notifications': await request('/api/notifications/read', { method: 'POST' }); await refresh(); state.modal = { type: 'notifications' }; renderApp(); break;
      case 'close-modal': state.modal = null; renderApp(); break;
      case 'backdrop': if (event.target === target) { state.modal = null; renderApp(); } break;
      case 'create-product': state.modal = { type: 'create-product' }; renderApp(); break;
      case 'order-product': state.modal = { type: 'order', productId: target.dataset.id }; renderApp(); break;
      case 'record-payment': state.modal = { type: 'payment', orderId: target.dataset.id }; renderApp(); break;
      case 'leave-review': state.modal = { type: 'review', orderId: target.dataset.id }; renderApp(); break;
      case 'propose-order': state.modal = { type: 'proposal', orderId: target.dataset.id }; renderApp(); break;
      case 'open-dispute': state.modal = { type: 'dispute', orderId: target.dataset.id }; renderApp(); break;
      case 'edit-product': state.modal = { type: 'edit-product', productId: target.dataset.id }; renderApp(); break;
      case 'delete-product': {
        if (!window.confirm('Supprimer cette annonce ?')) return;
        await request(`/api/products/${encodeURIComponent(target.dataset.id)}`, { method: 'DELETE' }); state.modal = null; await refresh(); renderApp(); toast('Annonce supprimée.'); break;
      }
      case 'logout': await logout(); break;
      case 'profile-focus': document.querySelector('#setting-name')?.focus(); break;
      case 'security-note': state.modal = { type: 'password' }; renderApp(); break;
      case 'totp-note': state.modal = { type: state.data.totpEnabled ? 'totp-disable' : 'totp-setup' }; renderApp(); break;
      case 'clear-supplier': state.supplierId = null; renderApp(); break;
      case 'invite-courier': state.modal = { type: 'invite-courier' }; renderApp(); break;
      case 'create-promo': state.modal = { type: 'create-promo' }; renderApp(); break;
      case 'copy-invitation': {
        const link = document.querySelector('#invitation-link');
        link.select();
        try { await navigator.clipboard.writeText(link.value); toast('Lien copié.'); }
        catch { toast('Le lien est sélectionné. Utilisez la commande Copier.'); }
        break;
      }
    }
  } catch (error) { toast(error.message, 'error'); }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.modal) { state.modal = null; renderApp(); }
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.quick-card')) { event.preventDefault(); event.target.click(); }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && state.user) { event.preventDefault(); document.querySelector(state.tab === 'suppliers' ? '[data-supplier-search]' : '[data-global-search]')?.focus(); }
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-product]')) { event.preventDefault(); state.modal = { type: 'product', productId: event.target.dataset.product }; renderApp(); }
});

document.addEventListener('input', (event) => {
  if (event.target.matches('[data-supplier-search]')) { state.supplierSearch = event.target.value; const cursor = event.target.selectionStart; renderApp(); const input = document.querySelector('[data-supplier-search]'); input?.focus(); input?.setSelectionRange(cursor, cursor); }
  if (event.target.matches('[data-catalog-search]')) { state.search = event.target.value; const cursor = event.target.selectionStart; renderApp(); const input = document.querySelector('[data-catalog-search]'); input?.focus(); input?.setSelectionRange(cursor, cursor); }
  if (event.target.matches('[data-global-search]')) {
    if (state.tab === 'suppliers') { state.supplierSearch = event.target.value; const cursor = event.target.selectionStart; renderApp(); const input = document.querySelector('[data-global-search]'); input?.focus(); input?.setSelectionRange(cursor, cursor); return; }
    state.supplierId = null;
    state.search = event.target.value;
    if (state.tab !== 'market') state.tab = 'market';
    const cursor = event.target.selectionStart; renderApp(); const input = document.querySelector('[data-global-search]'); input?.focus(); input?.setSelectionRange(cursor, cursor);
  }
  if (event.target.matches('#order-quantity')) refreshOrderPreview();
  if (event.target.matches('#studio-angle')) {
    const angle = event.target.valueAsNumber;
    event.target.form.querySelector('.cargo-stage').style.setProperty('--bearing', `${angle}deg`);
    event.target.setAttribute('aria-valuetext', `${angle} degrés`);
  }
});

document.addEventListener('change', async (event) => {
  if (event.target.matches('[data-supplier-category]')) { state.supplierCategory = event.target.value; renderApp(); }
  if (event.target.matches('#product-currency')) {
    const currency = event.target.value;
    const priceLabel = document.querySelector('label[for="product-price"]'); const feeLabel = document.querySelector('label[for="product-fee"]');
    if (priceLabel) priceLabel.textContent = `Prix unitaire · ${currency}`;
    if (feeLabel) feeLabel.textContent = `Frais de livraison · ${currency}`;
  }
  if (event.target.matches('#order-delivery')) refreshOrderPreview();
  if (event.target.matches('[data-assign-delivery]') && event.target.value) {
    try { await request(`/api/deliveries/${encodeURIComponent(event.target.dataset.assignDelivery)}/assign`, { method: 'PATCH', body: JSON.stringify({ courierId: event.target.value }) }); await refresh(); renderApp(); toast('Transporteur affecté.'); }
    catch (error) { toast(error.message, 'error'); }
  }
});

document.addEventListener('submit', async (event) => {
  const form = event.target.closest('form[data-form]'); if (!form) return;
  event.preventDefault(); if (state.saving) return; state.saving = true;
  try {
    const values = formObject(form);
    if (form.dataset.form === 'courier') {
      const result = await request('/api/admin/couriers', { method: 'POST', body: JSON.stringify(values) });
      state.modal = { type: 'invitation', link: result.invitation, name: result.user.name };
      renderApp();
    } else if (form.dataset.form === 'create-promo') {
      await request('/api/admin/promos', { method: 'POST', body: JSON.stringify(values) });
      state.modal = null; await refresh(); renderApp(); toast('Code promotionnel créé.');
    } else if (form.dataset.form === 'totp-setup') {
      const setup = await request('/api/auth/totp/setup', { method: 'POST', body: JSON.stringify(values) });
      state.modal = { type: 'totp-enroll', secret: setup.secret }; renderApp();
    } else if (form.dataset.form === 'totp-confirm') {
      await request('/api/auth/totp/confirm', { method: 'POST', body: JSON.stringify(values) });
      state.modal = null; await refresh(); renderApp(); toast('Code de connexion activé.');
    } else if (form.dataset.form === 'totp-disable') {
      await request('/api/auth/totp/disable', { method: 'POST', body: JSON.stringify(values) });
      showLogin(); toast('Code désactivé. Reconnectez-vous.');
    } else if (form.dataset.form === 'totp-challenge') {
      await request('/api/auth/totp/complete', { method: 'POST', body: JSON.stringify({ otp: values.otp, token: state.totpChallenge }) });
      state.totpChallenge = '';
      await refresh(false); renderApp(); startInboxPolling(); toast('Bienvenue sur Marchélink.');
    } else if (form.dataset.form === 'password') {
      if (values.password !== values.confirmation) return toast('Les deux mots de passe doivent correspondre.', 'error');
      await request('/api/auth/password', { method: 'POST', body: JSON.stringify({ currentPassword: values.currentPassword, password: values.password }) });
      showLogin();
      toast('Mot de passe modifié. Reconnectez-vous.');
    } else if (form.dataset.form === 'reset') {
      if (values.password !== values.confirmation) return toast('Les deux mots de passe doivent correspondre.', 'error');
      await request('/api/auth/reset', { method: 'POST', body: JSON.stringify({ token: resetToken, password: values.password }) });
      showLogin();
      toast('Mot de passe enregistré. Vous pouvez vous connecter.');
    } else if (form.dataset.form === 'auth') {
      if (state.authMode === 'login') {
        const login = await request('/api/auth/login', { method: 'POST', body: JSON.stringify(values) });
        if (login.requiresOtp) { state.totpChallenge = login.challenge; state.authMode = 'totp-challenge'; renderAuth(); return; }
      } else await request('/api/auth/register', { method: 'POST', body: JSON.stringify({ ...values, role: state.registerRole }) });
      await refresh(false); renderApp(); startInboxPolling(); toast(`Bienvenue sur Marchélink, ${state.user.name.split(' ')[0]}.`);
    } else if (form.dataset.form === 'create-product') await submitProduct(form);
    else if (form.dataset.form === 'edit-product') await submitProduct(form, true);
    else if (form.dataset.form === 'order') {
      await request('/api/orders', { method: 'POST', body: JSON.stringify(values) }); state.modal = null; state.tab = 'orders'; await refresh(); renderApp(); toast('Demande envoyée au fournisseur.');
    } else if (form.dataset.form === 'message') {
      const conversationId = state.conversation; await request(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, { method: 'POST', body: JSON.stringify(values) }); await refresh(); renderApp(); document.querySelector('.chat-messages')?.scrollTo({ top: 999999, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    } else if (form.dataset.form === 'proposal') {
      await request(`/api/orders/${encodeURIComponent(values.orderId)}/proposal`, { method: 'POST', body: JSON.stringify(values) }); state.modal = null; await refresh(); renderApp(); toast('Votre proposition a été envoyée à l’acheteur.');
    } else if (form.dataset.form === 'payment') {
      await request(`/api/orders/${encodeURIComponent(values.orderId)}/payment-record`, { method: 'POST', body: JSON.stringify(values) }); state.modal = null; await refresh(); renderApp(); toast('Déclaration de paiement enregistrée.');
    } else if (form.dataset.form === 'review') {
      await request(`/api/orders/${encodeURIComponent(values.orderId)}/reviews`, { method: 'POST', body: JSON.stringify(values) });
      state.modal = null; await refresh(); renderApp(); toast('Avis transmis à la modération.');
    } else if (form.dataset.form === 'dispute') {
      await request(`/api/orders/${encodeURIComponent(values.orderId)}/disputes`, { method: 'POST', body: JSON.stringify(values) }); state.modal = null; await refresh(); renderApp(); toast('Votre signalement a été transmis.');
    } else if (form.dataset.form === 'settings') {
      await request('/api/settings', { method: 'PATCH', body: JSON.stringify(values) }); await refresh(); renderApp(); toast('Votre profil est à jour.');
    }
  } catch (error) { toast(error.message, 'error'); }
  finally { state.saving = false; }
});

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#reset=')) location.reload(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pollInbox(); });
start();
