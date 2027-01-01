/* KKANG 백업 받기 — 비공개 보관함(업무보고 · 사진 · 파일 · 비공개 교안) · 공개 교안 · 이 기기의 기록(일정 · 메모 · 실적 · 자산)을
   압축 파일(.zip) 하나로 내려받는다. 관리자(GitHub 연결)만 쓸 수 있다.
   · 소방캐릭터 그림(약 300MB)은 처음에는 빼 두고, 고르면 넣는다
   · 열쇠(토큰) · 비밀번호 같은 것은 절대 넣지 않는다 */
'use strict';
window.KKBackup = (() => {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MB = n => (n / 1048576 < 0.1 ? '0.1' : (n / 1048576).toFixed(n > 104857600 ? 0 : 1)) + 'MB';
  const p2 = n => String(n).padStart(2, '0');
  /* ── ZIP (압축하지 않고 묶기) ── */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) { /* files: [{ name, data: Uint8Array }] → Blob */
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0; const d = new Date();
    const dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    for (const f of files) {
      const nm = enc.encode(f.name), c = crc32(f.data), n = f.data.length, h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true);
      h.setUint32(14, c, true); h.setUint32(18, n, true); h.setUint32(22, n, true); h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
      parts.push(h.buffer, nm, f.data);
      const z = new DataView(new ArrayBuffer(46)); z.setUint32(0, 0x02014b50, true); z.setUint16(4, 20, true); z.setUint16(6, 20, true); z.setUint16(8, 0x0800, true); z.setUint16(10, 0, true); z.setUint16(12, tm, true); z.setUint16(14, dt, true);
      z.setUint32(16, c, true); z.setUint32(20, n, true); z.setUint32(24, n, true); z.setUint16(28, nm.length, true); z.setUint32(42, off, true);
      cen.push(z.buffer, nm); off += 30 + nm.length + n;
    }
    const cs = cen.reduce((a, b) => a + b.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, e.buffer], { type: 'application/zip' });
  }
  /* ── GitHub ── */
  const pub = () => TSStore.repo(), priv = () => KKFiles.cfg();
  async function gh(c, path, raw) {
    const r = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}${path}`, { headers: { Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json', Authorization: 'Bearer ' + c.token }, cache: 'no-store' });
    if (!r.ok) throw new Error(r.status === 401 ? '열쇠(토큰)가 만료되었거나 틀렸습니다' : r.status === 404 ? '저장소를 열 수 없습니다' : 'GitHub 응답 ' + r.status);
    return raw ? new Uint8Array(await r.arrayBuffer()) : r.json();
  }
  const tree = async c => (await gh(c, `/git/trees/${encodeURIComponent(c.branch || 'main')}?recursive=1`)).tree.filter(x => x.type === 'blob');
  /* ── 이 기기의 기록 — 열쇠 · 비밀번호는 빼고 ── */
  const SKIP = /^(taestep:gh|taestep:admin|taestep:adminfile|taestep:tries|taestep:probe)$/;
  function device() {
    const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!/^(kkang:|taestep:)/.test(k) || SKIP.test(k)) continue; const v = localStorage.getItem(k) || ''; if (/github_pat_|ghp_|gho_|password|비밀번호/i.test(v) && !/^kkang:(notes|schedule)/.test(k)) continue; o[k] = v; } } catch (e) { }
    return o;
  }
  const GROUPS = [
    { k: 'deck', t: '교안 (공개 · 비공개)', d: '교안 글 · 목록', on: 1 },
    { k: 'dev', t: '이 기기의 기록', d: '일정 · 업무수첩 · 개인 실적 · 자산 · 최근 연 교안 (이 기기에만 있는 것)', on: 1 },
    { k: 'file', t: '파일 보관함', d: '업무보고 · 법령 · 한글 서식 등 (소방캐릭터 그림 빼고)', on: 1 },
    { k: 'photo', t: '사진첩', d: '사진 원본 · 작은 그림', on: 1 },
    { k: 'char', t: '소방캐릭터 그림', d: '자료보관 › 소방캐릭터 (크기가 큼)', on: 0 },
    { k: 'media', t: '교안에 넣은 그림', d: '공개 저장소의 교안 그림 (공개 저장소에 늘 남아 있음)', on: 0 },
  ];
  function groupOf(repo, path) {
    if (repo === 'pub') return path.indexOf('kkang/decks/') === 0 ? 'deck' : path.indexOf('kkang/media/') === 0 ? 'media' : null;
    if (path.indexOf('decks/') === 0) return 'deck'; if (path.indexOf('photos/') === 0) return 'photo'; if (path.indexOf('자료보관/소방캐릭터/') === 0) return 'char';
    if (path === 'README.md' || path.indexOf('.') === 0) return null; return 'file';
  }
  /* ── 화면 ── */
  let box = null, stop = false;
  function css() {
    if (document.getElementById('kbkCss')) return; const s = document.createElement('style'); s.id = 'kbkCss';
    s.textContent = `.kbk{position:fixed;inset:0;z-index:95;display:grid;place-items:center;background:rgba(5,3,2,.78);padding:16px}.kbk-c{width:min(560px,100%);max-height:calc(100dvh - 32px);overflow:auto;border-radius:18px;border:1px solid rgba(255,190,120,.3);background:linear-gradient(160deg,#2A1A10,#120B07);color:#F2F4F8;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.6);font:inherit}
.kbk h3{margin:0 0 6px;font-size:20px}.kbk p{margin:0 0 14px;color:#C9CED8;font-size:14px;line-height:1.55}.kbk label{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.1);margin-bottom:8px;cursor:pointer}.kbk label b{display:block;font-size:15px}.kbk label small{color:#AEB5C2;font-size:13px}.kbk label em{font-style:normal;color:#FFB27A;font-weight:700;margin-left:6px}
.kbk input{width:20px;height:20px;margin-top:2px;accent-color:#FF8A3D;flex:none}.kbk-r{display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}.kbk button{height:44px;padding:0 18px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#F2F4F8;font:inherit;font-weight:800;font-size:15px;cursor:pointer}.kbk button.pri{background:#FF8A3D;border-color:#FF8A3D;color:#1A0B02}
.kbk-bar{height:12px;border-radius:99px;background:rgba(255,255,255,.1);overflow:hidden;margin:10px 0}.kbk-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#FF8A3D,#FFD08A);transition:width .2s}.kbk-sum{font-weight:800;color:#FFD3A8}`;
    document.head.appendChild(s);
  }
  const shut = () => { stop = true; if (box) box.remove(); box = null; };
  async function run() {
    css(); shut(); stop = false;
    box = document.createElement('div'); box.className = 'kbk'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', '백업 받기');
    box.innerHTML = '<div class="kbk-c"><h3>백업 받기</h3><p>무엇이 있는지 확인하는 중…</p></div>'; document.body.appendChild(box);
    box.addEventListener('click', e => { if (e.target === box) shut(); });
    const c = box.querySelector('.kbk-c'), fail = m => { c.innerHTML = `<h3>백업을 받을 수 없습니다</h3><p>${E(m)}</p><div class="kbk-r"><button data-x>닫기</button></div>`; c.querySelector('[data-x]').onclick = shut; };
    if (typeof TSStore === 'undefined' || typeof KKFiles === 'undefined') return fail('이 화면에서는 백업을 받을 수 없습니다. 관리자 첫 화면의 설정에서 해 주세요.');
    if (typeof TSAccess !== 'undefined' && TSAccess.isGuest) return fail('게스트로는 백업을 받을 수 없습니다. 관리자로 들어와 주세요.');
    const st = await KKFiles.state(); if (st !== 'ok') return fail(st === 'notoken' ? '이 기기에 GitHub 연결(열쇠)이 없습니다. 설정 → GitHub 연결을 먼저 해 주세요.' : '지금 열쇠로는 비공개 보관함을 열 수 없습니다. 설정 → GitHub 연결을 확인해 주세요.');
    let list = [];
    try { const [a, b] = await Promise.all([tree(priv()), tree(Object.assign({}, pub(), { branch: pub().branch || 'main' }))]);
      list = a.map(x => ({ r: 'priv', path: x.path, sha: x.sha, size: x.size || 0, g: groupOf('priv', x.path) })).concat(b.map(x => ({ r: 'pub', path: x.path, sha: x.sha, size: x.size || 0, g: groupOf('pub', x.path) }))).filter(x => x.g);
    } catch (e) { return fail(e.message); }
    const dev = device(), devN = new Blob([JSON.stringify(dev)]).size, sum = g => g === 'dev' ? devN : list.filter(x => x.g === g).reduce((a, x) => a + x.size, 0), cnt = g => g === 'dev' ? Object.keys(dev).length : list.filter(x => x.g === g).length;
    const last = (() => { try { return localStorage.getItem('kkang:lastBackup'); } catch (e) { return null; } })();
    c.innerHTML = `<h3>백업 받기</h3><p>고른 것을 압축 파일(.zip) 하나로 내려받습니다. 열쇠(토큰) · 비밀번호는 넣지 않습니다.${last ? `<br>마지막 백업: <b>${E(last.slice(0, 10).replace(/-/g, '. '))}.</b>` : ''}</p>
      ${GROUPS.map(g => `<label><input type="checkbox" data-g="${g.k}" ${g.on ? 'checked' : ''} ${cnt(g.k) ? '' : 'disabled'}><span><b>${E(g.t)}<em>${cnt(g.k) ? MB(sum(g.k)) + ' · ' + cnt(g.k) + '개' : '없음'}</em></b><small>${E(g.d)}</small></span></label>`).join('')}
      <p class="kbk-sum" id="kbkSum"></p><p style="font-size:13px">휴대폰에서는 100MB 가 넘으면 느리거나 멈출 수 있어 컴퓨터에서 받기를 권합니다.</p>
      <div class="kbk-r"><button data-x>취소</button><button class="pri" id="kbkGo">내려받기</button></div>`;
    const pick = () => [...c.querySelectorAll('[data-g]:checked')].map(i => i.dataset.g), tot = () => pick().reduce((a, g) => a + sum(g), 0);
    const upd = () => { c.querySelector('#kbkSum').textContent = `고른 것 모두 약 ${MB(tot())}`; c.querySelector('#kbkGo').disabled = !pick().length; };
    c.querySelectorAll('[data-g]').forEach(i => { i.onchange = upd; }); upd(); c.querySelector('[data-x]').onclick = shut;
    c.querySelector('#kbkGo').onclick = async () => {
      const gs = new Set(pick()), todo = list.filter(x => gs.has(x.g)), total = todo.reduce((a, x) => a + x.size, 0) || 1; let done = 0, got = 0;
      c.innerHTML = `<h3>백업 받는 중…</h3><p id="kbkMsg">0 / ${todo.length}</p><div class="kbk-bar"><i id="kbkBar"></i></div><div class="kbk-r"><button data-x>그만두기</button></div>`; c.querySelector('[data-x]').onclick = shut;
      const out = [], enc = new TextEncoder(), top = { priv: '비공개 보관함/', pub: '공개 저장소/' };
      if (gs.has('dev')) out.push({ name: '이 기기의 기록/기록.json', data: enc.encode(JSON.stringify({ app: 'KKANG', kind: 'device-backup', made: new Date().toISOString(), data: dev }, null, 1)) });
      const q = todo.slice(); let bad = 0;
      const worker = async () => { while (q.length && !stop) { const x = q.shift(); let data = null;
        for (let t = 0; t < 3 && !data && !stop; t++) { try { data = await gh(x.r === 'priv' ? priv() : pub(), `/git/blobs/${x.sha}`, true); } catch (e) { await new Promise(r => setTimeout(r, 800 * (t + 1))); } }
        if (data) out.push({ name: top[x.r] + x.path, data }); else bad++;
        done++; got += x.size; const m = box && box.querySelector('#kbkMsg'), b = box && box.querySelector('#kbkBar'); if (m) m.textContent = `${done} / ${todo.length} · ${MB(got)} / ${MB(total)}`; if (b) b.style.width = Math.round(got / total * 100) + '%'; } };
      await Promise.all(Array.from({ length: 6 }, worker));
      if (stop) return;
      out.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
      out.push({ name: '읽어 주세요.txt', data: enc.encode(`KKANG 백업 (${new Date().toLocaleString('ko-KR')})\r\n\r\n· 비공개 보관함/ : kkang-private 저장소의 파일 그대로\r\n· 공개 저장소/ : 공개 교안(kkang/decks) 등\r\n· 이 기기의 기록/기록.json : 이 기기의 일정 · 업무수첩 · 실적 · 자산 (열쇠 · 비밀번호는 없음)\r\n${bad ? `\r\n※ ${bad}개는 받지 못했습니다. 다시 받아 주세요.\r\n` : ''}`) });
      const d = new Date(), name = `KKANG_백업_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}.zip`, blob = zip(out), url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      try { localStorage.setItem('kkang:lastBackup', d.toISOString()); } catch (e) { }
      if (typeof KKLOG !== 'undefined') try { KKLOG.add('file', '백업 받기 — ' + name, ''); } catch (e) { }
      c.innerHTML = `<h3>백업을 받았습니다</h3><p><b>${E(name)}</b> (${MB(blob.size)}, ${out.length}개)${bad ? `<br>※ ${bad}개는 받지 못했습니다. 잠시 뒤 다시 받아 주세요.` : ''}<br>내려받기 폴더에서 확인하세요. 한 달에 한 번 받아 두시길 권합니다.</p><div class="kbk-r"><button class="pri" data-x>닫기</button></div>`; c.querySelector('[data-x]').onclick = shut;
    };
  }
  const lastText = () => { try { const v = localStorage.getItem('kkang:lastBackup'); return v ? '마지막 백업 ' + v.slice(0, 10).replace(/-/g, '. ') + '.' : '아직 받은 적 없음'; } catch (e) { return ''; } };
  return { run, zip, lastText };
})();
