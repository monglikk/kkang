/* KKANG 파일 보관함 — 공용 부분 (KKFiles)
   · 한글(HWP · HWPX) · PDF · 엑셀 · 워드 · PPT 등 일반 파일을 **비공개 저장소**(기본: <주인>/kkang-private)에 보관한다.
   · 공개 앱 주소로는 열 수 없고, 이 기기에 저장된 GitHub 토큰으로만 읽고 쓴다 → 토큰이 kkang-private 저장소에도 권한이 있어야 한다.
   · 저장 위치: 폴더 이름 그대로 (예: "업무보고 / 주간보고" → 업무보고/주간보고/파일이름.hwp). 목록: files-index.json
   · 한 번 올리기 · 옮기기 · 지우기 = 커밋 하나 (Git Data API). 불러오는 순서: store.js → files-core.js */
'use strict';
const KKFiles = (() => {
  const IX = 'files-index.json', MAXB = 50 * 1048576, SEP = ' / ';
  const cfg = () => { const c = TSStore.repo(); let r = 'kkang-private'; try { r = localStorage.getItem('kkang:privRepo') || r; } catch (e) { } return { owner: c.owner, repo: r, branch: 'main', token: c.token }; };
  const enc = p => p.split('/').map(encodeURIComponent).join('/');
  const err = (m, o) => Object.assign(new Error(m), o || {});
  async function gh(path, opt, raw) {
    const c = cfg(); if (!c.token) throw err('GitHub 연결이 필요합니다', { code: 'notoken' });
    let r; try { r = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}${path}`, Object.assign({ headers: { Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json', Authorization: 'Bearer ' + c.token } }, opt || {})); }
    catch (e) { throw err('인터넷 연결이 끊겼거나 GitHub 에 닿지 않습니다', { code: 'offline' }); }
    if (r.status === 404 && !(opt && opt.method)) return null;
    if (!r.ok) throw err(r.status === 401 ? 'GitHub 토큰이 만료되었거나 틀렸습니다' : r.status === 403 ? '토큰에 비공개 저장소 쓰기 권한이 없거나 요청이 너무 많습니다' : r.status === 404 ? '비공개 저장소에 닿지 않습니다' : 'GitHub 요청 실패 (' + r.status + ')', { status: r.status, code: r.status === 403 || r.status === 404 ? 'noaccess' : '' });
    return raw ? r.blob() : r.json();
  }
  /* 이 기기에서 쓸 수 있는지: ok · notoken · noaccess(토큰이 저장소에 권한 없음) · offline */
  let stCache = null;
  async function state(force) {
    if (!cfg().token) return 'notoken'; if (stCache && !force) return stCache;
    try { const r = await gh(''); stCache = !r ? 'noaccess' : r.permissions && r.permissions.push === false ? 'readonly' : 'ok'; } catch (e) { stCache = e.code === 'offline' ? 'offline' : e.status === 401 ? 'badtoken' : 'noaccess'; }
    return stCache;
  }
  const utf8 = b => new TextDecoder().decode(Uint8Array.from(atob(String(b).replace(/\s/g, '')), c => c.charCodeAt(0)));
  const fresh = ix => ({ folders: Array.isArray(ix && ix.folders) ? ix.folders : [], items: Array.isArray(ix && ix.items) ? ix.items : [], modified: ix && ix.modified || '' });
  let last = null;
  async function readIndex(ref) {
    const f = await gh(`/contents/${enc(IX)}?ref=${encodeURIComponent(ref || cfg().branch)}&t=${Date.now()}`); if (!f) return (last = fresh());
    let t = f.content ? utf8(f.content) : ''; if (!t) { const b = await gh(`/git/blobs/${f.sha}`); t = b ? utf8(b.content) : ''; }
    return (last = fresh(JSON.parse(t || '{}')));
  }
  const cached = () => last;
  async function commit(files, mut, message, step) {
    const br = cfg().branch;
    for (let i = 0; i < files.length; i++) { const f = files[i]; if (f.b64 && !f.sha) { if (step) step(`올리는 중 ${i + 1}/${files.length}`); f.sha = (await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: f.b64, encoding: 'base64' }) })).sha; f.b64 = ''; } }
    for (let n = 0; n < 4; n++) {
      const ref = await gh(`/git/ref/heads/${encodeURIComponent(br)}`); if (!ref) throw err('비공개 저장소에 main 갈래가 없습니다');
      const head = ref.object.sha, cm = await gh(`/git/commits/${head}`);
      const ix = await readIndex(head); const extra = mut(ix) || []; ix.modified = new Date().toISOString();
      const tree = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: cm.tree.sha, tree: files.concat(extra).map(f => ({ path: f.path, mode: '100644', type: 'blob', sha: f.del ? null : f.sha })).concat([{ path: IX, mode: '100644', type: 'blob', content: JSON.stringify(ix, null, 1) }]) }) });
      const c2 = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: tree.sha, parents: [head] }) });
      try { await gh(`/git/refs/heads/${encodeURIComponent(br)}`, { method: 'PATCH', body: JSON.stringify({ sha: c2.sha, force: false }) }); last = ix; return ix; }
      catch (e) { if (e.status !== 422 && e.status !== 409) throw e; await new Promise(r => setTimeout(r, 700 + n * 600)); }
    }
    throw err('다른 곳에서 동시에 바뀌어 저장하지 못했습니다 — 잠시 뒤 다시 해 주세요');
  }
  const b64of = file => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(err('파일을 읽지 못했습니다')); r.readAsDataURL(file); });
  const clean = s => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '_').trim().slice(0, 120) || '이름없음';
  const dirOf = folder => (folder || '').split(SEP).map(clean).filter(Boolean).join('/');
  const extOf = n => { const m = /\.([a-z0-9]{1,6})$/i.exec(n || ''); return m ? m[1].toLowerCase() : ''; };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function uniquePath(ix, dir, name, taken) {
    const have = new Set(ix.items.map(x => x.path).concat(taken || [])); const ext = extOf(name), stem = ext ? name.slice(0, -(ext.length + 1)) : name;
    let p = (dir ? dir + '/' : '') + name, n = 2; while (have.has(p)) p = (dir ? dir + '/' : '') + `${stem} (${n++})${ext ? '.' + ext : ''}`; return p;
  }
  /* 올리기: 파일들을 folder 에 (커밋 하나) */
  async function upload(list, folder, step) {
    const big = list.filter(f => f.size > MAXB); if (big.length) throw err(`50MB 가 넘는 파일은 올릴 수 없습니다: ${big.map(f => f.name).join(', ')}`);
    const dir = dirOf(folder), prep = [];
    for (let i = 0; i < list.length; i++) { if (step) step(`읽는 중 ${i + 1}/${list.length}`); prep.push({ file: list[i], name: clean(list[i].name), b64: await b64of(list[i]) }); }
    const now = new Date().toISOString(); let added = [];
    const files = prep.map(p => ({ b64: p.b64, path: '', _p: p }));
    /* 경로는 최신 목록을 보고 정해야 하므로, 내용(blob)만 먼저 올리고 경로는 mut 에서 정한다 */
    for (let i = 0; i < files.length; i++) { if (step) step(`올리는 중 ${i + 1}/${files.length}`); files[i].sha = (await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: files[i].b64, encoding: 'base64' }) })).sha; files[i].b64 = ''; }
    await commit([], ix => { const taken = []; added = files.map(f => { const path = uniquePath(ix, dir, f._p.name, taken); taken.push(path); return { id: uid(), name: path.split('/').pop(), folder: folder || '', path, size: f._p.file.size, ext: extOf(f._p.name), added: now, sha: f.sha }; });
      ix.items.push(...added.map(({ sha, ...x }) => x)); if (folder && !ix.folders.includes(folder)) ix.folders.push(folder); return added.map(a => ({ path: a.path, sha: a.sha })); },
      `KKANG 파일 보관함: ${list.length}개 올리기 — ${folder || '폴더 없음'}`, step);
    return added;
  }
  async function remove(items) {
    const ids = new Set(items.map(x => x.id));
    return commit([], ix => { const gone = ix.items.filter(x => ids.has(x.id)); ix.items = ix.items.filter(x => !ids.has(x.id)); return gone.flatMap(x => [{ path: x.path, del: 1 }].concat(x.thumb ? [{ path: x.thumb, del: 1 }] : [])); }, `KKANG 파일 보관함: ${items.length}개 지우기`);
  }
  async function move(items, folder) {
    const ids = new Set(items.map(x => x.id)), dir = dirOf(folder);
    /* 옮길 파일의 내용 주소(sha)를 먼저 알아 둔다 */
    const shas = {}; for (const x of items) { const f = await gh(`/contents/${enc(x.path)}?ref=${encodeURIComponent(cfg().branch)}`); if (f && f.sha) shas[x.id] = f.sha; }
    return commit([], ix => { const out = [], taken = []; ix.items.forEach(x => { if (!ids.has(x.id) || !shas[x.id]) return; const np = uniquePath(ix, dir, x.name, taken); taken.push(np); out.push({ path: x.path, del: 1 }, { path: np, sha: shas[x.id] }); x.path = np; x.folder = folder || ''; x.name = np.split('/').pop(); });
      if (folder && !ix.folders.includes(folder)) ix.folders.push(folder); return out; }, `KKANG 파일 보관함: ${items.length}개 옮기기 → ${folder || '폴더 없음'}`);
  }
  /* 비공개 저장소의 JSON 파일 하나 읽기 (사진첩 목록 등) — 없거나 못 읽으면 null */
  async function readJson(path) { try { const f = await gh(`/contents/${enc(path)}?ref=${encodeURIComponent(cfg().branch)}&t=${Date.now()}`); if (!f) return null; let t = f.content ? utf8(f.content) : ''; if (!t) { const b = await gh(`/git/blobs/${f.sha}`); t = b ? utf8(b.content) : ''; } return JSON.parse(t || 'null'); } catch (e) { return null; } }
  async function blob(x) { const b = await gh(`/contents/${enc(x.path)}?ref=${encodeURIComponent(cfg().branch)}`, null, true); if (!b) throw err('파일을 찾지 못했습니다'); return b; }
  async function download(x) {
    const b = await blob(x), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = x.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60e3);
  }
  const under = (f, base) => !base || f === base || (f || '').indexOf(base + SEP) === 0;
  const inFolder = (ix, folder, deep) => (ix ? ix.items : []).filter(x => deep ? under(x.folder || '', folder) : (x.folder || '') === (folder || ''));
  const kind = ext => /^(hwp|hwpx|hwt)$/.test(ext) ? ['한글', 'hwp'] : ext === 'pdf' ? ['PDF', 'pdf'] : /^(xls|xlsx|csv|cell)$/.test(ext) ? ['엑셀', 'xls'] : /^(doc|docx|odt|rtf)$/.test(ext) ? ['워드', 'doc'] : /^(ppt|pptx|show|key)$/.test(ext) ? ['PPT', 'ppt'] : /^(jpe?g|png|gif|webp|heic|bmp)$/.test(ext) ? ['그림', 'img'] : /^(zip|7z|egg|alz|rar)$/.test(ext) ? ['압축', 'zip'] : /^(txt|md)$/.test(ext) ? ['글', 'txt'] : [ext ? ext.toUpperCase() : '파일', 'etf'];
  const size = n => n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round((n || 0) / 1024)) + 'KB';
  return { cfg, state, readJson, readIndex, cached, upload, remove, move, download, blob, inFolder, under, kind, size, MAXB, SEP };
})();
