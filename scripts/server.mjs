import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.json':'application/json', '.png':'image/png', '.woff2':'font/woff2', '.oga':'audio/ogg' };
createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const path = resolve(root, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!path.startsWith(root + sep) || /(?:node_modules|\.git|package-lock)/.test(path)) { res.writeHead(403).end(); return; }
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': (types[extname(path)] || 'application/octet-stream') + '; charset=utf-8', // Art is cached so re-drawn tiles reuse it (no-store made the browser re-download every panel picture
    // on each board update, which showed the busy cursor). Code stays uncached for easy reloading.
    'Cache-Control': ['.png', '.woff2'].includes(extname(path)) ? 'public, max-age=3600' : 'no-store' });
    res.end(data);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(3000, '127.0.0.1', () => console.log('Local: http://127.0.0.1:3000'));
