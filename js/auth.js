// auth.js: Log In and Sign Up screens. Checks the fields only: there is no server yet.
(() => {
  const form = document.querySelector("form");
  const signup = form.id === "signup-form";
  const value = (id) => document.getElementById(id).value;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const rules = {
      email: [Forms.email, "Enter a valid email."],
      password: signup ? [(v) => v.length >= 8, "Use 8 or more characters."] : [(v) => v.length > 0, "Enter your password."]
    };
    if (signup) {
      rules.username = [(v) => /^[a-zA-Z0-9_]{3,20}$/.test(v), "Use 3 to 20 letters, numbers or underscores."];
      rules.confirm = [(v) => v === value("password").trim(), "The passwords do not match."];
    }
    const message = form.querySelector(".form-message");
    message.textContent = "";
    if (!Forms.check(rules)) return;
    // Passwords are never saved. Only the username is kept, for your local profile.
    if (signup) Store.updateMe({ username: value("username").trim().toLowerCase() });
    message.textContent = signup
      ? "Your local profile name is set. A real account needs a server, which is not built yet."
      : "Your details look right. Real log in needs a server, which is not built yet.";
    form.reset();
  });
})();
