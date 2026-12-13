const form = document.querySelector('.search');
const index = JSON.parse(document.getElementById('journal-search-index').textContent);
const section = form.closest('section');
const title = section.querySelector('h2');
const empty = document.createElement('p');
empty.textContent = 'No articles match your search.';
empty.hidden = true;
section.append(empty);

function applySearch() {
  const params = new URLSearchParams(location.search);
  const query = (params.get('q') ?? '').slice(0,100);
  const category = params.get('category') ?? '';
  form.elements.q.value = query;
  form.elements.category.value = category;
  const keywords = query.toLowerCase().split(/\s+/).filter(Boolean);
  const visible = new Set(index
    .filter(article => (!category || article.category === category) && keywords.every(word => article.text.includes(word)))
    .map(article => article.path));
  for (const card of section.querySelectorAll('.article-card')) {
    card.hidden = !visible.has(card.querySelector('a').pathname);
  }
  title.textContent = query || category ? 'Search results' : 'Latest articles';
  empty.hidden = visible.size > 0;
}
applySearch();
