// Tiny local helper: receives rendered avatar images from the browser and writes them to public/avatars/.
// Run: node scripts/avatars/save.cjs (listens on 127.0.0.1:3001), copy render.html to public/_render.html,
// open http://localhost:3000/_render.html?save=1 with the dev server running, then delete public/_render.html.
const http = require('http'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', '..', 'public', 'avatars');
fs.mkdirSync(OUT, { recursive: true });
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') return res.end();
  const name = path.basename(new URL(req.url, 'http://x').pathname);
  if (req.method !== 'POST' || !/^[a-z0-9_-]+\.(webp|png)$/.test(name)) { res.writeHead(400); return res.end('bad'); }
  const chunks = [];
  req.on('data', c => chunks.push(c));
  req.on('end', () => { fs.writeFileSync(path.join(OUT, name), Buffer.concat(chunks)); res.end('ok ' + name); });
}).listen(3001, '127.0.0.1', () => console.log('saving to', OUT));
