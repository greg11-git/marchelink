'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

// Render the actual templates against the API response for each account.
const source = file => fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
const app = source('app.js');
const experience = source('experience.js');
const root = { innerHTML: '' };
const context = vm.createContext({
  document: { querySelector: selector => selector === '#app' ? root : null, addEventListener() {} },
  window: { addEventListener() {} }, navigator: {}, location: { hash: '' }, Headers, fetch: async () => Response.json({ user: null })
});
vm.runInContext(experience, context);
vm.runInContext(app, context);
const ui = vm.runInContext('({ state, pageContent, bottomNavigation, topbar, renderModal, renderAuth })', context);

function checkBindings() {
  ui.renderAuth();
  assert.match(root.innerHTML, /data-form="auth"/);
  assert.doesNotMatch(root.innerHTML, /data-demo-login/);
  vm.runInContext("resetToken = 'temporary'; renderAuth(); resetToken = '';", context);
  assert.match(root.innerHTML, /data-form="reset"/);
  assert.doesNotMatch(root.innerHTML, /temporary/);
  const templates = app + experience;
  for (const [, action] of templates.matchAll(/data-action="([a-z-]+)"/g)) {
    assert.ok(app.includes("case '" + action + "':"), 'Action sans traitement : ' + action);
  }
  for (const [, form] of templates.matchAll(/data-form="([a-z-]+)"/g)) {
    assert.ok(app.includes("form.dataset.form === '" + form + "'"), 'Formulaire sans traitement : ' + form);
  }
  for (const [, form] of templates.matchAll(/ form="([a-z-]+-form)"/g)) {
    assert.ok(templates.includes('id="' + form + '"'), 'Formulaire absent : ' + form);
  }
}

function checkPages(data, productId, orderId) {
  const { user } = data;
  const tabs = {
    buyer: ['overview', 'suppliers', 'market', 'orders', 'inbox', 'analytics', 'settings'],
    seller: ['overview', 'market', 'orders', 'inbox', 'analytics', 'settings'],
    admin: ['overview', 'admin', 'orders', 'settings'],
    courier: ['overview', 'missions', 'settings']
  }[user.role];
  Object.assign(ui.state, { data, user, conversation: data.conversations[0]?.id });
  const menu = ui.bottomNavigation();
  assert.deepEqual([...menu.matchAll(/data-tab="([a-z]+)"/g)].map(match => match[1]), tabs);
  if (['buyer', 'seller'].includes(user.role)) assert.match(menu, /data-unread-count/);
  for (const tab of tabs) {
    ui.state.tab = tab;
    const html = ui.topbar() + ui.pageContent();
    assert.match(html, /<h1>/, tab);
    assert.doesNotMatch(html, /<Lagos>|>undefined<|>NaN</);
    if (tab === 'admin') assert.match(html, /data-action="invite-courier"/);
    if (tab === 'settings') assert.match(html, /data-action="security-note"/);
    if (tab === 'inbox') assert.match(html, /data-form="message"/);
    if (tab === 'market') assert.match(html, /data-product=/);
    if (tab === 'suppliers') assert.match(html, /data-supplier-offers=/);
  }
  const modals = { buyer: ['product', 'order', 'payment', 'review', 'dispute'], seller: ['product', 'create-product', 'edit-product', 'proposal'], admin: ['invite-courier'], courier: [] };
  for (const type of [...modals[user.role], 'password', 'notifications']) {
    ui.state.modal = { type, productId, orderId };
    const html = ui.renderModal();
    assert.match(html, /role="dialog"/, type);
    assert.doesNotMatch(html, /<Lagos>|>undefined<|>NaN</);
    if (type === 'product') assert.ok(html.includes(user.role === 'seller' ? 'edit-product' : 'order-product'));
  }
}
module.exports = { checkPages, checkBindings };
