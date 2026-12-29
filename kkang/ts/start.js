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
    home: svg('<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1Z"/>'),
    out: svg('<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10"/>'),
    eye: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
    key: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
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
      <svg class="st-ring" viewBox="0 0 1000 300" aria-hidden="true">
        <defs><linearGradient id="stRg" x1="0" x2="1"><stop offset="0" stop-color="#FF8A3D" stop-opacity="0"/><stop offset=".5" stop-color="#FFB86B"/><stop offset="1" stop-color="#FF8A3D" stop-opacity="0"/></linearGradient>
        <radialGradient id="stDisc" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF8A3D" stop-opacity=".22"/><stop offset=".7" stop-color="#FF6A00" stop-opacity=".06"/><stop offset="1" stop-color="#FF6A00" stop-opacity="0"/></radialGradient></defs>
        <ellipse cx="500" cy="150" rx="490" ry="140" fill="url(#stDisc)"/>
        <ellipse cx="500" cy="150" rx="470" ry="128" fill="none" stroke="rgba(255,170,110,.35)" stroke-width="2"/>
        <ellipse class="st-dash" cx="500" cy="150" rx="430" ry="113" fill="none" stroke="rgba(255,190,140,.55)" stroke-width="3" stroke-dasharray="6 18"/>
        <ellipse cx="500" cy="150" rx="300" ry="76" fill="none" stroke="rgba(255,170,110,.22)" stroke-width="2"/>
        <path class="st-arc" d="M80 170 A 430 113 0 0 0 920 170" fill="none" stroke="url(#stRg)" stroke-width="5" stroke-linecap="round"/>
      </svg>
      <div class="st-nodes" id="stNodes"></div>
      <button class="st-main" id="stMain"><span class="st-main-ic">${IC.deck}</span><b>KKANG DECK <small>교안</small></b><span>교안 목록 열기 · 고치기 · 발표</span></button>
    </main>
    <nav class="st-dock" id="stDock" aria-label="폴더"></nav>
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
  const toDash = () => { ss('dash'); location.reload(); };
  function showPick() {
    view = 'pick'; ss(null); box.className = 'start is-pick'; box.innerHTML = PICK(); run();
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
  function showDash() {
    view = 'dash'; ss('dash'); box.className = 'start is-dash'; box.innerHTML = DASH(); run();
    $('stMain').onclick = () => enter(); $('stFirst').onclick = showPick;
    if (A && A.state === 'admin') { const o = $('stOut'); o.hidden = false; o.onclick = () => A.askLogout({}, () => { ss(null); location.reload(); }); }
    paint(); setTimeout(() => { const g = $('stMain'); if (g) g.focus({ preventScroll: true }); }, 60);
  }
  async function paint() {
    const st = A ? A.state : 'unset', adm = st === 'admin' || st === 'unset', guest = A && A.isGuest;
    let all = []; try { all = await TSStore.list(); } catch (e) { }
    if (guest) all = all.filter(x => x.where === 'repo' && A.guestCan(x.folder));
    $('stGreet').innerHTML = guest ? (all.length ? `안녕하세요. 게스트로 볼 수 있는 교안이 <b>${all.length}개</b> 있습니다.` : `안녕하세요. 게스트에게 공유된 교안이 아직 없습니다.<small>교안을 「게스트 공유」 폴더에 넣으면 여기에서 볼 수 있습니다.</small>`) : `안녕하세요. 교안 <b>${all.length}개</b>가 준비돼 있습니다.`;
    const rec = lsj('taestep:recent', []).map(id => all.find(x => x.id === id)).filter(Boolean)[0];
    const c = $('stCont'); if (rec) { c.hidden = false; c.href = 'play.html?deck=' + encodeURIComponent(rec.id); c.innerHTML = `<small>이어서 보기</small><b>${E(rec.title)}</b><i>▶ 발표</i>`; c.onclick = () => done(); }
    /* 원판 위 기능 단추 (자리: 왼쪽 → 오른쪽) */
    const nodes = [
      { ic: IC.clock, t: '최근 연 교안', d: '최근에 연 순서', go: () => enter(tap('[data-nav="recent"]')) },
      rec && { ic: IC.play, t: '이어서 발표', d: rec.title, go: () => { done(); location.href = 'play.html?deck=' + encodeURIComponent(rec.id); } },
      adm && { ic: IC.plus, t: '새 교안', d: '빈 교안 만들기', go: () => enter(tap('#btNew')) },
      { ic: IC.check, t: '이 기기 점검', d: '화면 · 소리 · 연결', go: () => { done(); location.href = 'device.html'; } },
    ].filter(Boolean);
    /* 자리 [가로 화면 x, y, 세로 화면 x, y] — 원판 둘레에 좌우로 나눠 둔다 */
    const POS = { 1: [[82, 72, 84, 64]], 2: [[12, 70, 14, 64], [88, 70, 86, 64]], 3: [[8, 62, 13, 44], [26, 88, 13, 84], [88, 70, 87, 64]], 4: [[8, 62, 13, 44], [22, 88, 13, 84], [78, 88, 87, 84], [92, 62, 87, 44]] }[nodes.length] || [];
    $('stNodes').innerHTML = nodes.map((n, i) => `<button class="st-node" style="--x:${POS[i][0]}%;--y:${POS[i][1]}%;--px:${POS[i][2]}%;--py:${POS[i][3]}%;--d:${i * .35}s" data-i="${i}"><span class="st-nic">${n.ic}</span><b>${E(n.t)}</b><small>${E(n.d)}</small></button>`).join('');
    $('stNodes').querySelectorAll('.st-node').forEach(b => { b.onclick = nodes[+b.dataset.i].go; });
    /* 아래 폴더 줄 */
    const cnt = {}; all.forEach(x => { const f = x.folder || ''; if (f) cnt[f] = (cnt[f] || 0) + 1; });
    const names = Object.keys(cnt).sort((a, b) => a.localeCompare(b, 'ko'));
    $('stDock').innerHTML = names.map(f => `<button class="st-fd" data-f="${E(f)}">${IC.folder}<span>${E(f)}</span><small>${cnt[f]}</small></button>`).join('');
    $('stDock').hidden = !names.length;
    $('stDock').querySelectorAll('.st-fd').forEach(b => { b.onclick = () => { const f = b.dataset.f; enter(tap(`#folders [data-f="${CSS.escape(f)}"]`)); }; });
  }
  const begin = () => (view === 'dash' && (!A || A.isAdmin) ? showDash() : showPick());
  if (A) A.ready.then(begin); else begin();
})();
