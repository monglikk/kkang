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
  const DASH = () => `${BG}
    <header class="st-top">
      <div class="st-hello">
        <div class="st-brand"><img src="icon.svg" alt=""><b>KKANG</b></div>
        <h1 class="st-title"><em>소방</em> 교육 · 교안 발표</h1>
        <p class="st-greet" id="stGreet">안녕하세요.</p>
        <a class="st-cont" id="stCont" hidden></a>
      </div>
      <div class="st-side">
        <div class="st-acts"><button class="st-act" id="stFirst">${IC.home}<span>처음 화면</span></button><button class="st-act out" id="stOut" hidden>${IC.out}<span>로그아웃</span></button></div>
        ${CLOCK}
      </div>
    </header>
    <main class="st-stage" id="stStage">
      <div class="st-emblem" aria-hidden="true"><img src="home-bg-warm.webp" alt=""><i class="st-sweep"></i></div>
      <svg class="st-ring" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="stRg" x1="0" x2="1"><stop offset="0" stop-color="#FF8A3D" stop-opacity="0"/><stop offset=".5" stop-color="#FFB86B"/><stop offset="1" stop-color="#FF8A3D" stop-opacity="0"/></linearGradient>
        <radialGradient id="stDisc" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF8A3D" stop-opacity=".22"/><stop offset=".7" stop-color="#FF6A00" stop-opacity=".06"/><stop offset="1" stop-color="#FF6A00" stop-opacity="0"/></radialGradient></defs>
        <ellipse cx="500" cy="150" rx="490" ry="140" fill="url(#stDisc)"/>
        <ellipse vector-effect="non-scaling-stroke" cx="500" cy="150" rx="470" ry="128" fill="none" stroke="rgba(255,170,110,.35)" stroke-width="2"/>
        <ellipse vector-effect="non-scaling-stroke" class="st-dash" cx="500" cy="150" rx="430" ry="113" fill="none" stroke="rgba(255,190,140,.55)" stroke-width="3" stroke-dasharray="6 18"/>
        <ellipse vector-effect="non-scaling-stroke" cx="500" cy="150" rx="300" ry="76" fill="none" stroke="rgba(255,170,110,.22)" stroke-width="2"/>
        <path vector-effect="non-scaling-stroke" class="st-arc" d="M80 170 A 430 113 0 0 0 920 170" fill="none" stroke="url(#stRg)" stroke-width="5" stroke-linecap="round"/>
      </svg>
      <div class="st-nodes" id="stNodes"></div>
      <button class="st-main" id="stMain"><span class="st-main-ic">${IC.deck}</span><b>KKANG PPT <small>교안</small></b></button><p class="st-hint" aria-hidden="true">‹ 옆으로 밀면 돌아갑니다 ›</p>
    </main>
    <p class="st-note" id="stNote">다른 기관 · 공용 컴퓨터에서는 <b>게스트</b>로 쓰고, 관리자로 쓴 뒤에는 꼭 <b>로그아웃</b>하세요.</p>`;
  /* ① 처음 화면 — 게스트 · 관리자 고르기 */
  const PICK = () => `${BG}
    <div class="st-pick">
      <div class="st-brand"><img src="icon.svg" alt=""><b>KKANG</b></div>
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
  let timer = 0; const run = () => { clearInterval(timer); tick(); wx(); timer = setInterval(tick, 1000); };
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
  /* ③ KKANG PPT — 교안 폴더 한눈에 보기. 폴더를 누르면 그 폴더 목록으로 들어간다 */
  function showPpt() {
    orbitStop(); view = 'ppt'; box.className = 'start is-ppt'; box.scrollTop = 0;
    box.innerHTML = `${BG}<header class="pp-top"><button class="st-act" id="ppBack">${IC.back}<span>첫 화면</span></button><h1>KKANG PPT <small>교안 폴더</small></h1><span class="sp"></span><button class="st-act" id="ppAll">${IC.deck}<span>전체 목록 열기</span></button></header>
      <main class="pp-grid" id="ppGrid"><p class="pp-wait">교안을 불러오는 중…</p></main>`;
    $('ppBack').onclick = showDash; $('ppAll').onclick = () => enter(tapF(''));
    (async () => {
      let all = []; try { all = await TSStore.list(); } catch (e) { }
      const by = {}; all.forEach(x => { const f = x.folder || ''; (by[f] = by[f] || []).push(x); });
      const GF = A ? A.GUEST : '';
      const names = Object.keys(by).filter(f => f && !anySec(f)).sort((a, b) => a === GF ? -1 : b === GF ? 1 : a.localeCompare(b, 'ko'));
      const rec = lsj('taestep:recent', []).map(id => all.find(x => x.id === id)).filter(Boolean);
      const tile = (k, name, list, ic, cls) => `<button class="pp-t${cls ? ' ' + cls : ''}" data-k="${E(k)}"><span class="pp-ic">${ic}</span><span class="pp-n"><b>${E(name)}</b><small>교안 ${list.length}개</small></span><ul>${list.slice().sort((a, b) => (b.modified || '').localeCompare(a.modified || '')).slice(0, 3).map(x => `<li>${E(x.title)}</li>`).join('') || '<li class="none">아직 교안이 없습니다</li>'}</ul></button>`;
      $('ppGrid').innerHTML = tile('*', '전체 교안', all.filter(x => !anySec(x.folder)), IC.deck, 'all') + (rec.length ? tile('~', '최근 연 교안', rec, IC.clock, '') : '') + names.map(f => tile(f, f, by[f], IC.folder, f === GF ? 'gst' : '')).join('') + (by[''] ? tile('\u0000', '폴더 없음', by[''], IC.folder, 'none') : '');
      $('ppGrid').querySelectorAll('.pp-t').forEach(b => { b.onclick = () => { const k = b.dataset.k; enter(k === '*' ? tapF('') : k === '~' ? tap('[data-nav="recent"]') : tapF(k)); }; });
    })();
    setTimeout(() => { const g = $('ppBack'); if (g) g.focus({ preventScroll: true }); }, 60);
  }
  /* ④ 정책제안 — 정책제안 폴더의 교안만 따로 모아 본다(KKANG PPT 폴더 화면에서는 빠짐). 교안 파일 · 폴더 이름은 그대로 */
  /* ④ 따로 모아 보는 교안 묶음 — 원판의 단추로 들어가고, KKANG PPT 폴더 화면에서는 빠진다.
     하위 폴더: 폴더 이름을 "묶음 / 하위 폴더" 로 쓴다(예: 업무 인수인계 / 소방학교 지휘역량강화센터). 교안 파일 이름은 그대로 */
  const SECTIONS = [{ n: '정책제안', ic: 'idea', d: '정책 제안 교안' }, { n: '업무 인수인계', ic: 'hand', d: '인수인계 자료' }, { n: '잡동사니', ic: 'box', d: '기타 자료' }];
  const SEP = ' / ', inSec = (f, n) => !!f && (f === n || f.indexOf(n + SEP) === 0), anySec = f => SECTIONS.some(x => inSec(f, x.n));
  function showSec(sec, sub) {
    orbitStop(); view = 'sec'; box.className = 'start is-ppt is-sec'; box.scrollTop = 0;
    const full = sub ? sec.n + SEP + sub : sec.n;
    box.innerHTML = `${BG}<header class="pp-top"><button class="st-act" id="ppBack">${IC.back}<span>${sub ? E(sec.n) : '첫 화면'}</span></button><h1>${E(sec.n)}${sub ? ` <small>› ${E(sub)}</small>` : ' <small>교안</small>'}</h1><span class="sp"></span><button class="st-act" id="ppAll">${IC.folder}<span>목록에서 관리</span></button></header>
      <main class="pp-grid pc-grid" id="ppGrid"><p class="pp-wait">교안을 불러오는 중…</p></main>`;
    $('ppBack').onclick = () => (sub ? showSec(sec) : showDash()); $('ppAll').onclick = () => enter(tapF(full));
    (async () => {
      let all = []; try { all = await TSStore.list(); } catch (e) { }
      const newest = (a, b) => (b.modified || '').localeCompare(a.modified || '');
      const list = all.filter(x => (x.folder || '') === full).sort(newest);
      const subs = {}; if (!sub) all.forEach(x => { const f = x.folder || ''; if (f.indexOf(sec.n + SEP) === 0) { const k = f.slice(sec.n.length + SEP.length).split(SEP)[0]; (subs[k] = subs[k] || []).push(x); } });
      const day = v => { const d = new Date(v); return isNaN(d) ? '' : `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}`; };
      const sk = Object.keys(subs).sort((a, b) => a.localeCompare(b, 'ko'));
      const subHtml = sk.map(k => `<button class="pp-t" data-sub="${E(k)}"><span class="pp-ic">${IC.folder}</span><span class="pp-n"><b>${E(k)}</b><small>교안 ${subs[k].length}개</small></span><ul>${subs[k].slice().sort(newest).slice(0, 3).map(x => `<li>${E(x.title)}</li>`).join('')}</ul></button>`).join('');
      const deckHtml = list.map(x => `<article class="pc-c"><span class="pp-ic">${IC[sec.ic]}</span><div class="pp-n"><b>${E(x.title)}</b><small>${x.slides ? x.slides + '장' : ''}${x.modified ? ' · ' + day(x.modified) : ''}</small></div>
        <div class="pc-b"><a class="pc-go" href="play.html?deck=${encodeURIComponent(x.id)}" data-go>▶ 발표</a><a class="pc-ed" href="studio.html?deck=${encodeURIComponent(x.id)}" data-go>편집</a></div></article>`).join('');
      $('ppGrid').innerHTML = (subHtml ? `<h2 class="pc-h">하위 폴더</h2>${subHtml}` : '') + (deckHtml ? (subHtml ? '<h2 class="pc-h">교안</h2>' : '') + deckHtml : '')
        || `<p class="pp-wait">「${E(full)}」 폴더에 교안이 없습니다. 교안 목록에서 교안을 이 폴더로 옮기면 여기에 나옵니다.</p>`;
      $('ppGrid').querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', () => done()));
      $('ppGrid').querySelectorAll('[data-sub]').forEach(b => { b.onclick = () => showSec(sec, b.dataset.sub); });
    })();
    setTimeout(() => { const g = $('ppBack'); if (g) g.focus({ preventScroll: true }); }, 60);
  }
  function showDash() {
    view = 'dash'; ss('dash'); box.className = 'start is-dash'; box.innerHTML = DASH(); run();
    $('stMain').onclick = showPpt; $('stFirst').onclick = showPick;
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
    let ang = 0, target = 0, raf = 0, drag = null, moved = false, last = 0, hover = false;
    const place = () => els.forEach((el, i) => {
      const th = BASE + (i - ang) * STEP, sn = Math.sin(th), t = (sn + 1) / 2;
      el.style.left = (CX + RX * Math.cos(th)) + '%'; el.style.top = (CY + RY * sn) + '%';
      el.style.scale = (0.5 + 0.5 * t).toFixed(3); el.style.opacity = (0.3 + 0.7 * t).toFixed(3); el.style.zIndex = String(Math.round(t * 100));
      el.classList.toggle('back', t < 0.3); el.tabIndex = t < 0.3 ? -1 : 0;
    });
    const loop = () => { const d = target - ang; if (Math.abs(d) < 0.002) { ang = target; place(); raf = 0; return; } ang += d * (calm ? 1 : 0.14); place(); raf = requestAnimationFrame(loop); };
    const go = v => { target = v; if (!raf) raf = requestAnimationFrame(loop); };
    place();
    const down = e => { if (e.button > 0) return; drag = { x: e.clientX, y: e.clientY, a: ang, w: stage.clientWidth * RX / 100, id: e.pointerId, on: false }; moved = false; };
    const move = e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; drag.on = true; moved = true; try { stage.setPointerCapture(e.pointerId); } catch (er) { } stage.classList.add('dragging'); }
      e.preventDefault(); if (raf) { cancelAnimationFrame(raf); raf = 0; } ang = drag.a + dx / drag.w / STEP; target = ang; place(); };
    const up = e => { if (!drag || e.pointerId !== drag.id) return; const was = drag.on, d = ang - drag.a; drag = null; stage.classList.remove('dragging'); if (was) { last = Date.now(); go(Math.abs(d) >= 0.15 && Math.abs(d) < 0.5 ? (d > 0 ? Math.ceil(ang) : Math.floor(ang)) : Math.round(ang)); } }; /* 조금만 밀어도 한 칸 넘어간다 */
    stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', move); stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    const clickGuard = e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }; stage.addEventListener('click', clickGuard, true);
    els.forEach((el, i) => { el.onclick = () => nodes[i].go(); el.addEventListener('focus', () => { const want = i - (Math.abs(((i - Math.round(ang)) % N + N) % N) <= N / 2 ? 0 : 0); const k = Math.round(ang); let d = ((i - k) % N + N) % N; if (d > N / 2) d -= N; if (d !== 0 && d !== -1) { last = Date.now(); go(k + d); } }); });
    const key = e => { if (!box.isConnected || !document.getElementById('stNodes')) return; if (e.key === 'ArrowLeft') { last = Date.now(); go(Math.round(target) - 1); } else if (e.key === 'ArrowRight') { last = Date.now(); go(Math.round(target) + 1); } };
    document.addEventListener('keydown', key);
    stage.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; }); stage.addEventListener('pointerleave', () => { hover = false; });
    orbitStop = () => { removeEventListener('resize', onRs); document.removeEventListener('keydown', key); if (raf) cancelAnimationFrame(raf); };
  }
  async function paint() {
    const st = A ? A.state : 'unset', adm = st === 'admin' || st === 'unset', guest = A && A.isGuest;
    let all = []; try { all = await TSStore.list(); } catch (e) { }
    if (guest) all = all.filter(x => x.where === 'repo' && A.guestCan(x.folder));
    $('stGreet').innerHTML = guest ? (all.length ? `안녕하세요. 게스트로 볼 수 있는 교안이 <b>${all.length}개</b> 있습니다.` : `안녕하세요. 게스트에게 공유된 교안이 아직 없습니다.<small>교안을 「게스트 공유」 폴더에 넣으면 여기에서 볼 수 있습니다.</small>`) : `안녕하세요. 교안 <b>${all.length}개</b>가 준비돼 있습니다.`;
    const rec = lsj('taestep:recent', []).map(id => all.find(x => x.id === id)).filter(Boolean)[0];
    const c = $('stCont'); if (rec) { c.hidden = false; c.href = 'play.html?deck=' + encodeURIComponent(rec.id); c.innerHTML = `<small>이어서 보기</small><b>${E(rec.title)}</b><i>▶ 발표</i>`; c.onclick = () => done(); }
    /* 원판 둘레를 도는 기능 단추 — 옆으로 밀거나(끌기) ← → 키로 돌릴 때만 돈다(저절로 돌지 않음) */
    const sch = lsj('kkang:schedule', []), notes = lsj('kkang:notes', []), today = (d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`)(new Date());
    const todayN = Array.isArray(sch) ? sch.filter(x => x.date === today).length : 0, noteN = Array.isArray(notes) ? notes.length : 0;
    const nodes = [
      { ic: IC.clock, t: '최근 연 교안', d: '최근에 연 순서', go: () => enter(tap('[data-nav="recent"]')) },
      rec && { ic: IC.play, t: '이어서 발표', d: rec.title, go: () => { done(); location.href = 'play.html?deck=' + encodeURIComponent(rec.id); } },
      { ic: IC.check, t: '이 기기 점검', d: '화면 · 소리 · 연결', go: () => { done(); location.href = 'device.html'; } },
      adm && { ic: IC.plus, t: '새 교안', d: '빈 교안 만들기', go: () => enter(tap('#btNew')) },
      { ic: IC.note, t: '업무수첩', d: noteN ? `메모 ${noteN}개` : '메모 · 기록', go: () => { location.href = 'notes.html'; } },
      { ic: IC.cal, t: '스케줄', d: todayN ? `오늘 일정 ${todayN}건` : '내 일정', go: () => { location.href = 'schedule.html'; } },
      ...SECTIONS.map(sec => ({ ic: IC[sec.ic], t: sec.n, d: (() => { const n = all.filter(x => inSec(x.folder, sec.n)).length; return n ? `교안 ${n}개` : sec.d; })(), go: () => showSec(sec) })),
    ].filter(Boolean);
    $('stNodes').innerHTML = nodes.map((n, i) => `<button class="st-node" style="--d:${i * .2}s" data-i="${i}"><span class="st-nic">${n.ic}</span><b>${E(n.t)}</b><small>${E(n.d)}</small></button>`).join('');
    orbit(nodes);
  }
  const begin = () => (view === 'dash' && (!A || A.isAdmin) ? showDash() : showPick());
  if (A) A.ready.then(begin); else begin();
})();
