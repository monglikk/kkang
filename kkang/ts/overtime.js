/* KKANG 초과근무 결과 보고(가족의 날 · 주말) 서식 채우기
   · 바탕: 비공개 보관함의 templates/overtime-base.hwpx (사용자가 고친 보고서 — 내 스타일)
   · 칸을 채우고 [한글 파일 만들기] → 파일 보관함 '업무보고 / 초과근무' 에 저장 + 내려받기
   · 만드는 순서는 보고서 규칙(비공개)의 서식 순서를 따른다: Ⅰ 개요 → Ⅱ 초과근무 내용 → Ⅲ 향후 계획 → 붙임 1 증빙 사진 · 붙임 2 결과물
   · 작성자 이름 같은 개인정보는 이 공개 코드에 적지 않는다(바탕 파일에서 읽어 온다) */
'use strict';
const KKOT = (() => {
  /* ── ZIP 읽기 · 쓰기 ── */
  const te = new TextEncoder(), td = new TextDecoder();
  async function inflate(u) { const s = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')); return new Uint8Array(await new Response(s).arrayBuffer()); }
  async function deflate(u) { const s = new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw')); return new Uint8Array(await new Response(s).arrayBuffer()); }
  async function unzip(buf) {
    const u = new Uint8Array(buf), v = new DataView(u.buffer, u.byteOffset, u.byteLength); let e = u.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('한글 파일을 읽지 못했습니다');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const out = [];
    for (let i = 0; i < n; i++) {
      const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
      const name = td.decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
      const ln = v.getUint16(lo + 26, true), lx = v.getUint16(lo + 28, true), raw = u.subarray(lo + 30 + ln + lx, lo + 30 + ln + lx + cs);
      out.push({ name, method: m, data: m === 0 ? raw.slice() : await inflate(raw) });
    }
    return out;
  }
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  async function zip(files) { /* [{ name, data, store }] — mimetype 은 맨 앞 · 압축 없이 */
    const parts = [], cen = []; let off = 0; const d = new Date(), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    for (const f of files) {
      const nm = te.encode(f.name), c = crc32(f.data), st = f.store || typeof CompressionStream === 'undefined', body = st ? f.data : await deflate(f.data), h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, st ? 0 : 8, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true); h.setUint32(14, c, true); h.setUint32(18, body.length, true); h.setUint32(22, f.data.length, true); h.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(h.buffer), nm, body);
      const z = new DataView(new ArrayBuffer(46)); z.setUint32(0, 0x02014b50, true); z.setUint16(4, 20, true); z.setUint16(6, 20, true); z.setUint16(8, 0x0800, true); z.setUint16(10, st ? 0 : 8, true); z.setUint16(12, tm, true); z.setUint16(14, dt, true); z.setUint32(16, c, true); z.setUint32(20, body.length, true); z.setUint32(24, f.data.length, true); z.setUint16(28, nm.length, true); z.setUint32(42, off, true);
      cen.push(new Uint8Array(z.buffer), nm); off += 30 + nm.length + body.length;
    }
    const cs = cen.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    const all = [...parts, ...cen, new Uint8Array(e.buffer)], n = all.reduce((a, b) => a + b.length, 0), r = new Uint8Array(n); let k = 0; all.forEach(b => { r.set(b, k); k += b.length; }); return r;
  }
  /* ── 글 도우미 ── */
  const X = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const wid = s => [...s].reduce((a, c) => a + (c.codePointAt(0) > 0x2000 ? 1 : .55), 0);
  const pyRound = x => { const f = Math.floor(x), r = x - f; return Math.abs(r - .5) < 1e-9 ? (f % 2 === 0 ? f : f + 1) : Math.round(x); };
  function wrap(s, lim) { const out = []; let cur = ''; for (const w of String(s).split(' ')) { const t = cur ? cur + ' ' + w : w; if (wid(t) > lim && cur) { out.push(cur); cur = w; } else cur = t; } out.push(cur); return out; }
  const p2 = n => String(n).padStart(2, '0');
  const DW = '일월화수목금토';
  const dayK = k => { if (!k) return '20○○. ○. ○.(○)'; const d = new Date(k + 'T00:00'); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.(${DW[d.getDay()]})`; };
  const mins = (a, b) => { if (!a || !b) return 0; const [h1, m1] = a.split(':').map(Number), [h2, m2] = b.split(':').map(Number); let m = h2 * 60 + m2 - (h1 * 60 + m1); if (m < 0) m += 1440; return m; };
  const dur = m => m ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + p2(m % 60) + '분' : ''}` : '○시간 ○○분';
  /* ── 한글 파일 만들기 ── src: 바탕 hwpx 바이트, f: 채운 칸, pics: [{ id, data(Uint8Array), w, h, ext }] ── */
  async function build(src, f, pics) {
    const files = await unzip(src), get = n => files.find(x => x.name === n), x = td.decode(get('Contents/section0.xml').data);
    const i = x.indexOf('<hp:p '), head = x.slice(0, i), tops = []; let depth = 0, st = 0; const re = /<hp:p[ >]|<\/hp:p>/g; re.lastIndex = i; let m;
    while ((m = re.exec(x))) { if (m[0].startsWith('<hp:p')) { if (depth === 0) st = m.index; depth++; } else { depth--; if (depth === 0) tops.push(x.slice(st, m.index + 7)); } }
    const tail = x.slice(x.lastIndexOf('</hp:p>') + 7), P = k => tops[k];
    const last = (p, nw) => { const ts = [...p.matchAll(/<hp:t>([^<]*)<\/hp:t>/g)], t = ts[ts.length - 1]; return p.slice(0, t.index) + '<hp:t>' + X(nw) + '</hp:t>' + p.slice(t.index + t[0].length); };
    const cont = t => last(P(6), t);
    const sq = t => [(P(4).match(/<hp:t>/g) || []).length === 1 ? last(P(4), ' □ ' + t) : last(P(4), t)];
    const ci = t => { const L = wrap(t, 35); return [last(P(5), L[0])].concat(L.slice(1).map(l => cont('     ' + l))); };
    const da = t => { const L = wrap(t, 34), q = P(21).replace('<hp:t>   ― 도입: </hp:t>', '<hp:t>   ― </hp:t>'); return [last(q, L[0])].concat(L.slice(1).map(l => cont('      ' + l))); };
    const bar = (num, title, right) => {
      if (right == null) { let p = P(3); const ts = p.match(/<hp:t>[^<]*<\/hp:t>/g); p = p.replace(ts[0], '<hp:t>' + num + '</hp:t>').replace(ts[1], '<hp:t> ' + X(title) + '</hp:t>'); return [p]; }
      let p = P(15); const ts = p.match(/<hp:t>[^<]*<\/hp:t>/g), pad = ' '.repeat(Math.max(2, 39 - pyRound(wid(title) * 2)));
      p = p.replace(ts[0], '<hp:t>' + num + '</hp:t>').replace(ts[1], '<hp:t> ' + X(title) + pad + '</hp:t>').replace(ts[2], '<hp:t>' + X(right) + '</hp:t>'); return [p];
    };
    const blank = [P(13)], plain = t => [last(P(56), t)];
    const ATT = P(58).replace(/<hp:pic\b[\s\S]*?<\/hp:pic>/g, ''), att = t => [last(ATT, t)];
    const PIC = P(62).match(/<hp:pic\b[^>]*>[\s\S]*?<\/hp:pic>/)[0]; let pid = 800000;
    const pic = (bid, W, H, ww, note) => {
      const hh = pyRound(ww * H / W), dw = W * 75, dh = H * 75; pid++; let q = PIC;
      q = q.replace(/<hp:pic id="\d+"/, `<hp:pic id="${pid}"`).replace(/instid="\d+"/, `instid="${pid + 5000}"`).replace(/binaryItemIDRef="\w+"/g, `binaryItemIDRef="${bid}"`)
        .replace(/<hp:offset [^>]*\/>/g, '<hp:offset x="0" y="0"/>').replace(/<hp:orgSz [^>]*\/>/g, `<hp:orgSz width="${ww}" height="${hh}"/>`).replace(/<hp:curSz [^>]*\/>/g, '<hp:curSz width="0" height="0"/>')
        .replace(/centerX="\d+" centerY="\d+"/g, `centerX="${Math.floor(ww / 2)}" centerY="${Math.floor(hh / 2)}"`)
        .replace(/<hp:renderingInfo>[\s\S]*?<\/hp:renderingInfo>/g, '<hp:renderingInfo><hc:transMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:scaMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:rotMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/></hp:renderingInfo>')
        .replace(/<hp:imgRect>[\s\S]*?<\/hp:imgRect>/g, `<hp:imgRect><hc:pt0 x="0" y="0"/><hc:pt1 x="${ww}" y="0"/><hc:pt2 x="${ww}" y="${hh}"/><hc:pt3 x="0" y="${hh}"/></hp:imgRect>`)
        .replace(/<hp:imgClip [^>]*\/>/g, `<hp:imgClip left="0" right="${dw}" top="0" bottom="${dh}"/>`).replace(/<hp:imgDim [^>]*\/>/g, `<hp:imgDim dimwidth="${dw}" dimheight="${dh}"/>`)
        .replace(/<hp:sz width="\d+" widthRelTo="ABSOLUTE" height="\d+"/g, `<hp:sz width="${ww}" widthRelTo="ABSOLUTE" height="${hh}"`)
        .replace(/<hp:pos [^>]*\/>/g, '<hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>')
        .replace(/textWrap="\w+"/, 'textWrap="TOP_AND_BOTTOM"').replace(/<hp:shapeComment>[\s\S]*?<\/hp:shapeComment>/g, `<hp:shapeComment>${X(note)}</hp:shapeComment>`);
      return q;
    };
    const picrow = items => { const p = P(62).replace('paraPrIDRef="29"', 'paraPrIDRef="3"'), inner = items.map((a, k) => pic(...a) + (k < items.length - 1 ? '<hp:t>   </hp:t>' : '')).join('');
      return [p.replace(/<hp:run charPrIDRef="(\d+)">[\s\S]*<\/hp:run>/, (_, c) => `<hp:run charPrIDRef="${c}">${inner}<hp:t/></hp:run>`)]; };
    const cap = t => [last(P(56).replace('paraPrIDRef="29"', 'paraPrIDRef="3"'), t)];
    /* 채운 칸 → 문단 */
    const o = f || {}, q = (v, d) => (v == null || String(v).trim() === '') ? d : String(v).trim();
    const TT = q(o.title, '가족의 날 · 주말 초과근무 결과 보고'), total = mins(o.from, o.to);
    let title = P(1).replace(/(<hp:t>)현장지휘관[^<]*(<\/hp:t>)/, (_, a, b) => a + X(TT) + b); if (title === P(1)) title = last(P(1), TT);
    const L = [P(0), title, last(P(2), `${dayK(o.writeDate)} ${q(o.author, '')}`.trim())];
    L.push(...bar('Ⅰ', '개요'), ...sq('근무 개요'));
    L.push(...ci(`일    시: ${dayK(o.date)} ${q(o.from, '○○:○○')}~${q(o.to, '○○:○○')}(${dur(total)})`));
    L.push(...ci(`장    소: ${q(o.place, '○○○')}`), ...ci(`인    원: ${q(o.people, '○명')}`), ...ci(`구    분: ${q(o.kind, '가족의 날 / 주말')}`), ...ci(`내    용: ${q(o.summary, '○○○○')}`));
    L.push(...sq('근무 사유'), ...ci(q(o.reason, '○○○○을(를) 마쳐야 하나, 근무시간 안에 끝내기 어려워 초과근무를 실시함')));
    if (q(o.basis, '')) L.push(...ci('근거: ' + q(o.basis, '')));
    L.push(...blank, ...bar('Ⅱ', '초과근무 내용'), ...sq('시간대별 근무 내용'));
    const rows = (o.rows || []).filter(r => q(r.what, '') || q(r.detail, '')); (rows.length ? rows : [{}]).forEach(r => { L.push(...ci(`${q(r.from, '○○:○○')}~${q(r.to, '○○:○○')}  ${q(r.what, '○○○○○○')}`)); if (q(r.detail, '')) L.push(...da(q(r.detail, ''))); });
    const lines = a => (a || []).map(s => String(s).trim()).filter(Boolean);
    L.push(...sq('근무 결과')); (lines(o.results).length ? lines(o.results) : ['○○○○ 완료']).forEach(t => L.push(...ci(t)));
    L.push(...blank, ...bar('Ⅲ', '향후 계획'), ...sq('후속 조치')); (lines(o.follow).length ? lines(o.follow) : ['○○○○ 마무리 예정']).forEach(t => L.push(...ci(t)));
    L.push(...sq('특이사항'));
    const ev = (pics || []).filter(p => p.kind !== 'out'), out = (pics || []).filter(p => p.kind === 'out'), has1 = ev.length > 0, has2 = out.length > 0;
    const notes = lines(o.notes).length ? lines(o.notes) : ['없음'];
    notes.forEach((t, k) => L.push(...ci(t + (!has1 && !has2 && k === notes.length - 1 ? '  끝.' : ''))));
    if (has1 || has2) { L.push(...blank); const at = []; if (has1) at.push('초과근무 증빙 사진 1부.'); if (has2) at.push('근무 결과물 1부.');
      at.forEach((t, k) => L.push(...plain((k ? '      ' : '붙임  ') + (at.length > 1 ? (k + 1) + '. ' : '') + t + (k === at.length - 1 ? '  끝.' : '')))); }
    /* 붙임 — 사진 파일 이름은 image11, image12 … */
    const bins = []; let bn = 10; const addBin = p => { bn++; const id = 'image' + bn; bins.push({ id, p }); return id; };
    const capOf = p => q(p.cap, '사진') + (q(p.time, '') ? ` (${q(p.time, '')})` : '');
    let no = 1;
    if (has1) { L.push(...att((has2 ? '붙임 1' : '붙임') + '  초과근무 증빙 사진'));
      for (let k = 0; k < ev.length; k += 2) { const two = ev.slice(k, k + 2); L.push(...picrow(two.map(p => [addBin(p), p.w, p.h, two.length === 1 ? 30000 : 23000, '초과근무 증빙 사진'])));
        L.push(...cap(two.map(p => `사진 ${no++}. ${capOf(p)}`).join('        '))); } }
    if (has2) { L.push(...att((has1 ? '붙임 2' : '붙임') + '  근무 결과물'));
      out.forEach(p => { L.push(...picrow([[addBin(p), p.w, p.h, 46000, '근무 결과물']]), ...cap(capOf(p))); }); }
    const newx = head + L.map(s => s.replace(/<hp:linesegarray>[\s\S]*?<\/hp:linesegarray>/g, '')).join('') + tail;
    const MT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
    const res = [];
    for (const it of files) {
      if (it.name === 'BinData/image2.bmp' || it.name === 'BinData/image3.bmp') continue;
      let d = it.data;
      if (it.name === 'Contents/section0.xml') d = te.encode(newx);
      if (it.name === 'Contents/content.hpf') { let t = td.decode(d).replace(/<opf:item id="image[23]"[^>]*\/>/g, ''); t = t.replace('<opf:item id="section0"', bins.map(b => `<opf:item id="${b.id}" href="BinData/${b.id}.${b.p.ext}" media-type="${MT[b.p.ext] || 'image/jpeg'}" isEmbeded="1"/>`).join('') + '<opf:item id="section0"'); d = te.encode(t); }
      if (it.name === 'Preview/PrvText.txt') d = te.encode(TT + '\r\n' + L.slice(2).map(b => [...b.matchAll(/<hp:t>([^<]*)<\/hp:t>/g)].map(y => y[1]).join('')).join('\r\n'));
      res.push({ name: it.name, data: d, store: it.method === 0 });
    }
    bins.forEach(b => res.push({ name: `BinData/${b.id}.${b.p.ext}`, data: b.p.data, store: true }));
    return { bytes: await zip(res), xml: newx, text: L.slice(1).map(b => [...b.matchAll(/<hp:t>([^<]*)<\/hp:t>/g)].map(y => y[1]).join('')).filter(s => s.trim()) };
  }
  /* 바탕 파일의 작성일 · 작성자 줄에서 작성자(날짜 뒤)만 읽어 온다 */
  /* 작성자 줄에는 계급을 쓰지 않는다(사용자 서식 2027. 1. 2.) — '지휘역량강화센터 소방장 ○○○' → '지휘역량강화센터 ○○○' */
  const noRank = t => String(t || '').replace(/\s*(소방(사시보|사|교|장|위|경|령|정|준감|감|정감|총감))(?=\s)/g, '').replace(/\s+/g, ' ').trim();
  async function authorOf(src) { try { const files = await unzip(src), x = td.decode(files.find(f => f.name === 'Contents/section0.xml').data); const tops = []; let depth = 0, st = 0, m; const re = /<hp:p[ >]|<\/hp:p>/g; re.lastIndex = x.indexOf('<hp:p ');
      while ((m = re.exec(x)) && tops.length < 4) { if (m[0].startsWith('<hp:p')) { if (depth === 0) st = m.index; depth++; } else { depth--; if (depth === 0) tops.push(x.slice(st, m.index + 7)); } }
      const t = [...(tops[2] || '').matchAll(/<hp:t>([^<]*)<\/hp:t>/g)].map(y => y[1]).join(''); const mm = /^\s*(?:\d{4}|20○○)\.\s*[\d○]{1,2}\.\s*[\d○]{1,2}\.\s*(\([^)]*\))?\s*(.+)$/.exec(t); return mm ? noRank(mm[2].replace(/&amp;/g, '&')) : ''; } catch (e) { } return ''; }
  const fileName = f => { const d = (f.writeDate || '').replace(/-/g, '') || '00000000', t = String(f.summary || f.title || '초과근무_결과보고').replace(/[\\/:*?"<>|]/g, '').trim().replace(/\s+/g, '_').slice(0, 60); return `초과근무${d}${t}.hwpx`; };
  return { build, unzip, zip, authorOf, noRank, fileName, dur, mins, dayK };
})();
if (typeof module !== 'undefined') module.exports = KKOT;

/* ── 화면 ── */
if (typeof document !== 'undefined' && document.body && document.body.dataset.page === 'overtime') (() => {
  const $ = id => document.getElementById(id), main = $('my'), E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BASE = 'templates/overtime-base.hwpx', FOLDER = '업무보고 / 초과근무', DRAFT = 'kkang:otDraft';
  const p2 = n => String(n).padStart(2, '0'), today = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  let src = null, pics = [], busy = false;
  let tt = 0; function toast(t, bad) { let el = $('myToast'); if (!el) { el = document.createElement('div'); el.id = 'myToast'; el.className = 'my-toast'; document.body.appendChild(el); } el.textContent = t; el.classList.toggle('bad', !!bad); el.hidden = false; clearTimeout(tt); tt = setTimeout(() => { el.hidden = true; }, bad ? 5000 : 2600); }
  const draft = () => { try { return JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch (e) { return null; } };
  const D = Object.assign({ title: '가족의 날 · 주말 초과근무 결과 보고', writeDate: today(), author: '', kind: '가족의 날', date: today(), from: '18:00', to: '21:00', place: '', people: '', summary: '', reason: '', basis: '', rows: [{ from: '', to: '', what: '', detail: '' }], results: [''], follow: [''], notes: ['없음'] }, draft() || {}); if (!D.v2) { D.author = KKOT.noRank(D.author); D.v2 = 1; } /* 전에 기억한 작성자에서 계급 빼기 */
  const fld = (k, lab, type, ph, wide) => `<label class="my-f ot-f${wide ? ' w' : ''}"><span>${lab}</span><input type="${type || 'text'}" data-k="${k}" value="${E(D[k])}" placeholder="${E(ph || '')}"></label>`;
  const area = (k, lab, ph) => `<label class="my-f ot-f w"><span>${lab}</span><textarea data-k="${k}" rows="2" placeholder="${E(ph || '')}">${E(D[k])}</textarea></label>`;
  const listF = (k, lab, ph) => `<div class="ot-list" data-l="${k}"><span class="ot-lab">${lab}</span>${D[k].map((v, i) => `<div class="my-row ot-li"><input data-li="${i}" value="${E(v)}" placeholder="${E(ph)}"><button class="my-btn ghost" data-del="${i}" aria-label="이 줄 지우기">×</button></div>`).join('')}<button class="my-btn ot-add" data-add="${k}">+ 줄 더하기</button></div>`;
  function paint() {
    const total = KKOT.dur(KKOT.mins(D.from, D.to));
    main.innerHTML = `<section class="ot-card"><h2>Ⅰ 개요</h2>
        <div class="ot-g">${fld('title', '보고서 제목', 'text', '', 1)}${fld('writeDate', '작성일', 'date')}${fld('author', '작성자 (부서 · 이름)', 'text', '예) ○○센터 소방장 ○○○')}
        <label class="my-f ot-f"><span>구분</span><select data-k="kind">${['가족의 날', '토요일', '일요일', '공휴일', '주말(토 · 일)'].map(v => `<option${v === D.kind ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        ${fld('date', '근무한 날', 'date')}${fld('from', '시작 시각', 'time')}${fld('to', '끝난 시각', 'time')}<p class="ot-tot">근무 시간 <b id="otTot">${total}</b></p>
        ${fld('place', '장소', 'text', '예) 인천소방학교 ○○동 ○층 ○○실', 1)}${fld('people', '인원', 'text', '예) 1명 (○○센터 소방장 ○○○)', 1)}${fld('summary', '내용 (한 줄 요약 · 파일 이름에도 씀)', 'text', '예) 현장지휘관 자격인증제 교육 교안 제작', 1)}
        ${area('reason', '근무 사유', '예) ○○○○을 ○. ○.까지 마쳐야 하나, 근무시간 안에 끝내기 어려워 초과근무를 실시함')}${fld('basis', '근거 문서 (없으면 비워 두기)', 'text', '예) ○○과-1234(2027. 1. 2.)호「○○ 계획」', 1)}</div></section>
      <section class="ot-card"><h2>Ⅱ 초과근무 내용 <small>(총 <span id="otTot2">${total}</span>)</small></h2><span class="ot-lab">시간대별 근무 내용</span>
        ${D.rows.map((r, i) => `<div class="ot-row" data-r="${i}"><div class="my-row"><input type="time" data-rk="from" value="${E(r.from)}" aria-label="시작"><span>~</span><input type="time" data-rk="to" value="${E(r.to)}" aria-label="끝"><input data-rk="what" value="${E(r.what)}" placeholder="한 일 (예: 운영규정 교안 20장 작성)" class="grow"><button class="my-btn ghost" data-rdel="${i}" aria-label="이 시간대 지우기">×</button></div><input data-rk="detail" value="${E(r.detail)}" placeholder="세부 내용 (없으면 비워 두기)" class="ot-det"></div>`).join('')}
        <button class="my-btn ot-add" id="otRowAdd">+ 시간대 더하기</button>
        ${listF('results', '근무 결과', '예) 운영규정 교안 30% 작성 (붙임 2)')}</section>
      <section class="ot-card"><h2>Ⅲ 향후 계획</h2>${listF('follow', '후속 조치', '예) 남은 교안 ○. ○.까지 마무리 예정')}${listF('notes', '특이사항', '없음')}</section>
      <section class="ot-card"><h2>붙임 — 사진</h2><p class="ot-help">증빙 사진은 한 줄에 2장씩 들어갑니다(근무 장소 · 근무 모습 · 출퇴근 기록 화면 등). 결과물은 작성 화면 사진 등. 사진은 이 기기에서 줄여서 넣습니다.</p>
        <div class="ot-pics">${pics.map((p, i) => `<figure class="ot-pic"><img src="${p.url}" alt=""><figcaption><select data-pk="kind" data-p="${i}"><option value="ev"${p.kind !== 'out' ? ' selected' : ''}>증빙 사진</option><option value="out"${p.kind === 'out' ? ' selected' : ''}>결과물</option></select><input data-pk="cap" data-p="${i}" value="${E(p.cap)}" placeholder="설명 (예: 근무 모습)"><input data-pk="time" data-p="${i}" value="${E(p.time)}" placeholder="촬영 시각 (예: 19:30)"><button class="my-btn ghost" data-pdel="${i}">지우기</button></figcaption></figure>`).join('')}</div>
        <label class="my-btn ot-up">+ 사진 넣기<input type="file" id="otFile" accept="image/*" multiple hidden></label></section>
      <div class="ot-go"><button class="my-btn" id="otPrev">미리 보기</button><button class="my-btn pri" id="otMake">한글 파일 만들기</button></div><div id="otOut"></div>`;
    bind();
  }
  const save = () => { try { localStorage.setItem(DRAFT, JSON.stringify(D)); } catch (e) { } };
  function bind() {
    main.querySelectorAll('[data-k]').forEach(el => { el.oninput = el.onchange = () => { D[el.dataset.k] = el.value; save(); if (el.dataset.k === 'from' || el.dataset.k === 'to') { const t = KKOT.dur(KKOT.mins(D.from, D.to)); $('otTot').textContent = t; $('otTot2').textContent = t; } }; });
    main.querySelectorAll('.ot-row').forEach(r => { const i = +r.dataset.r; r.querySelectorAll('[data-rk]').forEach(el => { el.oninput = () => { D.rows[i][el.dataset.rk] = el.value; save(); }; }); });
    main.querySelectorAll('[data-rdel]').forEach(b => { b.onclick = () => { D.rows.splice(+b.dataset.rdel, 1); if (!D.rows.length) D.rows.push({ from: '', to: '', what: '', detail: '' }); save(); paint(); }; });
    $('otRowAdd').onclick = () => { const l = D.rows[D.rows.length - 1] || {}; D.rows.push({ from: l.to || '', to: '', what: '', detail: '' }); save(); paint(); };
    main.querySelectorAll('[data-l]').forEach(w => { const k = w.dataset.l; w.querySelectorAll('[data-li]').forEach(el => { el.oninput = () => { D[k][+el.dataset.li] = el.value; save(); }; });
      w.querySelectorAll('[data-del]').forEach(b => { b.onclick = () => { D[k].splice(+b.dataset.del, 1); if (!D[k].length) D[k].push(''); save(); paint(); }; }); w.querySelector('[data-add]').onclick = () => { D[k].push(''); save(); paint(); }; });
    main.querySelectorAll('[data-pk]').forEach(el => { el.oninput = el.onchange = () => { pics[+el.dataset.p][el.dataset.pk] = el.value; }; });
    main.querySelectorAll('[data-pdel]').forEach(b => { b.onclick = () => { const p = pics.splice(+b.dataset.pdel, 1)[0]; if (p) URL.revokeObjectURL(p.url); paint(); }; });
    $('otFile').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; for (const f of fs) { try { pics.push(await shrink(f)); } catch (er) { toast('사진을 읽지 못했습니다: ' + f.name, true); } } paint(); };
    $('otPrev').onclick = () => make(true); $('otMake').onclick = () => make(false);
  }
  /* 사진 줄이기: 긴 쪽 1600px · JPEG */
  async function shrink(f) {
    const bm = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(bm.width, bm.height)), w = Math.round(bm.width * k), h = Math.round(bm.height * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bm, 0, 0, w, h); if (bm.close) bm.close();
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85)); const d = new Date(f.lastModified || Date.now());
    return { data: new Uint8Array(await b.arrayBuffer()), w, h, ext: 'jpg', url: URL.createObjectURL(b), kind: pics.filter(p => p.kind !== 'out').length >= 4 ? 'out' : 'ev', cap: '', time: `${p2(d.getHours())}:${p2(d.getMinutes())}` };
  }
  async function base() {
    if (src) return src; const st = await KKFiles.state(); if (st !== 'ok') throw new Error(st === 'notoken' ? '이 기기에 GitHub 연결(열쇠)이 없습니다. 설정 → GitHub 연결 후 다시 해 주세요.' : '지금 열쇠로는 비공개 보관함을 열 수 없습니다.');
    const b = await KKFiles.blob({ path: BASE }); src = new Uint8Array(await b.arrayBuffer()); return src;
  }
  async function make(preview) {
    if (busy) return; busy = true; const out = $('otOut'); out.innerHTML = '<p class="my-empty">만드는 중…</p>';
    try {
      const s = await base(); if (!D.author) { D.author = await KKOT.authorOf(s); save(); const a = main.querySelector('[data-k="author"]'); if (a) a.value = D.author; }
      const r = await KKOT.build(s, D, pics);
      if (preview) { out.innerHTML = `<section class="ot-card ot-prev"><h2>미리 보기 <small>글만 보여 줍니다 · 모양은 한글에서 확인</small></h2>${r.text.map(t => `<p>${E(t)}</p>`).join('')}${pics.length ? `<p>(사진 ${pics.length}장)</p>` : ''}</section>`; return; }
      const name = KKOT.fileName(D), file = new File([r.bytes], name, { type: 'application/hwp+zip' });
      const url = URL.createObjectURL(file), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      let saved = false; try { await KKFiles.upload([file], FOLDER, () => { }); saved = true; } catch (e) { toast('파일 보관함에 올리지 못했습니다: ' + e.message, true); }
      if (typeof KKLOG !== 'undefined') try { KKLOG.add('file', '초과근무 결과보고 만들기 — ' + name, 'files.html#' + encodeURIComponent(FOLDER)); } catch (e) { }
      out.innerHTML = `<section class="ot-card ot-done"><h2>한글 파일을 만들었습니다</h2><p><b>${E(name)}</b></p><p>${saved ? '파일 보관함 › 업무보고 › 초과근무 에 올렸고, 이 기기에도 내려받았습니다.' : '이 기기에 내려받았습니다.'}</p><p class="ot-help">한글에서 열어 글자 줄바꿈 · 사진 크기를 한 번 확인해 주세요.</p>${saved ? `<a class="my-btn" href="files.html#${encodeURIComponent(FOLDER)}">초과근무 폴더 열기</a>` : ''}</section>`;
      toast('한글 파일을 만들었습니다');
    } catch (e) { out.innerHTML = `<p class="my-empty">만들지 못했습니다: ${E(e.message)}</p>`; }
    finally { busy = false; }
  }
  (async () => {
    if (typeof TSAccess !== 'undefined' && TSAccess.ready) { try { await TSAccess.ready; } catch (e) { } }
    if (typeof TSAccess !== 'undefined' && TSAccess.isGuest) { main.innerHTML = '<p class="my-empty">관리자만 쓸 수 있는 화면입니다.</p>'; return; }
    $('myTools').innerHTML = '<button class="my-btn ghost" id="otReset" title="칸을 모두 비우기">새로 쓰기</button>';
    $('otReset').onclick = () => { if (!confirm('적은 내용을 모두 지우고 새로 쓸까요?')) return; try { localStorage.removeItem(DRAFT); } catch (e) { } location.reload(); };
    paint();
    try { const s = await base(); if (!D.author) { D.author = await KKOT.authorOf(s); save(); const a = main.querySelector('[data-k="author"]'); if (a && !a.value) a.value = D.author; } } catch (e) { }
  })();
})();
