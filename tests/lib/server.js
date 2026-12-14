// Tiny static server for the tests (no packages). Serves the repository at
// /linda-fashion/ so dist/ lives under /linda-fashion/dist/ — the same sub-path
// the GitHub Pages test copy uses.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../..');
const PREFIX = '/linda-fashion/';
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8'
};

function start(port = 0) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let rel;
      try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); return res.end(); }
      if (!rel.startsWith(PREFIX)) { res.writeHead(404); return res.end('not found'); }
      let file = path.join(ROOT, rel.slice(PREFIX.length));
      if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
      fs.readFile(file, (err, body) => {
        if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found'); }
        res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' });
        res.end(body);
      });
    });
    srv.listen(port, '127.0.0.1', () => {
      const base = `http://127.0.0.1:${srv.address().port}${PREFIX}dist/`;
      resolve({ server: srv, base, close: () => new Promise((r) => srv.close(r)) });
    });
  });
}

module.exports = { start, ROOT };

if (require.main === module) {
  start(+(process.argv[2] || 8123)).then(({ base }) => console.log('Serving', base));
}
