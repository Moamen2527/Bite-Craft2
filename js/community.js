// community.js: the feed with search, filter and sort
(() => {
  const $ = (id) => document.getElementById(id);
  const feed = $("feed");
  let filter = "all";

  const SORTS = {
    newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
    popular: (a, b) => Store.popularity(b.id) - Store.popularity(a.id),
    liked: (a, b) => Store.likeCount(b.id) - Store.likeCount(a.id)
  };

  function render() {
    const words = $("search").value.trim().toLowerCase();
    const list = Store.published()
      .filter((c) => filter === "all" || c.type === filter)
      .filter((c) => [c.name, c.description, Store.user(c.authorId).username, ingredientSummary(c.type, c.config)].join(" ").toLowerCase().includes(words))
      .sort(SORTS[$("sort").value]);
    feed.innerHTML = list.map(UI.card).join("") || `<p class="empty">No creations match your search.</p>`;
    $("count").textContent = `${list.length} creation${list.length === 1 ? "" : "s"}`;
  }

  $("search").addEventListener("input", render);
  $("sort").addEventListener("change", render);
  $("filters").addEventListener("click", (e) => {
    const button = e.target.closest("[data-filter]");
    if (!button) return;
    filter = button.dataset.filter;
    $("filters").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === button));
    render();
  });
  UI.wireCards(feed, render);
  render();

  if (new URLSearchParams(location.search).has("new")) showToast("Published! It is now in the feed.");
})();
