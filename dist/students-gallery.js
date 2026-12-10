(() => {
  const filters = document.querySelector('.gallery-filters');
  if (!filters) return;
  const buttons = [...filters.querySelectorAll('button')];
  const works = [...document.querySelectorAll('[data-gallery-category]')];
  const count = document.getElementById('gallery-count');
  filters.hidden = false;
  filters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-category]');
    if (!button || !filters.contains(button)) return;
    const category = button.dataset.category;
    buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    works.forEach((work) => {
      work.hidden = category !== 'all' && work.dataset.galleryCategory !== category;
    });
    const visible = works.filter((work) => !work.hidden).length;
    count.textContent = category === 'all'
      ? `Showing all ${visible} student works.`
      : `Showing ${visible} ${button.textContent} student works.`;
  });
})();
