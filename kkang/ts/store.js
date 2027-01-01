/* TAESTEP 저장소 — 교안을 읽고 저장한다
   · 올려 둔 교안(저장본): decks/<이름>.json + decks/index.json (GitHub 저장소 → GitHub Pages 로 배포)
   · 작업본: 고치는 중인 교안. 이 기기(IndexedDB)에 자동 보관 → [저장] 을 누르면 GitHub 저장소에 올림
       _base   = 이 작업본이 시작한 저장본의 저장 시각 (저장 직전에 저장소 것과 다르면 그 사이 다른 곳에서 저장한 것)
       _synced = 저장소에 올렸고 배포(1~2분)를 기다리는 사본 — 저장본으로 친다
   · 보관함: 사용자가 고르지 않은 쪽(작업본 · 되돌리기 전 모습)을 30일 동안 둔다. 고르지 않은 내용을 지우지 않는다.
   · 저장 이력: 저장할 때마다 GitHub 에 커밋이 남으므로, 그 기록이 곧 판 목록이다.
   · 내 그림: 편집 중에는 교안 안에 들어 있다가, 저장할 때 media/ 파일로 올리고 주소로 바꾼다 */
'use strict';
const TSStore = (() => {
  const ROOT = 'kkang/';
  const fileId = t => String(t || '').replace(/[\\/:*?"<>|#%&+]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || '새 교안';
  const bust = u => u + (u.includes('?') ? '&' : '?') + 't=' + Date.now();
  const KEEP_DAYS = 30;

  /* ---------- 이 기기 보관 (IndexedDB) ---------- */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('taestep', 2);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('drafts')) d.createObjectStore('drafts', { keyPath: 'id' }); if (!d.objectStoreNames.contains('kept')) d.createObjectStore('kept', { keyPath: 'key' }); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(store, mode); const q = fn(t.objectStore(store)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
  const draftGet = id => tx('drafts', 'readonly', s => s.get(id)).catch(() => null);
  const draftPut = deck => tx('drafts', 'readwrite', s => s.put(deck)).then(() => true).catch(() => false); // false = 보관 공간 부족 등
  const draftDel = id => tx('drafts', 'readwrite', s => s.delete(id)).catch(() => null);
  const draftAll = () => tx('drafts', 'readonly', s => s.getAll()).catch(() => []);
  /* 보관함 (30일) */
  const keepPut = (deck, why) => { const at = new Date().toISOString(); const d = JSON.parse(JSON.stringify(deck)); delete d._synced; return tx('kept', 'readwrite', s => s.put({ key: `${deck.id}@${at}`, id: deck.id, title: deck.title || deck.id, at, why: why || '', slides: (deck.slides || []).length, deck: d })).then(() => true).catch(() => false); };
  async function keepList(id) { const all = await tx('kept', 'readonly', s => s.getAll()).catch(() => []); const limit = Date.now() - KEEP_DAYS * 864e5; const old = all.filter(k => new Date(k.at).getTime() < limit); for (const k of old) await tx('kept', 'readwrite', s => s.delete(k.key)).catch(() => null); return all.filter(k => !old.includes(k) && (!id || k.id === id)).sort((a, b) => b.at.localeCompare(a.at)); }
  const keepDel = key => tx('kept', 'readwrite', s => s.delete(key)).catch(() => null);

  /* ---------- 비공개 교안 ----------
     업무보고 · 실적관리 · 개인관리(앱에서 '비공개'인 폴더)의 교안은 공개 저장소가 아니라 비공개 저장소(kkang-private)의 decks/ 에 둔다.
     공개 앱 주소로는 받을 수 없고, 이 기기의 GitHub 열쇠(토큰)로 관리자만 읽고 쓴다. (그림도 비공개 저장소 media/ 에 올린다 — 'priv:media/…') */
  const PRIV_ROOTS = ['업무보고', '정책제안', '업무 인수인계', '실적관리', '개인관리'];
  const isPriv = f => { f = String(f || ''); return PRIV_ROOTS.some(r => f === r || f.indexOf(r + ' / ') === 0); };
  const canPriv = () => !!repo().token && !(typeof TSAccess !== 'undefined' && TSAccess.isGuest);
  const privName = () => { let r = 'kkang-private'; try { r = localStorage.getItem('kkang:privRepo') || r; } catch (e) { } return r; };
  const dPath = (id, P) => `${P ? '' : ROOT}decks/${id}.json`, iPath = P => `${P ? '' : ROOT}decks/index.json`;
  let privIx = null, privAt = 0; const privIds = new Set();
  const accReady = async () => { if (typeof TSAccess !== 'undefined') { try { await TSAccess.ready; } catch (e) { } } }; // 관리자 확인이 끝난 뒤에 판단
  async function privIndex(fresh) {
    await accReady(); if (!canPriv()) return { items: [] };
    if (!fresh && privIx && Date.now() - privAt < 15000) return privIx;
    try { const f = await getFile(iPath(true), null, true); privIx = f ? JSON.parse(await fileText(f, true)) : { items: [] }; } catch (e) { privIx = privIx || { items: [] }; }
    privAt = Date.now(); (privIx.items || []).forEach(x => privIds.add(x.id)); return privIx;
  }

  /* ---------- 읽기 ---------- */
  async function index() { let pub = { items: [] }; try { const r = await fetch(bust('decks/index.json'), { cache: 'no-store' }); if (r.ok) pub = await r.json(); } catch (e) { }
    const pr = await privIndex(); if (!(pr.items || []).length) return pub;
    const ids = new Set(pr.items.map(x => x.id)); return Object.assign({}, pub, { items: (pub.items || []).filter(x => !ids.has(x.id)).concat(pr.items.map(x => Object.assign({}, x, { priv: 1 }))) }); }
  const meta = d => ({ id: d.id, title: d.title || d.id, subtitle: d.subtitle || '', audience: d.audience || '', minutes: d.minutes || 0, slides: d.locked ? (d.n || 0) : (d.slides || []).length, theme: d.theme || 'midnight', modified: d.modified || '', folder: d.folder || '' });
  const pending = (d, r) => !!d && !d._synced && (!r || (d.modified || '') > (r.modified || '')); // 저장 안 한 변경이 있는 작업본
  async function list() {
    const [ix, drafts] = await Promise.all([index(), draftAll()]);
    const map = new Map((ix.items || []).map(x => [x.id, Object.assign({}, x, { where: 'repo' })]));
    (drafts || []).forEach(d => { const r = map.get(d.id); if (!r) map.set(d.id, Object.assign(meta(d), { where: d._synced ? 'repo' : 'device' })); else if ((d.modified || '') > (r.modified || '')) map.set(d.id, Object.assign(meta(d), { where: d._synced ? 'repo' : 'both' })); });
    return [...map.values()].sort((a, b) => (b.modified || '').localeCompare(a.modified || ''));
  }
  /* 잠근 폴더의 교안은 암호화되어 있다({ enc: 1, iv, ct } + 겉에 보이는 제목 · 폴더 · 장 수). 관리자(열쇠 있음)면 풀어서, 아니면 '잠김' 껍데기로 준다 */
  async function unwrap(d, id) { if (!d) return d; d.id = id; if (!d.enc) return d; const A = typeof TSAccess !== 'undefined' ? TSAccess : null; if (A) await A.ready;
    const o = A && A.hasKey ? await A.decryptJson(d) : null; if (o) { o.id = id; o.modified = d.modified || o.modified; return o; }
    return { app: 'taestep', id, title: d.title || id, folder: d.folder || '', theme: d.theme, modified: d.modified || '', locked: true, n: d.n || 0, slides: [] }; }
  /* 비공개 교안의 그림: 비공개 저장소 media/ 에 두고, 교안에는 'priv:media/…' 로 적는다.
     열 때 열쇠(토큰)로 받아 그림 글(data:)로 바꾸고, 저장할 때 다시 'priv:…' 로 되돌린다(같은 그림을 또 올리지 않음) */
  const PRIV_SRC = 'priv:', pmap = new Map(), pcache = new Map();
  const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' };
  const holders = d => { const h = []; if (!d) return h; if (d.bg) h.push(d.bg); (d.slides || []).forEach(sl => { if (sl.bg) h.push(sl.bg); if (sl.image) h.push(sl.image); (sl.els || []).forEach(e => { if (e && e.type === 'image') h.push(e); }); }); return h.filter(x => x && typeof x.src === 'string'); };
  async function privImg(path) {
    if (pcache.has(path)) return pcache.get(path);
    const pr = (async () => { const f = await getFile(path, null, true); if (!f) return null; let c = f.content; if (!c) { const b = await api(`${base(true)}/git/blobs/${f.sha}`, null, true); c = b && b.content; } if (!c) return null;
      const ext = (path.split('.').pop() || '').toLowerCase(), url = `data:${MIME[ext] || 'image/jpeg'};base64,${c.replace(/\s/g, '')}`; pmap.set(url, PRIV_SRC + path); return url; })().catch(() => null);
    pcache.set(path, pr); return pr;
  }
  async function resolvePriv(d) { await Promise.all(holders(d).filter(x => x.src.indexOf(PRIV_SRC) === 0).map(async x => { const u = await privImg(x.src.slice(PRIV_SRC.length)); if (u) x.src = u; })); return d; }
  async function privDeck(id) { await accReady(); if (!canPriv()) return null; try { const f = await getFile(dPath(id, true), null, true); if (f) { privIds.add(id); return await resolvePriv(await unwrap(JSON.parse(await fileText(f, true)), id)); } } catch (e) { } return null; }
  async function repoDeck(id) { if (privIds.has(id)) { const d = await privDeck(id); if (d) return d; }
    try { const r = await fetch(bust('decks/' + encodeURIComponent(id) + '.json'), { cache: 'no-store' }); if (r.ok) return await unwrap(await r.json(), id); } catch (e) { }
    return privIds.has(id) ? null : privDeck(id); }
  /* 저장본과 작업본을 둘 다 준다 (편집 화면이 어느 쪽으로 열지 정함). 이미 배포된 사본은 치운다 */
  async function open(id) {
    let [repo, draft] = await Promise.all([repoDeck(id), draftGet(id)]);
    if (draft && repo && (repo.modified || '') >= (draft.modified || '') && (draft._synced || same(draft, repo))) { await draftDel(id); draft = null; }
    return { repo, draft };
  }
  /* 발표 · 목록용: 둘 중 새것 */
  async function load(id) { const { repo, draft } = await open(id); if (draft && (!repo || (draft.modified || '') > (repo.modified || ''))) return draft; return repo || draft; }
  const strip = d => { const o = Object.assign({}, d); delete o.modified; delete o._base; delete o._synced; return JSON.stringify(o); };
  const same = (a, b) => strip(a) === strip(b);
  /* 달라진 장 수 */
  function diff(a, b) { const A = (a && a.slides) || [], B = (b && b.slides) || []; let n = Math.abs(A.length - B.length); for (let i = 0; i < Math.min(A.length, B.length); i++) if (JSON.stringify(A[i]) !== JSON.stringify(B[i])) n++; return n; }

  /* ---------- GitHub ---------- */
  function repo() {
    const m = location.hostname.match(/^([^.]+)\.github\.io$/i); const seg = location.pathname.split('/').filter(Boolean);
    const auto = m ? { owner: m[1], repo: seg[0] && seg[0] !== 'taestep' ? decodeURIComponent(seg[0]) : m[1] + '.github.io' } : { owner: '', repo: '' };
    let own = null, old = null;
    try { own = JSON.parse(localStorage.getItem('taestep:gh') || 'null'); } catch (e) { }
    try { old = JSON.parse(localStorage.getItem(`gyoan:gh@${auto.owner}/${auto.repo}`) || 'null'); } catch (e) { }
    return Object.assign({ branch: 'main', token: '' }, auto, old && old.token ? { token: old.token } : {}, own || {});
  }
  const setToken = token => { try { if (token) localStorage.setItem('taestep:gh', JSON.stringify({ token })); else localStorage.removeItem('taestep:gh'); } catch (e) { } };
  const b64 = str => { const u = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = b => new TextDecoder().decode(Uint8Array.from(atob(String(b).replace(/\s/g, '')), c => c.charCodeAt(0)));
  const err = (msg, o) => Object.assign(new Error(msg), o);
  async function api(url, opt, needToken) {
    const c = repo(); if (needToken && !c.token) throw err('GitHub 연결이 필요합니다', { code: 'notoken' });
    if (navigator.onLine === false) throw err('인터넷에 연결되어 있지 않습니다', { code: 'offline' });
    let r; try { r = await fetch(url, Object.assign({ headers: Object.assign({ Accept: 'application/vnd.github+json' }, c.token ? { Authorization: 'Bearer ' + c.token } : {}) }, opt || {})); } catch (e) { throw err('인터넷 연결이 끊겼거나 GitHub 에 닿지 않습니다', { code: 'offline' }); }
    if (r.status === 404) return null;
    if (!r.ok) throw err(r.status === 401 ? 'GitHub 토큰이 만료되었거나 틀렸습니다' : r.status === 403 ? 'GitHub 토큰에 저장 권한이 없거나 요청이 너무 많습니다' : r.status === 409 || r.status === 422 ? '저장소의 파일이 방금 바뀌었습니다 — 다시 저장해 주세요' : 'GitHub 요청 실패 (' + r.status + ')', { status: r.status });
    return r.json();
  }
  const base = P => { const c = repo(); return `https://api.github.com/repos/${c.owner}/${P ? privName() : c.repo}`; }; // P = 비공개 저장소
  const br = P => P ? 'main' : repo().branch;
  const cUrl = (path, P) => `${base(P)}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;
  const getFile = (path, ref, P) => api(`${cUrl(path, P)}?ref=${encodeURIComponent(ref || br(P))}&t=${Date.now()}`, null, !!P);
  const putFile = (path, content, message, sha, P) => api(cUrl(path, P), { method: 'PUT', body: JSON.stringify({ message, content, branch: br(P), sha: sha || undefined }) }, true);
  const delFile = (path, message, sha, P) => api(cUrl(path, P), { method: 'DELETE', body: JSON.stringify({ message, sha, branch: br(P) }) }, true);
  async function put(path, base64, message) { const cur = await getFile(path); return putFile(path, base64, message, cur && cur.sha); }
  /* 큰 파일(1MB 초과)은 contents 가 내용을 주지 않으므로 blob 으로 다시 읽는다 */
  async function fileText(f, P) { if (!f) return null; if (f.content) return unb64(f.content); const b = await api(`${base(P)}/git/blobs/${f.sha}`, null, !!P); return b ? unb64(b.content) : null; }
  /* 저장소에 지금 올라가 있는 교안 (배포를 기다리지 않고 바로 읽음) */
  async function remoteIn(id, P) { if (P) await accReady(); if (P && !canPriv()) return null; let f = null; try { f = await getFile(dPath(id, P), null, P); } catch (e) { if (P) return null; throw e; } if (!f) return null; if (P) privIds.add(id);
    try { const d = await unwrap(JSON.parse(await fileText(f, P)), id); return { deck: d, sha: f.sha, priv: !!P }; } catch (e) { return { deck: null, sha: f.sha, priv: !!P }; } }
  async function remote(id) { const first = privIds.has(id); return (await remoteIn(id, first)) || (await remoteIn(id, !first)); }

  /* 교안 저장: 다른 곳에서 먼저 저장했는지 확인 → 내 그림을 media/ 로 올림 → 교안 · 목록을 올림
     opt.force = 다른 곳의 저장본을 덮어씀 */
  async function save(deck, onStep, opt) {
    guard();
    const say = t => { if (onStep) onStep(t); };
    deck.id = deck.id || fileId(deck.title); deck.app = 'taestep';
    if (!repo().token) throw err('GitHub 연결이 필요합니다', { code: 'notoken' });
    say('저장소 확인 중…');
    const P = isPriv(deck.folder); if (P && !canPriv()) throw err('비공개 폴더의 교안은 관리자로 들어가 GitHub 연결(kkang-private 권한 포함)을 한 뒤 저장할 수 있습니다', { code: 'notoken' });
    const path = dPath(deck.id, P); const cur = await remote(deck.id); const moved = !!cur && cur.priv !== P; const here = moved ? await remoteIn(deck.id, P) : cur;
    if (deck.locked || (cur && cur.deck && cur.deck.locked)) throw err('이 교안은 암호화되어 있는데 열쇠가 없어 저장할 수 없습니다 — 관리자로 다시 들어가거나 복구 키로 비밀번호를 다시 정해 주세요', { code: 'nokey' });
    if (cur && cur.deck && !(opt && opt.force) && (cur.deck.modified || '') !== (deck._base || '') && !same(cur.deck, deck)) throw err('이 교안이 다른 곳에서 먼저 저장되었습니다', { code: 'conflict', remote: cur.deck });
    let n = 0; const back = []; /* 비공개: 저장본에는 'priv:…', 이 화면에는 계속 그림이 보이게 나중에 되돌린다 */
    const up = async holder => {
      if (!holder || !/^data:image\//.test(holder.src || '')) return;
      if (P && pmap.has(holder.src)) { back.push([holder, holder.src]); holder.src = pmap.get(holder.src); return; } // 이미 비공개 저장소에 있는 그림
      const m = holder.src.match(/^data:image\/([\w+]+);base64,(.+)$/); if (!m) return;
      const name = `media/${fileId(deck.id).replace(/\s/g, '-')}-${Date.now().toString(36)}${n++}.${m[1] === 'jpeg' ? 'jpg' : m[1].replace('+xml', '')}`;
      say(`그림 올리는 중… (${n})`);
      if (P) { await putFile(name, m[2], `KKANG 비공개 교안 그림: ${deck.title}`, undefined, true); const ps = PRIV_SRC + name; pmap.set(holder.src, ps); pcache.set(name, Promise.resolve(holder.src)); back.push([holder, holder.src]); holder.src = ps; return; }
      await put(ROOT + name, m[2], `TAESTEP 그림: ${deck.title}`); holder.src = name;
    };
    try { if (deck.bg) await up(deck.bg);
    for (const s of deck.slides) { await up(s.bg); await up(s.image); for (const e of (s.els || [])) if (e.type === 'image') await up(e); } } catch (e) { back.forEach(([h, u]) => { h.src = u; }); throw e; }
    say('교안 올리는 중…');
    const out = JSON.parse(JSON.stringify(deck)); out.modified = new Date().toISOString(); delete out._base; delete out._synced;
    back.forEach(([h, u]) => { h.src = u; });
    /* 잠근 폴더의 교안은 내용을 암호화해서 올린다 (겉에는 제목 · 폴더 · 장 수만) */
    const A = typeof TSAccess !== 'undefined' ? TSAccess : null; let body = out;
    if (A && A.isLocked(out.folder)) { const c = await A.encryptJson(out); body = { app: 'taestep', v: 1, enc: 1, id: out.id, title: out.title, folder: out.folder, theme: out.theme, modified: out.modified, n: out.slides.length, iv: c.iv, ct: c.ct }; }
    await putFile(path, b64(JSON.stringify(body, null, 1)), `TAESTEP 교안 저장: ${deck.title}`, here && here.sha, P);
    deck.modified = out.modified; deck._base = out.modified; if (P) privIds.add(deck.id); else privIds.delete(deck.id);
    /* 공개 ↔ 비공개 폴더로 옮겼으면: 옛 저장소의 교안 파일과 목록 줄을 지운다(새 자리에 먼저 올린 뒤) */
    if (moved) { say('옛 자리 정리 중…'); await delFile(dPath(deck.id, cur.priv), `TAESTEP 교안 옮김: ${deck.title} → ${P ? '비공개' : '공개'} 저장소`, cur.sha, cur.priv);
      await ixWrite(cur.priv, items => items.filter(x => x.id !== deck.id), `TAESTEP 목록: ${deck.title} (옮김)`); }
    if (opt && opt.noIndex && !moved) return deck; // 여러 교안을 이어서 저장할 때는 목록을 끝에 한 번만 고친다(indexPatch)
    say('목록 고치는 중…');
    try { await ixWrite(P, items => { items = items.filter(x => x.id !== deck.id); items.unshift(meta(deck)); return items; }, `TAESTEP 목록: ${deck.title}`); } catch (e) { console.warn('목록 갱신 실패', e); }
    return deck;
  }
  /* 목록 파일(decks/index.json)의 항목을 한 번에 고친다 — fn(items) 가 고친 배열을 돌려준다 */
  /* 한 저장소의 목록 파일을 고쳐 쓴다 — 바뀐 것이 없으면 쓰지 않는다 */
  async function ixWrite(P, fn, msg) { const ixf = await getFile(iPath(P), null, P); let ix = { items: [] }; if (ixf) { try { ix = JSON.parse(await fileText(ixf, P)); } catch (e) { } }
    const before = JSON.stringify(ix.items || []); ix.items = fn((ix.items || []).slice()) || ix.items; if (JSON.stringify(ix.items) === before && ixf) return;
    await putFile(iPath(P), b64(JSON.stringify(ix, null, 1)), msg, ixf && ixf.sha, P); if (P) { privIx = ix; privAt = Date.now(); } }
  async function indexPatchPriv(fn, msg) { if (canPriv()) { try { await ixWrite(true, fn, msg || 'TAESTEP 목록 고침'); } catch (e) { console.warn('비공개 목록 갱신 실패', e); } } }
  async function indexPatch(fn, msg) { guard(); await indexPatchPriv(fn, msg); const ixf = await getFile(ROOT + 'decks/index.json'); let ix = { items: [] }; if (ixf) { try { ix = JSON.parse(await fileText(ixf)); } catch (e) { } } ix.items = fn(ix.items || []) || ix.items; await putFile(ROOT + 'decks/index.json', b64(JSON.stringify(ix, null, 1)), msg || 'TAESTEP 목록', ixf && ixf.sha); }
  /* 저장 이력(판 목록) · 그때의 교안 */
  async function history(id) { const P = privIds.has(id); const a = await api(`${base(P)}/commits?sha=${encodeURIComponent(br(P))}&path=${encodeURIComponent(dPath(id, P))}&per_page=30&t=${Date.now()}`, null, P); return (a || []).map(x => ({ sha: x.sha, at: x.commit.committer.date, msg: x.commit.message.split('\n')[0] })); }
  async function version(id, sha) { const P = privIds.has(id); const f = await getFile(dPath(id, P), sha, P); return unwrap(JSON.parse(await fileText(f, P)), id); }
  async function media() { try { const r = await fetch(bust('media/index.json'), { cache: 'no-store' }); if (r.ok) return (await r.json()).items || []; } catch (e) { } return []; }
  /* 폴더를 잠그거나 풀었을 때: 저장소의 그 교안을 지금 잠금 상태에 맞게(암호화 · 풀기) 다시 올린다 */
  async function recrypt(id) { const cur = await remote(id); if (!cur || !cur.deck) return 'none'; if (cur.deck.locked) return 'nokey'; const d = cur.deck; d._base = d.modified; await save(d, null, { force: true }); const dr = await draftGet(id); if (dr && (dr._synced || same(dr, d))) await draftDel(id); return 'ok'; }
  /* 앱 설정 파일(kkang/<이름>)을 저장소에 쓴다 — 관리자 설정(admin.json) */
  const filePut = (name, text, message) => put(ROOT + name, b64(text), message);
  /* 보기 전용(게스트)에서는 저장소에 쓰지 않는다 (화면에서 단추를 감추는 것과 따로, 한 번 더 막는다) */
  const guard = () => { if (typeof TSAccess !== 'undefined' && TSAccess.isGuest) throw err('보기 전용(게스트)이라 저장할 수 없습니다 — 관리자로 들어가 주세요', { code: 'guest' }); };
  /* ── GitHub 열쇠(토큰) 만들기 안내 — 미리 채운 주소로 GitHub 만들기 화면을 연다(이름 · 설명 · 기간 · '내용 읽기와 쓰기' 권한).
     저장소 고르기는 GitHub 가 미리 채우기를 지원하지 않아 직접 고른다. 크롬 한글 번역 화면 기준 낱말 + (영어) */
  function tokenUrl() {
    const c = repo(), d = new Date(), mob = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    const name = `KKANG ${mob ? '휴대폰' : '컴퓨터'} ${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
    const q = new URLSearchParams({ name, description: 'KKANG 앱 — 교안 · 사진 · 파일 저장용 (kkang, kkang-private)', expires_in: '366', contents: 'write' });
    if (c.owner) q.set('target_name', c.owner);
    return 'https://github.com/settings/personal-access-tokens/new?' + q.toString();
  }
  function tokenHelp() {
    const c = repo(), E = s => String(s || '').replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
    return `<div class="tk-help"><p class="tk-h">열쇠(토큰) 만드는 법 — 처음 한 번, 기기마다</p>
      <div class="tk-go"><a class="btn pri" id="tkOpen" href="${E(tokenUrl())}" target="_blank" rel="noopener">① 열쇠 만들기 화면 열기</a><button type="button" class="btn ghost" id="tkCopy">주소 복사</button></div>
      <ol class="tk-ol">
        <li><b>크롬(인터넷)</b> 으로 열립니다. GitHub 앱이 열리면 앱은 닫고, [주소 복사] 를 눌러 <b>크롬 주소창에 붙여 넣으세요</b>. (GitHub 앱에서는 열쇠를 만들 수 없습니다) 로그인 화면이 나오면 로그인합니다.</li>
        <li>이름 · 설명 · 기간(366일) · 권한은 <b>미리 채워져</b> 있습니다. 위에서부터 그대로 내려갑니다.</li>
        <li><b>저장소 액세스</b>(Repository access) 에서 <b>저장소만 선택</b>(Only select repositories) 을 누릅니다.</li>
        <li>바로 아래 <b>저장소 선택</b>(Select repositories) 을 누르고 <b>${E(c.repo || 'kkang')}</b> 와 <b>kkang-private</b> 를 <b>둘 다</b> 눌러 고릅니다.</li>
        <li><b>권한</b>(Permissions) 에 <b>콘텐츠</b>(Contents) · <b>읽기 및 쓰기</b>(Read and write) 가 있는지 봅니다. (없으면 [권한 추가] 에서 콘텐츠를 고르고 읽기 및 쓰기로)</li>
        <li>맨 아래 초록 단추 <b>토큰 생성</b>(Generate token) → 확인 창에서 다시 <b>토큰 생성</b>.</li>
        <li><b>github_pat_</b> 로 시작하는 긴 글자 옆의 <b>복사</b> 단추를 누릅니다. (이 글자는 이때 한 번만 보입니다)</li>
        <li>이 앱으로 돌아와 아래 <b>토큰</b> 칸에 붙여 넣고 <b>[연결]</b> 을 누릅니다.</li></ol>
      <p class="tk-note">열쇠는 카톡 · 문자로 보내지 마세요. 기기마다 그 기기에서 만들어 넣는 것이 안전합니다.</p></div>`;
  }
  function bindTokenHelp(root) {
    const b = root && root.querySelector('#tkCopy'); if (!b) return;
    b.onclick = async () => { const u = tokenUrl(); try { await navigator.clipboard.writeText(u); b.textContent = '복사됨 ✓'; } catch (e) { prompt('아래 주소를 길게 눌러 복사하세요', u); } };
  }
  return { isPriv, tokenUrl, tokenHelp, bindTokenHelp, indexPatch, recrypt, filePut, fileId, list, load, open, repoDeck, draftGet, draftPut, draftDel, keepPut, keepList, keepDel, save, remote, history, version, repo, setToken, media, meta, same, diff, pending };
})();
