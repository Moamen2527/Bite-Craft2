// main.js: small helpers shared by every page

// 5.99 -> "$5.99"
function formatPrice(amount) {
  return CURRENCY + amount.toFixed(2);
}

// Shows a short message at the bottom of the screen
let toastTimer;
function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status"); // read aloud by screen readers
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2000);
}

// Makes user-typed text safe to put inside innerHTML
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// The 3D picture of a menu item or offer ("" if 3D is not loaded or not supported)
function itemPicture(item) {
  if (typeof Viewer3D === "undefined" || !item?.model) return "";
  return Viewer3D.thumbnail(...item.model) || "";
}

// The real photo if the item has one, otherwise its 3D picture
function itemImage(item) {
  const base = document.body.dataset.base || "";
  if (item?.photo) return /^https?:/.test(item.photo) ? item.photo : base + item.photo;
  return itemPicture(item) || base + "images/products/placeholder.svg";
}

// If a photo cannot load (offline, or the link changed), show the 3D picture instead
document.addEventListener("error", (e) => {
  const img = e.target;
  if (img.tagName !== "IMG" || !img.dataset.item) return;
  const item = findItem(img.dataset.item);
  delete img.dataset.item;
  img.src = itemPicture(item) || (document.body.dataset.base || "") + "images/products/placeholder.svg";
}, true);

function findItem(id) {
  return [...PRODUCTS, ...OFFERS].find((i) => i.id === id);
}

function addItemToCart(id) {
  const item = findItem(id);
  if (!item) return;
  const added = Store.addToCart({
    key: "item:" + item.id, itemId: item.id, name: item.name, unitPrice: item.price,
    summary: item.description, preview: item.photo ? "" : itemPicture(item)
  });
  if (added) showToast(`${item.name} added to cart`);
}
