import assert from 'node:assert/strict';
import { test } from 'node:test';
import { books, browseBooks, exportOrders, searchBooks } from './catalog.mjs';

test('可以按中文书名查找书目', () => {
  assert.deepEqual(searchBooks(' 三体 ').map(book => book.title), ['三体']);
});

test('英文书名匹配忽略大小写，空查询无结果', () => {
  assert.equal(searchBooks('PRAGMATIC').length, 1);
  assert.deepEqual(searchBooks(' '), []);
});

test('CSV 保留中文，编码带 UTF-8 BOM，且正确转义引号', () => {
  const csv = exportOrders([{ name: '张三', title: '“三体”, "珍藏版"' }]);
  const bytes = Buffer.from(csv, 'utf8');
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.match(bytes.toString('utf8'), /"张三","“三体”, ""珍藏版"""/);
});

test('按分类筛选，清除分类后恢复全部书目', () => {
  assert.deepEqual(browseBooks('', '科普').map(book => book.title), ['时间简史']);
  assert.deepEqual(browseBooks('', ''), books);
});

test('分类和书名关键词同时生效', () => {
  assert.deepEqual(browseBooks('三体', '科普'), []);
  assert.deepEqual(browseBooks('三体', '小说').map(book => book.title), ['三体']);
});
