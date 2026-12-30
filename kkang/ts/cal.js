/* KKANG 달력 — 스케줄 화면 · 대시보드가 함께 쓰는 달력형 스케줄
   · 날짜를 누르면 그 주 바로 아래에 줄이 열린다 → 그 자리에서 바로 적고 Enter(또는 [적기])
   · "14:00 회의", "오후 3시 강의", "9:30-11:00 교육", "회의" (시간 없으면 종일) 모두 된다. 오전 · 오후 없이 1~7시는 오후로 본다
   · 저장: 이 기기 localStorage 'kkang:schedule' (스케줄 화면과 같은 곳)
   KKCal.mount(el, { state, onSel(date), onChange(), onOpen(item) }) → { render(), select(date) } */
'use strict';
const KKCal = (() => {
  const KEY = 'kkang:schedule', DAY = ['일', '월', '화', '수', '목', '금', '토'];
  const p2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const save = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); return true; } catch (e) { return false; } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = { l: svg('<path d="M15 5l-7 7 7 7"/>'), r: svg('<path d="M9 5l7 7-7 7"/>'), x: svg('<path d="M6 6l12 12M18 6 6 18"/>'), pen: svg('<path d="M4 20h4L19 9l-4-4L4 16v4Z"/>') };

  /* "오후 3시 30분 회의" → { start: '15:30', end: '', title: '회의' } */
  function parse(t) {
    t = t.trim(); let pm = null;
    const ap = /^(오전|오후|아침|저녁|밤)\s*/.exec(t); if (ap) { pm = ap[1] !== '오전' && ap[1] !== '아침'; t = t.slice(ap[0].length); }
    const T = '(\\d{1,2})(?:\\s*[:시]\\s*(\\d{1,2})?\\s*분?|(?=\\s*[-~]))';
    const m = new RegExp(`^${T}(?:\\s*[-~]\\s*(?:(오전|오후)\\s*)?(\\d{1,2})(?:\\s*[:시]\\s*(\\d{1,2})?\\s*분?)?)?\\s+(.+)$`).exec(t);
    if (!m) return { start: '', end: '', title: (ap ? ap[0] : '') + t };
    const hh = (h, p) => { h = +h; if (p === true && h < 12) h += 12; if (p === false && h === 12) h = 0; return h; };
    let h1 = hh(m[1], pm), m1 = +(m[2] || 0); if (pm === null && h1 >= 1 && h1 <= 7) h1 += 12; /* 오전 · 오후 없이 1~7시 = 오후(근무 시간) */ if (h1 > 23 || m1 > 59) return { start: '', end: '', title: t };
    let end = ''; if (m[4]) { const p = m[3] ? m[3] === '오후' : (pm === true ? true : h1 > +m[4] && +m[4] < 12 ? true : null); let h2 = hh(m[4], p), m2 = +(m[5] || 0); if (h2 <= 23 && m2 <= 59) end = `${p2(h2)}:${p2(m2)}`; }
    return { start: `${p2(h1)}:${p2(m1)}`, end, title: m[6].trim() };
  }

  function mount(root, opt) {
    opt = opt || {}; const st = opt.state || {};
    if (!st.sel) st.sel = ymd(new Date()); if (!st.cur) { const d = new Date(st.sel + 'T00:00'); st.cur = new Date(d.getFullYear(), d.getMonth(), 1); }
    let focusQ = false;
    function render() {
      const list = load(), by = {}; list.forEach(x => (by[x.date] = by[x.date] || []).push(x));
      Object.values(by).forEach(a => a.sort((p, q) => (p.start || '00:00').localeCompare(q.start || '00:00')));
      const y = st.cur.getFullYear(), m = st.cur.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), today = ymd(new Date());
      const sd = new Date(st.sel + 'T00:00'), selIn = sd.getFullYear() === y && sd.getMonth() === m, selRow = selIn ? Math.floor((first + sd.getDate() - 1) / 7) : -1;
      const cells = []; for (let i = 0; i < first; i++) cells.push('<div class="kc-d off"></div>');
      for (let d = 1; d <= days; d++) {
        const k = `${y}-${p2(m + 1)}-${p2(d)}`, ev = by[k] || [], w = (first + d - 1) % 7;
        cells.push(`<button type="button" class="kc-d${k === today ? ' today' : ''}${k === st.sel ? ' sel' : ''}${w === 0 ? ' sun' : w === 6 ? ' sat' : ''}" data-d="${k}" aria-label="${m + 1}월 ${d}일${ev.length ? ` 일정 ${ev.length}건` : ''}"><span class="n">${d}</span>${ev.slice(0, 3).map(x => `<i>${x.start ? `<u>${E(x.start)}</u>` : ''}${E(x.title)}</i>`).join('')}${ev.length > 3 ? `<em>+${ev.length - 3}</em>` : ''}${ev.length ? `<b class="dot">${ev.length}</b>` : ''}</button>`);
      }
      while (cells.length % 7) cells.push('<div class="kc-d off"></div>');
      const dayEv = by[st.sel] || [];
      const q = `<div class="kc-q" id="kcQ"><div class="kc-qh"><b>${sd.getMonth() + 1}월 ${sd.getDate()}일 <small>${DAY[sd.getDay()]}요일</small></b><button type="button" class="kc-ic" id="kcQx" aria-label="닫기">${IC.x}</button></div>
        ${dayEv.length ? `<ul class="kc-evs">${dayEv.map(x => `<li><button type="button" data-id="${E(x.id)}"><span>${x.start ? E(x.start) + (x.end ? '–' + E(x.end) : '') : '종일'}</span><b>${E(x.title)}</b>${x.place ? `<small>${E(x.place)}</small>` : ''}${IC.pen}</button></li>`).join('')}</ul>` : ''}
        <form class="kc-f" id="kcF" autocomplete="off"><input id="kcIn" maxlength="80" placeholder="바로 적기 — 예) 14:00 회의" enterkeyhint="done"><button type="submit" class="kc-go">적기</button></form>
        <p class="kc-hint" id="kcHint">예) 14:00 회의 · 오후 3시 강의 · 9:30-11:00 교육 — 시간을 안 쓰면 종일 일정입니다.</p></div>`;
      let g = ''; for (let r = 0; r < cells.length / 7; r++) { g += cells.slice(r * 7, r * 7 + 7).join(''); if (r === selRow && !st.closed) g += q; }
      root.innerHTML = `<div class="kc">
        <div class="kc-h"><button type="button" class="kc-ic" data-mv="-1" aria-label="이전 달">${IC.l}</button><h2>${y}년 ${m + 1}월</h2><button type="button" class="kc-ic" data-mv="1" aria-label="다음 달">${IC.r}</button><button type="button" class="kc-today" id="kcT">오늘</button></div>
        <div class="kc-w">${DAY.map((d, i) => `<span class="${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}">${d}</span>`).join('')}</div>
        <div class="kc-g">${g}</div></div>`;
      root.querySelectorAll('[data-mv]').forEach(b => { b.onclick = () => { st.cur = new Date(y, m + +b.dataset.mv, 1); render(); }; });
      root.querySelector('#kcT').onclick = () => select(ymd(new Date()));
      root.querySelectorAll('.kc-d[data-d]').forEach(b => { b.onclick = () => { if (b.dataset.d === st.sel && !st.closed) { const i = root.querySelector('#kcIn'); if (i) i.focus(); return; } select(b.dataset.d, true); }; });
      const f = root.querySelector('#kcF');
      if (f) {
        root.querySelector('#kcQx').onclick = () => { st.closed = true; render(); };
        root.querySelectorAll('.kc-evs [data-id]').forEach(b => { b.onclick = () => { const it = load().find(x => x.id === b.dataset.id); if (!it) return; if (opt.onOpen) opt.onOpen(it); else location.href = 'schedule.html#d=' + it.date; }; });
        f.onsubmit = e => {
          e.preventDefault(); const inp = root.querySelector('#kcIn'), v = inp.value.trim(); if (!v) return inp.focus();
          const p = parse(v); if (!p.title) return inp.focus();
          const l = load(); l.push({ id: uid(), date: st.sel, start: p.start, end: p.end, title: p.title, place: '', memo: '', updated: new Date().toISOString() });
          if (!save(l)) { root.querySelector('#kcHint').textContent = '저장하지 못했습니다 — 이 기기의 저장 공간을 확인해 주세요'; return; }
          if (typeof KKLOG !== 'undefined') KKLOG.add('save', '일정 넣음 — ' + p.title, 'schedule.html#d=' + st.sel);
          focusQ = true; render(); if (opt.onChange) opt.onChange(st.sel);
          const h = root.querySelector('#kcHint'); if (h) h.textContent = `적었습니다 — ${p.start ? p.start + (p.end ? '–' + p.end : '') : '종일'} ${p.title}`;
        };
        if (focusQ) { focusQ = false; const i = root.querySelector('#kcIn'); if (i) i.focus({ preventScroll: true }); }
      }
    }
    function select(d, focus) {
      st.sel = d; st.closed = false; const dt = new Date(d + 'T00:00'); st.cur = new Date(dt.getFullYear(), dt.getMonth(), 1); focusQ = !!focus && matchMedia('(pointer: fine)').matches; render(); if (opt.onSel) opt.onSel(d);
      const qb = root.querySelector('#kcQ'); if (qb && focus && qb.scrollIntoView) { const r = qb.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) qb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    }
    render();
    return { render, select, state: st };
  }
  return { mount, parse, load, ymd };
})();
