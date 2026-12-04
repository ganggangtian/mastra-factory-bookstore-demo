import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const host = '127.0.0.1';
const port = 4175;
const html = 'text/html; charset=utf-8';
const javascript = 'text/javascript; charset=utf-8';
const bookstore = ['index.html', html];
const guide = ['guide/index.html', html];

const pages = new Map([
  ['/', bookstore],
  ['/index.html', bookstore],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/bookstore.mjs', ['bookstore.mjs', javascript]],
  ['/catalog.mjs', ['catalog.mjs', javascript]],
  ['/guide/', guide],
  ['/guide/index.html', guide],
  ['/guide/manual.html', ['guide/manual.html', html]],
]);

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  const path = request.url.split('?')[0];
  if (path === '/guide') {
    response.writeHead(302, { Location: '/guide/' }).end();
    return;
  }
  const page = pages.get(path);
  if (!page) {
    response.writeHead(404).end();
    return;
  }

  const [file, contentType] = page;
  try {
    const body = await readFile(new URL('../' + file, import.meta.url));
    response.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': body.length,
      'Cache-Control': 'no-store',
    }).end(request.method === 'HEAD' ? undefined : body);
  } catch (error) {
    console.error(error.message);
    response.writeHead(500).end();
  }
});

server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `端口 ${port} 已被占用。` : error.message);
  process.exitCode = 1;
});
server.listen(port, host, () => console.log(`星河书店预览地址 http://${host}:${port}/`));
