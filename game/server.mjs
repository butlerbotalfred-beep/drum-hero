// Serves the newest Drum Hero build on this Mac only, at a fixed address so saved songs stay put.
// /mixer is the band mixer for lessons with a band backing. /lessons/ holds lesson charts and audio; lessons-loader.js adds any new ones to My songs when the page opens.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url)), PORT = 43217;
const TYPES = { '.json': 'application/json', '.wav': 'audio/wav', '.flac': 'audio/flac', '.js': 'text/javascript', '.mp4': 'video/mp4' };
http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (u === '/health') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end('{"app":"drum-hero-arcade"}'); }
  if (u === '/mixer' || u === '/mixer.html') {   // band mixer: lesson drums vs band, with a drum fader
    r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
    return r.end(fs.readFileSync(path.join(dir, 'mixer.html')));
  }
  if (u.startsWith('/lessons/')) {
    const f = path.join(dir, 'lessons', path.basename(u));
    if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    return fs.createReadStream(f).pipe(r);
  }
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const loader = '<script>' + fs.readFileSync(path.join(dir, 'lessons-loader.js'), 'utf8') + '</script>';
  r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
  r.end(html.includes('</body>') ? html.replace(/<\/body>(?![\s\S]*<\/body>)/, loader + '</body>') : html + loader);
}).listen(PORT, '127.0.0.1', () => console.log('Drum Hero at http://127.0.0.1:' + PORT + '/'));
