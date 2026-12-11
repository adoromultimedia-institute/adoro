/**
 * shared-header.js
 * ----------------------------------------------------------------------------
 * Behavior for the site-wide Adoro header (paired with shared-header.css).
 *
 * Keep this file in sync with:
 *   - public/shared-header.js
 *   - _mirror/shared-header.js
 *
 * Responsibilities:
 *   1. Sticky nav — pin .adoro-header-nav when its slot reaches the top, and
 *      reserve height via .adoro-header-nav-slot so content does not jump.
 *   2. Mobile menu — show/hide .adoro-header-menu at ≤1199px; update toggle
 *      aria-expanded / label text.
 *   3. About dropdown — close <details> on outside click or Escape.
 *   4. Current page — set aria-current="page" on the matching menu link.
 */
(() => {
  const header = document.querySelector(".adoro-header");
  if (!header) return;

  const toggle = header.querySelector(".adoro-header-toggle");
  const menu = header.querySelector(".adoro-header-menu");
  const nav = header.querySelector(".adoro-header-nav");
  const about = header.querySelector("details");
  const mobile = window.matchMedia("(max-width: 1199px)");

  // --------------------------------------------------------------------------
  // Sticky navigation
  // --------------------------------------------------------------------------

  // Keep the menu's space in the page when it attaches to the viewport.
  const navSlot = document.createElement("div");
  navSlot.className = "adoro-header-nav-slot";
  nav.before(navSlot);
  navSlot.append(nav);

  const syncSticky = () => {
    const sticky = navSlot.getBoundingClientRect().top <= 0;

    // Freeze the original footprint while fixed: opening the mobile menu
    // must not push the section being read down the page.
    if (!nav.classList.contains("is-sticky")) {
      navSlot.style.height = `${nav.getBoundingClientRect().height}px`;
    }

    nav.classList.toggle("is-sticky", sticky);

    if (!sticky) {
      navSlot.style.height = `${nav.getBoundingClientRect().height}px`;
    }

    const bar = nav.querySelector(".adoro-header-brand, .adoro-header-brand-name");
    if (bar) {
      document.documentElement.style.setProperty(
        "--adoro-nav-height",
        `${bar.getBoundingClientRect().height + 16}px`
      );
    }
  };

  let scrollFrame = 0;
  window.addEventListener(
    "scroll",
    () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        syncSticky();
      });
    },
    { passive: true }
  );

  window.addEventListener("resize", () => {
    nav.classList.remove("is-sticky");
    syncSticky();
  });

  new ResizeObserver(syncSticky).observe(nav);
  syncSticky();

  // --------------------------------------------------------------------------
  // Mobile menu open / close
  // --------------------------------------------------------------------------

  const setMenuExpanded = (expanded) => {
    menu.hidden = !expanded;
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute(
      "aria-label",
      expanded ? "Close navigation menu" : "Open navigation menu"
    );
    toggle.querySelector(".adoro-header-toggle-label").textContent = expanded
      ? "Close"
      : "Menu";
    syncSticky();
  };

  const syncMenu = () => {
    toggle.hidden = !mobile.matches;
    // Desktop: always show the menu. Compact: start closed.
    setMenuExpanded(!mobile.matches);
  };

  syncMenu();
  mobile.addEventListener("change", syncMenu);

  toggle.addEventListener("click", () => {
    setMenuExpanded(menu.hidden);
  });

  // Close the panel after choosing a link on compact layouts.
  menu.addEventListener("click", (event) => {
    if (mobile.matches && event.target.closest("a")) {
      setMenuExpanded(false);
    }
  });

  // --------------------------------------------------------------------------
  // About dropdown + Escape
  // --------------------------------------------------------------------------

  document.addEventListener("click", (event) => {
    if (about && !about.contains(event.target)) {
      about.open = false;
    }
  });

  header.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    if (about?.open) {
      about.open = false;
      about.querySelector("summary")?.focus();
      return;
    }

    if (mobile.matches && !menu.hidden) {
      setMenuExpanded(false);
      toggle.focus();
    }
  });

  // --------------------------------------------------------------------------
  // Current page highlight
  // --------------------------------------------------------------------------

  const path =
    location.pathname === "/"
      ? "/index.php"
      : location.pathname.replace(/\/$/, "");

  header.querySelectorAll(".adoro-header-menu a").forEach((link) => {
    const href = link.getAttribute("href");
    const normalizedHref = href.replace(/\/$/, "");
    const isHomeAlias =
      path === "/home.php" && normalizedHref === "/index.php";
    const isCollegeSection =
      path.startsWith("/adorocollege/") &&
      normalizedHref === "/adorocollege/index.php";

    if (
      normalizedHref === path ||
      isHomeAlias ||
      isCollegeSection
    ) {
      link.setAttribute("aria-current", "page");
    }
  });
})();
