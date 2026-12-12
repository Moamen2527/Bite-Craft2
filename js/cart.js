// cart.js: the cart page
(() => {
  const root = document.getElementById("cart");

  function render() {
    const items = Store.cart();
    if (!items.length) {
      root.innerHTML = `<div class="empty card"><p>Your cart is empty.</p><br>
        <a class="btn btn-primary" href="burger-studio.html">Build a burger</a>
        <a class="btn btn-soft" href="pizza-studio.html">Build a pizza</a>
        <a class="btn btn-outline" href="menu.html">See the menu</a></div>`;
      return;
    }
    const total = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
    root.innerHTML = items.map((i) => `
      <article class="card cart-row" data-key="${escapeHtml(i.key)}">
        <img src="${escapeHtml(i.preview || itemImage(findItem(i.itemId)))}" data-item="${escapeHtml(i.itemId || "")}" alt="">
        <div class="cart-info"><h3>${escapeHtml(i.name)}</h3><p>${escapeHtml(i.summary)}</p>
          <span class="price">${formatPrice(i.unitPrice)}</span></div>
        <div class="quantity">
          <button type="button" data-step="-1" aria-label="Decrease quantity">&minus;</button>
          <strong>${i.qty}</strong>
          <button type="button" data-step="1" aria-label="Increase quantity">+</button>
        </div>
        <strong class="price">${formatPrice(i.unitPrice * i.qty)}</strong>
        <button class="btn btn-outline btn-small" type="button" data-remove>Remove</button>
      </article>`).join("") +
      `<div class="card cart-total"><span>Total</span><span class="price" id="cart-total">${formatPrice(total)}</span></div>
       <a class="btn btn-primary" href="payment.html">Go to Payment</a>`;
  }

  root.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const key = button.closest("[data-key]").dataset.key;
    const item = Store.cart().find((i) => i.key === key);
    Store.setQty(key, button.hasAttribute("data-remove") ? 0 : item.qty + Number(button.dataset.step));
  });
  window.addEventListener("cartchange", render);
  render();
})();
