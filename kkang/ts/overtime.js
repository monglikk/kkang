/* KKANG 초과근무 결과 보고(가족의 날 · 주말) 서식 채우기
   · 바탕: 비공개 보관함의 templates/overtime-base2.hwpx (2027. 1. 2. 사용자가 고친 약식 보고서)
   · 칸을 채우고 [한글 파일 만들기] → 파일 보관함 '업무보고 / 초과근무' 에 저장 + 내려받기
   · 약식 순서: □ 관련 근거 → □ 근무 개요 → □ 근무 내용 → □ 근무 결과 → □ 후속 조치 → □ 특이사항 → 붙임(한 붙임에 그림 한 장이면 크게)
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
  function wrap(s, lim) { const out = []; let cur = ''; for (const w of String(s).split(' ')) { const t = cur ? cur + ' ' + w : w; if (wid(t) > lim && cur) { out.push(cur); cur = w; } else cur = t; } out.push(cur);
    if (out.length > 1 && wid(out[out.length - 1]) <= 4) { const t = out.pop(); out[out.length - 1] += ' ' + t; } /* 두세 글자만 다음 줄로 넘어가지 않게 */ return out; }
  const p2 = n => String(n).padStart(2, '0');
  const DW = '일월화수목금토';
  const dayK = k => { if (!k) return '20○○. ○. ○.(○)'; const d = new Date(k + 'T00:00'); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.(${DW[d.getDay()]})`; };
  const mins = (a, b) => { if (!a || !b) return 0; const [h1, m1] = a.split(':').map(Number), [h2, m2] = b.split(':').map(Number); let m = h2 * 60 + m2 - (h1 * 60 + m1); if (m < 0) m += 1440; return m; };
  const dur = m => m ? `${Math.floor(m / 60)}시간${m % 60 ? ' ' + p2(m % 60) + '분' : ''}` : '○시간 ○○분';
  /* ── 한글 파일 만들기 (약식 · 2027. 1. 2. 사용자가 고친 보고서가 바탕) ──
     src: 바탕 hwpx(templates/overtime-base2.hwpx), f: 채운 칸, pics: [{ data, w, h, ext, att(붙임 번호), cap }]
     바탕 문단 번호: 0 로고 · 1 제목 · 2 작성일 · 작성자 · 3 빈 줄 · 4 첫 □ · 5 ○ · 7 이어지는 줄 · 15 빈 줄 · 18 ― · 23 ― 이어지는 줄
                     25 □ · 31 '-' 이어지는 줄 · 41 · 42 붙임 목록 · 43 붙임 제목(쪽 나눔) · 44 그림 + 설명 · 47 그림 */
  const splitTops = x => { const i = x.indexOf('<hp:p '), tops = []; let depth = 0, st = 0, m; const re = /<hp:p[ >]|<\/hp:p>/g; re.lastIndex = i;
    while ((m = re.exec(x))) { if (m[0].startsWith('<hp:p')) { if (depth === 0) st = m.index; depth++; } else { depth--; if (depth === 0) tops.push(x.slice(st, m.index + 7)); } } return { head: x.slice(0, i), tops, tail: x.slice(x.lastIndexOf('</hp:p>') + 7) }; };
  const textOf = p => [...(p || '').matchAll(/<hp:t>([^<]*)<\/hp:t>/g)].map(y => y[1]).join('').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  async function build(src, f, pics) {
    const files = await unzip(src), get = n => files.find(x => x.name === n), x = td.decode(get('Contents/section0.xml').data);
    const { head, tops, tail } = splitTops(x), P = k => tops[k];
    /* 마지막 글자 칸만 남기고 나머지 글자 칸은 비운 뒤 글을 넣는다 */
    const put = (p, nw) => { const ts = [...p.matchAll(/<hp:t>([^<]*)<\/hp:t>/g)]; if (!ts.length) return p; let out = '', at = 0;
      ts.forEach((t, k) => { out += p.slice(at, t.index) + '<hp:t>' + (k === 0 ? X(nw) : '') + '</hp:t>'; at = t.index + t[0].length; }); return out + p.slice(at); };
    const cont = (t, k) => put(P(k || 7), t);
    const sq = (t, first) => [put(P(first ? 4 : 25), (first ? '□ ' : ' □ ') + t)];
    const ci = t => { const L = wrap(t, 35); return [put(P(5), '  ○ ' + L[0])].concat(L.slice(1).map(l => cont('     ' + l))); };
    const da = t => { const L = wrap(t, 34); return [put(P(18), '   ― ' + L[0])].concat(L.slice(1).map(l => cont('      ' + l, 23))); };
    const sub = t => { const L = wrap(t, 33); return [put(P(31), '     - ' + L[0])].concat(L.slice(1).map(l => put(P(31), '       ' + l))); };
    const note = t => { const L = wrap(t, 33); return [cont('      ' + L[0])].concat(L.slice(1).map(l => cont('        ' + l))); };
    const blank = [P(15)];
    let tid = 900000; const ATT = t => P(43).replace(/(<hp:tbl id=")\d+"/g, (_, a) => a + (++tid) + '"');
    const PIC = P(47).match(/<hp:pic\b[^>]*>[\s\S]*?<\/hp:pic>/)[0]; let pid = 800000;
    const pic = (bid, W, H, ww) => {
      let hh = pyRound(ww * H / W); if (hh > 58000) { ww = pyRound(ww * 58000 / hh); hh = 58000; }
      const dw = W * 75, dh = H * 75; pid++; let q = PIC;
      q = q.replace(/<hp:pic id="\d+"/, `<hp:pic id="${pid}"`).replace(/instid="\d+"/, `instid="${pid + 5000}"`).replace(/binaryItemIDRef="\w+"/g, `binaryItemIDRef="${bid}"`)
        .replace(/<hp:offset [^>]*\/>/g, '<hp:offset x="0" y="0"/>').replace(/<hp:orgSz [^>]*\/>/g, `<hp:orgSz width="${ww}" height="${hh}"/>`).replace(/<hp:curSz [^>]*\/>/g, '<hp:curSz width="0" height="0"/>')
        .replace(/centerX="\d+" centerY="\d+"/g, `centerX="${Math.floor(ww / 2)}" centerY="${Math.floor(hh / 2)}"`)
        .replace(/<hp:renderingInfo>[\s\S]*?<\/hp:renderingInfo>/g, '<hp:renderingInfo><hc:transMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:scaMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/><hc:rotMatrix e1="1" e2="0" e3="0" e4="0" e5="1" e6="0"/></hp:renderingInfo>')
        .replace(/<hp:imgRect>[\s\S]*?<\/hp:imgRect>/g, `<hp:imgRect><hc:pt0 x="0" y="0"/><hc:pt1 x="${ww}" y="0"/><hc:pt2 x="${ww}" y="${hh}"/><hc:pt3 x="0" y="${hh}"/></hp:imgRect>`)
        .replace(/<hp:imgClip [^>]*\/>/g, `<hp:imgClip left="0" right="${dw}" top="0" bottom="${dh}"/>`).replace(/<hp:imgDim [^>]*\/>/g, `<hp:imgDim dimwidth="${dw}" dimheight="${dh}"/>`)
        .replace(/<hp:sz width="\d+" widthRelTo="ABSOLUTE" height="\d+"/g, `<hp:sz width="${ww}" widthRelTo="ABSOLUTE" height="${hh}"`)
        .replace(/<hp:pos [^>]*\/>/g, '<hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="PARA" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>')
        .replace(/textWrap="\w+"/, 'textWrap="TOP_AND_BOTTOM"').replace(/<hp:shapeComment>[\s\S]*?<\/hp:shapeComment>/g, '<hp:shapeComment>붙임 그림</hp:shapeComment>');
      return q;
    };
    const picrow = items => { const inner = items.map((a, k) => pic(...a) + (k < items.length - 1 ? '<hp:t>   </hp:t>' : '')).join('');
      return [P(47).replace(/<hp:run charPrIDRef="(\d+)">[\s\S]*<\/hp:run>/, (_, c) => `<hp:run charPrIDRef="${c}">${inner}<hp:t/></hp:run>`)]; };
    const CAP = P(44).replace(/<hp:pic\b[\s\S]*?<\/hp:pic>/g, ''), cap = t => [put(CAP, t)];
    /* 채운 칸 → 문단 */
    const o = f || {}, q = (v, d) => (v == null || String(v).trim() === '') ? d : String(v).trim(), lines = a => (a || []).map(v => String(v == null ? '' : v).trim()).filter(Boolean);
    const TT = q(o.title, '가족의 날 · 주말 초과근무 결과 보고'), total = mins(o.from, o.to);
    const L = [P(0), put(P(1), TT), put(P(2), `${dayK(o.writeDate)} ${q(o.author, '')}`.trim()), P(3)];
    const basis = lines(o.basis); if (basis.length) { L.push(...sq('관련 근거', 1)); basis.forEach(t => L.push(...ci(t))); }
    L.push(...sq('근무 개요', !basis.length));
    L.push(...ci(`일    시: ${dayK(o.date)} ${q(o.from, '○○:○○')}~${q(o.to, '○○:○○')} (${dur(total)})`), ...ci(`장    소: ${q(o.place, '○○○')}`), ...ci(`인    원: ${q(o.people, '○○○')}`), ...ci(`구    분: ${q(o.kind, '가족의 날 / 주말')}`), ...ci(`내    용: ${q(o.summary, '○○○○')}`));
    L.push(...blank, ...sq('근무 내용'));
    const rows = (o.rows || []).filter(r => q(r.what, '') || q(r.detail, '')); (rows.length ? rows : [{}]).forEach(r => { L.push(...ci(q(r.what, '○○○○'))); lines(String(r.detail || '').split('\n')).forEach(t => L.push(...da(t))); });
    L.push(...sq('근무 결과')); const res = (o.results || []).filter(r => q(r.what, '') || q(r.more, ''));
    (res.length ? res : [{}]).forEach(r => { L.push(...ci(q(r.what, '○○○○'))); if (q(r.more, '')) L.push(...sub(q(o.moreLabel, '추가 제작사항') + ': ' + q(r.more, ''))); });
    L.push(...blank, ...sq('후속 조치')); (lines(o.follow).length ? lines(o.follow) : ['○○○○ 예정']).forEach(t => /^[*※]/.test(t) ? L.push(...note('* ' + t.replace(/^[*※]\s*/, ''))) : L.push(...ci(t)));
    L.push(...sq('특이사항'));
    const atts = (o.atts || []).map((a, k) => ({ name: q(a, ''), k: k + 1, pics: (pics || []).filter(p => (+p.att || 1) === k + 1) })).filter(a => a.name || a.pics.length);
    const notes = lines(o.notes).length ? lines(o.notes) : ['없음'];
    notes.forEach((t, k) => L.push(...ci(t + (!atts.length && k === notes.length - 1 ? '  끝.' : ''))));
    const bins = []; let bn = 10; const addBin = p => { bn++; const id = 'image' + bn; bins.push({ id, p }); return id; };
    if (atts.length) {
      L.push(...blank);
      atts.forEach((a, k) => L.push(cont((k ? '      ' : '붙임  ') + (atts.length > 1 ? (k + 1) + '. ' : '') + q(a.name, '○○○○') + ' 1부.' + (k === atts.length - 1 ? '  끝.' : ''), 41)));
      atts.forEach((a, k) => {
        const t = ATT(); const ts = [...t.matchAll(/<hp:t>([^<]*)<\/hp:t>/g)];
        let pg = t.slice(0, ts[0].index) + '<hp:t>' + (atts.length > 1 ? `붙임 ${k + 1} ` : '붙임 ') + '</hp:t>' + t.slice(ts[0].index + ts[0][0].length, ts[1].index) + '<hp:t> ' + X(q(a.name, '○○○○').replace(/\s*1부\.?$/, '')) + '</hp:t>' + t.slice(ts[1].index + ts[1][0].length);
        L.push(pg);
        if (a.pics.length === 1) { const p = a.pics[0]; L.push(...picrow([[addBin(p), p.w, p.h, 47385]])); if (q(p.cap, '')) L.push(...cap(`(${q(p.cap, '')})`)); }
        else for (let j = 0; j < a.pics.length; j += 2) { const two = a.pics.slice(j, j + 2); L.push(...picrow(two.map(p => [addBin(p), p.w, p.h, two.length === 1 ? 30000 : 23500])));
          const cs = two.map(p => q(p.cap, '')).filter(Boolean); if (cs.length) L.push(...cap(cs.map(c => `(${c})`).join('        '))); }
      });
    }
    const newx = head + L.map(s => s.replace(/<hp:linesegarray>[\s\S]*?<\/hp:linesegarray>/g, '')).join('') + tail;
    const MT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' }, OLD = /^BinData\/image[23]\.\w+$/;
    const res2 = [];
    for (const it of files) {
      if (OLD.test(it.name)) continue;
      let d = it.data;
      if (it.name === 'Contents/section0.xml') d = te.encode(newx);
      if (it.name === 'Contents/content.hpf') { let t = td.decode(d).replace(/<opf:item id="image[23]"[^>]*\/>/g, ''); t = t.replace('<opf:item id="section0"', bins.map(b => `<opf:item id="${b.id}" href="BinData/${b.id}.${b.p.ext}" media-type="${MT[b.p.ext] || 'image/jpeg'}" isEmbeded="1"/>`).join('') + '<opf:item id="section0"'); d = te.encode(t); }
      if (it.name === 'Preview/PrvText.txt') d = te.encode(TT + '\r\n' + L.slice(2).map(textOf).filter(s => s.trim()).join('\r\n'));
      res2.push({ name: it.name, data: d, store: it.method === 0 });
    }
    bins.forEach(b => res2.push({ name: `BinData/${b.id}.${b.p.ext}`, data: b.p.data, store: true }));
    return { bytes: await zip(res2), xml: newx, text: L.slice(1).map(textOf).filter(s => s.trim()) };
  }
  /* 바탕 파일에서 지난번에 쓴 관련 근거 · 장소 · 인원을 읽어 칸의 처음 값으로 쓴다 */
  async function defaultsOf(src) { try { const files = await unzip(src), { tops } = splitTops(td.decode(files.find(f => f.name === 'Contents/section0.xml').data)), T = tops.map(textOf);
      const basis = []; for (let k = 5; k < T.length && !/^\s*□/.test(T[k]); k++) { const t = T[k]; if (/^\s*○/.test(t)) basis.push(t.replace(/^\s*○\s*/, '')); else if (t.trim() && basis.length) basis[basis.length - 1] += ' ' + t.trim(); }
      const pick = lab => { const t = T.find(s => new RegExp('○\\s*' + lab).test(s)); return t ? t.replace(/^.*?:\s*/, '').trim() : ''; };
      return { basis, place: pick('장\\s*소'), people: pick('인\\s*원') }; } catch (e) { return {}; } }
  /* 바탕 파일의 작성일 · 작성자 줄에서 작성자(날짜 뒤)만 읽어 온다 */
  /* 작성자 줄에는 계급을 쓰지 않는다(사용자 서식 2027. 1. 2.) — '지휘역량강화센터 소방장 ○○○' → '지휘역량강화센터 ○○○' */
  const noRank = t => String(t || '').replace(/\s*(소방(사시보|사|교|장|위|경|령|정|준감|감|정감|총감))(?=\s)/g, '').replace(/\s+/g, ' ').trim();
  async function authorOf(src) { try { const files = await unzip(src), x = td.decode(files.find(f => f.name === 'Contents/section0.xml').data); const tops = []; let depth = 0, st = 0, m; const re = /<hp:p[ >]|<\/hp:p>/g; re.lastIndex = x.indexOf('<hp:p ');
      while ((m = re.exec(x)) && tops.length < 4) { if (m[0].startsWith('<hp:p')) { if (depth === 0) st = m.index; depth++; } else { depth--; if (depth === 0) tops.push(x.slice(st, m.index + 7)); } }
      const t = [...(tops[2] || '').matchAll(/<hp:t>([^<]*)<\/hp:t>/g)].map(y => y[1]).join(''); const mm = /^\s*(?:\d{4}|20○○)\.\s*[\d○]{1,2}\.\s*[\d○]{1,2}\.\s*(\([^)]*\))?\s*(.+)$/.exec(t); return mm ? noRank(mm[2].replace(/&amp;/g, '&')) : ''; } catch (e) { } return ''; }
  const fileName = f => { const d = (f.writeDate || '').replace(/-/g, '') || '00000000'; return `초과근무${d} 초과근무 결과 보고.hwpx`; }; /* 파일 이름 통일(사용자 2027. 1. 2.) */
  return { build, unzip, zip, authorOf, defaultsOf, noRank, fileName, dur, mins, dayK };
})();
if (typeof module !== 'undefined') module.exports = KKOT;

/* ── 화면 ── */
if (typeof document !== 'undefined' && document.body && document.body.dataset.page === 'overtime') (() => {
  const $ = id => document.getElementById(id), main = $('my'), E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BASE = 'templates/overtime-base2.hwpx', FOLDER = '업무보고 / 초과근무', DRAFT = 'kkang:otDraft2';
  const p2 = n => String(n).padStart(2, '0'), today = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  let src = null, pics = [], busy = false;
  let tt = 0; function toast(t, bad) { let el = $('myToast'); if (!el) { el = document.createElement('div'); el.id = 'myToast'; el.className = 'my-toast'; document.body.appendChild(el); } el.textContent = t; el.classList.toggle('bad', !!bad); el.hidden = false; clearTimeout(tt); tt = setTimeout(() => { el.hidden = true; }, bad ? 5000 : 2600); }
  const draft = () => { try { return JSON.parse(localStorage.getItem(DRAFT) || 'null'); } catch (e) { return null; } };
  const kindOf = d => { const w = new Date(d + 'T00:00').getDay(); return w === 6 ? '주말(토요일)' : w === 0 ? '주말(일요일)' : '가족의 날'; };
  const D = Object.assign({ title: '가족의 날 · 주말 초과근무 결과 보고', writeDate: today(), author: '', kind: kindOf(today()), date: today(), from: '09:00', to: '15:00', place: '', people: '', summary: '', basis: [''], rows: [{ what: '', detail: '' }], results: [{ what: '', more: '' }], follow: [''], notes: ['없음'], atts: [''] }, draft() || {});
  const fld = (k, lab, type, ph, wide) => `<label class="my-f ot-f${wide ? ' w' : ''}"><span>${lab}</span><input type="${type || 'text'}" data-k="${k}" value="${E(D[k])}" placeholder="${E(ph || '')}"></label>`;
  const listF = (k, lab, ph, help) => `<div class="ot-list" data-l="${k}"><span class="ot-lab">${lab}</span>${help ? `<p class="ot-help">${help}</p>` : ''}${D[k].map((v, i) => `<div class="my-row ot-li"><input data-li="${i}" value="${E(v)}" placeholder="${E(ph)}"><button class="my-btn ghost" data-del="${i}" aria-label="이 줄 지우기">×</button></div>`).join('')}<button class="my-btn ot-add" data-add="${k}">+ 줄 더하기</button></div>`;
  const pairF = (k, lab, a, b, pa, pb, area) => `<div class="ot-list" data-pl="${k}"><span class="ot-lab">${lab}</span>${D[k].map((r, i) => `<div class="ot-row" data-r="${i}"><div class="my-row"><input data-rk="${a}" value="${E(r[a])}" placeholder="${E(pa)}" class="grow"><button class="my-btn ghost" data-rdel="${i}" aria-label="이 항목 지우기">×</button></div>${area ? `<textarea data-rk="${b}" rows="2" class="ot-det" placeholder="${E(pb)}">${E(r[b])}</textarea>` : `<input data-rk="${b}" value="${E(r[b])}" placeholder="${E(pb)}" class="ot-det">`}</div>`).join('')}<button class="my-btn ot-add" data-padd="${k}">+ 항목 더하기</button></div>`;
  function paint() {
    const total = KKOT.dur(KKOT.mins(D.from, D.to)), nA = Math.max(1, D.atts.length);
    main.innerHTML = `<section class="ot-card"><h2>보고서</h2>
        <div class="ot-g">${fld('title', '보고서 제목', 'text', '', 1)}${fld('writeDate', '작성일', 'date')}${fld('author', '작성자 (부서 · 이름)', 'text', '예) ○○센터 ○○○')}</div>
        ${listF('basis', '□ 관련 근거', '예) ○○과-1234(2027. 1. 2.)호「○○ 계획」', '공문 · 규정 · 매뉴얼. 비워 둔 줄은 빠집니다.')}</section>
      <section class="ot-card"><h2>□ 근무 개요</h2><div class="ot-g">
        ${fld('date', '근무한 날', 'date')}<label class="my-f ot-f"><span>구분</span><select data-k="kind">${['가족의 날', '주말(토요일)', '주말(일요일)', '공휴일'].map(v => `<option${v === D.kind ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        ${fld('from', '시작 시각', 'time')}${fld('to', '끝난 시각', 'time')}<p class="ot-tot">근무 시간 <b id="otTot">${total}</b></p>
        ${fld('place', '장소', 'text', '예) 지휘역량강화센터 사무실 등', 1)}${fld('people', '인원', 'text', '예) 소방장 ○○○', 1)}${fld('summary', '내용 (한 줄)', 'text', '예) ○○ 교안 2종 제작 등(진행률 약 60%)', 1)}</div></section>
      <section class="ot-card">${pairF('rows', '□ 근무 내용', 'what', 'detail', '한 일 (예: ○○ 교안 제작)', '세부 내용 ― 한 줄에 하나씩 (없으면 비워 두기)', 1)}</section>
      <section class="ot-card">${pairF('results', '□ 근무 결과', 'what', 'more', '결과 (예: ○○ 교안 진행률: 60%)', '추가 제작사항 (없으면 비워 두기)')}</section>
      <section class="ot-card">${listF('follow', '□ 후속 조치', '예) 교안 제작 완료 후 교직원 공유·검토를 거쳐 교육에 반영 예정', '* 로 시작하면 바로 위 줄의 참고 줄(* 필요 시 …)로 들어갑니다.')}${listF('notes', '□ 특이사항', '없음')}</section>
      <section class="ot-card">${listF('atts', '붙임 (한 줄이 붙임 하나)', '예) ○○ 교안 진행 사항')}
        <p class="ot-help">사진마다 몇 번째 붙임에 넣을지 고릅니다. 한 붙임에 한 장이면 크게, 여러 장이면 한 줄에 2장씩 들어갑니다. 교안 그림에는 장 수 · 진행 문구를 넣지 않습니다.</p>
        <div class="ot-pics">${pics.map((p, i) => `<figure class="ot-pic"><img src="${p.url}" alt=""><figcaption><select data-pk="att" data-p="${i}">${Array.from({ length: nA }, (_, k) => `<option value="${k + 1}"${(+p.att || 1) === k + 1 ? ' selected' : ''}>붙임 ${k + 1}</option>`).join('')}</select><input data-pk="cap" data-p="${i}" value="${E(p.cap)}" placeholder="그림 아래 설명 (없으면 비워 두기)"><button class="my-btn ghost" data-pdel="${i}">지우기</button></figcaption></figure>`).join('')}</div>
        <label class="my-btn ot-up">+ 사진 넣기<input type="file" id="otFile" accept="image/*" multiple hidden></label></section>
      <div class="ot-go"><button class="my-btn" id="otPrev">미리 보기</button><button class="my-btn pri" id="otMake">한글 파일 만들기</button></div><div id="otOut"></div>`;
    bind();
  }
  const save = () => { try { localStorage.setItem(DRAFT, JSON.stringify(D)); } catch (e) { } };
  function bind() {
    main.querySelectorAll('[data-k]').forEach(el => { el.oninput = el.onchange = () => { D[el.dataset.k] = el.value; if (el.dataset.k === 'date') { D.kind = kindOf(el.value); const k = main.querySelector('[data-k="kind"]'); if (k) k.value = D.kind; } save(); if (el.dataset.k === 'from' || el.dataset.k === 'to') $('otTot').textContent = KKOT.dur(KKOT.mins(D.from, D.to)); }; });
    main.querySelectorAll('[data-pl]').forEach(w => { const k = w.dataset.pl, blankOf = () => k === 'rows' ? { what: '', detail: '' } : { what: '', more: '' };
      w.querySelectorAll('.ot-row').forEach(r => { const i = +r.dataset.r; r.querySelectorAll('[data-rk]').forEach(el => { el.oninput = () => { D[k][i][el.dataset.rk] = el.value; save(); }; }); });
      w.querySelectorAll('[data-rdel]').forEach(b => { b.onclick = () => { D[k].splice(+b.dataset.rdel, 1); if (!D[k].length) D[k].push(blankOf()); save(); paint(); }; });
      w.querySelector('[data-padd]').onclick = () => { D[k].push(blankOf()); save(); paint(); }; });
    main.querySelectorAll('[data-l]').forEach(w => { const k = w.dataset.l; w.querySelectorAll('[data-li]').forEach(el => { el.oninput = () => { D[k][+el.dataset.li] = el.value; save(); }; });
      w.querySelectorAll('[data-del]').forEach(b => { b.onclick = () => { D[k].splice(+b.dataset.del, 1); if (!D[k].length) D[k].push(''); save(); paint(); }; }); w.querySelector('[data-add]').onclick = () => { D[k].push(''); save(); paint(); }; });
    main.querySelectorAll('[data-pk]').forEach(el => { el.oninput = el.onchange = () => { pics[+el.dataset.p][el.dataset.pk] = el.value; }; });
    main.querySelectorAll('[data-pdel]').forEach(b => { b.onclick = () => { const p = pics.splice(+b.dataset.pdel, 1)[0]; if (p) URL.revokeObjectURL(p.url); paint(); }; });
    $('otFile').onchange = async e => { const fs = [...e.target.files]; e.target.value = ''; for (const f of fs) { try { pics.push(await shrink(f)); } catch (er) { toast('사진을 읽지 못했습니다: ' + f.name, true); } } paint(); };
    $('otPrev').onclick = () => make(true); $('otMake').onclick = () => make(false);
  }
  /* 사진 줄이기: 긴 쪽 2000px · JPEG (교안 모음 그림이 인쇄해도 흐리지 않게) */
  async function shrink(f) {
    const bm = await createImageBitmap(f), k = Math.min(1, 2000 / Math.max(bm.width, bm.height)), w = Math.round(bm.width * k), h = Math.round(bm.height * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bm, 0, 0, w, h); if (bm.close) bm.close();
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
    return { data: new Uint8Array(await b.arrayBuffer()), w, h, ext: 'jpg', url: URL.createObjectURL(b), att: pics.length ? pics[pics.length - 1].att || 1 : 1, cap: '' };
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
    try { const s = await base(); const fresh = !draft(); let ch = false; if (!D.author) { D.author = await KKOT.authorOf(s); ch = true; }
      if (fresh) { const d = await KKOT.defaultsOf(s); if (d.basis && d.basis.length) D.basis = d.basis.map(t => t.trim()); if (d.place) D.place = d.place; if (d.people) D.people = d.people; ch = true; } /* 처음 쓸 때: 지난 보고서의 관련 근거 · 장소 · 인원 */
      if (ch) { save(); paint(); } } catch (e) { }
  })();
})();
