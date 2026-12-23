// Worship Drummer V2's own little local server. It runs beside the original Drum Hero and never touches it:
// a different address (port 43218, so Chrome keeps V2's songs and scores apart from the original's), its own folder.
// Lessons are read from this folder's lessons/ if there is one, otherwise from the original's ../game/lessons, which
// is only ever read, never written. /backup keeps a dated copy of the game's saved data in backups/ once a day.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const PORT = +process.env.DH_PORT || 43218;
const LESSONS = process.env.DH_LESSONS || (fs.existsSync(path.join(dir, 'lessons')) ? path.join(dir, 'lessons') : path.join(dir, '..', 'game', 'lessons'));
const BACKUPS = path.join(dir, 'backups'), KEEP = 30, MAX_BODY = 64 * 1024 * 1024;
const TYPES = { '.json': 'application/json', '.wav': 'audio/wav', '.flac': 'audio/flac', '.mp3': 'audio/mpeg', '.js': 'text/javascript', '.mp4': 'video/mp4', '.webm': 'video/webm' };
const send = (r, code, body, type = 'text/plain') => { if (!r.headersSent) r.writeHead(code, { 'content-type': type, 'cache-control': 'no-cache' }); r.end(body); };
function page() {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const loader = '<script>' + fs.readFileSync(path.join(dir, 'lessons-loader.js'), 'utf8') + '</script>';
  return html.includes('</body>') ? html.replace(/<\/body>(?![\s\S]*<\/body>)/, () => loader + '</body>') : html + loader;
}
function saveBackup(q, r) {
  let size = 0; const parts = [];
  q.on('data', d => { size += d.length; if (size > MAX_BODY) { send(r, 413, 'too big'); q.destroy(); } else parts.push(d); });
  q.on('end', () => {
    if (size > MAX_BODY) return;
    try {
      const body = Buffer.concat(parts).toString('utf8'); const data = JSON.parse(body);
      if (!data || typeof data !== 'object' || !Object.keys(data).some(k => k.startsWith('drumhero.'))) return send(r, 400, 'not a backup');
      fs.mkdirSync(BACKUPS, { recursive: true });
      const day = new Date().toISOString().slice(0, 10), f = path.join(BACKUPS, 'backup-' + day + '.json');
      fs.writeFileSync(f + '.tmp', body); fs.renameSync(f + '.tmp', f);
      const old = fs.readdirSync(BACKUPS).filter(x => /^backup-\d{4}-\d\d-\d\d\.json$/.test(x)).sort();
      for (const x of old.slice(0, Math.max(0, old.length - KEEP))) fs.unlinkSync(path.join(BACKUPS, x));
      send(r, 200, JSON.stringify({ saved: path.basename(f) }), 'application/json');
    } catch (e) { send(r, 500, 'backup failed'); }
  });
  q.on('error', () => send(r, 400, 'bad request'));
}
const server = http.createServer((q, r) => {
  try {
    let u;
    try { u = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch (e) { return send(r, 400, 'bad address'); }
    if (u === '/health') return send(r, 200, JSON.stringify({ app: 'worship-drummer-v2', lessons: LESSONS }), 'application/json');
    if (u === '/backup' && q.method === 'POST') return saveBackup(q, r);
    if (u === '/mixer' || u === '/mixer.html') return send(r, 200, fs.readFileSync(path.join(dir, 'mixer.html')), 'text/html; charset=utf-8');
    if (u.startsWith('/lessons/')) {
      const f = path.join(LESSONS, path.basename(u));
      if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return send(r, 404, 'not found');
      r.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' });
      const s = fs.createReadStream(f); s.on('error', () => r.destroy()); return s.pipe(r);
    }
    send(r, 200, page(), 'text/html; charset=utf-8');
  } catch (e) { console.error(e); send(r, 500, 'error'); }
});
process.on('uncaughtException', e => console.error('Kept running after:', e));
server.listen(PORT, '127.0.0.1', () => console.log('Worship Drummer V2 at http://127.0.0.1:' + PORT + '/ (lessons from ' + LESSONS + ')'));
