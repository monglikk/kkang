/* KKANG 스케줄 · 업무수첩 (schedule.html · notes.html)
   · 내용은 이 기기의 브라우저(localStorage)에만 저장한다. 저장소(공개 GitHub)에는 올라가지 않는다.
   · 다른 기기로 옮기려면 [백업 받기] 로 파일을 받아 그 기기에서 [백업 불러오기].
   · 관리자만 연다(게스트 모드에서는 잠김 안내). 불러오는 순서: store.js → access.js → my.js */
'use strict';
(() => {
  const PAGE = document.body.dataset.page, KEY = PAGE === 'schedule' ? 'kkang:schedule' : 'kkang:notes';
  const $ = id => document.getElementById(id), main = $('my');
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const save = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { toast('저장하지 못했습니다 — 이 기기의 저장 공간을 확인해 주세요', true); return false; } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const p2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const DAY = ['일', '월', '화', '수', '목', '금', '토'];
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    plus: svg('<path d="M12 5v14M5 12h14"/>'), left: svg('<path d="M15 5l-7 7 7 7"/>'), right: svg('<path d="M9 5l7 7-7 7"/>'),
    down: svg('<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>'), up: svg('<path d="M12 20V9m0 0-4 4m4-4 4 4M5 5h14"/>'),
    trash: svg('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'), pin: svg('<path d="M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5ZM12 14v6"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'), place: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10" r="2.3"/>'),
    search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'), lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  };
  let tt = 0; function toast(t, bad) { let el = $('myToast'); if (!el) { el = document.createElement('div'); el.id = 'myToast'; el.className = 'my-toast'; document.body.appendChild(el); } el.textContent = t; el.classList.toggle('bad', !!bad); el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2600); }
  /* 작은 대화상자 */
  const modal = $('myModal');
  function sheet(html) { modal.innerHTML = `<div class="my-sheet" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; const f = modal.querySelector('input:not([type=checkbox]),textarea'); if (f) setTimeout(() => f.focus(), 30); return modal.firstElementChild; }
  const close = () => { modal.hidden = true; modal.innerHTML = ''; };
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });
  function confirmBox(msg, ok, okText) { const s = sheet(`<h3>${msg}</h3><div class="my-row end"><button class="my-btn" data-x>취소</button><button class="my-btn danger" data-ok>${okText || '지우기'}</button></div>`); s.querySelector('[data-x]').onclick = close; s.querySelector('[data-ok]').onclick = () => { close(); ok(); }; }

  /* 위쪽 도구: 백업 받기 · 불러오기 */
  function tools(extra) {
    $('myTools').innerHTML = `${extra || ''}<button class="my-btn ghost" id="myExp" title="이 기기에 저장된 내용을 파일로 받기">${IC.down}<span>백업 받기</span></button><label class="my-btn ghost" title="받아 둔 백업 파일을 이 기기에 합치기">${IC.up}<span>불러오기</span><input type="file" id="myImp" accept=".json,application/json" hidden></label>`;
    $('myExp').onclick = () => { const b = new Blob([JSON.stringify({ app: 'kkang', kind: PAGE, saved: new Date().toISOString(), items: load() }, null, 1)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `KKANG-${PAGE === 'schedule' ? '스케줄' : '업무수첩'}-${ymd(new Date())}.json`; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); toast('백업 파일을 받았습니다'); };
    $('myImp').onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      try { const d = JSON.parse(await f.text()); if (d.kind && d.kind !== PAGE) throw 0; const items = Array.isArray(d) ? d : d.items; if (!Array.isArray(items)) throw 0;
        const list = load(), have = new Map(list.map(x => [x.id, x])); let n = 0;
        items.forEach(x => { if (!x || !x.id) return; const o = have.get(x.id); if (!o || (x.updated || '') > (o.updated || '')) { have.set(x.id, x); n++; } });
        save([...have.values()]); draw(); toast(`${n}개를 합쳤습니다`);
      } catch (er) { toast(PAGE === 'schedule' ? '스케줄 백업 파일이 아닙니다' : '업무수첩 백업 파일이 아닙니다', true); }
    };
  }
  const privacy = `<p class="my-priv">${IC.lock}<span>이 내용은 <b>이 기기에만</b> 저장됩니다(인터넷 저장소에 올라가지 않음). 다른 기기에서도 보려면 <b>백업 받기</b> → 그 기기에서 <b>불러오기</b>. 공용 컴퓨터에서는 쓰지 마세요.</span></p>`;

  /* ---------------- 스케줄 ---------------- */
  let cur = new Date(); cur.setDate(1); let sel = ymd(new Date());
  function drawSchedule() {
    const list = load(), by = {}; list.forEach(x => (by[x.date] = by[x.date] || []).push(x));
    Object.values(by).forEach(a => a.sort((p, q) => (p.start || '00:00').localeCompare(q.start || '00:00')));
    const y = cur.getFullYear(), m = cur.getMonth(), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), today = ymd(new Date());
    let cells = ''; for (let i = 0; i < first; i++) cells += '<div class="cal-d off"></div>';
    for (let d = 1; d <= days; d++) {
      const k = `${y}-${p2(m + 1)}-${p2(d)}`, ev = by[k] || [], w = (first + d - 1) % 7;
      cells += `<button class="cal-d${k === today ? ' today' : ''}${k === sel ? ' sel' : ''}${w === 0 ? ' sun' : w === 6 ? ' sat' : ''}" data-d="${k}"><span class="n">${d}</span>${ev.slice(0, 2).map(x => `<i>${E(x.title)}</i>`).join('')}${ev.length > 2 ? `<em>+${ev.length - 2}</em>` : ''}${ev.length ? `<b class="dot">${ev.length}</b>` : ''}</button>`;
    }
    const sd = new Date(sel + 'T00:00'), dayEv = by[sel] || [];
    const up = list.filter(x => x.date >= today).sort((p, q) => (p.date + (p.start || '')).localeCompare(q.date + (q.start || ''))).slice(0, 8);
    const evRow = x => `<button class="ev" data-id="${E(x.id)}"><span class="ev-t">${x.start ? E(x.start) + (x.end ? '–' + E(x.end) : '') : '종일'}</span><span class="ev-b"><b>${E(x.title)}</b>${x.place ? `<small>${IC.place}${E(x.place)}</small>` : ''}${x.memo ? `<small class="memo">${E(x.memo)}</small>` : ''}</span></button>`;
    main.innerHTML = `<div class="sch">
      <section class="cal">
        <div class="cal-h"><button class="my-ic" id="cPrev" aria-label="이전 달">${IC.left}</button><h2>${y}년 ${m + 1}월</h2><button class="my-ic" id="cNext" aria-label="다음 달">${IC.right}</button><button class="my-btn ghost sm" id="cToday">오늘</button></div>
        <div class="cal-w">${DAY.map((d, i) => `<span class="${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}">${d}</span>`).join('')}</div>
        <div class="cal-g">${cells}</div>
      </section>
      <section class="day">
        <div class="day-h"><h2>${sd.getMonth() + 1}월 ${sd.getDate()}일 <small>${DAY[sd.getDay()]}요일</small></h2><button class="my-btn pri" id="evAdd">${IC.plus}<span>일정 넣기</span></button></div>
        <div class="evs">${dayEv.length ? dayEv.map(evRow).join('') : '<p class="my-empty">이 날은 일정이 없습니다.</p>'}</div>
        <h3 class="up-h">다가오는 일정</h3>
        <div class="evs up">${up.length ? up.map(x => { const d = new Date(x.date + 'T00:00'); return `<div class="up-r"><span class="up-d">${d.getMonth() + 1}.${d.getDate()} (${DAY[d.getDay()]})</span>${evRow(x)}</div>`; }).join('') : '<p class="my-empty">앞으로 넣어 둔 일정이 없습니다.</p>'}</div>
        ${privacy}
      </section></div>`;
    $('cPrev').onclick = () => { cur.setMonth(cur.getMonth() - 1); draw(); }; $('cNext').onclick = () => { cur.setMonth(cur.getMonth() + 1); draw(); };
    $('cToday').onclick = () => { cur = new Date(); cur.setDate(1); sel = ymd(new Date()); draw(); };
    main.querySelectorAll('.cal-d[data-d]').forEach(b => { b.onclick = () => { sel = b.dataset.d; draw(); if (matchMedia('(max-width: 860px)').matches) main.querySelector('.day').scrollIntoView({ behavior: 'smooth', block: 'start' }); }; b.ondblclick = () => evForm({ date: b.dataset.d }); });
    $('evAdd').onclick = () => evForm({ date: sel });
    main.querySelectorAll('.ev[data-id]').forEach(b => { b.onclick = () => evForm(list.find(x => x.id === b.dataset.id)); });
  }
  function evForm(x) {
    const isNew = !x.id; x = Object.assign({ date: sel, start: '', end: '', title: '', place: '', memo: '' }, x);
    const s = sheet(`<h3>${isNew ? '일정 넣기' : '일정 고치기'}</h3>
      <label class="my-f"><span>날짜</span><input type="date" id="fDate" value="${E(x.date)}" required></label>
      <div class="my-row"><label class="my-f"><span>시작</span><input type="time" id="fStart" value="${E(x.start)}"></label><label class="my-f"><span>끝</span><input type="time" id="fEnd" value="${E(x.end)}"></label></div>
      <p class="my-hint">시간을 비워 두면 '종일' 일정이 됩니다.</p>
      <label class="my-f"><span>제목</span><input id="fTitle" value="${E(x.title)}" maxlength="80" placeholder="예) 지휘역량 강의"></label>
      <label class="my-f"><span>장소</span><input id="fPlace" value="${E(x.place)}" maxlength="80" placeholder="(선택)"></label>
      <label class="my-f"><span>메모</span><textarea id="fMemo" rows="3" maxlength="1000" placeholder="(선택)">${E(x.memo)}</textarea></label>
      <div class="my-row end">${isNew ? '' : `<button class="my-btn danger" id="fDel">${IC.trash}<span>지우기</span></button><span class="sp"></span>`}<button class="my-btn" data-x>취소</button><button class="my-btn pri" id="fOk">저장</button></div>`);
    s.querySelector('#fTitle').focus();
    s.querySelector('[data-x]').onclick = close;
    s.querySelector('#fOk').onclick = () => {
      const t = s.querySelector('#fTitle').value.trim(), dt = s.querySelector('#fDate').value; if (!dt) return toast('날짜를 골라 주세요', true); if (!t) return toast('제목을 적어 주세요', true);
      const list = load(), it = { id: x.id || uid(), date: dt, start: s.querySelector('#fStart').value, end: s.querySelector('#fEnd').value, title: t, place: s.querySelector('#fPlace').value.trim(), memo: s.querySelector('#fMemo').value.trim(), updated: new Date().toISOString() };
      const i = list.findIndex(o => o.id === it.id); if (i >= 0) list[i] = it; else list.push(it);
      if (save(list)) { sel = dt; const d = new Date(dt + 'T00:00'); cur = new Date(d.getFullYear(), d.getMonth(), 1); close(); draw(); toast('일정을 저장했습니다'); }
    };
    s.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => { if (e.key === 'Enter') s.querySelector('#fOk').click(); }));
    const del = s.querySelector('#fDel'); if (del) del.onclick = () => confirmBox(`「${E(x.title)}」 일정을 지울까요?`, () => { save(load().filter(o => o.id !== x.id)); draw(); toast('지웠습니다'); });
  }

  /* ---------------- 업무수첩 ---------------- */
  let open = null, q = '', tag = '', dirty = 0;
  const when = iso => { const d = new Date(iso); if (isNaN(d)) return ''; const t = new Date(); return ymd(d) === ymd(t) ? `오늘 ${p2(d.getHours())}:${p2(d.getMinutes())}` : `${d.getFullYear() !== t.getFullYear() ? d.getFullYear() + '.' : ''}${d.getMonth() + 1}.${d.getDate()}`; };
  function drawNotes() {
    const list = load().sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (b.updated || '').localeCompare(a.updated || ''));
    const tags = [...new Set(list.map(x => x.tag).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'));
    const qq = q.trim().toLowerCase(), shown = list.filter(x => (!tag || x.tag === tag) && (!qq || (x.title + ' ' + x.body + ' ' + (x.tag || '')).toLowerCase().includes(qq)));
    const it = list.find(x => x.id === open);
    main.innerHTML = `<div class="nb${it ? ' editing' : ''}">
      <aside class="nb-list">
        <div class="nb-tools"><label class="nb-q">${IC.search}<input id="nQ" type="search" placeholder="수첩에서 찾기" value="${E(q)}"></label><button class="my-btn pri" id="nNew">${IC.plus}<span>새 메모</span></button></div>
        ${tags.length ? `<div class="nb-tags"><button class="${!tag ? 'on' : ''}" data-t="">전체 ${list.length}</button>${tags.map(t => `<button class="${tag === t ? 'on' : ''}" data-t="${E(t)}">${E(t)} ${list.filter(x => x.tag === t).length}</button>`).join('')}</div>` : ''}
        <div class="nb-items">${shown.length ? shown.map(x => `<button class="nb-it${x.id === open ? ' on' : ''}" data-id="${E(x.id)}">${x.pin ? `<span class="pin">${IC.pin}</span>` : ''}<b>${E(x.title || '(제목 없음)')}</b><small>${E((x.body || '').replace(/\s+/g, ' ').slice(0, 70))}</small><span class="meta">${x.tag ? `<em>${E(x.tag)}</em>` : ''}${when(x.updated)}</span></button>`).join('') : `<p class="my-empty">${qq || tag ? '찾는 메모가 없습니다.' : '아직 메모가 없습니다. [새 메모] 를 눌러 시작하세요.'}</p>`}</div>
        ${privacy}
      </aside>
      <section class="nb-ed">${it ? `
        <div class="nb-eh"><button class="my-ic nb-back" id="nBack" aria-label="목록으로">${IC.left}</button><input id="nTag" class="nb-tag" value="${E(it.tag || '')}" maxlength="20" placeholder="분류(예: 회의 · 교육 · 출동)" list="nTags"><datalist id="nTags">${tags.map(t => `<option value="${E(t)}">`).join('')}</datalist><span class="sp"></span><span class="nb-st" id="nSt">저장됨</span><button class="my-ic${it.pin ? ' on' : ''}" id="nPin" title="맨 위에 고정">${IC.pin}</button><button class="my-ic" id="nDel" title="지우기">${IC.trash}</button></div>
        <input id="nTitle" class="nb-title" value="${E(it.title)}" maxlength="120" placeholder="제목">
        <p class="nb-when">처음 쓴 날 ${E(when(it.created))} · 고친 날 ${E(when(it.updated))}</p>
        <textarea id="nBody" class="nb-body" placeholder="내용을 적으세요. 저절로 저장됩니다.">${E(it.body)}</textarea>` : `<div class="nb-none"><p>왼쪽에서 메모를 고르거나 <b>새 메모</b> 를 누르세요.</p></div>`}
      </section></div>`;
    const qi = $('nQ'); qi.oninput = () => { q = qi.value; const p = qi.selectionStart; drawNotes(); const n = $('nQ'); n.focus(); n.setSelectionRange(p, p); };
    $('nNew').onclick = () => { const l = load(), now = new Date().toISOString(), n = { id: uid(), title: '', body: '', tag: tag || '', pin: false, created: now, updated: now }; l.push(n); save(l); open = n.id; q = ''; drawNotes(); $('nTitle').focus(); };
    main.querySelectorAll('.nb-tags button').forEach(b => { b.onclick = () => { tag = b.dataset.t; drawNotes(); }; });
    main.querySelectorAll('.nb-it').forEach(b => { b.onclick = () => { flush(); open = b.dataset.id; drawNotes(); }; });
    if (!it) return;
    const upd = (patch, quiet) => { const l = load(), i = l.findIndex(x => x.id === open); if (i < 0) return; l[i] = Object.assign(l[i], patch, { updated: new Date().toISOString() }); if (save(l)) { const st = $('nSt'); if (st) st.textContent = '저장됨'; if (!quiet) drawNotes(); } };
    const later = () => { const st = $('nSt'); if (st) st.textContent = '저장 중…'; clearTimeout(dirty); dirty = setTimeout(() => { dirty = 0; upd({ title: $('nTitle').value, body: $('nBody').value, tag: $('nTag').value.trim() }, true); }, 600); };
    flush = () => { if (dirty) { clearTimeout(dirty); dirty = 0; if ($('nTitle')) upd({ title: $('nTitle').value, body: $('nBody').value, tag: $('nTag').value.trim() }, true); } };
    ['nTitle', 'nBody', 'nTag'].forEach(id => $(id).addEventListener('input', later));
    $('nTag').addEventListener('change', () => { flush(); drawNotes(); });
    $('nBack').onclick = () => { flush(); const l = load(), x = l.find(o => o.id === open); if (x && !x.title.trim() && !x.body.trim()) save(l.filter(o => o.id !== open)); open = null; drawNotes(); };
    $('nPin').onclick = () => { flush(); upd({ pin: !it.pin }); };
    $('nDel').onclick = () => confirmBox(`「${E(it.title || '(제목 없음)')}」 메모를 지울까요?`, () => { clearTimeout(dirty); dirty = 0; save(load().filter(o => o.id !== open)); open = null; drawNotes(); toast('지웠습니다'); });
  }
  let flush = () => { };
  window.addEventListener('pagehide', () => flush()); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });

  const draw = () => (PAGE === 'schedule' ? drawSchedule() : drawNotes());
  /* 관리자만 */
  const A = typeof TSAccess !== 'undefined' ? TSAccess : null;
  (A ? A.ready.catch(() => { }) : Promise.resolve()).then(() => {
    if (A && A.isSet && A.isGuest) { main.innerHTML = `<div class="my-locked">${IC.lock}<h2>관리자만 볼 수 있습니다</h2><p>${PAGE === 'schedule' ? '스케줄' : '업무수첩'}은 개인 기록이라 게스트 모드에서는 열리지 않습니다.</p><a class="my-btn pri" href="./">처음 화면으로</a></div>`; return; }
    tools(); draw();
  });
})();
