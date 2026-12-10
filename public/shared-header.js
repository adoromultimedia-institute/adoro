(() => {
  const header = document.querySelector('.adoro-header');
  if (!header) return;
  const toggle = header.querySelector('.adoro-header-toggle');
  const menu = header.querySelector('.adoro-header-menu');
  const nav = header.querySelector('.adoro-header-nav');
  // Keep the menu's space in the page when it attaches to the viewport.
  const navSlot = document.createElement('div');
  navSlot.className = 'adoro-header-nav-slot';
  nav.before(navSlot);
  navSlot.append(nav);
  const syncSticky = () => {
    const sticky = navSlot.getBoundingClientRect().top <= 0;
    // Freeze the original footprint while fixed: opening the mobile menu
    // must not push the section being read down the page.
    if (!nav.classList.contains('is-sticky')) {
      navSlot.style.height = `${nav.getBoundingClientRect().height}px`;
    }
    nav.classList.toggle('is-sticky', sticky);
    if (!sticky) navSlot.style.height = `${nav.getBoundingClientRect().height}px`;
    const bar = nav.querySelector('.adoro-header-brand, .adoro-header-brand-name');
    if (bar) {
      document.documentElement.style.setProperty('--adoro-nav-height', `${bar.getBoundingClientRect().height + 16}px`);
    }
  };
  let scrollFrame = 0;
  window.addEventListener('scroll', () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      syncSticky();
    });
  }, { passive: true });
  window.addEventListener('resize', () => {
    nav.classList.remove('is-sticky');
    syncSticky();
  });
  new ResizeObserver(syncSticky).observe(nav);
  syncSticky();
  const mobile = window.matchMedia('(max-width: 1199px)');
  const syncMenu = () => {
    toggle.hidden = !mobile.matches;
    // A resized desktop menu must never remain hidden, while compact layouts
    // start closed so the header stays concise and usable at any width.
    menu.hidden = mobile.matches;
    const expanded = !menu.hidden;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Close navigation menu' : 'Open navigation menu');
    toggle.querySelector('.adoro-header-toggle-label').textContent = expanded ? 'Close' : 'Menu';
    syncSticky();
  };
  syncMenu();
  mobile.addEventListener('change', syncMenu);
  toggle.addEventListener('click', () => {
    menu.hidden = !menu.hidden;
    const expanded = !menu.hidden;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Close navigation menu' : 'Open navigation menu');
    toggle.querySelector('.adoro-header-toggle-label').textContent = expanded ? 'Close' : 'Menu';
    syncSticky();
  });
  menu.addEventListener('click', event => {
    if (mobile.matches && event.target.closest('a')) {
      menu.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open navigation menu');
      toggle.querySelector('.adoro-header-toggle-label').textContent = 'Menu';
      syncSticky();
    }
  });
  const about = header.querySelector('details');
  document.addEventListener('click', event => {
    if (!about.contains(event.target)) about.open = false;
  });
  header.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (about.open) {
      about.open = false;
      about.querySelector('summary').focus();
    } else if (mobile.matches && !menu.hidden) {
      menu.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open navigation menu');
      toggle.querySelector('.adoro-header-toggle-label').textContent = 'Menu';
      toggle.focus();
    }
  });
  const path = location.pathname === '/' ? '/index.php' : location.pathname.replace(/\/$/, '');
  header.querySelectorAll('.adoro-header-menu a').forEach(link => {
    const href = link.getAttribute('href');
    const normalizedHref = href.replace(/\/$/, '');
    if (normalizedHref === path || (path === '/home.php' && normalizedHref === '/index.php') || (path.startsWith('/adorocollege/') && normalizedHref === '/adorocollege/index.php')) {
      link.setAttribute('aria-current', 'page');
    }
  });
})();
