// 교안을 4가지 화면 크기로 찍는다.
// 사용: node .claude/tools/deckshot.js "<교안 id>" <저장 폴더> [WxH ...]
// 크기를 안 주면 1920x1080 1366x768 844x390 390x844 를 모두 찍는다.
// 저장 폴더/<W>x<H>/01.png … 과 함께 콘솔 오류를 출력한다.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const T = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2', mp4: 'video/mp4' };
const [deck, out, ...sz] = process.argv.slice(2);
if (!deck || !out) { console.log('사용: node .claude/tools/deckshot.js "<교안 id>" <저장 폴더> [WxH ...]'); process.exit(1); }
const sizes = (sz.length ? sz : ['1920x1080', '1366x768', '844x390', '390x844']).map(s => s.split('x').map(Number));
const N = JSON.parse(fs.readFileSync(path.join(ROOT, 'kkang/decks', deck + '.json'), 'utf8')).slides.length;
(async () => {
  const b = await chromium.launch();
  for (const [W, H] of sizes) {
    const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
    await ctx.route('**/*', r => {
      const u = new URL(r.request().url()); if (u.hostname !== 'local.test') return r.abort();
      let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html';
      if (f.endsWith('admin.json') || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ status: 200, contentType: T[f.split('.').pop()] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const dir = path.join(out, `${W}x${H}`); fs.mkdirSync(dir, { recursive: true });
    const base = 'http://local.test/kkang/play.html?deck=' + encodeURIComponent(deck) + '&motion=0';
    for (let n = 1; n <= N; n++) {
      await p.goto('about:blank');
      // 다음 장으로 갔다가 한 장 돌아오면, 클릭으로 나오는 항목까지 모두 보인 상태가 된다
      if (n < N) { await p.goto(base + '#' + (n + 1)); await p.waitForTimeout(1500); await p.keyboard.press('ArrowLeft'); }
      else { await p.goto(base + '#' + n); }
      await p.waitForTimeout(1500);
      await p.screenshot({ path: path.join(dir, String(n).padStart(2, '0') + '.png') });
    }
    console.log(`${W}x${H}: ${N}장`, errs.length ? '오류 ' + JSON.stringify(errs) : '오류 없음');
    await ctx.close();
  }
  await b.close();
})();
