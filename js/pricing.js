// pricing.js: the ONE place where creation prices are calculated

function findOption(type, optionId, groupId) {
  for (const g of STUDIOS[type].groups) {
    if (groupId && g.id !== groupId) continue;
    const option = g.options.find((o) => o.id === optionId);
    if (option) return option;
  }
  return null;
}

// Returns the selected ingredients as [{ name, qty, price }]
function describeConfig(type, config) {
  const lines = [];
  for (const g of STUDIOS[type].groups) {
    if (g.mode === "single") {
      const o = g.options.find((x) => x.id === config[g.id]);
      if (o) lines.push({ name: o.name, qty: 1, price: o.price });
    } else {
      for (const o of g.options) {
        const qty = config.items[o.id] || 0;
        if (qty) lines.push({ name: o.name, qty, price: o.price * qty });
      }
    }
  }
  return lines;
}

function calculatePrice(type, config) {
  const total = describeConfig(type, config).reduce((sum, l) => sum + l.price, STUDIOS[type].basePrice);
  return Math.round(total * 100) / 100;
}

function ingredientSummary(type, config) {
  return describeConfig(type, config).map((l) => (l.qty > 1 ? `${l.name} ×${l.qty}` : l.name)).join(", ");
}

// Copies a config and drops anything unknown or out of range (safe for old saved data)
function cleanConfig(type, raw) {
  const def = STUDIOS[type].defaults;
  const clean = { items: {} };
  for (const g of STUDIOS[type].groups) {
    if (g.mode === "single") {
      clean[g.id] = g.options.some((o) => o.id === raw?.[g.id]) ? raw[g.id] : def[g.id];
    } else {
      for (const o of g.options) {
        const qty = Math.min(o.max, Math.max(0, Math.floor(raw?.items?.[o.id] || 0)));
        if (qty) clean.items[o.id] = qty;
      }
    }
  }
  return clean;
}
