/* Adoro Multimedia Landing Page Interactions
   Progressive enhancement for motion, filtering, counters, showreel & lightbox. */
(() => {
  const root = document.getElementById('main-content');
  if (!root) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-enabled');

  /* 1. Scroll progress bar */
  const progressBar = document.querySelector('.al-scroll-progress-bar');
  if (progressBar) {
    let ticking = false;
    const updateProgress = () => {
      ticking = false;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateProgress);
      }
    }, { passive: true });
    updateProgress();
  }

  /* 2. Scroll reveal animations */
  const reveals = [...root.querySelectorAll('.al-reveal')];
  if (reducedMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(el => el.classList.add('is-visible'));
  } else {
    const revealObs = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px 40px 0px' }
    );
    reveals.forEach(el => revealObs.observe(el));
  }

  /* 3. Interactive 3D tilt on Hero Workstation Card */
  const heroCard = root.querySelector('.al-hero-card');
  if (heroCard && !reducedMotion && window.matchMedia('(hover: hover)').matches) {
    heroCard.addEventListener('pointermove', e => {
      const rect = heroCard.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      heroCard.style.setProperty('--rx', `${(-py * 7).toFixed(2)}deg`);
      heroCard.style.setProperty('--ry', `${(px * 9).toFixed(2)}deg`);
    });
    heroCard.addEventListener('pointerleave', () => {
      heroCard.style.setProperty('--rx', '0deg');
      heroCard.style.setProperty('--ry', '0deg');
    });
  }

  /* 4. Hero Video Reel Toggle */
  const heroMedia = root.querySelector('.al-hero-media');
  const heroVideo = root.querySelector('.al-hero-video');
  const reelToggle = root.querySelector('.al-reel-toggle');
  if (heroMedia && heroVideo && reelToggle) {
    const setPlaying = playing => {
      heroMedia.classList.toggle('is-playing', playing);
      reelToggle.setAttribute('aria-pressed', String(playing));
      reelToggle.textContent = playing ? 'Show Studio Render' : 'Play Campus Reel';
      if (playing) {
        heroVideo.play().catch(() => {});
      } else {
        heroVideo.pause();
      }
    };
    // Start on the muted campus reel; the still studio render remains
    // available through the toggle for visitors who prefer it.
    setPlaying(true);
    reelToggle.addEventListener('click', () => {
      setPlaying(!heroMedia.classList.contains('is-playing'));
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && heroMedia.classList.contains('is-playing')) {
        heroVideo.pause();
      }
    });
  }

  /* 5. Course Pathway Filter */
  const courseFilters = [...root.querySelectorAll('[data-program-filter]')];
  const programCards = [...root.querySelectorAll('.al-program-card')];
  const programStatus = root.querySelector('#al-programs-status');
  if (courseFilters.length && programCards.length) {
    courseFilters.forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.programFilter;
        courseFilters.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        let visible = 0;
        programCards.forEach(card => {
          const tags = (card.dataset.programCategory || '').split(/\s+/);
          const show = cat === 'all' || tags.includes(cat);
          card.hidden = !show;
          if (show) visible += 1;
        });
        if (programStatus) {
          programStatus.textContent = `Showing ${visible} course ${visible === 1 ? 'pathway' : 'pathways'}.`;
        }
      });
    });
  }

  /* 6. Interactive 4-Step Studio Pipeline */
  const stepButtons = [...root.querySelectorAll('.al-step-btn')];
  if (stepButtons.length) {
    stepButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        stepButtons.forEach(item => {
          const active = item === btn;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });
      });
    });
  }

  /* 7. Animated Impact Counters */
  const counters = [...root.querySelectorAll('[data-count-to]')];
  const animateCounter = el => {
    const target = Number(el.dataset.countTo || 0);
    const suffix = el.dataset.countSuffix || '';
    if (reducedMotion || !target) {
      el.textContent = target.toLocaleString('en-IN') + suffix;
      return;
    }
    const duration = 1400;
    const start = performance.now();
    const step = now => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-IN') + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if (counters.length) {
    if (reducedMotion || !('IntersectionObserver' in window)) {
      counters.forEach(animateCounter);
    } else {
      const statObs = new IntersectionObserver(
        entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              animateCounter(entry.target);
              statObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      counters.forEach(c => statObs.observe(c));
    }
  }

  /* 8. Lazy YouTube Showreel Embed */
  const videoTrigger = root.querySelector('.al-video-play-btn');
  const videoPlayer = root.querySelector('.al-video-player');
  if (videoTrigger && videoPlayer) {
    videoTrigger.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube.com/embed/Wk6R1wPVW94?autoplay=1&rel=0';
      iframe.title = 'Adoro Institute of Multimedia student & studio showcase';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      videoPlayer.innerHTML = '';
      videoPlayer.appendChild(iframe);
    });
  }

  /* 9. Student Works Filter & Accessible Lightbox */
  const workFilters = [...root.querySelectorAll('[data-work-filter]')];
  const workCards = [...root.querySelectorAll('.al-work-card')];
  const workStatus = root.querySelector('#al-works-status');
  const lightbox = document.getElementById('al-lightbox');
  const lbImg = document.getElementById('al-lightbox-img');
  const lbCat = document.getElementById('al-lightbox-cat');
  const lbTitle = document.getElementById('al-lightbox-title');
  const lbClose = document.getElementById('al-lightbox-close');
  const lbPrev = document.getElementById('al-lightbox-prev');
  const lbNext = document.getElementById('al-lightbox-next');

  let activeFilter = 'all';
  let currentIndex = 0;

  const visibleWorks = () => workCards.filter(c => !c.hidden);

  if (workFilters.length && workCards.length) {
    workFilters.forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.workFilter;
        workFilters.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        let shown = 0;
        workCards.forEach(card => {
          const match = activeFilter === 'all' || card.dataset.workCategory === activeFilter;
          card.hidden = !match;
          if (match) shown += 1;
        });
        if (workStatus) {
          workStatus.textContent = `Showing ${shown} student showcase ${shown === 1 ? 'project' : 'projects'}.`;
        }
      });
    });
  }

  const renderLightbox = idx => {
    const list = visibleWorks();
    if (!list.length || !lbImg) return;
    currentIndex = (idx + list.length) % list.length;
    const card = list[currentIndex];
    const trigger = card.querySelector('.al-work-trigger');
    lbImg.src = trigger.dataset.fullSrc || '';
    lbImg.alt = trigger.dataset.workAlt || '';
    lbCat.textContent = trigger.dataset.workLabel || '';
    lbTitle.textContent = trigger.dataset.workTitle || '';
  };

  if (lightbox && lbImg) {
    workCards.forEach(card => {
      const trigger = card.querySelector('.al-work-trigger');
      if (!trigger) return;
      trigger.addEventListener('click', () => {
        const list = visibleWorks();
        const idx = list.indexOf(card);
        renderLightbox(idx >= 0 ? idx : 0);
        if (typeof lightbox.showModal === 'function') {
          lightbox.showModal();
        } else {
          lightbox.setAttribute('open', '');
        }
      });
    });

    lbPrev?.addEventListener('click', () => renderLightbox(currentIndex - 1));
    lbNext?.addEventListener('click', () => renderLightbox(currentIndex + 1));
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
      if (e.key === 'ArrowLeft') renderLightbox(currentIndex - 1);
      if (e.key === 'ArrowRight') renderLightbox(currentIndex + 1);
    });
  }
})();
