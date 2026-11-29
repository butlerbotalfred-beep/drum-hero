// Test 0.1: measure how much text, scrolling and how many controls each screen of the app has.
// The definitions are in rig/README.md. Nothing here is specific to v2 except the list of screens.
//   node rig/audit.js [path/to/index.html] [width] [height]
const { chromium } = require('playwright');
const path = require('path');
const app = process.argv[2] || path.join(__dirname, '..', 'baseline', 'v2', 'index.html');
const W = +process.argv[3] || 1440, H = +process.argv[4] || 800;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('dialog', d => d.accept());
  await page.goto('file://' + path.resolve(app));
  await page.waitForTimeout(400);
  const out = { app: path.relative(path.join(__dirname, '..'), path.resolve(app)), window: W + 'x' + H, screens: {} };
  for (const view of ['lessonsView', 'playView', 'songsView', 'setView', 'progressView', 'setupView']) {
    await page.click(`nav button[data-view=${view}]`); await page.waitForTimeout(250);
    out.screens[view] = await page.evaluate(H => {
      const el = document.querySelector('.view:not([hidden])');
      const shown = n => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const words = (el.innerText || '').trim().split(/\s+/).filter(Boolean).length;
      const controls = [...el.querySelectorAll('button,select,input,a,[onclick]')].filter(shown);
      const sizes = [...el.querySelectorAll('*')].filter(n => shown(n) && [...n.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()))
        .map(n => parseFloat(getComputedStyle(n).fontSize)).sort((a, b) => a - b);
      const height = document.documentElement.scrollHeight;
      return { words, controls: controls.length, controlsWithoutScrolling: controls.filter(n => n.getBoundingClientRect().top < H).length,
        pageHeight: height, screensTall: +(height / H).toFixed(1), textItems: sizes.length, medianFontPx: sizes[sizes.length >> 1], textItemsUnder14px: sizes.filter(x => x < 14).length };
    }, H);
  }
  await page.click('nav button[data-view=lessonsView]'); await page.waitForTimeout(200);
  out.lessons = await page.evaluate(H => {
    const cards = [...document.querySelectorAll('#lessonsView .card')];
    return { charts: cards.length, chartsVisibleWithoutScrolling: cards.filter(c => { const r = c.getBoundingClientRect(); return r.top < H && r.bottom > 0; }).length };
  }, H);
  await page.click('nav button[data-view=playView]'); await page.waitForTimeout(300);
  out.play = await page.evaluate(H => {
    const r = document.getElementById('highway').getBoundingClientRect(), s = document.getElementById('start').getBoundingClientRect();
    const side = document.querySelector('#playView aside');
    return { highwayWidth: Math.round(r.width), highwayHeight: Math.round(r.height), highwayShareOfWindow: +(r.width * r.height / (innerWidth * innerHeight)).toFixed(2),
      startButtonTop: Math.round(s.top), startButtonNeedsScrolling: s.bottom > H,
      settingsBesideHighway: side ? [...side.querySelectorAll('select,input,button')].filter(n => n.getBoundingClientRect().width > 0 && n.id !== 'start' && n.id !== 'stop').length : null };
  }, H);
  // Tips: the one-paragraph hint each chart shows under its title on the Play screen. Charts that share a tip count once.
  out.tips = await page.evaluate(() => {
    const words = [...new Set(LESSONS.map(c => c.tip).filter(Boolean))].map(t => t.trim().split(/\s+/).length);
    return { distinctTips: words.length, averageWords: +(words.reduce((a, b) => a + b, 0) / words.length).toFixed(1), longestWords: Math.max(...words) };
  });
  out.tabs = await page.evaluate(() => document.querySelectorAll('nav button[data-view]').length);
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
