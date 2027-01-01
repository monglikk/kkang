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
  let fig = null, waveT = 0, three = null, theme = 'fire';
  /* ── 본체 v11: 은빛 AI 로봇이 투명한 홀로그램 화면(올라가는 그래프 · 막대 · 확인 표시 · 톱니)을 가리킨다. 밝은 배경 · 빛나는 수평선.
     마디: 목(104,182) · 어깨(62|146,200) · 팔꿈치(…,228) · 엉덩이(86|122,272) · 무릎(…,294). 상태는 .ag-fig 의 class 로만 바뀐다(transform · opacity 만 움직임) */
  function coreHTML() {
    const M = 'fill="url(#svM)"', D = 'class="sv-side"';
    const part = (tag, a, dx = 2.5, dy = 3.5, g = M) => `<${tag} ${D} ${a} transform="translate(${dx} ${dy})"/><${tag} class="sv-face" ${a} ${g}/>`;
    const arm = (s, sx, up, fore) => `<g class="hb-arm${s}"><g class="hb-tilt" transform="rotate(${up} ${sx} 200)">
        ${part('rect', `x="${sx - 11}" y="192" width="22" height="42" rx="11"`)}<circle class="sv-joint" cx="${sx}" cy="200" r="7"/>
        <g class="hb-fore${s}"><g class="hb-tilt" transform="rotate(${fore} ${sx} 228)">${part('rect', `x="${sx - 10}" y="224" width="20" height="34" rx="10"`)}<rect class="sv-band" x="${sx - 10}" y="244" width="20" height="5" rx="2"/>
          ${part('circle', `cx="${sx}" cy="266" r="12"`, 2, 3)}<circle class="sv-fing" cx="${sx + 9}" cy="274" r="4.5"/><circle class="sv-fing" cx="${sx - 9}" cy="272" r="4"/></g></g></g></g>`;
    const leg = (s, hx) => `<g class="hb-thigh${s}">${part('rect', `x="${hx - 13}" y="266" width="26" height="32" rx="11"`)}
        <g class="hb-shin${s}">${part('rect', `x="${hx - 12}" y="290" width="24" height="22" rx="9"`)}${part('path', `d="M${hx - 17} 310h34c5 0 8 4 8 9v4c0 3-2 5-5 5h-40c-3 0-5-2-5-5v-4c0-5 3-9 8-9Z"`, 2, 3, 'fill="url(#svDk)"')}</g></g>`;
    const bars = [[16, 70], [34, 96], [52, 84], [70, 120], [88, 112], [106, 150]].map(([x, h], n) => `<rect class="sv-bar" style="--d:${n * .12}s" x="${x}" y="${238 - h}" width="12" height="${h}" rx="2"/>`).join('');
    const scr = `<g class="sv-scr" transform="matrix(1 -.22 0 1 160 70)">
        <rect class="sv-glow" x="-4" y="-4" width="144" height="258" rx="12"/><rect class="sv-glass" x="0" y="0" width="136" height="250" rx="9" fill="url(#svG)"/><rect class="sv-edge" x="0" y="0" width="136" height="250" rx="9"/>
        <g class="sv-txt"><rect x="12" y="14" width="40" height="4" rx="2"/><rect x="12" y="24" width="26" height="3" rx="1.5"/><rect x="12" y="32" width="32" height="3" rx="1.5"/><rect x="88" y="14" width="34" height="14" rx="3"/></g>
        <g class="sv-chk a"><rect x="94" y="40" width="26" height="22" rx="4"/><path d="m100 51 5 5 9-10"/></g>
        <g class="sv-gear"><circle cx="102" cy="88" r="9"/><circle cx="102" cy="88" r="3.5"/><path d="M102 74v5M102 97v5M88 88h5M111 88h5M92 78l3.5 3.5M108.5 94.5 112 98M92 98l3.5-3.5M108.5 81.5 112 78"/></g>
        <g class="sv-bars">${bars}</g>
        <path class="sv-lineW" d="M12 190L36 160L54 172L78 128L96 138L122 72"/><path class="sv-line" pathLength="100" d="M12 190L36 160L54 172L78 128L96 138L122 72"/>
        <path class="sv-arrow" d="M110 72h12v12"/>
        ${[[36, 160], [54, 172], [78, 128], [96, 138]].map(([x, y], n) => `<circle class="sv-pt" style="--d:${.3 + n * .2}s" cx="${x}" cy="${y}" r="3"/>`).join('')}
        <g class="sv-chk b"><rect x="20" y="200" width="30" height="26" rx="5"/><path d="m27 213 6 6 11-12"/></g>
        <g class="sv-gear g2"><circle cx="112" cy="222" r="12"/><circle cx="112" cy="222" r="4.5"/></g>
        <rect class="sv-shine" x="-30" y="0" width="30" height="250"/>
      </g>`;
    return `<div class="ag-fig ag-core ag-hb ag-sv" aria-hidden="true"><svg viewBox="0 0 300 410">
      <defs>
        <linearGradient id="svM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBFDFE"/><stop offset=".35" stop-color="#DCE7EC"/><stop offset=".75" stop-color="#A9BCC6"/><stop offset="1" stop-color="#7F95A2"/></linearGradient>
        <radialGradient id="svHd" cx="34%" cy="26%" r="80%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#DCE7EC"/><stop offset=".85" stop-color="#9AAFBB"/><stop offset="1" stop-color="#768C99"/></radialGradient>
        <linearGradient id="svDk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55646F"/><stop offset="1" stop-color="#1E2830"/></linearGradient>
        <radialGradient id="svVis" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#2A3644"/><stop offset=".7" stop-color="#0E151D"/><stop offset="1" stop-color="#05080C"/></radialGradient>
        <radialGradient id="svEye" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#E4FFFF"/><stop offset="1" stop-color="#7FF0FF"/></radialGradient>
        <linearGradient id="svG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".55"/><stop offset=".5" stop-color="#CFF5F7" stop-opacity=".28"/><stop offset="1" stop-color="#9FE6EE" stop-opacity=".18"/></linearGradient>
        <linearGradient id="svBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9FFFF"/><stop offset="1" stop-color="#5FD6E4" stop-opacity=".35"/></linearGradient>
        <radialGradient id="svSh" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#2E4552" stop-opacity=".38"/><stop offset="1" stop-color="#2E4552" stop-opacity="0"/></radialGradient></defs>
      <ellipse class="sv-floor" cx="150" cy="338" rx="150" ry="20" fill="url(#svSh)"/>
      ${scr}
      <ellipse class="bt-shadow" cx="104" cy="332" rx="48" ry="7" fill="url(#svSh)"/>
      <g class="hb-all">
        ${leg('L', 86)}${leg('R', 122)}
        <g class="hb-torso">
          ${part('rect', 'x="62" y="184" width="84" height="90" rx="32"', 3, 4)}
          <path class="sv-hl" d="M74 202c4-8 12-12 22-13"/>
          <ellipse class="sv-chest" cx="104" cy="226" rx="26" ry="22"/>
          <text class="sv-logo" x="104" y="256" text-anchor="middle">KKANG</text>
          <rect class="sv-belt" x="64" y="262" width="80" height="8" rx="4" fill="url(#svDk)"/>
          <g class="ac-core"><circle class="sv-core" cx="104" cy="226" r="6"/></g>
        </g>
        <g class="hb-head">
          <rect class="sv-neck" x="92" y="174" width="24" height="14" rx="5" fill="url(#svDk)"/>
          ${part('circle', 'cx="54" cy="140" r="17"', 2, 3, 'fill="url(#svDk)"')}<circle class="sv-earR" cx="54" cy="140" r="11"/><circle class="sv-earL" cx="54" cy="140" r="5"/>
          ${part('circle', 'cx="154" cy="140" r="17"', 2, 3, 'fill="url(#svDk)"')}<circle class="sv-earR" cx="154" cy="140" r="11"/><circle class="sv-earL" cx="154" cy="140" r="5"/>
          ${part('rect', 'x="52" y="86" width="104" height="92" rx="42"', 3, 4, 'fill="url(#svHd)"')}
          <path class="sv-hl" d="M68 104c8-9 20-13 34-13"/>
          <rect class="sv-vis" x="62" y="104" width="84" height="56" rx="26" fill="url(#svVis)"/>
          <path class="sv-vshine" d="M72 116c6-6 14-8 26-8"/>
          <g class="hb-eyes"><g class="hb-eye"><ellipse class="sv-eglow" cx="86" cy="132" rx="15" ry="13"/><ellipse cx="86" cy="132" rx="9" ry="8" fill="url(#svEye)"/></g>
            <g class="hb-eye"><ellipse class="sv-eglow" cx="122" cy="132" rx="15" ry="13"/><ellipse cx="122" cy="132" rx="9" ry="8" fill="url(#svEye)"/></g></g>
          <g class="hb-mouth">${[0, 1, 2, 3, 4].map(n => `<rect style="--d:${[0, .1, .2, .05, .15][n]}s" x="${95 + n * 4}" y="148" width="2.4" height="2.4" rx="1.2"/>`).join('')}</g>
        </g>
        ${arm('L', 62, 14, 8)}${arm('R', 146, -112, -28)}
      </g>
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
      slot.innerHTML = `<button class="ag-btn" aria-label="에이전트 ${NAME}와 대화하기" title="에이전트와 대화하기">${face('sm')}<b>에이전트</b><small>무엇이든 물어보세요</small></button><button class="ag-btn ag-btn2" aria-label="케릭에이전트와 대화하기" title="케릭에이전트(군주 · 기사 · 요정 · 마법사 · 몬스터)"><span class="ag-face k2" aria-hidden="true"><i class="ag-ring r1"></i><i class="ag-ring r2"></i><i class="ag-ring r3"></i><span class="ag-disc"><img src="kk-icon-512.png" alt=""><i class="ag-scan"></i></span></span><b>케릭에이전트</b><small>캐릭터와 함께 대화해요</small></button>`;
      slot.querySelector('.ag-btn').onclick = () => open('fire'); slot.querySelector('.ag-btn2').onclick = () => open('fantasy'); });
  }

  /* ── 대화창 ── */
  function open(th) {
    th = th === 'fantasy' ? 'fantasy' : th === 'fire' || !panel ? 'fire' : theme;
    if (panel && th !== theme) { try { three && three.stop(); } catch (e) { } bgStop.forEach(f => f()); bgStop = []; panel.remove(); panel = null; three = null; fig = null; }
    theme = th;
    if (panel) { panel.hidden = false; document.body.classList.add('ag-on'); emoLoop(); setTimeout(wave, 300); focusIn(); return; }
    panel = document.createElement('section'); panel.className = 'ag-full' + (theme === 'fantasy' ? ' ag-fantasy' : ''); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', '에이전트 대화');
    panel.innerHTML = `<div class="ag-bg" aria-hidden="true"><i class="ag-grid"></i><i class="ag-glow"></i><i class="ag-dust"></i><div class="ag-logo" aria-hidden="true"><img src="home-bg-warm-glow.webp" alt=""></div></div><div class="ag-fx" aria-hidden="true"></div><div class="kk-gold" aria-hidden="true"><i class="r"></i><i class="l"></i></div><div class="kk-gold b" aria-hidden="true"><i class="r"></i><i class="l"></i></div>
      <header class="ag-top"><i class="ag-live"></i><div class="ag-who"><b>${NAME} <small>${theme === 'fantasy' ? '케릭에이전트' : 'KKANG 에이전트'}</small></b><span id="agSt">무엇을 도와 드릴까요?</span></div>
        ${theme === 'fantasy' ? '<button class="ag-sw" id="agSw" title="KKANG 에이전트로 바로 가기" aria-label="에이전트로 바꾸기"><img src="media/agent-emblem.webp" alt=""><span>에이전트</span></button>' : '<button class="ag-sw" id="agSw" title="케릭에이전트로 바로 가기" aria-label="케릭에이전트로 바꾸기"><img src="kk-icon-128.png" alt=""><span>케릭에이전트</span></button>'}<button class="ag-ib" id="agHist" title="지난 대화 보기">${IC.hist}</button><button class="ag-ib" id="agVoice" title="소리로 대답 켜기 · 끄기">${speak ? IC.vol : IC.mute}</button><button class="ag-ib" id="agX" aria-label="닫기">${IC.x}</button></header>
      <div class="ag-chips ag-chips-top" id="agChips"></div>
      <div class="ag-scene"><div class="ag-figwrap" id="agFigWrap"><i class="ag-pad" aria-hidden="true"></i></div>
        <div class="ag-talk"><div class="ag-prev" id="agPrev"></div><div class="ag-you" id="agYou" hidden></div><div class="ag-say" id="agSay" aria-live="polite"></div></div></div>
      <div class="ag-bottom">
        <form class="ag-in" id="agForm"><button type="button" class="ag-mic" id="agMic" title="말로 묻기" hidden>${IC.mic}<span>말하기</span></button><input id="agQ" autocomplete="off" enterkeyhint="send" placeholder="깡이에게 물어보세요 — 예) 응급처치 교안 찾아줘"><button class="ag-ib send" aria-label="보내기">${IC.send}</button></form></div>
      <aside class="ag-hist" id="agHistBox" hidden><header><b>대화 기록</b><button class="ag-ib" id="agHistX" aria-label="기록 닫기">${IC.x}</button></header><div class="ag-log" id="agLog"></div></aside>`;
    { const agb = panel.querySelector('.ag-fx'), on = () => panel && !panel.hidden; /* 다른 화면과 같은 바탕: 유성 · 번개 — 3D 방(벽 · 바닥)보다 위, 캐릭터 · 말풍선 · 단추보다 아래 층 */
      if (agb && window.KKMeteor) bgStop = [KKMeteor(agb, on), KKBolt(agb, on)]; }
    document.body.appendChild(panel); document.body.classList.add('ag-on'); log = panel.querySelector('#agLog');
    const fw = document.createElement('div'); fw.innerHTML = coreHTML(); fig = fw.firstChild; panel.querySelector('#agFigWrap').appendChild(fig);
    fig.addEventListener('click', () => { wave(); talk('네, 부르셨어요?'); });
    /* 진짜 3D 본체(WebGL) — 안 되면 그대로 SVG 그림 */
    panel.classList.add('ag-wait3d'); const done3d = () => panel && panel.classList.remove('ag-wait3d'); setTimeout(done3d, 8000);
    try { import(new URL('ts/agent3d.js', document.baseURI).href).then(m => { const r = m.start(fig, done3d, { theme }); three = r || null; if (!r) done3d(); }).catch(done3d); } catch (e) { done3d(); }
    addEventListener('pointermove', look, { passive: true }); addEventListener('touchstart', look, { passive: true });
    setTimeout(wave, 500); emoLoop();
    panel.querySelector('#agX').onclick = close;
    panel.querySelector('#agSw').onclick = () => { if (window.speechSynthesis) speechSynthesis.cancel(); stopMic(); open(theme === 'fantasy' ? 'fire' : 'fantasy'); }; // 에이전트 ↔ 케릭에이전트 바로 바꾸기
    const hb = panel.querySelector('#agHistBox'); panel.querySelector('#agHist').onclick = () => { hb.hidden = !hb.hidden; log.scrollTop = log.scrollHeight; }; panel.querySelector('#agHistX').onclick = () => { hb.hidden = true; };
    panel.querySelector('#agVoice').onclick = e => { speak = !speak; try { localStorage.setItem('kkang:agent:voice', JSON.stringify(speak)); } catch (x) { } e.currentTarget.innerHTML = speak ? IC.vol : IC.mute; if (!speak && window.speechSynthesis) speechSynthesis.cancel(); };
    panel.querySelector('#agForm').onsubmit = e => { e.preventDefault(); const q = panel.querySelector('#agQ'); const t = q.value.trim(); if (!t) return; q.value = ''; ask(t); };
    document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !panel || panel.hidden) return; if (!hb.hidden) hb.hidden = true; else close(); });
    setupMic();
    const h = new Date().getHours(), hi = h < 6 ? '늦은 시간까지 수고 많으십니다' : h < 12 ? '좋은 아침입니다' : h < 18 ? '안녕하세요' : '오늘 하루도 수고 많으셨습니다';
    say(`${hi}. 저는 KKANG 에이전트 <b>${NAME}</b>예요.<br>이 앱의 기능 · 교안 · 일정 · 메모 · 사진을 찾아서 열어 드려요. 아래 단추를 누르거나 편하게 말씀해 주세요.`, chipsHome(), `${hi}. 저는 KKANG 에이전트 ${NAME}예요. 무엇을 도와 드릴까요?`);
    focusIn();
  }
  let bgStop = [];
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
  /* 변신: "헬기로 변신해 줘", "로봇개 모습으로", "분신술", "합체", "원래대로" */
  const FORMWORD = [
    ['merge', ['합체', '소방서로봇', '소방서건물', '소방서로변신', '소방서모습']],
    ['all', ['분신', '전부나와', '다나와', '모두나와', '다같이나와', '전부보여', '전부변신', '모든모습', '다보여']],
    ['helibot', ['헬기로봇', '헬리콥터로봇', '소방헬기로봇', '헬기봇']],
    ['truckbot', ['소방차로봇', '트럭로봇', '차로봇', '소방로봇', '소방차봇']],
    ['dog', ['로봇개', '강아지', '멍멍', '도베르만', '4족', '사족', '개로', '개모습', '개로변신']],
    ['heli', ['헬기', '헬리콥터', '소방헬기']],
    ['truck', ['소방차', '트럭', '자동차', '소방자동차']],
    ['robot', ['기본', '원래', '처음모습', '원상태', '본래', '돌아와']],
    ['auto', ['자동', '알아서', '마음대로', '자유롭게', '풀어']],
  ];
  const FORMWORD_F = [
    ['merge', ['합체', '거대한용', '흑룡', '검은용', '거대용', '큰용']],
    ['all', ['분신', '전부나와', '다나와', '모두나와', '다같이나와', '전부보여', '전부변신', '모든모습', '다보여']],
    ['delf', ['늑대인간', '늑대', '웨어울프', '울프']],
    ['spart', ['데스나이트', '해골기사', '죽음의기사', '해골', '스켈레톤']],
    ['cock', ['코카트리스', '닭', '수탉', '꼬꼬']],
    ['truckbot', ['버그베어', '곰', '베어', '곰돌이']],
    ['heli', ['드레이크', '작은용', '날개용', '와이번', '새끼용']],
    ['helibot', ['마법사', '위저드', '법사']],
    ['dog', ['요정', '엘프']],
    ['truck', ['기사', '나이트']],
    ['robot', ['군주', '왕으로', '임금', '기본', '원래', '처음모습', '원상태', '본래', '돌아와']],
    ['auto', ['자동', '알아서', '마음대로', '자유롭게', '풀어']],
  ];
  const FORMNAME_F = { robot: '군주', truck: '기사', dog: '요정', helibot: '마법사', delf: '늑대인간', spart: '데스나이트', cock: '코카트리스', truckbot: '버그베어', demon: '염소뿔 마왕', heli: '드레이크', all: '분신술', merge: '거대한 땅의 용', auto: '자동 변신' };
  const FORMNAME = { robot: '기본 깡이', heli: '소방헬기', helibot: '소방헬기 로봇', truck: '소방차', truckbot: '소방차 로봇', dog: '로봇개', all: '분신술', merge: '소방서 로봇', auto: '자동 변신' };
  function formIntent(t) {
    const verb = /변신|바꿔|바꾸|바뀌|모습|되어|되줘|돼줘|돼봐|되봐|변해|해줘|해봐|보여줘|나와|돌아와|대로|으로|로가|해주세요|모드/.test(t);
    for (const [k, ws] of (theme === 'fantasy' ? FORMWORD_F : FORMWORD)) if (ws.some(w => t.includes(w))) { if (k === 'merge' || k === 'all' || verb) return k; }
    if (/변신/.test(t)) return 'any';
    return null;
  }
  function doForm(k) {
    if (!three || !three.form) return answer('변신은 3D 화면에서만 할 수 있어요. 이 기기에서는 3D 화면이 켜지지 않았어요.');
    const F = theme === 'fantasy', NM = F ? FORMNAME_F : FORMNAME, base = F ? '군주' : '기본 깡이', big = F ? '거대한 흑룡' : '소방서 로봇', cnt = F ? '여덟' : '다섯';
    if (k === 'any') return answer('어떤 모습으로 변신할까요?', [], F
      ? [{ t: '기사', q: '기사로 변신해줘' }, { t: '요정', q: '요정으로 변신해줘' }, { t: '마법사', q: '마법사로 변신해줘' }, { t: '데스나이트', q: '데스나이트로 변신해줘' }, { t: '늑대인간', q: '늑대인간으로 변신해줘' }, { t: '코카트리스', q: '코카트리스로 변신해줘' }, { t: '버그베어', q: '버그베어로 변신해줘' }, { t: '드레이크', q: '드레이크로 변신해줘' }, { t: '분신술', q: '분신술 보여줘' }, { t: '합체', q: '합체해줘' }]
      : [{ t: '소방헬기', q: '헬기로 변신해줘' }, { t: '헬기 로봇', q: '헬기로봇으로 변신해줘' }, { t: '소방차', q: '소방차로 변신해줘' }, { t: '소방차 로봇', q: '소방차로봇으로 변신해줘' }, { t: '로봇개', q: '로봇개로 변신해줘' }, { t: '분신술', q: '분신술 보여줘' }, { t: '합체', q: '합체해줘' }]);
    const r = three.form(k), n = NM[k];
    if (r === 'none') return answer(`이 에이전트에는 그 모습이 없어요. ${F ? '군주 · 기사 · 마법사 · 버그베어 · 요정 · 데스나이트 · 늑대인간 · 드레이크 · 코카트리스' : '기본 · 헬기 · 헬기로봇 · 소방차 · 소방차로봇 · 로봇개'} 중에서 골라 주세요.`);
    if (k === 'auto') return answer('네, 이제 다시 <b>알아서 변신</b>하며 돌아다닐게요.');
    if (r === 'already') return answer(`지금 <b>${n}</b> 모습이에요. 10초 더 이 모습으로 있을게요.`);
    if (k === 'robot') return answer(`네, <b>${base}</b>(으)로 돌아왔어요. 10초 뒤에는 다시 알아서 변신해요.`);
    if (k === 'all') return answer(`<b>분신술!</b> 빛 구슬로 모였다가 ${cnt} 모습으로 나뉘어요. 10초 뒤에 다시 모여요. 그동안 "합체해 줘"라고 하시면 <b>${big}</b>(이)가 돼요.`);
    if (k === 'merge') return answer(r === 'merge-soon' ? `먼저 <b>분신술</b>로 모두 나온 뒤에 <b>합체</b>해서 ${big}(이)가 될게요!` : `<b>합체!</b> 모두 모여 <b>${big}</b>(이)가 돼요. 15초 뒤에 ${base}(으)로 돌아와요.`);
    return answer(`네, <b>${n}</b>(으)로 변신할게요! 10초 뒤에는 다시 알아서 변신하며 돌아다녀요.<br><small>같은 단추를 한 번 더 누르면 바로 풀려요.</small>`);
  }

  /* ── 더 많이 알아듣기: 비슷한 말 · 오타를 고쳐 읽고, 일정 넣기 · 메모 적기 · 발표 열기 · 효과 끄기 · 계산 같은 일을 한다 ── */
  const SYN = [
    [/강의\s*자료|발표\s*자료|슬라이드|피피티|ppt|강의안|교재|프레젠테이션/gi, '교안'], [/교얀|교앙|교한|굣안/g, '교안'],
    [/일졍|일쩡|일전(?=\s*(알려|보여|추가|넣))/g, '일정'], [/풀더|폴다|폴도/g, '폴더'], [/이미지|포토(?!샵)/g, '사진'],
    [/한글\s*파일|hwpx?|아래아\s*한글/gi, '한글 파일'], [/업무\s*보거|업보(?=\s)/g, '업무보고'], [/정책\s*제얀/g, '정책제안'],
    [/초과\s*근무|초근|시간\s*외\s*근무|시간외|야근/g, '초과근무'], [/가족의\s*날/g, '가족의날'], [/인수\s*인계/g, '인수인계'],
    [/스켸줄|스케쥴/g, '스케줄'], [/메몬|매모/g, '메모'], [/사진\s*첩|앨범/g, '사진첩'], [/셋팅|세팅/g, '설정'],
  ];
  /* 앞뒤 군말 빼기: "깡이야 혹시 ~ 좀 해 줄 수 있어?" → "~ 해" */
  function tidy(q) {
    let x = String(q || '').trim();
    x = x.replace(/^(깡이\s*야|깡이|야|저기요?|혹시|음+|어+|그럼|그리고|근데|아|자)[\s,!~.]*/g, '').replace(/^(깡이\s*야|혹시|저기)[\s,]*/g, '');
    x = x.replace(/\s*(좀|한번|한 번|제발)\s+/g, ' ').replace(/\s*(해\s*줄\s*(수\s*)?있(어|나요|니|을까)|해\s*주(실|시)?래요?|해\s*줄래|가능해|가능할까|부탁해|부탁드려요?|부탁합니다|할\s*수\s*있(어|니|나요))\s*[?？!.~]*$/, ' 해줘').trim();
    SYN.forEach(([r, w]) => { x = x.replace(r, w); });
    return x;
  }
  /* 글자 하나 틀려도 같은 말로 본다(4자 이상) */
  const lev = (a, b) => { if (Math.abs(a.length - b.length) > 1) return 9; const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; };
  function fuzzySection(q) {
    const ws = String(q).split(/\s+/).map(norm).filter(w => w.length >= 3).map(w => w.replace(/(을|를|이|가|은|는|에|로|으로|폴더|열어줘|열어|보여줘)$/, ''));
    let best = null;
    secs().forEach(s => { const c = [[norm(s.n), null]].concat((s.subs || []).map(x => [norm(x.n), x.n]));
      c.forEach(([m, sub]) => { if (m.length < 4) return; ws.forEach(w => { if (w.length >= 3 && lev(w, m) <= 1 && (!best || m.length > best.m)) best = { s, sub, m: m.length }; }); }); });
    return best;
  }
  /* 날짜 · 시각 알아듣기: 오늘 · 내일 · 모레 · 글피 · 3월 5일 · 5일 · 이번 주 금요일 · 다음 주 월요일 · 오후 3시 반 · 14:30 */
  function when(q) {
    let x = ' ' + q + ' ', date = null, time = '';
    const now = new Date(), d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), add = n => new Date(d0.getTime() + n * 864e5);
    const cut = r => { const m = r.exec(x); if (m) x = x.replace(m[0], ' '); return m; };
    let m;
    if ((m = cut(/(\d{4})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})\s*일?\.?/))) date = new Date(+m[1], +m[2] - 1, +m[3]);
    else if ((m = cut(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/)) || (m = cut(/(?:^|\s)(\d{1,2})\s*[./]\s*(\d{1,2})(?=\s|\.|$)/))) { date = new Date(now.getFullYear(), +m[1] - 1, +m[2]); if (date < add(-60)) date.setFullYear(date.getFullYear() + 1); }
    else if ((m = cut(/(오늘|금일)/))) date = d0; else if ((m = cut(/(내일|명일)/))) date = add(1); else if ((m = cut(/모레/))) date = add(2); else if ((m = cut(/글피/))) date = add(3);
    else if ((m = cut(/(이번\s*주|다음\s*주|다다음\s*주|담주)?\s*([월화수목금토일])요일/))) { const want = '일월화수목금토'.indexOf(m[2]); const wk = /다다음/.test(m[1] || '') ? 2 : /다음|담주/.test(m[1] || '') ? 1 : 0; const mon = add(-((now.getDay() + 6) % 7)); let t = new Date(mon.getTime() + (((want + 6) % 7) + wk * 7) * 864e5); if (!m[1] && t < d0) t = new Date(t.getTime() + 7 * 864e5); date = t; }
    else if ((m = cut(/(?:^|\s)(\d{1,2})\s*일(?!\s*(간|동안|째|치))/))) { date = new Date(now.getFullYear(), now.getMonth(), +m[1]); if (date < d0) date.setMonth(date.getMonth() + 1); }
    if ((m = cut(/(\d{1,2})\s*:\s*(\d{2})/))) time = p2(+m[1]) + ':' + m[2];
    else if ((m = cut(/(오전|아침|새벽|오후|저녁|밤|낮)?\s*(\d{1,2})\s*시\s*(반|(\d{1,2})\s*분)?/))) { let h = +m[2]; if (/오후|저녁|밤/.test(m[1] || '') && h < 12) h += 12; if (!m[1] && h >= 1 && h <= 6) h += 12; if (/낮/.test(m[1] || '') && h < 7) h += 12; time = p2(h) + ':' + (m[3] === '반' ? '30' : p2(+(m[4] || 0))); }
    return { date: date ? ymd(date) : '', time, rest: x.replace(/\s+/g, ' ').trim() };
  }
  const niceDay = k => { const d = new Date(k + 'T00:00'); return `${d.getMonth() + 1}월 ${d.getDate()}일(${'일월화수목금토'[d.getDay()]})`; };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const uid2 = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function addSchedule(q) {
    const w = when(q); if (!w.date) return answer('언제로 넣을까요? 날짜를 함께 말씀해 주세요.<br><small>예) "내일 오후 3시 안전교육 일정 넣어줘", "1월 15일 회의 일정 추가"</small>');
    const title = w.rest.replace(/\s*(일정|약속|스케줄)?\s*(을|를)?\s*(좀|하나)?\s*(추가|넣|잡|등록|예약|적어|적|기록|만들).*$/, '').replace(/\s*(일정|약속|스케줄)\s*$/, '').replace(/^(에|에는|은|는)\s+/, '').trim() || '일정';
    const it = { id: uid2(), date: w.date, start: w.time, end: '', title, place: '', memo: '깡이에게 말해서 넣음', updated: new Date().toISOString() };
    const all = arr('kkang:schedule'); all.push(it); lsSet('kkang:schedule', all);
    if (typeof KKLOG !== 'undefined') KKLOG.add('sch', '일정 넣기 — ' + title, 'schedule.html');
    answer(`<b>${niceDay(w.date)}${w.time ? ' ' + w.time : ''}</b>에 「${E(title)}」 일정을 넣었어요.`, [{ t: '스케줄 열기', href: 'schedule.html', pri: 1 }, { t: '취소(지우기)', go: () => { lsSet('kkang:schedule', arr('kkang:schedule').filter(x => x.id !== it.id)); answer('방금 넣은 일정을 지웠어요.'); } }], null, `${niceDay(w.date)}에 ${title} 일정을 넣었어요.`);
  }
  function addNote(q) {
    const body = q.replace(/^(메모|기록|노트)\s*[:：]?\s*/, '').replace(/\s*(이라고|라고)?\s*(메모|기록|적어|적어\s*둬|적어\s*놔|기억)\s*(해)?\s*(줘|주세요|둬|놔|해줘|해)?[?!.]*$/, '').trim();
    if (!body || body.length < 2) return answer('무엇을 적어 둘까요? "메모: ○○" 처럼 말씀해 주세요.');
    const now = new Date().toISOString(), it = { id: uid2(), title: body.slice(0, 30), body, tag: '깡이', pin: false, created: now, updated: now };
    const all = arr('kkang:notes'); all.unshift(it); lsSet('kkang:notes', all);
    if (typeof KKLOG !== 'undefined') KKLOG.add('note', '메모 — ' + it.title, 'notes.html');
    answer(`업무수첩에 적어 두었어요: 「${E(body)}」`, [{ t: '업무수첩 열기', href: 'notes.html', pri: 1 }, { t: '취소(지우기)', go: () => { lsSet('kkang:notes', arr('kkang:notes').filter(x => x.id !== it.id)); answer('방금 적은 메모를 지웠어요.'); } }], null, '업무수첩에 적어 두었어요.');
  }
  function daysTo(q) {
    const w = when(q); if (!w.date) return false;
    const d = Math.round((new Date(w.date + 'T00:00') - new Date(ymd(new Date()) + 'T00:00')) / 864e5);
    answer(d === 0 ? `${niceDay(w.date)}은 <b>오늘</b>이에요.` : d > 0 ? `${niceDay(w.date)}까지 <b>${d}일</b> 남았어요. (D-${d})` : `${niceDay(w.date)}은 <b>${-d}일 전</b>이었어요.`); return true;
  }
  function calc(q) {
    const x = q.replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/,/g, '').replace(/(은|는|이|가)?\s*(얼마|몇)\s*(야|예요|이야|이에요|지|일까)?\s*[?？]*$/, '').replace(/\s*=\s*[?？]*$/, '').trim();
    if (!/^[\d\s+\-*/().%]+$/.test(x) || !/\d\s*[+\-*/%]\s*\(?\s*\d/.test(x)) return false;
    let v; try { v = Function('"use strict";return (' + x + ')')(); } catch (e) { return false; } if (typeof v !== 'number' || !isFinite(v)) return false;
    answer(`${E(x)} = <b>${(Math.round(v * 1e6) / 1e6).toLocaleString('ko-KR')}</b>`); return true;
  }
  async function recentDecks() {
    let d = []; try { d = typeof TSStore !== 'undefined' ? await TSStore.list() : []; } catch (e) { }
    d = d.filter(x => x.modified).sort((a, b) => String(b.modified).localeCompare(String(a.modified))).slice(0, 5);
    if (!d.length) return answer('최근에 고친 교안을 찾지 못했어요.');
    answer(`최근에 고친 교안이에요.<ul class="ag-ul">${d.map(x => `<li><time>${String(x.modified).slice(5, 10).replace('-', '.')}</time> ${E(x.title)}</li>`).join('')}</ul>`, d.slice(0, 3).map((x, i) => ({ t: '▶ ' + x.title.slice(0, 18), href: 'play.html?deck=' + encodeURIComponent(x.id), pri: i === 0 })));
  }
  async function playDeck(q) {
    const w = term(q.replace(/\s*(교안)?\s*(을|를)?\s*(발표|띄워|틀어|켜|시작|재생)\s*(해|하자|할래|할게)?\s*(줘|주세요)?[?!.]*$/, '')).replace(/교안/g, '').trim();
    if (w.length < 2) return answer('어떤 교안을 발표할까요? 제목 일부를 말씀해 주세요.<br><small>예) "소화기 사용법 발표해줘"</small>');
    let d = []; try { d = typeof TSStore !== 'undefined' ? await TSStore.list() : []; } catch (e) { }
    const ws = words(w), r = d.map(x => ({ x, ...score(ws, [[x.title, 4, '제목'], [x.subtitle, 2, '부제']]) })).filter(y => y.got).sort((a, b) => b.got - a.got || b.pts - a.pts);
    if (!r.length) return search(w);
    const x = r[0].x; answer(`「${E(x.title)}」 발표를 열까요?`, [{ t: '▶ 발표 시작', href: 'play.html?deck=' + encodeURIComponent(x.id), pri: 1 }, { t: '편집', href: 'studio.html?deck=' + encodeURIComponent(x.id) }].concat(r.slice(1, 3).map(y => ({ t: y.x.title.slice(0, 20), href: 'play.html?deck=' + encodeURIComponent(y.x.id) }))), null, `${x.title} 발표를 열까요?`);
  }
  /* "소방차량 HUD 정책제안 열어줘" 처럼 교안 제목 낱말이 둘 이상 맞으면 폴더 대신 그 교안을 연다 */
  async function openDeck(q) {
    const w = term(q.replace(/\s*(교안|자료)?\s*(을|를)?\s*(열어|보여|찾아)\s*(줘|주세요|줄래)?[?!.]*$/, '')).replace(/교안/g, '').trim(), ws = words(w); if (ws.length < 2) return false;
    let d = []; try { d = typeof TSStore !== 'undefined' ? await TSStore.list() : []; } catch (e) { }
    const r = d.map(x => ({ x, ...score(ws, [[x.title, 4, '제목'], [x.subtitle, 2, '부제']]) })).filter(y => y.got >= 2 && y.got >= ws.length - 1).sort((a, b) => b.got - a.got || b.pts - a.pts); if (!r.length) return false;
    const x = r[0].x; answer(`「${E(x.title)}」 교안이에요.`, [{ t: '▶ 발표 시작', href: 'play.html?deck=' + encodeURIComponent(x.id), pri: 1 }, { t: '편집', href: 'studio.html?deck=' + encodeURIComponent(x.id) }].concat(r.slice(1, 3).map(y => ({ t: y.x.title.slice(0, 20), href: 'play.html?deck=' + encodeURIComponent(y.x.id) })))); return true;
  }
  /* 못 알아들은 말 — 이 기기에 최근 50개까지 남겨, 나중에 알아듣는 말을 늘릴 때 쓴다 */
  function miss(q) { const a = arr('kkang:agMiss'); a.unshift({ q: String(q).slice(0, 80), t: new Date().toISOString() }); lsSet('kkang:agMiss', a.slice(0, 50)); }
  function chat(t) {
    const R = [
      [['잘했', '최고', '멋지', '훌륭', '대단', '똑똑', '굿', '짱'], '고마워요! 더 잘 도와 드릴게요. 😊'],
      [['수고', '고생'], '함께해서 즐거웠어요. 오늘도 수고 많으셨어요!'],
      [['피곤', '힘들', '지쳐', '졸려', '졸리'], '많이 바쁘셨나 봐요. 잠깐 쉬었다 하세요. 필요하면 "효과 꺼줘"라고 하시면 화면도 조용해져요.'],
      [['심심', '놀아', '재밌는', '재미있는'], '그럼 제 변신을 볼래요? "분신술"이나 "합체해 줘"라고 말해 보세요!'],
      [['배고', '점심', '저녁뭐', '밥'], '식사는 꼭 챙기세요! 잡동사니 폴더에 제주 맛집 교안도 있어요.'],
      [['사랑', '좋아해', '귀여'], '저도 함께 일하는 게 좋아요! 🧡'],
      [['미안', '죄송'], '괜찮아요. 천천히 말씀해 주세요.'],
      [['누가만들', '만든사람', '누가개발'], 'KKANG 은 강사님이 직접 기획하고, Claude(깡이)가 함께 만든 앱이에요.'],
      [['뭐해', '뭐하니', '뭐하고있'], '강사님 말씀을 기다리고 있었어요. 무엇을 도와 드릴까요?'],
      [['잘자', '퇴근', '안녕히', '바이', '다음에봐'], '오늘도 고생 많으셨어요. 다음에 또 불러 주세요!'],
      [['좋은아침', '굿모닝', '좋은하루'], '좋은 하루 되세요! 오늘 일정을 알려 드릴까요?'],
    ];
    for (const [ws, a] of R) if (ws.some(w => t.includes(w))) { answer(a, [], chipsHome()); return true; }
    return false;
  }
  async function moreIntents(q, t) {
    /* 무엇을 할 수 있는지 (다른 찾기보다 먼저) */
    /* 움직이는 효과 켜기 · 끄기 */
    if (/효과|번개|유성|불꽃|애니메이션|움직임|반짝/.test(t) && window.KKFX) {
      if (/꺼|끄|멈|정지|없애|그만|줄여|조용/.test(t)) { KKFX.set(false); answer('움직이는 효과를 멈췄어요. 다시 켜려면 "효과 켜줘"라고 하시거나 관리자 첫 화면의 작은 단추를 누르세요.'); return true; }
      if (/켜|다시|살려|보여|움직여/.test(t)) { KKFX.set(true); answer('움직이는 효과를 다시 켰어요.'); return true; }
    }
    if (has(t, '백업')) { answer('설정의 <b>백업 받기</b>를 누르면 비공개 보관함(업무보고 · 사진 · 파일)과 교안 전체를 압축 파일 하나로 내려받아요. 한 달에 한 번 받아 두시길 권해요.', [{ t: '지금 백업 받기', go: () => window.KKBackup ? KKBackup.run() : api.settings && api.settings(), pri: 1 }, { t: '설정 열기', go: () => api.settings && api.settings() }]); return true; }
    if (has(t, '초과근무', '가족의날') && /서식|보고|만들|작성|쓰|결과|증빙|채우/.test(t)) { answer('<b>초과근무 결과보고</b>(가족의날 · 주말) 서식 채우기 화면을 열게요. 일시 · 장소 · 인원 · 내용 · 사진만 넣으면 한글 파일이 만들어져요.', [{ t: '서식 채우기 열기', href: 'overtime.html', pri: 1 }, { t: '초과근무 폴더', go: () => api.sec && api.sec('업무보고', '초과근무') }]); return true; }
    if (has(t, '못알아들은', '못알아들', '모르는말')) { const a = arr('kkang:agMiss'); answer(a.length ? `제가 못 알아들은 말이에요(이 기기 기준, 최근 ${Math.min(10, a.length)}개).<ul class="ag-ul">${a.slice(0, 10).map(x => `<li>${E(x.q)}</li>`).join('')}</ul><small>이 목록을 Claude 에게 보여 주시면 알아듣는 말을 더 늘릴 수 있어요.</small>` : '아직 못 알아들은 말이 없어요.'); return true; }
    if (/(일정|약속|스케줄|회의|교육|출장|행사|미팅).*(추가|넣어|넣기|잡아|등록|예약|적어)|(추가|넣어|잡아|등록)\s*.*(일정|약속)/.test(t) || /^(일정|약속)(추가|넣|잡|등록)/.test(t)) { addSchedule(q); return true; }
    if (/^(메모|기록|노트)[:：]/.test(t) || /(메모|기록|적어|기억)(해|둬|놔)(줘|주세요|둬)?[?!.]*$/.test(t) || /라고(메모|적어)/.test(t)) { addNote(q); return true; }
    if (/(며칠|몇일|디데이|d-?day)/i.test(t) && /(남|후|뒤|까지|디데이|d-?day)/i.test(t)) { if (daysTo(q)) return true; }
    if (calc(q)) return true;
    if (has(t, '최근교안', '최근에만든', '최근에고친', '요즘교안', '마지막교안', '방금만든교안', '새로만든교안', '최근수정')) { await recentDecks(); return true; }
    if (/(발표|띄워|틀어|재생)(해|하자|할래|할게|시작)?(줘|주세요)?[?!.]*$/.test(t) && !has(t, '발표자료')) { await playDeck(q); return true; }
    if (/(열어|보여|찾아)(줘|주세요|줄래)?[?!.]*$/.test(t) && !has(t, '폴더', '목록', '일정', '메모', '사진', '파일')) { if (await openDeck(q)) return true; }
    if (has(t, '일정', '스케줄', '약속')) { const w = when(q); if (w.date && w.date !== ymd(new Date())) { const l = arr('kkang:schedule').filter(x => x.date === w.date).sort((a, b) => (a.start || '').localeCompare(b.start || '')); answer(l.length ? `${niceDay(w.date)} 일정은 <b>${l.length}건</b>이에요.<ul class="ag-ul">${l.map(x => `<li><time>${x.start ? E(x.start) : '종일'}</time> ${E(x.title)}${x.place ? ' · ' + E(x.place) : ''}</li>`).join('')}</ul>` : `${niceDay(w.date)}에는 일정이 없어요.`, [{ t: '스케줄 열기', href: 'schedule.html', pri: 1 }]); return true; } }
    if (chat(t)) return true;
    return false;
  }
  const HELP_RE = /^(깡이야?|너|넌|깡이는|에이전트)?(는|야)?(뭘|뭐|무엇을|무얼|어떤걸|어떤것을|어떤일을?|어떤기능을?)(할수|해줄수|도와줄수)(있|있어|있니|있나|있어요|있나요)|^(도움말|사용법|기능|명령어|할수있는것|할수있는일)(알려|보여|목록|좀)?/;
  async function reply(q, t) {
    if (HELP_RE.test(norm(q).replace(/[?？!.~]/g, ''))) return help();
    q = tidy(q); t = norm(q);
    if (await moreIntents(q, t)) return;
    { const k = formIntent(t); if (k && !/교안|자료|문서|메모|일정|사진|폴더|파일|찾/.test(t)) return doForm(k); }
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
    const sec = matchSection(t) || fuzzySection(q);
    if (sec) return openSection(sec.s, sec.sub);
    /* 기능 */
    const f = FEATURES.map(x => ({ x, s: x.k.reduce((v, k) => v + (t.includes(norm(k)) ? norm(k).length : 0), 0) })).sort((a, b) => b.s - a.s)[0];
    const wantFind = /찾|검색|어디/.test(q);
    if (f && f.s >= 2 && !(wantFind && term(q).length > 2 && !f.x.k.some(k => norm(term(q)) === norm(k)))) return answer(`<b>${E(f.x.t)}</b> — ${E(f.x.d)}`, f.x.a);
    /* 그 밖: 자료에서 찾기 */
    return search(term(q) || q);
  }
  function help() {
    answer(`이런 걸 할 수 있어요.<ul class="ag-ul"><li><b>폴더 열기</b> — "업무보고 열어줘", "정책제안 폴더"</li><li><b>교안 찾기</b> — "응급처치 교안 찾아줘"</li><li><b>일정 · 메모</b> — "오늘 일정", "회의 메모 찾아줘"</li><li><b>방금 한 일</b> — "아까 뭐 했어?"</li><li><b>기능 찾기</b> — "사진 올리기", "비밀번호 바꾸기", "실적 입력", "자산"</li><li><b>변신</b> — "헬기로 변신해 줘", "로봇개로 바꿔 줘", "분신술", "합체해 줘", "원래대로"</li><li><b>일정 넣기</b> — "내일 오후 3시 안전교육 일정 넣어줘", "다음 주 금요일 회의 추가"</li><li><b>메모 적기</b> — "메모: 소화기 20개 점검", "장비 반납 메모해줘"</li><li><b>발표 바로 열기</b> — "소화기 사용법 발표해줘", "최근 교안"</li><li><b>서식 · 백업</b> — "초과근무 서식 만들어줘", "백업 받기"</li><li><b>효과</b> — "효과 꺼줘", "효과 켜줘"</li><li><b>그 밖</b> — 시간 · 날짜 · 인천 날씨 · "1월 20일까지 며칠 남았어?" · "125*8" 계산</li></ul><small>비슷한 말이나 글자 하나 틀린 말도 알아들어요(예: 강의자료 → 교안, 풀더 → 폴더). 다만 저는 정해 둔 말을 알아듣는 길잡이라서, 어려운 질문은 Claude 에게 물어봐 주세요.</small><br><small>🎤 단추를 누르면 말로 물어볼 수 있어요.</small>`, [], chipsHome(), '폴더 열기, 교안 찾기, 일정과 메모 확인, 방금 한 일, 기능 찾기를 도와 드려요.');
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
    if (!n) miss(w);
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
  /* 3D 본체 파일을 미리 받아 둔다(처음 열 때 예전 그림이 먼저 보이지 않게) */
  try { const pre = () => { try { import(new URL('ts/agent3d.js', document.baseURI).href).catch(() => { }); } catch (e) { } }; if ('requestIdleCallback' in window) requestIdleCallback(pre, { timeout: 4000 }); else setTimeout(pre, 2500); } catch (e) { }
  return { mount, open, emote };
})();
