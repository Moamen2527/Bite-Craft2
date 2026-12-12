// spotlight.js: the most liked creation, turning in 3D above the community feed
(() => {
  const top = Store.published().sort((a, b) => Store.likeCount(b.id) - Store.likeCount(a.id))[0];
  if (!top) return;
  Showcase.mount(document.getElementById("spotlight"), top.type, top.config);
  document.getElementById("spotlight-name").textContent = `Most loved: ${top.name} by @${Store.user(top.authorId).username}`;
})();
