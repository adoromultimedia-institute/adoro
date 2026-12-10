/* Static-only behavior for forms that originally required PHP services. */
(() => {
  const show = (form, message) => {
    let note = form.querySelector('.static-form-notice');
    if (!note) {
      note = document.createElement('p');
      note.className = 'static-form-notice alert alert-info';
      note.setAttribute('role', 'status');
      note.style.cssText = 'margin:15px 0;padding:12px;line-height:1.6;clear:both;';
      form.append(note);
    }
    note.textContent = message;
  };
  function submit(form) {
    if (!form.reportValidity()) return;
    if (form.matches('[role="search"], .search_form_top')) {
      const query = new FormData(form).get('s')?.trim();
      if (!query) return;
      window.location.href = '/search.php?q=' + encodeURIComponent(query);
      return;
    }
    if (form.querySelector('[name="a"]')) {
      show(form, 'Certificate records are not available in this static copy. Please use the official institute website to verify a certificate.');
      return;
    }
    show(form, 'This static copy cannot send messages or applications. Your information has not been submitted. Please contact the institute at info@adoromultimedia.com or 0422 - 4370439.');
  }
  document.addEventListener('submit', event => {
    if (!(event.target instanceof HTMLFormElement)) return;
    if (event.target.matches('[data-email-enquiry]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    submit(event.target);
  }, true);
  document.addEventListener('click', event => {
    const button = event.target.closest('.contact-form-button-submit');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const form = button.closest('form');
    if (form) submit(form);
  }, true);
  document.querySelectorAll('form').forEach(form => {
    form.querySelectorAll('input[name="email"]').forEach(input => { input.type = 'email'; input.required = true; });
    if (form.matches('.cc-float-form')) {
      form.querySelector('[name="message"]')?.setAttribute('required', '');
    }
  });
  // Keep legacy plugin errors from hiding content behind a loading overlay.
  window.addEventListener('load', () => {
    const preloader = document.querySelector('#preloader');
    if (preloader) preloader.style.display = 'none';
  });
})();
