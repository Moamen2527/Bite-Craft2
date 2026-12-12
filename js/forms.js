// forms.js: shared form checking
// an error message goes away as soon as the field is edited
document.addEventListener("input", (e) => {
  const error = e.target.closest(".field")?.querySelector(".error");
  if (error) { error.textContent = ""; e.target.removeAttribute("aria-invalid"); }
});

const Forms = {
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  phone: (v) => /^\+?[\d\s-]{8,20}$/.test(v),
  // rules: { inputId: [test, "message"] }. Shows messages and returns true when all pass.
  check(rules) {
    let first = null;
    for (const [id, [test, message]] of Object.entries(rules)) {
      const input = document.getElementById(id);
      const ok = test(input.value.trim());
      input.closest(".field").querySelector(".error").textContent = ok ? "" : message;
      input.setAttribute("aria-invalid", !ok);
      if (!ok) first ||= input;
    }
    first?.focus();
    return !first;
  }
};
