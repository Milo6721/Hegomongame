// Lokalny serwer do testów: node dev-server.js  →  http://localhost:8787
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import handler from './api/mp.js';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = +process.env.PORT || 8787;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/mp') {
    let raw = ''; for await (const c of req) raw += c;
    req.query = Object.fromEntries(url.searchParams);
    try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
    res.status = c => { res.statusCode = c; return res; };
    res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
    return handler(req, res);
  }
  const p = normalize(join(ROOT, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
  if (!p.startsWith(ROOT) || p.includes('node_modules')) { res.statusCode = 403; return res.end(); }
  try { const d = await readFile(p); res.setHeader('Content-Type', TYPES[extname(p)] || 'application/octet-stream'); res.setHeader('Cache-Control', 'no-store'); res.end(d); }
  catch { res.statusCode = 404; res.end('404'); }
}).listen(PORT, () => console.log(`Hegemon: http://localhost:${PORT}`));
