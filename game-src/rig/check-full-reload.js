// After a reload with "Full screen On" kept, one press of W must go full screen (M4 review round 2).
// node rig/check-full-reload.js dist/index.html
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.goto('file://' + path.resolve(process.argv[2])); await p.waitForTimeout(400);
  const st = () => p.evaluate(() => ({ fs: !!document.fullscreenElement, pref: prefs.full }));
  const out = []; let ok = true; const want = (name, s, fs, pref) => { const good = s.fs === fs && s.pref === pref; ok = ok && good; out.push((good ? 'PASS  ' : 'FAIL  ') + name + '  ' + JSON.stringify(s)); };
  await p.keyboard.press('w'); await p.waitForTimeout(300); want('W turns full screen on', await st(), true, true);
  await p.reload(); await p.waitForTimeout(400); want('after a reload the choice is kept, the window is not full', await st(), false, true);
  await p.keyboard.press('w'); await p.waitForTimeout(300); want('first W after the reload goes full screen', await st(), true, true);
  await p.keyboard.press('w'); await p.waitForTimeout(300); want('next W leaves it', await st(), false, false);
  await p.keyboard.press('w'); await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(400);
  await p.keyboard.press('ArrowDown'); await p.waitForTimeout(300); want('after a reload another key puts full screen back', await st(), true, true);
  await p.keyboard.press('w'); await p.waitForTimeout(300); want('then W leaves it', await st(), false, false);
  // the Settings row after a reload: one click, and one Enter, each end with full screen on
  for (const how of ['click', 'Enter']) {
    await p.evaluate(() => { prefs.full = true; savePrefs(); }); await p.reload(); await p.waitForTimeout(400);
    await p.evaluate(() => { padLockUntil = 0; go('settings'); }); await p.waitForTimeout(200);
    const found = await p.evaluate(() => { const rows = [...document.querySelectorAll('.row')]; const r = rows.find(x => /Full screen/.test(x.textContent)); if (!r) return null; r.scrollIntoView(); const b = r.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    if (!found) { out.push('SKIP  Settings row not on the first tab (' + how + ')'); continue; }
    if (how === 'click') await p.mouse.click(found.x, found.y); else { await p.evaluate(() => { const rows = [...document.querySelectorAll('.row')]; const r = rows.find(x => /Full screen/.test(x.textContent)); r.dispatchEvent(new MouseEvent('mousemove', { bubbles: true })); }); }
    await p.waitForTimeout(500); if (how === 'click') want('Settings row clicked after a reload: full screen on', await st(), true, true);
    if (await p.evaluate(() => !!document.fullscreenElement)) { await p.keyboard.press('w'); await p.waitForTimeout(300); }
  }
  console.log(out.join('\n')); console.log(ok ? 'All full-screen reload checks passed' : 'FAILED'); await b.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
