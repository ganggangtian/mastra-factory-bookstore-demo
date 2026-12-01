export const books = [
  { title: '三体', category: '小说' },
  { title: '时间简史', category: '科普' },
  { title: 'The Pragmatic Programmer', category: '技术' },
];

export function searchBooks(query) {
  const term = query.trim().toLocaleLowerCase('zh-CN');
  return term ? books.filter(book => book.title.toLocaleLowerCase('zh-CN').includes(term)) : [];
}

export function browseBooks(query, category = '') {
  const matchingTitles = query.trim() ? searchBooks(query) : books;
  return category ? matchingTitles.filter(book => book.category === category) : matchingTitles;
}

export function exportOrders(orders) {
  const field = value => `"${String(value).replaceAll('"', '""')}"`;
  const rows = orders.map(order => [order.name, order.title].map(field).join(','));
  return '\uFEFF' + ['客户,书名', ...rows].join('\r\n') + '\r\n';
}
