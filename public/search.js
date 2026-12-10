(async () => {
  const query = new URLSearchParams(location.search).get('q') || '';
  document.querySelector('#q').value = query;
  if (!query.trim()) return;
  const status = document.querySelector('#status');
  try {
    const pages = await (await fetch('/search-index.json')).json();
    const words = query.toLowerCase().trim().split(/\s+/);
    const matches = pages.filter(page => words.every(word => (page.title + ' ' + page.text).toLowerCase().includes(word)));
    status.textContent = `${matches.length} page${matches.length === 1 ? '' : 's'} found for “${query}”.`;
    for (const page of matches) {
      const item = document.createElement('article');
      item.className = 'result';
      const link = document.createElement('a'); link.href = page.url; link.textContent = page.title;
      const heading = document.createElement('h3'); heading.append(link); item.append(heading);
      document.querySelector('#results').append(item);
    }
  } catch { status.textContent = 'Search is unavailable. Please use the navigation links.'; }
})();
