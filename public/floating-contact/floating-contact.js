(function () {
  "use strict";

  if (window.__ADORO_FLOAT_CONTACT_LOADED__) return;
  window.__ADORO_FLOAT_CONTACT_LOADED__ = true;

  var WHATSAPP_URL =
    "https://wa.me/919600488861?text=" +
    encodeURIComponent("Hi Adoro, I'd like to enquire about courses.");
  var CALL_URL = "tel:+919600488861";

  function el(tag, className, attrs) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (key === "text") node.textContent = attrs[key];
        else if (key === "html") node.innerHTML = attrs[key];
        else node.setAttribute(key, attrs[key]);
      });
    }
    return node;
  }

  function iconWhatsApp() {
    return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.15 6.4 2.15 11.84c0 1.99.58 3.84 1.58 5.42L2 22l4.9-1.6a9.86 9.86 0 0 0 5.14 1.42h.01c5.46 0 9.89-4.4 9.89-9.84C21.94 6.4 17.5 2 12.04 2Zm0 17.93h-.01a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3.07.98 1.02-2.98-.2-.31a8.06 8.06 0 0 1-1.24-4.31c0-4.47 3.66-8.1 8.16-8.1 2.18 0 4.23.84 5.77 2.37a8.04 8.04 0 0 1 2.39 5.74c-.01 4.47-3.67 8.1-8.19 8.1Zm4.47-6.05c-.24-.12-1.44-.71-1.66-.79-.22-.08-.39-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.52.06-.24-.12-1.02-.37-1.94-1.2-.72-.63-1.2-1.41-1.34-1.65-.14-.24-.02-.37.11-.49.11-.11.24-.28.36-.42.12-.14.16-.24.24-.4.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.81-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.42.06-.64.3-.22.24-.84.82-.84 2 0 1.18.86 2.32.98 2.48.12.16 1.69 2.58 4.1 3.62.57.25 1.02.4 1.37.51.58.18 1.1.16 1.52.1.46-.07 1.44-.59 1.64-1.16.2-.57.2-1.06.14-1.16-.06-.1-.22-.16-.46-.28Z"/></svg>';
  }

  function iconCall() {
    return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8.2 4.8c.3-.8 1.2-1.2 2-.9l1.5.5c.7.2 1.1.9.9 1.6l-.4 1.4c-.1.5-.5.9-1 1-.7.2-1.3.6-1.8 1.1-.8 1 0 2.6 1.1 3.7 1.1 1.1 2.7 1.9 3.7 1.1.5-.5.9-1.1 1.1-1.8.1-.5.5-.9 1-1l1.4-.4c.7-.2 1.4.2 1.6.9l.5 1.5c.3.8-.1 1.7-.9 2-1.7.6-3.7.5-5.6-.5-2.3-1.2-4.2-3.1-5.4-5.4-1-1.9-1.1-3.9-.5-5.6Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  }

  var root = el("div", null, {
    id: "adoro-float-contact",
    role: "navigation",
    "aria-label": "Quick contact",
  });

  var whatsapp = el("a", "adoro-float-btn adoro-float-btn--whatsapp", {
    href: WHATSAPP_URL,
    target: "_blank",
    rel: "noopener noreferrer",
    "aria-label": "Chat on WhatsApp",
  });
  whatsapp.innerHTML =
    '<span class="adoro-float-btn__icon" aria-hidden="true">' +
    iconWhatsApp() +
    '</span><span class="adoro-float-btn__label">WhatsApp<span class="adoro-float-btn__sub">Chat with us</span></span>';

  var call = el("a", "adoro-float-btn adoro-float-btn--call", {
    href: CALL_URL,
    "aria-label": "Call Adoro admissions",
  });
  call.innerHTML =
    '<span class="adoro-float-btn__icon" aria-hidden="true">' +
    iconCall() +
    '</span><span class="adoro-float-btn__label">Call<span class="adoro-float-btn__sub">96004 88861</span></span>';

  root.appendChild(whatsapp);
  root.appendChild(call);

  function mount() {
    if (!document.body) return;
    if (document.getElementById("adoro-float-contact")) return;
    document.body.appendChild(root);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})();
