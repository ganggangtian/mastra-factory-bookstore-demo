import { books, browseBooks } from './catalog.mjs';

const query = document.querySelector('#query');
const categorySelect = document.querySelector('#category');
const list = document.querySelector('#books');
const status = document.querySelector('#status');
for (const category of new Set(books.map(book => book.category))) {
  categorySelect.add(new Option(category, category));
}

function render() {
  const results = browseBooks(query.value, categorySelect.value);
  list.replaceChildren(...results.map(({ title, category }) => {
    const entry = document.createElement('li');
    entry.className = 'book';
    const heading = document.createElement('h3');
    heading.textContent = title;
    const description = document.createElement('p');
    description.textContent = category;
    entry.append(heading, description);
    return entry;
  }));
  status.textContent = results.length ? `共 ${results.length} 本` : '没有匹配的书目，请换一个关键词。';
}

document.querySelector('#search').addEventListener('submit', event => {
  event.preventDefault();
  render();
});
query.addEventListener('input', render);
categorySelect.addEventListener('change', render);
render();
