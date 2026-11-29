/* Login / registration page */
(function () {
  "use strict";

  const params = new URLSearchParams(location.search);
  const nextRaw = params.get("next") || "";
  const next = safeNext(nextRaw);

  document.addEventListener("DOMContentLoaded", init);

  function safeNext(value) {
    if (!value) return "";
    if (/^(https?:)?\/\//i.test(value) || value.startsWith("javascript:")) return "";
    return value;
  }

  function init() {
    Store.initHeader("");

    const user = Store.currentUser();
    if (user) {
      location.replace(next || (user.role === "owner" ? "admin.html" : "dashboard.html"));
      return;
    }

    if (params.get("mode") === "register") switchMode("register");

    document.getElementById("tabLogin").addEventListener("click", () => switchMode("login"));
    document.getElementById("tabRegister").addEventListener("click", () => switchMode("register"));
    document.getElementById("loginForm").addEventListener("submit", onLogin);
    document.getElementById("registerForm").addEventListener("submit", onRegister);

    document.querySelectorAll("[data-toggle]").forEach((button) => {
      button.addEventListener("click", () => {
        const input = document.getElementById(button.dataset.toggle);
        if (!input) return;
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        button.classList.toggle("is-visible", show);
        button.setAttribute("aria-label", show ? "Hide password" : "Show password");
        button.setAttribute("aria-pressed", String(show));
        button.title = show ? "Hide password" : "Show password";
      });
    });
  }

  function switchMode(mode) {
    const isLogin = mode === "login";
    document.getElementById("tabLogin").classList.toggle("active", isLogin);
    document.getElementById("tabRegister").classList.toggle("active", !isLogin);
    document.getElementById("loginForm").classList.toggle("hidden", !isLogin);
    document.getElementById("registerForm").classList.toggle("hidden", isLogin);
    document.getElementById("authTitle").textContent = isLogin ? "Welcome back" : "Create your account";
    document.getElementById("authSubtitle").textContent = isLogin
      ? "Log in to manage your bookings and reservations."
      : "Fill in your name, email, contact number, and password to create a tenant account.";
    const focusEl = isLogin ? "loginEmail" : "regName";
    setTimeout(() => document.getElementById(focusEl).focus(), 50);
  }

  function showError(id, message) {
    const box = document.getElementById(id);
    box.textContent = message;
    box.classList.remove("hidden");
  }

  function hideError(id) {
    document.getElementById(id).classList.add("hidden");
  }

  function onLogin(e) {
    e.preventDefault();
    hideError("loginError");
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) return showError("loginError", "Please enter both your email and password.");

    const res = Store.login(email, password);
    if (!res.ok) return showError("loginError", res.error);

    Store.toast("Welcome back, " + res.user.name.split(" ")[0] + "!");
    setTimeout(() => {
      location.href = next || (res.user.role === "owner" ? "admin.html" : "dashboard.html");
    }, 450);
  }

  function onRegister(e) {
    e.preventDefault();
    hideError("registerError");
    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const contact = document.getElementById("regContact").value.trim();
    const password = document.getElementById("regPassword").value;
    const confirm = document.getElementById("regConfirm").value;

    if (name.length < 2) return showError("registerError", "Please enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError("registerError", "Please enter a valid email address.");
    const digits = contact.replace(/[^0-9]/g, "");
    if (digits.length < 10 || digits.length > 12) {
      return showError("registerError", "Please enter a valid contact number (e.g. 0917 123 4567).");
    }
    if (password.length < 6) return showError("registerError", "Your password must be at least 6 characters long.");
    if (password !== confirm) return showError("registerError", "The passwords you entered do not match.");

    const res = Store.register({ name, email, contact, password });
    if (!res.ok) return showError("registerError", res.error);

    Store.toast("Account created! Welcome to Boarding House System.");
    setTimeout(() => {
      location.href = next || "dashboard.html";
    }, 700);
  }
})();
