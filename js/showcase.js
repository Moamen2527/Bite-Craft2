// showcase.js: puts a slowly turning 3D dish inside any box
const Showcase = (() => {
  function mount(box, type, config) {
    box.innerHTML = "";
    try {
      const viewer = Viewer3D.create(box, type, { zoom: false });
      viewer.show(config);
      return viewer;
    } catch (error) {
      console.warn(error);
      box.innerHTML = `<p class="no3d">3D preview is not available on this device.</p>`;
      return null;
    }
  }

  function productCard(p) {
    return `
      <article class="card product-card">
        <button type="button" class="picture-button" data-view="${p.id}" aria-label="View ${p.name} in 3D">
          <img src="${itemImage(p)}" data-item="${p.id}" alt="${p.name}"></button>
        <h3>${p.name}</h3>
        <p>${p.description}</p>
        <div class="card-footer"><span class="price">${formatPrice(p.price)}</span>
          <button type="button" class="btn btn-primary btn-small" data-add="${p.id}">Add to Cart</button></div>
      </article>`;
  }

  // A pop-up where the dish can be turned around
  function view(id) {
    const item = findItem(id);
    const el = document.createElement("dialog");
    el.setAttribute("aria-label", item.name);
    el.innerHTML = `<div class="dialog-head"><h2>${item.name}</h2><button type="button" class="btn btn-soft btn-small" data-close>Close</button></div>
      <div class="viewer3d dish-viewer"></div><p>${item.description}</p>
      <div class="total-row"><span class="price">${formatPrice(item.price)}</span>
        <button type="button" class="btn btn-primary" data-add="${item.id}">Add to Cart</button></div>`;
    document.body.appendChild(el);
    el.showModal();
    const viewer = mount(el.querySelector(".dish-viewer"), ...item.model);
    el.addEventListener("click", (e) => {
      if (e.target === el || e.target.closest("[data-close]")) el.close();
      if (e.target.closest("[data-add]")) addItemToCart(item.id);
    });
    el.addEventListener("close", () => { viewer?.dispose(); el.remove(); });
  }

  // One click listener for all product cards inside a container
  function wire(container) {
    container.addEventListener("click", (e) => {
      const add = e.target.closest("[data-add]"), look = e.target.closest("[data-view]");
      if (add) addItemToCart(add.dataset.add);
      if (look) view(look.dataset.view);
    });
  }

  return { mount, productCard, view, wire };
})();
