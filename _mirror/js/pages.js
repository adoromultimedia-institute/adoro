/* Shared Progressive Enhancement for Inner Pages
   Handles scroll progress, reveal animations, accessible lightbox, and filter bars. */
(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-enabled');

  /* Scroll reading progress bar */
  const progressBar = document.querySelector('.al-scroll-progress-bar');
  if (progressBar) {
    let ticking = false;
    const sync = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(sync);
      }
    }, { passive: true });
    sync();
  }

  /* Scroll reveals */
  const reveals = [...document.querySelectorAll('.al-reveal')];
  if (reveals.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      reveals.forEach(el => el.classList.add('is-visible'));
    } else {
      const obs = new IntersectionObserver(
        entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.01, rootMargin: '0px 0px 40px 0px' }
      );
      reveals.forEach(el => obs.observe(el));
    }
  }

  /* Accessible Gallery Lightbox */
  const lightbox = document.getElementById('al-lightbox');
  const lbImg = document.getElementById('al-lightbox-img');
  const lbCat = document.getElementById('al-lightbox-cat');
  const lbTitle = document.getElementById('al-lightbox-title');
  const lbClose = document.getElementById('al-lightbox-close');
  const lbPrev = document.getElementById('al-lightbox-prev');
  const lbNext = document.getElementById('al-lightbox-next');

  const workCards = [...document.querySelectorAll('.ai-work-card')];
  if (lightbox && lbImg && workCards.length) {
    let currentIndex = 0;
    const visibleCards = () => workCards.filter(c => !c.hidden);

    const showAt = idx => {
      const list = visibleCards();
      if (!list.length) return;
      currentIndex = (idx + list.length) % list.length;
      const trigger = list[currentIndex].querySelector('.ai-work-trigger');
      if (!trigger) return;
      lbImg.src = trigger.dataset.fullSrc || '';
      lbImg.alt = trigger.dataset.workAlt || '';
      if (lbCat) lbCat.textContent = trigger.dataset.workLabel || '';
      if (lbTitle) lbTitle.textContent = trigger.dataset.workTitle || '';
    };

    workCards.forEach(card => {
      const trigger = card.querySelector('.ai-work-trigger');
      if (!trigger) return;
      trigger.addEventListener('click', () => {
        const idx = visibleCards().indexOf(card);
        showAt(idx >= 0 ? idx : 0);
        if (typeof lightbox.showModal === 'function') lightbox.showModal();
        else lightbox.setAttribute('open', '');
      });
    });

    lbPrev?.addEventListener('click', () => showAt(currentIndex - 1));
    lbNext?.addEventListener('click', () => showAt(currentIndex + 1));
    lbClose?.addEventListener('click', () => {
      if (typeof lightbox.close === 'function') lightbox.close();
      else lightbox.removeAttribute('open');
    });
    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) {
        if (typeof lightbox.close === 'function') lightbox.close();
        else lightbox.removeAttribute('open');
      }
    });
    lightbox.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') showAt(currentIndex - 1);
      if (e.key === 'ArrowRight') showAt(currentIndex + 1);
    });
  }
})();
