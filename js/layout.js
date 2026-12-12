// layout.js: builds the same navbar and footer on every page.
// Each page sets <body data-page="..." data-base="../"> (base is "" for index.html).
(() => {
  const base = document.body.dataset.base || "";
  const current = document.body.dataset.page || "";
  const links = [
    ["home", "Home", `${base}index.html`], ["menu", "Menu", `${base}pages/menu.html`],
    ["burger", "Burger Studio", `${base}pages/burger-studio.html`], ["pizza", "Pizza Studio", `${base}pages/pizza-studio.html`],
    ["table", "Book Table", `${base}pages/book-table.html`], ["community", "Community", `${base}pages/community.html`]
  ];
  const navLinks = links.map(([id, label, href]) =>
    `<li><a href="${href}"${id === current ? ' class="is-active" aria-current="page"' : ""}>${label}</a></li>`).join("");

  document.body.insertAdjacentHTML("afterbegin", `
    <header class="site-header">
      <nav class="container nav" aria-label="Main">
        <a href="${base}index.html"><img src="${base}images/logo/logo.svg" alt="BiteCraft home" width="130"></a>
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-menu">&#9776;<span class="sr-only">Menu</span></button>
        <div class="nav-menu" id="nav-menu">
          <ul>${navLinks}</ul>
          <div class="nav-actions">
            <a href="${base}pages/profile.html">My Profile</a>
            <a href="${base}pages/login.html">Log In</a>
            <a class="btn btn-primary btn-small" href="${base}pages/signup.html">Sign Up</a>
          </div>
        </div>
        <a class="cart-link" href="${base}pages/cart.html">Cart <span class="badge" id="cart-count">0</span></a>
      </nav>
    </header>`);

  const menuLinks = CATEGORIES.map(([id, label]) => `<li><a href="${base}pages/menu.html?cat=${id}">${label}</a></li>`).join("");
  const social = [["Instagram", "IG"], ["Facebook", "FB"], ["TikTok", "TT"]].map(([name, short]) =>
    `<button type="button" data-social="${name}" aria-label="${name}">${short}</button>`).join("");

  document.body.insertAdjacentHTML("beforeend", `
    <footer class="site-footer">
      <div class="container footer-grid">
        <div><img src="${base}images/logo/logo.svg" alt="BiteCraft" width="130">
          <p>Don't Just Eat. Create Your Own Bite.</p></div>
        <div><h3>Quick Links</h3><ul>${links.map(([, label, href]) => `<li><a href="${href}">${label}</a></li>`).join("")}</ul></div>
        <div><h3>Menu</h3><ul>${menuLinks}</ul></div>
        <div><h3>Contact</h3><ul><li>hello@bitecraft.example</li><li>Sample address, Cairo</li><li>Daily, 11:00 to 23:00</li></ul>
          <div class="social">${social}</div></div>
      </div>
      <div class="container footer-note">
        <p>This is a front-end demo. Accounts, bookings, orders and payments are not sent anywhere.</p>
        <p>&copy; ${new Date().getFullYear()} BiteCraft</p>
      </div>
    </footer>`);
  document.querySelector(".site-footer").addEventListener("click", (e) => {
    const button = e.target.closest("[data-social]");
    if (button) showToast(`Our ${button.dataset.social} page is coming soon`);
  });

  // The chat helper appears on every page
  const bot = document.createElement("script");
  bot.src = `${base}js/assistant.js`;
  document.body.appendChild(bot);

  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("nav-menu");
  toggle.addEventListener("click", () => {
    const open = menu.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", open);
  });

  const updateCount = () => { document.getElementById("cart-count").textContent = Store.cartCount(); };
  window.addEventListener("cartchange", updateCount);
  window.addEventListener("pageshow", updateCount);
  updateCount();
})();
