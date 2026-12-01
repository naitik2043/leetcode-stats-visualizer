
(() => {
  const headerHost = document.getElementById("site-header");
  const footerHost = document.getElementById("site-footer");
  const current = window.location.pathname.toLowerCase();
  const active = (path) => current === path ? ' aria-current="page"' : "";

  // Keep the selected color scheme across pages and respect the OS preference until the user chooses.
  const themeRoot = document.documentElement;
  const themeMedia = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
  let storedTheme = null;
  try {
    const saved = window.localStorage.getItem("leetmetric-theme");
    storedTheme = saved === "light" || saved === "dark" ? saved : null;
  } catch { /* Storage can be unavailable in restricted browsing modes. */ }

  const sunIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>';
  const moonIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.7 8.7 0 1 0 20.2 15.4Z"></path></svg>';

  const applyTheme = (theme, persist = false) => {
    const next = theme === "light" ? "light" : "dark";
    themeRoot.dataset.theme = next;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute("content", next === "light" ? "#f5f7f2" : "#090d18");
    const toggle = document.querySelector("[data-theme-toggle]");
    if (toggle) {
      const target = next === "dark" ? "light" : "dark";
      toggle.innerHTML = next === "dark" ? sunIcon : moonIcon;
      toggle.setAttribute("aria-label", `Switch to ${target} mode`);
      toggle.setAttribute("title", `Switch to ${target} mode`);
      toggle.setAttribute("aria-pressed", String(next === "light"));
    }
    if (persist) {
      try { window.localStorage.setItem("leetmetric-theme", next); storedTheme = next; } catch { /* Theme still applies for this page. */ }
    }
  };

  applyTheme(themeRoot.dataset.theme || "dark");
  if (!storedTheme && themeMedia) {
    themeMedia.addEventListener("change", (event) => applyTheme(event.matches ? "light" : "dark"));
  }
  window.addEventListener("storage", (event) => {
    if (event.key === "leetmetric-theme" && (event.newValue === "light" || event.newValue === "dark")) {
      storedTheme = event.newValue;
      applyTheme(event.newValue);
    }
  });

  if (headerHost) {
    headerHost.innerHTML = `
      <header class="site-header">
        <div class="header-start">
          <button class="site-menu-toggle" type="button" aria-controls="site-navigation-panel" aria-label="Open site navigation" aria-expanded="false" title="Explore all features">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>
          </button>
          <a class="brand" href="/"><span class="brand-mark">L<span>.</span></span><span>leet<span class="brand-light">metric</span></span></a>
        </div>
        <div class="header-right">
          <button class="theme-toggle" type="button" data-theme-toggle aria-label="Switch to light mode" title="Switch to light mode" aria-pressed="false">${sunIcon}</button>
          <div class="header-actions" id="header-actions"><a class="header-login" href="/login.html">Log in</a><a class="header-signup" href="/signup.html">Create account</a></div>
        </div>
        <nav class="site-menu-panel" id="site-navigation-panel" aria-label="All LeetMetric features" hidden>
          <div class="site-menu-heading"><div><span class="site-menu-kicker">EXPLORE LEETMETRIC</span><strong>Everything you need, in one place.</strong></div><span class="site-menu-shortcut">Choose a destination</span></div>
          <div class="site-menu-grid">
            <section class="site-menu-group" aria-labelledby="menu-discover-title"><h2 id="menu-discover-title">Discover</h2>
              <a href="/" ${active("/")}>Home</a><a href="/features.html" ${active("/features.html")}>All features</a><a href="/intelligence.html" ${active("/intelligence.html")}>Performance intelligence</a><a href="/compare.html" ${active("/compare.html")}>Compare profiles</a><a href="/developer-profile.html" ${active("/developer-profile.html")}>Developer profile</a><a href="/contest-intelligence.html" ${active("/contest-intelligence.html")}>Contest intelligence</a><a href="/community.html" ${active("/community.html")}>Verified community</a><a href="/operations.html" ${active("/operations.html")}>Service status</a>
            </section>
            <section class="site-menu-group" aria-labelledby="menu-practice-title"><h2 id="menu-practice-title">Practice & prepare</h2>
              <a href="/roadmap.html" ${active("/roadmap.html")}>DSA roadmap</a><a href="/coach.html" ${active("/coach.html")}>AI DSA Coach</a><a href="/company-prep.html" ${active("/company-prep.html")}>Company prep kits</a><a href="/code-lab.html" ${active("/code-lab.html")}>Code review lab</a><a href="/readiness.html" ${active("/readiness.html")}>Interview readiness</a><a href="/mock-interview.html" ${active("/mock-interview.html")}>Mock interview</a><a href="/reports.html" ${active("/reports.html")}>Progress reports</a>
            </section>
            <section class="site-menu-group" aria-labelledby="menu-workspace-title"><h2 id="menu-workspace-title">Your workspace</h2>
              <a href="/dashboard.html" ${active("/dashboard.html")}>Personal dashboard</a><a href="/dashboard.html#overview">Profile overview</a><a href="/dashboard.html#analytics">Analytics</a><a href="/dashboard.html#history">Progress history</a><a href="/dashboard.html#goals">Practice goals</a><a href="/dashboard.html#revision-queue">Revision queue</a><a href="/dashboard.html#planner">Planner</a><a href="/dashboard.html#share-card">Share card</a><a href="/dashboard.html#code-vault">Code Vault</a>
            </section>
            <section class="site-menu-group" aria-labelledby="menu-help-title"><h2 id="menu-help-title">Help & information</h2>
              <a href="/about.html" ${active("/about.html")}>About LeetMetric</a><a href="/faq.html" ${active("/faq.html")}>FAQs</a><a href="/contact.html" ${active("/contact.html")}>Contact</a><a href="/privacy.html" ${active("/privacy.html")}>Privacy policy</a><a href="/terms.html" ${active("/terms.html")}>Terms of use</a><a href="https://github.com/naitik2043/leetcode-stats-visualizer" target="_blank" rel="noopener noreferrer">GitHub repository <span aria-hidden="true">↗</span></a>
            </section>
          </div>
        </nav>
      </header>`;

    const header = headerHost.querySelector(".site-header");
    const siteMenuButton = headerHost.querySelector(".site-menu-toggle");
    const siteMenuPanel = headerHost.querySelector("#site-navigation-panel");
    const accountActions = headerHost.querySelector("#header-actions");
    const themeButton = headerHost.querySelector("[data-theme-toggle]");

    if (themeButton) {
      applyTheme(themeRoot.dataset.theme || "dark");
      themeButton.addEventListener("click", () => applyTheme(themeRoot.dataset.theme === "dark" ? "light" : "dark", true));
    }

    const closeSiteMenu = ({ restoreFocus = false } = {}) => {
      siteMenuButton.setAttribute("aria-expanded", "false");
      siteMenuButton.setAttribute("aria-label", "Open site navigation");
      siteMenuButton.setAttribute("title", "Explore all features");
      siteMenuPanel.hidden = true;
      header.classList.remove("site-menu-open");
      if (restoreFocus) siteMenuButton.focus();
    };
    const closeAccountMenu = ({ restoreFocus = false } = {}) => {
      const trigger = header.querySelector(".account-menu-trigger");
      const panel = header.querySelector(".account-menu-panel");
      if (!trigger || !panel) return;
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("aria-label", `Open account menu for ${trigger.dataset.accountName || "your account"}`);
      panel.hidden = true;
      if (restoreFocus) trigger.focus();
    };

    siteMenuButton.addEventListener("click", () => {
      const expanded = siteMenuButton.getAttribute("aria-expanded") === "true";
      closeAccountMenu();
      siteMenuButton.setAttribute("aria-expanded", String(!expanded));
      siteMenuButton.setAttribute("aria-label", expanded ? "Open site navigation" : "Close site navigation");
      siteMenuButton.setAttribute("title", expanded ? "Explore all features" : "Close navigation");
      siteMenuPanel.hidden = expanded;
      header.classList.toggle("site-menu-open", !expanded);
    });
    siteMenuPanel.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => closeSiteMenu()));

    const initialsFor = (name) => {
      const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
      if (!parts.length) return "LM";
      return parts.length === 1 ? parts[0].slice(0, 2).toUpperCase() : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const renderAccountMenu = (user) => {
      const name = String(user.name || "LeetMetric member").trim() || "LeetMetric member";
      const email = String(user.email || "");
      const initials = initialsFor(name);
      accountActions.innerHTML = `
        <div class="account-menu-wrap">
          <button class="account-menu-trigger" type="button" aria-controls="account-menu-panel" aria-haspopup="true" aria-expanded="false" aria-label="Open account menu">
            <span class="account-avatar" aria-hidden="true"></span><span class="account-trigger-copy"><strong class="account-trigger-name"></strong><small>Account</small></span>
            <svg class="account-chevron" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m5 7.5 5 5 5-5"></path></svg>
          </button>
          <section class="account-menu-panel" id="account-menu-panel" aria-label="Account menu" hidden>
            <div class="account-menu-identity"><span class="account-avatar account-avatar-large" aria-hidden="true"></span><div class="account-identity-copy"><strong class="account-identity-name"></strong><span class="account-identity-email"></span></div></div>
            <div class="account-menu-links">
              <a href="/dashboard.html"><span class="account-menu-icon" aria-hidden="true">⌂</span><span><strong>My dashboard</strong><small>Your progress and workspace</small></span></a>
              <a href="/dashboard.html#profile-settings"><span class="account-menu-icon" aria-hidden="true">◎</span><span><strong>Profile & preferences</strong><small>Manage your saved LeetCode profile</small></span></a>
              <a href="/dashboard.html#account-settings"><span class="account-menu-icon" aria-hidden="true">⚙</span><span><strong>Account & privacy</strong><small>Security, data and account controls</small></span></a>
              <a href="/faq.html"><span class="account-menu-icon" aria-hidden="true">?</span><span><strong>Help & support</strong><small>FAQs and contact information</small></span></a>
            </div>
            <div class="account-menu-footer"><span class="account-menu-status" role="status" aria-live="polite"></span><button class="account-menu-logout" type="button"><span aria-hidden="true">↪</span> Sign out</button></div>
          </section>
        </div>`;

      accountActions.querySelectorAll(".account-avatar").forEach((avatar) => avatar.textContent = initials);
      accountActions.querySelector(".account-trigger-name").textContent = name;
      accountActions.querySelector(".account-identity-name").textContent = name;
      accountActions.querySelector(".account-identity-email").textContent = email;
      const trigger = accountActions.querySelector(".account-menu-trigger");
      const panel = accountActions.querySelector(".account-menu-panel");
      const logout = accountActions.querySelector(".account-menu-logout");
      const status = accountActions.querySelector(".account-menu-status");
      trigger.dataset.accountName = name;
      trigger.setAttribute("aria-label", `Open account menu for ${name}`);
      trigger.addEventListener("click", () => {
        const expanded = trigger.getAttribute("aria-expanded") === "true";
        closeSiteMenu();
        trigger.setAttribute("aria-expanded", String(!expanded));
        trigger.setAttribute("aria-label", expanded ? `Open account menu for ${name}` : `Close account menu for ${name}`);
        panel.hidden = expanded;
      });
      panel.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => closeAccountMenu()));
      logout.addEventListener("click", async () => {
        logout.disabled = true;
        logout.innerHTML = "Signing out…";
        status.textContent = "";
        try {
          const response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "Accept": "application/json" } });
          if (!response.ok) throw new Error("Sign out could not be completed. Please try again.");
          window.location.assign("/");
        } catch (error) {
          logout.disabled = false;
          logout.innerHTML = '<span aria-hidden="true">↪</span> Sign out';
          status.textContent = error.message || "Unable to sign out. Please try again.";
        }
      });
    };

    fetch("/api/auth/me", { headers: { "Accept": "application/json" }, credentials: "same-origin" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (data?.user) renderAccountMenu(data.user); })
      .catch(() => { /* Public navigation remains usable if account lookup is unavailable. */ });

    document.addEventListener("pointerdown", (event) => {
      if (!siteMenuPanel.contains(event.target) && !siteMenuButton.contains(event.target)) closeSiteMenu();
      const accountTrigger = header.querySelector(".account-menu-trigger");
      const accountPanel = header.querySelector(".account-menu-panel");
      if (accountTrigger && accountPanel && !accountTrigger.contains(event.target) && !accountPanel.contains(event.target)) closeAccountMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const siteOpen = siteMenuButton.getAttribute("aria-expanded") === "true";
      const accountTrigger = header.querySelector(".account-menu-trigger");
      const accountOpen = accountTrigger?.getAttribute("aria-expanded") === "true";
      if (siteOpen) closeSiteMenu({ restoreFocus: true });
      else if (accountOpen) closeAccountMenu({ restoreFocus: true });
    });
  }  if (footerHost) {
    footerHost.innerHTML = `
      <footer class="site-footer" aria-label="Site footer">
        <div class="footer-shell">
          <div class="footer-top">
            <div class="footer-intro">
              <a class="brand footer-brand" href="/"><span class="brand-mark">L<span>.</span></span><span>leet<span class="brand-light">metric</span></span></a>
              <p class="footer-tagline">A clearer view of your coding practice. Turn public progress into better-informed next steps.</p>
              <a class="footer-primary-link" href="/#lookup">Explore a public profile <span aria-hidden="true">↗</span></a>
            </div>
            <nav class="footer-column" aria-label="Product links">
              <h2>Product</h2>
              <a href="/features.html">All features</a><a href="/intelligence.html">Performance intelligence</a><a href="/dashboard.html">Personal dashboard</a><a href="/compare.html">Compare profiles</a><a href="/roadmap.html">DSA roadmap</a><a href="/mock-interview.html">Mock interview</a><a href="/code-lab.html">Code review lab</a><a href="/reports.html">Progress reports</a>
            </nav>
            <nav class="footer-column" aria-label="Explore links">
              <h2>Explore</h2>
              <a href="/readiness.html">Interview readiness</a><a href="/developer-profile.html">Developer profile</a><a href="/operations.html">Service status <span class="footer-status-dot" aria-hidden="true"></span></a><a href="/faq.html">Frequently asked questions</a><a href="/about.html">About LeetMetric</a><a href="/contact.html">Contact</a>
            </nav>
            <div class="footer-column footer-project">
              <h2>Project</h2>
              <p>Independent, privacy-conscious and transparent about what the data can — and cannot — tell you.</p>
              <a href="https://github.com/naitik2043/leetcode-stats-visualizer" target="_blank" rel="noopener noreferrer">GitHub repository <span aria-hidden="true">↗</span></a>
              <a href="https://github.com/naitik2043/leetcode-stats-visualizer/issues" target="_blank" rel="noopener noreferrer">Report an issue <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <div class="footer-bottom">
            <div class="footer-legal"><span>© <span class="footer-year"></span> LeetMetric</span><span class="footer-separator" aria-hidden="true">·</span><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a></div>
            <p>Independent community project. Not affiliated with or endorsed by LeetCode.</p>
            <a class="footer-back-top" href="#top">Back to top ↑</a>
          </div>
        </div>
      </footer>`;
  }
  document.querySelectorAll(".footer-year").forEach((item) => item.textContent = new Date().getFullYear());

  function safePostAuthPath() {
    const candidate = new URLSearchParams(window.location.search).get("next") || "/dashboard.html";
    if (!candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\")) {
      return "/dashboard.html";
    }
    try {
      const target = new URL(candidate, window.location.origin);
      if (target.origin !== window.location.origin) return "/dashboard.html";
      return target.pathname + target.search + target.hash;
    } catch {
      return "/dashboard.html";
    }
  }

  const status = (form, message, type) => {
    const target = form.querySelector(".form-status");
    if (!target) return;
    target.textContent = message;
    target.className = `form-status show ${type}`;
  };
  document.querySelectorAll(".password-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.getElementById(button.dataset.target);
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.textContent = show ? "HIDE" : "SHOW";
    });
  });

  document.querySelectorAll("form[data-auth]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const kind = form.dataset.auth;
      const button = form.querySelector('button[type="submit"]');
      const formData = new FormData(form);
      const data = Object.fromEntries(formData.entries());
      if (kind === "signup" && data.password !== data.confirmPassword) {
        status(form, "Your passwords do not match.", "error"); return;
      }
      if (kind === "signup" && !data.terms) {
        status(form, "Please accept the Terms of Use and Privacy Policy.", "error"); return;
      }
      if (kind === "signup" && new TextEncoder().encode(data.password).length > 72) {
        status(form, "Password must be 72 bytes or fewer.", "error"); return;
      }
      if (kind === "reset" && new TextEncoder().encode(data.password).length > 72) {
        status(form, "Password must be 72 bytes or fewer.", "error"); return;
      }
      button.disabled = true;
      const original = button.textContent;
      button.textContent = "Please wait…";
      try {
        const endpoints = {
          signup: "/api/auth/signup", login: "/api/auth/login",
          forgot: "/api/auth/forgot-password", reset: "/api/auth/reset-password"
        };
        const response = await fetch(endpoints[kind], {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(data)
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || "We couldn't complete that request. Please try again.");
        if (kind === "signup" || kind === "login") {
          status(form, "You're signed in. Opening your dashboard…", "success");
          window.location.assign(safePostAuthPath());
        } else if (kind === "forgot") {
          status(form, payload.message || "If that address belongs to an account, password reset instructions will be sent.", "success");
        } else {
          status(form, "Password updated. You can now sign in.", "success");
          form.reset();
          window.setTimeout(() => window.location.assign("/login.html"), 1200);
        }
      } catch (error) {
        status(form, error.message || "Network error. Please try again.", "error");
      } finally {
        button.disabled = false;
        button.textContent = original;
      }
    });
  });

  document.querySelectorAll("form[data-contact]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const original = button.textContent;
      button.disabled = true; button.textContent = "Sending…";
      const payload = Object.fromEntries(new FormData(form).entries());
      try {
        const response = await fetch("/api/contact", {
          method: "POST", headers: {"Content-Type":"application/json","Accept":"application/json"},
          credentials: "same-origin", body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "Message could not be sent.");
        status(form, "Thanks — your message has been received.", "success");
        form.reset();
      } catch (error) {
        status(form, error.message || "Please try again.", "error");
      } finally { button.disabled = false; button.textContent = original; }
    });
  });

})();
