// A browser that already has the lessons: after new lesson files are installed, are the changed ones replaced in place?
const { chromium } = require('playwright');
const step = process.argv[2], prof = process.argv[3];
(async () => {
  const ctx = await chromium.launchPersistentContext(prof, {}); const p = ctx.pages()[0] || await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:43217/'); await p.waitForFunction(() => userCharts.length >= 6, null, { timeout: 20000 }); await p.waitForTimeout(2500);
  const o = await p.evaluate(async () => { const r = []; for (const c of userCharts) { const f = await idbGet('audio:' + c.id); const pads = {}; c.notes.forEach(n => pads[n.pad] = (pads[n.pad] || 0) + 1); r.push([c.title, c.id, c.audioName, f && f.size, JSON.stringify(pads)]); } return r; });
  console.log(step); o.forEach(r => console.log('  ', r.join(' | '))); console.log(errs.length ? 'ERR ' + errs.join(';') : '   no page errors');
  await ctx.close();
})();
