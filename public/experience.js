/* Shared model for the dashboard story and the live order preview. */
function cargoScene() {
  return `<div class="cargo-stage" aria-hidden="true">
    <div class="cargo-floor"></div><div class="cargo-shadow"></div>
    <div class="cargo-camera"><div class="cargo-unit">
      <div class="cargo-face cargo-port"><b>marché<i>link</i></b></div>
      <div class="cargo-face cargo-starboard"><b>marché<i>link</i></b></div>
      <div class="cargo-face cargo-roof"></div><div class="cargo-face cargo-base"></div>
      <div class="cargo-face cargo-doors"></div><div class="cargo-face cargo-end"></div>
    </div></div>
  </div>`;
}

function networkStory(seller) {
  const chapters = seller ? [
    ['Offres', 'Présentez votre catalogue.', 'Publiez vos prix, vos quantités minimales et vos conditions de remise.', 'Gérer mes offres', 'market'],
    ['Commandes', 'Préparez la commande.', 'Consultez les quantités demandées et confirmez les conditions avec l’acheteur.', 'Voir les commandes', 'orders'],
    ['Échanges', 'Gardez le contact.', 'Retrouvez les conversations liées à vos commandes.', 'Ouvrir les messages', 'inbox']
  ] : [
    ['Fournisseurs', 'Choisissez votre partenaire.', 'Comparez les entreprises, leurs avis et leur historique de commandes.', 'Explorer les fournisseurs', 'suppliers'],
    ['Offres', 'Composez votre commande.', 'Choisissez une offre et ajustez la quantité pour connaître son coût.', 'Parcourir les offres', 'market'],
    ['Suivi', 'Suivez la livraison.', 'Retrouvez la confirmation du fournisseur et les étapes de remise de votre commande.', 'Suivre mes commandes', 'orders']
  ];
  return `<section class="network-story" data-network-story aria-label="Parcours commercial">
    <div class="story-visual">
      <div class="story-caption"><span class="story-counter" data-story-counter>01 / 03</span><span data-story-caption>${chapters[0][0]}</span></div>
      ${cargoScene()}
      <div class="story-rail" aria-hidden="true"><i></i><i></i><i></i></div>
    </div>
    <div class="story-chapters">${chapters.map(([label, title, detail, action, tab], index) => `
      <article class="story-chapter" data-story-chapter data-label="${label}">
        <span class="chapter-kicker">0${index + 1} / ${label}</span>
        <h2>${title}</h2><p>${detail}</p>
        <button type="button" class="story-action" data-tab="${tab}">${action} ${icon('arrowRight', 16)}</button>
      </article>`).join('')}</div>
  </section>`;
}

let disposeStory = () => {};
function bindNetworkStory() {
  disposeStory();
  const story = document.querySelector('[data-network-story]');
  if (!story) return;
  const chapters = [...story.querySelectorAll('[data-story-chapter]')];
  const visual = story.querySelector('.story-visual');
  let frame = 0;
  function update() {
    frame = 0;
    const marker = window.innerHeight * .55;
    const active = Math.max(0, chapters.findLastIndex(chapter => chapter.getBoundingClientRect().top <= marker));
    if (visual.dataset.step === String(active)) return;
    visual.dataset.step = String(active);
    visual.querySelector('[data-story-counter]').textContent = `0${active + 1} / 03`;
    visual.querySelector('[data-story-caption]').textContent = chapters[active].dataset.label;
    chapters.forEach((chapter, index) => chapter.classList.toggle('is-current', active === index));
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  update();
  disposeStory = () => {
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    cancelAnimationFrame(frame);
    disposeStory = () => {};
  };
}

function orderConfigurator(product) {
  const unit = esc(product.unit);
  const pricing = value => fmtMoney(value, product.currency);
  return `<form data-form="order" id="order-form">
    <input type="hidden" name="productId" value="${esc(product.id)}">
    <input type="hidden" name="offerVersion" value="${esc(product.updatedAt || '')}">
    <div class="order-studio">
      <div class="studio-preview">
        <div class="studio-heading"><span>${esc(product.category)}</span><h3>${esc(product.name)}</h3><p>${esc(product.location)}</p></div>
        ${cargoScene()}
        <div class="studio-angle"><label for="studio-angle">Rotation 3D</label><input id="studio-angle" type="range" min="-180" max="180" value="-28" aria-valuetext="−28 degrés"></div>
      </div>
      <div class="studio-fields grid gap-4">
        <div class="field"><label for="order-quantity">Quantité en ${unit}</label>
          <input id="order-quantity" type="number" name="quantity" min="${product.minQuantity}" max="${product.stock}" step="1" value="${product.minQuantity}" aria-describedby="quantity-help" required>
          <small id="quantity-help">Minimum ${fmtNumber(product.minQuantity)} · stock ${fmtNumber(product.stock)}</small></div>
        <div class="field"><label for="order-delivery">Mode de remise</label><select id="order-delivery" name="deliveryMethod"><option value="pickup">Retrait fournisseur</option><option value="delivery">Livraison</option></select></div>
        <div class="field" data-address-field hidden><label for="order-address">Adresse ou zone de livraison</label><input id="order-address" name="deliveryAddress" value="${esc(state.user.location)}" maxlength="150" disabled></div>
        <div class="field"><label for="order-note">Message au fournisseur (facultatif)</label><textarea id="order-note" name="note" maxlength="300" rows="2"></textarea></div>
        <div class="field"><label for="order-promo">Code promotionnel (facultatif)</label><input id="order-promo" name="code" maxlength="32" autocomplete="off" placeholder="Votre code"></div>
      </div>
    </div>
    <dl class="studio-quote grid gap-2 tabular-nums">
      <div><dt>Prix par ${unit}</dt><dd>${pricing(product.price)}</dd></div>
      <div><dt>Sous-total</dt><dd data-subtotal></dd></div>
      <div><dt>Frais de livraison</dt><dd data-fee></dd></div>
      <div class="quote-total"><dt>Total estimé</dt><dd><output id="order-total" for="order-quantity order-delivery" aria-live="polite"></output></dd></div>
    </dl>
    <p class="studio-note">La remise éventuelle sera calculée et vérifiée par le serveur avant l’envoi. La demande est envoyée au fournisseur pour confirmation.</p>
  </form>`;
}

function updateOrderQuote(form, product) {
  const quantity = form.elements.quantity;
  const delivery = form.elements.deliveryMethod.value === 'delivery';
  const address = form.elements.deliveryAddress;
  const fee = delivery ? product.deliveryFee || 0 : 0;
  const subtotal = product.price * quantity.valueAsNumber;
  const valid = quantity.validity.valid && Number.isSafeInteger(subtotal + fee);
  form.querySelector('[data-address-field]').hidden = !delivery;
  address.disabled = !delivery;
  address.required = delivery;
  form.querySelector('[data-subtotal]').textContent = valid ? fmtMoney(subtotal, product.currency) : '—';
  form.querySelector('[data-fee]').textContent = fmtMoney(fee, product.currency);
  form.querySelector('#order-total').value = valid ? fmtMoney(subtotal + fee, product.currency) : 'Quantité à vérifier';
}
