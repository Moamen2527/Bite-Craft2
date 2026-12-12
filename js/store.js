// store.js: temporary LOCAL data layer (this browser only).
// A real backend would replace these functions; the pages would not need to change much.
const Store = (() => {
  const KEY = "bitecraft-db-v1";
  const ME = "me";

  const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const sample = (id, type, name, authorId, days, description, config) =>
    ({ id, type, name, authorId, createdAt: daysAgo(days), description, config, published: true, remixOf: null });

  // Sample content so the community is not empty on first visit
  function seed() {
    const users = [
      { id: ME, username: "you", bio: "New BiteCraft creator.", color: "#FF7900", avatar: "" },
      { id: "u-lina", username: "lina_stacks", bio: "Sample profile. Tall burgers only.", color: "#B3261E", avatar: "" },
      { id: "u-omar", username: "omar_oven", bio: "Sample profile. Pizza every Friday.", color: "#38231C", avatar: "" },
      { id: "u-maya", username: "maya_greens", bio: "Sample profile. Veggies first.", color: "#4F7A3A", avatar: "" }
    ];
    const creations = [
      sample("c1", "burger", "The Smokehouse Tower", "u-lina", 2, "Double beef, bacon and BBQ. Bring napkins.",
        { bread: "brioche", items: { "double-beef": 1, cheddar: 2, bacon: 2, "onion-rings": 1, bbq: 1, pickles: 1 } }),
      sample("c2", "pizza", "Friday Night Pepperoni", "u-omar", 4, "Simple and loaded.",
        { size: "large", crust: "stuffed", sauce: "tomato", cheese: "mozzarella", items: { pepperoni: 2, olives: 1 } }),
      sample("c3", "burger", "Green Crunch Chicken", "u-maya", 1, "Grilled chicken with all the greens.",
        { bread: "potato", items: { "grilled-chicken": 1, swiss: 1, lettuce: 2, tomato: 1, onion: 1, mayo: 1 } }),
      sample("c4", "pizza", "Garden Alfredo", "u-maya", 6, "Creamy base, lots of color.",
        { size: "medium", crust: "thin", sauce: "alfredo", cheese: "mozzarella", items: { mushrooms: 1, peppers: 1, tomatoes: 1, corn: 1, onions: 1 } }),
      sample("c5", "burger", "Fire Cracker", "u-omar", 9, "Crispy chicken and jalapeños.",
        { bread: "sesame", items: { "crispy-chicken": 1, american: 1, jalapenos: 2, lettuce: 1, special: 1, "crispy-onions": 1 } }),
      sample("c6", "pizza", "BBQ Chicken Party", "u-lina", 12, "Sweet, smoky, cheesy.",
        { size: "medium", crust: "thick", sauce: "bbq", cheese: "four", items: { chicken: 2, onions: 1, jalapenos: 1 } })
    ];
    const likes = [];
    const like = (creationId, ...ids) => ids.forEach((userId) => likes.push({ creationId, userId }));
    like("c1", "u-omar", "u-maya"); like("c2", "u-lina", "u-maya", "u-omar"); like("c3", "u-lina");
    like("c4", "u-omar"); like("c6", "u-maya", "u-omar");
    const comments = [
      { id: "m1", creationId: "c1", userId: "u-omar", text: "Sample comment: that bacon!", createdAt: daysAgo(1) },
      { id: "m2", creationId: "c2", userId: "u-lina", text: "Sample comment: stuffed crust wins.", createdAt: daysAgo(3) }
    ];
    return { users, creations, likes, comments, saved: [], cart: [] };
  }

  let db;
  function load() {
    try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
    if (!db || !Array.isArray(db.creations)) db = seed();
  }
  load();
  // Keeps two open tabs in step
  window.addEventListener("storage", (e) => { if (e.key === KEY) load(); });

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch { showToast("Could not save: browser storage is full or blocked"); return false; }
  }
  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const find = (id) => db.creations.find((c) => c.id === id);
  const likeCount = (id) => db.likes.filter((l) => l.creationId === id).length;
  const comments = (id) => db.comments.filter((c) => c.creationId === id);
  const saveCount = (id) => db.saved.filter((s) => s.creationId === id).length;

  // Adds the record if missing, removes it if present. Returns true when added.
  function toggle(list, creationId) {
    const i = db[list].findIndex((r) => r.creationId === creationId && r.userId === ME);
    if (i >= 0) db[list].splice(i, 1); else db[list].push({ creationId, userId: ME });
    save();
    return i < 0;
  }
  const has = (list, creationId) => db[list].some((r) => r.creationId === creationId && r.userId === ME);

  return {
    ME, find, likeCount, comments, saveCount,
    me: () => db.users.find((u) => u.id === ME),
    user: (id) => db.users.find((u) => u.id === id),
    published: () => db.creations.filter((c) => c.published),
    byAuthor: (userId) => db.creations.filter((c) => c.authorId === userId),
    savedByMe: () => db.saved.filter((s) => s.userId === ME).map((s) => find(s.creationId)).filter(Boolean),
    popularity: (id) => likeCount(id) + 2 * comments(id).length + saveCount(id),
    isLiked: (id) => has("likes", id),
    isSaved: (id) => has("saved", id),
    toggleLike: (id) => toggle("likes", id),
    toggleSave: (id) => toggle("saved", id),
    addComment(creationId, text) {
      db.comments.push({ id: newId("m"), creationId, userId: ME, text, createdAt: new Date().toISOString() });
      return save();
    },
    // Creates or updates one of my creations. Returns the record, or null if it could not be stored.
    saveCreation(data) {
      let record = data.id && find(data.id);
      if (record && record.authorId === ME) Object.assign(record, data);
      else {
        record = { description: "", published: false, remixOf: null, ...data, id: newId("c"), authorId: ME, createdAt: new Date().toISOString() };
        db.creations.push(record);
      }
      return save() ? record : null;
    },
    updateMe(changes) { Object.assign(this.me(), changes); return save(); },

    // ----- Cart -----
    cart: () => db.cart,
    cartCount: () => db.cart.reduce((n, i) => n + i.qty, 0),
    addToCart(item) {
      const same = db.cart.find((i) => i.key === item.key);
      if (same) same.qty += 1; else db.cart.push({ ...item, qty: 1 });
      const ok = save();
      window.dispatchEvent(new Event("cartchange"));
      return ok;
    },
    clearCart() {
      db.cart = [];
      save();
      window.dispatchEvent(new Event("cartchange"));
    },
    setQty(key, qty) {
      const item = db.cart.find((i) => i.key === key);
      if (item && qty > 0) item.qty = qty;
      else db.cart = db.cart.filter((i) => i.key !== key);
      save();
      window.dispatchEvent(new Event("cartchange"));
    }
  };
})();
