/* KKANG 활동 기록 — 대시보드의 「방금 전 확인한 일」
   · 이 기기의 브라우저(localStorage 'kkang:activity')에만 남긴다. 저장소에는 올리지 않는다.
   · 30분 넘게 쉬면 새 접속으로 본다. 금액 · 메모 내용 같은 속 내용은 적지 않고 "무엇을 했는지"만 적는다.
   · KKLOG.add(종류, 글, 주소)  종류: open · play · edit · save · photo · folder */
'use strict';
const KKLOG = (() => {
  const KEY = 'kkang:activity', MAX = 300, GAP = 30 * 60 * 1000;
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  function add(k, text, href) {
    if (!text) return; try {
      const a = read(), now = Date.now(), last = a[a.length - 1];
      if (last && last.x === text && now - last.t < 5 * 60 * 1000) { last.t = now; if (href) last.h = href; }
      else a.push({ t: now, k, x: String(text).slice(0, 120), h: href || '' });
      localStorage.setItem(KEY, JSON.stringify(a.slice(-MAX)));
    } catch (e) { }
  }
  /* 접속 묶음: 새것부터 [{ from, to, items(새것부터) }] */
  function sessions() {
    const a = read(), out = []; let cur = null;
    for (let i = a.length - 1; i >= 0; i--) { const e = a[i]; if (!cur || cur.from - e.t > GAP) { cur = { from: e.t, to: e.t, items: [] }; out.push(cur); } cur.from = e.t; cur.items.push(e); }
    return out;
  }
  const clear = () => { try { localStorage.removeItem(KEY); } catch (e) { } };
  /* 발표 · 편집 화면: 교안 제목이 정해지면 적는다 */
  function deckPage(kind) {
    const id = new URLSearchParams(location.search).get('deck'); if (!id) return;
    let n = 0; const tick = () => { const t = document.title.replace(/^●\s*/, '').replace(/^(KKANG|TAESTEP)\s*[·:—-]?\s*/i, '').replace(/\s*[—·-]\s*(KKANG|TAESTEP).*$/i, '').trim();
      if (t && !/^(KKANG|TAESTEP)/i.test(t) && t !== '발표' && t !== '편집') return add(kind, (kind === 'play' ? '발표 — ' : '편집 — ') + t, (kind === 'play' ? 'play.html' : 'studio.html') + '?deck=' + encodeURIComponent(id));
      if (++n < 12) setTimeout(tick, 500); else add(kind, (kind === 'play' ? '발표 — ' : '편집 — ') + id, (kind === 'play' ? 'play.html' : 'studio.html') + '?deck=' + encodeURIComponent(id)); };
    setTimeout(tick, 400);
  }
  return { add, read, sessions, clear, deckPage, GAP };
})();
