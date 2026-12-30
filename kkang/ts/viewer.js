/* KKANG 문서 보기 — 내려받지 않고 앱 안에서 보기 (파일 보관함 · 세부 폴더 화면 공용)
   · 한글(hwp · hwpx): rhwp (MIT, vendor/rhwp-0.9.3) — 브라우저에서 쪽마다 그림(SVG)으로 그린다
   · PDF: pdf.js (Apache-2.0, vendor/pdfjs-6.5.438) — 휴대폰에서도 앱 안에서 보인다
   · 사진 · 글자 파일: 그대로 띄운다
   · 보는 도구는 처음 한 번만 받고(한글 약 11MB) 그다음엔 기기에 담아 둔 것을 쓴다(sw.js)
   KKView.can(item) · KKView.open(item) — item 은 KKFiles 목록의 항목. 불러오는 순서: files-core.js → viewer.js */
'use strict';
const KKView = (() => {
  const RH = 'vendor/rhwp-0.9.3/', PJ = 'vendor/pdfjs-6.5.438/';
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = { x: svg('<path d="M6 6l12 12M18 6 6 18"/>'), down: svg('<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), minus: svg('<path d="M5 12h14"/>') };
  const ext = x => String(x.ext || (x.name || '').split('.').pop() || '').toLowerCase();
  const isHwp = e => /^(hwp|hwpx|hwt)$/.test(e), isImg = e => /^(jpe?g|png|gif|webp|svg|bmp)$/.test(e), isTxt = e => /^(txt|md|csv|json)$/.test(e);
  const can = x => { const e = ext(x); return isHwp(e) || e === 'pdf' || isImg(e) || isTxt(e); };

  /* 한글 보기 도구 — 처음 한 번만 준비 */
  let rh = null;
  function rhwp() {
    if (!rh) rh = (async () => {
      let c = null; globalThis.measureTextWidth = (font, text) => { if (!c) c = document.createElement('canvas').getContext('2d'); if (c.font !== font) c.font = font; return c.measureText(text).width; };
      const m = await import(new URL(RH + 'rhwp.js', location.href).href); await m.default({ module_or_path: new URL(RH + 'rhwp_bg.wasm', location.href).href }); return m;
    })().catch(e => { rh = null; throw e; });
    return rh;
  }
  let pj = null;
  function pdfjs() {
    if (!pj) pj = (async () => { const m = await import(new URL(PJ + 'pdf.min.mjs', location.href).href); m.GlobalWorkerOptions.workerSrc = new URL(PJ + 'pdf.worker.min.mjs', location.href).href; return m; })().catch(e => { pj = null; throw e; });
    return pj;
  }

  let cleanup = null;
  function teardown() { const v = document.getElementById('kvBox'); if (cleanup) { try { cleanup(); } catch (e) { } cleanup = null; } if (v) v.remove(); document.documentElement.classList.remove('kv-on'); }
  /* 닫기: 화면의 [×] · Esc · 휴대폰 뒤로 가기 모두 */
  function close() { if (!document.getElementById('kvBox')) return; teardown(); if (history.state && history.state.kv) history.back(); }
  addEventListener('popstate', () => { if (document.getElementById('kvBox')) teardown(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('kvBox')) close(); });

  async function open(x, opt) {
    opt = opt || {}; teardown();
    const e = ext(x), box = document.createElement('div'); box.id = 'kvBox'; box.className = 'kv'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.innerHTML = `<header class="kv-top"><button class="kv-b" id="kvX" aria-label="닫기">${IC.x}</button><b class="kv-t" title="${E(x.name)}">${E(x.name)}</b><span class="kv-pg" id="kvPg"></span>
      <button class="kv-b" id="kvZo" aria-label="작게">${IC.minus}</button><button class="kv-b" id="kvZi" aria-label="크게">${IC.plus}</button><button class="kv-b" id="kvDl" aria-label="내려받기" title="내려받기">${IC.down}</button></header>
      <div class="kv-body" id="kvBody"><div class="kv-wait" id="kvWait"><i></i><span>여는 중…</span></div></div>`;
    document.body.appendChild(box); document.documentElement.classList.add('kv-on'); if (!(history.state && history.state.kv)) history.pushState(Object.assign({}, history.state, { kv: 1 }), '');
    const $ = id => box.querySelector('#' + id), body = $('kvBody'), wait = t => { const w = $('kvWait'); if (w) w.querySelector('span').textContent = t; };
    $('kvX').onclick = close;
    $('kvDl').onclick = () => (opt.download ? opt.download(x) : KKFiles.download(x));
    let zoom = 1; const setZ = z => { zoom = Math.max(.5, Math.min(3, z)); body.style.setProperty('--kvz', zoom); body.classList.toggle('zoomed', zoom > 1.01); };
    $('kvZi').onclick = () => setZ(zoom + .25); $('kvZo').onclick = () => setZ(zoom - .25);
    const fail = (msg) => { body.innerHTML = `<div class="kv-err"><b>앱 안에서 열지 못했습니다</b><p>${E(msg)}</p><button class="kv-go" id="kvDl2">${IC.down}<span>내려받아 열기</span></button></div>`; $('kvDl2').onclick = () => $('kvDl').click(); };
    try {
      const needTool = isHwp(e) ? rhwp() : e === 'pdf' ? pdfjs() : null;
      if (needTool && !rh0[e]) wait(isHwp(e) ? '한글 보기 도구를 준비하는 중… (처음 한 번은 조금 걸립니다)' : 'PDF 보기 도구를 준비하는 중…');
      const [b, tool] = await Promise.all([KKFiles.blob(x), needTool]); rh0[e] = 1;
      if (!document.body.contains(box)) return;
      if (isHwp(e)) return showHwp(tool, b, body, $('kvPg'));
      if (e === 'pdf') return showPdf(tool, b, body, $('kvPg'));
      if (isImg(e)) { const u = URL.createObjectURL(b); cleanup = () => URL.revokeObjectURL(u); body.innerHTML = `<div class="kv-img"><img src="${u}" alt="${E(x.name)}"></div>`; return; }
      const t = await b.text(); body.innerHTML = `<pre class="kv-txt">${E(t)}</pre>`;
    } catch (er) { console.warn(er); fail(er && er.message ? er.message : String(er)); }
  }
  const rh0 = {};

  /* 쪽은 화면에 가까워질 때 그린다(긴 문서도 빠르게) */
  function pager(body, pgEl, n, draw) {
    body.innerHTML = `<div class="kv-pages">${Array.from({ length: n }, (_, i) => `<div class="kv-page" data-i="${i}"><span class="kv-pn">${i + 1} / ${n}</span></div>`).join('')}</div>`;
    pgEl.textContent = `${n}쪽`;
    const pages = [...body.querySelectorAll('.kv-page')], done = new Set();
    const io = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; const i = +en.target.dataset.i; if (done.has(i)) return; done.add(i); Promise.resolve().then(() => draw(i, en.target)).catch(er => { en.target.insertAdjacentHTML('beforeend', `<p class="kv-perr">이 쪽을 그리지 못했습니다</p>`); console.warn(er); }); }), { root: body, rootMargin: '1200px 0px' });
    pages.forEach(p => io.observe(p));
    const cur = () => { const r = body.getBoundingClientRect(), mid = r.top + r.height / 3; let k = 0; pages.forEach((p, i) => { if (p.getBoundingClientRect().top < mid) k = i; }); pgEl.textContent = `${k + 1} / ${n}쪽`; };
    body.addEventListener('scroll', () => { cancelAnimationFrame(cur.r); cur.r = requestAnimationFrame(cur); }, { passive: true });
    return () => io.disconnect();
  }
  async function showHwp(m, b, body, pgEl) {
    const doc = new m.HwpDocument(new Uint8Array(await b.arrayBuffer())), n = doc.pageCount();
    const stop = pager(body, pgEl, n, (i, el) => { const s = doc.renderPageSvg(i); el.insertAdjacentHTML('afterbegin', s); const g = el.querySelector('svg'); if (g) { if (!g.getAttribute('viewBox')) { const w = parseFloat(g.getAttribute('width')), h = parseFloat(g.getAttribute('height')); if (w && h) g.setAttribute('viewBox', `0 0 ${w} ${h}`); } g.removeAttribute('width'); g.removeAttribute('height'); el.classList.add('ok'); } });
    cleanup = () => { stop(); try { doc.free(); } catch (e) { } };
  }
  async function showPdf(m, b, body, pgEl) {
    const task = m.getDocument({ data: new Uint8Array(await b.arrayBuffer()), cMapUrl: new URL(PJ + 'cmaps/', location.href).href, cMapPacked: true, standardFontDataUrl: new URL(PJ + 'standard_fonts/', location.href).href, wasmUrl: new URL(PJ + 'wasm/', location.href).href });
    const pdf = await task.promise, n = pdf.numPages;
    const stop = pager(body, pgEl, n, async (i, el) => { const pg = await pdf.getPage(i + 1), v1 = pg.getViewport({ scale: 1 }), want = Math.min(2.5, Math.max(1, (body.clientWidth * (devicePixelRatio || 1) * 1.5) / v1.width)), vp = pg.getViewport({ scale: want });
      const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height); c.style.aspectRatio = `${vp.width} / ${vp.height}`; el.insertBefore(c, el.firstChild);
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp, canvas: c }).promise; el.classList.add('ok'); });
    cleanup = () => { stop(); try { pdf.destroy(); } catch (e) { } };
  }
  return { can, open, close };
})();
