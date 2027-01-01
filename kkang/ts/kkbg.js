/* KKANG 공통 바탕 — 관리자 화면과 같은 회전 소방 로고 · 위아래 황금 띠 2줄 · 떨어지는 유성
   교안 목록(index.html, 어두운 화면) 과 개인관리 · 사진첩 · 파일 보관함 화면(body.my)에 붙는다.
   시작 화면(관리자 첫 화면 · 폴더 화면)은 start.js 가 따로 그리므로, 시작 화면이 떠 있는 동안에는 유성을 쉰다. */
'use strict';
(() => {
  const go = () => {
    const b = document.body; if (!b || b.classList.contains('kkx-on')) return;
    if (!(b.classList.contains('my') || (b.classList.contains('home') && b.classList.contains('dk')))) return;
    b.classList.add('kkx-on');
    const bg = document.createElement('div'); bg.className = 'kkx'; bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = '<div class="kkx-emb"><img src="home-bg-warm.webp" alt=""><i class="st-sweep"></i></div>';
    b.prepend(bg);
    const gold = '<i class="r"></i><i class="l"></i>';
    const g1 = document.createElement('div'); g1.className = 'kk-gold kkx-g'; g1.setAttribute('aria-hidden', 'true'); g1.innerHTML = gold;
    const g2 = document.createElement('div'); g2.className = 'kk-gold b kkx-g'; g2.setAttribute('aria-hidden', 'true'); g2.innerHTML = gold;
    b.append(g1, g2);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const at = h => { const a = h / 12 * Math.PI * 2; return [innerWidth * (.5 + .5 * 1.25 * Math.sin(a)), innerHeight * (.5 - .5 * 1.25 * Math.cos(a))]; };
    let n = 0;
    const fall = () => {
      if (document.hidden || document.documentElement.classList.contains('at-start')) return;
      const R = (a, c) => a + Math.random() * (c - a), [from, to] = n++ % 2 ? [R(9.3, 11.8), R(3.2, 6)] : [R(.2, 2.7), R(6, 8.8)];
      const [x0, y0] = at(from), [x1, y1] = at(to), ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI, big = Math.min(innerWidth, innerHeight);
      const m = document.createElement('i'); m.className = 'st-meteor'; m.style.width = Math.round(big * .45 + 120) + 'px'; bg.appendChild(m);
      const tf = (x, y) => `translate(${x}px, ${y}px) rotate(${ang}deg) translateX(-100%)`;
      const an = m.animate([{ transform: tf(x0, y0), opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .75 }, { transform: tf(x1, y1), opacity: 0 }], { duration: 1400 + Math.random() * 700, easing: 'cubic-bezier(.35,.1,.6,1)' });
      an.onfinish = () => m.remove();
    };
    /* 1.8초마다 1~3개가 조금씩 시차를 두고 함께 떨어진다 */
    const burst = () => { const k = Math.random() < .4 ? 1 : Math.random() < .6 ? 2 : 3; for (let i = 0; i < k; i++) setTimeout(fall, i ? 180 + Math.random() * 520 * i : 0); };
    burst(); setInterval(burst, 1800);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
