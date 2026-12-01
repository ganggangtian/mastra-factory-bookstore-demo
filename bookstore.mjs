import { books, searchBooks } from './catalog.mjs';

const query = document.querySelector('#query');
const list = document.querySelector('#books');
const status = document.querySelector('#status');

function render() {
  const term = query.value.trim();
  const results = term ? searchBooks(term) : books;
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
render();
