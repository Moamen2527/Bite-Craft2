// ui.js: pieces shared by the studios, community and profile pages
const UI = (() => {
  const placeholder = "../images/products/placeholder.svg";
  const picture = (c) => (typeof Viewer3D !== "undefined" && Viewer3D.thumbnail(c.type, c.config)) || placeholder;

  function avatar(user) {
    return user.avatar
      ? `<img class="avatar" src="${escapeHtml(user.avatar)}" alt="">`
      : `<span class="avatar" style="background:${escapeHtml(user.color)}" aria-hidden="true">${escapeHtml(user.username[0].toUpperCase())}</span>`;
  }

  // A <dialog> that removes itself when closed
  function dialog(title, body) {
    const el = document.createElement("dialog");
    el.setAttribute("aria-label", title);
    el.innerHTML = `<div class="dialog-head"><h2>${escapeHtml(title)}</h2>
      <button type="button" class="btn btn-soft btn-small" data-close>Close</button></div>${body}`;
    document.body.appendChild(el);
    el.addEventListener("click", (e) => { if (e.target === el || e.target.closest("[data-close]")) el.close(); });
    el.addEventListener("close", () => el.remove());
    el.showModal();
    return el;
  }

  function addCreationToCart(c, preview = picture(c)) {
    const added = Store.addToCart({
      // identical recipes with the same name share one cart line
      key: `${c.type}:${c.name}:${JSON.stringify(c.config)}`,
      name: c.name, unitPrice: calculatePrice(c.type, c.config),
      summary: ingredientSummary(c.type, c.config), preview
    });
    if (added) showToast(`${c.name} added to cart`);
  }

  function remixCredit(c) {
    if (!c.remixOf) return "";
    const original = Store.find(c.remixOf);
    if (!original) return "";
    const by = Store.user(original.authorId);
    return `<p class="credit">Remixed from <button type="button" class="link" data-action="details" data-id="${original.id}">${escapeHtml(original.name)}</button>
      by <a href="profile.html?user=${by.id}">@${escapeHtml(by.username)}</a></p>`;
  }

  const remixUrl = (c) => `${STUDIOS[c.type].page}?remix=${c.id}`;

  function card(c) {
    const author = Store.user(c.authorId);
    const liked = Store.isLiked(c.id), saved = Store.isSaved(c.id);
    const social = c.published ? `
        <div class="card-actions">
          <button type="button" class="btn btn-soft btn-small" data-action="like" aria-pressed="${liked}">${liked ? "♥" : "♡"} Like <span>${Store.likeCount(c.id)}</span></button>
          <button type="button" class="btn btn-soft btn-small" data-action="comments">Comments <span>${Store.comments(c.id).length}</span></button>
          <button type="button" class="btn btn-soft btn-small" data-action="save" aria-pressed="${saved}">${saved ? "★ Saved" : "☆ Save"}</button>
        </div>` : `<p class="credit">Not published yet</p>`;
    return `
      <article class="card creation" data-id="${c.id}">
        <img class="creation-photo" src="${picture(c)}" alt="3D preview of ${escapeHtml(c.name)}">
        <div class="creator">${avatar(author)}
          <div><a href="profile.html?user=${author.id}">@${escapeHtml(author.username)}</a><small>${formatDate(c.createdAt)}</small></div>
          <span class="tag">${STUDIOS[c.type].label}</span>
        </div>
        <h3>${escapeHtml(c.name)}</h3>
        <p class="ingredients">${escapeHtml(ingredientSummary(c.type, c.config))}</p>
        ${remixCredit(c)}
        ${social}
        <div class="card-actions">
          <button type="button" class="btn btn-outline btn-small" data-action="details">View Details</button>
          <a class="btn btn-primary btn-small" href="${remixUrl(c)}">${c.published ? "Remix This Creation" : "Open in Studio"}</a>
        </div>
      </article>`;
  }

  function details(c, onChange) {
    const author = Store.user(c.authorId);
    const rows = describeConfig(c.type, c.config).map((l) => `<li><span>${escapeHtml(l.name)}${l.qty > 1 ? ` ×${l.qty}` : ""}</span><span>${formatPrice(l.price)}</span></li>`).join("");
    const el = dialog(c.name, `
      <img class="dialog-photo" src="${picture(c)}" alt="">
      <p>By <a href="profile.html?user=${author.id}">@${escapeHtml(author.username)}</a> on ${formatDate(c.createdAt)}</p>
      ${remixCredit(c)}
      <p>${escapeHtml(c.description || "")}</p>
      <ul class="price-list"><li><span>${STUDIOS[c.type].label} base</span><span>${formatPrice(STUDIOS[c.type].basePrice)}</span></li>${rows}
        <li class="total"><span>Total</span><span>${formatPrice(calculatePrice(c.type, c.config))}</span></li></ul>
      <div class="card-actions">
        <button type="button" class="btn btn-soft" data-cart>Add to Cart</button>
        <a class="btn btn-primary" href="${remixUrl(c)}">Remix This Creation</a>
      </div>`);
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-cart]")) addCreationToCart(c);
      const link = e.target.closest('[data-action="details"]');
      if (link) { el.close(); details(Store.find(link.dataset.id), onChange); }
    });
  }

  function comments(c, onChange) {
    const list = () => Store.comments(c.id).map((m) => {
      const u = Store.user(m.userId);
      return `<li>${avatar(u)}<div><a href="profile.html?user=${u.id}">@${escapeHtml(u.username)}</a> <small>${formatDate(m.createdAt)}</small>
        <p>${escapeHtml(m.text)}</p></div></li>`;
    }).join("") || "<li>No comments yet. Be the first.</li>";
    const el = dialog(`Comments on ${c.name}`, `
      <ul class="comments">${list()}</ul>
      <form novalidate>
        <label for="comment">Your comment</label>
        <textarea id="comment" rows="2" maxlength="300"></textarea>
        <p class="error" role="alert"></p>
        <button class="btn btn-primary">Post comment</button>
      </form>`);
    el.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const box = el.querySelector("textarea"), text = box.value.trim();
      el.querySelector(".error").textContent = text ? "" : "Write something first.";
      if (!text || !Store.addComment(c.id, text)) return;
      box.value = "";
      el.querySelector(".comments").innerHTML = list();
      onChange();
    });
  }

  // One click listener for all the cards inside a container
  function wireCards(container, onChange) {
    container.addEventListener("click", (e) => {
      const button = e.target.closest("[data-action]");
      if (!button) return;
      const id = button.dataset.id || button.closest("[data-id]").dataset.id;
      const c = Store.find(id), action = button.dataset.action;
      if (action === "details") details(c, onChange);
      if (action === "comments") comments(c, onChange);
      if (action === "like") Store.toggleLike(id);
      if (action === "save") showToast(Store.toggleSave(id) ? "Saved to your profile" : "Removed from saved");
      if (action === "like" || action === "save") {
        onChange();
        // the list was redrawn, so put keyboard focus back on the same button
        container.querySelector(`[data-id="${id}"] [data-action="${action}"]`)?.focus({ preventScroll: true });
      }
    });
  }

  return { picture, avatar, dialog, card, wireCards, addCreationToCart };
})();
