const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:43217/');
  await p.waitForFunction(() => userCharts.length >= 6, null, { timeout: 20000 });
  const first = await p.evaluate(async () => { const o = []; for (const c of userCharts) { const f = await idbGet('audio:' + c.id); o.push([c.title, c.notes.length, c.audioName, f && f.size]); } return o; });
  await p.reload(); await p.waitForTimeout(3000);
  const after = await p.evaluate(() => userCharts.length);
  console.log(JSON.stringify(first), '\nafter reload:', after, 'charts (no duplicates expected: 6)', errs.length ? '\nERR ' + errs.join('; ') : '\nno page errors');
  await b.close();
})();
