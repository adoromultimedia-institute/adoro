(function () {
  'use strict';
  if (window.__adoroFloatLoaded) return;
  window.__adoroFloatLoaded = true;

  var config = Object.assign({
    phoneNumber: '+919600488861',
    whatsappNumber: '919600488861',
    whatsappText: 'Hello, I would like an enquiry about Adoro Multimedia.'
  }, window.ADORO_FLOAT_CONFIG || {}, window.ADORO_CHAT_CONFIG || {});

  var phone = String(config.phoneNumber || '').replace(/[^\d+]/g, '') || '+919600488861';
  var whatsapp = String(config.whatsappNumber || phone).replace(/\D/g, '') || '919600488861';
  var message = config.whatsappText || 'Hello, I would like an enquiry about Adoro Multimedia.';

  var wrap = document.createElement('div');
  wrap.className = 'adoro-float-actions';
  wrap.setAttribute('aria-label', 'Quick contact');

  var call = document.createElement('a');
  call.className = 'adoro-float-btn adoro-float-btn--call';
  call.href = 'tel:' + phone;
  call.setAttribute('aria-label', 'Call Adoro Multimedia');
  call.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1.1-.2 1.2.4 2.5.6 3.8.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.6.6 3.8.1.4 0 .8-.3 1.1L6.6 10.8z"/></svg>';

  var wa = document.createElement('a');
  wa.className = 'adoro-float-btn adoro-float-btn--whatsapp';
  wa.href = 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(message);
  wa.target = '_blank';
  wa.rel = 'noopener noreferrer';
  wa.setAttribute('aria-label', 'Chat on WhatsApp');
  wa.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.04 2C6.58 2 2.15 6.37 2.15 11.75c0 1.9.5 3.75 1.45 5.38L2 22l5.05-1.52a10.1 10.1 0 0 0 4.99 1.27h.01c5.46 0 9.89-4.37 9.89-9.75S17.5 2 12.04 2zm5.76 13.99c-.24.67-1.4 1.23-1.93 1.31-.5.07-1.12.1-1.81-.11-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.18-4.93-4.38-.14-.2-1.16-1.54-1.16-2.94 0-1.4.73-2.09.99-2.38.26-.29.57-.36.76-.36h.55c.18 0 .42-.07.66.5.24.58.82 2 .89 2.14.07.15.12.32.02.51-.1.2-.15.32-.3.49-.15.17-.31.38-.45.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.36 1.46.29.15.46.12.63-.07.17-.2.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.66.78 1.95.92.29.15.48.22.55.34.07.13.07.74-.17 1.41z"/></svg>';

  wrap.appendChild(call);
  wrap.appendChild(wa);
  document.body.appendChild(wrap);
})();
