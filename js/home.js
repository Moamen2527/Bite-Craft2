// home.js: hero slider, top sellers, categories, offers, community preview, newsletter
(() => {
  const $ = (id) => document.getElementById(id);

  // ----- Hero slider -----
  const slides = ["smoky-bbq", "pepperoni", "ice-cream"].map(findItem);
  let index = 0, viewer = null;
  function show(next) {
    index = (next + slides.length) % slides.length;
    viewer?.dispose();
    viewer = Showcase.mount($("hero-viewer"), ...slides[index].model);
    $("hero-name").textContent = `${slides[index].name} · ${formatPrice(slides[index].price)}`;
  }
  $("prev").addEventListener("click", () => show(index - 1));
  $("next").addEventListener("click", () => show(index + 1));
  show(0);

  // ----- Studio previews -----
  for (const type of ["burger", "pizza"])
    $("preview-" + type).src = itemPicture({ model: [type, STUDIOS[type].defaults] }) || "images/products/placeholder.svg";

  // ----- Products, categories and offers -----
  $("top-sellers").innerHTML = ["classic-burger", "margherita", "fries", "soft-drink"].map((id) => Showcase.productCard(findItem(id))).join("");
  Showcase.wire($("top-sellers"));

  $("categories").innerHTML = CATEGORIES.map(([id, label]) => `
    <a class="card" href="pages/menu.html?cat=${id}">
      <img src="${itemImage(PRODUCTS.find((p) => p.category === id))}" data-item="${PRODUCTS.find((p) => p.category === id).id}" alt=""><h3>${label}</h3></a>`).join("");

  $("offers").innerHTML = OFFERS.map((o) => `
    <article class="card offer">
      <img src="${itemImage(o)}" data-item="${o.id}" alt="${o.name}">
      <h3>${o.name}</h3><p>${o.description}</p>
      <p><span class="price">${formatPrice(o.price)}</span><s>${formatPrice(o.oldPrice)}</s></p>
      <button type="button" class="btn btn-primary" data-add="${o.id}">Add to Cart</button>
    </article>`).join("");
  Showcase.wire($("offers"));

  // ----- Community preview (the most liked creations) -----
  $("community-preview").innerHTML = Store.published()
    .sort((a, b) => Store.likeCount(b.id) - Store.likeCount(a.id)).slice(0, 3)
    .map((c) => `
      <article class="card product-card">
        <img src="${itemPicture({ model: [c.type, c.config] }) || "images/products/placeholder.svg"}" alt="">
        <h3>${escapeHtml(c.name)}</h3>
        <p>by @${escapeHtml(Store.user(c.authorId).username)} · ♥ ${Store.likeCount(c.id)}</p>
      </article>`).join("");

  // ----- Newsletter -----
  $("newsletter").addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($("email").value.trim());
    $("newsletter-message").textContent = ok
      ? "Thank you! This is a demo, so no email will be sent yet."
      : "Please enter a valid email, like you@example.com.";
    if (ok) e.target.reset();
  });
})();
