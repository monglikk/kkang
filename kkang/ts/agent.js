/* KKANG 에이전트 — 첫 화면(대시보드) 오른쪽의 심벌 단추를 누르면 나오는 대화형 길잡이
   · 진짜 AI(인터넷 언어 모델)가 아니라, 이 앱 안에서 말(낱말)을 알아듣고 기능 · 교안 · 일정 · 메모 · 사진 폴더를 찾아 열어 준다.
     (공개 저장소라 AI 열쇠를 넣으면 누구나 가져다 쓸 수 있어서 넣지 않는다)
   · 말로 묻기(휴대폰 · 크롬의 음성 인식)와 소리로 대답(브라우저 음성)을 쓸 수 있다.
   · 대화 · 설정은 이 기기에만 남긴다. 불러오는 곳: index.html (start.js 가 KKAgent.mount 로 붙인다) */
'use strict';
const KKAgent = (() => {
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const p2 = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const lsj = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  const arr = k => { const v = lsj(k, []); return Array.isArray(v) ? v : []; };
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const IC = { mic: svg('<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>'), send: svg('<path d="M4 12 20 4l-6 16-2.5-6.5Z"/>'), x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    hist: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/><path d="M12 8v4.5l3 1.8"/>'),
    vol: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'), mute: svg('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>') };
  const NAME = '깡이';
  let api = {}, panel = null, log = null, speak = lsj('kkang:agent:voice', true) !== false, rec = null, listening = false;

  /* ── 몸(심벌) ── */
  const face = cls => `<span class="ag-face ${cls || ''}" aria-hidden="true"><i class="ag-ring r1"></i><i class="ag-ring r2"></i><i class="ag-ring r3"></i><span class="ag-disc"><img src="media/agent-emblem.webp" alt=""><i class="ag-scan"></i></span><span class="ag-wave"><i></i><i></i><i></i><i></i><i></i></span></span>`;
  /* 에이전트 본체 — 디지털 소방 헬멧 캐릭터(눈 깜빡임 · 말할 때 입 음파 · 생각할 때 눈 굴리기) */
  const bot = () => `<span class="ag-bot" aria-hidden="true"><i class="ag-halo"></i><svg viewBox="0 0 120 120">
      <defs><linearGradient id="agHg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC48A"/><stop offset=".55" stop-color="#FF7A2F"/><stop offset="1" stop-color="#C23A08"/></linearGradient>
        <radialGradient id="agVg" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#2A1206"/><stop offset="1" stop-color="#070302"/></radialGradient>
        <filter id="agGl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <g class="ag-float">
        <path class="ag-helm" d="M24 66C24 38 40 21 60 21s36 17 36 45Z" fill="url(#agHg)" opacity=".92"/>
        <path d="M60 21v45M42 27c-6 9-9 21-9 39M78 27c6 9 9 21 9 39" stroke="#FFE1C4" stroke-opacity=".45" stroke-width="1.4" fill="none"/>
        <path class="ag-badge" d="M53 27h14v13l-7 6-7-6Z" fill="#FFF1E2" stroke="#7A2A06" stroke-width="1.2"/><path d="M60 30.5c2.2 2.6 3 4.6 1.2 7-.6-1.4-1.6-2-2.6-2.4.4 2-1.4 3.4-2.6 2.2-.6-2.6 2.4-4 4-6.8Z" fill="#E2470E"/>
        <path d="M8 71c18-8 86-8 104 0 2 4-2 8-6 8-20-6-72-6-92 0-4 0-8-4-6-8Z" fill="url(#agHg)" stroke="#FFD2AA" stroke-opacity=".6" stroke-width="1.2"/>
        <rect x="29" y="80" width="62" height="30" rx="15" fill="url(#agVg)" stroke="#FFB27A" stroke-opacity=".8" stroke-width="1.6"/>
        <g class="ag-eyes" filter="url(#agGl)" fill="#FFD9A8"><rect class="ag-eye" x="43" y="88" width="9" height="12" rx="4.5"/><rect class="ag-eye" x="68" y="88" width="9" height="12" rx="4.5"/></g>
        <g class="ag-mouth" filter="url(#agGl)" fill="#FFD9A8"><rect x="50.5" y="102.5" width="2.4" height="2.4" rx="1.2"/><rect x="54.7" y="102.5" width="2.4" height="2.4" rx="1.2"/><rect x="58.8" y="102.5" width="2.4" height="2.4" rx="1.2"/><rect x="62.9" y="102.5" width="2.4" height="2.4" rx="1.2"/><rect x="67.1" y="102.5" width="2.4" height="2.4" rx="1.2"/></g>
      </g></svg><span class="ag-spark"><i></i><i></i><i></i><i></i></span></span>`;
  /* 에이전트 본체 — 디지털 소방 로봇(헬멧 · 얼굴 화면 · 방화복 반사띠 · 팔 · 가슴 빛)
     떠다니기 · 숨쉬기 · 눈 깜빡임 · 눈이 손가락/마우스를 따라봄 · 인사(손 흔들기) · 생각(고개 갸웃) · 말(입 막대 · 끄덕임) */
  const robot = () => `<div class="ag-fig" aria-hidden="true"><svg viewBox="0 0 160 205">
    <defs><linearGradient id="rbH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC48A"/><stop offset=".55" stop-color="#FF7A2F"/><stop offset="1" stop-color="#C23A08"/></linearGradient>
      <linearGradient id="rbC" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4A2A1A"/><stop offset="1" stop-color="#1E110A"/></linearGradient>
      <radialGradient id="rbV" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#2A1206"/><stop offset="1" stop-color="#070302"/></radialGradient>
      <radialGradient id="rbCore" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF4D6"/><stop offset=".45" stop-color="#FFB24A"/><stop offset="1" stop-color="#FF6A00" stop-opacity="0"/></radialGradient>
      <filter id="rbGl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <ellipse class="rb-shadow" cx="80" cy="198" rx="38" ry="5" fill="#000" opacity=".45"/>
    <g class="rb-body">
      <g class="rb-torso">
        <path d="M46 116c0-8 6-12 14-12h40c8 0 14 4 14 12l4 64c0 6-4 9-9 9H51c-5 0-9-3-9-9Z" fill="url(#rbC)" stroke="#FF9A55" stroke-opacity=".8" stroke-width="1.6"/>
        <path d="M66 104l14 16 14-16" fill="none" stroke="#FFB27A" stroke-width="2" stroke-linejoin="round"/>
        <rect x="44" y="160" width="72" height="6" fill="#E8FF6A" opacity=".92"/><rect x="44" y="166" width="72" height="3" fill="#D9D9D9" opacity=".8"/>
        <path d="M80 120v40" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/>
        <circle class="rb-core" cx="80" cy="138" r="13" fill="url(#rbCore)"/><circle cx="80" cy="138" r="5.5" fill="#FFF1D0" filter="url(#rbGl)"/>
        <rect x="55" y="124" width="10" height="4" rx="2" fill="#FFB27A" opacity=".6"/><rect x="95" y="124" width="10" height="4" rx="2" fill="#FFB27A" opacity=".6"/>
      </g>
      <g class="rb-armL"><rect x="27" y="110" width="15" height="48" rx="7.5" fill="url(#rbC)" stroke="#FF9A55" stroke-opacity=".7" stroke-width="1.4"/><rect x="27" y="136" width="15" height="5" fill="#E8FF6A" opacity=".9"/><circle cx="34.5" cy="163" r="8" fill="#FF7A2F" stroke="#FFD2AA" stroke-width="1.2"/></g>
      <g class="rb-armR"><rect x="118" y="110" width="15" height="48" rx="7.5" fill="url(#rbC)" stroke="#FF9A55" stroke-opacity=".7" stroke-width="1.4"/><rect x="118" y="136" width="15" height="5" fill="#E8FF6A" opacity=".9"/><circle cx="125.5" cy="163" r="8" fill="#FF7A2F" stroke="#FFD2AA" stroke-width="1.2"/></g>
      <rect x="72" y="96" width="16" height="12" rx="3" fill="#2B1A12" stroke="#FF9A55" stroke-opacity=".6"/>
      <g class="rb-head"><g transform="translate(26 4) scale(.9)">
        <circle class="rb-beacon" cx="60" cy="17" r="4.5" fill="#FF3B1F" filter="url(#rbGl)"/>
        <path d="M24 66C24 38 40 21 60 21s36 17 36 45Z" fill="url(#rbH)"/>
        <path d="M60 21v45M42 27c-6 9-9 21-9 39M78 27c6 9 9 21 9 39" stroke="#FFE1C4" stroke-opacity=".45" stroke-width="1.4" fill="none"/>
        <path d="M53 27h14v13l-7 6-7-6Z" fill="#FFF1E2" stroke="#7A2A06" stroke-width="1.2"/><path d="M60 30.5c2.2 2.6 3 4.6 1.2 7-.6-1.4-1.6-2-2.6-2.4.4 2-1.4 3.4-2.6 2.2-.6-2.6 2.4-4 4-6.8Z" fill="#E2470E"/>
        <path d="M8 71c18-8 86-8 104 0 2 4-2 8-6 8-20-6-72-6-92 0-4 0-8-4-6-8Z" fill="url(#rbH)" stroke="#FFD2AA" stroke-opacity=".6" stroke-width="1.2"/>
        <rect x="29" y="80" width="62" height="30" rx="15" fill="url(#rbV)" stroke="#FFB27A" stroke-opacity=".85" stroke-width="1.6"/>
        <ellipse class="rb-cheek" cx="37" cy="101" rx="4" ry="2.2" fill="#FF7A5A" opacity=".45"/><ellipse class="rb-cheek" cx="83" cy="101" rx="4" ry="2.2" fill="#FF7A5A" opacity=".45"/>
        <g class="rb-eyes" filter="url(#rbGl)" fill="#FFD9A8"><rect class="rb-eye" x="43" y="87" width="9" height="12" rx="4.5"/><rect class="rb-eye" x="68" y="87" width="9" height="12" rx="4.5"/></g>
        <g class="rb-mouth" filter="url(#rbGl)" fill="#FFD9A8"><rect x="50.5" y="102.5" width="2.4" height="2.4" rx="1.2"/><rect x="54.7" y="102.5" width="2.4" height="2.4" rx="1.2"/><rect x="58.8" y="102.5" width="2.4" height="2.4" rx="1.2"/><rect x="62.9" y="102.5" width="2.4" height="2.4" rx="1.2"/><rect x="67.1" y="102.5" width="2.4" height="2.4" rx="1.2"/></g>
      </g></g>
    </g></svg><span class="ag-spark"><i></i><i></i><i></i><i></i></span><span class="rb-say" id="agBubble"></span></div>`;
  let fig = null, waveT = 0;
  /* ── 본체 v10: 동글동글한 AI 로봇(팔다리 없음) — 둥근 머리 · 달걀 몸통이 빛 고리 안에 둥실 떠 있다. 빛 · 그림자로 공처럼 도톰하게.
     뒤에는 PC 모니터 같은 유리 화면(대화 · 일정 · 문서)이 빛 선으로 이어지고, 아래에 빛기둥 · 받침 · 업무 흐름 아이콘 줄.
     상태는 .ag-fig 의 class 로만 바뀐다(transform · opacity 만 움직임) */
  function coreHTML() {
    const P = (cx, cy, r, a) => [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)];
    let ticks = '';
    for (let n = 0; n < 60; n++) { const a = n * 6 * Math.PI / 180, [x1, y1] = P(150, 168, 92, a), [x2, y2] = P(150, 168, n % 5 ? 89 : 85, a); ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }
    const IC = { mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 6.5 8.5 7 8.5-7"/>', doc: '<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>', fire: '<path d="M12 3c4 4.5 7 8.2 7 12a7 7 0 0 1-14 0c0-2.8 1.2-4.8 2.8-6.4 0 2.4 1.2 3.6 2.4 4-.4-4 0-7 1.8-9.6Z"/>',
      chk: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/>', ppl: '<circle cx="9" cy="9" r="3"/><circle cx="16.5" cy="10" r="2.5"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M14 14.5c3.5-.5 6.5 1.5 6.5 4.5"/>',
      gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>', ok: '<circle cx="12" cy="12" r="8.5"/><path d="m8 12 3 3 5-6"/>' };
    const ic = (x, y, k, s = .75) => `<g class="rb-ic" transform="translate(${(x - 12 * s).toFixed(1)} ${(y - 12 * s).toFixed(1)}) scale(${s})">${IC[k]}</g>`;
    const node = (x, y, k, d) => `<g class="rb-node" style="--d:${d}s"><circle class="rb-nglow" cx="${x}" cy="${y}" r="24"/><circle class="bt-nc" cx="${x}" cy="${y}" r="16"/>${ic(x, y, k)}</g>`;
    const bars = (x, y, w, n, gap = 8) => Array.from({ length: n }, (_, m) => `<rect x="${x}" y="${y + m * gap}" width="${(w * [1, .8, .92, .6, .85, .7][m % 6]).toFixed(1)}" height="3" rx="1.5"/>`).join('');
    const panel = (cls, x, y, w, h, inner, d) => `<g class="bt-pan ${cls}" style="--d:${d}s"><rect class="bt-pgW" x="${x}" y="${y}" width="${w}" height="${h}" rx="7"/><rect class="bt-pg" x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="url(#btGlass)"/><rect class="bt-pbar" x="${x}" y="${y}" width="${w}" height="10" rx="5"/><circle class="bt-pdot" cx="${x + 7}" cy="${y + 5}" r="2"/><g class="bt-ptx">${inner}</g></g>`;
    const flow = [['chk', 66], ['ppl', 122], ['gear', 178], ['ok', 234]];
    return `<div class="ag-fig ag-core ag-hb ag-rb ag-bt" aria-hidden="true"><svg viewBox="0 0 300 410">
      <defs>
        <radialGradient id="btHead" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#E9EFF7"/><stop offset=".8" stop-color="#AFBED3"/><stop offset="1" stop-color="#7C8CA6"/></radialGradient>
        <radialGradient id="btBody" cx="36%" cy="28%" r="80%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#E3EAF4"/><stop offset=".85" stop-color="#9FB0C8"/><stop offset="1" stop-color="#6F809C"/></radialGradient>
        <radialGradient id="btVis" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#22355C"/><stop offset=".7" stop-color="#0A1328"/><stop offset="1" stop-color="#03070F"/></radialGradient>
        <radialGradient id="btEye" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".4" stop-color="#A6F6FF"/><stop offset="1" stop-color="#22B4FF"/></radialGradient>
        <radialGradient id="btHub" cx="50%" cy="50%" r="50%"><stop offset=".55" stop-color="#2A7BFF" stop-opacity="0"/><stop offset=".9" stop-color="#3FA8FF" stop-opacity=".28"/><stop offset="1" stop-color="#3FA8FF" stop-opacity="0"/></radialGradient>
        <linearGradient id="btSw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8FE1FF" stop-opacity=".45"/><stop offset="1" stop-color="#8FE1FF" stop-opacity="0"/></linearGradient>
        <radialGradient id="btDn" cx="50%" cy="0%" r="100%"><stop offset="0" stop-color="#8FE1FF" stop-opacity=".75"/><stop offset=".5" stop-color="#2F8CFF" stop-opacity=".25"/><stop offset="1" stop-color="#2F8CFF" stop-opacity="0"/></radialGradient>
        <linearGradient id="btRg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E6FBFF"/><stop offset=".45" stop-color="#4F8BFF"/><stop offset="1" stop-color="#9A5BFF" stop-opacity=".25"/></linearGradient>
        <linearGradient id="btRg2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#8FE1FF"/><stop offset=".6" stop-color="#7A6BFF" stop-opacity=".7"/><stop offset="1" stop-color="#7A6BFF" stop-opacity=".1"/></linearGradient>
        <linearGradient id="btGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DCEBFF" stop-opacity=".42"/><stop offset=".5" stop-color="#5C86D6" stop-opacity=".28"/><stop offset="1" stop-color="#16326E" stop-opacity=".55"/></linearGradient>
        <radialGradient id="btSh" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        <linearGradient id="btBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FE1FF" stop-opacity=".0"/><stop offset=".3" stop-color="#8FE1FF" stop-opacity=".55"/><stop offset="1" stop-color="#4FB4FF" stop-opacity=".9"/></linearGradient></defs>
      <g class="rb-hubg">
        ${panel('pl1', 6, 16, 84, 58, `<rect class="bt-chat" x="14" y="32" width="46" height="9" rx="4.5"/><rect class="bt-chat me" x="38" y="46" width="44" height="9" rx="4.5"/><rect class="bt-chat" x="14" y="60" width="34" height="8" rx="4"/>`, 0)}
        ${panel('pr1', 210, 12, 86, 78, `${bars(218, 30, 22, 6)}<rect class="bt-tag a" x="246" y="29" width="42" height="6" rx="3"/><rect class="bt-tag b" x="252" y="45" width="34" height="6" rx="3"/><rect class="bt-tag" x="246" y="61" width="40" height="6" rx="3"/>`, .8)}
        <g transform="skewY(6)">${panel('pl2', 2, 200, 68, 104, `<rect class="bt-tag a" x="10" y="218" width="30" height="7" rx="3"/>${bars(10, 232, 50, 8)}`, 1.6)}</g>
        <g transform="skewY(-6)">${panel('pr2', 230, 236, 68, 104, `<rect class="bt-tag a" x="238" y="254" width="30" height="7" rx="3"/>${bars(238, 268, 50, 8)}`, 2.4)}</g>
        <path class="rb-wire" style="--d:0s" d="M150 76V44M150 44H90V60"/><path class="rb-wire" style="--d:.3s" d="M150 44H210V52"/>
        <path class="rb-wire" style="--d:.6s" d="M58 168H70M42 168H30V214"/><path class="rb-wire" style="--d:.9s" d="M242 168H230M258 168H270V214"/>
        <circle cx="150" cy="168" r="104" fill="url(#btHub)"/>
        <g class="ac-r1">${ticks}</g>
        <g class="bt-bloom"><circle class="b3" cx="150" cy="168" r="78"/><circle class="b2" cx="150" cy="168" r="78"/><circle class="b1" cx="150" cy="168" r="78"/></g><g class="bt-ring"><circle cx="150" cy="168" r="78"/></g><g class="bt-burst"><path style="--d:0.00s" d="M232.0 168.0L246.0 168.0"/><path style="--d:0.12s" d="M229.2 189.2L242.7 192.8"/><path style="--d:0.24s" d="M221.0 209.0L233.1 216.0"/><path style="--d:0.36s" d="M208.0 226.0L217.9 235.9"/><path style="--d:0.48s" d="M191.0 239.0L198.0 251.1"/><path style="--d:0.60s" d="M171.2 247.2L174.8 260.7"/><path style="--d:0.72s" d="M150.0 250.0L150.0 264.0"/><path style="--d:0.84s" d="M128.8 247.2L125.2 260.7"/><path style="--d:0.96s" d="M109.0 239.0L102.0 251.1"/><path style="--d:1.08s" d="M92.0 226.0L82.1 235.9"/><path style="--d:1.20s" d="M79.0 209.0L66.9 216.0"/><path style="--d:1.32s" d="M70.8 189.2L57.3 192.8"/><path style="--d:1.44s" d="M68.0 168.0L54.0 168.0"/><path style="--d:1.56s" d="M70.8 146.8L57.3 143.2"/><path style="--d:1.68s" d="M79.0 127.0L66.9 120.0"/><path style="--d:1.80s" d="M92.0 110.0L82.1 100.1"/><path style="--d:1.92s" d="M109.0 97.0L102.0 84.9"/><path style="--d:2.04s" d="M128.8 88.8L125.2 75.3"/><path style="--d:2.16s" d="M150.0 86.0L150.0 72.0"/><path style="--d:2.28s" d="M171.2 88.8L174.8 75.3"/><path style="--d:2.40s" d="M191.0 97.0L198.0 84.9"/><path style="--d:2.52s" d="M208.0 110.0L217.9 100.1"/><path style="--d:2.64s" d="M221.0 127.0L233.1 120.0"/><path style="--d:2.76s" d="M229.2 146.8L242.7 143.2"/></g>
        <g class="ac-r2"><circle cx="150" cy="168" r="70" pathLength="100" stroke-dasharray="22 5 10 5 26 8 6 18"/></g>
        <g class="bt-o1"><circle cx="150" cy="168" r="100" pathLength="100" stroke-dasharray="14 4 3 4 20 10 2 6 9 28"/></g>
        <g class="bt-o2"><circle cx="150" cy="168" r="84" pathLength="120" stroke-dasharray="1.2 2.8"/></g>
        <g class="bt-sweep"><path d="M150 168L150 90A78 78 0 0 1 205.2 112.8Z" fill="url(#btSw)"/></g>
        <g class="bt-orb o1 back" transform="rotate(-14 150 200)"><path d="M46 200A104 26 0 0 1 254 200"/><path class="cmt" pathLength="100" d="M46 200A104 26 0 0 1 254 200"/></g><g class="bt-orb o2 back" transform="rotate(16 150 178)"><path d="M58 178A92 22 0 0 1 242 178"/><path class="cmt" pathLength="100" d="M58 178A92 22 0 0 1 242 178"/></g>
        <g class="bt-bin">${[[16, 96, '1011'], [34, 120, '0110'], [266, 104, '1101'], [284, 128, '0010'], [24, 250, 'A7F3'], [276, 262, '3C9E']].map(([x, y, t], n) => `<text style="--d:${(n * .7).toFixed(1)}s" x="${x}" y="${y}">${t.split('').map((c, m) => `<tspan x="${x}" dy="${m ? 9 : 0}">${c}</tspan>`).join('')}</text>`).join('')}</g>
        ${node(150, 30, 'fire', 0)}${node(50, 168, 'mail', .4)}${node(250, 168, 'doc', .8)}
        <path class="bt-beam" d="M144 256h12l20 78h-52Z" fill="url(#btBeam)"/><path class="bt-laserW" d="M150 252V334"/><path class="bt-laser" d="M150 252V334"/><ellipse class="bt-flare" cx="150" cy="334" rx="30" ry="6"/><ellipse class="bt-flare s" cx="150" cy="334" rx="10" ry="3"/>
        <path class="bt-down" d="M70 334h160l34 44H36Z" fill="url(#btDn)"/>
        <g class="bt-rays">${[96, 118, 136, 150, 164, 182, 204].map((x, n) => `<path style="--d:${(n * .23).toFixed(2)}s" d="M${x} 338L${x + (x - 150) * .5} 372"/>`).join('')}</g>
        <g class="bt-ripple">${[0, 1, 2].map(n => `<ellipse style="--d:${n * .9}s" cx="150" cy="334" rx="40" ry="7"/>`).join('')}</g>
        <g class="bt-pt">${[[144, 0], [156, .5], [150, 1], [140, 1.4], [160, 1.9], [148, 2.3]].map(([x, d]) => `<rect style="--d:${d}s" x="${x}" y="326" width="2.4" height="5" rx="1"/>`).join('')}</g>
        <g class="bt-grid"><path d="M150 334L-120 410"/><path d="M150 334L-40 410"/><path d="M150 334L30 410"/><path d="M150 334L90 410"/><path d="M150 334L150 410"/><path d="M150 334L210 410"/><path d="M150 334L270 410"/><path d="M150 334L340 410"/><path d="M150 334L420 410"/></g><g class="bt-trace"><path style="--d:0s" d="M100 344L66 370"/><path style="--d:.3s" d="M128 348L122 370"/><path style="--d:.6s" d="M172 348L178 370"/><path style="--d:.9s" d="M200 344L234 370"/></g><g class="bt-padB"><ellipse class="b3" cx="150" cy="334" rx="66" ry="11"/><ellipse class="b2" cx="150" cy="334" rx="66" ry="11"/><ellipse class="b1" cx="150" cy="334" rx="66" ry="11"/><ellipse class="b2" cx="150" cy="334" rx="96" ry="16"/><ellipse class="b1 thin" cx="150" cy="334" rx="96" ry="16"/></g>
        <g class="mt-floor"><ellipse class="fl1" cx="150" cy="334" rx="96" ry="16"/><ellipse class="fl2" cx="150" cy="334" rx="66" ry="11"/><ellipse class="fl3" cx="150" cy="334" rx="38" ry="6.5"/></g>
        <g class="bt-flow">${flow.map(([k, x], n) => `${n ? `<path class="bt-arw" d="M${x - 40} 386h22m-5-4 5 4-5 4"/>` : ''}<g class="bt-fn${n === 3 ? ' hot' : ''}" style="--d:${n * .5}s"><circle cx="${x}" cy="386" r="16"/>${ic(x, 386, k, .72)}</g>`).join('')}</g>
      </g>
      <ellipse class="bt-shadow" cx="150" cy="258" rx="40" ry="7" fill="url(#btSh)"/>
      <g class="hb-all"><g class="bt-float">
        <g class="hb-torso">
          <path class="bt-side" d="M150 176c-30 0-46 16-46 38 0 22 20 38 46 38s46-16 46-38c0-22-16-38-46-38Z" transform="translate(2 4)"/>
          <path class="bt-shell" d="M150 176c-30 0-46 16-46 38 0 22 20 38 46 38s46-16 46-38c0-22-16-38-46-38Z" fill="url(#btBody)"/>
          <ellipse class="bt-pod" cx="104" cy="212" rx="10" ry="17" fill="url(#btBody)"/><ellipse class="bt-pod" cx="196" cy="212" rx="10" ry="17" fill="url(#btBody)"/>
          <path class="bt-rim" d="M108 222c4 16 20 26 42 26s38-10 42-26"/>
          <ellipse class="bt-refl" cx="150" cy="244" rx="32" ry="7"/><path class="bt-rimL" d="M112 198c-8 18-4 38 14 48"/><path class="bt-rimR" d="M188 198c8 18 4 38-14 48"/>
          <ellipse class="bt-hl" cx="132" cy="192" rx="12" ry="6" transform="rotate(-24 132 192)"/>
          <g class="ac-core"><circle class="bt-core" cx="150" cy="214" r="9"/><circle class="ac-glow" cx="150" cy="214" r="5"/></g>
          <g class="ac-ping"><circle cx="150" cy="214" r="16"/></g>
        </g>
        <g class="hb-head">
          <rect class="bt-side" x="96" y="88" width="108" height="92" rx="44" transform="translate(2 4)"/>
          <circle class="bt-ear" cx="96" cy="134" r="12" fill="url(#btBody)"/><circle class="bt-earL" cx="94" cy="134" r="6"/>
          <circle class="bt-ear" cx="204" cy="134" r="12" fill="url(#btBody)"/><circle class="bt-earL" cx="206" cy="134" r="6"/>
          <rect class="bt-shell" x="96" y="88" width="108" height="92" rx="44" fill="url(#btHead)"/>
          <rect class="bt-vis" x="108" y="104" width="84" height="56" rx="26" fill="url(#btVis)"/>
          <rect class="bt-visR" x="108" y="104" width="84" height="56" rx="26"/>
          <path class="bt-rimL" d="M108 98c-14 16-16 48-2 68"/><path class="bt-rimR" d="M192 98c14 16 16 48 2 68"/>
          <path class="bt-vshine" d="M118 116c6-6 14-8 24-8"/>
          <ellipse class="bt-hl" cx="122" cy="98" rx="14" ry="5" transform="rotate(-14 122 98)"/>
          <g class="hb-eyes"><g class="hb-eye"><rect class="bt-eglow" x="124" y="118" width="20" height="24" rx="10"/><rect x="128" y="122" width="12" height="16" rx="6" fill="url(#btEye)"/></g>
            <g class="hb-eye"><rect class="bt-eglow" x="156" y="118" width="20" height="24" rx="10"/><rect x="160" y="122" width="12" height="16" rx="6" fill="url(#btEye)"/></g></g>
          <g class="hb-mouth">${[0, 1, 2, 3, 4].map(n => `<rect style="--d:${[0, .1, .2, .05, .15][n]}s" x="${141 + n * 4}" y="147" width="2.4" height="2.4" rx="1.2"/>`).join('')}</g>
        </g>
      </g></g>
      <g class="bt-orb o1 front" transform="rotate(-14 150 200)"><path d="M254 200A104 26 0 0 1 46 200"/><path class="cmt" pathLength="100" d="M254 200A104 26 0 0 1 46 200"/></g><g class="bt-orb o2 front" transform="rotate(16 150 178)"><path d="M242 178A92 22 0 0 1 58 178"/><path class="cmt" pathLength="100" d="M242 178A92 22 0 0 1 58 178"/></g>
      <g class="bt-holo"><clipPath id="btClip"><rect x="90" y="84" width="120" height="176" rx="50"/></clipPath>
        <g clip-path="url(#btClip)"><g class="bt-lines">${Array.from({ length: 30 }, (_, n) => `<rect x="90" y="${84 + n * 6}" width="120" height="1.2"/>`).join('')}</g><rect class="bt-scan" x="90" y="84" width="120" height="14"/></g></g>
    </svg><span class="rb-say" id="agBubble"></span></div>`;
  }






  const pose = (c, ms) => { if (!fig) return; fig.classList.add(c); if (ms) { clearTimeout(pose[c]); pose[c] = setTimeout(() => fig.classList.remove(c), ms); } };
  function wave() { pose('wave', 2600); }
  /* 가만히 있을 때 가끔 하는 몸짓 — 한 바퀴 돌기 · 점프 · 만세 · 두리번 */
  const EMO = { spin: 1600, jump: 1300, cheer: 1800, peek: 2400, sit: 4000, dance: 3200, run: 2800, salute: 2400, flip: 1500, bounce: 1800 };
  let emoT = 0, emoLast = '';
  function emote(k) {
    if (!fig || fig.hidden || !panel || panel.hidden) return;
    if (!k) { if (/\b(speak|think|wave|emo-)/.test(fig.className) || document.hidden) return; const ks = Object.keys(EMO).filter(x => x !== emoLast); k = ks[Math.floor(Math.random() * ks.length)]; }
    emoLast = k; fig.classList.add('emo-' + k); setTimeout(() => fig.classList.remove('emo-' + k), EMO[k]);
  }
  function emoLoop() { clearTimeout(emoT); emoT = setTimeout(() => { emote(); emoLoop(); }, 2600 + Math.random() * 2400); }
  /* 눈이 손가락 · 마우스를 따라본다 */
  function look(e) { if (!fig || fig.hidden) return; const r = fig.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * .3, x = (e.touches ? e.touches[0].clientX : e.clientX) - cx, y = (e.touches ? e.touches[0].clientY : e.clientY) - cy, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 300);
    fig.style.setProperty('--ex', (x / d * 4 * k).toFixed(2) + 'px'); fig.style.setProperty('--ey', (y / d * 2.5 * k).toFixed(2) + 'px'); }
  function mount(slots, a) {
    api = a || {}; (Array.isArray(slots) ? slots : [slots]).filter(Boolean).forEach(slot => {
      slot.innerHTML = `<button class="ag-btn" aria-label="에이전트 ${NAME}와 대화하기" title="에이전트와 대화하기">${face('sm')}<b>에이전트</b><small>무엇이든 물어보세요</small></button>`;
      slot.querySelector('.ag-btn').onclick = open; });
  }

  /* ── 대화창 ── */
  function open() {
    if (panel) { panel.hidden = false; document.body.classList.add('ag-on'); emoLoop(); setTimeout(wave, 300); focusIn(); return; }
    panel = document.createElement('section'); panel.className = 'ag-full'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', '에이전트 대화');
    panel.innerHTML = `<div class="ag-bg" aria-hidden="true"><i class="ag-grid"></i><i class="ag-glow"></i><i class="ag-dust"></i><div class="ag-logo" aria-hidden="true"><img src="home-bg-warm.webp" alt=""></div></div>
      <header class="ag-top"><i class="ag-live"></i><div class="ag-who"><b>${NAME} <small>KKANG 에이전트</small></b><span id="agSt">무엇을 도와 드릴까요?</span></div>
        <button class="ag-ib" id="agHist" title="지난 대화 보기">${IC.hist}</button><button class="ag-ib" id="agVoice" title="소리로 대답 켜기 · 끄기">${speak ? IC.vol : IC.mute}</button><button class="ag-ib" id="agX" aria-label="닫기">${IC.x}</button></header>
      <div class="ag-chips ag-chips-top" id="agChips"></div>
      <div class="ag-scene"><div class="ag-figwrap" id="agFigWrap"><i class="ag-pad" aria-hidden="true"></i></div>
        <div class="ag-talk"><div class="ag-prev" id="agPrev"></div><div class="ag-you" id="agYou" hidden></div><div class="ag-say" id="agSay" aria-live="polite"></div></div></div>
      <div class="ag-bottom">
        <form class="ag-in" id="agForm"><button type="button" class="ag-mic" id="agMic" title="말로 묻기" hidden>${IC.mic}<span>말하기</span></button><input id="agQ" autocomplete="off" enterkeyhint="send" placeholder="깡이에게 물어보세요 — 예) 응급처치 교안 찾아줘"><button class="ag-ib send" aria-label="보내기">${IC.send}</button></form></div>
      <aside class="ag-hist" id="agHistBox" hidden><header><b>대화 기록</b><button class="ag-ib" id="agHistX" aria-label="기록 닫기">${IC.x}</button></header><div class="ag-log" id="agLog"></div></aside>`;
    document.body.appendChild(panel); document.body.classList.add('ag-on'); log = panel.querySelector('#agLog');
    const fw = document.createElement('div'); fw.innerHTML = coreHTML(); fig = fw.firstChild; panel.querySelector('#agFigWrap').appendChild(fig);
    fig.addEventListener('click', () => { wave(); talk('네, 부르셨어요?'); });
    addEventListener('pointermove', look, { passive: true }); addEventListener('touchstart', look, { passive: true });
    setTimeout(wave, 500); emoLoop();
    panel.querySelector('#agX').onclick = close;
    const hb = panel.querySelector('#agHistBox'); panel.querySelector('#agHist').onclick = () => { hb.hidden = !hb.hidden; log.scrollTop = log.scrollHeight; }; panel.querySelector('#agHistX').onclick = () => { hb.hidden = true; };
    panel.querySelector('#agVoice').onclick = e => { speak = !speak; try { localStorage.setItem('kkang:agent:voice', JSON.stringify(speak)); } catch (x) { } e.currentTarget.innerHTML = speak ? IC.vol : IC.mute; if (!speak && window.speechSynthesis) speechSynthesis.cancel(); };
    panel.querySelector('#agForm').onsubmit = e => { e.preventDefault(); const q = panel.querySelector('#agQ'); const t = q.value.trim(); if (!t) return; q.value = ''; ask(t); };
    document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !panel || panel.hidden) return; if (!hb.hidden) hb.hidden = true; else close(); });
    setupMic();
    const h = new Date().getHours(), hi = h < 6 ? '늦은 시간까지 수고 많으십니다' : h < 12 ? '좋은 아침입니다' : h < 18 ? '안녕하세요' : '오늘 하루도 수고 많으셨습니다';
    say(`${hi}. 저는 KKANG 에이전트 <b>${NAME}</b>예요.<br>이 앱의 기능 · 교안 · 일정 · 메모 · 사진을 찾아서 열어 드려요. 아래 단추를 누르거나 편하게 말씀해 주세요.`, chipsHome(), `${hi}. 저는 KKANG 에이전트 ${NAME}예요. 무엇을 도와 드릴까요?`);
    focusIn();
  }
  function close() { if (!panel) return; clearTimeout(emoT); panel.hidden = true; document.body.classList.remove('ag-on'); if (window.speechSynthesis) speechSynthesis.cancel(); stopMic(); }
  const focusIn = () => { if (matchMedia('(pointer: fine)').matches) setTimeout(() => panel.querySelector('#agQ').focus(), 80); };
  /* 기록에 한 줄 + (내 말이면) 무대 위에 '나:' 로 보여 줌 */
  function bubble(html, me) {
    const d = document.createElement('div'); d.className = 'ag-m ' + (me ? 'me' : 'ai'); d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight;
    if (me) { const y = panel.querySelector('#agYou'), st = panel.querySelector('#agSay');
      /* 바로 앞 대화 한 쌍을 위로 올려 남겨 둔다(지금 대화 + 앞 대화 = 최근 2개) */
      if (st.textContent.trim()) { const pv = panel.querySelector('#agPrev'), pr = document.createElement('div'); pr.className = 'ag-pair';
        if (!y.hidden) { const a = document.createElement('div'); a.className = 'ag-you'; a.innerHTML = y.innerHTML; pr.appendChild(a); }
        const b = document.createElement('div'); b.className = 'ag-say'; while (st.firstChild) b.appendChild(st.firstChild); pr.appendChild(b);
        pv.innerHTML = ''; pv.appendChild(pr); panel.classList.add('has-prev'); }
      y.hidden = false; y.innerHTML = `<small>나</small>${html}`; y.classList.remove('in'); void y.offsetWidth; y.classList.add('in'); }
    return d;
  }
  function chips(list) { const c = panel.querySelector('#agChips'); c.innerHTML = (list || []).map((x, i) => `<button class="ag-chip" data-i="${i}">${E(x.t)}</button>`).join(''); c.querySelectorAll('.ag-chip').forEach(b => { b.onclick = () => { const x = list[+b.dataset.i]; if (x.q) ask(x.q); else if (x.go) run(x); }; }); }
  const bind = (el, acts) => el.querySelectorAll('[data-act]').forEach(b => { const x = (acts || [])[+b.dataset.act]; if (x) b.onclick = () => run(x); });
  function say(html, ch, voice) {
    const st = panel.querySelector('#agSay'); fig.classList.add('think'); st.classList.remove('in'); st.innerHTML = '<span class="ag-dots"><i></i><i></i><i></i></span>';
    const d = document.createElement('div'); d.className = 'ag-m ai';
    setTimeout(() => { fig.classList.remove('think'); d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; bind(d, d._acts);
      st.innerHTML = html; bind(st, d._acts); st.scrollTop = 0; void st.offsetWidth; st.classList.add('in'); chips(ch); talk(voice || st.textContent); }, 520);
    return d;
  }
  /* 대답 + 누를 수 있는 단추 */
  function answer(text, acts, ch, voice) {
    const d = say(`${text}${acts && acts.length ? `<div class="ag-acts">${acts.map((a, i) => `<button class="ag-act${a.pri ? ' pri' : ''}" data-act="${i}">${E(a.t)}</button>`).join('')}</div>` : ''}`, ch || chipsHome(), voice);
    d._acts = acts || [];
  }
  function talk(t) {
    const f = fig; if (!speak || !window.speechSynthesis || !t) { f.classList.add('speak'); clearTimeout(talk.t); talk.t = setTimeout(() => f.classList.remove('speak'), Math.min(4200, 900 + String(t || '').length * 45)); return; }
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(String(t).replace(/[▶›·—]/g, ' ').slice(0, 220)); u.lang = 'ko-KR'; u.rate = 1.05; u.pitch = 1.05;
    const v = speechSynthesis.getVoices().find(x => /^ko/i.test(x.lang)); if (v) u.voice = v;
    u.onstart = () => f.classList.add('speak'); u.onend = u.onerror = () => f.classList.remove('speak'); speechSynthesis.speak(u);
  }
  function run(x) {
    if (x.href) { if (x.deck && api.done) api.done(); location.href = x.href; return; }
    if (x.go) { close(); setTimeout(() => x.go(), 120); }
  }
  /* 말로 묻기 */
  function setupMic() {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition, b = panel.querySelector('#agMic'); if (!R) return; b.hidden = false;
    b.onclick = () => { if (listening) return stopMic(); try { rec = new R(); rec.lang = 'ko-KR'; rec.interimResults = true; rec.maxAlternatives = 1; } catch (e) { return; }
      const q = panel.querySelector('#agQ'); listening = true; b.classList.add('on'); panel.querySelector('#agSt').textContent = '듣고 있어요… 말씀하세요'; if (window.speechSynthesis) speechSynthesis.cancel();
      rec.onresult = e => { let t = ''; for (const r of e.results) t += r[0].transcript; q.value = t; if (e.results[e.results.length - 1].isFinal) { stopMic(); const v = q.value.trim(); q.value = ''; if (v) ask(v); } };
      rec.onerror = e => { stopMic(); if (e.error === 'not-allowed') bubble('마이크를 쓸 수 있게 허용해 주세요. (주소창 옆 자물쇠 → 마이크 → 허용)'); };
      rec.onend = () => stopMic(); try { rec.start(); } catch (e) { stopMic(); } };
  }
  function stopMic() { listening = false; if (rec) { try { rec.stop(); } catch (e) { } rec = null; } if (panel) { panel.querySelector('#agMic').classList.remove('on'); panel.querySelector('#agSt').textContent = '무엇을 도와 드릴까요?'; } }

  /* ── 알아듣기 ── */
  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, '');
  const has = (t, ...w) => w.some(x => t.includes(x));
  const FILL = /(을|를|이|가|은|는|좀|에서|으로|로|에|의|도|만)?(찾아\s*줘|찾아\s*주세요|찾아|찾기|검색해?\s*줘?|검색|열어\s*줘|열어\s*주세요|열어|열기|보여\s*줘|보여\s*주세요|보여|보기|알려\s*줘|알려|어디\s*(있어|야|있나요|에\s*있어)?|있어\??|있나\??|뭐\s*있어|줘|주세요|해\s*줘|할래|하고\s*싶어|싶어)\s*[?？!.]*\s*$/;
  const term = q => { let t = q.trim(); for (let i = 0; i < 4; i++) t = t.replace(FILL, '').trim(); return t.replace(/^(나의|우리)\s*|^(내|제)\s+/, '').replace(/\s*(교안|자료|문서|메모|일정|사진|폴더)\s*$/, '').trim(); };
  const FEATURES = [
    { k: ['사진', '앨범', '포토', '사진첩'], t: '사진첩', d: '휴대폰에서 사진을 올리면 다른 기기에서도 보고 내려받을 수 있어요.', a: [{ t: '사진첩 열기', href: 'photos.html', pri: 1 }] },
    { k: ['일정', '스케줄', '약속', '캘린더', '달력'], t: '스케줄', d: '달력에 일정을 넣고 날짜별로 볼 수 있어요.', a: [{ t: '스케줄 열기', href: 'schedule.html', pri: 1 }] },
    { k: ['메모', '수첩', '업무수첩', '노트', '기록'], t: '업무수첩', d: '메모를 적으면 저절로 저장되고, 고정 · 태그 · 찾기가 돼요.', a: [{ t: '업무수첩 열기', href: 'notes.html', pri: 1 }] },
    { k: ['개인실적', '내실적', '실적기록', '실적입력', '실적'], t: '개인 실적', d: '강의 · 훈련 · 공문 · 회의 실적을 적으면 해마다 합계를 내고 엑셀로 받을 수 있어요.', a: [{ t: '개인 실적 열기', href: 'perf.html', pri: 1 }] },
    { k: ['자산', '재산', '순자산', '예금', '대출', '가계'], t: '개인 자산', d: '예금 · 투자 · 부동산 · 대출을 적으면 순자산을 계산해요. 이 기기에만 저장돼요.', a: [{ t: '개인 자산 열기', href: 'assets.html', pri: 1 }] },
    { k: ['기기점검', '점검', '화면점검', '소리점검', '마이크점검', '스피커'], t: '이 기기 점검', d: '발표 전에 화면 · 소리 · 연결이 잘 되는지 확인해요.', a: [{ t: '기기 점검 열기', href: 'device.html', pri: 1 }] },
    { k: ['새교안', '교안만들', '교안새로', '새로만들', '빈교안'], t: '새 교안', d: '빈 교안을 만들어 편집 화면으로 가요. 내용까지 채우려면 Claude 에게 "○○ 교안 만들어 줘"라고 하시면 돼요.', a: [{ t: '새 교안 만들기', go: () => api.newDeck && api.newDeck(), pri: 1 }] },
    { k: ['교안목록', '전체교안', '모든교안', '교안관리', 'ppt', '피피티', 'kkangppt'], t: '교안 목록', d: '모든 교안을 폴더별로 보고, 옮기기 · 복제 · 내보내기를 할 수 있어요.', a: [{ t: '교육훈련 폴더', go: () => api.sec && api.sec('교육훈련'), pri: 1 }, { t: '교안 목록 화면', go: () => api.list && api.list() }] },
    { k: ['비밀번호', '암호', '패스워드'], t: '관리자 비밀번호', d: '설정에서 관리자 비밀번호를 정하거나 바꿀 수 있어요.', a: [{ t: '설정 열기', go: () => api.settings && api.settings(), pri: 1 }] },
    { k: ['github', '깃허브', '토큰', '연결'], t: 'GitHub 연결', d: '교안 저장 · 사진 올리기에 쓰는 연결이에요. 설정 → GitHub 연결에서 넣어요.', a: [{ t: '설정 열기', go: () => api.settings && api.settings(), pri: 1 }] },
    { k: ['로그아웃', '나가기'], t: '로그아웃', d: '다른 사람과 같이 쓰는 컴퓨터에서는 다 쓰고 꼭 로그아웃하세요.', a: [{ t: '설정 열기', go: () => api.settings && api.settings(), pri: 1 }] },
    { k: ['설치', '앱설치', '바탕화면', '홈화면'], t: '앱 설치', d: '바탕화면 · 홈 화면에 KKANG 을 앱처럼 깔 수 있어요.', a: [{ t: '설정 열기', go: () => api.settings && api.settings(), pri: 1 }] },
    { k: ['게스트', '손님', '공유'], t: '게스트 보기', d: '처음 화면에서 [게스트로 보기]를 고르면 공유한 교안만 보여요.', a: [{ t: '처음 화면으로', go: () => api.first && api.first(), pri: 1 }] },
    { k: ['대시보드', '한눈에', '오늘할일'], t: '대시보드', d: '오늘 일정 · 이어서 발표 · 최근 메모 · 방금 전 확인한 일을 한눈에 봐요.', a: [{ t: '대시보드 열기', go: () => api.sec && api.sec('대시보드'), pri: 1 }] },
    { k: ['파일보관함', '파일 보관함', '한글파일', '한글 파일', 'hwp', '파일올리', '파일 올리', '파일 넣', '첨부', 'pdf', '엑셀파일'], t: '파일 보관함', d: '한글 · PDF · 엑셀 같은 파일을 비공개 저장소에 두고 어느 기기에서나 내려받아요. 컴퓨터에서는 폴더 화면에 파일을 끌어다 놓으면 바로 올라가요.', a: [{ t: '파일 보관함 열기', href: 'files.html', pri: 1 }] },
    { k: ['설정'], t: '설정', d: '기기 점검 · GitHub 연결 · 비밀번호 · 앱 설치 · 로그아웃이 모여 있어요.', a: [{ t: '설정 열기', go: () => api.settings && api.settings(), pri: 1 }] },
  ];
  const secs = () => (typeof KKF !== 'undefined' ? KKF.SECTIONS : []);
  const chipsHome = () => [{ t: '무엇을 할 수 있어?', q: '도움말' }, { t: '오늘 일정', q: '오늘 일정 알려줘' }, { t: '방금 전에 한 일', q: '방금 전에 뭐 했어' }, { t: '교안 찾기', q: '교안 찾기' }, { t: '사진 올리기', q: '사진 올리기' }, { t: '폴더 둘러보기', q: '폴더 목록' }];

  async function ask(q) {
    bubble(E(q), true); const t = norm(q);
    try { await reply(q, t); } catch (e) { answer('죄송해요, 찾다가 문제가 생겼어요. 다시 한 번 말씀해 주세요.'); }
  }
  async function reply(q, t) {
    if (/^(안녕|하이|hi|hello|반가)/.test(t)) return answer(`안녕하세요! 저는 ${NAME}예요. 기능을 찾거나, 교안 · 일정 · 메모 · 사진을 찾아 열어 드릴게요.`);
    if (has(t, '고마', '감사', '땡큐', 'thank')) return answer('천만에요. 언제든 불러 주세요! 🙂');
    if (has(t, '도움', '뭐할수', '무엇을할수', '뭘할수', '기능', '할수있', '사용법', '어떻게써', '메뉴')) return help();
    if (has(t, '너는누구', '넌누구', '누구야', '이름', 'ai', '인공지능')) return answer(`저는 KKANG 에이전트 <b>${NAME}</b>예요. 첫 화면 배경의 소방 심벌로 만든 길잡이고, 이 앱 안의 기능과 자료를 찾아 드려요.<br><small>진짜 AI(인터넷 언어 모델)는 아니라서, 앱 밖의 질문에는 답하지 못해요.</small>`);
    if (has(t, '몇시', '시간', '지금시각')) { const d = new Date(); return answer(`지금은 <b>${d.getHours()}시 ${d.getMinutes()}분</b>이에요.`); }
    if (has(t, '날짜', '며칠', '몇일', '무슨요일', '요일')) { const d = new Date(); return answer(`오늘은 <b>${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일</b>이에요.`); }
    if (has(t, '날씨', '기온', '비와', '눈와', '추워', '더워')) { const w = document.getElementById('stWx'); const s = w ? w.textContent.replace(/\s+/g, ' ').trim() : ''; return answer(s ? `인천 날씨예요: <b>${E(s)}</b>` : '날씨를 아직 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); }
    if (has(t, '방금', '아까', '지난번', '지난접속', '최근에뭐', '뭐했', '했던일', '한일', '활동')) return recent();
    if (has(t, '일정', '스케줄', '약속') && has(t, '오늘', '내일', '이번주', '다음', '다가오', '알려', '뭐', '있어', '확인')) return schedule(t);
    if (has(t, '폴더목록', '폴더뭐', '폴더보여', '폴더둘러', '전체폴더', '원판')) return folderList();
    if (has(t, '교안찾', '교안검색') && term(q).replace(/교안/g, '').length < 1) return answer('어떤 교안을 찾을까요? 제목의 한 부분을 말씀해 주세요.<br><small>예) "응급처치 교안 찾아줘", "지휘 교안"</small>', [], [{ t: '응급처치', q: '응급처치 교안 찾아줘' }, { t: '소방안전', q: '소방안전 교안 찾아줘' }, { t: '정책제안', q: '정책제안 폴더 열어줘' }]);
    /* 사진 폴더 */
    if (has(t, '사진') && (has(t, '올리', '업로드') || term(q) === '사진')) return answer('사진첩에서 <b>[사진 올리기]</b>를 누르고 사진을 고르면 돼요. 올린 사진은 다른 기기에서도 보이고 내려받을 수 있어요.<br><small>올리는 기기에는 GitHub 연결이 필요해요. 얼굴 · 개인정보가 담긴 사진은 올리지 마세요.</small>', [{ t: '사진첩 열기', href: 'photos.html', pri: 1 }, { t: '지휘역량강화센터 사진', href: 'photos.html#' + encodeURIComponent('소방학교 지휘역량강화센터') }]);
    /* 폴더 이름 (세부 폴더 포함) */
    const sec = matchSection(t);
    if (sec) return openSection(sec.s, sec.sub);
    /* 기능 */
    const f = FEATURES.map(x => ({ x, s: x.k.reduce((v, k) => v + (t.includes(norm(k)) ? norm(k).length : 0), 0) })).sort((a, b) => b.s - a.s)[0];
    const wantFind = /찾|검색|어디/.test(q);
    if (f && f.s >= 2 && !(wantFind && term(q).length > 2 && !f.x.k.some(k => norm(term(q)) === norm(k)))) return answer(`<b>${E(f.x.t)}</b> — ${E(f.x.d)}`, f.x.a);
    /* 그 밖: 자료에서 찾기 */
    return search(term(q) || q);
  }
  function help() {
    answer(`이런 걸 할 수 있어요.<ul class="ag-ul"><li><b>폴더 열기</b> — "업무보고 열어줘", "정책제안 폴더"</li><li><b>교안 찾기</b> — "응급처치 교안 찾아줘"</li><li><b>일정 · 메모</b> — "오늘 일정", "회의 메모 찾아줘"</li><li><b>방금 한 일</b> — "아까 뭐 했어?"</li><li><b>기능 찾기</b> — "사진 올리기", "비밀번호 바꾸기", "실적 입력", "자산"</li><li><b>그 밖</b> — 시간 · 날짜 · 인천 날씨</li></ul><small>🎤 단추를 누르면 말로 물어볼 수 있어요.</small>`, [], chipsHome(), '폴더 열기, 교안 찾기, 일정과 메모 확인, 방금 한 일, 기능 찾기를 도와 드려요.');
  }
  function recent() {
    const L = typeof KKLOG !== 'undefined' ? KKLOG : null, ses = L ? L.sessions() : []; if (!ses.length) return answer('아직 이 기기에 남은 기록이 없어요. 폴더를 열거나 교안 · 일정 · 사진을 다루면 기억해 둘게요.');
    const live = Date.now() - ses[0].to < L.GAP, s = live && ses[1] ? ses[1] : ses[0], hm = x => { const d = new Date(x); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
    const d = new Date(s.from), same = ymd(d) === ymd(new Date()), when = same ? '오늘' : `${d.getMonth() + 1}월 ${d.getDate()}일`;
    const acts = s.items.slice(0, 5).filter(e => e.h).map(e => ({ t: e.x.length > 22 ? e.x.slice(0, 21) + '…' : e.x, ...(e.h.indexOf('#sec=') === 0 ? { go: () => { const [a, b] = e.h.slice(5).split('|').map(decodeURIComponent); api.sec && api.sec(a, b); } } : { href: e.h, deck: /^(play|studio)/.test(e.h) }) }));
    answer(`${live && ses[1] ? '지난 접속' : '이번 접속'}(${when} ${hm(s.from)}~${hm(s.to)})에 이런 일을 하셨어요.<ul class="ag-ul">${s.items.slice(0, 6).map(e => `<li><time>${hm(e.t)}</time> ${E(e.x)}</li>`).join('')}</ul>${s.items.length > 6 ? `<small>… 그 밖에 ${s.items.length - 6}건</small>` : ''}`, acts, null, `${when} ${s.items.length}가지 일을 하셨어요. 마지막은 ${s.items[0].x} 이에요.`);
  }
  function schedule(t) {
    const all = arr('kkang:schedule'), td = new Date(), key = has(t, '내일') ? ymd(new Date(td.getTime() + 864e5)) : ymd(td);
    if (has(t, '이번주', '다음', '다가오', '앞으로')) { const up = all.filter(x => x.date >= ymd(td)).sort((a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''))).slice(0, 6);
      return answer(up.length ? `다가오는 일정이에요.<ul class="ag-ul">${up.map(x => `<li><time>${+x.date.slice(5, 7)}.${+x.date.slice(8)}</time> ${x.start ? E(x.start) + ' ' : ''}${E(x.title)}</li>`).join('')}</ul>` : '다가오는 일정이 없어요.', [{ t: '스케줄 열기', href: 'schedule.html', pri: 1 }]); }
    const l = all.filter(x => x.date === key).sort((a, b) => (a.start || '').localeCompare(b.start || '')), w = key === ymd(td) ? '오늘' : '내일';
    answer(l.length ? `${w} 일정은 <b>${l.length}건</b>이에요.<ul class="ag-ul">${l.map(x => `<li><time>${x.start ? E(x.start) : '종일'}</time> ${E(x.title)}${x.place ? ' · ' + E(x.place) : ''}</li>`).join('')}</ul>` : `${w}은 일정이 없어요.`, [{ t: '스케줄 열기', href: 'schedule.html', pri: 1 }, { t: '일정 넣기', href: 'schedule.html' }], null, l.length ? `${w} 일정은 ${l.length}건이에요. ${l.map(x => x.title).slice(0, 2).join(', ')}` : `${w}은 일정이 없어요.`);
  }
  function folderList() {
    const s = secs(); answer(`원판에는 폴더가 ${s.length}개 있어요. 누르면 열어 드릴게요.`, s.map(x => ({ t: x.n, go: () => api.sec && api.sec(x.n) })), [{ t: '정책제안', q: '정책제안 열어줘' }, { t: '업무 인수인계', q: '업무 인수인계 열어줘' }, { t: '사진첩', q: '사진첩 열어줘' }], `폴더가 ${s.length}개 있어요.`);
  }
  function matchSection(t) {
    let best = null; const tt = norm(term(t)) || t;
    secs().forEach(s => { const n = norm(s.n.replace(/\(.*\)/, '')), full = norm(s.n);
      if (tt === n || tt === full || t.includes(full) || (n.length >= 3 && t.includes(n))) { const sc = n.length + (tt === n || tt === full ? 10 : 0); if (!best || sc > best.sc) best = { s, sc }; }
      (s.subs || []).forEach(x => { const m = norm(x.n); if (m.length >= 3 && (tt === m || t.includes(m))) { const sc = m.length + 5 + (tt === m ? 10 : 0); if (!best || sc > best.sc) best = { s, sub: x.n, sc }; } }); });
    /* 기능 낱말(사진 올리기 · 실적 입력 등)은 기능 쪽으로 */
    if (best && !best.sub && /올리|입력|넣기|바꾸|만들/.test(t)) return null;
    return best;
  }
  function openSection(s, sub) {
    if (s.kind === 'photo') return answer(`<b>사진첩${sub ? ' › ' + E(sub) : ''}</b>을 열까요?`, [{ t: '열기', href: 'photos.html' + (sub ? '#' + encodeURIComponent(sub) : ''), pri: 1 }]);
    answer(`<b>${E(s.n)}${sub ? ' › ' + E(sub) : ''}</b> 폴더예요. ${E(s.d || '')}`, [{ t: '열기', go: () => api.sec && api.sec(s.n, sub), pri: 1 }].concat(sub ? [] : (s.subs || []).slice(0, 4).map(x => ({ t: x.n, go: () => api.sec && api.sec(s.n, x.n) }))), null, `${s.n}${sub ? ' ' + sub : ''} 폴더예요. 열기를 누르세요.`);
  }
  /* ── 전체 찾기: 낱말을 나눠서 모든 폴더의 교안 제목 · 부제 · 본문, 메모 · 일정 · 실적 · 사진에서 찾는다 ── */
  const JOSA = /(에서는|에서|으로|에게|한테|까지|부터|이랑|하고|이나|은|는|이|가|을|를|에|의|도|로|와|과|랑|좀)$/;
  const SKIP = new Set(['관련', '관한', '대한', '내용', '정보', '자료', '것', '거', '좀', '그', '어디', '어디에', '있는', '있어', '알려', '보여', '추천', '목록', '전부', '모두', '전체', '찾기', '검색']);
  function words(w) {
    const out = []; String(w || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).forEach(x => {
      if (!x || SKIP.has(x)) return; let y = x; if (y.length >= 3 && JOSA.test(y)) y = y.replace(JOSA, ''); if (!y || SKIP.has(y)) return;
      const v = [y]; if (y.length >= 3) v.push(y.slice(0, -1)); /* 제주도 → 제주 */ out.push(v); });
    return out;
  }
  const flat = (o, a) => { if (o == null) return a; if (typeof o === 'string') { if (!/^(data:|https?:|media\/|#|[\w.-]+\.(jpe?g|png|webp|gif|svg|mp4))/i.test(o)) a.push(o); } else if (Array.isArray(o)) o.forEach(x => flat(x, a)); else if (typeof o === 'object') for (const k in o) { if (!/^(id|img|image|src|bg|theme|layout|type|kind|color|icon|pos|fit)$/i.test(k)) flat(o[k], a); } return a; };
  let BODY = null, bodyAt = 0;
  async function bodies(list) {
    if (BODY && Date.now() - bodyAt < 10 * 60e3 && list.every(x => BODY.has(x.id))) return BODY;
    const m = BODY && Date.now() - bodyAt < 10 * 60e3 ? BODY : new Map();
    await Promise.all(list.filter(x => !m.has(x.id)).map(async x => { try { const d = await TSStore.load(x.id); m.set(x.id, d && !d.locked ? flat(d.slides || [], []).join(' \n ').replace(/<[^>]+>/g, ' ') : ''); } catch (e) { m.set(x.id, ''); } }));
    BODY = m; bodyAt = Date.now(); return m;
  }
  async function photoItems() { if (typeof KKFiles === 'undefined' || (await KKFiles.state()) !== 'ok') return []; const j = await KKFiles.readJson('photos/index.json'); return (j && j.items) || []; }
  /* 낱말별로 맞는지 — 몇 개 맞았는지 · 어디서 맞았는지 */
  function score(ws, fields) {
    let got = 0, pts = 0, where = '', snip = '';
    ws.forEach(v => { let best = 0;
      fields.forEach(([txt, wt, lab]) => { if (!txt) return; const n = norm(txt); const hitv = v.find(x => n.includes(norm(x))); if (hitv && wt > best) { best = wt; if (!where || wt > 1) where = lab;
          if (lab === '본문' && !snip) { const raw = String(txt), at = raw.toLowerCase().indexOf(hitv); if (at >= 0) snip = (at > 18 ? '…' : '') + raw.slice(Math.max(0, at - 18), at + hitv.length + 26).replace(/\s+/g, ' ').trim() + '…'; } } });
      if (best) { got++; pts += best; } });
    return { got, pts, where, snip };
  }
  async function search(w) {
    const ws = words(w); if (!ws.length) return answer('잘 알아듣지 못했어요. 찾고 싶은 낱말을 말씀해 주세요.<br><small>예) "제주 맛집", "응급처치", "회의 메모"</small>', [], chipsHome());
    const st = panel.querySelector('#agSt'); if (st) st.textContent = '모든 폴더에서 찾는 중…'; fig.classList.add('think');
    let decks = []; try { decks = typeof TSStore !== 'undefined' ? await TSStore.list() : []; } catch (e) { }
    const A = typeof TSAccess !== 'undefined' ? TSAccess : null; if (A && A.isGuest) decks = decks.filter(x => x.where === 'repo' && A.guestCan(x.folder));
    const fileItems = async () => { if (typeof KKFiles === 'undefined' || (await KKFiles.state()) !== 'ok') return []; try { return (KKFiles.cached() || await KKFiles.readIndex()).items; } catch (e) { return []; } };
    const [B, PH, FI] = await Promise.all([bodies(decks).catch(() => new Map()), photoItems(), fileItems()]);
    if (st) st.textContent = '무엇을 도와 드릴까요?';
    const pick = (list, f, max) => { const r = list.map(x => ({ x, ...score(ws, f(x)) })).filter(r => r.got); const top = r.reduce((m, y) => Math.max(m, y.got), 0); return r.filter(y => y.got === top || y.got >= 2).sort((a, b) => b.got - a.got || b.pts - a.pts).slice(0, max); };
    const D = pick(decks, x => [[x.title, 4, '제목'], [x.subtitle, 3, '부제'], [x.folder, 2, '폴더'], [x.audience, 2, '대상'], [B.get(x.id), 1, '본문']], 6);
    const N = pick(arr('kkang:notes'), x => [[x.title, 3, '제목'], [x.tag, 2, '태그'], [x.body, 1, '본문']], 4);
    const S = pick(arr('kkang:schedule'), x => [[x.title, 3, '제목'], [x.place, 2, '장소'], [x.memo, 1, '메모']], 4);
    const P = pick(arr('kkang:perf'), x => [[x.title, 3, '제목'], [x.memo, 1, '메모']], 3);
    const F = pick(PH, x => [[x.name, 2, '이름'], [x.folder, 2, '폴더']], 4);
    const G = pick(FI, x => [[x.name, 3, '이름'], [x.folder, 2, '폴더']], 6);
    /* 결과 중 가장 많이 맞은 것만 남김(예: '제주'+'맛집' 둘 다 맞은 것이 있으면 하나만 맞은 것은 뺌) */
    const top = Math.max(0, ...[D, N, S, P, F, G].map(l => l.reduce((m, y) => Math.max(m, y.got), 0)));
    const keep = l => top >= 2 ? l.filter(y => y.got === top) : l;
    const [d2, n2, s2, p2_, f2, g2] = [D, N, S, P, F, G].map(keep), n = d2.length + n2.length + s2.length + p2_.length + f2.length + g2.length;
    const label = ws.map(v => v[0]).join(' · ');
    if (!n) return answer(`「${E(label)}」(으)로는 모든 폴더의 교안(본문 포함) · 메모 · 일정 · 실적 · 사진 · 파일에서 찾지 못했어요.<br><small>다른 낱말로 말씀해 주시거나, 아래에서 골라 보세요.</small>`, [], chipsHome(), `${label}로는 찾지 못했어요.`);
    const acts = [];
    const part = (title, list, f) => list.length ? `<p class="ag-h">${title} ${list.length}</p><ul class="ag-ul">${list.map(f).join('')}</ul>` : '';
    const html = `「${E(label)}」(으)로 모든 폴더에서 <b>${n}건</b> 찾았어요.`
      + part('교안', d2, r => { const x = r.x, i = acts.push({ t: x.title, href: 'play.html?deck=' + encodeURIComponent(x.id), deck: 1 }) - 1; return `<li><button class="ag-link" data-act="${i}">${E(x.title)}</button><small> · ${E(x.folder || '폴더 없음')}${r.where && r.where !== '제목' ? ` · ${E(r.where)}에서` : ''}</small>${r.snip ? `<br><small class="ag-snip">“${E(r.snip)}”</small>` : ''}</li>`; })
      + part('메모', n2, r => `<li>${E(r.x.title || '(제목 없음)')}</li>`)
      + part('일정', s2, r => `<li><time>${E((r.x.date || '').slice(5).replace('-', '.'))}</time> ${E(r.x.title)}</li>`)
      + part('개인 실적', p2_, r => `<li><time>${E((r.x.date || '').slice(5).replace('-', '.'))}</time> ${E(r.x.title)}</li>`)
      + part('파일', g2, r => { const i = acts.push({ t: r.x.name, href: 'files.html#' + encodeURIComponent(r.x.folder || ''), deck: 1 }) - 1; return `<li><button class="ag-link" data-act="${i}">${E(r.x.name)}</button><small> · ${E((r.x.folder || '폴더 없음').split(' / ').join(' › '))} · 파일 보관함</small></li>`; })
      + part('사진', f2, r => `<li>${E(r.x.name || r.x.id)}<small> · ${E(r.x.folder || '사진첩')}</small></li>`);
    if (n2.length) acts.push({ t: '업무수첩 열기', href: 'notes.html' }); if (s2.length) acts.push({ t: '스케줄 열기', href: 'schedule.html' }); if (p2_.length) acts.push({ t: '개인 실적 열기', href: 'perf.html' }); if (f2.length) acts.push({ t: '사진첩 열기', href: 'photos.html' + (f2[0].x.folder ? '#' + encodeURIComponent(f2[0].x.folder) : '') });
    const first = d2[0] ? `가장 잘 맞는 건 ${d2[0].x.title} 이에요.` : '';
    const dd = say(html + `<div class="ag-acts">${acts.map((a, i) => a.deck ? '' : `<button class="ag-act" data-act="${i}">${E(a.t)}</button>`).join('')}</div>`, chipsHome(), `${n}건 찾았어요. ${first}`);
    dd._acts = acts;
  }
  return { mount, open, emote };
})();
