/* KKANG 시작 화면 — 앱을 처음 열면 나온다(창 · 탭마다 한 번). 두 단계:
   ① 처음 화면: 시계 + [게스트로 보기 | 관리자로 들어가기]. 관리자로 들어와 있는 기기도 반드시 여기서 고른다.
   ② 관리자 첫 화면: 가운데 소방 심벌 + 빛나는 원판 위의 기능 단추, 아래 폴더 줄 (관리자를 고른 뒤에만).
   · sessionStorage 'kkang:started' — 없음: ①, 'dash': ②(관리자일 때만), '1': 목록으로 들어감.
   · 목록 위 [처음 화면] 단추 · KKANG 로고를 누르면 ① 로 돌아간다.
   · 보이기 · 숨기기는 index.html 머리의 짧은 스크립트가 html.at-start 로 정한다(목록이 잠깐 보였다 가려지는 일이 없게).
   불러오는 순서: store.js → access.js → start.js → home.js */
'use strict';
(() => {
  const KEY = 'kkang:started', root = document.documentElement, box = document.getElementById('start');
  const ss = v => { try { v == null ? sessionStorage.removeItem(KEY) : sessionStorage.setItem(KEY, v); } catch (e) { } };
  const done = () => ss('1');
  const A = typeof TSAccess !== 'undefined' ? TSAccess : null;
  const toFirst = () => { ss(null); location.href = './'; };
  const brand = document.querySelector('.hm-top .brand'); if (brand) brand.addEventListener('click', () => ss(null));
  const bs = document.getElementById('btStart'); if (bs) bs.onclick = toFirst;
  if (!box || !root.classList.contains('at-start')) { if (box) box.remove(); return; }
  let view = 'pick'; try { view = sessionStorage.getItem(KEY) === 'dash' ? 'dash' : 'pick'; } catch (e) { }
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lsj = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    deck: svg('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M7 12l3-3 2 2 4-4"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    play: svg('<circle cx="12" cy="12" r="8.5"/><path d="m10 8.5 5.5 3.5-5.5 3.5Z"/>'),
    plus: svg('<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M12 8.5v7M8.5 12h7"/>'),
    check: svg('<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="m9 12 2 2 4-4.5M9 17.5h6"/>'),
    back: svg('<path d="M15 5l-7 7 7 7"/>'),
    home: svg('<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1Z"/>'),
    out: svg('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>'),
    eye: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
    key: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    dash: svg('<rect x="3.5" y="3.5" width="7" height="8" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="5" rx="1.5"/><rect x="13.5" y="11.5" width="7" height="9" rx="1.5"/><rect x="3.5" y="14.5" width="7" height="6" rx="1.5"/>'),
    doc: svg('<path d="M6.5 3.5h7l4 4v13h-11Z"/><path d="M13.5 3.5v4h4M9 12h6M9 15.5h6"/>'),
    chart: svg('<path d="M4 20h16M7 16v-4M11 16V8M15 16v-6M19 16V5"/>'),
    meet: svg('<circle cx="8" cy="9" r="2.6"/><circle cx="16" cy="9" r="2.6"/><path d="M3.5 18c.6-2.6 2.4-4 4.5-4s3.9 1.4 4.5 4M11.5 18c.6-2.6 2.4-4 4.5-4s3.9 1.4 4.5 4"/>'),
    report: svg('<rect x="5" y="4" width="14" height="16.5" rx="2"/><path d="M9 4V2.8h6V4M8.5 10h7M8.5 13.5h7M8.5 17h4"/>'),
    law: svg('<path d="M12 4v16M6 20h12M5 8h14M7 8l-3 6a3 3 0 0 0 6 0Zm10 0-3 6a3 3 0 0 0 6 0Z"/>'),
    won: svg('<circle cx="12" cy="12" r="8.5"/><path d="M7.5 9l1.8 6 2.7-6 2.7 6 1.8-6M7 11.5h10"/>'),
    user: svg('<circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c.9-3.6 3.9-5.5 7.5-5.5s6.6 1.9 7.5 5.5"/>'),
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
    photo: svg('<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4"/>'),
    down: svg('<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>'),
    hand: svg('<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>'),
    box: svg('<rect x="3.5" y="4" width="17" height="5" rx="1.2"/><path d="M5 9v9.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4"/>'),
    idea: svg('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z"/>'),
    note: svg('<path d="M6 3.5h10.5a1.5 1.5 0 0 1 1.5 1.5v15H7.5A1.5 1.5 0 0 1 6 18.5Z"/><path d="M6 18.5A1.5 1.5 0 0 1 7.5 17H18M9.5 8h5M9.5 11.5h5"/>'),
    cal: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M12 14h2M16 14h.01M8 17.5h2M12 17.5h2"/>'),
    folder: svg('<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>'),
  };
  const BG = `<div class="st-bg" aria-hidden="true"><i class="st-glow"></i><i class="st-grid"></i><i class="st-sparks"></i></div>`;
  const CLOCK = `<div class="st-clock" role="timer" aria-live="off"><div class="st-time"><span id="stHm"></span><span class="sec" id="stS"></span></div><div class="st-date" id="stDate"></div><div class="st-wx" id="stWx" hidden></div></div>`;
  /* ② 관리자 첫 화면 */
  const GOLD = `<div class="kk-gold" aria-hidden="true"><i class="r"></i><i class="l"></i></div><div class="kk-gold b" aria-hidden="true"><i class="r"></i><i class="l"></i></div>`;
  const DASH = () => `${BG}${GOLD}
    <header class="st-top">
      <div class="st-hello">
        <div class="st-brand"><img src="kk-icon-128.png" alt=""><b>KKANG</b></div>
        <h1 class="st-title"><em>깡</em> 업무 통합 관리</h1>
        <p class="st-greet" id="stGreet">안녕하세요.</p>
        <a class="st-cont" id="stCont" hidden></a>
      </div>
      <div class="st-agent" id="stAgent"></div>
      <div class="st-side">
        <div class="st-acts"><button class="st-act fx" id="stFx"></button><button class="st-act" id="stFirst">${IC.home}<span>로그인 화면</span></button><button class="st-act out" id="stOut" hidden>${IC.out}<span>로그아웃</span></button></div>
        ${CLOCK}
      </div>
    </header>
    <div class="st-agent wide" id="stAgent2"></div>
    <main class="st-stage" id="stStage">
      <div class="st-emblem" aria-hidden="true"><img src="home-bg-warm-glow.webp" alt=""><i class="st-sweep"></i></div>
      <svg class="st-ring" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="stRg" x1="0" x2="1"><stop offset="0" stop-color="#FF8A3D" stop-opacity="0"/><stop offset=".5" stop-color="#FFB86B"/><stop offset="1" stop-color="#FF8A3D" stop-opacity="0"/></linearGradient>
        <radialGradient id="stDisc" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF8A3D" stop-opacity=".22"/><stop offset=".7" stop-color="#FF6A00" stop-opacity=".06"/><stop offset="1" stop-color="#FF6A00" stop-opacity="0"/></radialGradient></defs>
        <ellipse cx="500" cy="150" rx="490" ry="140" fill="url(#stDisc)"/>
        <!-- 레이저 고리(에이전트 화면의 고리처럼): 빛 번짐은 굵기가 다른 선 세 겹으로(무거운 filter 없이) -->
        <g class="st-lz"><path vector-effect="non-scaling-stroke" d="M30 150 A470 128 0 1 0 970 150 A470 128 0 1 0 30 150" pathLength="1000" fill="none" stroke="#FF8A3D" stroke-opacity=".13" stroke-width="9.8"/><path vector-effect="non-scaling-stroke" d="M30 150 A470 128 0 1 0 970 150 A470 128 0 1 0 30 150" pathLength="1000" fill="none" stroke="#FF8A3D" stroke-opacity=".38" stroke-width="3.9"/><path vector-effect="non-scaling-stroke" d="M30 150 A470 128 0 1 0 970 150 A470 128 0 1 0 30 150" pathLength="1000" fill="none" stroke="#FFD8A8" stroke-width="1.4"/></g>
        <path vector-effect="non-scaling-stroke" class="st-tick" d="M48 150 A452 121 0 1 0 952 150 A452 121 0 1 0 48 150" pathLength="1000" fill="none" stroke="#FFC27A" stroke-opacity=".55" stroke-width="7" stroke-dasharray="1 7"/>
        <g class="st-lz"><path vector-effect="non-scaling-stroke" d="M70 150 A430 113 0 1 0 930 150 A430 113 0 1 0 70 150" pathLength="1000" fill="none" stroke="#FF9A48" stroke-opacity=".13" stroke-width="14.0"/><path vector-effect="non-scaling-stroke" d="M70 150 A430 113 0 1 0 930 150 A430 113 0 1 0 70 150" pathLength="1000" fill="none" stroke="#FF9A48" stroke-opacity=".38" stroke-width="5.6"/><path vector-effect="non-scaling-stroke" d="M70 150 A430 113 0 1 0 930 150 A430 113 0 1 0 70 150" pathLength="1000" fill="none" stroke="#FFE6B8" stroke-width="2"/></g>
        <g class="st-run"><path vector-effect="non-scaling-stroke" d="M70 150 A430 113 0 1 0 930 150 A430 113 0 1 0 70 150" pathLength="1000" fill="none" stroke="#FFD27A" stroke-opacity=".13" stroke-width="22.4"/><path vector-effect="non-scaling-stroke" d="M70 150 A430 113 0 1 0 930 150 A430 113 0 1 0 70 150" pathLength="1000" fill="none" stroke="#FFD27A" stroke-opacity=".38" stroke-width="9.0"/><path vector-effect="non-scaling-stroke" d="M70 150 A430 113 0 1 0 930 150 A430 113 0 1 0 70 150" pathLength="1000" fill="none" stroke="#FFF4D6" stroke-width="3.2"/></g>
        <g class="st-run2"><path vector-effect="non-scaling-stroke" d="M102 150 A398 103 0 1 0 898 150 A398 103 0 1 0 102 150" pathLength="1000" fill="none" stroke="#FF8A3D" stroke-opacity=".13" stroke-width="12.6"/><path vector-effect="non-scaling-stroke" d="M102 150 A398 103 0 1 0 898 150 A398 103 0 1 0 102 150" pathLength="1000" fill="none" stroke="#FF8A3D" stroke-opacity=".38" stroke-width="5.0"/><path vector-effect="non-scaling-stroke" d="M102 150 A398 103 0 1 0 898 150 A398 103 0 1 0 102 150" pathLength="1000" fill="none" stroke="#FFE0A0" stroke-width="1.8"/></g>
        <g class="st-lz in"><path vector-effect="non-scaling-stroke" d="M200 150 A300 76 0 1 0 800 150 A300 76 0 1 0 200 150" pathLength="1000" fill="none" stroke="#FF7A2E" stroke-opacity=".13" stroke-width="8.4"/><path vector-effect="non-scaling-stroke" d="M200 150 A300 76 0 1 0 800 150 A300 76 0 1 0 200 150" pathLength="1000" fill="none" stroke="#FF7A2E" stroke-opacity=".38" stroke-width="3.4"/><path vector-effect="non-scaling-stroke" d="M200 150 A300 76 0 1 0 800 150 A300 76 0 1 0 200 150" pathLength="1000" fill="none" stroke="#FFC890" stroke-width="1.2"/></g>
        <g class="st-run3"><path vector-effect="non-scaling-stroke" d="M200 150 A300 76 0 1 0 800 150 A300 76 0 1 0 200 150" pathLength="1000" fill="none" stroke="#FF9A48" stroke-opacity=".13" stroke-width="11.2"/><path vector-effect="non-scaling-stroke" d="M200 150 A300 76 0 1 0 800 150 A300 76 0 1 0 200 150" pathLength="1000" fill="none" stroke="#FF9A48" stroke-opacity=".38" stroke-width="4.5"/><path vector-effect="non-scaling-stroke" d="M200 150 A300 76 0 1 0 800 150 A300 76 0 1 0 200 150" pathLength="1000" fill="none" stroke="#FFE6B8" stroke-width="1.6"/></g>
        <path vector-effect="non-scaling-stroke" class="st-arc" d="M80 170 A 430 113 0 0 0 920 170" fill="none" stroke="url(#stRg)" stroke-width="5" stroke-linecap="round"/>
      </svg>
      <div class="st-nodes" id="stNodes"></div>
      <button class="st-main" id="stMain"><span class="st-main-ic">${IC.deck}</span><b>KKANG PPT <small>교안</small></b></button><p class="st-hint" aria-hidden="true">‹ 저절로 돌아요 · 밀거나 휠로 돌릴 수 있어요 ›</p>
    </main>
    <p class="st-note" id="stNote">다른 기관 · 공용 컴퓨터에서는 <b>게스트</b>로 쓰고, 관리자로 쓴 뒤에는 꼭 <b>로그아웃</b>하세요.</p>`;
  /* ① 처음 화면 — 게스트 · 관리자 고르기 */
  const PICK = () => `${BG}${GOLD}
    <div class="st-pick">
      <div class="st-brand"><img src="kk-icon-128.png" alt=""><b>KKANG</b></div>
      <div class="st-pick-emb" aria-hidden="true"><img src="home-bg-warm.webp" alt=""></div>
      ${CLOCK}
      <div class="st-cards">
        <button class="st-card gst" id="stGuest"><span class="st-cic">${IC.eye}</span><b>게스트로 보기</b><small>공유된 교안 보기 · 발표만<br>다른 기관 · 공용 컴퓨터에서</small></button>
        <button class="st-card adm" id="stAdmin"><span class="st-cic">${IC.key}</span><b id="stAdmT">관리자로 들어가기</b><small id="stAdmS">비밀번호를 넣고 교안을 만들고 고치기</small></button>
      </div>
      <p class="st-note">다른 기관 · 공용 컴퓨터에서는 <b>게스트</b>로 쓰고, 관리자로 쓴 뒤에는 꼭 <b>로그아웃</b>하세요.</p>
    </div>`;
  const $ = id => document.getElementById(id);
  /* 시계 — 24시간 · 1초마다 */
  const DAY = ['일', '월', '화', '수', '목', '금', '토'], p2 = n => String(n).padStart(2, '0');
  const tick = () => { const d = new Date(); if (!$('stHm')) return; $('stHm').textContent = `${p2(d.getHours())}:${p2(d.getMinutes())}`; $('stS').textContent = ':' + p2(d.getSeconds()); $('stDate').textContent = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${DAY[d.getDay()]}요일`; };
  let timer = 0; const run = () => { clearInterval(timer); tick(); wx(); timer = setInterval(tick, 1000); fireFx(); meteorFx(); };
  /* 바탕 아래쪽에서 타오르는 불꽃: 첫 화면은 날씨 줄 높이까지, 폴더 화면은 아래쪽에 은은하게 */
  let fireRaf = 0, metT = 0, boltStop = null;
  /* 큰 유성: 3초마다 화면 전체를 1시 → 8시, 10시 → 4시 쪽으로 번갈아 떨어진다 (첫 화면 · 관리자 첫 화면) */
  function meteorFx() {
    clearInterval(metT); const bg = box.querySelector('.st-bg'); if (!bg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const at = h => { const a = h / 12 * Math.PI * 2; return [innerWidth * (.5 + .5 * 1.25 * Math.sin(a)), innerHeight * (.5 - .5 * 1.25 * Math.cos(a))]; };
    let n = 0;
    const fall = () => { if (document.hidden || !bg.isConnected || (window.KKFX && !KKFX.on()) || (window.KKScroll && KKScroll.busy())) return; const R = (a, b) => a + Math.random() * (b - a), [from, to] = n++ % 2 ? [R(9.3, 11.8), R(3.2, 6)] : [R(.2, 2.7), R(6, 8.8)]; /* 왼쪽 위 → 오른쪽 아래, 오른쪽 위 → 왼쪽 아래를 번갈아, 각도는 매번 다르게 */
      const [x0, y0] = at(from), [x1, y1] = at(to), ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI, big = Math.min(innerWidth, innerHeight);
      const m = document.createElement('i'); m.className = 'st-meteor'; m.style.width = Math.round(big * .45 + 120) + 'px'; bg.appendChild(m);
      const tf = (x, y) => `translate(${x}px, ${y}px) rotate(${ang}deg) translateX(-100%)`;
      const an = m.animate([{ transform: tf(x0, y0), opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .75 }, { transform: tf(x1, y1), opacity: 0 }], { duration: 1400 + Math.random() * 700, easing: 'cubic-bezier(.35,.1,.6,1)' });
      an.onfinish = () => m.remove(); };
    /* 1.8초마다 1~3개가 조금씩 시차를 두고 함께 떨어진다 */
    const burst = () => { const k = Math.random() < .4 ? 1 : Math.random() < .6 ? 2 : 3; for (let i = 0; i < k; i++) setTimeout(fall, i ? 180 + Math.random() * 520 * i : 0); };
    burst(); metT = setInterval(burst, 1800);
    if (boltStop) boltStop(); boltStop = window.KKBolt ? KKBolt(bg) : null; // 가끔 치는 번개
  }
  function fireFx() {
    cancelAnimationFrame(fireRaf); const bg = box.querySelector('.st-bg'); if (!bg || (view !== 'pick' && view !== 'dash')) return;
    const cv = document.createElement('canvas'); cv.className = 'st-fire'; bg.appendChild(cv); const g = cv.getContext('2d'); if (!g) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, pick = view === 'pick';
    const spr = (c0, c1) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, c0); r.addColorStop(.45, c1); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return c; };
    const SP = [spr('rgba(255,236,170,1)', 'rgba(255,170,60,.55)'), spr('rgba(255,170,60,.95)', 'rgba(255,100,20,.45)'), spr('rgba(255,90,20,.8)', 'rgba(170,30,10,.35)')];
    let W = 0, H = 0, top = 0, ps = [], chk = 0;
    const size = () => { const q = .5 * Math.min(2, devicePixelRatio || 1); W = Math.round(innerWidth * q); H = Math.round(innerHeight * q); cv.width = W; cv.height = H;
      const wx = box.querySelector('#stWx:not([hidden])') || box.querySelector('.st-date'); const r = wx && pick ? wx.getBoundingClientRect() : null;
      top = r && r.height ? Math.max(.15, (r.top + r.height / 2) / innerHeight) : (pick ? .55 : .7); };
    size(); addEventListener('resize', size);
    const N = () => Math.min(pick ? 320 : 220, Math.round(W / (pick ? 3 : 4.5)));
    const spawn = (p, y0) => { const life = 1.6 + Math.random() * 1.6, rise = (1 - top) * H * (pick ? 1 : 1.1);
      const cx = Math.random(); p.x = W * (cx + .06 * Math.sin(cx * 40)); p.y = H + 6; p.vy = rise / life * (.75 + Math.random() * .5); p.l = y0 ? Math.random() * life : 0; p.y -= p.vy * p.l; p.L = life; p.s = (pick ? 30 : 22) + Math.random() * (pick ? 52 : 34); p.w = Math.random() * 6.28; p.f = .6 + Math.random() * 1.4; return p; };
    let last = performance.now();
    const step = now => { if (!cv.isConnected) { removeEventListener('resize', size); return; } if (window.KKScroll && KKScroll.busy()) { fireRaf = requestAnimationFrame(step); last = now; return; } if (window.KKFX && !KKFX.on()) { g.clearRect(0, 0, W, H); fireRaf = requestAnimationFrame(step); last = now; return; }
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (++chk % 60 === 0) size();
      while (ps.length < N()) ps.push(spawn({}, 1));
      g.clearRect(0, 0, W, H); const bh = (1 - top) * H * (pick ? .55 : .7), gr = g.createLinearGradient(0, H, 0, H - bh); gr.addColorStop(0, pick ? 'rgba(255,110,30,.42)' : 'rgba(255,110,30,.26)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.fillRect(0, H - bh, W, bh); g.globalCompositeOperation = 'lighter'; const A = pick ? .42 : .26;
      for (const p of ps) { p.l += dt; if (p.l > p.L) spawn(p); const q = p.l / p.L; p.y -= p.vy * dt; const x = p.x + Math.sin(p.w + p.l * p.f * 3) * 10 * q;
        const s = p.s * (1 - q * .75), sw = s * (.55 + .2 * Math.sin(p.l * 9 + p.w)), shh = s * 1.7; g.globalAlpha = A * Math.sin(Math.min(1, q * 5) * Math.PI / 2) * (1 - q) ** 1.3; g.drawImage(SP[q < .28 ? 0 : q < .6 ? 1 : 2], x - sw / 2, p.y - shh / 2, sw, shh); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (!calm && document.visibilityState !== 'hidden') fireRaf = requestAnimationFrame(step); else if (!calm) fireRaf = setTimeout(() => step(performance.now()), 500); };
    if (calm) { for (let i = 0; i < 200; i++) step(performance.now() + i * 30); } else fireRaf = requestAnimationFrame(step);
  }
  /* 날씨 — 인천광역시(시청 부근) 기준, Open-Meteo(무료 · 열쇠 필요 없음). 브라우저가 직접 받아 오고 30분 동안 이 기기에 적어 둔다.
     받아 오지 못하면(인터넷 없음 등) 날씨 줄은 그냥 숨긴다 */
  const WX_URL = 'https://api.open-meteo.com/v1/forecast?latitude=37.4563&longitude=126.7052&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul&forecast_days=1';
  const WK = 'kkang:wx', WTTL = 30 * 60e3;
  const WI = {
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
    moon: svg('<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>'),
    part: svg('<path d="M8.5 6.2A3.6 3.6 0 0 1 14.6 8"/><path d="M8 2.8v1.4M3.6 8H5M4.9 4.9l1 1"/><path d="M7.5 19.5h9.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.7 1.2A2.9 2.9 0 0 0 7.5 19.5Z"/>'),
    cloud: svg('<path d="M7 18.5h10a4 4 0 0 0 .5-8 5.5 5.5 0 0 0-10.6 1.4A3.3 3.3 0 0 0 7 18.5Z"/>'),
    fog: svg('<path d="M4 9h16M3 13h18M5 17h14"/>'),
    rain: svg('<path d="M7 14.5h10a3.8 3.8 0 0 0 .5-7.5 5.2 5.2 0 0 0-10 1.3A3.1 3.1 0 0 0 7 14.5Z"/><path d="M8.5 17.5 7.5 20M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>'),
    snow: svg('<path d="M7 14h10a3.8 3.8 0 0 0 .5-7.5 5.2 5.2 0 0 0-10 1.3A3.1 3.1 0 0 0 7 14Z"/><path d="M8 18h.01M12 20h.01M16 18h.01M10 21.5h.01M14 21.5h.01" stroke-width="2.6"/>'),
    storm: svg('<path d="M7 14h10a3.8 3.8 0 0 0 .5-7.5 5.2 5.2 0 0 0-10 1.3A3.1 3.1 0 0 0 7 14Z"/><path d="m12.5 14-2.5 4h3.5l-2 4"/>'),
  };
  const wxName = (c, day) => c === 0 ? ['맑음', day ? 'sun' : 'moon'] : c === 1 ? ['대체로 맑음', day ? 'sun' : 'moon'] : c === 2 ? ['구름 조금', 'part'] : c === 3 ? ['흐림', 'cloud'] : c === 45 || c === 48 ? ['안개', 'fog']
    : c >= 51 && c <= 57 ? ['이슬비', 'rain'] : c >= 61 && c <= 67 ? ['비', 'rain'] : c >= 71 && c <= 77 ? ['눈', 'snow'] : c >= 80 && c <= 82 ? ['소나기', 'rain'] : c === 85 || c === 86 ? ['눈 소나기', 'snow'] : c >= 95 ? ['뇌우', 'storm'] : ['', 'cloud'];
  const wxPaint = d => {
    const el = $('stWx'); if (!el || !d || !d.current) return;
    const cu = d.current, dy = d.daily || {}, n = v => (v == null || isNaN(v) ? '' : Math.round(v) + '°');
    const [nm, ic] = wxName(+cu.weather_code, cu.is_day !== 0), hi = dy.temperature_2m_max && dy.temperature_2m_max[0], lo = dy.temperature_2m_min && dy.temperature_2m_min[0], pp = dy.precipitation_probability_max && dy.precipitation_probability_max[0];
    if (cu.temperature_2m == null) return;
    el.innerHTML = `<span class="wx-ic">${WI[ic]}</span><b>${n(cu.temperature_2m)}</b><span class="wx-nm">${E(nm)}</span><span class="wx-sub">인천 · 최저 ${n(lo)} / 최고 ${n(hi)}${pp != null ? ` · 비 올 확률 ${Math.round(pp)}%` : ''}</span>`;
    el.title = '인천광역시 기준 · 자료: Open-Meteo'; el.hidden = false;
  };
  let wxBusy = false;
  function wx() {
    const c = lsj(WK, null); if (c && c.d) wxPaint(c.d);
    if ((c && Date.now() - c.at < WTTL) || wxBusy || !navigator.onLine) return; wxBusy = true;
    const ac = typeof AbortController !== 'undefined' ? new AbortController() : null; const to = setTimeout(() => ac && ac.abort(), 8000);
    fetch(WX_URL, ac ? { signal: ac.signal } : {}).then(r => r.ok ? r.json() : null).then(d => { if (d && d.current) { try { localStorage.setItem(WK, JSON.stringify({ at: Date.now(), d })); } catch (e) { } wxPaint(d); } }).catch(() => { }).finally(() => { clearTimeout(to); wxBusy = false; });
  }
  setInterval(() => { if (document.visibilityState === 'visible' && $('stWx')) wx(); }, 10 * 60e3);
  /* 들어가기 — 시작 화면을 닫고, 필요하면 목록 화면의 단추를 대신 누른다 */
  const enter = then => { done(); clearInterval(timer); box.classList.add('leaving'); setTimeout(() => { root.classList.remove('at-start'); box.remove(); if (then) then(); }, 380); };
  const tap = sel => () => { let n = 0; const go = () => { const el = document.querySelector(sel); if (el) el.click(); else if (n++ < 20) setTimeout(go, 150); }; go(); };
  const tapF = f => () => { let n = 0; const go = () => { const el = [...document.querySelectorAll('#folders [data-f]')].find(b => b.dataset.f === f); if (el) el.click(); else if (n++ < 20) setTimeout(go, 150); }; go(); };
  const toDash = () => { ss('dash'); location.reload(); };
  function showPick() {
    orbitStop(); view = 'pick'; ss(null); box.className = 'start is-pick'; box.innerHTML = PICK(); run();
    const st = A ? A.state : 'unset';
    if (st === 'unset') { $('stAdmT').textContent = '관리자로 들어가기'; $('stAdmS').textContent = '관리자 비밀번호가 아직 없습니다 — 먼저 정합니다'; }
    else if (st === 'admin') { $('stAdmS').textContent = '이 기기는 로그인이 유지돼 있습니다 — 바로 들어갑니다'; }
    $('stGuest').onclick = () => { const was = A && A.state === 'admin'; if (was) A.lock(); enter(() => { if (was) location.reload(); }); };
    $('stAdmin').onclick = () => {
      if (!A || A.state === 'admin') return showDash();
      if (A.state === 'unset') return A.askSet('first', toDash);
      A.askLogin(toDash);
    };
    setTimeout(() => { const g = $('stGuest'); if (g) g.focus({ preventScroll: true }); }, 60);
  }
  /* ③ 폴더 화면 — 원판의 10개 폴더(folders.js). 세부 폴더 · 바로가기 · 그 폴더의 교안(문서) */
  const F = typeof KKF !== 'undefined' ? KKF : { SECTIONS: [], SEP: ' / ', under: () => false, sectionOf: () => null, folderOf: (s, x) => s.n + ' / ' + x.n };
  const SECS = F.SECTIONS, EDU = SECS.find(x => x.kind === 'edu');
  const newest = (a, b) => (b.modified || '').localeCompare(a.modified || '');
  const dayS = v => { const d = new Date(v); return isNaN(d) ? '' : `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}`; };
  const ymdS = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const PPCLOCK = `<div class="pp-clock" role="timer" aria-live="off"><div class="pp-tm"><span id="stHm"></span><span class="sec" id="stS"></span></div><div class="pp-dw"><div class="pp-dt" id="stDate"></div><div class="st-wx" id="stWx" hidden></div></div></div>`;
  const frame = (title, sub, backLabel, manage) => `${BG}${GOLD}<div class="pp-emb" aria-hidden="true"><img src="home-bg-warm-glow.webp" alt=""><i class="st-sweep"></i></div><header class="pp-top"><button class="st-act" id="ppBack">${IC.back}<span>${E(backLabel)}</span></button><h1>${title}${sub ? ` <small>${sub}</small>` : ''}</h1><span class="sp"></span>${PPCLOCK}${manage ? `<button class="st-act" id="ppAll">${IC.folder}<span>목록에서 관리</span></button>` : ''}</header>
      <main class="pp-grid pc-grid" id="ppGrid"><p class="pp-wait">불러오는 중…</p></main>`;
  const deckCard = (x, ic) => `<article class="pc-c${isSample(x) ? ' pc-sample' : ''}"><span class="pp-ic">${ic}</span><div class="pp-n"><b>${isSample(x) ? '<i class="pc-tag">견본</i>' : ''}${E(x.title.replace(/\s*\(견본\)\s*/, ' ').replace(/^견본\s*[—-]\s*/, '').trim())}</b><small>${x.slides ? x.slides + '장' : ''}${x.modified ? ' · ' + dayS(x.modified) : ''}</small></div>
        <div class="pc-b"><a class="pc-go" href="play.html?deck=${encodeURIComponent(x.id)}" data-go>▶ 발표</a><a class="pc-ed" href="studio.html?deck=${encodeURIComponent(x.id)}" data-go>편집</a></div></article>`;
  /* 교안 카드 묶기: "주제 (1시간)" · "(2시간)" · "(3시간)" 처럼 시간만 다른 교안은 한 장으로 묶고 시간 단추로 고른다.
     견본 교안(제목에 '견본')은 '견본' 표시를 달고 맨 뒤로 보낸다 */
  const isSample = x => /견본/.test(x.title || '');
  function deckCards(list, ic) {
    const g = new Map(), one = [];
    list.forEach(x => { const m = /^(.*?)\s*\((\d+)\s*시간\)\s*$/.exec(x.title || ''); if (!m) return one.push(x); const k = m[1].trim(); if (!g.has(k)) g.set(k, []); g.get(k).push({ h: +m[2], x }); });
    const cards = [];
    g.forEach((v, k) => { if (v.length < 2) { one.push(v[0].x); return; } v.sort((a, b) => a.h - b.h); cards.push({ k, t: Math.max(...v.map(y => +new Date(y.x.modified || 0))), html: groupCard(k, v, ic) }); });
    one.forEach(x => cards.push({ k: x.title, t: +new Date(x.modified || 0), s: isSample(x), html: deckCard(x, ic) }));
    /* 원래 순서(새로 고친 순) 그대로, 견본만 맨 뒤 */
    const ord = new Map(list.map((x, i) => [x.title, i]));
    const pos = c => c.html.indexOf('pc-grp') > 0 ? Math.min(...g.get(c.k).map(y => ord.get(y.x.title))) : ord.get(c.k);
    return cards.sort((a, b) => (a.s ? 1 : 0) - (b.s ? 1 : 0) || pos(a) - pos(b)).map(c => c.html).join('');
  }
  const groupCard = (k, v, ic) => `<article class="pc-c pc-grp"><span class="pp-ic">${ic}</span><div class="pp-n"><b>${E(k)}</b><small>${v.map(y => y.h).join(' · ')}시간 교안 ${v.length}개 · ${v.map(y => (y.x.slides || '?') + '장').join(' / ')}</small></div>
        <div class="pc-b pc-hrs">${v.map(y => `<span class="pc-hr"><a class="pc-go" href="play.html?deck=${encodeURIComponent(y.x.id)}" data-go title="${E(y.x.title)} 발표">▶ ${y.h}시간</a><a class="pc-ed" href="studio.html?deck=${encodeURIComponent(y.x.id)}" data-go title="${E(y.x.title)} 편집" aria-label="${y.h}시간 교안 편집">편집</a></span>`).join('')}</div></article>`;
  const subTile = (k, name, list, extra, full) => `<button class="pp-t${list.length ? '' : ' empty'}" data-sub="${E(k)}"${full ? ` data-full="${E(full)}" data-dn="${list.length}"` : ''}><span class="pp-ic">${IC.folder}</span><span class="pp-n"><b>${E(name)}</b><small>${list.length ? `교안 ${list.length}개` : '비어 있음'}</small></span><ul>${list.slice().sort(newest).slice(0, 3).map(x => `<li>${E(x.title)}</li>`).join('') || `<li class="none">${extra || '아직 자료가 없습니다'}</li>`}</ul></button>`;
  /* ── 파일 보관함(비공개 저장소) — 폴더 화면마다 바로가기 칸 + 화면에 끌어다 놓으면 이 폴더에 올리기 ── */
  const IC_FILE = '<svg viewBox="0 0 24 24"><path d="M6 3.5h8l4.5 4.5v12.5H6Z"/><path d="M14 3.5V8h4.5"/><rect x="9" y="12.5" width="6" height="5" rx="1"/><path d="M10.5 12.5v-1a1.5 1.5 0 0 1 3 0v1"/></svg>';
  const filesTile = (folder, inTools) => (inTools ? '' : head('바로가기')) + toolTile('files', IC_FILE, '파일 보관함', '한글 · PDF · 엑셀 — 비공개').replace('class="pp-t tool"', 'class="pp-t tool fl-tile" data-ff="' + E(folder) + '"');
  async function filesCount(folder) {
    if (typeof KKFiles === 'undefined') return; const el = document.querySelector('.fl-tile small'); if (!el) return;
    const st = await KKFiles.state(); if (st === 'notoken') { el.textContent = 'GitHub 연결 후 사용 · 비공개'; return; } if (st !== 'ok') { el.textContent = '토큰에 비공개 저장소 추가 필요'; return; }
    try { const ix = KKFiles.cached() || await KKFiles.readIndex(); const n = KKFiles.inFolder(ix, folder, true).length; if (el.isConnected) el.textContent = n ? `파일 ${n}개 · 비공개` : '비어 있음 · 끌어다 놓아 올리기';
      /* 세부 폴더 화면: 들어 있는 파일을 바로 보여 준다(더 깊은 폴더의 파일은 폴더 이름과 함께) */
      const pf = $('ppFiles');
      if (pf && pf.isConnected) { const base = pf.dataset.f; let fl = KKFiles.inFolder(ix, base, true).sort((a, b) => (a.folder || '').localeCompare(b.folder || '', 'ko') || a.name.localeCompare(b.name, 'ko'));
        if (fl.length) { const nd = $('ppNoDeck'); if (nd) nd.remove();
          /* 파일이 많으면(30개 넘게) 이 폴더 바로 안의 파일만 늘어놓고, 더 깊은 폴더는 폴더 칸으로 묶는다 */
          let groups = ''; const SEPF = KKFiles.SEP;
          if (fl.length > 30) { const g = new Map(); fl.forEach(x => { const f = x.folder || ''; if (f === base) return; const k = f.slice(base.length + SEPF.length).split(SEPF)[0]; g.set(k, (g.get(k) || 0) + 1); });
            if (g.size) { groups = `<div class="pp-fl">${[...g].map(([k, n]) => `<a class="pp-fi grp" href="files.html#${encodeURIComponent(base + SEPF + k)}"><span class="pp-fk fold">폴더</span><span class="pp-fn"><b>${E(k)}</b><small>파일 ${n}개</small></span></a>`).join('')}</div>`; fl = fl.filter(x => (x.folder || '') === base); } }
          pf.innerHTML = `<h2 class="pc-h">파일 ${KKFiles.inFolder(ix, base, true).length}개 <small>비공개 · 누르면 앱에서 바로 보기</small></h2>${groups}${fl.length ? `<div class="pp-fl">${fl.map(x => { const k = KKFiles.kind(x.ext), rest = (x.folder || '') === base ? '' : (x.folder || '').slice(base.length + KKFiles.SEP.length).split(KKFiles.SEP).join(' › ');
            return `<a class="pp-fi" data-fid="${E(x.id)}" href="files.html#${encodeURIComponent(x.folder || '')}"><span class="pp-fk ${k[1]}">${E(k[0])}</span><span class="pp-fn"><b>${E(x.name)}</b><small>${rest ? `📁 ${E(rest)} · ` : ''}${KKFiles.size(x.size)}</small></span></a>`; }).join('')}</div>` : ''}`;
          pf.querySelectorAll('[data-fid]').forEach(a => { const it = fl.find(z => z.id === a.dataset.fid); if (!it || typeof KKView === 'undefined' || !KKView.can(it)) return; a.onclick = e => { e.preventDefault(); if (typeof KKLOG !== 'undefined') KKLOG.add('file', '파일 보기 — ' + it.name, 'files.html#' + encodeURIComponent(it.folder || '')); KKView.open(it); }; }); } }
      /* 세부 폴더 칸에도 파일 수 · 파일 이름 */
      document.querySelectorAll('.pp-t[data-full]').forEach(t => { const fl = KKFiles.inFolder(ix, t.dataset.full, true); if (!fl.length) return; const dn = +t.dataset.dn || 0, sm = t.querySelector('.pp-n small'); t.classList.remove('empty');
        if (sm) sm.textContent = (dn ? `교안 ${dn}개 · ` : '') + `파일 ${fl.length}개`;
        if (!dn) { const ul = t.querySelector('ul'); if (ul) ul.innerHTML = fl.slice().sort((a, b) => String(b.added || '').localeCompare(String(a.added || ''))).slice(0, 3).map(x => `<li>${E(x.name.replace(/\.[a-z0-9]{1,6}$/i, ''))}</li>`).join(''); } });
    } catch (e) { }
  }
  let dropTo = '', dropN = 0;
  const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  const onSec = () => view === 'sec' && dropTo && box.isConnected;
  addEventListener('dragenter', e => { if (!hasFiles(e) || !onSec()) return; e.preventDefault(); dropN++; box.classList.add('fl-drag'); box.dataset.dropTo = dropTo.split(' / ').join(' › '); });
  addEventListener('dragover', e => { if (!hasFiles(e) || !onSec()) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  addEventListener('dragleave', e => { if (!hasFiles(e)) return; if (--dropN <= 0) { dropN = 0; box.classList.remove('fl-drag'); } });
  addEventListener('drop', e => { if (!hasFiles(e) || !onSec()) return; e.preventDefault(); dropN = 0; box.classList.remove('fl-drag'); const fl = [...e.dataTransfer.files]; if (fl.length) dropUp(fl, dropTo); });
  function note(html, keep) { let n = document.getElementById('flNote'); if (!n) { n = document.createElement('div'); n.id = 'flNote'; n.className = 'fl-note'; document.body.appendChild(n); } n.innerHTML = html; n.hidden = false; clearTimeout(note.t); if (!keep) note.t = setTimeout(() => { n.hidden = true; }, 6000); return n; }
  async function dropUp(fl, folder) {
    if (typeof KKFiles === 'undefined') return; const go = `<a href="files.html#${encodeURIComponent(folder)}">파일 보관함 열기</a>`;
    const st = await KKFiles.state(); if (st !== 'ok') { note(`${st === 'notoken' ? '이 기기에 GitHub 연결이 없어 올리지 못했습니다.' : '토큰이 비공개 저장소를 열 수 없어 올리지 못했습니다.'} ${go} 에서 안내를 확인해 주세요.`); return; }
    const ok = fl.filter(f => f.size <= KKFiles.MAXB); if (ok.length < fl.length) note('50MB 가 넘는 파일은 뺐습니다', true);
    if (!ok.length) return;
    try { note(`「${E(folder.split(' / ').join(' › '))}」 에 ${ok.length}개 올리는 중…`, true); const a = await KKFiles.upload(ok, folder, m => note(`${E(m)}…`, true));
      if (typeof KKLOG !== 'undefined') KKLOG.add('file', `파일 올리기 — ${a[0] ? a[0].name : ''}${a.length > 1 ? ` 외 ${a.length - 1}개` : ''}`, 'files.html#' + encodeURIComponent(folder));
      note(`<b>${a.length}개를 올렸습니다</b> — ${E(a.map(x => x.name).slice(0, 2).join(', '))}${a.length > 2 ? ' …' : ''} · ${go}`); filesCount(folder); }
    catch (er) { note(`올리지 못했습니다: ${E(er.message)} · ${go}`); }
  }
  const toolTile = (id, ic, t, d) => `<button class="pp-t tool" data-tool="${id}"><span class="pp-ic">${ic}</span><span class="pp-n"><b>${E(t)}</b><small>${E(d)}</small></span></button>`;
  const head = t => `<h2 class="pc-h">${t}</h2>`;
  const after = () => { $('ppGrid').querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', () => done())); };
  const privNote = '<p class="pc-priv">이 폴더의 교안은 <b>비공개 저장소</b>(kkang-private)에 저장되어 관리자만 열 수 있습니다. 교안에 새로 넣는 그림도 비공개 저장소에 올라갑니다.</p>';
  function setView(v) { orbitStop(); view = v; box.className = 'start is-ppt is-sec'; box.scrollTop = 0; setTimeout(() => { if (view === v) run(); }, 0); }
  async function listAll() { let all = []; try { all = await TSStore.list(); } catch (e) { } return all; }
  /* 폴더 하나 */
  function showSec(sec, sub) {
    if (!sec) return showDash();
    if (sec.kind === 'dash') return showBoard(); if (sec.kind === 'photo') { location.href = 'photos.html'; return; } if (sec.kind === 'set') return showSettings();
    const subObj = sub ? (sec.subs || []).find(x => x.n === sub) || { n: sub } : null;
    const full = sub ? (sec.kind === 'edu' && !subObj.f && !(sec.subs || []).some(x => x.n === sub) ? sub : F.folderOf(sec, subObj)) : sec.n;
    const secH = '#sec=' + encodeURIComponent(sec.n) + (sub ? '|' + encodeURIComponent(sub) : '');
    if (typeof KKLOG !== 'undefined') KKLOG.add('folder', '폴더 — ' + sec.n + (sub ? ' › ' + sub : ''), secH);
    /* 주소 끝에 지금 폴더를 적어 둔다 → 다른 화면에서 [이전] 을 누르면 이 폴더로 돌아온다 */
    try { if (location.hash !== secH) history.replaceState(null, '', location.pathname + location.search + secH); } catch (e) { }
    setView('sec'); box.innerHTML = frame(E(sec.n), sub ? '› ' + E(sub) : '', sub ? sec.n : '첫 화면', true);
    $('ppBack').onclick = () => (sub ? showSec(sec) : showDash()); dropTo = sub ? full : sec.n; $('ppAll').onclick = () => enter(full === sec.n && sec.kind === 'edu' ? tapF('') : tapF(full));
    (async () => {
      const all = await listAll(); let html = '';
      if (sub) {
        const list = all.filter(x => (x.folder || '') === full || F.under(x.folder, full) && x.folder !== full).sort(newest);
        html = filesTile(full) + (full === '업무보고 / 초과근무' ? toolTile('ot', IC.doc || IC.deck, '초과근무 결과보고 서식 채우기', '가족의 날 · 주말 — 칸만 채우면 한글 파일 완성') : '') + `<div class="pp-files" id="ppFiles" data-f="${E(full)}"></div>` + (list.length ? head('교안') + deckCards(list, IC[sec.ic] || IC.deck) : `<p class="pp-wait" id="ppNoDeck">「${E(sub)}」 에 아직 자료가 없습니다.<br>교안 목록에서 교안의 <b>[⋯] → 폴더 옮기기</b> 를 누르고 <b>${E(full)}</b> 을 고르면 여기에 나옵니다.</p>`);
      } else {
        /* 바로가기 */
        let tools = '';
        if (sec.kind === 'edu') tools = toolTile('ppt', IC.deck, '전체 교안', `교안 ${all.filter(x => F.sectionOf(x.folder) === EDU).length}개`) + toolTile('recent', IC.clock, '최근 연 교안', '최근에 연 순서') + ((A ? A.state : 'unset') !== 'guest' ? toolTile('new', IC.plus, '새 교안', '빈 교안 만들기') : '');
        if (sec.kind === 'me') { const sch = lsj('kkang:schedule', []), nt = lsj('kkang:notes', []), td = ymdS(new Date()); tools = toolTile('sch', IC.cal, '스케줄', `오늘 일정 ${Array.isArray(sch) ? sch.filter(x => x.date === td).length : 0}건`) + toolTile('notes', IC.note, '업무수첩', `메모 ${Array.isArray(nt) ? nt.length : 0}개`) + toolTile('perf', IC.chart, '개인 실적', (a => `${new Date().getFullYear()}년 ${a.filter(x => (x.date || '').slice(0, 4) === String(new Date().getFullYear())).length}건`)((v => Array.isArray(v) ? v : [])(lsj('kkang:perf', [])))) + toolTile('assets', IC.won, '개인 자산', '예금 · 투자 · 부채 · 순자산'); }
        tools += filesTile(sec.n, true);
        (sec.links || []).forEach((l, k) => { tools += `<a class="pp-t tool" href="${E(l.u)}" target="_blank" rel="noopener"><span class="pp-ic">${IC.law}</span><span class="pp-n"><b>${E(l.t)}</b><small>새 창으로 열기 ↗</small></span></a>`; });
        /* 세부 폴더 — 정해 둔 것 + 이 폴더 안에 새로 생긴 것 */
        const subs = (sec.subs || []).map(x => ({ k: x.n, name: x.n, full: F.folderOf(sec, x), list: all.filter(d => F.under(d.folder, F.folderOf(sec, x))) }));
        const known = new Set(subs.map(x => x.k));
        all.forEach(d => { const f = d.folder || ''; if (f.indexOf(sec.n + F.SEP) === 0) { const k = f.slice(sec.n.length + F.SEP.length).split(F.SEP)[0]; if (!known.has(k)) { known.add(k); subs.push({ k, name: k, full: sec.n + F.SEP + k, list: all.filter(z => F.under(z.folder, sec.n + F.SEP + k)) }); } } });
        if (sec.kind === 'edu') { const legacy = {}; all.forEach(d => { const f = d.folder || ''; if (f && F.sectionOf(f) === EDU && f.indexOf(sec.n + F.SEP) !== 0) (legacy[f] = legacy[f] || []).push(d); }); Object.keys(legacy).sort((a, b) => a.localeCompare(b, 'ko')).forEach(f => subs.push({ k: f, name: f, list: legacy[f] })); }
        const direct = all.filter(d => (d.folder || '') === sec.n || (sec.kind === 'edu' && !d.folder)).sort(newest);
        html = (tools ? head('바로가기') + tools : '') + (subs.length ? head('세부 폴더') + subs.map(x => subTile(x.k, x.name, x.list, '', x.full)).join('') : '') + (direct.length ? head(sec.kind === 'edu' ? '폴더 없는 교안' : '교안') + deckCards(direct, IC[sec.ic] || IC.deck) : '') + (sec.priv ? privNote : '');
      }
      $('ppGrid').innerHTML = html; after(); filesCount(sub ? full : sec.n);
      $('ppGrid').querySelectorAll('[data-sub]').forEach(b => { b.onclick = () => showSec(sec, b.dataset.sub); });
      const T = { ot: () => { done(); location.href = 'overtime.html'; }, files: () => { location.href = 'files.html#' + encodeURIComponent(sub ? full : sec.n); }, ppt: () => enter(tapF('')), recent: () => enter(tap('[data-nav="recent"]')), new: () => enter(tap('#btNew')), sch: () => { location.href = 'schedule.html'; }, notes: () => { location.href = 'notes.html'; }, perf: () => { location.href = 'perf.html'; }, assets: () => { location.href = 'assets.html'; } };
      $('ppGrid').querySelectorAll('[data-tool]').forEach(b => { b.onclick = T[b.dataset.tool]; });
    })();
    setTimeout(() => { const g = $('ppBack'); if (g) g.focus({ preventScroll: true }); }, 60);
  }
  /* 대시보드 — 오늘 일정 · 최근 메모 · 이어서 발표 · 폴더 현황 */
  const bdCal = {}; /* 대시보드 달력이 보던 달 · 고른 날 (다시 열어도 유지) */
  function showBoard() {
    setView('board'); box.innerHTML = frame('대시보드', '오늘 한눈에', '첫 화면', false); $('ppBack').onclick = showDash;
    (async () => {
      const all = await listAll(), td = ymdS(new Date()), sch = (a => Array.isArray(a) ? a : [])(lsj('kkang:schedule', [])), nt = (a => Array.isArray(a) ? a : [])(lsj('kkang:notes', []));
      const todayOf = sch => ({ today: sch.filter(x => x.date === td).sort((a, b) => (a.start || '').localeCompare(b.start || '')), up: sch.filter(x => x.date > td).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))).slice(0, 3) });
      const rec = lsj('taestep:recent', []).map(id => all.find(x => x.id === id)).filter(Boolean).slice(0, 3);
      const notes = nt.slice().sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.updated || '').localeCompare(a.updated || '')).slice(0, 4);
      const li = (a, f, none) => a.length ? `<ul>${a.map(f).join('')}</ul>` : `<ul><li class="none">${none}</li></ul>`;
      const ev = x => `<li><b>${x.start ? E(x.start) : '종일'}</b> ${E(x.title)}${x.place ? ` · ${E(x.place)}` : ''}</li>`;
      const md = v => { const d = new Date(v + 'T00:00'); return `${d.getMonth() + 1}.${d.getDate()}`; };
      const card = (id, ic, t, d, body, cls) => `<button class="pp-t bd${cls ? ' ' + cls : ''}" data-b="${id}"><span class="pp-ic">${ic}</span><span class="pp-n"><b>${t}</b><small>${d}</small></span>${body}</button>`;
      const cnt = {}; all.forEach(x => { const s = F.sectionOf(x.folder); if (s) cnt[s.n] = (cnt[s.n] || 0) + 1; });
      /* 방금 전 확인한 일 — 지난 접속(30분 넘게 쉬기 전)에 한 일 */
      const LG = typeof KKLOG !== 'undefined' ? KKLOG : null, ses = LG ? LG.sessions() : [], live = ses[0] && Date.now() - ses[0].to < (LG ? LG.GAP : 0);
      const prev = live ? ses[1] : ses[0], now = live ? ses[0] : null, WD = ['일', '월', '화', '수', '목', '금', '토'];
      const hm = t => { const d = new Date(t); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; }, dd = t => { const d = new Date(t), y = new Date(); y.setDate(y.getDate() - 1); return ymdS(d) === ymdS(new Date()) ? '오늘' : ymdS(d) === ymdS(y) ? '어제' : `${d.getMonth() + 1}.${d.getDate()}(${WD[d.getDay()]})`; };
      const KI = { open: IC.note, play: IC.play, edit: IC.deck, save: IC.check, photo: IC.photo, folder: IC.folder };
      const acts = (s, n) => s.items.slice(0, n).map(e => `<li><button class="bd-act" data-h="${E(e.h || '')}"><i>${KI[e.k] || IC.folder}</i><span>${E(e.x)}</span><time>${hm(e.t)}</time></button></li>`).join('');
      const recent = `<div class="pp-t bd wide recent"><span class="pp-ic">${IC.clock}</span><span class="pp-n"><b>방금 전 확인한 일</b><small>${prev ? `지난 접속 · ${dd(prev.from)} ${hm(prev.from)}~${hm(prev.to)}` : '아직 기록이 없습니다'}</small></span>
        ${prev ? `<ul class="bd-acts">${acts(prev, 8)}</ul>${prev.items.length > 8 ? `<p class="bd-sub">… 그 밖에 ${prev.items.length - 8}건</p>` : ''}` : '<ul><li class="none">폴더를 열거나 교안 · 일정 · 메모 · 사진을 다루면, 다음 접속 때 여기서 이어서 볼 수 있습니다</li></ul>'}
        ${now && now.items.length ? `<p class="bd-sub">이번 접속</p><ul class="bd-acts">${acts(now, 4)}</ul>` : ''}
        <p class="bd-note">이 기기에서 한 일만 남습니다${ses.length ? ' · <a href="#" id="bdClr">기록 지우기</a>' : ''}</p></div>`;
      const WDn = ['일', '월', '화', '수', '목', '금', '토'], now0 = new Date();
      const todayCard = () => { const { today, up } = todayOf((a => Array.isArray(a) ? a : [])(lsj('kkang:schedule', []))); return card('sch', IC.cal, `오늘 일정 <span class="bd-date">${now0.getMonth() + 1}월 ${now0.getDate()}일 (${WDn[now0.getDay()]})</span>`, `${today.length}건`, li(today, ev, '오늘은 일정이 없습니다 — 아래 달력에서 바로 적을 수 있습니다') + (up.length ? `<p class="bd-sub">다가오는 일정</p>` + li(up, x => `<li><b>${md(x.date)}</b> ${E(x.title)}</li>`, '') : ''), 'wide today'); };
      /* 위에서부터: 오늘 일정 → 달력형 스케줄 → 방금 전 확인한 일 → … */
      $('ppGrid').innerHTML = `<div class="bd-slot" id="bdToday">${todayCard()}</div>`
        + `<div class="pp-t bd wide bd-cal"><div class="bd-calh"><span class="pp-ic">${IC.cal}</span><span class="pp-n"><b>스케줄</b><small>날짜를 누르면 그 자리에서 바로 적을 수 있습니다</small></span><a class="bd-more" href="schedule.html">스케줄 화면 ›</a></div><div id="bdCal"></div></div>`
        + recent
        + card('play', IC.play, '이어서 발표', rec[0] ? E(rec[0].title) : '최근에 연 교안이 없습니다', li(rec, x => `<li>${E(x.title)}</li>`, '교안을 열면 여기에 나옵니다'))
        + card('notes', IC.note, '최근 메모', `업무수첩 ${nt.length}개`, li(notes, x => `<li>${x.pin ? '📌 ' : ''}${E(x.title || '(제목 없음)')}</li>`, '아직 메모가 없습니다'))
        + head('폴더 현황') + SECS.filter(s => !s.kind || s.kind === 'edu' || s.kind === 'me').map(s => `<button class="pp-t mini" data-s="${E(s.n)}"><span class="pp-ic">${IC[s.ic]}</span><span class="pp-n"><b>${E(s.n)}</b><small>자료 ${cnt[s.n] || 0}개</small></span></button>`).join('');
      after();
      const bindToday = () => { const b = $('bdToday').querySelector('[data-b]'); if (b) b.onclick = () => { location.href = 'schedule.html'; }; };
      if (typeof KKCal !== 'undefined') KKCal.mount($('bdCal'), { state: bdCal, onChange: () => { $('bdToday').innerHTML = todayCard(); bindToday(); } });
      $('ppGrid').querySelectorAll('[data-s]').forEach(b => { b.onclick = () => showSec(SECS.find(s => s.n === b.dataset.s)); });
      const B = { sch: () => { location.href = 'schedule.html'; }, notes: () => { location.href = 'notes.html'; }, play: () => { if (rec[0]) { done(); location.href = 'play.html?deck=' + encodeURIComponent(rec[0].id); } else showSec(EDU); } };
      $('ppGrid').querySelectorAll('[data-b]').forEach(b => { b.onclick = B[b.dataset.b]; });
      $('ppGrid').querySelectorAll('.bd-act').forEach(b => { b.onclick = () => { const h = b.dataset.h; if (!h) return;
        if (h.indexOf('#sec=') === 0) { const [a, s] = h.slice(5).split('|').map(decodeURIComponent); return showSec(SECS.find(x => x.n === a), s || undefined); }
        if (/^(play|studio)\.html/.test(h)) done(); location.href = h; }; });
      if ($('bdClr')) $('bdClr').onclick = e => { e.preventDefault(); if (confirm('이 기기의 활동 기록을 지울까요?')) { LG.clear(); showBoard(); } };
    })();
  }
  /* 효과 켜기 · 끄기 단추 (관리자 첫 화면의 작은 단추) */
  function fxBtn(b) {
    if (!b || !window.KKFX) { if (b) b.hidden = true; return; }
    const paint = () => { const on = KKFX.on(); b.innerHTML = KKFX.icon(!on) ; b.title = on ? '움직이는 효과 멈추기' : '움직이는 효과 다시 켜기'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', on ? 'false' : 'true'); b.classList.toggle('off', !on); };
    paint(); b.onclick = () => { KKFX.set(!KKFX.on()); paint(); const t = document.getElementById('toast'); if (t) { t.textContent = KKFX.on() ? '움직이는 효과를 다시 켰습니다' : '움직이는 효과를 멈췄습니다 (설정에서도 바꿀 수 있어요)'; t.className = 'toast'; t.hidden = false; clearTimeout(fxBtn.t); fxBtn.t = setTimeout(() => { t.hidden = true; }, 2200); } };
    addEventListener('kkfx', paint);
  }
  /* 설정 */
  function showSettings() {
    setView('set'); box.innerHTML = frame('설정', '', '첫 화면', false); $('ppBack').onclick = showDash;
    const st = A ? A.state : 'unset';
    $('ppGrid').innerHTML = toolTile('dev', IC.check, '이 기기 점검', '화면 · 소리 · 연결이 잘 되는지')
      + toolTile('gh', IC.key, 'GitHub 연결', '교안 저장에 쓰는 연결(토큰)')
      + (A && A.isSet && st === 'admin' ? toolTile('pw', IC.key, '관리자 비밀번호 바꾸기', '다른 기기에는 1~2분 뒤부터') : '')
      + (A && !A.isSet ? toolTile('pwset', IC.key, '관리자 비밀번호 정하기', '아직 비밀번호가 없습니다') : '')
      + toolTile('fx', IC.check, window.KKFX && !KKFX.on() ? '움직이는 효과 켜기' : '움직이는 효과 멈추기', window.KKFX && !KKFX.on() ? '지금 멈춰 있음 · 누르면 다시 움직임' : '불꽃 · 유성 · 번개 · 회전 · 반짝이')
      + (st === 'admin' && window.KKBackup ? toolTile('bk', IC.down, '백업 받기', '교안 · 업무보고 · 사진 · 파일 · 이 기기 기록 · ' + KKBackup.lastText()) : '')
      + toolTile('inst', IC.down, '앱 설치', '바탕화면 · 홈 화면에 추가')
      + toolTile('first', IC.home, '로그인 화면', '게스트 · 관리자 고르기로')
      + (st === 'admin' ? toolTile('out', IC.out, '로그아웃', '이 기기에서 관리자 나가기') : '');
    const S = { bk: () => KKBackup.run(), fx: () => { KKFX.set(!KKFX.on()); showSettings(); }, dev: () => { done(); location.href = 'device.html'; }, gh: () => enter(tap('#btGh')), inst: () => enter(tap('#btInstall')), first: showPick,
      pw: () => A.askSet('change', () => {}), pwset: () => A.askSet('first', () => location.reload()), out: () => A.askLogout({}, () => { ss(null); location.reload(); }) };
    $('ppGrid').querySelectorAll('[data-tool]').forEach(b => { b.onclick = S[b.dataset.tool]; });
  }
  const showPpt = () => showSec(EDU);
  function showDash() {
    view = 'dash'; ss('dash'); try { if (location.hash.indexOf('#sec=') === 0) history.replaceState(null, '', location.pathname + location.search); } catch (e) { } box.className = 'start is-dash'; box.innerHTML = DASH(); run();
    $('stMain').onclick = showPpt; $('stFirst').onclick = showPick;
    fxBtn($('stFx'));
    if (typeof KKAgent !== 'undefined') KKAgent.mount([$('stAgent'), $('stAgent2')], { sec: (n, sub) => showSec(SECS.find(s => s.n === n), sub), settings: showSettings, board: showBoard, first: showPick, newDeck: () => enter(tap('#btNew')), list: () => enter(tapF('')), done });
    if (A && A.state === 'admin') { const o = $('stOut'); o.hidden = false; o.onclick = () => A.askLogout({}, () => { ss(null); location.reload(); }); }
    paint(); setTimeout(() => { const g = $('stMain'); if (g) g.focus({ preventScroll: true }); }, 60);
  }
  /* 원판 회전: 단추 i 의 각도 = 기준 + (i - ang) × 한 칸. 가만히 있을 때 앞쪽 두 칸이 가운데 KKANG PPT 양옆(아래 비스듬히)에 오게 반 칸 비켜 둔다.
     원판(타원) 중심 · 반지름은 st-ring 그림과 같게: 무대 높이의 74.6%, 가로 반지름 43%, 세로 반지름 16.1% */
  let orbitStop = () => { };
  function orbit(nodes) {
    orbitStop();
    const stage = $('stStage'), els = [...$('stNodes').children], N = els.length; if (!N) return;
    const STEP = 2 * Math.PI / N, BASE = Math.PI / 2 + STEP / 2; let CX = 50, CY = 74.6, RX = 43, RY = 16.1;
    /* 원판 그림(st-ring)의 실제 자리에서 타원을 잰다(화면 모양마다 무대 비율이 다르다). 바깥 점선 타원: 가로 430/1000, 세로 113/300 */
    const ring = stage.querySelector('.st-ring'), mainB = $('stMain');
    const geo = () => { const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H || !ring) return; const rw = ring.clientWidth || W, rh = ring.getBoundingClientRect().height || rw * .3, top = H - rh - parseFloat(getComputedStyle(ring).bottom || 0);
      CX = 50; CY = (top + rh / 2) / H * 100; RX = 46.5 * rw / W; RY = rh * 113 / 300 / H * 100 * 1.22; /* 단추는 점선보다 조금 바깥 타원 */ if (mainB) mainB.style.top = CY + '%'; };
    geo(); const onRs = () => { geo(); place(); }; addEventListener('resize', onRs);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ang = 0, target = 0, raf = 0, drag = null, moved = false, last = Date.now() - 9000, hover = false, ptrAt = 0, hoverNode = false, autoRaf = 0, autoT = 0, mouseAt = 0;
    const place = () => els.forEach((el, i) => {
      const th = BASE + (i - ang) * STEP, sn = Math.sin(th), t = (sn + 1) / 2;
      /* 픽셀 단위로 끊기지 않게(흔들림 없이) 소수점 자리까지 transform 으로 옮긴다 */
      const W = stage.clientWidth, H = stage.clientHeight, px = (CX + RX * Math.cos(th)) / 100 * W, py = (CY + RY * sn) / 100 * H;
      el.style.left = '0'; el.style.top = '0'; el.style.scale = ''; el.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) scale(${(0.5 + 0.5 * t).toFixed(4)})`;
      el.style.opacity = (0.3 + 0.7 * t).toFixed(3); const z = String(Math.round(t * 100)); if (el.style.zIndex !== z) el.style.zIndex = z;
      const bk = t < 0.3; if (el.classList.contains('back') !== bk) { el.classList.toggle('back', bk); el.tabIndex = bk ? -1 : 0; }
    });
    const loop = () => { const d = target - ang; if (Math.abs(d) < 0.002) { ang = target; place(); raf = 0; return; } ang += d * (calm ? 1 : 0.14); place(); raf = requestAnimationFrame(loop); };
    const go = v => { target = v; if (!raf) raf = requestAnimationFrame(loop); };
    place();
    const down = e => { if (e.button > 0) return; ptrAt = Date.now(); drag = { x: e.clientX, y: e.clientY, a: ang, w: stage.clientWidth * RX / 100, id: e.pointerId, on: false }; moved = false; };
    const move = e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { const th = e.pointerType === 'mouse' ? 8 : 16; /* 손가락은 조금 흔들려도 누름으로 */ if (Math.abs(dx) < th || Math.abs(dx) < Math.abs(dy)) return; drag.on = true; moved = true; try { stage.setPointerCapture(e.pointerId); } catch (er) { } stage.classList.add('dragging'); }
      e.preventDefault(); if (raf) { cancelAnimationFrame(raf); raf = 0; } ang = drag.a + dx / drag.w / STEP; target = ang; place(); };
    const up = e => { if (!drag || e.pointerId !== drag.id) return; const was = drag.on, d = ang - drag.a; drag = null; stage.classList.remove('dragging'); if (was) { last = Date.now(); go(Math.abs(d) >= 0.15 && Math.abs(d) < 0.5 ? (d > 0 ? Math.ceil(ang) : Math.floor(ang)) : Math.round(ang)); } }; /* 조금만 밀어도 한 칸 넘어간다 */
    stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', move); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    const clickGuard = e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }; stage.addEventListener('click', clickGuard, true);
    els.forEach((el, i) => { el.onclick = () => nodes[i].go(); el.addEventListener('focus', () => { if (Date.now() - ptrAt < 800) return; /* 손가락 · 마우스로 누를 때는 돌리지 않는다(키보드 Tab 이동 때만) */ const want = i - (Math.abs(((i - Math.round(ang)) % N + N) % N) <= N / 2 ? 0 : 0); const k = Math.round(ang); let d = ((i - k) % N + N) % N; if (d > N / 2) d -= N; if (d !== 0 && d !== -1) { last = Date.now(); go(k + d); } }); });
    const key = e => { if (!box.isConnected || !document.getElementById('stNodes')) return; if (e.key === 'ArrowLeft') { last = Date.now(); go(Math.round(target) - 1); } else if (e.key === 'ArrowRight') { last = Date.now(); go(Math.round(target) + 1); } };
    document.addEventListener('keydown', key);
    /* 마우스 휠 · 노트북 터치패드로도 돌린다: 한 번 굴리면 한 칸 */
    let wAcc = 0, wAt = 0;
    const wheel = e => { const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (!d) return; e.preventDefault();
      const px = e.deltaMode === 1 ? d * 40 : e.deltaMode === 2 ? d * 400 : d; wAcc += px; const now = Date.now();
      if (Math.abs(wAcc) >= 40 && now - wAt > 160) { wAt = now; last = now; go(Math.round(target) + (wAcc > 0 ? 1 : -1)); wAcc = 0; }
      clearTimeout(wheel.t); wheel.t = setTimeout(() => { wAcc = 0; }, 220); };
    stage.addEventListener('wheel', wheel, { passive: false });
    /* 관리자 화면에 들어오면 바로 돈다. 마우스를 움직이면 멈추고, 멈춘 뒤 1초가 지나면 다시 돈다.
       끌기 · 휠 · 키로 돌렸을 때는 3초 뒤, 폴더 단추 위에 마우스를 올려 두면 그동안 멈춘다 */
    const mouse = e => { if (e.pointerType === 'mouse') mouseAt = Date.now(); }; document.addEventListener('pointermove', mouse, { passive: true });
    els.forEach(el => { el.addEventListener('pointerenter', () => { hoverNode = true; }); el.addEventListener('pointerleave', () => { hoverNode = false; last = Date.now(); }); });
    stage.addEventListener('pointerdown', () => { last = Date.now(); });
    const auto = now => { if (!stage.isConnected) return; const dt = Math.min(.05, (now - (autoT || now)) / 1000); autoT = now;
      const nw = Date.now(); if (!calm && !(window.KKFX && !KKFX.on()) && !(window.KKScroll && KKScroll.busy()) && !drag && !hoverNode && !raf && nw - last > 3000 && nw - mouseAt > 1000 && document.visibilityState !== 'hidden') { const k = Math.min(1, (nw - last - 3000) / 1500, (nw - mouseAt - 1000) / 400); ang -= .135 * k * dt; target = ang; place(); }
      autoRaf = requestAnimationFrame(auto); };
    autoRaf = requestAnimationFrame(auto);
    stage.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; }); stage.addEventListener('pointerleave', () => { hover = false; });
    orbitStop = () => { removeEventListener('resize', onRs); document.removeEventListener('keydown', key); document.removeEventListener('pointermove', mouse); if (raf) cancelAnimationFrame(raf); cancelAnimationFrame(autoRaf); };
  }
  async function paint() {
    const st = A ? A.state : 'unset', adm = st === 'admin' || st === 'unset', guest = A && A.isGuest;
    let all = []; try { all = await TSStore.list(); } catch (e) { }
    if (guest) all = all.filter(x => x.where === 'repo' && A.guestCan(x.folder));
    if (!$('stGreet')) return; /* 그사이 폴더 화면으로 넘어갔으면 그리지 않는다 */
    $('stGreet').innerHTML = guest ? (all.length ? `안녕하세요. 게스트로 볼 수 있는 교안이 <b>${all.length}개</b> 있습니다.` : `안녕하세요. 게스트에게 공유된 교안이 아직 없습니다.<small>교안을 「게스트 공유」 폴더에 넣으면 여기에서 볼 수 있습니다.</small>`) : '';
    if (!guest) $('stGreet').hidden = true; /* 관리자 화면에는 인사말을 두지 않는다(화면을 가린다) */
    const rec = lsj('taestep:recent', []).map(id => all.find(x => x.id === id)).filter(Boolean)[0];
    const c = $('stCont'); if (rec) { c.hidden = false; c.href = 'play.html?deck=' + encodeURIComponent(rec.id); c.innerHTML = `<small>이어서 보기</small><b>${E(rec.title)}</b><i>▶ 발표</i>`; c.onclick = () => done(); }
    /* 원판 둘레의 10개 폴더 — 옆으로 밀거나(끌기) ← → 키로 돌릴 때만 돈다 */
    const sch = lsj('kkang:schedule', []), td = (d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`)(new Date());
    const todayN = Array.isArray(sch) ? sch.filter(x => x.date === td).length : 0;
    const cnt = {}; all.forEach(x => { const s = F.sectionOf(x.folder); if (s) cnt[s.n] = (cnt[s.n] || 0) + 1; });
    const nodes = SECS.map(sec => ({ ic: IC[sec.ic], t: sec.n, d: sec.kind === 'dash' ? (todayN ? `오늘 일정 ${todayN}건` : sec.d) : sec.kind === 'photo' ? ((n => n > 0 ? `사진 ${n}장` : sec.d)(+localStorage.getItem('kkang:photoN') || 0)) : cnt[sec.n] ? `자료 ${cnt[sec.n]}개` : sec.d, go: () => showSec(sec) }));
    $('stNodes').innerHTML = nodes.map((n, i) => `<button class="st-node" style="--d:${i * .2}s" data-i="${i}"><span class="st-nic">${n.ic}</span><b>${E(n.t)}</b><small>${E(n.d)}</small></button>`).join('');
    orbit(nodes);
  }
  const begin = () => { if (!(view === 'dash' && (!A || A.isAdmin))) return showPick(); const h = location.hash; showDash();
    if (h.indexOf('#sec=') === 0) { const [a, b] = h.slice(5).split('|').map(decodeURIComponent), sec = SECS.find(x => x.n === a); if (sec && !/^(photo)$/.test(sec.kind || '')) showSec(sec, b || undefined); } };
  if (A) A.ready.then(begin); else begin();
})();
