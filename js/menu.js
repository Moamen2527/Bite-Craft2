// menu.js: category filter, search and product cards
(() => {
  const $ = (id) => document.getElementById(id);
  const asked = new URLSearchParams(location.search).get("cat");
  let category = CATEGORIES.some(([id]) => id === asked) ? asked : "all";

  $("filters").innerHTML = [["all", "All"], ...CATEGORIES].map(([id, label]) =>
    `<button type="button" class="btn btn-soft btn-small" data-filter="${id}" aria-pressed="${id === category}">${label}</button>`).join("");

  function render() {
    const words = $("search").value.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => category === "all" || p.category === category)
      .filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(words));
    $("products").innerHTML = list.map(Showcase.productCard).join("") || `<p class="empty">Nothing matches your search.</p>`;
    $("count").textContent = `${list.length} item${list.length === 1 ? "" : "s"}`;
  }

  $("search").addEventListener("input", render);
  $("filters").addEventListener("click", (e) => {
    const button = e.target.closest("[data-filter]");
    if (!button) return;
    category = button.dataset.filter;
    $("filters").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === button));
    render();
  });
  Showcase.wire($("products"));
  render();
})();
