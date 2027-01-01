/* KKANG 공통 바탕 — 관리자 화면과 같은 회전 소방 로고 · 위아래 황금 띠 2줄 · 떨어지는 유성
   교안 목록(index.html, 어두운 화면) 과 개인관리 · 사진첩 · 파일 보관함 화면(body.my)에 붙는다.
   시작 화면(관리자 첫 화면 · 폴더 화면)은 start.js 가 따로 그리므로, 시작 화면이 떠 있는 동안에는 유성을 쉰다. */
'use strict';
/* 움직이는 효과(불꽃 · 유성 · 번개 · 회전 빛 · 반짝이 · 폴더 자동 회전) 켜기 · 끄기 — 이 기기에 기억한다.
   KKFX.on() 켜져 있는가 · KKFX.set(true/false) 바꾸기 · 바뀌면 window 에 'kkfx' 알림 */
window.KKFX = (() => {
  const K = 'kkang:fx', get = () => { try { return localStorage.getItem(K) !== 'off'; } catch (e) { return true; } };
  const mark = () => document.documentElement.classList.toggle('fx-off', !get()); mark();
  return { on: get, set(v) { try { localStorage.setItem(K, v ? 'on' : 'off'); } catch (e) { } mark(); dispatchEvent(new Event('kkfx')); },
    /* 켜고 끄는 단추 그림 · 글 */
    icon: on => on ? '<svg class="hi" viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M19 15l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z"/></svg>' : '<svg class="hi" viewBox="0 0 24 24"><rect x="7" y="6" width="3.2" height="12" rx="1"/><rect x="13.8" y="6" width="3.2" height="12" rx="1"/></svg>' };
})();
/* 스크롤하는 동안(손가락으로 밀 때)에는 바탕 효과를 잠깐 쉬어 화면이 매끄럽게 움직이게 한다 — 멈추고 0.3초 뒤 다시 움직임 */
window.KKScroll = (() => { let t = 0; const H = document.documentElement;
  const on = () => { if (!H.classList.contains('kk-scroll')) H.classList.add('kk-scroll'); clearTimeout(t); t = setTimeout(() => H.classList.remove('kk-scroll'), 320); };
  addEventListener('scroll', on, { capture: true, passive: true }); addEventListener('touchmove', on, { passive: true }); addEventListener('wheel', on, { passive: true });
  return { busy: () => H.classList.contains('kk-scroll') }; })();
addEventListener('storage', e => { if (e.key === 'kkang:fx') { document.documentElement.classList.toggle('fx-off', e.newValue === 'off'); dispatchEvent(new Event('kkfx')); } });

/* 번개 — 가끔(3~5초마다) 화면 위쪽에서 갈라지는 번개가 나타났다 사라진다 (화면 깜빡임 없음). 시작 화면(start.js)도 같이 쓴다.
   KKBolt(바탕 요소, 지금 그려도 되는지) → 멈추는 함수. 움직임 줄이기 설정이면 그리지 않는다 */
window.KKBolt = (host, ok) => {
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => { };
  const NS = 'http://www.w3.org/2000/svg', R = (a, b) => a + Math.random() * (b - a);
  const zig = (x, y, len, ang, step) => { const pts = [[x, y]]; let d = 0; while (d < len) { const s = R(step * .5, step * 1.3); d += s; ang += R(-.5, .5); x += Math.cos(ang) * s; y += Math.sin(ang) * s; pts.push([x, y]); } return pts; };
  /* 큰 줄기: 화면 맨 위에서 맨 아래 끝까지 — 좌우로 흔들리되 아래로만 내려간다 */
  const down = (x, H, step) => { const pts = [[x, -20]]; let y = -20, ang = Math.PI / 2; while (y < H + 20) { const st = R(step * .6, step * 1.4); ang = Math.PI / 2 + Math.max(-.7, Math.min(.7, ang - Math.PI / 2 + R(-.55, .55))); x += Math.cos(ang) * st; y += Math.sin(ang) * st; x = Math.max(8, Math.min(innerWidth - 8, x)); pts.push([x, y]); } return pts; };
  const line = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
  const strike = () => {
    if (document.hidden || !host.isConnected || !KKFX.on() || KKScroll.busy() || (ok && !ok())) return;
    const W = innerWidth, H = innerHeight, x0 = W * R(.12, .88), main = down(x0, H, Math.max(22, H / 18));
    let d = `<path class="c" d="${line(main)}"/>`;
    for (let k = 0, n = 2 + (Math.random() * 3 | 0); k < n; k++) { const at = main[2 + (Math.random() * (main.length * .7) | 0)]; if (!at) continue; d += `<path class="c br" d="${line(zig(at[0], at[1], H * R(.15, .35), Math.PI / 2 + (Math.random() < .5 ? -1 : 1) * R(.5, 1.1), Math.max(12, H / 34)))}"/>`; }
    const id = 'kb' + (window.__kkBoltSeq = (window.__kkBoltSeq || 0) + 1); // 화면마다 따로 쓰므로 이름이 겹치지 않게
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'kk-bolt'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none');
    svg.innerHTML = `<defs><filter id="${id}f" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur in="SourceGraphic" stdDeviation="3" result="a"/><feGaussianBlur in="SourceGraphic" stdDeviation="12" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="a"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
      + `<g class="bl" filter="url(#${id}f)" opacity="0">${d}</g>`;
    host.appendChild(svg);
    /* 깜빡임 없이: 빠르게 나타나 잠깐 머문 뒤 부드럽게 사라진다 */
    svg.querySelector('.bl').animate([{ opacity: 0 }, { opacity: 1, offset: .08 }, { opacity: 1, offset: .35 }, { opacity: 0 }], { duration: R(1100, 1400), easing: 'ease-out' }).onfinish = () => svg.remove();
  };
  let tm = 0; const next = () => { tm = setTimeout(() => { strike(); next(); }, R(3000, 5000)); };
  tm = setTimeout(() => { strike(); next(); }, R(1500, 3000));
  return () => clearTimeout(tm);
};
/* 유성 — KKMeteor(바탕 요소, 지금 그려도 되는지) → 멈추는 함수. 1.8초마다 1~3개가 조금씩 시차를 두고 떨어진다 */
window.KKMeteor = (host, ok) => {
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => { };
  const at = h => { const a = h / 12 * Math.PI * 2; return [innerWidth * (.5 + .5 * 1.25 * Math.sin(a)), innerHeight * (.5 - .5 * 1.25 * Math.cos(a))]; };
  let n = 0;
  const fall = () => {
    if (document.hidden || !host.isConnected || !KKFX.on() || KKScroll.busy() || (ok && !ok())) return;
    const R = (a, c) => a + Math.random() * (c - a), [from, to] = n++ % 2 ? [R(9.3, 11.8), R(3.2, 6)] : [R(.2, 2.7), R(6, 8.8)];
    const [x0, y0] = at(from), [x1, y1] = at(to), ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI, big = Math.min(innerWidth, innerHeight);
    const m = document.createElement('i'); m.className = 'st-meteor'; m.style.width = Math.round(big * .45 + 120) + 'px'; host.appendChild(m);
    const tf = (x, y) => `translate(${x}px, ${y}px) rotate(${ang}deg) translateX(-100%)`;
    const an = m.animate([{ transform: tf(x0, y0), opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .75 }, { transform: tf(x1, y1), opacity: 0 }], { duration: 1400 + Math.random() * 700, easing: 'cubic-bezier(.35,.1,.6,1)' });
    an.onfinish = () => m.remove();
  };
  /* 1.8초마다 1~3개가 조금씩 시차를 두고 함께 떨어진다 */
  const burst = () => { const k = Math.random() < .4 ? 1 : Math.random() < .6 ? 2 : 3; for (let i = 0; i < k; i++) setTimeout(fall, i ? 180 + Math.random() * 520 * i : 0); };
  burst(); const iv = setInterval(burst, 1800);
  return () => clearInterval(iv);
};
(() => {
  const go = () => {
    const b = document.body; if (!b || b.classList.contains('kkx-on')) return;
    if (!(b.classList.contains('my') || (b.classList.contains('home') && b.classList.contains('dk')))) return;
    b.classList.add('kkx-on');
    const bg = document.createElement('div'); bg.className = 'kkx'; bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = '<div class="kkx-emb"><img src="home-bg-warm-glow.webp" alt=""><i class="st-sweep"></i></div>';
    b.prepend(bg);
    const gold = '<i class="r"></i><i class="l"></i>';
    const g1 = document.createElement('div'); g1.className = 'kk-gold kkx-g'; g1.setAttribute('aria-hidden', 'true'); g1.innerHTML = gold;
    const g2 = document.createElement('div'); g2.className = 'kk-gold b kkx-g'; g2.setAttribute('aria-hidden', 'true'); g2.innerHTML = gold;
    b.append(g1, g2);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    KKMeteor(bg, () => !document.documentElement.classList.contains('at-start'));
    KKBolt(bg, () => !document.documentElement.classList.contains('at-start'));
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
