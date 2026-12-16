#!/usr/bin/env node
/* 铁引力 · 本地静态服务器（零依赖）
   用法：node tools/serve.mjs [端口]    默认 8642
   然后浏览器打开 http://localhost:8642/ */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] ?? 8642);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.md': 'text/markdown; charset=utf-8'
};

const server = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('bad request'); return; }
  if (p.includes('\\') || p.includes('\0') || p.split('/').some(part => part.startsWith('.'))) {
    res.writeHead(403).end('forbidden'); return;
  }
  if (p === '/' || p.endsWith('/')) p += 'index.html';
  const file = path.join(root, path.normalize(p).replace(/^([/\\])+/, ''));
  if (!file.startsWith(root)) { res.writeHead(403).end('forbidden'); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 ' + p); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  });
});
server.listen(port, '127.0.0.1', () => {
  const actualPort = server.address().port;
  console.log('铁引力 · 本地服务已启动: http://localhost:' + actualPort + '/  (Ctrl+C 停止)');
  if (process.send) process.send({ port: actualPort });
});
