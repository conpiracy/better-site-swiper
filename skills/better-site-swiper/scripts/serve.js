// Static file server for the local replica produced by build-local.js.
//
//   PORT=4173 LOCAL_DIR=local-site node skills/better-site-swiper/scripts/serve.js
//   npm run serve

const http = require('http');
const fs = require('fs');
const path = require('path');
const { config } = require('./lib');

const root = path.resolve(config.localDir);
if (!fs.existsSync(root)) {
  console.error(`Local site directory not found: ${root}`);
  console.error('Run "npm run build" first.');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.pdf': 'application/pdf',
};

http.createServer((req, res) => {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  let file = path.join(root, urlPath);

  // Directory -> index.html
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    file = path.join(file, 'index.html');
  }
  // SPA-ish fallback: try <path>/index.html (note: nested _ -> / built by build-local)
  if (!fs.existsSync(file)) {
    const alt = path.join(root, urlPath, 'index.html');
    if (fs.existsSync(alt)) file = alt;
  }

  if (!fs.existsSync(file)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    return res.end(`not found: ${urlPath}`);
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(config.port, () => {
  console.log(`local replica serving: http://localhost:${config.port}/`);
  console.log(`root: ${root}`);
});