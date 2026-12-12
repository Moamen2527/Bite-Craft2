// payment.js: demo checkout. Nothing is charged, sent or saved.
(() => {
  const $ = (id) => document.getElementById(id);
  const form = $("payment-form");
  const total = () => Store.cart().reduce((sum, i) => sum + i.unitPrice * i.qty, 0);

  function render() {
    const items = Store.cart();
    $("place").disabled = !items.length;
    $("order").innerHTML = items.length
      ? items.map((i) => `<li><span>${escapeHtml(i.name)} × ${i.qty}</span><span>${formatPrice(i.unitPrice * i.qty)}</span></li>`).join("") +
        `<li><span>Delivery</span><span>${formatPrice(DELIVERY_FEE)}</span></li>
         <li class="total"><span>Total</span><span id="grand-total">${formatPrice(total() + DELIVERY_FEE)}</span></li>`
      : `<li>Your cart is empty. <a href="menu.html">See the menu</a></li>`;
  }

  form.addEventListener("change", () => { $("demo-card").hidden = form.querySelector("[name=method]:checked").value !== "card"; });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!Store.cart().length) return;
    const ok = Forms.check({
      name: [(v) => v.length >= 2, "Enter your name."],
      phone: [Forms.phone, "Enter a phone number with at least 8 digits."],
      address: [(v) => v.length >= 8, "Enter your full address."]
    });
    if (!ok) return;
    const amount = formatPrice(total() + DELIVERY_FEE);
    Store.clearCart();
    $("checkout").hidden = true;
    $("done").hidden = false;
    $("done").innerHTML = `<h2>Demo order complete</h2><p>Total ${amount}. No money was taken and no food is on the way.</p><br>
      <a class="btn btn-primary" href="menu.html">Back to the Menu</a>`;
  });
  window.addEventListener("cartchange", render);
  render();
})();
