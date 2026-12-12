// studio.js: one studio interface, used by both the Burger and Pizza pages
(() => {
  const type = document.body.dataset.page; // "burger" or "pizza"
  const studio = STUDIOS[type];
  const params = new URLSearchParams(location.search);
  const $ = (id) => document.getElementById(id);
  const draftKey = "bitecraft-draft-" + type;

  // Start from: a remix, then an unfinished draft, then the default recipe
  const source = params.get("remix") && Store.find(params.get("remix"));
  const remix = source && source.type === type ? source : null;
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(draftKey)); } catch { /* ignore a broken draft */ }
  const mine = remix && remix.authorId === Store.ME;
  const start = remix || draft;

  let config = cleanConfig(type, start?.config || studio.defaults);
  let savedId = mine ? remix.id : null;               // set once the creation is stored
  let remixOf = remix ? (mine ? remix.remixOf : remix.id) : draft?.remixOf || null;
  let activeGroup = studio.groups[0].id;
  $("name").value = remix ? (mine ? remix.name : `${remix.name} (my remix)`).slice(0, 40) : draft?.name || "";

  if (remixOf && Store.find(remixOf)) {
    const original = Store.find(remixOf);
    $("remix-note").hidden = false;
    $("remix-note").textContent = `Remixing "${original.name}" by @${Store.user(original.authorId).username}. The original creator stays credited.`;
  }

  // ---------- 3D viewer ----------
  let viewer = null;
  try {
    viewer = Viewer3D.create($("viewer"), type);
    $("loading").remove();
  } catch (error) {
    console.warn(error);
    $("loading").textContent = "3D preview is not available on this device or browser. You can still build and order your creation.";
    document.querySelector(".viewer-tools").hidden = true;
  }

  // ---------- Ingredient panel ----------
  function renderTabs() {
    $("tabs").innerHTML = studio.groups.map((g) => {
      const count = g.mode === "multi" ? g.options.reduce((n, o) => n + (config.items[o.id] || 0), 0) : 0;
      return `<button type="button" role="tab" aria-selected="${g.id === activeGroup}" data-group="${g.id}">${g.title}${count ? ` <span class="badge">${count}</span>` : ""}</button>`;
    }).join("");
  }

  function renderOptions() {
    const g = studio.groups.find((x) => x.id === activeGroup);
    $("options").innerHTML = g.options.map((o) => {
      const price = o.price === 0 ? "Included" : `${o.price < 0 ? "−" : "+"}${formatPrice(Math.abs(o.price))}`;
      const qty = config.items[o.id] || 0;
      const selected = g.mode === "single" ? config[g.id] === o.id : qty > 0;
      let control;
      if (g.mode === "single") {
        control = `<button type="button" class="btn btn-small btn-soft" data-pick="${o.id}" aria-pressed="${selected}">${selected ? "Selected" : "Choose"}<span class="sr-only"> ${o.name}</span></button>`;
      } else if (!qty) {
        control = `<button type="button" class="btn btn-small btn-soft" data-step="1" data-item="${o.id}">Add<span class="sr-only"> ${o.name}</span></button>`;
      } else if (o.max === 1) {
        control = `<button type="button" class="btn btn-small btn-primary" data-step="-1" data-item="${o.id}">Remove<span class="sr-only"> ${o.name}</span></button>`;
      } else {
        control = `<span class="quantity">
          <button type="button" data-step="-1" data-item="${o.id}" aria-label="Remove one ${o.name}">&minus;</button><strong>${qty}</strong>
          <button type="button" data-step="1" data-item="${o.id}" aria-label="Add one ${o.name}" ${qty >= o.max ? "disabled" : ""}>+</button></span>`;
      }
      return `<li class="option${selected ? " is-selected" : ""}"><div><strong>${o.name}</strong><small>${price}</small></div>${control}</li>`;
    }).join("");
  }

  function renderSummary() {
    const lines = describeConfig(type, config);
    $("summary").innerHTML = `<li><span>${studio.label} base</span><span>${formatPrice(studio.basePrice)}</span></li>` +
      lines.map((l) => `<li><span>${l.name}${l.qty > 1 ? ` ×${l.qty}` : ""}</span><span>${formatPrice(l.price)}</span></li>`).join("");
    $("total").textContent = formatPrice(calculatePrice(type, config));
  }

  const displayName = () => $("name").value.trim() || `My ${studio.label}`;

  function keepDraft() {
    try { localStorage.setItem(draftKey, JSON.stringify({ config, name: $("name").value, remixOf })); } catch { /* optional */ }
  }

  function update(focusSelector) {
    renderTabs();
    renderOptions();
    renderSummary();
    viewer?.show(config);
    keepDraft();
    if (focusSelector) document.querySelector(focusSelector)?.focus({ preventScroll: true });
  }

  $("tabs").addEventListener("click", (e) => {
    const tab = e.target.closest("[data-group]");
    if (!tab) return;
    activeGroup = tab.dataset.group;
    renderTabs();
    renderOptions();
    document.querySelector(`[data-group="${activeGroup}"]`).focus({ preventScroll: true });
  });

  $("options").addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    if (button.dataset.pick) {
      config = { ...config, [activeGroup]: button.dataset.pick };
      update(`[data-pick="${button.dataset.pick}"]`);
    } else {
      const id = button.dataset.item, items = { ...config.items };
      items[id] = (items[id] || 0) + Number(button.dataset.step);
      config = cleanConfig(type, { ...config, items });
      update(`[data-item="${id}"]`);
    }
  });

  $("name").addEventListener("input", keepDraft);

  // ---------- Viewer buttons ----------
  const tool = (name, run) => document.querySelector(`[data-tool="${name}"]`)?.addEventListener("click", run);
  tool("left", () => viewer.turn(-Math.PI / 8));
  tool("right", () => viewer.turn(Math.PI / 8));
  tool("in", () => viewer.zoom(0.82));
  tool("out", () => viewer.zoom(1.22));
  tool("view", () => viewer.reset());
  const spin = document.querySelector('[data-tool="spin"]');
  if (viewer) spin.setAttribute("aria-pressed", viewer.autoRotate);
  tool("spin", () => {
    viewer.setAutoRotate(!viewer.autoRotate);
    spin.setAttribute("aria-pressed", viewer.autoRotate);
  });
  let spread = false;
  tool("layers", (e) => {
    spread = !spread;
    e.currentTarget.setAttribute("aria-pressed", spread);
    viewer.setSpread(spread ? 0.28 : 0);
    viewer.reset();
  });

  // ---------- Main actions ----------
  function creationData() {
    return { id: savedId, type, name: displayName(), config: cleanConfig(type, config), remixOf };
  }

  $("reset").addEventListener("click", () => {
    config = cleanConfig(type, remix ? remix.config : studio.defaults);
    update();
    showToast(remix ? "Back to the original recipe" : "Back to the starting recipe");
  });

  $("add-cart").addEventListener("click", () => UI.addCreationToCart(creationData()));

  $("save").addEventListener("click", () => {
    const data = creationData();
    if (!savedId) delete data.id;
    const record = Store.saveCreation(data);
    if (!record) return;
    savedId = record.id;
    showToast(record.published ? "Published creation updated" : "Saved to your profile");
  });

  $("publish").addEventListener("click", () => {
    const existing = savedId && Store.find(savedId);
    const el = UI.dialog("Publish to Community", `
      <img class="dialog-photo" src="${UI.picture({ type, config })}" alt="Preview of your ${type}">
      <form novalidate>
        <div class="field"><label for="p-name">Creation name</label>
          <input id="p-name" maxlength="40" value="${escapeHtml($("name").value.trim())}"><span class="error" role="alert"></span></div>
        <div class="field"><label for="p-desc">Description</label>
          <textarea id="p-desc" rows="3" maxlength="200">${escapeHtml(existing?.description || "")}</textarea></div>
        <p><strong>Category:</strong> ${studio.label}</p>
        <p><strong>Ingredients:</strong> ${escapeHtml(ingredientSummary(type, config))}</p>
        <button class="btn btn-primary">Publish</button>
      </form>`);
    el.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = el.querySelector("#p-name").value.trim();
      el.querySelector(".error").textContent = name ? "" : "Give your creation a name.";
      if (!name) return;
      $("name").value = name;
      const data = { ...creationData(), description: el.querySelector("#p-desc").value.trim(), published: true };
      if (!savedId) delete data.id;
      const record = Store.saveCreation(data);
      if (!record) return;
      try { localStorage.removeItem(draftKey); } catch { /* optional */ }
      location.href = `community.html?new=${record.id}`;
    });
  });

  update();
})();
