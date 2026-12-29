/* KKANG 첫 화면(시작 화면) — 앱을 처음 열면 시계와 함께 [게스트 | 관리자] 를 고른다.
   · 한 번 고르면 이 창(탭)을 닫을 때까지 다시 나오지 않는다(sessionStorage). 왼쪽 위 KKANG 로고를 누르면 다시 나온다.
   · 보이기 · 숨기기는 index.html 머리의 짧은 스크립트가 html.at-start 로 정한다(목록이 잠깐 보였다 가려지는 일이 없게).
   불러오는 순서: store.js → access.js → start.js → home.js */
'use strict';
(() => {
  const KEY = 'kkang:started', root = document.documentElement, box = document.getElementById('start');
  const done = () => { try { sessionStorage.setItem(KEY, '1'); } catch (e) { } };
  /* 로고를 누르면 시작 화면으로 */
  const brand = document.querySelector('.hm-top .brand'); if (brand) brand.addEventListener('click', () => { try { sessionStorage.removeItem(KEY); } catch (e) { } });
  if (!box || !root.classList.contains('at-start')) { if (box) box.remove(); return; }
  const A = typeof TSAccess !== 'undefined' ? TSAccess : null;
  const IC_EYE = A ? A.IC_EYE : '', IC_PEN = A ? A.IC_PEN : '';
  box.innerHTML = `<div class="st-bg" aria-hidden="true"></div><div class="st-in">
    <div class="st-brand"><img src="icon.svg" alt=""><b>KKANG</b></div>
    <div class="st-clock" role="timer" aria-live="off"><div class="st-time"><span class="ap" id="stAp"></span><span id="stHm"></span><span class="sec" id="stS"></span></div><div class="st-date" id="stDate"></div></div>
    <div class="st-cards">
      <button class="st-card gst" id="stGuest">${IC_EYE ? `<span class="st-ic">${IC_EYE}</span>` : ''}<b>게스트</b><small>보기 · 발표만 · 비밀번호 없음</small></button>
      <button class="st-card adm" id="stAdmin">${IC_PEN ? `<span class="st-ic">${IC_PEN}</span>` : ''}<b id="stAdmT">관리자</b><small id="stAdmD">편집 · 저장 · 비밀번호 필요</small></button>
    </div>
    <p class="st-note" id="stNote">다른 기관 · 공용 컴퓨터에서는 <b>게스트</b>로 들어가세요. 관리자로 쓴 뒤에는 꼭 <b>로그아웃</b>하세요.</p>
  </div>`;
  const $ = id => document.getElementById(id);
  /* 시계 — 1초마다 */
  const DAY = ['일', '월', '화', '수', '목', '금', '토'];
  const tick = () => { const d = new Date(), h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
    $('stAp').textContent = h < 12 ? '오전' : '오후'; $('stHm').textContent = `${h % 12 || 12}:${String(m).padStart(2, '0')}`; $('stS').textContent = String(s).padStart(2, '0');
    $('stDate').textContent = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${DAY[d.getDay()]}요일`; };
  tick(); let timer = setInterval(tick, 1000);
  const close = () => { done(); clearInterval(timer); box.classList.add('leaving'); setTimeout(() => { root.classList.remove('at-start'); box.remove(); }, 380); };
  const paint = () => {
    const st = A ? A.state : 'unset', adm = st === 'admin';
    $('stAdmT').textContent = adm ? '관리자로 계속' : st === 'unset' ? '관리자 비밀번호 정하기' : '관리자';
    $('stAdmD').textContent = adm ? '이 기기는 관리자로 들어와 있습니다' : st === 'unset' ? '아직 비밀번호가 없습니다' : '편집 · 저장 · 비밀번호 필요';
    $('stAdmin').classList.toggle('on', adm);
    const n = $('stNote'); const old = n.querySelector('.st-out'); if (old) old.remove();
    if (adm) { const b = document.createElement('button'); b.className = 'st-out'; b.textContent = '로그아웃'; b.onclick = () => A.askLogout({}, () => location.reload()); n.appendChild(b); }
  };
  $('stGuest').onclick = () => { if (A && A.state === 'admin') { A.lock(); done(); return location.reload(); } close(); };
  $('stAdmin').onclick = () => { if (!A) return close(); if (A.state === 'admin') return close();
    const ok = () => { done(); location.reload(); }; if (A.state === 'unset') return A.askSet('first', ok); A.askLogin(ok); };
  if (A) A.ready.then(paint); else paint();
  setTimeout(() => { const g = $('stGuest'); if (g) g.focus({ preventScroll: true }); }, 50);
})();
