'use strict';

/**
 * Adoro College of Multimedia — Interactive Engine
 * Responsive course filters, scroll animations, stat counters,
 * interactive poster modal, lightbox, and enquiry email preparation.
 */

// Course Catalogue Data (Authentic from 2026-27 Admissions Poster)
const courses = [
  {
    id: 'mba-media',
    award: 'MBA',
    title: 'Media Management',
    duration: '2 years',
    description: 'Strategic media planning, creative leadership, film production operations and digital broadcast management.',
    type: 'degree',
    image: '/offer/assets/course-media-mgmt.jpg',
    tags: ['Media Production', 'Leadership', 'Broadcast Strategy']
  },
  {
    id: 'mme',
    award: 'MME',
    title: 'Master in Multimedia Engineering',
    duration: '1.5 years',
    description: 'Advanced technical multimedia workflows, immersive environments, interactive digital pipelines and studio tech.',
    type: 'degree',
    image: '/offer/assets/campus-studio.jpg',
    tags: ['Multimedia Systems', 'Virtual Production', 'Creative Tech']
  },
  {
    id: 'msc-anim-vfx',
    award: 'M.Sc',
    title: 'Animation & Visual Effects',
    duration: '2 years',
    description: 'High-end CGI, VFX compositing, digital dynamics, matchmoving, green screen production and cinematic storytelling.',
    type: 'degree',
    image: '/offer/assets/course-vfx.jpg',
    tags: ['VFX Compositing', 'CGI Lighting', 'Cinematic Rendering']
  },
  {
    id: 'bsc-anim',
    award: 'B.Sc',
    title: 'Animation',
    duration: '3 years',
    description: 'Comprehensive 3D character design, anatomy, rigging, texturing, keyframe animation and game-ready asset creation.',
    type: 'degree',
    image: '/offer/assets/course-animation.jpg',
    tags: ['3D Modeling', 'Character Rigging', 'Maya & Blender']
  },
  {
    id: 'bsc-viscom',
    award: 'B.Sc',
    title: 'Visual Communication',
    duration: '3 years',
    description: 'Visual language, graphic design, cinematography, digital photography, television production and art direction.',
    type: 'degree',
    image: '/offer/assets/course-graphic-design.jpg',
    tags: ['Cinematography', 'Graphic Arts', 'Advertising & Design']
  },
  {
    id: 'dip-multimedia',
    award: 'Diploma',
    title: 'Multimedia Engineering',
    duration: '1 year',
    description: 'Foundational creative technical skills in audio-video editing, 2D/3D graphics, web basics and studio production.',
    type: 'degree',
    image: '/offer/assets/studio-lab.jpg',
    tags: ['Core Multimedia', 'Studio Labs', 'Creative Software']
  },
  {
    id: 'ai-graphic-design',
    award: 'AI SKILL',
    title: 'AI Graphic Designing',
    duration: 'Short-term & Skill',
    description: 'Master industry design standards augmented by cutting-edge generative AI workflows, brand design and vector styling.',
    type: 'skill',
    image: '/offer/assets/course-graphic-design.jpg',
    tags: ['Generative Design', 'Photoshop & Illustrator', 'Brand Systems']
  },
  {
    id: 'ai-video-editing',
    award: 'AI SKILL',
    title: 'AI Video Editing',
    duration: 'Short-term & Skill',
    description: 'Cinematic color grading, pacing, audio mixing, AI-assisted transcription, smart masking and commercial editing.',
    type: 'skill',
    image: '/offer/assets/course-video-editing.jpg',
    tags: ['Premiere Pro', 'DaVinci Resolve', 'AI Audio & Color']
  },
  {
    id: 'digital-marketing',
    award: 'SKILL',
    title: 'Digital Marketing',
    duration: 'Short-term & Skill',
    description: 'Multi-channel brand growth, performance ads, social media storytelling, SEO, content creation and analytics.',
    type: 'skill',
    image: '/offer/assets/course-media-mgmt.jpg',
    tags: ['Social Strategy', 'SEO & SEM', 'Campaign ROI']
  },
  {
    id: 'fullstack-dev',
    award: 'SKILL',
    title: 'Full Stack Development',
    duration: 'Short-term & Skill',
    description: 'Modern front-end engineering, interactive creative web applications, backend APIs, databases and cloud deployment.',
    type: 'skill',
    image: '/offer/assets/course-fullstack.jpg',
    tags: ['React & Node', 'Modern Web', 'Responsive UI']
  },
  {
    id: 'ui-ux-design',
    award: 'SKILL',
    title: 'UI / UX Design',
    duration: 'Short-term & Skill',
    description: 'User empathy, design thinking, mobile & web design systems, high-fidelity Figma prototyping and user testing.',
    type: 'skill',
    image: '/offer/assets/course-uiux.jpg',
    tags: ['Figma Prototyping', 'Design Systems', 'User Research']
  },
  {
    id: 'motion-graphics',
    award: 'SKILL',
    title: 'Animation & Motion Graphics',
    duration: 'Short-term & Skill',
    description: 'Dynamic kinetic typography, broadcast package motion, logo stings, 2D character animation and After Effects wizardry.',
    type: 'skill',
    image: '/offer/assets/course-animation.jpg',
    tags: ['After Effects', 'Kinetic Type', 'Broadcast Motion']
  }
];

// Programmes on offer — the only choices in the enquiry popup's "Choose Your Programme" step
const offerProgrammes = [
  { name: 'AI GRAPHIC DESIGNING', badge: 'AI SKILL', courseId: 'ai-graphic-design' },
  { name: 'AI VIDEO EDITING', badge: 'AI SKILL', courseId: 'ai-video-editing' },
  { name: 'AI DIGITAL MARKETING', badge: 'AI SKILL', courseId: 'digital-marketing' },
  { name: 'FULL STACK DEVELOPMENT', badge: 'SKILL', courseId: 'fullstack-dev' },
  { name: 'UI/UX DESIGNING', badge: 'SKILL', courseId: 'ui-ux-design' },
  { name: '2D & 3D ANIMATION', badge: 'SKILL', courseId: 'motion-graphics' },
  { name: 'ARCHITECTURE DESIGNING', badge: 'SKILL', courseId: null },
  { name: 'AI GAME DESIGNING', badge: 'SKILL', courseId: null },
  { name: 'JEWELRY DESIGNING', badge: 'SKILL', courseId: null }
];

// Initialize UI Elements
document.addEventListener('DOMContentLoaded', () => {
  const grid = document.querySelector('#course-grid');
  const leadDialog = document.querySelector('#lead-dialog');
  const courseOptions = document.querySelector('#course-options');
  const courseInput = document.querySelector('#course-input');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Render Course Browser: sticky course list (left) + stacking cards (right)
  const courseIndex = document.querySelector('#course-index');

  courses.forEach((course, index) => {
    const fullName = course.type === 'degree' ? `${course.award} — ${course.title}` : course.title;
    const listName = course.type === 'degree' ? `${course.award} ${course.title}` : course.title;
    const anchor = `course-${course.id}`;

    const item = document.createElement('div');
    item.className = 'course-stack-item';
    item.id = anchor;
    item.dataset.type = course.type;
    item.innerHTML = `
      <article class="course-card">
        <div class="course-card-media">
          <img src="${course.image}" alt="${course.title} course preview" loading="lazy" width="400" height="500">
          <span class="course-badge ${course.type}">${course.award}</span>
        </div>
        <div class="course-card-body">
          <div class="course-card-meta">
            <span class="course-num">${String(index + 1).padStart(2, '0')}</span>
            <span class="course-duration">⏱ ${course.duration}</span>
          </div>
          <h3>${listName}</h3>
          <p>${course.description}</p>
          <div class="course-tags">
            ${course.tags.map(tag => `<span>${tag}</span>`).join('')}
          </div>
          <div class="course-card-footer">
            <button type="button" class="course-learn" aria-label="Learn more and enquire about ${fullName}">
              Learn More <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </article>
    `;

    // Learn More opens the enquiry popup, preselecting the matching offer programme when there is one
    const offer = offerProgrammes.find(o => o.courseId === course.id);
    item.querySelector('.course-learn').addEventListener('click', () => openLead(offer ? offer.name : ''));
    grid.appendChild(item);

    const link = document.createElement('a');
    link.className = 'course-index-link';
    link.href = `#${anchor}`;
    link.dataset.target = anchor;
    link.dataset.type = course.type;
    link.innerHTML = `<span>${listName}</span><i aria-hidden="true">→</i>`;
    link.addEventListener('click', e => {
      e.preventDefault();
      scrollToCourse(item);
    });
    courseIndex.appendChild(link);

  });

  offerProgrammes.forEach(offer => {
    const course = courses.find(c => c.id === offer.courseId);
    addCourseOption(offer.name, offer.badge, course ? course.duration : 'Short-term & Skill');
  });

  const stackItems = [...grid.querySelectorAll('.course-stack-item')];
  const indexLinks = [...courseIndex.querySelectorAll('.course-index-link')];
  const siteHeader = document.querySelector('header');

  // Cards stick just below the sticky header
  function stickTop() {
    const first = stackItems.find(el => !el.hidden) || stackItems[0];
    return parseFloat(getComputedStyle(first).top) || (siteHeader ? siteHeader.offsetHeight : 0) + 32;
  }
  function syncHeaderHeight() {
    document.documentElement.style.setProperty('--header-h', `${siteHeader ? siteHeader.offsetHeight : 0}px`);
  }
  syncHeaderHeight();
  if (siteHeader && 'ResizeObserver' in window) new ResizeObserver(syncHeaderHeight).observe(siteHeader);

  // Sticky items don't move in the layout, so their scroll target is the stack top plus the cards before them
  function scrollToCourse(item) {
    const gap = parseFloat(getComputedStyle(grid).rowGap) || 0;
    let offset = 0;
    for (const el of stackItems) {
      if (el === item) break;
      if (!el.hidden) offset += el.offsetHeight + gap;
    }
    const top = grid.getBoundingClientRect().top + window.scrollY + offset - stickTop() + 1;
    window.scrollTo({ top, behavior: prefersReducedMotion ? 'instant' : 'smooth' });
  }

  // Scroll-spy for the course list + gentle shrink of cards being covered by the next one
  let stackTicking = false;
  function updateCourseStack() {
    stackTicking = false;
    const visible = stackItems.filter(el => !el.hidden);
    if (!visible.length) return;
    const top = stickTop();
    let active = visible[0];
    visible.forEach((el, i) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= top + 4) active = el;
      const next = visible[i + 1];
      let cover = 0;
      if (next && !prefersReducedMotion && getComputedStyle(el).position === 'sticky') {
        cover = Math.min(Math.max(1 - (next.getBoundingClientRect().top - top) / rect.height, 0), 1);
      }
      el.style.setProperty('--cover', cover.toFixed(3));
    });
    indexLinks.forEach(link => {
      const on = link.dataset.target === active.id;
      if (on && !link.classList.contains('active')) {
        const list = courseIndex;
        const lt = link.offsetTop - list.offsetTop;
        if (lt < list.scrollTop || lt + link.offsetHeight > list.scrollTop + list.clientHeight) {
          list.scrollTo({ top: lt - list.clientHeight / 3, behavior: 'smooth' });
        }
      }
      link.classList.toggle('active', on);
      link.toggleAttribute('aria-current', on);
    });
  }
  const requestStackUpdate = () => {
    if (!stackTicking) {
      stackTicking = true;
      requestAnimationFrame(updateCourseStack);
    }
  };
  window.addEventListener('scroll', requestStackUpdate, { passive: true });
  window.addEventListener('resize', requestStackUpdate);

  // Phones: image on top, sized so each whole card fits on screen while stuck (falls back to normal scrolling if it can't)
  const phoneQuery = window.matchMedia('(max-width: 767px)');
  const svhProbe = document.createElement('div');
  svhProbe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
  document.body.appendChild(svhProbe);
  let lastFit = '';
  function fitCourseCards(force = false) {
    // Small-viewport height stays steady while mobile browser toolbars show/hide, so cards don't jump mid-scroll
    const viewH = svhProbe.offsetHeight || window.innerHeight;
    const key = `${window.innerWidth}x${viewH}`;
    if (!force && key === lastFit) return;
    lastFit = key;
    grid.classList.remove('is-static', 'is-compact');
    stackItems.forEach(el => el.style.removeProperty('--img-h'));
    if (!phoneQuery.matches) return;
    const ctaBar = document.querySelector('.sticky-cta');
    const barH = ctaBar && getComputedStyle(ctaBar).display !== 'none' ? ctaBar.offsetHeight : 0;
    const avail = viewH - stickTop() - barH - 12;
    // One image height for every card: the tallest text block decides how much room is left
    const sizeImages = () => {
      const visible = stackItems.filter(el => !el.hidden);
      const rest = Math.max(...visible.map(el => el.offsetHeight - el.querySelector('.course-card-media').offsetHeight));
      const imgH = Math.min(400, Math.floor(avail - rest));
      visible.forEach(el => el.style.setProperty('--img-h', `${Math.max(imgH, 150)}px`));
      return imgH >= 150;
    };
    // Full card first; then a compact card (no tags, shorter description); otherwise scroll normally
    if (sizeImages()) return;
    grid.classList.add('is-compact');
    if (!sizeImages()) grid.classList.add('is-static');
  }
  fitCourseCards();
  window.addEventListener('resize', () => fitCourseCards());
  updateCourseStack();

  // Course Filtering
  const filterButtons = document.querySelectorAll('.filter-btn');
  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      filterButtons.forEach(b => {
        const isActive = b === button;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-pressed', String(isActive));
      });

      const filter = button.dataset.filter;
      stackItems.forEach((item, i) => {
        const match = filter === 'all' || item.dataset.type === filter;
        item.hidden = !match;
        indexLinks[i].hidden = !match;
      });
      fitCourseCards(true);
      requestStackUpdate();
    });
  });

  // Mobile Navigation Toggle
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#navigation');

  function closeMenu() {
    nav.classList.remove('open');
    menuToggle.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      menuToggle.classList.toggle('open', isOpen);
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        closeMenu();
        menuToggle.focus();
      }
    });
  }

  // Header Scroll Shadow
  const header = document.querySelector('header');
  window.addEventListener('scroll', () => {
    if (header) {
      header.classList.toggle('scrolled', window.scrollY > 20);
    }
  }, { passive: true });

  // Scroll Reveal Animations via IntersectionObserver
  const animatedElements = document.querySelectorAll('[data-animate]');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animated');
          obs.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '0px 0px -40px 0px',
      threshold: 0.1
    });

    animatedElements.forEach(el => observer.observe(el));
  } else {
    animatedElements.forEach(el => el.classList.add('animated'));
  }

  // Animated Numbers Counter
  const statsSection = document.querySelector('#stats-section');
  const statNumbers = document.querySelectorAll('.stat-number');
  let counted = false;

  function countUp(el) {
    const target = parseInt(el.getAttribute('data-target'), 10);
    const suffix = el.getAttribute('data-suffix') || '';
    const duration = 1800;
    const start = 0;
    const startTime = performance.now();

    function update(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out quad
      const current = Math.floor(start + (target - start) * (1 - (1 - progress) * (1 - progress)));
      el.textContent = current.toLocaleString() + suffix;

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        el.textContent = target.toLocaleString() + suffix;
      }
    }

    requestAnimationFrame(update);
  }

  if (statsSection && 'IntersectionObserver' in window && !prefersReducedMotion) {
    const statsObserver = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !counted) {
        counted = true;
        statNumbers.forEach(num => countUp(num));
        statsObserver.disconnect();
      }
    }, { threshold: 0.3 });

    statsObserver.observe(statsSection);
  } else {
    statNumbers.forEach(num => {
      num.textContent = (num.getAttribute('data-target') || '0') + (num.getAttribute('data-suffix') || '');
    });
  }

  // Interactive 3D Perspective Tilt on Mouse Movement
  const heroCard = document.querySelector('.hero-art-card');
  if (heroCard && !prefersReducedMotion && window.matchMedia('(min-width: 992px)').matches) {
    heroCard.addEventListener('mousemove', e => {
      const rect = heroCard.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      const rotateX = -(y / rect.height) * 10;
      const rotateY = (x / rect.width) * 10;
      heroCard.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
    });

    heroCard.addEventListener('mouseleave', () => {
      heroCard.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    });
  }

  // Admissions Poster Dialog Modal
  const posterDialog = document.querySelector('#poster-dialog');
  const posterButtons = document.querySelectorAll('.poster-open');

  if (posterDialog) {
    posterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        posterDialog.showModal();
      });
    });

    const closeBtn = posterDialog.querySelector('.close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => posterDialog.close());
    }

    posterDialog.addEventListener('click', e => {
      if (e.target === posterDialog) {
        posterDialog.close();
      }
    });
  }

  // Lightbox Modal for Student Work Showcase
  const lightboxDialog = document.querySelector('#lightbox-dialog');
  const showcaseCards = document.querySelectorAll('.showcase-card');

  if (lightboxDialog) {
    showcaseCards.forEach(card => {
      card.addEventListener('click', () => {
        const img = card.querySelector('img');
        const title = card.querySelector('h3')?.textContent || 'Showcase Artwork';
        const category = card.querySelector('.category')?.textContent || 'Adoro Student Work';

        const lightboxImg = lightboxDialog.querySelector('.lightbox-image');
        const lightboxTitle = lightboxDialog.querySelector('.lightbox-title');
        const lightboxCat = lightboxDialog.querySelector('.lightbox-category');

        if (lightboxImg) lightboxImg.src = img.src;
        if (lightboxTitle) lightboxTitle.textContent = title;
        if (lightboxCat) lightboxCat.textContent = category;

        lightboxDialog.showModal();
      });
    });

    const lightboxClose = lightboxDialog.querySelector('.close-btn');
    if (lightboxClose) {
      lightboxClose.addEventListener('click', () => lightboxDialog.close());
    }

    lightboxDialog.addEventListener('click', e => {
      if (e.target === lightboxDialog) {
        lightboxDialog.close();
      }
    });
  }

  // Scroll to Top with Circular Progress Indicator
  const scrollTopBtn = document.querySelector('#scroll-top-btn');
  const scrollCircle = document.querySelector('#scroll-progress-circle');

  if (scrollTopBtn && scrollCircle) {
    const circumference = 2 * Math.PI * 24; // r=24 approx 150.8
    scrollCircle.style.strokeDasharray = `${circumference}`;

    window.addEventListener('scroll', () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? scrollY / docHeight : 0;
      const offset = circumference - (progress * circumference);
      scrollCircle.style.strokeDashoffset = `${offset}`;

      if (scrollY > 300) {
        scrollTopBtn.classList.add('visible');
      } else {
        scrollTopBtn.classList.remove('visible');
      }
    }, { passive: true });

    scrollTopBtn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'instant' : 'smooth'
      });
    });
  }

  // Toast Notification System
  function showToast(message) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.innerHTML = `<span>✓</span> <span>${message}</span>`;
    toast.classList.add('active');
    setTimeout(() => {
      toast.classList.remove('active');
    }, 3200);
  }

  // Google Sheets via Apps Script web app (see apps-script/README.md). Empty = saving disabled.
  const SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwEw7-fbFA7rOy8qOJfgon5zwKZigSLmodJOb9rVWPtGgh1wb1KKuECpHMMgEXCIUE3Eg/exec';

  function saveToSheet() {
    if (!SHEET_ENDPOINT) return;
    const data = new FormData(form);
    const q = new URLSearchParams(location.search);
    const payload = new URLSearchParams({
      couponCode: coupon.code,
      couponValue: String(coupon.value),
      course: String(data.get('course') || ''),
      name: String(data.get('name') || '').trim(),
      phone: String(data.get('phone') || '').trim(),
      email: String(data.get('email') || '').trim(),
      slot: String(data.get('slot') || ''),
      goal: String(data.get('goal') || ''),
      message: String(data.get('message') || '').trim(),
      pageUrl: location.href,
      referrer: document.referrer,
      utm_source: q.get('utm_source') || '',
      utm_medium: q.get('utm_medium') || '',
      utm_campaign: q.get('utm_campaign') || '',
      userAgent: navigator.userAgent,
      screen: `${screen.width}x${screen.height}`,
      language: navigator.language,
      // Link that reopens the enquiry popup on this programme, and the link for the next window (WhatsApp pass)
      leadFormLink: `${location.origin}${location.pathname}?course=${encodeURIComponent(data.get('course') || '')}#enquire`,
      passLink: waLink.href
    });
    // no-cors: Apps Script sends no CORS headers; the request still reaches the sheet
    fetch(SHEET_ENDPOINT, { method: 'POST', mode: 'no-cors', body: payload, keepalive: true }).catch(() => {});
  }

  // Lead Form Popup (3-step: programme → details → confirm)
  const form = document.querySelector('#enquiry-form');
  const formStatus = document.querySelector('#form-status');
  const draftTextarea = document.querySelector('#draft');
  const emailLink = document.querySelector('#email-link');
  const waLink = document.querySelector('#whatsapp-link');
  const copyBtn = document.querySelector('#copy-btn');
  const courseError = document.querySelector('#course-error');
  const summary = document.querySelector('#lead-summary');
  let currentStep = 1;

  function addCourseOption(value, badge, meta) {
    const opt = document.createElement('button');
    opt.type = 'button';
    opt.className = 'lead-option';
    opt.setAttribute('role', 'radio');
    opt.setAttribute('aria-checked', 'false');
    opt.dataset.value = value;
    opt.innerHTML = `<small>${badge}</small><strong>${value}</strong><em>${meta}</em>`;
    opt.addEventListener('click', () => selectCourse(value));
    courseOptions.appendChild(opt);
  }

  function selectCourse(value) {
    courseInput.value = value;
    courseError.hidden = true;
    courseOptions.querySelectorAll('.lead-option').forEach(o => {
      o.setAttribute('aria-checked', String(o.dataset.value === value));
    });
  }

  function goToStep(n) {
    currentStep = n;
    form.querySelectorAll('.lead-step').forEach(s => { s.hidden = Number(s.dataset.step) !== n; });
    leadDialog.querySelectorAll('.lead-steps li').forEach(li => {
      const i = Number(li.dataset.step);
      li.classList.toggle('active', i === n);
      li.classList.toggle('done', i < n);
    });
    const focusTarget = form.querySelector(`.lead-step[data-step="${n}"] input:not([type=hidden]), .lead-step[data-step="${n}"] .lead-option[aria-checked="true"]`);
    if (focusTarget) focusTarget.focus({ preventScroll: true });
    leadDialog.scrollTop = 0;
    const sc = form.querySelector(`.lead-step[data-step="${n}"] .lead-scroll`);
    if (sc) sc.scrollTop = 0;
    const rc = document.querySelector('#reserve-course');
    if (rc) rc.textContent = courseInput.value;
    couponChip.hidden = !(coupon && coupon.revealed) || n === 3;
  }

  function openLead(course) {
    if (!leadDialog) return;
    if (course) selectCourse(course);
    if (!leadDialog.open) {
      leadDialog.showModal();
      history.replaceState(null, '', `${location.pathname}${location.search}#enquire`);
    }
    ensureCoupon();
    if (!coupon.revealed) {
      showReveal(course ? 2 : 1);
      return;
    }
    leadDialog.classList.remove('is-reveal');
    goToStep(course ? 2 : 1);
  }

  // Surprise coupon: random ₹7,200–₹12,000 (₹100 steps), kept for this browser session and revealed before the form
  const COUPON_MIN = 7200;
  const COUPON_MAX = 12000;
  const COUPON_STEP = 100;
  const isValidCouponValue = v => Number.isInteger(v) && v >= COUPON_MIN && v <= COUPON_MAX && v % COUPON_STEP === 0;
  const COUPON_KEY = 'adoroCoupon';
  const couponChip = document.querySelector('#coupon-chip');
  let coupon = null;
  try { coupon = JSON.parse(sessionStorage.getItem(COUPON_KEY)); } catch { coupon = null; }

  function generateCoupon() {
    const rand = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const part = () => Array.from({ length: 4 }, () => chars[rand(chars.length)]).join('');
    const steps = (COUPON_MAX - COUPON_MIN) / COUPON_STEP + 1;
    return { value: COUPON_MIN + rand(steps) * COUPON_STEP, code: `ADORO-${part()}-${part()}`, revealed: false };
  }

  function saveCoupon() {
    try { sessionStorage.setItem(COUPON_KEY, JSON.stringify(coupon)); } catch { /* storage unavailable */ }
  }

  function ensureCoupon() {
    if (!coupon || !coupon.code || !isValidCouponValue(coupon.value)) {
      coupon = generateCoupon();
      saveCoupon();
    }
    updateCouponUI();
    return coupon;
  }

  const rupees = n => '₹' + n.toLocaleString('en-IN');

  function updateCouponUI() {
    document.querySelectorAll('.coupon-amt').forEach(el => { el.textContent = rupees(coupon.value); });
    document.querySelectorAll('.coupon-code-inline').forEach(el => { el.textContent = coupon.code; });
    document.querySelector('#reveal-code').textContent = coupon.code;
  }

  // Scratch-off canvas over a prize card; returns a function that reveals it instantly
  function initScratch(wrap, canvas, onReveal) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width = wrap.clientWidth;
    const h = canvas.height = wrap.clientHeight;
    canvas.classList.remove('done');
    wrap.classList.remove('revealed');
    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c9a227');
    g.addColorStop(0.45, '#f6e27a');
    g.addColorStop(0.55, '#fff4b8');
    g.addColorStop(1, '#b8860b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 10;
    for (let x = -h; x < w + h; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(120, 72, 0, 0.9)';
    ctx.textAlign = 'center';
    ctx.font = '900 22px Inter, sans-serif';
    ctx.fillText('🎁  SCRATCH HERE  🎁', w / 2, h / 2);
    ctx.font = '700 13px Inter, sans-serif';
    ctx.fillText('to reveal your surprise coupon', w / 2, h / 2 + 24);

    ctx.globalCompositeOperation = 'destination-out';
    let drawing = false;
    let last = null;
    let checks = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      canvas.classList.add('done');
      wrap.classList.add('revealed');
      onReveal();
    };
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 48;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Strokes from the previous pointer position so fast swipes clear a continuous path
    const scratch = e => {
      const r = canvas.getBoundingClientRect();
      const p = { x: e.clientX - r.left, y: e.clientY - r.top };
      ctx.beginPath();
      ctx.moveTo((last || p).x, (last || p).y);
      ctx.lineTo(p.x + 0.01, p.y);
      ctx.stroke();
      last = p;
      if (++checks % 6 === 0) checkCleared();
    };
    function checkCleared() {
      const px = ctx.getImageData(0, 0, w, h).data;
      let clear = 0;
      for (let i = 3; i < px.length; i += 64) if (px[i] === 0) clear++;
      if (clear / (px.length / 64) > 0.4) finish();
    }
    canvas.onpointerdown = e => { drawing = true; last = null; canvas.setPointerCapture(e.pointerId); scratch(e); };
    canvas.onpointermove = e => { if (drawing) scratch(e); };
    canvas.onpointerup = canvas.onpointercancel = () => { drawing = false; last = null; checkCleared(); };
    return finish;
  }

  // Confetti burst drawn on a canvas layered over the popup
  const confettiCanvas = document.querySelector('#confetti-canvas');
  let confettiFrame = 0;

  function burstConfetti({ count = 170, originY = 0.42, spread = 1 } = {}) {
    if (prefersReducedMotion || !confettiCanvas) return;
    const ctx = confettiCanvas.getContext('2d');
    const w = leadDialog.clientWidth;
    const h = leadDialog.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = w * dpr;
    confettiCanvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#ed2028', '#ffda4a', '#f97316', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'];
    const pieces = [];
    const add = (x, y, angle, speed) => pieces.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 7,
      color: colors[pieces.length % colors.length],
      rot: Math.random() * 360,
      vr: (Math.random() - 0.5) * 18,
      round: Math.random() < 0.3
    });
    for (let i = 0; i < count; i++) {
      add(w / 2, h * originY, Math.random() * Math.PI * 2, (3 + Math.random() * 10) * spread);
    }
    for (let i = 0; i < count / 4; i++) {
      add(0, h * 0.85, -Math.PI / 2.6 + (Math.random() - 0.5) * 0.5, 9 + Math.random() * 8);
      add(w, h * 0.85, -Math.PI + Math.PI / 2.6 + (Math.random() - 0.5) * 0.5, 9 + Math.random() * 8);
    }
    const total = 190;
    let frame = 0;
    cancelAnimationFrame(confettiFrame);
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      frame++;
      const alpha = Math.min(1, (total - frame) / 40);
      pieces.forEach(p => {
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.3;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot * Math.PI / 180);
        ctx.fillStyle = p.color;
        if (p.round) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        }
        ctx.restore();
      });
      if (frame < total) confettiFrame = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, w, h);
    };
    tick();
  }

  // Counts the rupee amount up from zero
  function countUpRupees(el, target, duration = 1300) {
    if (prefersReducedMotion) {
      el.textContent = rupees(target);
      return;
    }
    const start = performance.now();
    const step = now => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = rupees(Math.round((target * eased) / 50) * 50);
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = rupees(target);
    };
    requestAnimationFrame(step);
    // Animation frames pause in background tabs; make sure the final amount still lands
    setTimeout(() => { el.textContent = rupees(target); }, duration + 150);
  }

  // Reveal stage
  const revealSection = document.querySelector('#lead-reveal');
  const revealWrap = document.querySelector('#reveal-wrap');
  const revealCanvas = document.querySelector('#reveal-canvas');
  const revealAmount = document.querySelector('#reveal-amount');
  const revealTap = document.querySelector('#reveal-tap');
  const revealClaim = document.querySelector('#reveal-claim');
  let revealNext = 1;
  let revealNow = () => {};

  function showReveal(next) {
    revealNext = next;
    leadDialog.classList.add('is-reveal');
    revealSection.classList.remove('is-revealed');
    revealAmount.textContent = rupees(0);
    revealTap.hidden = false;
    revealClaim.hidden = true;
    revealNow = initScratch(revealWrap, revealCanvas, celebrateReveal);
  }

  function celebrateReveal() {
    coupon.revealed = true;
    saveCoupon();
    updateCouponUI();
    revealSection.classList.add('is-revealed');
    revealTap.hidden = true;
    countUpRupees(revealAmount, coupon.value);
    burstConfetti();
    setTimeout(() => {
      revealClaim.hidden = false;
      revealClaim.focus({ preventScroll: true });
    }, prefersReducedMotion ? 0 : 1100);
  }

  function showPassCoupon() {
    document.querySelector('#coupon-value').textContent = rupees(coupon.value);
    document.querySelector('#pass-total').textContent = rupees(coupon.value);
    formStatus.textContent = `Congratulations! Your ${rupees(coupon.value)} course-fee coupon is reserved. Send it on WhatsApp to activate your pass.`;
  }

  function buildDraft() {
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const email = String(data.get('email') || '').trim();
    const course = String(data.get('course') || '').trim();
    const slot = String(data.get('slot') || '').trim();
    const goal = String(data.get('goal') || '').trim();
    const message = String(data.get('message') || '').trim();

    ensureCoupon();
    document.querySelector('#coupon-value').textContent = rupees(coupon.value);
    document.querySelector('#pass-id').textContent = coupon.code;
    document.querySelector('#pass-course').textContent = course;

    const emailSubject = `Admissions Enquiry 2026–27 — ${course} — Coupon ${coupon.code}`;
    const emailBody = [
      `Dear Adoro Admissions Team,`,
      ``,
      `I would like to receive comprehensive information regarding admissions for the 2026–2027 academic intake.`,
      ``,
      `--- CANDIDATE DETAILS ---`,
      `Name: ${name}`,
      `Phone (WhatsApp): ${phone}`,
      `Email: ${email}`,
      `Selected Programme: ${course}`,
      `Preferred Batch: ${slot}`,
      `Primary Goal: ${goal}`,
      ``,
      `--- SURPRISE COUPON ---`,
      `Code: ${coupon.code}`,
      `Value: ${rupees(coupon.value)} off course fee`,
      ``,
      `--- ENQUIRY MESSAGE ---`,
      message || `Please share information on eligibility requirements, course fees, awarding university/institution recognition, syllabus details and the current admissions schedule.`,
      ``,
      `Thank you,`,
      `${name}`
    ].join('\n');

    draftTextarea.value = emailBody;
    waLink.href = `https://wa.me/919600488861?text=${encodeURIComponent(emailBody)}`;
    emailLink.href = `mailto:info@mutual-mediumorchid-ant-42.hostingersite.com?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;

    summary.innerHTML = '';
    [['Student Name', name], ['Contact Phone', phone], ['Preferred Batch', slot], ['Career Goal', goal], ['Campus', 'Gandhipuram, Coimbatore']].forEach(([k, v]) => {
      const row = document.createElement('div');
      row.className = 'pass-row';
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = k;
      dd.textContent = v;
      row.append(dt, dd);
      summary.append(row);
    });
  }

  if (form && leadDialog) {
    document.querySelectorAll('.lead-open').forEach(btn => {
      btn.addEventListener('click', () => {
        closeMenu();
        openLead(courseInput.value || '');
      });
    });

    leadDialog.querySelector('.lead-close').addEventListener('click', () => leadDialog.close());

    // Shareable link: <page>?course=<name>#enquire opens this popup directly
    const shareUrl = () => {
      const url = new URL(location.href);
      url.hash = 'enquire';
      url.search = courseInput.value ? `?course=${encodeURIComponent(courseInput.value)}` : '';
      return url.toString();
    };

    document.querySelector('#lead-share').addEventListener('click', async () => {
      const url = shareUrl();
      try {
        if (navigator.share) {
          await navigator.share({ title: document.title, text: 'Adoro College of Multimedia — admissions enquiry', url });
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
      try {
        await navigator.clipboard.writeText(url);
        showToast('Enquiry link copied! Share it anywhere.');
      } catch {
        showToast(url);
      }
    });

    // Closing the popup clears #enquire from the address bar; "Done" returns to the landing page top
    let goHome = false;
    leadDialog.addEventListener('close', () => {
      history.replaceState(null, '', location.pathname);
      if (goHome) {
        goHome = false;
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'instant' : 'smooth' });
      }
    });
    document.querySelector('#pass-done').addEventListener('click', () => { goHome = true; });

    const openFromUrl = () => {
      if (location.hash !== '#enquire' || leadDialog.open) return;
      const wanted = new URLSearchParams(location.search).get('course');
      const match = wanted && [...courseOptions.querySelectorAll('.lead-option')].find(o => o.dataset.value === wanted);
      openLead(match ? match.dataset.value : '');
    };
    window.addEventListener('hashchange', openFromUrl);
    openFromUrl();

    leadDialog.addEventListener('click', e => {
      if (e.target === leadDialog) leadDialog.close();
    });

    form.querySelector('[data-next]').addEventListener('click', () => {
      if (!courseInput.value) {
        courseError.hidden = false;
        return;
      }
      goToStep(2);
    });

    revealTap.addEventListener('click', () => revealNow());
    revealClaim.addEventListener('click', () => {
      leadDialog.classList.remove('is-reveal');
      goToStep(revealNext === 2 && courseInput.value ? 2 : 1);
    });
    document.querySelector('#pass-done').addEventListener('click', () => leadDialog.close());

    form.querySelectorAll('[data-back]').forEach(btn => {
      btn.addEventListener('click', () => goToStep(currentStep - 1));
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      if (!form.elements.name.value.trim()) {
        form.elements.name.setCustomValidity('Please enter your full name.');
        form.elements.name.reportValidity();
        return;
      }
      buildDraft();
      saveToSheet();
      goToStep(3);
      showPassCoupon();
      burstConfetti({ count: 110, originY: 0.18, spread: 0.85 });
    });

    form.elements.name.addEventListener('input', () => {
      form.elements.name.setCustomValidity('');
    });
  }

  // Copy Draft to Clipboard
  if (copyBtn && draftTextarea) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(`${coupon.code} — ${rupees(coupon.value)} off`);
        showToast('Coupon code copied!');
      } catch {
        showToast(`Your coupon code: ${coupon.code}`);
      }
    });
  }

  // Campus map tabs
  const mapTabs = document.querySelectorAll('.map-tab');
  mapTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      mapTabs.forEach(t => {
        const on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
    });
    tab.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const tabs = [...mapTabs];
      const next = tabs[(tabs.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.click();
      next.focus();
    });
  });

  // Lock page scroll while any popup is open
  const dialogs = document.querySelectorAll('dialog');
  const syncScrollLock = () => {
    document.documentElement.classList.toggle('modal-open', [...dialogs].some(d => d.open));
  };
  const lockObserver = new MutationObserver(syncScrollLock);
  dialogs.forEach(d => {
    lockObserver.observe(d, { attributes: true, attributeFilter: ['open'] });
    d.addEventListener('close', syncScrollLock);
  });
});
