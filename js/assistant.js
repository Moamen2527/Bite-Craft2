// assistant.js: "BiteBot" chat helper. Ready-made answers chosen by keywords.
// A real AI model needs a server to keep its secret key; replace answer() when one exists.
(() => {
  const base = document.body.dataset.base || "";
  document.body.insertAdjacentHTML("beforeend", `
    <section class="bot" id="bot" aria-label="BiteBot chat" hidden>
      <div class="bot-head"><div><strong>BiteBot</strong><small>Ready answers, not a real AI yet</small></div>
        <button type="button" class="btn btn-soft btn-small" id="bot-close">Close</button></div>
      <div class="bot-log" id="bot-log" role="log"></div>
      <div class="bot-chips">${["Show the menu", "Offers", "Book a table", "Surprise me"].map((t) =>
        `<button type="button" class="btn btn-soft btn-small">${t}</button>`).join("")}</div>
      <form><label class="sr-only" for="bot-input">Your message</label>
        <input class="input" id="bot-input" maxlength="120" autocomplete="off" placeholder="Ask about food or orders">
        <button class="btn btn-primary btn-small">Send</button></form>
    </section>
    <button type="button" class="btn btn-primary bot-button" id="bot-open" aria-expanded="false">Ask BiteBot</button>`);

  const $ = (id) => document.getElementById(id);
  const line = (i) => `• ${i.name}: ${formatPrice(i.price)}`;

  function say(text, mine = false) {
    const p = document.createElement("p");
    p.textContent = text; // textContent keeps typed text safe
    if (mine) p.className = "mine";
    $("bot-log").appendChild(p);
    $("bot-log").scrollTop = $("bot-log").scrollHeight;
  }

  function answer(question) {
    const q = question.toLowerCase();
    const item = [...PRODUCTS, ...OFFERS].find((i) => q.includes(i.name.toLowerCase()));
    if (item && /\b(add|order|want|buy)\b/.test(q)) { addItemToCart(item.id); return `Done. ${item.name} is in your cart.`; }
    if (item) return `${item.name}: ${formatPrice(item.price)}\n${item.description}\nType "add ${item.name}" to order it.`;
    const category = CATEGORIES.find(([id]) => q.includes(id.slice(0, -1)));
    if (category && !/studio|make|build|custom/.test(q)) return `${category[1]}:\n${PRODUCTS.filter((p) => p.category === category[0]).map(line).join("\n")}`;
    if (/menu|food|price/.test(q)) return `We have ${CATEGORIES.map(([, l]) => l.toLowerCase()).join(", ")}. Ask me about any of them.`;
    if (/offer|deal|discount|combo/.test(q)) return `Today's offers:\n${OFFERS.map(line).join("\n")}`;
    if (/book|table|reserv/.test(q)) return "Open Book Table in the top menu, pick a table in the 3D room and fill in your details. Bookings are a demo for now.";
    if (/studio|make|build|custom|create/.test(q)) return "Try the Burger Studio or the Pizza Studio in the top menu. You can build your own in 3D.";
    if (/deliver/.test(q)) return `Delivery is ${formatPrice(DELIVERY_FEE)}. Orders are a demo for now.`;
    if (/pay|card|cash/.test(q)) return "At checkout you can pick cash on delivery or a test card. No real money is taken.";
    if (/cart|my order/.test(q)) return `Your cart has ${Store.cartCount()} item(s).`;
    if (/hour|open|where|address|contact/.test(q)) return "Sample details: open daily 11:00 to 23:00, hello@bitecraft.example.";
    if (/surprise|recommend|suggest/.test(q)) { const p = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)]; return `Try our ${p.name} (${formatPrice(p.price)}). ${p.description}`; }
    if (/\b(hi|hello|hey|salam)\b/.test(q)) return "Hi! Ask me about the menu, offers, delivery or booking a table.";
    return "I only know about BiteCraft: the menu, offers, studios, delivery, payment and tables.";
  }

  function ask(text) {
    say(text, true);
    say(answer(text));
  }
  function toggle(open) {
    $("bot").hidden = !open;
    $("bot-open").setAttribute("aria-expanded", open);
    if (open) $("bot-input").focus();
    else $("bot-open").focus();
  }
  $("bot-open").addEventListener("click", () => toggle($("bot").hidden));
  $("bot-close").addEventListener("click", () => toggle(false));
  $("bot").addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });
  $("bot").querySelector(".bot-chips").addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (button) ask(button.textContent);
  });
  $("bot").querySelector("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("bot-input").value.trim();
    if (!text) return;
    $("bot-input").value = "";
    ask(text);
  });
  say("Hi! I'm BiteBot. How can I help?");
})();
