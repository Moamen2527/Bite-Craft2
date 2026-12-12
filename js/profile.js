// profile.js: a user's profile (yours is editable)
(() => {
  const user = Store.user(new URLSearchParams(location.search).get("user") || Store.ME);
  const root = document.getElementById("profile");
  if (!user) { root.innerHTML = `<p class="empty">This profile does not exist. <a href="community.html">Back to Community</a></p>`; return; }

  const isMe = user.id === Store.ME;
  const tabs = [["burger", "Burgers"], ["pizza", "Pizzas"], ...(isMe ? [["saved", "Saved"], ["drafts", "Not published"]] : [])];
  let tab = "burger";

  function items() {
    if (tab === "saved") return Store.savedByMe();
    const own = Store.byAuthor(user.id);
    if (tab === "drafts") return own.filter((c) => !c.published);
    return own.filter((c) => c.published && c.type === tab);
  }

  function render() {
    const published = Store.byAuthor(user.id).filter((c) => c.published);
    const likes = published.reduce((n, c) => n + Store.likeCount(c.id), 0);
    root.innerHTML = `
      <header class="card profile-head">
        ${UI.avatar(user)}
        <div class="profile-text"><h1>@${escapeHtml(user.username)}</h1><p>${escapeHtml(user.bio)}</p></div>
        <dl class="stats"><div><dt>Creations</dt><dd id="stat-creations">${published.length}</dd></div>
          <div><dt>Likes received</dt><dd id="stat-likes">${likes}</dd></div></dl>
        ${isMe ? `<button type="button" class="btn btn-outline btn-small" id="edit">Edit profile</button>` : ""}
      </header>
      <div class="chips" role="group" aria-label="Profile sections">${tabs.map(([id, label]) =>
        `<button type="button" class="btn btn-soft btn-small" data-tab="${id}" aria-pressed="${id === tab}">${label}</button>`).join("")}</div>
      <div class="grid feed">${items().map(UI.card).join("") || `<p class="empty">Nothing here yet.</p>`}</div>`;
  }

  // Shrinks the chosen photo so it fits in browser storage
  const shrink = (file) => new Promise((resolve, reject) => {
    const image = new Image(), url = URL.createObjectURL(file);
    image.onload = () => {
      const canvas = document.createElement("canvas"), side = Math.min(image.width, image.height);
      canvas.width = canvas.height = 160;
      canvas.getContext("2d").drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 160, 160);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    image.onerror = reject;
    image.src = url;
  });

  function edit() {
    const el = UI.dialog("Edit profile", `
      <form novalidate>
        <div class="field"><label for="u-name">Username</label><input id="u-name" maxlength="20" value="${escapeHtml(user.username)}"><span class="error" role="alert"></span></div>
        <div class="field"><label for="u-bio">Short bio</label><textarea id="u-bio" rows="3" maxlength="160">${escapeHtml(user.bio)}</textarea></div>
        <div class="field"><label for="u-photo">Profile picture</label><input id="u-photo" type="file" accept="image/*"></div>
        <br><button class="btn btn-primary">Save changes</button>
      </form>`);
    el.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const error = el.querySelector(".error");
      const username = el.querySelector("#u-name").value.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(username)) { error.textContent = "Use 3 to 20 letters, numbers or underscores."; return; }
      const changes = { username, bio: el.querySelector("#u-bio").value.trim() };
      const file = el.querySelector("#u-photo").files[0];
      if (file) {
        try { changes.avatar = await shrink(file); } catch { error.textContent = "That file is not a readable picture."; return; }
      }
      if (Store.updateMe(changes)) { el.close(); render(); showToast("Profile updated"); }
    });
  }

  root.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-tab]");
    if (chip) { tab = chip.dataset.tab; render(); root.querySelector(`[data-tab="${tab}"]`).focus({ preventScroll: true }); }
    if (e.target.closest("#edit")) edit();
  });
  UI.wireCards(root, render);
  render();
})();
