(() => {
  const upload = document.getElementById('recruit-cv');
  if (!upload) return;
  upload.addEventListener('change', () => {
    const oversized = [...upload.files].some((file) => file.size > 12 * 1024 * 1024);
    upload.setCustomValidity(oversized ? 'Each CV file must be 12 MB or smaller.' : '');
    if (oversized) upload.reportValidity();
  });
})();
