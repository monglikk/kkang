/* KKANG 사진첩 (photos.html)
   · 사진은 **비공개 저장소**(kkang-private)의 photos/ 에 올린다 → 휴대폰에서 올리면 컴퓨터 등 다른 기기에서도 보고 내려받는다.
     공개 앱 주소로는 열리지 않고, 열쇠(토큰)가 있는 기기에서만 보기 · 올리기 · 내려받기가 된다.
   · 목록: photos/index.json  { folders: [...], items: [{ id, name, folder, file, thumb, w, h, size, added }] }
   · 한 번 올리기 · 옮기기 · 지우기 = 커밋 하나 (Git Data API). 보기에도 열쇠가 필요하다. 한 번 본 사진은 기기 안(Cache Storage)에 두어 다음에 빨리 띄운다.
   · 기본은 긴 변 2560px 로 줄여 올린다(원본 크기 그대로도 고를 수 있음). 작은 그림(-t)을 따로 두어 목록을 빨리 띄운다.
   · 관리자만 연다(게스트 모드에서는 잠김 안내). 불러오는 순서: folders.js → store.js → access.js → files-core.js → photos.js */
'use strict';
(() => {
  const $ = id => document.getElementById(id), main = $('my');
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const p2 = n => String(n).padStart(2, '0');
  const ROOT = '', IX = 'photos/index.json', MAX = 2560, TH = 480;
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = {
    up: svg('<path d="M12 20V9m0 0-4 4m4-4 4 4M5 5h14"/>'), down: svg('<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14"/>'),
    folder: svg('<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2Z"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'),
    check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'), trash: svg('<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>'), move: svg('<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>'),
    x: svg('<path d="M6 6l12 12M18 6 6 18"/>'), left: svg('<path d="M15 5l-7 7 7 7"/>'), right: svg('<path d="M9 5l7 7-7 7"/>'),
    lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), photo: svg('<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4"/>'),
  };
  let tt = 0; function toast(t, bad, keep) { let el = $('myToast'); if (!el) { el = document.createElement('div'); el.id = 'myToast'; el.className = 'my-toast'; document.body.appendChild(el); } el.textContent = t; el.classList.toggle('bad', !!bad); el.classList.add('on'); clearTimeout(tt); if (!keep) tt = setTimeout(() => el.classList.remove('on'), bad ? 5000 : 2600); }
  const modal = $('myModal');
  function sheet(html) { modal.innerHTML = `<div class="my-sheet" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; const f = modal.querySelector('input[type=text]'); if (f) setTimeout(() => f.focus(), 50); return modal.firstChild; }
  const close = () => { modal.hidden = true; modal.innerHTML = ''; };
  modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-x]')) close(); });

  /* ── GitHub ── */
  const cfg = () => KKFiles.cfg(); /* 비공개 저장소 kkang-private */
  const enc = p => p.split('/').map(encodeURIComponent).join('/');
  async function gh(path, opt, raw) {
    const c = cfg(); if (!c.token) throw Object.assign(new Error('GitHub 연결이 필요합니다'), { code: 'notoken' });
    let r; try { r = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}${path}`, Object.assign({ headers: { Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json', Authorization: 'Bearer ' + c.token } }, opt || {})); }
    catch (e) { throw new Error('인터넷 연결이 끊겼거나 GitHub 에 닿지 않습니다'); }
    if (r.status === 404 && !(opt && opt.method)) return null;
    if (!r.ok) throw Object.assign(new Error(r.status === 401 ? 'GitHub 토큰이 만료되었거나 틀렸습니다' : r.status === 403 ? 'GitHub 토큰에 저장 권한이 없거나 요청이 너무 많습니다' : 'GitHub 요청 실패 (' + r.status + ')'), { status: r.status });
    return raw ? r.blob() : r.json();
  }
  const utf8 = b => new TextDecoder().decode(Uint8Array.from(atob(String(b).replace(/\s/g, '')), c => c.charCodeAt(0)));
  const fresh = ix => ({ folders: Array.isArray(ix && ix.folders) ? ix.folders : [], items: Array.isArray(ix && ix.items) ? ix.items : [], modified: ix && ix.modified || '' });
  async function readIndex(ref) {
    if (cfg().token) {
      const f = await gh(`/contents/${enc(ROOT + IX)}?ref=${encodeURIComponent(ref || cfg().branch)}&t=${Date.now()}`); if (!f) return fresh();
      let t = f.content ? utf8(f.content) : ''; if (!t) { const b = await gh(`/git/blobs/${f.sha}`); t = b ? utf8(b.content) : ''; }
      return fresh(JSON.parse(t || '{}'));
    }
    return fresh();
  }
  /* 파일 올리기 · 지우기 + 목록 고치기를 커밋 하나로. 그사이 다른 기기가 먼저 올렸으면 새 목록에 다시 적용해 재시도 */
  async function commit(files, mut, message, step) {
    const br = cfg().branch;
    for (let i = 0; i < files.length; i++) { const f = files[i]; if (f.b64 && !f.sha) { if (step) step(`올리는 중 ${i + 1}/${files.length}`); f.sha = (await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: f.b64, encoding: 'base64' }) })).sha; f.b64 = ''; } }
    for (let n = 0; n < 4; n++) {
      const ref = await gh(`/git/ref/heads/${encodeURIComponent(br)}`), head = ref.object.sha, cm = await gh(`/git/commits/${head}`);
      const ix = await readIndex(head); mut(ix); ix.modified = new Date().toISOString();
      const tree = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: cm.tree.sha, tree: files.map(f => ({ path: ROOT + f.path, mode: '100644', type: 'blob', sha: f.del ? null : f.sha })).concat([{ path: ROOT + IX, mode: '100644', type: 'blob', content: JSON.stringify(ix, null, 1) }]) }) });
      const c2 = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: tree.sha, parents: [head] }) });
      try { await gh(`/git/refs/heads/${encodeURIComponent(br)}`, { method: 'PATCH', body: JSON.stringify({ sha: c2.sha, force: false }) }); return ix; }
      catch (e) { if (e.status !== 422 && e.status !== 409) throw e; await new Promise(r => setTimeout(r, 700 + n * 600)); }
    }
    throw new Error('다른 곳에서 동시에 바뀌어 저장하지 못했습니다 — 잠시 뒤 다시 해 주세요');
  }
  /* 그림 보이기: 배포된 사본(빠름) → 아직 배포 전이면 GitHub 에서 직접 */
  const local = new Map(); // 방금 올린 사진 (배포 전에도 바로 보이게)
  async function blobOf(path) {
    if (local.has(path)) return local.get(path).blob;
    const key = 'https://kkang-private.local/' + encodeURI(path); let cs = null;
    try { cs = await caches.open('kkang-photos'); const hit = await cs.match(key); if (hit) return await hit.blob(); } catch (e) { }
    if (cfg().token) { const b = await gh(`/contents/${enc(ROOT + path)}?ref=${encodeURIComponent(cfg().branch)}`, null, true); if (b) { try { if (cs) await cs.put(key, new Response(b)); } catch (e) { } return b; } }
    throw new Error('사진을 불러오지 못했습니다');
  }
  /* 그림 띄우기: 비공개 저장소에서 열쇠로 받아 온다(한 번에 4장씩) */
  const q = []; let qn = 0;
  const pump = () => { while (qn < 4 && q.length) { const [im, p] = q.shift(); qn++; blobOf(p).then(b => { im.src = URL.createObjectURL(b); }).catch(() => { const t = im.closest('.ph-t, .ph-f'); if (t) t.classList.add('wait'); }).finally(() => { qn--; pump(); }); } };
  function imgFill(root) {
    (root || document).querySelectorAll('img[data-p]').forEach(im => {
      const p = im.dataset.p; im.removeAttribute('data-p');
      if (local.has(p)) { im.src = local.get(p).url; return; }
      if (!cfg().token) { const t = im.closest('.ph-t, .ph-f'); if (t) t.classList.add('wait'); return; }
      q.push([im, p]);
    });
    pump();
  }


  /* ── 상태 ── */
  let ix = fresh(), cur = '', sel = null, busy = false;
  const SEC = (typeof KKF !== 'undefined' ? KKF.SECTIONS : []).find(s => s.kind === 'photo');
  const folders = () => { const s = new Set([...(SEC && SEC.subs || []).map(x => x.n), ...ix.folders, ...ix.items.map(x => x.folder || '').filter(Boolean)]); return [...s].sort((a, b) => a.localeCompare(b, 'ko')); };
  const newest = (a, b) => (b.added || '').localeCompare(a.added || '');
  const inF = f => ix.items.filter(x => (x.folder || '') === f).sort(newest);
  const day = v => { const d = new Date(v); return isNaN(d) ? '' : `${d.getFullYear()}.${p2(d.getMonth() + 1)}.${p2(d.getDate())}`; };
  const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
  const LOG = (k, t, h) => { if (typeof KKLOG !== 'undefined') KKLOG.add(k, t, h); };
  const remember = () => { try { localStorage.setItem('kkang:photoN', String(ix.items.length)); } catch (e) { } };

  /* ── 그리기 ── */
  function draw() {
    remember(); const f = cur, list = inF(f);
    $('myTitle').innerHTML = f ? `<a href="#" id="phUp">사진첩</a> <small>› ${E(f)}</small>` : '사진첩';
    if ($('phUp')) $('phUp').onclick = e => { e.preventDefault(); go(''); };
    tools();
    let h = '';
    if (!f) {
      const fs = folders();
      h += `<h2 class="ph-h">폴더</h2><div class="ph-fs">${fs.map(n => { const a = inF(n); return `<button class="ph-f" data-f="${E(n)}"><span class="ph-cv">${a[0] ? `<img data-p="${E(a[0].thumb)}" alt="">` : IC.folder}</span><b>${E(n)}</b><small>${a.length ? `사진 ${a.length}장` : '비어 있음'}</small></button>`; }).join('')}<button class="ph-f new" id="phNewF"><span class="ph-cv">${IC.plus}</span><b>새 폴더</b><small>이름을 정해 만들기</small></button></div>`;
      if (list.length) h += `<div class="ph-hrow"><h2 class="ph-h">폴더 없는 사진 ${list.length}장</h2><span class="ph-hb" id="phHb"></span></div>${sel ? '<p class="ph-tip">옮길 사진을 하나씩 눌러 고르세요 (✓ 표시). 다 고르면 위의 [고른 ○장 옮기기] 를 누릅니다.</p>' : ''}`;
    }
    h += list.length ? `<div class="ph-grid${sel ? ' sel' : ''}">${list.map(x => `<button class="ph-t${sel && sel.has(x.id) ? ' on' : ''}" data-id="${E(x.id)}" title="${E(x.name)}"><img data-p="${E(x.thumb)}" alt="${E(x.name)}" loading="lazy"><i class="ph-ck">${IC.check}</i></button>`).join('')}</div>`
      : f ? `<div class="my-empty ph-empty">${IC.photo}<p>이 폴더에 아직 사진이 없습니다.<br>위의 <b>[사진 올리기]</b> 를 눌러 휴대폰 사진을 올리면, 다른 기기에서도 여기서 보고 내려받을 수 있습니다.</p></div>` : '';
    h += `<p class="my-priv">${IC.lock}<span>사진은 비공개 저장소 <b>${E(cfg().owner)}/${E(cfg().repo)}</b> 에 저장됩니다. 공개 앱 주소로는 열리지 않고, 열쇠(토큰)가 있는 기기에서만 보고 내려받을 수 있습니다.</span></p>`
    main.innerHTML = h; imgFill(main);
    main.querySelectorAll('[data-f]').forEach(b => { b.onclick = () => go(b.dataset.f); });
    if ($('phNewF')) $('phNewF').onclick = newFolder;
    hb();
    main.querySelectorAll('.ph-t').forEach(b => { b.onclick = () => { const id = b.dataset.id; if (sel) { sel.has(id) ? sel.delete(id) : sel.add(id); b.classList.toggle('on'); tools(); hb(); } else view(list, list.findIndex(x => x.id === id)); }; });
  }
  /* '폴더 없는 사진' 줄의 단추: 평소엔 [골라서 폴더로 옮기기], 고르는 중엔 [고른 N장 옮기기] */
  function hb() {
    const el = $('phHb'); if (!el) return;
    if (!sel) { el.innerHTML = `<button class="my-btn sm pri" id="phPick">${IC.check}<span>골라서 폴더로 옮기기</span></button>`; $('phPick').onclick = () => { sel = new Set(); draw(); }; return; }
    const n = sel.size; el.innerHTML = `<button class="my-btn sm ghost" id="phPickX">취소</button><button class="my-btn sm pri" id="phPickGo"${n ? '' : ' disabled'}>${IC.move}<span>${n ? `고른 ${n}장 옮기기` : '사진을 눌러 고르세요'}</span></button>`;
    $('phPickX').onclick = () => { sel = null; draw(); }; $('phPickGo').onclick = () => moveTo(ix.items.filter(x => sel.has(x.id)));
  }
  function tools() {
    const t = $('myTools');
    if (sel) { const n = sel.size; t.innerHTML = `<span class="ph-n">${n}장 고름</span><button class="my-btn" id="phAll">모두</button><button class="my-btn" id="phDl"${n ? '' : ' disabled'}>${IC.down}<span>내려받기</span></button><button class="my-btn" id="phMv"${n ? '' : ' disabled'}>${IC.move}<span>옮기기</span></button><button class="my-btn danger" id="phDel"${n ? '' : ' disabled'}>${IC.trash}<span>지우기</span></button><button class="my-btn ghost" id="phSelX">취소</button>`;
      $('phAll').onclick = () => { const l = inF(cur); sel = sel.size === l.length ? new Set() : new Set(l.map(x => x.id)); draw(); };
      $('phSelX').onclick = () => { sel = null; draw(); }; const pick = () => ix.items.filter(x => sel.has(x.id));
      $('phDl').onclick = () => download(pick()); $('phMv').onclick = () => moveTo(pick()); $('phDel').onclick = () => remove(pick()); return; }
    t.innerHTML = `<label class="my-btn pri" id="phUpBtn">${IC.up}<span>사진 올리기</span><input type="file" id="phFile" accept="image/*" multiple hidden></label>${inF(cur).length ? `<button class="my-btn ghost" id="phSel">${IC.check}<span>선택</span></button>` : ''}`;
    $('phFile').onchange = e => { const fl = [...e.target.files]; e.target.value = ''; if (fl.length) askUpload(fl); };
    $('phUpBtn').addEventListener('click', e => { if (!cfg().token) { e.preventDefault(); needToken(); } });
    if ($('phSel')) $('phSel').onclick = () => { sel = new Set(); draw(); };
  }
  function go(f) { cur = f; sel = null; if (f) LOG('photo', '사진첩 — ' + f, 'photos.html#' + encodeURIComponent(f)); const h = f ? '#' + encodeURIComponent(f) : ''; if (location.hash !== h) history.pushState(null, '', location.pathname + location.search + h); draw(); window.scrollTo(0, 0); }
  window.addEventListener('popstate', () => { cur = decodeURIComponent(location.hash.slice(1)); sel = null; closeView(); draw(); });
  $('phBack').addEventListener('click', e => { if (cur) { e.preventDefault(); go(''); } else { try { sessionStorage.setItem('kkang:started', 'dash'); } catch (x) { } } });

  function needToken() {
    const s = sheet(`<h3>GitHub 연결(열쇠)이 필요합니다</h3><p>사진을 올리려면 이 기기에 열쇠(토큰)가 있어야 합니다. 보기 · 내려받기는 연결 없이도 됩니다. 아래 순서대로 하면 여기서 바로 연결됩니다.</p>${TSStore.tokenHelp()}<label class="my-f"><span>토큰 붙여 넣기</span><input type="text" id="phTk" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore></label><div class="my-row end"><button class="my-btn" data-x>닫기</button><button class="my-btn pri" id="phTkOk">연결</button></div>`);
    TSStore.bindTokenHelp(s);
    s.querySelector('#phTkOk').onclick = () => { const v = s.querySelector('#phTk').value.trim(); if (!v) return s.querySelector('#phTk').focus(); if (!/^(github_pat_|ghp_)/.test(v) && !confirm('github_pat_ 로 시작하지 않습니다. 그래도 넣을까요?')) return; TSStore.setToken(v); close(); KKFiles.state(true).then(st => { if (st === 'ok') { toast('연결했습니다 — 이제 [사진 올리기] 를 누르세요'); tools(); } else lockView(st); }); };
  }

  function newFolder() {
    const s = sheet(`<h3>새 폴더</h3><label class="my-f"><span>폴더 이름</span><input type="text" id="nfN" maxlength="30" placeholder="예: 2027 신임과정 사진"></label><div class="my-row end"><button class="my-btn" data-x>취소</button><button class="my-btn pri" id="nfOk">만들기</button></div>`);
    const inp = s.querySelector('#nfN'), ok = async () => { const n = inp.value.replace(/[\/\\#?]+/g, ' ').replace(/\s+/g, ' ').trim(); if (!n) return inp.focus(); if (folders().includes(n)) { close(); return go(n); }
      if (!cfg().token) { close(); return needToken(); } close(); await run(() => commit([], x => { if (!x.folders.includes(n)) x.folders.push(n); }, `KKANG 사진첩: 폴더 만들기 — ${n}`), '폴더를 만들었습니다'); go(n); };
    s.querySelector('#nfOk').onclick = ok; inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
  }
  async function run(job, done) { if (busy) return toast('앞의 일을 하는 중입니다 — 잠시만요'); busy = true; document.body.classList.add('ph-busy'); try { ix = await job(); remember(); if (done) toast(done); } catch (e) { /* 실패는 눌러서 닫을 때까지 남겨 둔다 */ toast((e.code === 'notoken' ? 'GitHub 연결이 필요합니다' : e.message) + ' — 이 글을 누르면 닫힙니다', true, true); const t = $('myToast'); if (t) t.onclick = () => t.classList.remove('on'); if (e.status === 403 || e.status === 404) KKFiles.state(true).then(st => { if (st !== 'ok') lockView(st); }); } finally { busy = false; document.body.classList.remove('ph-busy'); } }

  /* ── 올리기 ── */
  function askUpload(fl) {
    if (!cfg().token) return needToken();
    const where = cur ? `「${E(cur)}」 폴더` : '사진첩(폴더 없음)', total = fl.reduce((a, f) => a + f.size, 0);
    const s = sheet(`<h3>사진 ${fl.length}장 올리기</h3><p>${where}에 올립니다. (${kb(total)})</p><label class="ph-opt"><input type="checkbox" id="upOrig"> 원본 크기 그대로 올리기 <small>기본은 긴 변 ${MAX}px 로 줄여 올립니다 — 화면 · 인쇄에 충분하고 빨리 올라갑니다</small></label><p class="my-priv">${IC.lock}<span>비공개 저장소에 저장됩니다. 그래도 주민등록번호 등 민감한 개인정보가 찍힌 사진은 되도록 올리지 마세요.</span></p><div class="my-row end"><button class="my-btn" data-x>취소</button><button class="my-btn pri" id="upOk">${IC.up}<span>올리기</span></button></div>`);
    s.querySelector('#upOk').onclick = () => { const orig = s.querySelector('#upOrig').checked; close(); upload(fl, orig); };
  }
  async function decode(file) {
    if (window.createImageBitmap) { try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { } }
    const u = URL.createObjectURL(file), im = new Image(); im.src = u; await im.decode(); return im;
  }
  function shrink(src, max, q) { const w0 = src.width, h0 = src.height, k = Math.min(1, max / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k)); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(src, 0, 0, w, h); return new Promise((ok, no) => cv.toBlob(b => (b ? ok({ blob: b, w, h }) : no(new Error('사진을 바꾸지 못했습니다'))), 'image/jpeg', q)); }
  const toB64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(b); });
  const stamp = d => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
  async function upload(fl, orig) {
    if (busy) return toast('앞의 일을 하는 중입니다 — 잠시만요');
    const files = [], items = [], folder = cur, now = new Date();
    busy = true; document.body.classList.add('ph-busy');
    try {
      for (let i = 0; i < fl.length; i++) {
        toast(`사진 준비 중 ${i + 1}/${fl.length}`, false, true);
        const f = fl[i], src = await decode(f), id = stamp(now) + '-' + p2(i) + Math.random().toString(36).slice(2, 6);
        const keep = orig && /^image\/(jpeg|png|webp|gif)$/.test(f.type), ext = keep ? ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' })[f.type] : 'jpg';
        const full = keep ? { blob: f, w: src.width, h: src.height } : await shrink(src, MAX, 0.86), th = await shrink(src, TH, 0.78);
        if (src.close) src.close();
        const fp = `photos/${id}.${ext}`, tp = `photos/${id}-t.jpg`;
        files.push({ path: fp, b64: await toB64(full.blob) }, { path: tp, b64: await toB64(th.blob) });
        local.set(fp, { blob: full.blob, url: URL.createObjectURL(full.blob) }); local.set(tp, { blob: th.blob, url: URL.createObjectURL(th.blob) });
        items.push({ id, name: (f.name || '사진').replace(/\.[^.]+$/, '') || '사진', ext, folder, file: fp, thumb: tp, w: full.w, h: full.h, size: full.blob.size, added: new Date(now.getTime() + i).toISOString() });
      }
    } catch (e) { busy = false; document.body.classList.remove('ph-busy'); return toast('사진을 읽지 못했습니다 — ' + (e.message || '알 수 없는 형식'), true); }
    busy = false; document.body.classList.remove('ph-busy');
    await run(() => commit(files, x => { x.items.push(...items); if (folder && !x.folders.includes(folder) && !(SEC && (SEC.subs || []).some(s => s.n === folder))) x.folders.push(folder); }, `KKANG 사진첩: 사진 ${items.length}장 올리기${folder ? ' — ' + folder : ''}`, t => toast(t, false, true)), `사진 ${items.length}장을 올렸습니다 — 다른 기기에서도 바로 보입니다`);
    LOG('photo', `사진 ${items.length}장 올림 — ${folder || '사진첩'}`, 'photos.html' + (folder ? '#' + encodeURIComponent(folder) : '')); draw();
  }

  /* ── 내려받기 · 옮기기 · 지우기 ── */
  const fname = x => `${x.name || x.id}.${x.ext || (x.file.split('.').pop())}`;
  async function download(list) {
    if (!list.length) return;
    for (let i = 0; i < list.length; i++) {
      toast(list.length > 1 ? `내려받는 중 ${i + 1}/${list.length}` : '내려받는 중…', false, true);
      try { const b = await blobOf(list[i].file), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = fname(list[i]); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000); }
      catch (e) { toast(`「${list[i].name}」 을 받지 못했습니다`, true); return; }
      if (i < list.length - 1) await new Promise(r => setTimeout(r, 450));
    }
    toast(list.length > 1 ? `${list.length}장을 내려받았습니다` : '내려받았습니다'); LOG('photo', `사진 ${list.length}장 내려받음 — ${cur || '사진첩'}`, 'photos.html' + (cur ? '#' + encodeURIComponent(cur) : ''));
  }
  function moveTo(list) {
    if (!list.length) return; if (!cfg().token) return needToken();
    const fs = folders(), s = sheet(`<h3>${list.length}장을 옮길 폴더</h3><div class="ph-pick">${fs.map(n => `<button class="my-btn" data-to="${E(n)}"${n === cur ? ' disabled' : ''}>${IC.folder}<span>${E(n)}</span></button>`).join('')}<button class="my-btn" data-to=""${!cur ? ' disabled' : ''}>${IC.photo}<span>폴더 없음</span></button></div><div class="my-row end"><button class="my-btn" data-x>취소</button></div>`);
    s.querySelectorAll('[data-to]').forEach(b => { b.onclick = async () => { const to = b.dataset.to, ids = new Set(list.map(x => x.id)); close(); closeView(); sel = null;
      await run(() => commit([], x => { x.items.forEach(it => { if (ids.has(it.id)) it.folder = to; }); }, `KKANG 사진첩: 사진 ${ids.size}장 옮기기 → ${to || '폴더 없음'}`), `${ids.size}장을 「${to || '폴더 없음'}」 으로 옮겼습니다`); draw(); }; });
  }
  function remove(list) {
    if (!list.length) return; if (!cfg().token) return needToken();
    const s = sheet(`<h3>사진 ${list.length}장을 지울까요?</h3><p>모든 기기의 사진첩에서 사라집니다. (저장소 기록에는 남아 있어 되살릴 수 있습니다)</p><div class="my-row end"><button class="my-btn" data-x>취소</button><button class="my-btn danger" id="dOk">지우기</button></div>`);
    s.querySelector('#dOk').onclick = async () => { const ids = new Set(list.map(x => x.id)); close(); closeView(); sel = null;
      await run(() => commit(list.flatMap(x => [{ path: x.file, del: true }, { path: x.thumb, del: true }]), x => { x.items = x.items.filter(it => !ids.has(it.id)); }, `KKANG 사진첩: 사진 ${ids.size}장 지우기`), `${ids.size}장을 지웠습니다`); draw(); };
  }

  /* ── 크게 보기 ── */
  const pv = $('phView'); let vl = [], vi = 0, tx0 = null;
  function view(list, i) { vl = list; vi = i; pv.hidden = false; document.body.classList.add('ph-open'); paintView(); }
  function closeView() { pv.hidden = true; pv.innerHTML = ''; document.body.classList.remove('ph-open'); }
  function paintView() {
    const x = vl[vi]; if (!x) return closeView();
    pv.innerHTML = `<div class="ph-vt"><div class="ph-vn"><b>${E(x.name)}</b><small>${day(x.added)}${x.w ? ` · ${x.w}×${x.h}` : ''}${x.size ? ' · ' + kb(x.size) : ''} · ${vi + 1}/${vl.length}<span class="ph-tip"> · 두 번 눌러 확대 · 옆으로 밀어 넘기기</span></small></div>
      <button class="my-btn pri" id="vDl">${IC.down}<span>내려받기</span></button><button class="my-btn" id="vMv">${IC.move}<span>옮기기</span></button><button class="my-btn danger" id="vDel">${IC.trash}<span>지우기</span></button><button class="my-btn ghost" id="vX" aria-label="닫기">${IC.x}</button></div>
      <div class="ph-vi"><img data-p="${E(x.thumb)}" class="ph-lo" alt=""><img data-p="${E(x.file)}" class="ph-hi" alt="${E(x.name)}"></div>
      ${vi > 0 ? `<button class="ph-nav l" id="vL" aria-label="앞 사진">${IC.left}</button>` : ''}${vi < vl.length - 1 ? `<button class="ph-nav r" id="vR" aria-label="다음 사진">${IC.right}</button>` : ''}`;
    imgFill(pv); const hi = pv.querySelector('.ph-hi'); /* 'hi' 는 아이콘 CSS(.hi = 16px)와 겹쳐서 ph- 를 붙임 */ hi.addEventListener('load', () => pv.querySelector('.ph-vi').classList.add('ok'));
    $('vX').onclick = closeView; $('vDl').onclick = () => download([x]); $('vMv').onclick = () => moveTo([x]); $('vDel').onclick = () => remove([x]);
    if ($('vL')) $('vL').onclick = () => { vi--; paintView(); }; if ($('vR')) $('vR').onclick = () => { vi++; paintView(); };
    zoomOn(pv.querySelector('.ph-vi'));
  }
  /* 확대: 두 손가락 벌리기 · 두 번 누르기(두 번 클릭) · 마우스 휠 · 확대한 채 끌어 옮기기 — 원래 크기일 때만 옆으로 밀어 넘긴다 */
  let zm = { s: 1, x: 0, y: 0 };
  const zoomed = () => zm.s > 1.02;
  function zoomOn(box) {
    if (!box) return; zm = { s: 1, x: 0, y: 0 }; const imgs = [...box.querySelectorAll('img')], pts = new Map(); let pin = null, pan = null, tapT = 0, tapX = 0, tapY = 0;
    const lim = () => { const r = box.getBoundingClientRect(), mx = r.width * (zm.s - 1) / 2, my = r.height * (zm.s - 1) / 2; zm.x = Math.max(-mx, Math.min(mx, zm.x)); zm.y = Math.max(-my, Math.min(my, zm.y)); };
    const put = (anim) => { if (zm.s < 1.02) zm = { s: 1, x: 0, y: 0 }; lim(); imgs.forEach(i => { i.style.transition = anim ? 'transform .2s ease-out' : 'none'; i.style.transform = `translate(${zm.x}px, ${zm.y}px) scale(${zm.s})`; }); box.classList.toggle('zoom', zoomed()); };
    /* 한 점(cx, cy)을 기준으로 확대 · 축소 */
    const at = (ns, cx, cy, anim) => { const r = box.getBoundingClientRect(), ox = cx - (r.left + r.width / 2), oy = cy - (r.top + r.height / 2); ns = Math.max(1, Math.min(5, ns)); const k = ns / zm.s; zm.x = ox - (ox - zm.x) * k; zm.y = oy - (oy - zm.y) * k; zm.s = ns; put(anim); };
    box.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); try { box.setPointerCapture(e.pointerId); } catch (er) { }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pin = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: zm.s, cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2 }; pan = null; }
      else if (zoomed()) pan = { x: e.clientX, y: e.clientY, zx: zm.x, zy: zm.y }; });
    box.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pin && pts.size >= 2) { const [a, b] = [...pts.values()]; at(pin.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / (pin.d || 1), pin.cx, pin.cy, false); }
      else if (pan) { zm.x = pan.zx + e.clientX - pan.x; zm.y = pan.zy + e.clientY - pan.y; put(false); } });
    const up = e => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (pts.size < 2) pin = null; if (!pts.size) { pan = null; put(true); }
      /* 두 번 누르기: 원래 크기 ↔ 2.5배 */
      if (e.type === 'pointerup' && e.pointerType !== 'mouse') { const now = Date.now(); if (now - tapT < 320 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 30) { tapT = 0; zoomed() ? (zm = { s: 1, x: 0, y: 0 }, put(true)) : at(2.5, e.clientX, e.clientY, true); } else { tapT = now; tapX = e.clientX; tapY = e.clientY; } } };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('dblclick', e => { e.preventDefault(); zoomed() ? (zm = { s: 1, x: 0, y: 0 }, put(true)) : at(2.5, e.clientX, e.clientY, true); });
    box.addEventListener('wheel', e => { e.preventDefault(); at(zm.s * (e.deltaY < 0 ? 1.18 : 1 / 1.18), e.clientX, e.clientY, true); }, { passive: false });
    put(false);
  }
  document.addEventListener('keydown', e => { if (!modal.hidden) { if (e.key === 'Escape') close(); return; } if (pv.hidden) return; if (e.key === 'Escape') closeView(); if (e.key === 'ArrowLeft' && vi > 0) { vi--; paintView(); } if (e.key === 'ArrowRight' && vi < vl.length - 1) { vi++; paintView(); } });
  pv.addEventListener('touchstart', e => { tx0 = e.touches.length === 1 && !zoomed() ? e.touches[0].clientX : null; }, { passive: true }); pv.addEventListener('touchmove', e => { if (e.touches.length > 1 || zoomed()) tx0 = null; }, { passive: true });
  pv.addEventListener('touchend', e => { if (tx0 == null) return; const d = e.changedTouches[0].clientX - tx0; tx0 = null; if (Math.abs(d) < 50) return; if (d < 0 && vi < vl.length - 1) { vi++; paintView(); } else if (d > 0 && vi > 0) { vi--; paintView(); } });
  pv.addEventListener('click', e => { if (zoomed()) return; if (e.target === pv) closeView(); });

  /* 열쇠가 없거나 비공개 저장소를 못 열면: 그 자리에서 열쇠를 만들고 붙여 넣는 안내 */
  function lockView(st) {
    $('myTools').innerHTML = '';
    main.innerHTML = `<div class="fl-warn">${IC.lock}<div><b>${st === 'notoken' ? '이 기기에 GitHub 연결(열쇠)이 없습니다' : st === 'offline' ? '인터넷에 연결되어 있지 않습니다' : st === 'badtoken' ? '열쇠(토큰)가 만료되었거나 틀렸습니다' : '지금 열쇠로는 비공개 저장소(' + E(cfg().repo) + ')를 열 수 없습니다'}</b>
      <p>사진첩은 비공개라서 열쇠(토큰)를 넣은 기기에서만 보고 올릴 수 있습니다. 아래 순서대로 하면 이 화면에서 바로 연결됩니다.</p>${st === 'offline' ? '' : `${TSStore.tokenHelp()}<label class="my-f"><span>토큰 붙여 넣기</span><input type="text" id="phTk2" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore></label><div class="my-row end">${st === 'notoken' ? '' : '<button class="my-btn" id="phRe">다시 확인</button>'}<button class="my-btn pri" id="phTkOk2">연결</button></div>`}</div></div>`;
    TSStore.bindTokenHelp(main);
    const go = async () => { main.innerHTML = '<p class="my-empty">확인하는 중…</p>'; const s2 = await KKFiles.state(true); if (s2 !== 'ok') return lockView(s2); try { ix = await readIndex(); } catch (e) { toast(e.message, true, true); } toast('연결했습니다'); draw(); };
    if ($('phRe')) $('phRe').onclick = go;
    if ($('phTkOk2')) $('phTkOk2').onclick = () => { const v = $('phTk2').value.trim(); if (!v) return $('phTk2').focus(); if (!/^(github_pat_|ghp_)/.test(v) && !confirm('github_pat_ 로 시작하지 않습니다. 그래도 넣을까요?')) return; TSStore.setToken(v); go(); };
  }
  /* ── 시작 ── */
  const A = typeof TSAccess !== 'undefined' ? TSAccess : null;
  (A ? A.ready.catch(() => { }) : Promise.resolve()).then(async () => {
    if (A && A.isSet && A.isGuest) { main.innerHTML = `<div class="my-locked">${IC.lock}<h2>관리자만 볼 수 있습니다</h2><p>사진첩은 게스트 모드에서는 열리지 않습니다.</p><a class="my-btn pri" href="./">처음 화면으로</a></div>`; return; }
    cur = decodeURIComponent(location.hash.slice(1)); main.innerHTML = '<p class="my-empty">비공개 저장소에서 사진을 불러오는 중…</p>';
    const st = await KKFiles.state();
    if (st !== 'ok') { lockView(st); return; }
    try { ix = await readIndex(); } catch (e) { toast(e.message, true, true); }
    LOG('photo', '사진첩 ' + (cur ? '— ' + cur : '열기'), 'photos.html' + (cur ? '#' + encodeURIComponent(cur) : '')); draw();
  });
})();
