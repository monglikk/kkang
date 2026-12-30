/* KKANG 파일 보관함 화면 (files.html) — 한글 · PDF · 엑셀 등 일반 파일을 비공개 저장소에 두고 어느 기기에서나 내려받는다.
   · 폴더는 원판 폴더(공문서 관리 · 업무보고 › 주간보고 …)와 같다. 주소 끝 #폴더 로 바로 연다.
   · 컴퓨터에서는 바탕화면의 파일을 이 화면에 끌어다 놓으면 지금 폴더에 올라간다(첫 화면에서는 폴더 칸 위에 놓기).
   · 불러오는 순서: folders.js → log.js → store.js → access.js → files-core.js → files.js */
'use strict';
(() => {
  const $ = id => document.getElementById(id), main = $('my'), F = KKF, K = KKFiles;
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const p2 = n => String(n).padStart(2, '0');
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    up: svg('<path d="M12 20V9m0 0-4 4m4-4 4 4M5 5h14"/>'), down: svg('<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>'),
    folder: svg('<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>'), trash: svg('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'),
    move: svg('<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>'), lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
    eye: svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>'), file: svg('<path d="M6 3.5h8l4.5 4.5v12.5H6Z"/><path d="M14 3.5V8h4.5"/>'),
    drop: svg('<path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 15v4.5h16V15"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'),
  };
  let tt = 0; function toast(t, bad, keep) { let el = $('myToast'); if (!el) { el = document.createElement('div'); el.id = 'myToast'; el.className = 'my-toast'; document.body.appendChild(el); } el.textContent = t; el.classList.toggle('bad', !!bad); el.classList.add('on'); clearTimeout(tt); if (!keep) tt = setTimeout(() => el.classList.remove('on'), bad ? 5000 : 2600); }
  const modal = $('myModal');
  function sheet(html) { modal.innerHTML = `<div class="my-sheet" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; return modal.firstChild; }
  const close = () => { modal.hidden = true; modal.innerHTML = ''; };
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-x]')) close(); });
  const LOG = (k, t, h) => { if (typeof KKLOG !== 'undefined') KKLOG.add(k, t, h); };
  const day = v => { const d = new Date(v); return isNaN(d) ? '' : `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}`; };

  /* ── 폴더 나무: 원판 폴더(대시보드 · 설정 · 사진첩 · 링크만 있는 곳 제외) + 세부 폴더 + 보관함에서 만든 폴더 ── */
  const SECS = F.SECTIONS.filter(s => !/^(dash|set|photo)$/.test(s.kind || '') && !(s.links && !(s.subs || []).length));
  let ix = { folders: [], items: [] }, cur = '', st = 'ok', busy = false;
  function children(folder) {
    const out = new Map();
    if (!folder) SECS.forEach(s => out.set(s.n, s.n));
    else { const s = SECS.find(x => x.n === folder); if (s) (s.subs || []).forEach(x => out.set(F.folderOf(s, x), x.n)); }
    /* 보관함에서 새로 만든 폴더 · 파일이 있는 폴더 */
    ix.folders.concat(ix.items.map(x => x.folder || '')).forEach(f => { if (!f) return; if (folder && !(f.indexOf(folder + F.SEP) === 0)) return; const rest = folder ? f.slice(folder.length + F.SEP.length) : f; const k = rest.split(F.SEP)[0]; const full = folder ? folder + F.SEP + k : k;
      if ([...out.keys()].some(x => K.under(f, x))) return; /* 이미 있는 폴더(또는 그 안) */
      if (!folder && F.presets().some(p => K.under(f, p.folder))) return; /* 원판 세부 폴더(정책제안 등)는 그 원판 폴더 안에 */
      out.set(full, k); });
    return [...out.entries()].map(([full, name]) => ({ full, name }));
  }
  const nameOf = f => { if (!f) return '파일 보관함'; for (const s of SECS) { if (s.n === f) return s.n; const x = (s.subs || []).find(x => F.folderOf(s, x) === f); if (x) return s.n + ' › ' + x.n; } return f.split(F.SEP).join(' › '); };
  const parentOf = f => { for (const s of SECS) if ((s.subs || []).some(x => F.folderOf(s, x) === f)) return s.n; const i = f.lastIndexOf(F.SEP); return i > 0 ? f.slice(0, i) : ''; };

  /* ── 그리기 ── */
  const tkBox = () => `<div class="fl-tk">${TSStore.tokenHelp()}<label class="my-f"><span>토큰 붙여 넣기</span><input type="text" id="flTk" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore></label><div class="my-row end"><button class="my-btn pri" id="flTkOk">연결</button></div></div>`;
  function guide() {
    if (st === 'notoken') return `<div class="fl-warn">${IC.lock}<div><b>이 기기에 GitHub 연결(열쇠)이 없습니다</b><p>파일 보관함은 비공개라서, 열쇠(토큰)를 넣은 기기에서만 보고 올릴 수 있습니다. 아래 순서대로 하면 이 화면에서 바로 연결됩니다.</p>${tkBox()}</div></div>`;
    if (st === 'noaccess' || st === 'readonly' || st === 'badtoken') return `<div class="fl-warn">${IC.lock}<div><b>${st === 'badtoken' ? '열쇠(토큰)가 만료되었거나 틀렸습니다' : st === 'readonly' ? '열쇠에 쓰기 권한이 없습니다' : `지금 열쇠로는 비공개 저장소(${E(K.cfg().repo)})를 열 수 없습니다`}</b><p>아래 순서대로 <b>새 열쇠</b>를 만들어 바꿔 넣으면 됩니다. (새 열쇠 하나로 교안 · 사진 · 파일이 모두 됩니다)</p>${tkBox()}<p class="fl-or">이미 넣었다면 → <button class="my-btn sm" id="flRe">다시 확인</button></p></div></div>`;
    if (st === 'offline') return `<div class="fl-warn">${IC.lock}<div><b>인터넷에 연결되어 있지 않습니다</b><p>연결된 뒤 다시 열어 주세요.</p></div></div>`;
    return '';
  }
  /* 작은 그림(미리 보기): 화면에 가까워질 때 비공개 저장소에서 받아 기기에 담아 둔다 */
  let thIO = null; const thQ = []; let thN = 0;
  const thPump = () => { while (thN < 4 && thQ.length) { const im = thQ.shift(), p = im.dataset.th; thN++;
    (async () => { const key = 'https://kkang-private.local/' + encodeURI(p); let cs = null; try { cs = await caches.open('kkang-files-th'); const hit = await cs.match(key); if (hit) return hit.blob(); } catch (e) { }
      const b = await K.blob({ path: p }); try { if (cs) await cs.put(key, new Response(b)); } catch (e) { } return b; })()
      .then(b => { im.src = URL.createObjectURL(b); }).catch(() => { }).finally(() => { thN--; thPump(); }); } };
  function thumbs() { if (thIO) thIO.disconnect(); thIO = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; thIO.unobserve(en.target); thQ.push(en.target); thPump(); }), { rootMargin: '600px 0px' }); main.querySelectorAll('img[data-th]').forEach(im => thIO.observe(im)); }
  function draw() {
    const f = cur, kids = children(f), files = K.inFolder(ix, f).sort((a, b) => (b.added || '').localeCompare(a.added || ''));
    $('myTitle').innerHTML = f ? `<a href="#" data-go="">파일 보관함</a> ${parentOf(f) ? `<small>› <a href="#" data-go="${E(parentOf(f))}">${E(nameOf(parentOf(f)))}</a></small> ` : ''}<small>› ${E(nameOf(f).split(' › ').pop())}</small>` : '파일 보관함 <small class="fl-lock">' + IC.lock + ' 비공개</small>';
    tools();
    let h = guide();
    if (st === 'ok') {
      h += `<div class="fl-dz" id="flDz">${IC.drop}<div><b>${matchMedia('(pointer: fine)').matches ? '바탕화면의 파일을 이 화면에 끌어다 놓으세요' : '[파일 올리기] 를 눌러 파일을 고르세요'}</b><small>${f ? `「${E(nameOf(f))}」 에 올라갑니다` : '폴더 칸 위에 놓으면 그 폴더에 올라갑니다'} · 한글 · PDF · 엑셀 · 워드 · PPT 등 · 한 파일 50MB 까지</small></div></div>`;
      if (kids.length) h += `<h2 class="ph-h">${f ? '세부 폴더' : '폴더'}</h2><div class="ph-fs fl-fs">${kids.map(k => { const n = K.inFolder(ix, k.full, true).length; return `<button class="ph-f fl-f" data-go="${E(k.full)}" data-drop="${E(k.full)}"><span class="fl-fi">${IC.folder}</span><b>${E(k.name)}</b><small>${n ? `파일 ${n}개` : '비어 있음'}</small></button>`; }).join('')}${f ? `<button class="ph-f fl-f new" id="flNewF"><span class="fl-fi">${IC.plus}</span><b>새 폴더</b><small>이 안에 만들기</small></button>` : ''}</div>`;
      if (f || files.length) h += `<h2 class="ph-h">${f ? '파일' : '폴더 없는 파일'} ${files.length ? files.length + '개' : ''}</h2>` + (files.length ? `<div class="fl-list">${files.map(row).join('')}</div>` : `<p class="my-empty">아직 파일이 없습니다.</p>`);
    }
    h += `<p class="my-priv">${IC.lock}<span>파일은 비공개 저장소 <b>${E(K.cfg().owner)}/${E(K.cfg().repo)}</b> 에 저장됩니다. 공개 앱 주소로는 열리지 않고, 토큰이 연결된 기기에서만 보고 내려받을 수 있습니다.</span></p>`;
    main.innerHTML = h;
    main.querySelectorAll('[data-go]').forEach(b => { b.onclick = e => { e.preventDefault(); go(b.dataset.go); }; }); $('myTitle').querySelectorAll('[data-go]').forEach(b => { b.onclick = e => { e.preventDefault(); go(b.dataset.go); }; });
    if ($('flRe')) $('flRe').onclick = () => start(true);
    if ($('flTkOk')) { TSStore.bindTokenHelp(main); $('flTkOk').onclick = () => { const v = $('flTk').value.trim(); if (!v) return $('flTk').focus(); if (!/^(github_pat_|ghp_)/.test(v) && !confirm('github_pat_ 로 시작하지 않습니다. 그래도 넣을까요?')) return; TSStore.setToken(v); toast('연결했습니다 — 확인하는 중…'); start(true); }; }
    if ($('flNewF')) $('flNewF').onclick = newFolder;
    thumbs();
    main.querySelectorAll('.fl-r').forEach(r => { const x = ix.items.find(y => y.id === r.dataset.id); if (!x) return;
      r.querySelector('[data-a=dl]').onclick = () => guard(() => K.download(x), '내려받는 중…', null, () => LOG('file', '파일 내려받기 — ' + x.name, 'files.html#' + encodeURIComponent(x.folder || '')));
      const v = r.querySelector('[data-a=view]'); if (v) v.onclick = () => view(x); const v3 = r.querySelector('[data-a=view3]'); if (v3) v3.onclick = () => view(x); const v2 = r.querySelector('[data-a=view2]'); if (v2) { v2.onclick = () => view(x); v2.onkeydown = e => { if (e.key === 'Enter') view(x); }; }
      r.querySelector('[data-a=mv]').onclick = () => moveTo([x]); r.querySelector('[data-a=rm]').onclick = () => remove([x]); });
  }
  const canView = x => typeof KKView !== 'undefined' ? KKView.can(x) : /^(pdf|jpe?g|png|gif|webp|txt|md)$/.test(x.ext || '');
  const row = x => { const [kn, kc] = K.kind(x.ext); return `<div class="fl-r" data-id="${E(x.id)}">${x.thumb ? `<span class="fl-th"${canView(x) ? ' data-a="view3"' : ''}><img alt="" data-th="${E(x.thumb)}"></span>` : `<span class="fl-k ${kc}">${E(kn)}</span>`}<span class="fl-n"${canView(x) ? ' data-a="view2" role="button" tabindex="0" title="앱에서 열어 보기"' : ''}><b title="${E(x.name)}">${E(x.name)}</b><small>${K.size(x.size)} · ${day(x.added)}</small></span><span class="fl-a">${canView(x) ? `<button class="my-btn sm ghost" data-a="view" title="열어 보기">${IC.eye}<span>보기</span></button>` : ''}<button class="my-btn sm pri" data-a="dl" title="내려받기">${IC.down}<span>받기</span></button><button class="my-btn sm ghost" data-a="mv" title="다른 폴더로 옮기기">${IC.move}</button><button class="my-btn sm ghost danger" data-a="rm" title="지우기">${IC.trash}</button></span></div>`; };
  function tools() {
    const t = $('myTools'); t.innerHTML = st === 'ok' ? `<label class="my-btn pri" id="flUpBtn">${IC.up}<span>파일 올리기</span><input type="file" id="flFile" multiple hidden></label>` : '';
    if ($('flFile')) $('flFile').onchange = e => { const fl = [...e.target.files]; e.target.value = ''; if (fl.length) askUpload(fl, cur); };
  }
  function go(f) { cur = f || ''; const h = cur ? '#' + encodeURIComponent(cur) : ''; if (location.hash !== h) history.pushState(null, '', location.pathname + location.search + h); if (cur) LOG('file', '파일 보관함 — ' + nameOf(cur), 'files.html' + h); draw(); window.scrollTo(0, 0); }
  addEventListener('popstate', () => { cur = decodeURIComponent(location.hash.slice(1)); draw(); });

  /* ── 동작 ── */
  async function guard(fn, wait, done, after) { if (busy) return; busy = true; if (wait) toast(wait, false, true); try { const r = await fn(); if (done) toast(done); else $('myToast') && $('myToast').classList.remove('on'); if (after) after(r); return r; } catch (e) { toast(e.message || '실패했습니다', true); if (e.code === 'noaccess') { st = await K.state(true); draw(); } } finally { busy = false; } }
  function askUpload(fl, folder) {
    if (st !== 'ok') return toast('먼저 위 안내대로 GitHub 연결을 확인해 주세요', true);
    if (!folder) return pickFolder(`${fl.length}개 파일을 올릴 폴더`, f => askUpload(fl, f), true);
    const total = fl.reduce((a, f) => a + f.size, 0), big = fl.filter(f => f.size > K.MAXB);
    const s = sheet(`<h3>파일 ${fl.length}개 올리기</h3><p>「<b>${E(nameOf(folder))}</b>」 에 올립니다. (${K.size(total)})</p><ul class="fl-up">${fl.slice(0, 8).map(f => `<li${f.size > K.MAXB ? ' class="bad"' : ''}><span class="fl-k ${K.kind((/\.([^.]+)$/.exec(f.name) || [])[1] || '')[1]}">${E(K.kind(((/\.([^.]+)$/.exec(f.name) || [])[1] || '').toLowerCase())[0])}</span>${E(f.name)} <small>${K.size(f.size)}${f.size > K.MAXB ? ' — 50MB 초과, 뺍니다' : ''}</small></li>`).join('')}${fl.length > 8 ? `<li><small>… 그 밖에 ${fl.length - 8}개</small></li>` : ''}</ul>
      <p class="my-priv">${IC.lock}<span>비공개 저장소에 저장됩니다. 그래도 주민등록번호 등 민감한 개인정보 원본은 되도록 올리지 마세요.</span></p><div class="my-row end"><button class="my-btn" data-x>취소</button><button class="my-btn pri" id="upOk"${big.length === fl.length ? ' disabled' : ''}>올리기</button></div>`);
    s.querySelector('#upOk').onclick = () => { close(); const ok = fl.filter(f => f.size <= K.MAXB);
      guard(async () => { const a = await K.upload(ok, folder, m => toast(m, false, true)); ix = K.cached(); return a; }, '올리는 중…', `${ok.length}개를 올렸습니다`, a => { LOG('file', `파일 올리기 — ${a[0] ? a[0].name : ''}${a.length > 1 ? ` 외 ${a.length - 1}개` : ''}`, 'files.html#' + encodeURIComponent(folder)); if (cur !== folder) go(folder); else draw(); }); };
  }
  function pickFolder(title, cb, withSubs) {
    const opts = []; SECS.forEach(s => { opts.push({ f: s.n, t: s.n, d: 0 }); if (withSubs) (s.subs || []).forEach(x => opts.push({ f: F.folderOf(s, x), t: x.n, d: 1 })); });
    ix.folders.forEach(f => { if (!opts.some(o => o.f === f)) opts.push({ f, t: f.split(F.SEP).join(' › '), d: 1 }); });
    const s = sheet(`<h3>${E(title)}</h3><div class="ph-pick fl-pick">${opts.map((o, i) => `<button class="my-btn${o.d ? ' sub' : ''}" data-i="${i}"${o.f === cur ? ' disabled' : ''}>${IC.folder}<span>${E(o.t)}</span></button>`).join('')}</div><div class="my-row end"><button class="my-btn" data-x>취소</button></div>`);
    s.querySelectorAll('[data-i]').forEach(b => { b.onclick = () => { close(); cb(opts[+b.dataset.i].f); }; });
  }
  function moveTo(list) { pickFolder(`「${list[0].name}」${list.length > 1 ? ` 외 ${list.length - 1}개` : ''} 를 옮길 폴더`, f => guard(async () => { ix = await K.move(list, f); }, '옮기는 중…', '옮겼습니다', () => draw()), true); }
  function remove(list) {
    const s = sheet(`<h3>「${E(list[0].name)}」 을 지울까요?</h3><p>모든 기기의 파일 보관함에서 사라집니다. (저장소 기록에는 남아 있어 되살릴 수 있습니다)</p><div class="my-row end"><button class="my-btn" data-x>취소</button><button class="my-btn danger" id="dOk">지우기</button></div>`);
    s.querySelector('#dOk').onclick = () => { close(); guard(async () => { ix = await K.remove(list); }, '지우는 중…', '지웠습니다', () => draw()); };
  }
  function newFolder() {
    const s = sheet(`<h3>새 폴더</h3><p>「${E(nameOf(cur))}」 안에 만듭니다.</p><label class="my-f"><span>폴더 이름</span><input type="text" id="nfN" maxlength="30" placeholder="예: 2027 상반기"></label><div class="my-row end"><button class="my-btn" data-x>취소</button><button class="my-btn pri" id="nfOk">만들기</button></div>`);
    setTimeout(() => s.querySelector('#nfN').focus(), 50);
    s.querySelector('#nfOk').onclick = () => { const n = s.querySelector('#nfN').value.replace(/[\/\\|]/g, ' ').trim(); if (!n) return; const full = cur + F.SEP + n; close();
      guard(async () => { ix.folders.push(full); go(full); }, '', '폴더를 만들었습니다 — 파일을 올리면 저장됩니다'); };
  }
  async function view(x) {
    if (typeof KKView !== 'undefined') { LOG('file', '파일 보기 — ' + x.name, 'files.html#' + encodeURIComponent(x.folder || '')); return KKView.open(x); }
    const w = window.open('', '_blank'); if (w) w.document.title = x.name;
    try { const b = await K.blob(x), type = x.ext === 'pdf' ? 'application/pdf' : /^(txt|md)$/.test(x.ext) ? 'text/plain;charset=utf-8' : b.type || 'image/' + x.ext; const u = URL.createObjectURL(new Blob([b], { type })); if (w) w.location.href = u; else location.href = u; }
    catch (e) { if (w) w.close(); toast(e.message, true); }
  }

  /* ── 끌어다 놓기: 화면 어디든 놓으면 지금 폴더에, 폴더 칸 위에 놓으면 그 폴더에 ── */
  let dn = 0; const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  const dropTarget = e => e.target.closest && e.target.closest('[data-drop]');
  addEventListener('dragenter', e => { if (!hasFiles(e)) return; e.preventDefault(); dn++; document.body.classList.add('fl-dragging'); });
  addEventListener('dragover', e => { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = st === 'ok' ? 'copy' : 'none'; main.querySelectorAll('.fl-f.hot').forEach(x => x.classList.remove('hot')); const t = dropTarget(e); if (t) t.classList.add('hot'); });
  addEventListener('dragleave', e => { if (!hasFiles(e)) return; if (--dn <= 0) { dn = 0; document.body.classList.remove('fl-dragging'); } });
  addEventListener('drop', e => { if (!hasFiles(e)) return; e.preventDefault(); dn = 0; document.body.classList.remove('fl-dragging'); main.querySelectorAll('.fl-f.hot').forEach(x => x.classList.remove('hot'));
    const fl = [...e.dataTransfer.files].filter(f => f.size > 0 || f.type); if (!fl.length) return toast('폴더째로는 올릴 수 없습니다 — 파일을 골라 끌어다 놓아 주세요', true);
    const t = dropTarget(e); askUpload(fl, t ? t.dataset.drop : cur); });

  /* ── 시작 ── */
  const A = typeof TSAccess !== 'undefined' ? TSAccess : null;
  async function start(force) {
    main.innerHTML = '<p class="my-empty">비공개 저장소에 연결하는 중…</p>';
    st = await K.state(force);
    if (st === 'ok') { try { ix = await K.readIndex(); } catch (e) { toast(e.message, true); } }
    draw();
  }
  (A ? A.ready.catch(() => { }) : Promise.resolve()).then(() => {
    if (A && A.isSet && A.isGuest) { main.innerHTML = `<div class="my-locked">${IC.lock}<h2>관리자만 볼 수 있습니다</h2><p>파일 보관함은 게스트 모드에서는 열리지 않습니다.</p><a class="my-btn pri" href="./">처음 화면으로</a></div>`; return; }
    cur = decodeURIComponent(location.hash.slice(1)); LOG('file', '파일 보관함 ' + (cur ? '— ' + nameOf(cur) : '열기'), 'files.html' + location.hash); start();
  });
})();
