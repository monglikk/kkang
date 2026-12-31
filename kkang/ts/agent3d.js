/* KKANG 에이전트 3D 본체 v2 — 짙은 남색 공간에 은빛 로봇이 빛나는 둥근 고리 안에 떠 있고, 둘레 유리 화면 · 아이콘이 빛 선으로 이어지며,
   아래로 레이저 빛기둥이 바닥의 빛나는 받침과 업무 흐름 아이콘으로 퍼진다. (three.js · WebGL, 후처리 없이 더하기 빛으로 번짐을 만든다)
   · agent.js 가 import('./agent3d.js') 로 불러 start(fig) 를 부른다. WebGL 이 안 되면 그대로 SVG 그림을 쓴다.
   · 상태(말하기 · 생각 · 인사 · 몸짓 emo-*)는 fig 의 class 로 읽는다. 대화창이 닫혀 있거나 탭이 숨으면 그리지 않는다. */
import * as T from './vendor/three/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/three/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

export function start(fig, ready, opt = {}) {
  const FANT = opt.theme === 'fantasy';
  const cv = document.createElement('canvas'); cv.className = 'ag-3d'; cv.style.opacity = '0';
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'low-power' }); } catch (e) { return null; }
  if (!R.getContext()) return null;
  const host = fig.closest('.ag-full') || fig; host.insertBefore(cv, host.querySelector('.ag-bg') ? host.querySelector('.ag-bg').nextSibling : host.firstChild); host.classList.add('has3d'); fig.classList.add('is3d');
  const phone = matchMedia('(pointer: coarse), (max-width: 900px)').matches;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75));
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
  R.setClearColor(0x0b0706, 1);
  const S = new T.Scene(); S.fog = new T.Fog(0x0b0706, 11, 24);
  { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(128, 150, 0, 128, 140, 200); g.addColorStop(0, '#2A1206'); g.addColorStop(.55, '#0B0706'); g.addColorStop(1, '#050507'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const bt = new T.CanvasTexture(c); bt.colorSpace = T.SRGBColorSpace; S.background = bt; }
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .55;
  const cam = new T.PerspectiveCamera(34, 1, .1, 60);

  /* 빛: 위 앞쪽 흰 빛 + 고리 뒤에서 비추는 파란 빛(로봇 가장자리) + 바닥 레이저에서 올라오는 빛 */
  S.add(new T.HemisphereLight(0xffe2c8, 0x1a0c05, .5));
  const key = new T.DirectionalLight(0xffffff, 1.7); key.position.set(1, 4, 5); S.add(key);
  const back = new T.PointLight(0x3fa8ff, 18, 6, 1.6); back.position.set(0, 1.7, -.8); S.add(back);
  let PZ = 1.25, PX = 0; const UPV = new T.Vector3(0, 1, 0);
  const under = new T.PointLight(0x8fe1ff, 6, 3, 2); under.position.set(0, .35, PZ + .4); S.add(under);

  /* ── 도우미 ── */
  const ADD = (c, op = 1) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide, fog: false });
  const G = (x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); return g; };
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const radial = (stops) => tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const GLOW = radial([[0, 'rgba(235,252,255,1)'], [.25, 'rgba(120,210,255,.6)'], [.6, 'rgba(40,120,255,.18)'], [1, 'rgba(40,120,255,0)']]);
  const SOFT = radial([[0, 'rgba(60,150,255,.55)'], [.5, 'rgba(40,110,255,.18)'], [1, 'rgba(40,110,255,0)']]);
  const ORANGE = radial([[0, 'rgba(255,235,210,1)'], [.3, 'rgba(255,150,70,.55)'], [1, 'rgba(255,120,40,0)']]);
  const spr = (map, s, op = 1) => { const m = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); m.scale.set(s, s, 1); return m; };
  /* 빛나는 고리: 하얀 심 + 번짐 2겹 */
  const glowRing = (r, t, col, parent, rot = [0, 0, 0], arc = Math.PI * 2) => {
    const g = new T.Group(); g.rotation.set(...rot);
    g.add(new T.Mesh(new T.TorusGeometry(r, t, 10, 160, arc), ADD(0xf2fcff, 1)));
    g.add(new T.Mesh(new T.TorusGeometry(r, t * 3.2, 10, 160, arc), ADD(col, .35)));
    g.add(new T.Mesh(new T.TorusGeometry(r, t * 8, 10, 160, arc), ADD(col, .1)));
    parent.add(g); return g;
  };

  /* ── 바닥 ── */
  const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: 0x120a06, metalness: .6, roughness: .45 })); floor.rotation.x = -Math.PI / 2; S.add(floor);
  const gridM = new T.LineDashedMaterial({ color: 0x4f94ff, dashSize: .035, gapSize: .085, transparent: true, opacity: .17, blending: T.AdditiveBlending, depthWrite: false });
  const gp = []; for (let i = -80; i <= 80; i++) gp.push(i * .55, .002, -40, i * .55, .002, 34); for (let i = -80; i <= 68; i++) gp.push(-44, .002, i * .5, 44, .002, i * .5);
  const grid = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(gp, 3)), gridM); grid.computeLineDistances(); S.add(grid);
  const fpool = new T.Mesh(new T.CircleGeometry(2.6, 64), new T.MeshBasicMaterial({ map: SOFT, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); fpool.rotation.x = -Math.PI / 2; fpool.position.set(0, .004, PZ * .6); S.add(fpool);
  // 받침: 빛나는 동심원 · 도는 점선 고리 · 퍼지는 물결
  const pad = G(0, .01, PZ); S.add(pad);
  [[.55, .012], [.85, .016], [1.2, .01]].forEach(([r, t]) => glowRing(r, t, 0x4fb4ff, pad, [Math.PI / 2, 0, 0]));
  const dashRing = (r, n, w, col, op) => { const g = new T.Group(); for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.RingGeometry(r - w, r + w, 8, 1, i * Math.PI * 2 / n, Math.PI * 2 / n * .55), ADD(col, op)); m.rotation.x = -Math.PI / 2; g.add(m); } pad.add(g); return g; };
  const dr1 = dashRing(1.02, 24, .018, 0xbdf4ff, .8), dr2 = dashRing(.7, 12, .03, 0x6fc6ff, .6), dr3 = dashRing(1.42, 60, .008, 0x8fe1ff, .55);
  const ripples = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(.97, 1, 96), ADD(0x8fe1ff, .6)); m.rotation.x = -Math.PI / 2; m.position.set(0, .012, PZ); S.add(m); return m; });
  const flare = new T.Mesh(new T.CircleGeometry(.7, 48), new T.MeshBasicMaterial({ map: GLOW, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); flare.rotation.x = -Math.PI / 2; flare.position.set(0, .016, PZ); S.add(flare);

  /* ── 레이저 빛기둥(로봇 아래 → 바닥) ── */
  const beamTex = tex(4, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(140,220,255,0)'); g.addColorStop(.35, 'rgba(140,220,255,.5)'); g.addColorStop(1, 'rgba(180,240,255,1)'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); });
  const beam = new T.Mesh(new T.CylinderGeometry(.06, .42, 1, 40, 1, true), new T.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide, fog: false }));
  S.add(beam);
  const core = new T.Mesh(new T.CylinderGeometry(.012, .016, 1, 8, 1, true), ADD(0xffffff, 1)); S.add(core);
  const coreW = new T.Mesh(new T.CylinderGeometry(.04, .05, 1, 12, 1, true), ADD(0x5fc0ff, .35)); S.add(coreW);
  const motes = Array.from({ length: phone ? 10 : 18 }, () => { const m = spr(GLOW, .07, .9); m.userData = { a: Math.random() * 6.28, r: .05 + Math.random() * .25, s: .3 + Math.random() * .5, o: Math.random() }; S.add(m); return m; });

  /* ── 큰 고리(허브) ── */
  const hub = G(0, 1.72, 0); S.add(hub);
  const hubBack = spr(SOFT, 3.6, .9); hubBack.position.z = -.3; hub.add(hubBack);
  glowRing(1.18, .016, 0x3f9bff, hub);
  const segRing = glowRing(1.05, .01, 0x9a8bff, hub, [0, 0, 0], Math.PI * 1.25);
  const segRing2 = glowRing(1.05, .01, 0x9a8bff, hub, [0, 0, Math.PI * 1.45], Math.PI * .35);
  const ticks = new T.Group(); { const g = new T.BoxGeometry(.012, .07, .004), mt = ADD(0x9fdcff, .7); for (let i = 0; i < 90; i++) { const a = i / 90 * Math.PI * 2, m = new T.Mesh(g, mt); m.position.set(Math.cos(a) * 1.32, Math.sin(a) * 1.32, 0); m.rotation.z = a + Math.PI / 2; if (i % 5 === 0) m.scale.y = 1.8; ticks.add(m); } } hub.add(ticks);
  const outer = glowRing(1.45, .006, 0x2f7bff, hub);
  const dots = new T.Group(); { const g = new T.CircleGeometry(.012, 8), mt = ADD(0xdff6ff, .8); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, m = new T.Mesh(g, mt); m.position.set(Math.cos(a) * 1.25, Math.sin(a) * 1.25, .01); dots.add(m); } } hub.add(dots);
  const sweep = new T.Mesh(new T.RingGeometry(.95, 1.16, 64, 1, 0, Math.PI / 3), new T.MeshBasicMaterial({ map: tex(64, 4, (x) => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(150,230,255,0)'); g.addColorStop(1, 'rgba(150,230,255,.5)'); x.fillStyle = g; x.fillRect(0, 0, 64, 4); }), transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide })); hub.add(sweep);

  /* ── 아이콘 노드(둥근 유리판 + 빛 테 + 그림) ── */
  const PATH = { smile: 'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0M8.3 14.2c1.9 2.3 5.5 2.3 7.4 0M9 9.4v1M15 9.4v1', mail: 'M3 5.5h18v13H3ZM3.5 6.5l8.5 7 8.5-7', doc: 'M6 3h8l4 4v14H6ZM14 3v4h4M9 12h6M9 16h6', fire: 'M12 3c4 4.5 7 8.2 7 12a7 7 0 0 1-14 0c0-2.8 1.2-4.8 2.8-6.4 0 2.4 1.2 3.6 2.4 4-.4-4 0-7 1.8-9.6Z',
    chk: 'M4 4h16v16H4ZM8 12l3 3 5-6', ppl: 'M12 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0M19 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M14 14.5c3.5-.5 6.5 1.5 6.5 4.5', gear: 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1', ok: 'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0M8 12l3 3 5-6' };
  const iconTex = (k, col) => tex(128, 128, (x) => { x.translate(28, 28); x.scale(3, 3); x.strokeStyle = col; x.lineWidth = 1.7; x.lineCap = x.lineJoin = 'round'; x.shadowColor = col; x.shadowBlur = 4; x.stroke(new Path2D(PATH[k])); });
  const ICON = {
    robot: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="38" rx="9.5" ry="7.5" fill="#EEF4FA"/><circle cx="24" cy="38" r="2.4" fill="none" stroke="#6FD3FF" stroke-width="1.6"/><rect x="8" y="6" width="32" height="25" rx="12" fill="#EEF4FA"/><rect x="5.5" y="15" width="4" height="8" rx="2" fill="#C9D6E3"/><rect x="38.5" y="15" width="4" height="8" rx="2" fill="#C9D6E3"/><rect x="12.5" y="11" width="23" height="15" rx="6.5" fill="#05080F"/><rect x="17" y="14.5" width="4.2" height="8" rx="2.1" fill="#9FF4FF"/><rect x="26.8" y="14.5" width="4.2" height="8" rx="2.1" fill="#9FF4FF"/></svg>',
    heli: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M7 11h34" stroke="#3A4556" stroke-width="2.6" stroke-linecap="round"/><path d="M27 11v6" stroke="#3A4556" stroke-width="2.6"/><path d="M17 26 4 21" stroke="#D8242C" stroke-width="4.5" stroke-linecap="round"/><path d="M3 22l-.5-8 4 1 1.5 7z" fill="#D8242C"/><ellipse cx="27" cy="26" rx="13.5" ry="9" fill="#D8242C"/><path d="M14 29c4 4 22 4 26 0" stroke="#fff" stroke-width="2.4" fill="none"/><path d="M31 18a9 8 0 0 1 9 8h-9z" fill="#05080F"/><rect x="35" y="20" width="2.6" height="4.6" rx="1.3" fill="#9FF4FF"/><path d="M16 39h23M21 35v4M33 35v4" stroke="#C9D6E3" stroke-width="2.2" stroke-linecap="round"/><circle cx="4" cy="14" r="1.8" fill="#FF6A5C"/></svg>',
    helibot: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 5h32" stroke="#3A4556" stroke-width="2.4" stroke-linecap="round"/><path d="M24 5v4" stroke="#3A4556" stroke-width="2.4"/><rect x="15" y="8" width="18" height="13" rx="5.5" fill="#EEF4FA"/><rect x="15" y="8" width="18" height="4" rx="2" fill="#D8242C"/><rect x="18" y="12.5" width="12" height="6" rx="2.5" fill="#05080F"/><rect x="20.4" y="13.8" width="2.2" height="3.4" rx="1.1" fill="#9FF4FF"/><rect x="25.4" y="13.8" width="2.2" height="3.4" rx="1.1" fill="#9FF4FF"/><ellipse cx="24" cy="30" rx="10" ry="9" fill="#D8242C"/><path d="M15 32c3 4 15 4 18 0" stroke="#fff" stroke-width="2.4" fill="none"/><ellipse cx="24" cy="27" rx="4.5" ry="3.4" fill="#05080F"/><path d="M14 27l-4 7M34 27l4 7" stroke="#D8242C" stroke-width="3.4" stroke-linecap="round"/><path d="M19 38v5M29 38v5M15 44h8M25 44h8" stroke="#C9D6E3" stroke-width="2.2" stroke-linecap="round"/><path d="M34 22l8-6" stroke="#D8242C" stroke-width="2.6" stroke-linecap="round"/></svg>',
    truckbot: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="16" y="3" width="16" height="12" rx="4.5" fill="#D8242C"/><rect x="14" y="12" width="20" height="2.4" rx="1.2" fill="#B81E25"/><rect x="18.5" y="8" width="11" height="5" rx="2" fill="#05080F"/><rect x="20.6" y="9" width="2" height="3" rx="1" fill="#9FF4FF"/><rect x="25.4" y="9" width="2" height="3" rx="1" fill="#9FF4FF"/><rect x="21" y="1.5" width="3" height="2" rx=".8" fill="#FF4A3D"/><rect x="24" y="1.5" width="3" height="2" rx=".8" fill="#4A8BFF"/><rect x="13" y="16" width="22" height="15" rx="3" fill="#D8242C"/><rect x="16.5" y="18" width="15" height="4.5" rx="1.5" fill="#05080F"/><rect x="19" y="25" width="10" height="3.6" rx="1" fill="#C9D6E3"/><rect x="14.5" y="25" width="3" height="2.4" rx=".6" fill="#FFD25A"/><rect x="30.5" y="25" width="3" height="2.4" rx=".6" fill="#FFD25A"/><circle cx="10" cy="19" r="4.2" fill="#121519"/><circle cx="10" cy="19" r="2" fill="#C9D6E3"/><circle cx="38" cy="19" r="4.2" fill="#121519"/><circle cx="38" cy="19" r="2" fill="#C9D6E3"/><rect x="7.5" y="23" width="5" height="12" rx="2" fill="#D8242C"/><rect x="35.5" y="23" width="5" height="12" rx="2" fill="#D8242C"/><rect x="16" y="31" width="6.5" height="11" rx="2" fill="#D8242C"/><rect x="25.5" y="31" width="6.5" height="11" rx="2" fill="#D8242C"/><rect x="15" y="42" width="8.5" height="3.4" rx="1.2" fill="#C9D6E3"/><rect x="24.5" y="42" width="8.5" height="3.4" rx="1.2" fill="#C9D6E3"/></svg>',
    merge: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 10l7 6M44 10l-7 6M4 38l7-6M44 38l-7 6" stroke="#FFD25A" stroke-width="2.4" stroke-linecap="round"/><rect x="13" y="12" width="22" height="20" rx="2" fill="#C8262C"/><rect x="12" y="10" width="24" height="3" rx="1" fill="#EEF4FA"/><rect x="28" y="4" width="6" height="7" rx="1" fill="#C8262C"/><rect x="17" y="14" width="14" height="4" rx="1" fill="#EEF4FA"/><text x="24" y="17.4" font-size="4" font-weight="700" text-anchor="middle" fill="#D8242C" font-family="sans-serif">119</text><rect x="16" y="19.5" width="16" height="3.4" rx="1.4" fill="#05080F"/><rect x="19" y="20.3" width="2" height="1.8" rx=".9" fill="#9FF4FF"/><rect x="27" y="20.3" width="2" height="1.8" rx=".9" fill="#9FF4FF"/><rect x="15" y="24.5" width="5" height="7" fill="#C9D6E3"/><rect x="21.5" y="24.5" width="5" height="7" fill="#C9D6E3"/><rect x="28" y="24.5" width="5" height="7" fill="#C9D6E3"/><path d="M13 14l-4 8M35 14l4 8" stroke="#C8262C" stroke-width="3.2" stroke-linecap="round"/><rect x="16" y="32" width="5" height="9" rx="1.4" fill="#C9D6E3"/><rect x="27" y="32" width="5" height="9" rx="1.4" fill="#C9D6E3"/><rect x="14.5" y="41" width="8" height="3" rx="1" fill="#3A4556"/><rect x="25.5" y="41" width="8" height="3" rx="1" fill="#3A4556"/></svg>',
    all: '<svg viewBox="0 0 48 48" aria-hidden="true"><g opacity=".55"><circle cx="10" cy="17" r="6" fill="#EEF4FA"/><rect x="6.6" y="15" width="6.8" height="3.6" rx="1.8" fill="#05080F"/><circle cx="38" cy="17" r="6" fill="#EEF4FA"/><rect x="34.6" y="15" width="6.8" height="3.6" rx="1.8" fill="#05080F"/></g><g opacity=".8"><circle cx="15" cy="32" r="6.5" fill="#D8242C"/><rect x="11.4" y="30" width="7.2" height="3.6" rx="1.8" fill="#05080F"/><circle cx="33" cy="32" r="6.5" fill="#D8242C"/><rect x="29.4" y="30" width="7.2" height="3.6" rx="1.8" fill="#05080F"/></g><circle cx="24" cy="21" r="9" fill="#F4F8FC"/><rect x="18" y="17.5" width="12" height="6.4" rx="3.2" fill="#05080F"/><rect x="20.4" y="19" width="2.4" height="3.4" rx="1.2" fill="#9FF4FF"/><rect x="25.2" y="19" width="2.4" height="3.4" rx="1.2" fill="#9FF4FF"/><path d="M24 31v12M19 39l5 4 5-4" stroke="#FFB13D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M6 6l3 3M42 6l-3 3M24 3v4" stroke="#FFD25A" stroke-width="2.2" stroke-linecap="round"/></svg>',
    dog: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M30 12l2-7 3 6M34 12l3-6 2 7" fill="#D8242C" stroke="#D8242C" stroke-width="1.4" stroke-linejoin="round"/><rect x="28" y="11" width="11" height="8" rx="3.4" fill="#D8242C"/><rect x="36" y="14" width="9" height="5" rx="2.2" fill="#D8242C"/><rect x="37" y="17" width="7" height="2.4" rx="1.1" fill="#2B313C"/><rect x="31" y="13" width="3.2" height="1.8" rx=".9" fill="#9FF4FF"/><path d="M29 18l-5 6" stroke="#D8242C" stroke-width="5" stroke-linecap="round"/><rect x="8" y="21" width="22" height="9" rx="4.5" fill="#D8242C"/><rect x="12" y="26.5" width="13" height="3.5" rx="1.7" fill="#2B313C"/><rect x="12" y="19" width="9" height="2.6" rx="1.1" fill="#C9D6E3"/><path d="M9 24.5h20" stroke="#FFD25A" stroke-width=".9"/><path d="M8 23l-4-5" stroke="#D8242C" stroke-width="2.6" stroke-linecap="round"/><path d="M12 29l-2 7 2 6M17 29l1 7-1 6M24 29l-1 7 1 6M28 29l2 7-1 6" stroke="#D8242C" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M11 36.5l2.4 0M18 36.5h1M23 36.5h1M30 36.5h1" stroke="#2B313C" stroke-width="2.6" stroke-linecap="round"/></svg>',
    truck: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="13" width="22" height="2.6" rx="1.3" fill="#C9D6E3"/><path d="M10 13v2.6M14 13v2.6M18 13v2.6M22 13v2.6M26 13v2.6" stroke="#8A97A6" stroke-width="1"/><rect x="31" y="15" width="9" height="3" rx="1.2" fill="#3A4556"/><rect x="31" y="14.6" width="4.5" height="2.4" rx="1" fill="#FF4A3D"/><rect x="35.5" y="14.6" width="4.5" height="2.4" rx="1" fill="#4A8BFF"/><rect x="4" y="18" width="26" height="15" rx="2.5" fill="#D8242C"/><rect x="29" y="19" width="15" height="14" rx="3.5" fill="#D8242C"/><rect x="34" y="21.5" width="8" height="6" rx="1.8" fill="#05080F"/><rect x="37.6" y="22.6" width="2.4" height="3.8" rx="1.2" fill="#9FF4FF"/><rect x="4" y="27.5" width="40" height="2" fill="#fff"/><circle cx="11" cy="35" r="4.2" fill="#121519"/><circle cx="11" cy="35" r="2" fill="#C9D6E3"/><circle cx="22" cy="35" r="4.2" fill="#121519"/><circle cx="22" cy="35" r="2" fill="#C9D6E3"/><circle cx="37" cy="35" r="4.2" fill="#121519"/><circle cx="37" cy="35" r="2" fill="#C9D6E3"/></svg>',
  };
  if (FANT) Object.assign(ICON, {
    robot: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 26c-2 8 2 16 6 18l4-12zM40 26c2 8-2 16-6 18l-4-12z" fill="#B3202F"/><circle cx="24" cy="21" r="12" fill="#F1C7A5"/><path d="M11 20c0-9 6-14 13-14s13 5 13 14l-3-5-2 4-3-7-3 6-3-7-3 6-2-4z" fill="#6B3F22"/><ellipse cx="19.5" cy="23" rx="2" ry="2.6" fill="#3A2416"/><ellipse cx="28.5" cy="23" rx="2" ry="2.6" fill="#3A2416"/><path d="M15 34h18l2 10H13z" fill="#B3202F"/><path d="M20 34l4 5 4-5" fill="#E8B84A"/><path d="M36 46L44 28" stroke="#FFD86A" stroke-width="3" stroke-linecap="round"/><path d="M33 40l6 3" stroke="#E8B84A" stroke-width="2.4" stroke-linecap="round"/></svg>',
    truck: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 22a10 10 0 0 1 20 0v12H14z" fill="#C7CED8"/><path d="M22 6c6 0 9 4 9 8-3-2-6-3-9-2z" fill="#D8242C"/><rect x="16" y="22" width="16" height="3" rx="1" fill="#1B2433"/><path d="M24 25v9" stroke="#1B2433" stroke-width="2"/><path d="M38 8l-14 30" stroke="#E8EEF5" stroke-width="3" stroke-linecap="round"/><path d="M30 30l6 3" stroke="#F2C14E" stroke-width="3" stroke-linecap="round"/></svg>',
    dog: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 18c0-7 5-11 10-11s10 4 10 11v14c-3 3-17 3-20 0z" fill="#F2D27A"/><ellipse cx="24" cy="21" rx="7.5" ry="8.5" fill="#F1C7A5"/><path d="M16.5 20L8 15l8.6 9M31.5 20l8.5-5-8.6 9" fill="#F1C7A5"/><circle cx="21" cy="21" r="1.2" fill="#1A1A1A"/><circle cx="27" cy="21" r="1.2" fill="#1A1A1A"/><path d="M15 31c3 5 15 5 18 0v8H15z" fill="#2F7D46"/><path d="M40 10c-6 8-6 22 0 30" stroke="#8A5A2B" stroke-width="2.4" fill="none"/><path d="M40 10v30" stroke="#EEE" stroke-width=".8"/></svg>',
    helibot: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3l9 17H15z" fill="#5B2A8C"/><rect x="11" y="19" width="26" height="3.4" rx="1.7" fill="#5B2A8C"/><rect x="16" y="16.5" width="16" height="2.4" fill="#F2C14E"/><circle cx="24" cy="10" r="1.6" fill="#FFE27A"/><ellipse cx="24" cy="26" rx="6.5" ry="5.5" fill="#F1C7A5"/><path d="M18 28c2 10 10 10 12 0" fill="#F4F4F4"/><path d="M14 46l4-16h12l4 16z" fill="#5B2A8C"/><path d="M40 14v32" stroke="#8A5A2B" stroke-width="2.4"/><circle cx="40" cy="12" r="4" fill="#7FE6FF"/></svg>',
    truckbot: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="12" cy="11" r="6" fill="#F2F0EA"/><circle cx="36" cy="11" r="6" fill="#F2F0EA"/><circle cx="12" cy="11" r="3" fill="#DCD8D0"/><circle cx="36" cy="11" r="3" fill="#DCD8D0"/><circle cx="24" cy="24" r="16" fill="#F2F0EA"/><ellipse cx="24" cy="31" rx="9" ry="7" fill="#DCD8D0"/><ellipse cx="24" cy="26.5" rx="3" ry="2" fill="#1A1210"/><ellipse cx="24" cy="33" rx="4.6" ry="3.4" fill="#6A1A1A"/><path d="M20.5 30.5l1 2.6 1-2.6M25.5 30.5l1 2.6 1-2.6" fill="#fff"/><circle cx="18" cy="20" r="2.2" fill="#0C0F16"/><circle cx="30" cy="20" r="2.2" fill="#0C0F16"/><path d="M15 16l5 2M33 16l-5 2" stroke="#3A2416" stroke-width="1.6" stroke-linecap="round"/></svg>',
    heli: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M20 22L6 8l4 16zM26 20L40 4l-4 18z" fill="#4A9A3A" stroke="#9E3A18" stroke-width="1"/><ellipse cx="22" cy="28" rx="11" ry="7" fill="#C9472A"/><ellipse cx="22" cy="31" rx="8" ry="3.5" fill="#F0C27A"/><path d="M31 25l7-5 6 3-6 5z" fill="#C9472A"/><circle cx="39" cy="22.5" r="1.3" fill="#FFE27A"/><path d="M11 28C6 32 6 38 2 40" stroke="#C9472A" stroke-width="3" stroke-linecap="round" fill="none"/></svg>',
    delf: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 18L8 3l10 9M38 18l2-15-10 9" fill="#8A5A3A"/><circle cx="24" cy="22" r="14" fill="#8A5A3A"/><path d="M15 26c0 8 4 14 9 14s9-6 9-14z" fill="#E6D2B8"/><ellipse cx="24" cy="29" rx="3.4" ry="2.4" fill="#1A1210"/><path d="M19 35h10l-5 4z" fill="#5A1A1A"/><path d="M20 35l1 2.4 1-2.4M26 35l1 2.4 1-2.4" fill="#fff"/><ellipse cx="18" cy="20" rx="2.6" ry="1.8" fill="#FF3B30"/><ellipse cx="30" cy="20" rx="2.6" ry="1.8" fill="#FF3B30"/><path d="M14 16l6 2M34 16l-6 2" stroke="#3A2416" stroke-width="1.6" stroke-linecap="round"/></svg>',
    spart: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 30c0 8 6 14 18 14s18-6 18-14l-6-6H12z" fill="#A01A22"/><path d="M10 14a14 14 0 0 1 28 0" fill="#26282E"/><circle cx="24" cy="20" r="12" fill="#ECE6D8"/><ellipse cx="19" cy="20" rx="3.6" ry="4.2" fill="#0C0F16"/><ellipse cx="29" cy="20" rx="3.6" ry="4.2" fill="#0C0F16"/><circle cx="19" cy="20.5" r="1.4" fill="#FF3B30"/><circle cx="29" cy="20.5" r="1.4" fill="#FF3B30"/><path d="M22.6 26h2.8L24 28.4z" fill="#0C0F16"/><rect x="18" y="30" width="12" height="4.6" rx="1.6" fill="#ECE6D8"/><path d="M20.5 30v4.6M23 30v4.6M25.5 30v4.6M28 30v4.6" stroke="#0C0F16" stroke-width=".7"/><path d="M8 24l6 4M40 24l-6 4" stroke="#4A4D56" stroke-width="3" stroke-linecap="round"/></svg>',
    cock: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="22" cy="24" r="13" fill="#8AD04A"/><circle cx="18" cy="9" r="3.4" fill="#E0302A"/><circle cx="22.5" cy="8" r="3.6" fill="#E0302A"/><circle cx="27" cy="9.5" r="3.2" fill="#E0302A"/><circle cx="18" cy="23" r="2.2" fill="#3A2A1A"/><circle cx="27" cy="23" r="2.2" fill="#3A2A1A"/><path d="M20 27h6l-3 5z" fill="#FFB42A"/><ellipse cx="23" cy="34" rx="2" ry="3" fill="#E0302A"/><path d="M34 30c6 2 9 6 10 12-4-3-7-4-10-4" fill="#1F7A6A"/><path d="M17 37v6M27 37v6" stroke="#FFB42A" stroke-width="2"/></svg>',
    merge: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M18 22L2 8l3 16 9 2zM30 22L46 8l-3 16-9 2z" fill="#C8402A" stroke="#3E3A48" stroke-width="1.2" stroke-linejoin="round"/><path d="M14 12l-3-8 7 6M34 12l3-8-7 6" fill="#2A2630"/><ellipse cx="24" cy="22" rx="11" ry="10" fill="#3E3A48"/><ellipse cx="24" cy="30" rx="8" ry="6" fill="#3E3A48"/><path d="M18 31h12l-6 4z" fill="#FF8A2A"/><ellipse cx="19" cy="21" rx="2.4" ry="1.4" fill="#FF3B30"/><ellipse cx="29" cy="21" rx="2.4" ry="1.4" fill="#FF3B30"/><path d="M14 38c2 6 18 6 20 0" fill="#3E3A48"/></svg>',
    all: '<svg viewBox="0 0 48 48" aria-hidden="true"><g opacity=".6"><path d="M6 18l3 4 3-6 3 6 3-4-2 8H8z" fill="#F2C14E"/><path d="M30 18l3 4 3-6 3 6 3-4-2 8h-8z" fill="#F2C14E"/></g><path d="M14 16l4 5 3-9 3 9 3-9 3 9 4-5-3 11H17z" fill="#F2C14E" stroke="#B8862B" stroke-width="1"/><path d="M24 30v12M19 38l5 4 5-4" stroke="#FFB13D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
  });
  const nodes = [];
  const node = (k, pos, r = .2, hot = false) => {
    const g = G(...pos); S.add(g);
    g.add(new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: 0x1a0d07, transparent: true, opacity: .85, toneMapped: false })));
    const ringB = glowRing(r, .008, 0x6fc6ff, g), ringO = glowRing(r, .011, 0xffa860, g); ringB.position.z = ringO.position.z = .005;
    let mB, mO;
    if (ICON[k]) { const mk = (glow) => { const c = document.createElement('canvas'); c.width = c.height = 128; const tt = new T.CanvasTexture(c); tt.colorSpace = T.SRGBColorSpace; const im = new Image(); im.onload = () => { const x = c.getContext('2d'); x.shadowColor = glow; x.shadowBlur = 10; x.drawImage(im, 12, 12, 104, 104); tt.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ICON[k].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" ')); return tt; }; mB = mO = mk('rgba(120,210,255,.9)'); }
    else { mB = iconTex(k, '#DDF4FF'); mO = iconTex(k, '#FFE2C4'); }
    const icM = new T.MeshBasicMaterial({ map: mB, transparent: true, depthWrite: false, toneMapped: false });
    const ic = new T.Mesh(new T.PlaneGeometry(r * (ICON[k] ? 1.7 : 1.5), r * (ICON[k] ? 1.7 : 1.5)), icM); ic.position.z = .01; g.add(ic);
    const hB = spr(GLOW, r * 4.2, .35), hO = spr(ORANGE, r * 4.6, .5); hB.position.z = hO.position.z = -.02; g.add(hB, hO);
    g.userData.hot = -1; g.userData.pop = 0;
    g.userData.set = (on) => { if (g.userData.hot === +on) return; g.userData.hot = +on; ringB.visible = hB.visible = !on; ringO.visible = hO.visible = on; icM.map = on ? mO : mB; icM.needsUpdate = true; if (on) g.userData.pop = 1; };
    g.userData.set(hot); nodes.push(g); return g;
  };
  // 고리의 12시 · 3시 · 9시 아이콘 — 3초마다 주황 빛이 12시 → 3시 → 9시 로 돈다
  const clock = [node('fire', [0, 3.22, .05], .2, true), node('doc', [1.62, 1.72, .05]), node('smile', [0, .24, 0]), node('mail', [-1.62, 1.72, .05])];
  // 받침 앞 단추 3개 = 변신 단추(기본 · 헬기 · 소방차). 지금 모습이 주황으로 빛난다
  const FR = FANT ? .2 : .22, FS = FANT ? .55 : .66;
  const FK = FANT ? ['robot', 'truck', 'helibot', 'truckbot', 'dog', 'spart', 'delf', 'heli', 'cock', 'all', 'merge'] : ['robot', 'heli', 'helibot', 'truck', 'truckbot', 'dog', 'all', 'merge'];
  const flowN = FK.map((k, i) => node(k, [(i - (FK.length - 1) / 2) * FS, 4.22, .1], FR, i === 0));
  flowN.forEach(n => n.traverse(o => { o.renderOrder = 10; }));
  const btnLine = new T.Mesh(new T.PlaneGeometry((FK.length - 1) * FS, .006), ADD(0x9fdcff, .5)); btnLine.position.set(0, 4.22, .08); S.add(btnLine);

  /* ── 빛 선(허브 ↔ 아이콘 ↔ 화면, 받침 → 업무 흐름) + 흐르는 빛 알갱이 ── */
  const wires = [];
  const wire = (pts, col = 0x6fc6ff) => {
    const cur = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', 0);
    S.add(new T.Line(new T.BufferGeometry().setFromPoints(cur.getPoints(64)), new T.LineBasicMaterial({ color: col, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })));
    const ln = S.children[S.children.length - 1]; const m = spr(GLOW, .09, 1); S.add(m); wires.push({ cur, ln, m, o: Math.random(), sp: .25 + Math.random() * .2 });
  };
  wire([[-1.18, 1.72, 0], [-1.42, 1.72, .03]]); wire([[1.18, 1.72, 0], [1.42, 1.72, .03]]); wire([[0, 2.9, 0], [0, 3.02, .03]]);
  wire([[-1.62, 1.92, .05], [-1.62, 2.35, -.2], [-1.9, 2.55, -.5]]); wire([[1.62, 1.92, .05], [1.62, 2.35, -.2], [1.95, 2.6, -.5]]);
  wire([[-.2, 3.22, .05], [-1.3, 3.22, -.3], [-1.7, 3.1, -.5]]); wire([[.2, 3.22, .05], [1.3, 3.22, -.3], [1.75, 3.15, -.5]]);
  wire([[-1.62, 1.52, .05], [-1.7, 1.25, -.1], [-2.0, 1.2, -.25]]); wire([[1.62, 1.52, .05], [1.7, 1.25, -.1], [2.0, 1.2, -.25]]);
  wire([[0, 3.42, .05], [0, 4.0, .08]]); wire([[0, .54, 0], [0, .44, 0]]);

  /* ── 유리 화면 4장 ── */
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  const FONT = (getComputedStyle(document.body).fontFamily || '') + ', "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  const folderTex = (name, w, h) => { const draw = (x) => {
    x.clearRect(0, 0, w, h);
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(120,190,255,.16)'); g.addColorStop(1, 'rgba(60,120,255,.06)'); x.fillStyle = g; rr(x, 4, 4, w - 8, h - 8, 26); x.fill();
    x.strokeStyle = 'rgba(150,220,255,.22)'; x.lineWidth = 2; x.stroke();
    // 폴더 그림 + 이름
    x.save(); x.translate(30, 30); x.fillStyle = 'rgba(255,196,90,.95)'; x.shadowColor = 'rgba(255,170,60,.8)'; x.shadowBlur = 10;
    x.beginPath(); x.moveTo(0, 8); x.lineTo(22, 8); x.lineTo(28, 15); x.lineTo(60, 15); x.lineTo(60, 52); x.lineTo(0, 52); x.closePath(); x.fill(); x.restore();
    x.fillStyle = '#fff'; x.shadowColor = 'rgba(80,190,255,.9)'; x.shadowBlur = 12; x.textBaseline = 'middle';
    let fs = 50; do { x.font = `800 ${fs}px ${FONT}`; fs -= 2; } while (x.measureText(name).width > w - 130 && fs > 24);
    x.fillText(name, 106, 62); x.shadowBlur = 0;
    x.save(); x.setLineDash([2, 6]); x.lineCap = 'round'; x.strokeStyle = 'rgba(150,220,255,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(28, 105); x.lineTo(w - 28, 105); x.stroke(); x.restore();
    // 파일 줄
    const n = Math.max(2, Math.floor((h - 140) / 46));
    x.save(); x.setLineDash([1.5, 7]); x.lineCap = 'round'; x.lineWidth = 2;
    for (let i = 0; i < n; i++) { const y = 140 + i * 46; x.fillStyle = 'rgba(170,225,255,.75)'; x.beginPath(); x.arc(38, y, 3, 0, 7); x.fill(); x.strokeStyle = 'rgba(170,225,255,.45)'; x.beginPath(); x.moveTo(54, y); x.lineTo(54 + (w - 100) * [.92, .7, .84, .6, .78][i % 5], y); x.stroke(); }
    x.restore();
  }; const t = tex(w, h, draw); document.fonts && document.fonts.ready.then(() => { draw(t.image.getContext('2d')); t.needsUpdate = true; }); return t; };
  const panels = [];
  const panel = (name, pos, ry, w, h) => {
    const t = folderTex(name, 420, Math.round(420 * h / w));
    const g = G(...pos); g.rotation.y = ry; S.add(g);
    g.add(new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 1, depthWrite: false, toneMapped: false, side: T.DoubleSide, fog: false })));
    const halo = new T.Mesh(new T.PlaneGeometry(w * 1.25, h * 1.25), new T.MeshBasicMaterial({ map: SOFT, transparent: true, opacity: .1, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); halo.position.z = -.02; g.add(halo);
    g.add(new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(w, h)), new T.LineBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .14, blending: T.AdditiveBlending, toneMapped: false })));
    panels.push({ g, y: pos[1], p: Math.random() * 6 });
  };
  panel('공문서작성', [-2.35, 3.0, -.7], .38, 1.15, .95); panel('법령', [2.35, 3.0, -.7], -.38, 1.15, .95);
  panel('KKANG PPT', [-2.55, 1.2, -.45], .55, 1.05, 1.15); panel('예산', [2.55, 1.2, -.45], -.55, 1.05, 1.15);

  /* 반짝이는 먼지(공간감) */
  { const n = phone ? 60 : 140, p = []; for (let i = 0; i < n; i++) p.push((Math.random() - .5) * 9, Math.random() * 4.5, -1.5 - Math.random() * 4); S.add(new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), new T.PointsMaterial({ color: 0x9fd4ff, size: .025, transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false }))); }

  /* ── 로봇: 둥근 머리 + 달걀 몸통 + 작은 손(팔다리 없이 떠 있음) ── */
  const shell = new T.MeshPhysicalMaterial({ color: 0xeef4fa, metalness: .35, roughness: .22, clearcoat: 1, clearcoatRoughness: .06 });
  const visor = new T.MeshPhysicalMaterial({ color: 0x03060c, metalness: .3, roughness: .04, clearcoat: 1, clearcoatRoughness: .02 });
  const dark = new T.MeshPhysicalMaterial({ color: 0x1b2433, metalness: .6, roughness: .3, clearcoat: .6 });
  const eyeM = new T.MeshBasicMaterial({ color: 0x9ff4ff, toneMapped: false });
  const LIFT = 2.0, BASE = 1.72 + LIFT, K = 2.1;
  const bot = G(0, BASE, .15); S.add(bot);
  bot.rotation.order = 'YZX';
  const robotG = G(); bot.add(robotG); const body = G(0, 0, 0); robotG.add(body);
  const egg = new T.Mesh(new T.SphereGeometry(.4, 48, 32), shell); egg.scale.set(1, 1.08, .9); egg.position.y = -.28; body.add(egg);
  const beltR = new T.Mesh(new T.TorusGeometry(.33, .022, 12, 60), ADD(0x6fd3ff, .9)); beltR.rotation.x = Math.PI / 2; beltR.position.y = -.46; body.add(beltR);
  const chest = new T.Mesh(new T.TorusGeometry(.07, .016, 10, 32), eyeM); chest.position.set(0, -.2, .355); body.add(chest);
  const chestG = spr(GLOW, .35, .8); chestG.position.set(0, -.2, .4); body.add(chestG);
  const hands = [-1, 1].map(sx => { const p = G(sx * .42, -.25, 0); body.add(p); const m = new T.Mesh(new T.CapsuleGeometry(.09, .16, 8, 20), shell); m.position.y = -.08; p.add(m); p.rotation.z = sx * .25; return p; });
  const head = G(0, .1, 0); body.add(head);
  const neck = new T.Mesh(new T.CylinderGeometry(.1, .12, .12, 24), dark); neck.position.y = -.03; head.add(neck);
  const skull = new T.Mesh(new RoundedBoxGeometry(.86, .7, .72, 7, .32), shell); skull.position.y = .32; head.add(skull);
  const vis = new T.Mesh(new RoundedBoxGeometry(.68, .44, .24, 6, .12), visor); vis.position.set(0, .32, .27); head.add(vis);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = new T.Mesh(new T.CapsuleGeometry(.05, .06, 6, 16), eyeM); e.position.set(sx * .14, .34, .395); e.scale.z = .4; head.add(e);
    const g = spr(GLOW, .34, .9); g.position.set(sx * .14, .34, .42); head.add(g); eyes.push(e);
    const ear = new T.Mesh(new T.CylinderGeometry(.11, .11, .08, 32), shell); ear.rotation.z = Math.PI / 2; ear.position.set(sx * .45, .32, 0); head.add(ear);
    const er = new T.Mesh(new T.TorusGeometry(.065, .014, 10, 32), eyeM); er.rotation.y = Math.PI / 2; er.position.set(sx * .495, .32, 0); head.add(er);
  }
  const mouth = G(0, .19, .395); head.add(mouth); const mbars = [0, 1, 2, 3, 4].map(n => { const b = new T.Mesh(new T.BoxGeometry(.018, .04, .005), eyeM); b.position.x = (n - 2) * .032; mouth.add(b); return b; }); mouth.visible = false;

  /* ── 변신: 소방헬기 · 소방차 (앞이 +x 쪽, 앞 유리에 깡이 눈) ── */
  const red = new T.MeshPhysicalMaterial({ color: 0xd8242c, metalness: .25, roughness: .28, clearcoat: 1, clearcoatRoughness: .08 });
  const silver = new T.MeshPhysicalMaterial({ color: 0xcfd8e2, metalness: .9, roughness: .22 });
  const tireM = new T.MeshStandardMaterial({ color: 0x121519, roughness: .8 });
  const T119 = tex(256, 128, (x) => { x.font = '900 88px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText('119', 128, 68); });
  const FIREG = radial([[0, 'rgba(255,245,220,1)'], [.25, 'rgba(255,140,50,.75)'], [.6, 'rgba(220,40,20,.3)'], [1, 'rgba(160,20,10,0)']]);
  const REDG = radial([[0, 'rgba(255,230,220,1)'], [.3, 'rgba(255,60,50,.7)'], [1, 'rgba(255,40,40,0)']]);
  const BLUEG = radial([[0, 'rgba(225,240,255,1)'], [.3, 'rgba(60,120,255,.75)'], [1, 'rgba(40,90,255,0)']]);
  const decal = (g, w, h, x, y, z) => { for (const sz of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: T119, transparent: true, depthWrite: false })); m.position.set(x, y, z * sz); if (sz < 0) m.rotation.y = Math.PI; g.add(m); } };
  const faceEyes = (g, x, y, gap) => { for (const sz of [-1, 1]) { const e = new T.Mesh(new T.CapsuleGeometry(.035, .05, 6, 12), eyeM); e.position.set(x, y, sz * gap); e.scale.x = .4; g.add(e); eyes.push(e); const gl = spr(GLOW, .24, .85); gl.position.set(x + .03, y, sz * gap); g.add(gl); } };
  // 소방헬기
  const heliG = G(); bot.add(heliG); const heli = G(); heli.scale.setScalar(.83); heliG.add(heli);
  { const cab = new T.Mesh(new T.SphereGeometry(.42, 40, 28), red); cab.scale.set(1.3, .85, .8); heli.add(cab);
    const belly = new T.Mesh(new T.SphereGeometry(.42, 40, 28), shell); belly.scale.set(1.2, .5, .76); belly.position.y = -.15; heli.add(belly);
    const wind = new T.Mesh(new T.SphereGeometry(.3, 32, 24), visor); wind.scale.set(.85, .72, .98); wind.position.set(.33, .08, 0); heli.add(wind);
    faceEyes(heli, .565, .1, .095);
    const boom = new T.Mesh(new T.CylinderGeometry(.055, .13, .95, 20), red); boom.rotation.z = Math.PI / 2; boom.position.set(-.86, .1, 0); heli.add(boom);
    const fin = new T.Mesh(new RoundedBoxGeometry(.24, .36, .04, 2, .015), red); fin.position.set(-1.3, .25, 0); fin.rotation.z = .35; heli.add(fin);
    const stab = new T.Mesh(new RoundedBoxGeometry(.16, .03, .36, 2, .012), red); stab.position.set(-1.12, .1, 0); heli.add(stab);
    const mast = new T.Mesh(new T.CylinderGeometry(.035, .055, .16, 16), dark); mast.position.set(0, .41, 0); heli.add(mast);
    decal(heli, .34, .17, -.1, .04, .345);
    for (const sz of [-1, 1]) { const sk = new T.Mesh(new T.CapsuleGeometry(.022, .95, 4, 10), silver); sk.rotation.z = Math.PI / 2; sk.position.set(.02, -.47, sz * .27); heli.add(sk);
      for (const sx of [-.24, .26]) { const st = new T.Mesh(new T.CylinderGeometry(.016, .016, .2, 8), silver); st.position.set(sx, -.38, sz * .24); st.rotation.x = sz * .3; heli.add(st); } }
  }
  const rotor = G(0, .5, 0); heli.add(rotor);
  for (let i = 0; i < 4; i++) { const b = G(); b.rotation.y = i * Math.PI / 2; const m = new T.Mesh(new RoundedBoxGeometry(.92, .018, .075, 2, .008), dark); m.position.x = .46; b.add(m); rotor.add(b); }
  { const d = new T.Mesh(new T.CircleGeometry(.94, 48), ADD(0xdff0ff, .07)); d.rotation.x = -Math.PI / 2; rotor.add(d); }
  const tailR = G(-1.32, .3, .05); heli.add(tailR);
  for (let i = 0; i < 2; i++) { const m = new T.Mesh(new T.BoxGeometry(.028, .36, .012), dark); m.rotation.z = i * Math.PI / 2; tailR.add(m); }
  const hBeacon = spr(REDG, .3, 1); hBeacon.position.set(-1.36, .45, 0); heli.add(hBeacon);
  const hLight = spr(GLOW, .3, .8); hLight.position.set(.5, -.22, 0); heli.add(hLight);
  // 소방차
  const truckG = G(); bot.add(truckG); const truck = G(); truck.scale.setScalar(.83); truckG.add(truck);
  const wheels = [];
  { const bodyT = new T.Mesh(new RoundedBoxGeometry(1.05, .6, .62, 3, .05), red); bodyT.position.set(-.3, .06, 0); truck.add(bodyT);
    const cab = new T.Mesh(new RoundedBoxGeometry(.56, .56, .62, 3, .1), red); cab.position.set(.52, .04, 0); truck.add(cab);
    const ws = new T.Mesh(new RoundedBoxGeometry(.07, .25, .5, 2, .03), visor); ws.position.set(.79, .15, 0); truck.add(ws);
    faceEyes(truck, .83, .15, .11);
    const sw = new T.Mesh(new RoundedBoxGeometry(.28, .2, .63, 2, .03), visor); sw.position.set(.52, .16, 0); truck.add(sw);
    const stripe = new T.Mesh(new T.BoxGeometry(1.6, .06, .634), shell); stripe.position.set(.1, -.1, 0); truck.add(stripe);
    decal(truck, .42, .21, -.32, .13, .317);
    for (const sz of [-1, 1]) { const rl = new T.Mesh(new T.BoxGeometry(1.25, .03, .03), silver); rl.position.set(-.22, .42, sz * .15); truck.add(rl); }
    for (let i = 0; i < 10; i++) { const rg = new T.Mesh(new T.BoxGeometry(.022, .022, .3), silver); rg.position.set(-.8 + i * .128, .42, 0); truck.add(rg); }
    const bump = new T.Mesh(new RoundedBoxGeometry(.06, .1, .62, 2, .02), silver); bump.position.set(.81, -.2, 0); truck.add(bump);
    const lbar = new T.Mesh(new RoundedBoxGeometry(.14, .05, .42, 2, .02), dark); lbar.position.set(.52, .345, 0); truck.add(lbar);
    for (const wx of [.5, -.22, -.58]) for (const sz of [-1, 1]) { const w = G(wx, -.23, sz * .29); const ti = new T.Mesh(new T.CylinderGeometry(.14, .14, .1, 24), tireM); ti.rotation.x = Math.PI / 2; w.add(ti); const hb = new T.Mesh(new T.CylinderGeometry(.075, .075, .106, 16), silver); hb.rotation.x = Math.PI / 2; w.add(hb); truck.add(w); wheels.push(w); }
  }
  const sirR = spr(REDG, .34, 1), sirB = spr(BLUEG, .34, 1); sirR.position.set(.52, .39, .13); sirB.position.set(.52, .39, -.13); truck.add(sirR, sirB);
  for (const sz of [-1, 1]) { const hl = spr(GLOW, .2, .9); hl.position.set(.85, -.06, sz * .2); truck.add(hl); }
  const faceEyesZ = (g, x, y, z, gap) => { for (const sx of [-1, 1]) { const e = new T.Mesh(new T.CapsuleGeometry(.032, .045, 6, 12), eyeM); e.position.set(x + sx * gap, y, z); e.scale.z = .4; g.add(e); eyes.push(e); const gl = spr(GLOW, .22, .85); gl.position.set(x + sx * gap, y, z + .02); g.add(gl); } };
  const wheelX = (g, x, y, z, r, w) => { const q = G(x, y, z); const ti = new T.Mesh(new T.CylinderGeometry(r, r, w, 24), tireM); ti.rotation.z = Math.PI / 2; q.add(ti); const hb = new T.Mesh(new T.CylinderGeometry(r * .55, r * .55, w + .006, 16), silver); hb.rotation.z = Math.PI / 2; q.add(hb); g.add(q); return q; };
  const yellow = new T.MeshBasicMaterial({ color: 0xffd25a, toneMapped: false });
  // 소방차 로봇: 빨간 몸 · 헬멧 · 앞 유리 가슴 · 어깨와 무릎에 바퀴 · 등에 사다리
  const tbG = G(); bot.add(tbG); const tb = G(); tbG.add(tb);
  const tbArms = [], tbLegs = [], tbWheels = [];
  { const chest = new T.Mesh(new RoundedBoxGeometry(.66, .5, .42, 3, .07), red); chest.position.y = .08; tb.add(chest);
    const win = new T.Mesh(new RoundedBoxGeometry(.46, .14, .05, 2, .02), visor); win.position.set(0, .24, .21); tb.add(win);
    const grill = new T.Mesh(new RoundedBoxGeometry(.28, .11, .04, 2, .015), silver); grill.position.set(0, -.04, .215); tb.add(grill);
    for (const sx of [-1, 1]) { const hl = new T.Mesh(new RoundedBoxGeometry(.09, .06, .03, 2, .01), yellow); hl.position.set(sx * .24, -.04, .22); tb.add(hl); const g = spr(GLOW, .16, .8); g.position.set(sx * .24, -.04, .25); tb.add(g); }
    decal(tb, .2, .1, 0, .1, .216);
    const belt = new T.Mesh(new RoundedBoxGeometry(.5, .1, .36, 2, .03), dark); belt.position.y = -.22; tb.add(belt);
    const hd = G(0, .5, 0); tb.add(hd);
    const helm = new T.Mesh(new RoundedBoxGeometry(.42, .34, .38, 3, .12), red); hd.add(helm);
    const brim = new T.Mesh(new RoundedBoxGeometry(.5, .04, .46, 2, .015), red); brim.position.set(0, -.1, .02); hd.add(brim);
    const face = new T.Mesh(new RoundedBoxGeometry(.3, .15, .04, 2, .02), visor); face.position.set(0, -.02, .19); hd.add(face);
    faceEyesZ(hd, 0, -.02, .215, .065);
    const sb = new T.Mesh(new RoundedBoxGeometry(.18, .05, .08, 2, .015), dark); sb.position.y = .2; hd.add(sb);
    for (const sx of [-1, 1]) { tbWheels.push(wheelX(tb, sx * .43, .26, 0, .13, .1));
      const arm = G(sx * .43, .16, 0); tb.add(arm); const a = new T.Mesh(new RoundedBoxGeometry(.15, .4, .17, 2, .04), red); a.position.y = -.24; arm.add(a); const h = new T.Mesh(new RoundedBoxGeometry(.13, .1, .14, 2, .03), silver); h.position.y = -.48; arm.add(h); arm.rotation.z = sx * .08; tbArms.push(arm);
      const leg = G(sx * .15, -.32, 0); tb.add(leg); const l = new T.Mesh(new RoundedBoxGeometry(.2, .32, .24, 2, .04), red); l.position.y = -.17; leg.add(l); const f = new T.Mesh(new RoundedBoxGeometry(.24, .08, .3, 2, .02), silver); f.position.set(0, -.36, .03); leg.add(f); tbWheels.push(wheelX(leg, sx * .125, -.18, 0, .08, .06)); tbLegs.push(leg);
      const rl = new T.Mesh(new T.BoxGeometry(.03, .62, .03), silver); rl.position.set(sx * .1, .14, -.23); tb.add(rl); }
    for (let i = 0; i < 6; i++) { const rg = new T.Mesh(new T.BoxGeometry(.2, .022, .022), silver); rg.position.set(0, -.12 + i * .1, -.23); tb.add(rg); }
  }
  const tbR = spr(REDG, .2, 1), tbB = spr(BLUEG, .2, 1); tbR.position.set(-.06, .74, 0); tbB.position.set(.06, .74, 0); tb.add(tbR, tbB);
  // 소방헬기 로봇: 빨강 · 흰 둥근 몸 · 가슴 조종석 · 머리 위 날개 · 등 뒤 꼬리 날개 · 다리는 스키드
  const hbG = G(); bot.add(hbG); const hbt = G(); hbG.add(hbt);
  const hbArms = [];
  { const tor = new T.Mesh(new T.SphereGeometry(.32, 40, 28), red); tor.scale.set(1, 1.05, .85); tor.position.y = .02; hbt.add(tor);
    const bel = new T.Mesh(new T.SphereGeometry(.3, 40, 28), shell); bel.scale.set(.9, .55, .8); bel.position.set(0, -.12, .04); hbt.add(bel);
    const dome = new T.Mesh(new T.SphereGeometry(.15, 32, 20), visor); dome.scale.set(1, .8, .5); dome.position.set(0, .1, .25); hbt.add(dome);
    decal(hbt, .2, .1, 0, -.13, .265);
    const hd = G(0, .5, 0); hbt.add(hd);
    const sk = new T.Mesh(new RoundedBoxGeometry(.4, .3, .33, 4, .13), shell); hd.add(sk);
    const cap = new T.Mesh(new RoundedBoxGeometry(.42, .1, .35, 3, .05), red); cap.position.y = .12; hd.add(cap);
    const vz = new T.Mesh(new RoundedBoxGeometry(.3, .14, .05, 2, .03), visor); vz.position.set(0, -.01, .16); hd.add(vz);
    faceEyesZ(hd, 0, -.01, .19, .065);
    const ms = new T.Mesh(new T.CylinderGeometry(.025, .035, .12, 12), dark); ms.position.y = .22; hd.add(ms);
    const boom = new T.Mesh(new T.CylinderGeometry(.03, .06, .52, 16), red); boom.rotation.x = -1.1; boom.position.set(0, .06, -.32); hbt.add(boom);
    const fin = new T.Mesh(new RoundedBoxGeometry(.03, .2, .14, 2, .01), red); fin.position.set(0, .22, -.56); hbt.add(fin);
    for (const sx of [-1, 1]) { const arm = G(sx * .36, .12, 0); hbt.add(arm); const a = new T.Mesh(new T.CapsuleGeometry(.07, .22, 6, 14), red); a.position.y = -.17; arm.add(a); const h = new T.Mesh(new T.SphereGeometry(.075, 20, 14), shell); h.position.y = -.35; arm.add(h); arm.rotation.z = sx * .2; hbArms.push(arm);
      const st = new T.Mesh(new T.CylinderGeometry(.028, .028, .3, 10), silver); st.position.set(sx * .14, -.42, 0); hbt.add(st);
      const sk2 = new T.Mesh(new T.CapsuleGeometry(.03, .38, 4, 10), silver); sk2.rotation.x = Math.PI / 2; sk2.position.set(sx * .16, -.6, .04); hbt.add(sk2); }
  }
  const hbRotor = G(0, .79, 0); hbt.add(hbRotor);
  for (let i = 0; i < 4; i++) { const b = G(); b.rotation.y = i * Math.PI / 2; const m = new T.Mesh(new RoundedBoxGeometry(.58, .014, .06, 2, .006), dark); m.position.x = .29; b.add(m); hbRotor.add(b); }
  { const d = new T.Mesh(new T.CircleGeometry(.6, 40), ADD(0xdff0ff, .07)); d.rotation.x = -Math.PI / 2; hbRotor.add(d); }
  const hbTail = G(.03, .24, -.6); hbt.add(hbTail);
  for (let i = 0; i < 2; i++) { const m = new T.Mesh(new T.BoxGeometry(.012, .22, .025), dark); m.rotation.x = i * Math.PI / 2; hbTail.add(m); }
  const hbBeacon = spr(REDG, .2, 1); hbBeacon.position.set(0, .33, -.58); hbt.add(hbBeacon);
  const dogM = new T.MeshPhysicalMaterial({ color: 0xd8242c, metalness: .35, roughness: .3, clearcoat: 1, clearcoatRoughness: .08 });
  const tanM = new T.MeshPhysicalMaterial({ color: 0x2b313c, metalness: .8, roughness: .3, clearcoat: .8 });
  const dgG = G(); bot.add(dgG); const dg = G(); dgG.add(dg);
  const dgLegs = []; let dgHead, dgTail;
  { const torso = new T.Mesh(new T.CapsuleGeometry(.19, .62, 8, 20), dogM); torso.rotation.z = Math.PI / 2; torso.position.y = .1; dg.add(torso);
    const chest = new T.Mesh(new T.SphereGeometry(.23, 28, 20), dogM); chest.scale.set(1.1, 1, .9); chest.position.set(.32, .12, 0); dg.add(chest);
    const belly = new T.Mesh(new T.CapsuleGeometry(.12, .4, 6, 16), tanM); belly.rotation.z = Math.PI / 2; belly.position.set(.1, -.03, 0); belly.scale.set(1, 1, 1.2); dg.add(belly);
    for (const sz of [-1, 1]) { const st = new T.Mesh(new T.BoxGeometry(.7, .025, .01), yellow); st.position.set(0, .2, sz * .19); dg.add(st); }
    const pack = new T.Mesh(new RoundedBoxGeometry(.3, .08, .2, 2, .03), silver); pack.position.set(-.02, .3, 0); dg.add(pack);
    const neck = new T.Mesh(new T.CylinderGeometry(.08, .12, .34, 16), dogM); neck.position.set(.5, .32, 0); neck.rotation.z = -.65; dg.add(neck);
    const hd = G(.66, .5, 0); dg.add(hd); dgHead = hd;
    const sk = new T.Mesh(new RoundedBoxGeometry(.28, .18, .19, 3, .07), dogM); hd.add(sk);
    const sn = new T.Mesh(new RoundedBoxGeometry(.26, .11, .13, 3, .045), dogM); sn.position.set(.2, -.04, 0); hd.add(sn);
    const muz = new T.Mesh(new RoundedBoxGeometry(.16, .05, .135, 2, .02), tanM); muz.position.set(.24, -.08, 0); hd.add(muz);
    const nose = new T.Mesh(new T.SphereGeometry(.035, 14, 10), visor); nose.position.set(.34, -.025, 0); hd.add(nose);
    for (const sz of [-1, 1]) {
      const e = new T.Mesh(new T.CapsuleGeometry(.022, .05, 6, 12), eyeM); e.rotation.z = Math.PI / 2; e.position.set(.07, .03, sz * .097); e.scale.z = .4; hd.add(e); eyes.push(e);
      const gl = spr(GLOW, .18, .85); gl.position.set(.07, .03, sz * .11); hd.add(gl);
      const brow = new T.Mesh(new T.BoxGeometry(.06, .02, .01), tanM); brow.position.set(.07, .07, sz * .097); hd.add(brow);
      const ear = new T.Mesh(new T.ConeGeometry(.05, .22, 4), dogM); ear.position.set(-.05, .18, sz * .06); ear.rotation.set(sz * -.2, 0, .12); hd.add(ear);
      for (const fx of [.34, -.34]) { const hip = G(fx, -.02, sz * .14); dg.add(hip);
        const up = new T.Mesh(new T.CapsuleGeometry(.055, .2, 6, 14), dogM); up.position.y = -.14; hip.add(up);
        const jt = new T.Mesh(new T.SphereGeometry(.05, 14, 10), silver); jt.position.y = -.27; hip.add(jt);
        const kn = G(0, -.27, 0); hip.add(kn); const lo = new T.Mesh(new T.CapsuleGeometry(.04, .17, 6, 12), tanM); lo.position.y = -.12; kn.add(lo);
        const paw = new T.Mesh(new RoundedBoxGeometry(.11, .05, .09, 2, .02), dogM); paw.position.set(.02, -.27, 0); kn.add(paw);
        dgLegs.push({ hip, kn, ph: (fx > 0) === (sz > 0) ? 0 : Math.PI }); } }
    const tail = new T.Mesh(new T.CapsuleGeometry(.03, .12, 4, 10), dogM); tail.position.set(-.55, .24, 0); tail.rotation.z = .9; dg.add(tail); dgTail = tail;
  }
  const dgR = spr(REDG, .18, 1), dgB = spr(BLUEG, .18, 1); dgR.position.set(-.08, .38, .05); dgB.position.set(.04, .38, -.05); dg.add(dgR, dgB);
  const stG = G(); bot.add(stG); const st = G(); stG.add(st); const stLegs = [], stArms = []; let stFlag, stTop, stNoz;
  { const brick = new T.MeshPhysicalMaterial({ color: 0xc8262c, metalness: .2, roughness: .45, clearcoat: .7 });
    const body = new T.Mesh(new RoundedBoxGeometry(1.3, 1.15, .8, 3, .06), brick); body.position.y = .08; st.add(body);
    const trim = new T.Mesh(new RoundedBoxGeometry(1.42, .1, .9, 2, .03), shell); trim.position.y = .7; st.add(trim);
    const roof = new T.Mesh(new RoundedBoxGeometry(1.24, .1, .74, 2, .03), dark); roof.position.y = .8; st.add(roof);
    const sign = new T.Mesh(new RoundedBoxGeometry(.62, .2, .03, 2, .02), shell); sign.position.set(0, .54, .41); st.add(sign); decal(st, .42, .17, 0, .54, .43);
    const hd = G(0, .29, .41); hd.scale.setScalar(1.8); st.add(hd);
    const vz = new T.Mesh(new RoundedBoxGeometry(.46, .11, .03, 2, .02), visor); hd.add(vz); faceEyesZ(hd, 0, 0, .02, .1);
    for (const x of [-.42, 0, .42]) { const dr = new T.Mesh(new RoundedBoxGeometry(.34, .44, .03, 2, .015), silver); dr.position.set(x, -.24, .41); st.add(dr);
      for (let k = 0; k < 5; k++) { const ln = new T.Mesh(new T.BoxGeometry(.3, .012, .01), dark); ln.position.set(x, -.42 + k * .085, .43); st.add(ln); }
      const lt = spr(GLOW, .14, .7); lt.position.set(x, .02, .44); st.add(lt); }
    const tw = new T.Mesh(new RoundedBoxGeometry(.3, .62, .3, 2, .04), brick); tw.position.set(-.42, 1.13, -.12); st.add(tw);
    const twc = new T.Mesh(new T.ConeGeometry(.25, .2, 4), dark); twc.rotation.y = Math.PI / 4; twc.position.set(-.42, 1.54, -.12); st.add(twc);
    const twW = new T.Mesh(new RoundedBoxGeometry(.16, .1, .02, 2, .01), visor); twW.position.set(-.42, 1.22, .035); st.add(twW);
    for (const sx of [-1, 1]) {
      const arm = G(sx * .74, .45, 0); st.add(arm); const a = new T.Mesh(new RoundedBoxGeometry(.2, .55, .22, 2, .05), brick); a.position.y = -.3; arm.add(a);
      const h = new T.Mesh(new RoundedBoxGeometry(.18, .14, .2, 2, .04), silver); h.position.y = -.64; arm.add(h); arm.rotation.z = sx * .12; stArms.push(arm);
      const leg = G(sx * .32, -.5, 0); st.add(leg); const l = new T.Mesh(new RoundedBoxGeometry(.28, .42, .3, 2, .05), silver); l.position.y = -.22; leg.add(l);
      const f = new T.Mesh(new RoundedBoxGeometry(.36, .1, .42, 2, .03), dark); f.position.set(0, -.47, .05); leg.add(f); stLegs.push(leg); }
  }
  { const brick = st.children[0].material, glowM = ADD(0x7fd8ff, .9);
    const led = new T.Mesh(new T.BoxGeometry(1.44, .022, .92), glowM); led.position.y = .645; st.add(led);
    const led2 = new T.Mesh(new T.BoxGeometry(1.26, .018, .76), ADD(0xffb13d, .8)); led2.position.y = .86; st.add(led2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const pl = new T.Mesh(new T.BoxGeometry(.06, 1.12, .06), shell); pl.position.set(sx * .64, .08, sz * .39); st.add(pl); }
    for (const sx of [-1, 1]) { const w = new T.Mesh(new RoundedBoxGeometry(.16, .14, .02, 2, .015), yellow); w.position.set(sx * .5, .29, .41); st.add(w); const wg = spr(GLOW, .3, .55); wg.position.set(sx * .5, .29, .44); st.add(wg);
      const fr = new T.Mesh(new T.BoxGeometry(.2, .02, .03), shell); fr.position.set(sx * .5, .2, .415); st.add(fr); }
    const em = new T.Mesh(new T.CircleGeometry(.075, 28), yellow); em.position.set(0, .07, .421); st.add(em); const emg = spr(GLOW, .28, .7); emg.position.set(0, .07, .44); st.add(emg);
    const fl = new T.Mesh(new T.ConeGeometry(.04, .09, 12), red); fl.position.set(0, .075, .425); fl.rotation.x = Math.PI / 2; fl.scale.set(1, 1, .3); st.add(fl);
    for (const sy of [-1, 1]) { const rl = new T.Mesh(new T.BoxGeometry(.025, 1.05, .025), silver); rl.position.set(.665, .08, sy * .1); st.add(rl); }
    for (let i = 0; i < 8; i++) { const rg = new T.Mesh(new T.BoxGeometry(.025, .018, .2), silver); rg.position.set(.665, -.4 + i * .135, 0); st.add(rg); }
    const ant = new T.Mesh(new T.CylinderGeometry(.012, .012, .5, 8), silver); ant.position.set(.5, 1.1, -.22); st.add(ant);
    const flag = new T.Mesh(new T.PlaneGeometry(.22, .13), new T.MeshStandardMaterial({ color: 0xff3b30, side: T.DoubleSide, roughness: .6 })); flag.position.set(.61, 1.27, -.22); st.add(flag); stFlag = flag;
    const twR = spr(REDG, .36, 1); twR.position.set(-.42, 1.7, -.12); st.add(twR); stTop = twR;
    stArms.forEach((arm, i) => { const sp = new T.Mesh(new RoundedBoxGeometry(.32, .16, .34, 2, .06), silver); sp.position.y = .04; arm.add(sp); const sl = new T.Mesh(new T.BoxGeometry(.33, .02, .35), glowM); sl.position.y = -.04; arm.add(sl);
      const cuff = new T.Mesh(new T.BoxGeometry(.22, .04, .24), yellow); cuff.position.y = -.54; arm.add(cuff); });
    { const nz = new T.Mesh(new T.CylinderGeometry(.035, .06, .26, 14), yellow); nz.rotation.x = Math.PI / 2; nz.position.set(0, -.7, .14); stArms[1].add(nz); const ng = spr(GLOW, .2, .6); ng.position.set(0, -.7, .3); stArms[1].add(ng); stNoz = ng; }
    stLegs.forEach(leg => { const kn = new T.Mesh(new T.SphereGeometry(.1, 18, 12), dark); kn.position.y = -.02; leg.add(kn); const kg = spr(GLOW, .22, .6); kg.position.set(0, -.02, .12); leg.add(kg);
      const ys = new T.Mesh(new T.BoxGeometry(.3, .03, .02), yellow); ys.position.set(0, -.3, .155); leg.add(ys); const toe = new T.Mesh(new RoundedBoxGeometry(.36, .06, .1, 2, .02), silver); toe.position.set(0, -.49, .24); leg.add(toe); });
    for (const x of [-.42, 0, .42]) { const tg = spr(GLOW, .3, .35); tg.position.set(x, -.44, .43); st.add(tg); }
  }
  const stR = spr(REDG, .3, 1), stB = spr(BLUEG, .3, 1); stR.position.set(.2, .92, .1); stB.position.set(.45, .92, .1); st.add(stR, stB);
  let FANTF = null; const CL = FANT ? ['truck', 'helibot', 'truckbot', 'dog', 'spart', 'delf', 'heli', 'cock'] : ['heli', 'helibot', 'truck', 'truckbot', 'dog'];
  /* ── 판타지 에이전트: 군주 · 기사 · 마법사 · 버그베어 · 요정 · 데스나이트 · 늑대인간 · 드레이크 · 코카트리스 · 거대한 흑룡 (직접 디자인) ── */
  const PARTS = {}; let fph = 0, wizOrb = null, lordIn = null, lordHead = null, lordArms = null;
  if (FANT) {
    const M = (c, m = .1, r = .5, cc = .3, o = {}) => new T.MeshPhysicalMaterial(Object.assign({ color: c, metalness: m, roughness: r, clearcoat: cc }, o));
    const gold = M(0xe8b84a, .9, .25, .6), steel = M(0xc7ced8, .95, .2, .5); let skin = M(0xf1c7a5, 0, .6, .1); const brown = M(0x6b4226, .1, .7, .1), dkb = M(0x2a2420, .2, .6, .2);
    const eyeD = new T.MeshBasicMaterial({ color: 0x1a1a1a }), eyeR = new T.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false }), eyeY = new T.MeshBasicMaterial({ color: 0xffc24a, toneMapped: false });
    const PURG = radial([[0, 'rgba(240,220,255,1)'], [.3, 'rgba(150,80,255,.6)'], [1, 'rgba(110,40,220,0)']]);
    const add = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; };
    const cape = (g, mat, y, h, r0, r1) => add(g, new T.CylinderGeometry(r0, r1, h, 20, 1, true, Math.PI * .62, Math.PI * .76), Object.assign(mat.clone(), { side: T.DoubleSide }), 0, y, 0);
    /* 큰 머리 · 큰 눈 · 짧은 몸의 피규어(2등신) 모양. 반짝이는 비닐 재질 */
    const V = (c, o = {}) => M(c, 0, .32, 1, Object.assign({ clearcoatRoughness: .12, sheen: .3 }, o));
    const skinF = V(0xe9b48e, { clearcoat: .2, sheen: 0, roughness: .55 }); skin = skinF;
    const CH = 1.25, white = new T.MeshBasicMaterial({ color: 0xffffff }), pupil = V(0x0c0f16, { roughness: .1 }), blushM = new T.MeshBasicMaterial({ color: 0xff8a9a, transparent: true, opacity: .45 }), mouthM = V(0x7a2a2a);
    const sph = (r, a = 0, b = Math.PI * 2, c = 0, d = Math.PI) => new T.SphereGeometry(r, 40, 30, a, b, c, d);
    function face(head, o) { // 큰 눈(홍채 · 눈동자 · 반짝임) · 볼 · 입
      for (const sx of [-1, 1]) { const e = G(sx * .105, -.02, .262); e.rotation.y = sx * .32; head.add(e);
        add(e, sph(.064), V(o.iris || 0x3a7bd5), 0, 0, 0).scale.set(.78, 1.08, .32); add(e, sph(.04), pupil, 0, -.006, .012).scale.set(.78, 1.08, .32);
        add(e, sph(.017), white, .018 * sx, .03, .024); add(e, sph(.009), white, -.016 * sx, -.022, .024); if (o.lash !== false) add(e, new T.TorusGeometry(.055, .008, 6, 16, Math.PI * .8), pupil, 0, .012, .012, 0, 0, Math.PI * .1).scale.set(.85, 1, .3);
        eyes.push(e); add(head, new T.CircleGeometry(.04, 20), blushM, sx * .18, -.1, .24, 0, sx * .55); }
      if (o.girl) { add(head, new T.TorusGeometry(.03, .009, 6, 14, Math.PI), V(0xe0506a), 0, -.13, .282, 0, 0, Math.PI); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) add(head, new T.BoxGeometry(.012, .035, .006), pupil, sx * (.14 + k * .018), .055 - k * .004, .245 - k * .01, 0, sx * .4, -sx * (.5 + k * .3)); }
      else add(head, new T.TorusGeometry(.028, .007, 6, 14, Math.PI), mouthM, 0, -.13, .282, 0, 0, Math.PI);
      if (o.fang) add(head, new T.ConeGeometry(.01, .025, 6), white, .015, -.145, .283, Math.PI);
    }
    function hair(head, mat, o = {}) { // 머리 위 덮개 · 뒷머리 · (긴 머리) 옆머리 · 앞머리
      add(head, sph(.318, 0, Math.PI * 2, 0, Math.PI * .4), mat, 0, .012, 0);
      add(head, sph(.322, Math.PI, Math.PI, 0, Math.PI * (o.long ? .86 : .7)), mat, 0, 0, -.004);
      for (let k = -2; k <= 2; k++) add(head, new T.ConeGeometry(.07, .16, 10), mat, k * .075, .2 - Math.abs(k) * .02, .23 - Math.abs(k) * .03, -2.5 + Math.abs(k) * .05, 0, k * .18);
      if (o.long) for (const sx of [-1, 1]) { add(head, new T.CapsuleGeometry(.075, .3, 8, 14), mat, sx * .25, -.2, -.02, 0, 0, sx * .1); add(head, new T.CapsuleGeometry(.12, .25, 8, 14), mat, sx * .12, -.3, -.2, .25); }
    }
    function spiky(head, mat) { // 삐죽삐죽한 머리 + 위로 솟은 한 가닥
      hair(head, mat);
      for (let k = 0; k < 9; k++) { const a = -1.2 + k * .3; add(head, new T.ConeGeometry(.075, .22, 10), mat, Math.sin(a) * .25, .2 + Math.cos(a) * .06, -.05 - Math.abs(Math.sin(a)) * .05, -.5, 0, -a * .9); }
      for (let k = 0; k < 5; k++) { const a = -1 + k * .5; add(head, new T.ConeGeometry(.08, .24, 10), mat, Math.sin(a) * .2, .05, -.25, -1.9, 0, a * .4); }
      add(head, new T.TorusGeometry(.06, .016, 8, 16, Math.PI * 1.4), mat, .02, .36, .02, 0, 0, .6);
    }
    function hum(o) { // 2등신 몸
      const g = G(), arms = [], body = G(); body.scale.setScalar(CH); g.add(body);
      if (!o.robe) for (const sx of [-1, 1]) { const leg = G(sx * .085, -.36, 0); leg.name = 'tleg'; leg.userData.s = sx; add(leg, new T.CapsuleGeometry(.07, .08, 8, 14), o.bottom, 0, -.06, 0); add(leg, sph(.085, 0, Math.PI * 2, 0, Math.PI / 2), o.boots, 0, -.13, .02).scale.set(1, .9, 1.35); body.add(leg); }
      else { add(body, new T.ConeGeometry(.27, .42, 28, 1, true), Object.assign(o.top.clone(), { side: T.DoubleSide }), 0, -.36, 0); add(body, new T.TorusGeometry(.265, .02, 8, 32), gold, 0, -.565, 0, Math.PI / 2); }
      add(body, sph(.2), o.top, 0, -.22, 0).scale.set(1, 1.05, .85);
      add(body, new T.TorusGeometry(.17, .025, 8, 28), o.belt || dkb, 0, -.3, 0, Math.PI / 2).scale.set(1, .85, 1);
      for (const sx of [-1, 1]) { const arm = G(sx * .19, -.1, 0); arm.name = 'tarm'; arm.userData.s = -sx; add(arm, new T.CapsuleGeometry(.055, .1, 8, 12), o.arm || o.top, 0, -.08, 0); add(arm, sph(.062), o.hand || skin, 0, -.17, 0); arm.rotation.z = sx * .35; body.add(arm); arms.push(arm); }
      const head = G(0, .2, 0); body.add(head); add(head, sph(.3), o.face || skin).scale.set(1, .96, .96);
      if (o.ears !== false && !o.helm) for (const sx of [-1, 1]) add(head, sph(.05), o.face || skin, sx * .29, -.03, 0).scale.set(.5, 1, .8);
      if (o.eyes !== false) face(head, o);
      return { g, head, arms, body };
    }
    // 1. 군주(기본): 갈색 삐죽 머리 · 붉은 갑옷과 금 장식 · 붉은 망토 · 빛나는 금빛 검
    const lordG = G(); bot.add(lordG); lordIn = G(); lordG.add(lordIn);
    { const roy = V(0xb3202f), gd = V(0xe8b84a, { metalness: .8, roughness: .22 }), L = hum({ top: roy, arm: V(0x8a1824), bottom: V(0x5a1018), boots: gd, hand: V(0x3a2618), belt: gd, iris: 0x5a3a22 }); lordIn.add(L.g); lordHead = L.head; lordArms = L.arms;
      spiky(L.head, V(0x6b3f22));
      for (const sx of [-1, 1]) { add(L.body, sph(.1), roy, sx * .19, -.07, 0).scale.set(1.15, .75, 1.05); add(L.body, new T.TorusGeometry(.085, .014, 6, 20, Math.PI), gd, sx * .19, -.04, 0, 0, Math.PI / 2, 0); }
      add(L.body, new T.CylinderGeometry(.07, .05, .14, 6), gd, 0, -.2, .15, .25).scale.set(1, 1, .3); add(L.body, sph(.025), V(0xd8242c, { roughness: .05 }), 0, -.17, .19);
      cape(L.body, roy, -.25, .52, .2, .34); add(L.body, new T.TorusGeometry(.14, .03, 10, 28), gd, 0, -.08, 0, Math.PI / 2);
      const sw = G(0, -.17, .04); L.arms[1].add(sw); add(sw, new T.BoxGeometry(.045, .012, .5), V(0xffe08a, { emissive: 0xffb02a, emissiveIntensity: .9, metalness: .6, roughness: .1 }), 0, 0, .31); add(sw, new T.BoxGeometry(.03, .016, .48), ADD(0xfff2b0, .7), 0, .006, .31);
      add(sw, new T.BoxGeometry(.17, .03, .035), gd, 0, 0, .05); add(sw, sph(.025), V(0xd8242c), 0, 0, .05); const gl = spr(GLOW, .55, .7); gl.material.color = new T.Color(0xffc860); gl.position.z = .32; sw.add(gl); }
    // 2. 기사: 갈색 머리 · 은빛 판금 갑옷 · 남색 옷 · 금 문양 파란 방패 · 긴 검 (옆을 보고 걷는다)
    const knightG = G(); bot.add(knightG);
    { const arm = V(0xd4dbe4, { metalness: .75, roughness: .2 }), blu = V(0x243a78), L = hum({ top: arm, bottom: blu, boots: arm, arm, hand: V(0x3a3f4a), belt: V(0x6b4226), iris: 0x5a3a22 }); knightG.add(L.g);
      spiky(L.head, V(0xc27a3e));
      for (const sx of [-1, 1]) { add(L.body, sph(.1), arm, sx * .19, -.06, 0).scale.set(1.15, .75, 1.05); add(L.body, new T.TorusGeometry(.09, .012, 6, 20, Math.PI), gold, sx * .19, -.03, 0, 0, Math.PI / 2, 0); }
      add(L.body, new T.BoxGeometry(.1, .12, .012), V(0xe8eef5, { metalness: .9, roughness: .1 }), 0, -.21, .172); add(L.body, new T.BoxGeometry(.014, .1, .014), gold, 0, -.21, .18);
      cape(L.body, blu, -.27, .42, .19, .28);
      const sw = G(0, -.17, .03); L.arms[1].add(sw); add(sw, new T.BoxGeometry(.045, .012, .55), V(0xf4f8fc, { metalness: .95, roughness: .06 }), 0, 0, .33); add(sw, new T.BoxGeometry(.18, .03, .03), gold, 0, 0, .05); add(sw, sph(.024), gold, 0, 0, -.02);
      const sh = G(.02, -.14, .08); L.arms[0].add(sh); const ks = new T.Shape(); ks.moveTo(-.15, .16); ks.lineTo(.15, .16); ks.quadraticCurveTo(.16, -.05, 0, -.22); ks.quadraticCurveTo(-.16, -.05, -.15, .16);
      const shm = add(sh, new T.ExtrudeGeometry(ks, { depth: .025, bevelEnabled: true, bevelSize: .018, bevelThickness: .012, bevelSegments: 3 }), V(0x2a5bd7)); shm.rotation.y = Math.PI / 2;
      const ke = new T.Shape(); ke.moveTo(-.165, .175); ke.lineTo(.165, .175); ke.quadraticCurveTo(.175, -.06, 0, -.24); ke.quadraticCurveTo(-.175, -.06, -.165, .175); const kh = new T.Path(); kh.moveTo(-.14, .15); kh.quadraticCurveTo(-.14, -.05, 0, -.2); kh.quadraticCurveTo(.14, -.05, .14, .15); kh.lineTo(-.14, .15); ke.holes.push(kh);
      const rim = add(sh, new T.ExtrudeGeometry(ke, { depth: .04, bevelEnabled: false }), V(0xc7ced8, { metalness: .9, roughness: .2 })); rim.rotation.y = Math.PI / 2; rim.position.x = -.008;
      const fl2 = G(.05, 0, 0); fl2.rotation.y = Math.PI / 2; sh.add(fl2); add(fl2, new T.BoxGeometry(.03, .22, .02), gold, 0, -.02, 0); add(fl2, new T.BoxGeometry(.16, .03, .02), gold, 0, .05, 0); add(fl2, new T.ConeGeometry(.04, .07, 4), gold, 0, .14, 0); for (const sx of [-1, 1]) add(fl2, sph(.03), gold, sx * .07, .1, 0); }
    // 3. 요정: 금발 긴 머리 · 뾰족 귀 · 나뭇잎 머리 장식 · 초록 잎 옷 · 반투명 날개 · 빛나는 화살을 건 활
    const elfG = G(); bot.add(elfG);
    { const grn = V(0x4fae4a), leaf = V(0x7ccf5a, { side: T.DoubleSide }), L = hum({ top: grn, arm: skin, bottom: skin, boots: V(0x3f8a3a), belt: V(0x8a5a2b), iris: 0x2f9a4a, ears: false, girl: true }); elfG.add(L.g);
      for (const sx of [-1, 1]) add(L.head, new T.ConeGeometry(.055, .26, 12), skin, sx * .31, .04, -.02, 0, 0, -sx * 1.25);
      const hy = V(0xf2d57a); hair(L.head, hy, { long: true }); for (const sx of [-1, 1]) add(L.head, new T.CapsuleGeometry(.08, .55, 8, 14), hy, sx * .28, -.45, -.1, .12, 0, sx * .1); add(L.head, new T.CapsuleGeometry(.17, .6, 8, 14), hy, 0, -.46, -.22, .22);
      for (const [x, r] of [[-.14, .5], [-.07, -.2]]) { const lf = add(L.head, new T.SphereGeometry(.07, 16, 10), leaf, x, .29, .1, 0, 0, r); lf.scale.set(.45, 1, .12); }
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const lf = add(L.body, new T.SphereGeometry(.09, 14, 8), leaf, Math.sin(a) * .17, -.38, Math.cos(a) * .15, .3 * Math.cos(a), 0, -.3 * Math.sin(a)); lf.scale.set(.6, 1, .15); lf.rotation.y = a; }
      const wm = new T.MeshPhysicalMaterial({ color: 0xbff2ff, transparent: true, opacity: .45, roughness: .05, transmission: .3, clearcoat: 1, side: T.DoubleSide, depthWrite: false, emissive: 0x6fdcff, emissiveIntensity: .25 });
      for (const sx of [-1, 1]) { const w = G(sx * .06, -.05, -.17); w.name = 'wingZ'; w.userData.s = sx; L.body.add(w); for (const [y, sc, r] of [[.1, 1, .5], [-.1, .7, -.2]]) { const m = add(w, new T.SphereGeometry(.2, 20, 12), wm, sx * .2 * sc, y, 0, 0, 0, sx * r); m.scale.set(1.1 * sc, .55 * sc, .04); } }
      const bow = G(0, -.17, .08); L.arms[0].add(bow); add(bow, new T.TorusGeometry(.24, .015, 8, 30, Math.PI), V(0x9a7a2a, { metalness: .5 }), 0, 0, 0, 0, Math.PI / 2, Math.PI / 2); add(bow, new T.BoxGeometry(.004, .48, .004), white, 0, 0, 0);
      add(bow, new T.CylinderGeometry(.007, .007, .5, 6), V(0xfff2b0, { emissive: 0xffc23a, emissiveIntensity: 1 }), 0, 0, .2, Math.PI / 2); add(bow, new T.ConeGeometry(.02, .06, 6), V(0xffe08a, { emissive: 0xffb02a, emissiveIntensity: 1.2 }), 0, 0, .47, Math.PI / 2); const ag = spr(GLOW, .3, .8); ag.material.color = new T.Color(0xffd070); ag.position.z = .47; bow.add(ag); }
    // 4. 마법사: 갈색 긴 머리 여자 · 흰 옷과 보라 소매 · 금 장식 · 초승달 지팡이의 푸른 빛 구슬 (떠다닌다)
    const wizG = G(); bot.add(wizG);
    { const wht = V(0xf6f2ff), pur = V(0x8a5ad0), L = hum({ robe: true, top: wht, arm: pur, iris: 0x5a3a22, girl: true }); wizG.add(L.g);
      const hr = V(0x8a5230); hair(L.head, hr, { long: true }); for (const sx of [-1, 1]) add(L.head, new T.CapsuleGeometry(.1, .55, 8, 14), hr, sx * .27, -.42, -.1, .1, 0, sx * .1); add(L.head, new T.CapsuleGeometry(.17, .55, 8, 14), hr, 0, -.44, -.24, .2);
      add(L.body, new T.CylinderGeometry(.06, .06, .3, 4), pur, 0, -.38, .2, .3).scale.set(1, 1, .2); add(L.body, new T.TorusGeometry(.12, .02, 8, 24), gold, 0, -.08, 0, Math.PI / 2); add(L.body, new T.TorusGeometry(.17, .02, 8, 24), gold, 0, -.3, 0, Math.PI / 2); add(L.body, sph(.03), V(0x8a5ad0, { roughness: .05 }), 0, -.3, .17);
      for (const a of L.arms) add(a, new T.ConeGeometry(.09, .12, 16, 1, true), Object.assign(pur.clone(), { side: T.DoubleSide }), 0, -.14, 0);
      const st2 = G(0, -.17, .05); L.arms[1].add(st2); add(st2, new T.CylinderGeometry(.016, .02, .85, 10), V(0x1a1a22), 0, .22, 0); add(st2, new T.CylinderGeometry(.024, .024, .06, 10), gold, 0, .5, 0);
      add(st2, new T.TorusGeometry(.1, .016, 8, 28, Math.PI * 1.4), gold, 0, .7, 0, 0, 0, -Math.PI * .2); add(st2, new T.ConeGeometry(.025, .09, 6), V(0x7ab8ff, { roughness: .05 }), 0, .87, 0);
      add(st2, sph(.06), V(0xbfe6ff, { emissive: 0x3f8bff, emissiveIntensity: 1.1, roughness: .02 }), 0, .7, 0); wizOrb = spr(GLOW, .6, .95); wizOrb.position.y = .7; st2.add(wizOrb);
      const fl = spr(PURG, .9, .45); fl.position.y = -.82; wizG.add(fl); }
    // 9. 늑대인간: 갈색 털 · 길쭉한 주둥이 · 뾰족 귀 · 붉은 눈 · 송곳니 · 가죽 어깨 갑옷과 띠 · 큰 발톱 (구부정하게 걷는다)
    const deG = G(); bot.add(deG); const wf = G(); wf.scale.setScalar(CH * 1.05); deG.add(wf);
    { const fur = V(0x5a3620, { roughness: .85, clearcoat: .1 }), lite = V(0xb89a78, { roughness: .85, clearcoat: .1 }), lea = V(0x6a4024, { roughness: .5 }), cl = V(0xf2ead8), met = V(0x9a9aa2, { metalness: .9, roughness: .25 });
      const bd = G(0, -.2, 0); bd.rotation.x = .25; wf.add(bd); add(bd, sph(.2), fur, 0, 0, 0).scale.set(1.15, 1.1, .95); add(bd, sph(.14), lite, 0, .02, .1).scale.set(1, 1.1, .6);
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; add(bd, new T.ConeGeometry(.04, .12, 6), fur, Math.cos(a) * .18, .14, Math.sin(a) * .14, Math.sin(a) * .7, 0, -Math.cos(a) * .7); }
      add(bd, new T.TorusGeometry(.2, .025, 8, 24), lea, 0, -.1, 0, Math.PI / 2); add(bd, new RoundedBoxGeometry(.06, .05, .02, 2, .01), met, 0, -.1, .2); add(bd, new T.BoxGeometry(.04, .32, .02), lea, .05, .02, .18, 0, 0, .6);
      const hd = G(0, .15, .1); wf.add(hd); add(hd, sph(.22), fur).scale.set(1.05, .95, 1); add(hd, sph(.12), fur, 0, -.05, .2).scale.set(.85, .7, 1.4); add(hd, sph(.08), lite, 0, -.1, .22).scale.set(.9, .5, 1.3); add(hd, sph(.035), V(0x1a1210, { roughness: .2 }), 0, -.02, .37).scale.set(1.2, .9, 1);
      add(hd, sph(.07), V(0x5a1a1a), 0, -.11, .28).scale.set(1, .5, 1.1); for (const sx of [-1, 1]) { add(hd, new T.ConeGeometry(.014, .045, 6), white, sx * .045, -.08, .33, Math.PI); add(hd, new T.ConeGeometry(.012, .04, 6), white, sx * .04, -.14, .32);
        add(hd, new T.ConeGeometry(.07, .2, 10), fur, sx * .14, .2, -.02, -.2, 0, -sx * .35); add(hd, new T.ConeGeometry(.04, .12, 10), V(0xd8a8a0), sx * .14, .19, .01, -.2, 0, -sx * .35);
        add(hd, sph(.035), eyeR, sx * .09, .04, .18).scale.set(1.2, .7, .5); add(hd, sph(.01), white, sx * .095, .05, .2); add(hd, new T.BoxGeometry(.08, .016, .02), V(0x3a2416), sx * .09, .08, .18, 0, 0, sx * .45);
        for (let k = 0; k < 3; k++) add(hd, new T.ConeGeometry(.04, .1, 6), fur, sx * (.18 + k * .02), -.05 - k * .05, .02, 0, 0, sx * 1.4); }
      for (const sx of [-1, 1]) { const ar = G(sx * .24, -.1, .08); ar.name = 'tarm'; ar.userData.s = -sx; wf.add(ar); add(ar, sph(.09), lea, 0, .02, 0).scale.set(1.2, .8, 1); add(ar, new T.TorusGeometry(.085, .012, 6, 18, Math.PI), met, 0, .04, 0, 0, Math.PI / 2, 0);
        add(ar, new T.CapsuleGeometry(.06, .14, 8, 12), fur, 0, -.12, .03); add(ar, new T.CylinderGeometry(.065, .065, .05, 14), lea, 0, -.16, .03); add(ar, sph(.07), fur, 0, -.24, .05); for (const x of [-.03, 0, .03]) add(ar, new T.ConeGeometry(.012, .07, 6), cl, x, -.3, .09, Math.PI - .3);
        const lg = G(sx * .1, -.38, .02); lg.name = 'tleg'; lg.userData.s = sx; wf.add(lg); add(lg, new T.CapsuleGeometry(.075, .06, 8, 12), V(0x4a3020), 0, 0, 0); add(lg, sph(.075, 0, Math.PI * 2, 0, Math.PI / 2), fur, 0, -.08, .04).scale.set(1, .6, 1.4); for (const x of [-.03, 0, .03]) add(lg, new T.ConeGeometry(.011, .04, 6), cl, x, -.08, .14, Math.PI / 2); }
      const tl = G(0, -.32, -.16); tl.name = 'tailY'; wf.add(tl); add(tl, new T.CapsuleGeometry(.06, .2, 8, 12), fur, 0, -.04, -.1, -1.0); }
    // 10. 데스나이트: 커다란 해골 머리 · 붉게 빛나는 눈 · 검은 가시 판금 갑옷 · 붉은 망토 · 긴 검 · 해골 무늬 방패
    const spG = G(); bot.add(spG);
    { const bone = V(0xece6d8, { roughness: .4 }), blk = V(0x26282e, { metalness: .7, roughness: .3 }), red = V(0xa01a22), L = hum({ top: blk, arm: blk, hand: blk, bottom: blk, boots: blk, belt: V(0x5a5f6a, { metalness: .8 }), face: bone, eyes: false, ears: false }); L.g.scale.setScalar(1.06); spG.add(L.g);
      for (const sx of [-1, 1]) { add(L.head, sph(.09), pupil, sx * .11, -.01, .235).scale.set(1.05, 1.15, .5); add(L.head, sph(.022), eyeR, sx * .105, -.01, .28); const g5 = spr(REDG, .16, .9); g5.position.set(sx * .105, -.01, .31); L.head.add(g5); }
      add(L.head, new T.ConeGeometry(.035, .06, 3), pupil, 0, -.1, .285, Math.PI); add(L.head, new RoundedBoxGeometry(.22, .08, .08, 2, .025), bone, 0, -.22, .17); for (let k = -3; k <= 3; k++) add(L.head, new T.BoxGeometry(.006, .07, .01), pupil, k * .028, -.22, .212);
      add(L.head, new T.TorusGeometry(.31, .03, 8, 32, Math.PI * 1.2), blk, 0, .02, -.02, Math.PI / 2 + .1, 0, Math.PI * -.1);
      for (const a of L.arms) { add(a, sph(.1), blk, 0, .03, 0).scale.set(1.25, .8, 1.1); for (const z of [-.04, .04]) add(a, new T.ConeGeometry(.025, .1, 6), V(0x4a4d56, { metalness: .8 }), 0, .1, z); }
      add(L.body, new T.BoxGeometry(.1, .1, .015), V(0x3a3d46, { metalness: .8 }), 0, -.2, .17); add(L.body, sph(.025), eyeR, 0, -.17, .18);
      cape(L.body, red, -.28, .55, .21, .36);
      const sw = G(0, -.17, .03); L.arms[1].add(sw); add(sw, new T.BoxGeometry(.05, .013, .6), V(0xdfe4ea, { metalness: .95, roughness: .1 }), 0, 0, .36); add(sw, new T.BoxGeometry(.2, .03, .035), blk, 0, 0, .05); add(sw, sph(.025), eyeR, 0, 0, -.02);
      const sh = G(.02, -.14, .08); L.arms[0].add(sh); const ks = new T.Shape(); ks.moveTo(-.14, .15); ks.lineTo(.14, .15); ks.quadraticCurveTo(.15, -.05, 0, -.21); ks.quadraticCurveTo(-.15, -.05, -.14, .15);
      const shm = add(sh, new T.ExtrudeGeometry(ks, { depth: .025, bevelEnabled: true, bevelSize: .015, bevelThickness: .012, bevelSegments: 3 }), V(0x3a3d46, { metalness: .8, roughness: .3 })); shm.rotation.y = Math.PI / 2;
      const sk = G(.05, 0, 0); sk.rotation.y = Math.PI / 2; sh.add(sk); add(sk, sph(.05), bone, 0, .02, 0).scale.set(1, 1, .3); for (const sx of [-1, 1]) add(sk, sph(.014), pupil, sx * .018, .02, .015); add(sk, new T.BoxGeometry(.05, .02, .01), bone, 0, -.035, 0); }
    // 11. 코카트리스: 초록 깃털 수탉 · 빨간 볏과 턱볏 · 노란 부리 · 화난 눈 · 청록빛 긴 꼬리깃 · 노란 발
    const ckG = G(); bot.add(ckG); const ck = G(); ck.scale.setScalar(CH * 1.05); ckG.add(ck);
    { const gr = V(0x5aa83a, { roughness: .55, clearcoat: .5 }), gr2 = V(0x3a7a2a, { roughness: .5 }), redc = V(0xe0302a), yel = V(0xffb42a), teal = V(0x1f7a6a, { roughness: .35, clearcoat: .8 }), blu = V(0x2a4a8a, { roughness: .35, clearcoat: .8 });
      const hd = G(0, .16, .04); ck.add(hd); add(hd, sph(.24), V(0x8ad04a, { roughness: .55, clearcoat: .5 })).scale.set(1, 1.05, .95);
      for (const sx of [-1, 1]) { const e = G(sx * .1, .03, .2); hd.add(e); add(e, sph(.045), white).scale.set(1, 1, .4); add(e, sph(.03), pupil, 0, -.005, .012).scale.set(1, 1, .4); add(e, sph(.01), white, .01, .01, .024); add(e, new T.BoxGeometry(.09, .02, .015), gr2, -sx * .005, .045, .015, 0, 0, sx * .4); eyes.push(e); }
      for (let k = 0; k < 5; k++) add(hd, sph(.07 - k * .007), redc, 0, .25 - k * .012, .1 - k * .07).scale.set(.55, 1, 1); add(hd, new T.ConeGeometry(.065, .16, 16), yel, 0, -.04, .3, Math.PI / 2).scale.set(1.1, 1, .7); add(hd, sph(.05), redc, 0, -.14, .22).scale.set(.75, 1.3, .6);
      add(ck, sph(.22), gr, 0, -.24, 0).scale.set(1, 1, 1.15); add(ck, sph(.14), V(0x9a5a2a), 0, -.22, .12).scale.set(1, 1, .6);
      for (const sx of [-1, 1]) { const w = G(sx * .2, -.2, -.02); w.name = 'wingZ'; w.userData.s = sx; ck.add(w); add(w, sph(.12), V(0x8a4a2a, { roughness: .5 }), sx * .03, 0, 0).scale.set(.4, .9, 1.25); add(w, sph(.1), blu, sx * .045, -.04, -.04).scale.set(.3, .7, 1.1);
        const lg = G(sx * .08, -.42, .02); lg.name = 'tleg'; lg.userData.s = sx; ck.add(lg); add(lg, new T.CylinderGeometry(.02, .02, .1, 8), yel, 0, -.04, 0); for (const a of [-.5, 0, .5]) add(lg, new T.BoxGeometry(.018, .014, .08), yel, Math.sin(a) * .02, -.09, .035, 0, a, 0); }
      const tl = G(0, -.15, -.2); tl.name = 'tailY'; ck.add(tl); for (let k = -3; k <= 3; k++) { const f = add(tl, new T.CapsuleGeometry(.04, .3, 6, 10), k % 2 ? blu : teal, k * .03, .14 + Math.cos(k * .3) * .06, -.1, -.6 + Math.abs(k) * .05, 0, k * .28); f.scale.z = .5; } }
    // 5. 버그베어: 흰 곰 · 크게 벌린 입과 송곳니 · 화난 눈 · 근육질 몸 · 검은 바지 · 가죽 띠와 금빛 고리 · 큰 발톱
    const dkG = G(); bot.add(dkG); const bb = G(); bb.scale.setScalar(CH * 1.12); dkG.add(bb);
    { const fur = V(0xf2f0ea, { roughness: .75, clearcoat: .15 }), fur2 = V(0xdcd8d0, { roughness: .75 }), pant = V(0x24252c, { roughness: .6 }), lea = V(0x6a4024, { roughness: .5 }), cl = V(0x2a2a30, { roughness: .3 }), nose = V(0x1a1210, { roughness: .2 });
      add(bb, sph(.25), fur, 0, -.12, 0).scale.set(1.25, 1, .95); for (const sx of [-1, 1]) add(bb, sph(.11), fur2, sx * .08, -.08, .17).scale.set(1, .8, .5); for (const y of [-.2, -.27]) for (const sx of [-1, 1]) add(bb, sph(.05), fur2, sx * .045, y, .19).scale.set(1, .8, .5);
      add(bb, sph(.21), pant, 0, -.32, 0).scale.set(1.15, .8, 1); add(bb, new T.TorusGeometry(.215, .028, 8, 28), lea, 0, -.26, 0, Math.PI / 2).scale.set(1.15, 1, 1); const bk = add(bb, new T.TorusGeometry(.035, .01, 6, 4), gold, 0, -.26, .215); bk.rotation.z = Math.PI / 4;
      const hd = G(0, .2, .06); bb.add(hd); add(hd, sph(.24), fur).scale.set(1.05, .95, .95); for (const sx of [-1, 1]) { add(hd, sph(.08), fur, sx * .18, .19, -.02).scale.set(1, 1, .6); add(hd, sph(.045), V(0xe8b0b0), sx * .18, .19, .02).scale.set(1, 1, .4); }
      add(hd, sph(.13), fur2, 0, -.08, .16).scale.set(1.1, .85, .9); add(hd, sph(.035), nose, 0, -.03, .28).scale.set(1.3, .9, 1);
      add(hd, sph(.085), V(0x6a1a1a), 0, -.13, .24).scale.set(1.1, .85, .5); add(hd, sph(.05), V(0xe06a7a), 0, -.16, .25).scale.set(1, .5, .5); for (const sx of [-1, 1]) { add(hd, new T.ConeGeometry(.016, .045, 6), white, sx * .05, -.085, .27, Math.PI); add(hd, new T.ConeGeometry(.014, .04, 6), white, sx * .04, -.19, .26); }
      for (const sx of [-1, 1]) { const e = G(sx * .095, .05, .2); hd.add(e); add(e, sph(.035), white).scale.set(1, .75, .4); add(e, sph(.024), pupil, 0, -.004, .012).scale.set(1, 1, .4); add(e, sph(.007), white, .008, .006, .02); add(e, new T.BoxGeometry(.08, .016, .012), V(0x5a5a5a), -sx * .005, .04, .01, 0, 0, sx * .45); eyes.push(e); }
      for (const sx of [-1, 1]) { const ar = G(sx * .3, -.04, .02); ar.name = 'tarm'; ar.userData.s = -sx; bb.add(ar); add(ar, sph(.1), fur, 0, 0, 0); add(ar, new T.CapsuleGeometry(.08, .1, 8, 12), fur, sx * .02, -.12, .03, 0, 0, sx * .2); add(ar, sph(.09), fur, sx * .04, -.24, .06); for (const x of [-.04, 0, .04]) add(ar, new T.ConeGeometry(.015, .07, 6), cl, sx * .04 + x, -.29, .13, Math.PI / 2 + .4);
        const lg = G(sx * .12, -.42, .02); lg.name = 'tleg'; lg.userData.s = sx; bb.add(lg); add(lg, new T.CapsuleGeometry(.085, .04, 8, 12), pant, 0, 0, 0); add(lg, sph(.085, 0, Math.PI * 2, 0, Math.PI / 2), fur, 0, -.07, .03).scale.set(1, .6, 1.3); for (const x of [-.035, 0, .035]) add(lg, new T.ConeGeometry(.012, .04, 6), cl, x, -.07, .13, Math.PI / 2); } }
    // 7. 작은 용: 둥근 아기 용 · 큰 눈 · 작은 뿔 · 크림색 배 · 짧은 날개 · 꼬리 (옆을 보고 난다)
    const drkG = G(); bot.add(drkG); const drk = G(); drk.scale.setScalar(CH); drkG.add(drk);
    { const org = V(0x4a9a3a, { roughness: .4, clearcoat: .7 }), bel = V(0xf2ecc0), hornM = V(0xf6f0d8);
      const hd = G(0, .16, .04); drk.add(hd); add(hd, sph(.27), org).scale.set(1, .92, .95); add(hd, sph(.15), org, 0, -.08, .18).scale.set(1.15, .8, 1); for (const sx of [-1, 1]) { add(hd, sph(.016), pupil, sx * .05, -.06, .32); add(hd, new T.ConeGeometry(.04, .13, 10), hornM, sx * .12, .25, -.05, -.4, 0, -sx * .3); add(hd, new T.ConeGeometry(.05, .1, 3), org, sx * .25, .08, -.04, 0, 0, -sx * 1.2); }
      face(hd, { iris: 0xc0302a, lash: false }); add(hd, sph(.2, 0, Math.PI * 2, 0, Math.PI * .35), V(0x2f7a2a), 0, .04, -.03); for (const sx of [-1, 1]) add(hd, new T.ConeGeometry(.012, .03, 6), white, sx * .06, -.17, .27, Math.PI);
      add(drk, sph(.19), org, 0, -.24, 0).scale.set(1, 1.05, .95); add(drk, sph(.15), bel, 0, -.25, .07).scale.set(.95, 1.05, .7);
      for (const sx of [-1, 1]) { const lg = G(sx * .09, -.4, .02); lg.name = 'tleg'; lg.userData.s = sx; drk.add(lg); add(lg, sph(.065), org, 0, -.03, 0).scale.set(1, .9, 1.2); for (const x of [-.025, .025]) add(lg, new T.ConeGeometry(.012, .03, 6), hornM, x, -.06, .07, Math.PI / 2);
        const ar = G(sx * .16, -.18, .07); ar.name = 'tarm'; ar.userData.s = -sx; drk.add(ar); add(ar, new T.CapsuleGeometry(.035, .05, 6, 10), org, 0, -.04, 0); }
      for (let k = 0; k < 4; k++) add(drk, new T.ConeGeometry(.03, .07, 6), hornM, 0, .16 - k * .14, -.2 - (k ? .02 : -.04) + (k > 1 ? .02 : 0)).position.set(0, .42 - k * .16, -.22 + (k === 0 ? .06 : 0));
      const wm = V(0xcfe08a, { side: T.DoubleSide, clearcoat: .5 });
      for (const sx of [-1, 1]) { const w = G(sx * .1, -.12, -.12); w.name = 'wingZ'; w.userData.s = sx; drk.add(w); const sh3 = new T.Shape(); sh3.moveTo(0, 0); sh3.quadraticCurveTo(.22, .34, .42, .3); sh3.quadraticCurveTo(.36, .14, .4, .02); sh3.quadraticCurveTo(.26, .04, .22, -.1); sh3.quadraticCurveTo(.12, .0, 0, 0); const m = add(w, new T.ShapeGeometry(sh3, 12), wm); m.scale.x = sx; m.rotation.y = -sx * .4; }
      const tl = G(0, -.34, -.16); tl.name = 'tailY'; drk.add(tl); add(tl, new T.ConeGeometry(.08, .34, 14), org, 0, -.02, -.15, -1.9); add(tl, new T.ConeGeometry(.05, .08, 3), hornM, 0, .02, -.32, -1.9); }
    // 8. 거대한 흑룡(합체): 검은 바위 비늘 · 큰 뿔과 가시 · 붉은 눈 · 불을 머금은 입 · 붉은 막 날개 · 네 다리
    const eaG = G(); bot.add(eaG); const ea = G(); ea.scale.setScalar(1.6); eaG.add(ea);
    { const rock = V(0x3e3a48, { roughness: .45, clearcoat: .6 }), plate = V(0x8a8494, { roughness: .5 }), bel = V(0x6a6274), hornM = V(0x2a2630, { roughness: .3 }), wmem = V(0xc8402a, { side: T.DoubleSide, clearcoat: .4 });
      add(ea, sph(.4), rock, 0, -.12, -.12).scale.set(1, .8, 1.2); add(ea, sph(.3), bel, 0, -.18, .06).scale.set(.9, .75, 1); for (let k = 0; k < 4; k++) add(ea, new T.TorusGeometry(.2 - k * .015, .018, 6, 20, Math.PI), plate, 0, -.08 - k * .07, .28 - k * .015, 0, 0, Math.PI);
      const hd = G(0, .22, .24); ea.add(hd); add(hd, sph(.3), rock).scale.set(1.05, .85, 1); add(hd, sph(.2), rock, 0, -.06, .22).scale.set(1.1, .65, 1.15); add(hd, sph(.17), V(0x2a1a1a), 0, -.14, .26).scale.set(1, .45, 1);
      const fm = sph(.11); add(hd, fm, V(0xffb040, { emissive: 0xff5a10, emissiveIntensity: 1.5 }), 0, -.14, .3).scale.set(1, .4, .8); const fg = spr(FIREG, .5, .9); fg.position.set(0, -.14, .44); hd.add(fg);
      for (const sx of [-1, 1]) { add(hd, new T.ConeGeometry(.055, .34, 12), hornM, sx * .18, .26, -.12, -.7, 0, -sx * .35); add(hd, new T.ConeGeometry(.035, .18, 10), hornM, sx * .28, .1, -.1, -.4, 0, -sx * 1.1);
        for (let k = 0; k < 3; k++) add(hd, new T.ConeGeometry(.018, .05, 6), white, sx * (.04 + k * .04), -.09, .4 - k * .03, Math.PI);
        add(hd, sph(.045), eyeR, sx * .13, .04, .22).scale.set(1.2, .6, .5); const eg = spr(REDG, .22, .9); eg.position.set(sx * .14, .04, .26); hd.add(eg); add(hd, new T.BoxGeometry(.12, .025, .03), rock, sx * .13, .085, .22, 0, 0, sx * .4); }
      for (let k = 0; k < 7; k++) add(ea, new T.ConeGeometry(.07 - k * .006, .2, 6), hornM, 0, .24 - k * .05, -.02 - k * .13);
      for (const sx of [-1, 1]) { const w = G(sx * .26, .12, -.15); w.name = 'wingZ'; w.userData.s = sx; ea.add(w); add(w, new T.CylinderGeometry(.03, .02, .7, 8), rock, sx * .32, .26, 0, 0, 0, -sx * 1.0);
        const wsh = new T.Shape(); wsh.moveTo(0, 0); wsh.lineTo(.6, .56); wsh.quadraticCurveTo(.66, .32, .82, .18); wsh.quadraticCurveTo(.62, .12, .58, -.06); wsh.quadraticCurveTo(.42, .02, .34, -.16); wsh.quadraticCurveTo(.2, -.04, 0, 0);
        const m = add(w, new T.ShapeGeometry(wsh, 14), wmem); m.scale.set(sx, 1, 1); m.rotation.y = -sx * .3; for (const [x, y] of [[.82, .18], [.58, -.06], [.34, -.16]]) add(w, new T.CylinderGeometry(.012, .008, Math.hypot(x - .6, y - .56), 6), rock, sx * (x + .6) / 2, (y + .56) / 2, 0, 0, 0, -sx * Math.atan2(x - .6, -(y - .56)) * 1); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lg = G(sx * .25, -.36, sz * .2 - .08); lg.name = 'tleg'; lg.userData.s = sx * sz; ea.add(lg); add(lg, new T.CapsuleGeometry(.1, .07, 8, 14), rock, 0, -.05, 0); add(lg, sph(.1, 0, Math.PI * 2, 0, Math.PI / 2), hornM, 0, -.13, .03).scale.set(1, .7, 1.2); for (const x of [-.045, 0, .045]) add(lg, new T.ConeGeometry(.018, .06, 6), V(0xe8e0d0), x, -.13, .15, Math.PI / 2); }
      const tl = G(0, -.2, -.5); tl.name = 'tailY'; ea.add(tl); add(tl, new T.ConeGeometry(.16, .6, 16), rock, 0, -.04, -.26, -1.85); for (let k = 0; k < 4; k++) add(tl, new T.ConeGeometry(.035, .1, 6), hornM, 0, .07 - k * .03, -.1 - k * .13); }
    FANTF = { robot: lordG, truck: knightG, helibot: wizG, truckbot: dkG, dog: elfG, spart: spG, delf: deG, heli: drkG, cock: ckG, station: eaG };
    for (const [k, g] of Object.entries(FANTF)) { const P = { tleg: [], tarm: [], wingZ: [], wingX: [], tailY: [], hip: [], knee: [], spinY: [], spinZ: [], spinX: [], wheel: [], tleg2: [] }; g.traverse(o => { if (P[o.name]) P[o.name].push(o); }); PARTS[k] = P; }
  }
  /* 판타지: 보내 주신 그림에서 오려 낸 캐릭터(날개는 따로 떼어 날개짓) + 무기 · 손톱 · 부리 · 불 뿜기 동작 */
  const FINFO = {"bear":{"W":238,"H":248,"p":[]},"wolf":{"W":248,"H":279,"p":[]},"lord-b":{"W":272,"H":318,"p":[{"f":"lord-b-s0","bx":23,"by":205,"w":205,"h":113,"px":60,"py":232,"kind":"sword","rs":1}]},"knight-b":{"W":289,"H":302,"p":[{"f":"knight-b-s0","bx":0,"by":203,"w":111,"h":99,"px":86,"py":226,"kind":"sword","rs":-1}]},"dknight-b":{"W":241,"H":266,"p":[{"f":"dknight-b-s0","bx":0,"by":148,"w":192,"h":96,"px":66,"py":170,"kind":"sword","rs":1}]},"elf-c":{"W":261,"H":276,"p":[{"f":"elf-c-w0","bx":1,"by":1,"w":106,"h":244,"px":98,"py":100,"kind":"wing"},{"f":"elf-c-w1","bx":204,"by":15,"w":50,"h":103,"px":202,"py":90,"kind":"wing"}]},"drake-c":{"W":303,"H":264,"p":[{"f":"drake-c-w0","bx":0,"by":6,"w":130,"h":139,"px":118,"py":128,"kind":"wing"},{"f":"drake-c-w1","bx":233,"by":153,"w":70,"h":108,"px":232,"py":165,"kind":"wing"}]},"dragon-c":{"W":206,"H":218,"p":[{"f":"dragon-c-w0","bx":133,"by":55,"w":73,"h":87,"px":134,"py":105,"kind":"wing"},{"f":"dragon-c-w1","bx":104,"by":22,"w":95,"h":102,"px":124,"py":92,"kind":"wing","far":1}]},"wizard-c":{"W":254,"H":284,"p":[{"f":"wizard-c-s0","bx":0,"by":0,"w":120,"h":242,"px":78,"py":160,"kind":"sword","rs":-1}]},"cock-c":{"W":252,"H":271,"p":[{"f":"cock-c-w0","bx":62,"by":133,"w":86,"h":71,"px":132,"py":145,"kind":"cwing","rs":1}]}};
  const FSP = {}, FACE = { robot: -1, truck: -1, helibot: -1, truckbot: 1, dog: 1, spart: 1, delf: 1, heli: 1, cock: 1, station: -1 };
  const FIMG = { robot: 'lord-b', truck: 'knight-b', helibot: 'wizard-c', truckbot: 'bear', dog: 'elf-c', spart: 'dknight-b', delf: 'wolf', heli: 'drake-c', cock: 'cock-c', station: 'dragon-c' };
  const FACT = { robot: ['slash'], truck: ['slash', 'slash', 'block'], helibot: ['magic'], truckbot: ['claw'], dog: ['shoot'], spart: ['slash', 'slash', 'block'], delf: ['claw'], heli: ['claw'], cock: ['peck', 'flap'], station: ['breath', 'breath', 'claw'] };
  const FANC = { robot: { slash: [.22, .25] }, truck: { slash: [.12, .28], block: [.76, .45] }, helibot: { magic: [.13, .88] }, truckbot: { claw: [.86, .42] }, dog: { shoot: [1, .42] }, spart: { slash: [.62, .18], block: [.84, .5] }, delf: { claw: [.9, .48] }, heli: { claw: [.82, .5] }, cock: { peck: [.97, .72] }, station: { breath: [.15, .48], claw: [.2, .3] } };
  const FDUR = { slash: .95, block: .6, magic: 1.1, shoot: .6, claw: 1, peck: .7, flap: 1.5, breath: 2.2 }, FH = 1.3;
  if (FANT) { for (const g of Object.values(FANTF)) bot.remove(g); lordIn = null; wizOrb = null;
    const ld = new T.TextureLoader(), tx = n => { const t = ld.load(new URL(`../media/fant2/${n}.webp`, import.meta.url).href); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }; FANTF = {};
    for (const [k, n] of Object.entries(FIMG)) { const inf = FINFO[n], h = k === 'station' ? FH * 2 : FH, s = h / inf.H;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tx(n), transparent: true, alphaTest: .04, toneMapped: false, fog: false, depthTest: false, depthWrite: false })); sp.center.set(.5, 0); sp.scale.set(inf.W * s, h, 1); sp.name = 'fspr'; sp.userData.w = inf.W * s; sp.userData.h = h; sp.renderOrder = 2;
      const g = G(); g.add(sp);
      for (const q of inf.p) { const w = new T.Sprite(new T.SpriteMaterial({ map: tx(q.f), transparent: true, alphaTest: .04, toneMapped: false, fog: false, depthWrite: false, depthTest: false })); w.center.set((q.px - q.bx) / q.w, 1 - (q.py - q.by) / q.h); w.scale.set(q.w * s, q.h * s, 1); w.name = q.kind === 'sword' ? 'fsword' : q.kind === 'cwing' ? 'fcwing' : 'fwing'; w.renderOrder = q.kind === 'sword' || q.kind === 'cwing' ? 3 : q.far ? 0 : 1;
        w.userData = { x0: (q.px - inf.W / 2) * s, y1: (inf.H - q.py) * s, w: q.w * s, side: q.px < inf.W / 2 ? -1 : 1, cx: (q.px - q.bx) / q.w, rs: q.rs || 0, far: q.far || 0, tip: k === 'helibot' ? [(40 - q.px) * s, (q.py - 45) * s] : null }; g.add(w); }
      bot.add(g); FANTF[k] = g; FSP[k] = sp; PARTS[k] = { tleg: [], tarm: [], wingZ: [], wingX: [], tailY: [], hip: [], knee: [], spinY: [], spinZ: [], spinX: [], wheel: [], tleg2: [] }; } }
  /* 효과: 칼자국 · 방패 빛 · 마법 · 화살 · 손톱 자국 · 불꽃 */
  const fxTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const ARC = FANT && fxTex(256, 256, x => { x.translate(128, 128); for (let i = 0; i < 26; i++) { const a0 = -1.9 + i * .1; x.strokeStyle = `rgba(255,${235 - i * 3},${200 - i * 6},${.95 - i * .035})`; x.lineWidth = 16 - i * .5; x.beginPath(); x.arc(0, 0, 100, a0, a0 + .14); x.stroke(); } x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 100, -1.9, .7); x.stroke(); });
  const CLAW = FANT && fxTex(256, 256, x => { for (let i = 0; i < 3; i++) { const ox = 60 + i * 55, g = x.createLinearGradient(ox, 20, ox + 50, 236); g.addColorStop(0, 'rgba(255,80,40,0)'); g.addColorStop(.3, 'rgba(255,90,50,.9)'); g.addColorStop(.6, 'rgba(255,240,220,1)'); g.addColorStop(1, 'rgba(255,60,30,0)'); x.strokeStyle = g; x.lineCap = 'round'; x.lineWidth = 14; x.beginPath(); x.moveTo(ox, 20); x.quadraticCurveTo(ox + 40, 120, ox + 20, 236); x.stroke(); } });
  const RINGT = FANT && fxTex(128, 128, x => { const g = x.createRadialGradient(64, 64, 30, 64, 64, 62); g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(.6, 'rgba(160,220,255,.9)'); g.addColorStop(.8, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(120,200,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const ARROWT = FANT && fxTex(256, 32, x => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,200,80,0)'); g.addColorStop(.7, 'rgba(255,220,120,.8)'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 14); x.lineTo(236, 12); x.lineTo(256, 16); x.lineTo(236, 20); x.lineTo(0, 18); x.fill(); });
  const FIRET = radial([[0, 'rgba(255,250,220,1)'], [.25, 'rgba(255,170,60,.85)'], [.6, 'rgba(230,60,20,.4)'], [1, 'rgba(160,20,10,0)']]);
  const fxs = [], fv = new T.Vector3(), fq = new T.Vector3();
  /* 그림판(Sprite)은 크기를 음수로 해도 뒤집히지 않아서, 좌우로 뒤집은 그림을 따로 둔다 */
  const FLW = new WeakMap(), FLR = new WeakMap(), FLIP = t => { let c = FLW.get(t); if (!c) { c = t.clone(); c.repeat.set(-1, 1); c.offset.set(1, 0); c.needsUpdate = true; FLW.set(t, c); FLR.set(c, t); } return c; };
  const faceMap = (o, flip) => { const b = FLR.get(o.material.map) || o.material.map; setMap(o, flip ? FLIP(b) : b); };
  const setMap = (o, t) => { if (o.material.map !== t) { o.material.map = t; o.material.needsUpdate = true; } };
  const fx = (map, pos, size, dur, upd, rot = 0) => { const m = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, blending: T.AdditiveBlending, rotation: rot })); m.position.copy(pos); m.scale.set(size, size, 1); m.renderOrder = 5; S.add(m); const f = { m, t0: performance.now() / 1000, dur, upd, s: size, p0: pos.clone() }; fxs.push(f); upd(0, m, f); return m; };
  /* 칼 잔상: 휘두르는 칼을 빛나는 그림으로 겹쳐 남긴다 */
  function fGhost(w, g, ang) { const m = new T.Sprite(new T.SpriteMaterial({ map: w.material.map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, blending: T.AdditiveBlending, rotation: ang, color: 0xffffff })); m.center.copy(w.center); w.getWorldPosition(m.position); const k = g.getWorldScale(fq).x; m.scale.set(w.scale.x * k, w.scale.y * k, 1); m.renderOrder = 4; S.add(m); fxs.push({ m, t0: performance.now() / 1000, dur: .28, upd: (u, mm) => { mm.material.opacity = 1 - u; } }); const m2 = new T.Sprite(new T.SpriteMaterial({ map: w.material.map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, blending: T.AdditiveBlending, rotation: ang, color: 0x9fd0ff })); m2.center.copy(m.center); m2.position.copy(m.position); m2.scale.copy(m.scale).multiplyScalar(1.06); m2.renderOrder = 4; S.add(m2); fxs.push({ m: m2, t0: performance.now() / 1000, dur: .4, upd: (u, mm) => { mm.material.opacity = .6 * (1 - u); } }); }
  function fxRun(t) { for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i], u = (t - f.t0) / f.dur; if (u >= 1) { S.remove(f.m); f.m.material.dispose(); fxs.splice(i, 1); continue; } f.upd(u, f.m, f); } }
  const fAnc = (g, body, a) => g.localToWorld(fv.set(body.position.x + (a[0] - .5) * body.scale.x * (body.userData.sg || 1), body.position.y + a[1] * body.scale.y, 0)).clone();
  function fStart(g, k, body, a, d, ws, cn = 0) { const p = fAnc(g, body, FANC[k][a] || [.5, .5]);
    if (a === 'slash') fx(d < 0 ? FLIP(ARC) : ARC, p, ws * .9, .35, (u, m, f) => { m.material.opacity = 1 - u; m.scale.setScalar(f.s * (.8 + .5 * u)); m.material.rotation = d * (.6 - u * 1.6); });
    else if (a === 'block') fx(RINGT, p, ws * .5, .5, (u, m, f) => { m.material.opacity = Math.min(1, (1 - u) * 1.2); m.scale.setScalar(f.s * (.6 + 1.2 * u)); });
    else if (a === 'magic') { fx(GLOW, p, ws * .8, .7, (u, m, f) => { m.material.opacity = Math.sin(u * Math.PI); m.scale.setScalar(f.s * (.5 + u)); }); fx(RINGT, p, ws * .5, .7, (u, m, f) => { m.material.opacity = 1 - u; m.scale.setScalar(f.s * (.4 + 2 * u)); });
      for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2, dv = new T.Vector3(Math.cos(an), Math.sin(an) * .8 + .3, 0).multiplyScalar(ws * .9); const sp = fx(GLOW, p, ws * .12, .8, (u, m, f) => { m.position.copy(f.p0).addScaledVector(dv, u); m.material.opacity = 1 - u; }); sp.material.color = new T.Color(i % 2 ? 0x9fd8ff : 0xd8a8ff); } }
    else if (a === 'shoot') { const dir = new T.Vector3(d, 0, 0), L = ws * 4; fx(d < 0 ? FLIP(ARROWT) : ARROWT, p, ws * .7, .55, (u, m, f) => { m.position.copy(f.p0).addScaledVector(dir, L * u); m.scale.set(f.s, f.s * .14, 1); m.material.opacity = u < .85 ? 1 : (1 - u) / .15; }); fx(GLOW, p, ws * .35, .25, (u, m) => { m.material.opacity = 1 - u; }); }
    else if (a === 'dust') { const q0 = fAnc(g, body, [.5, .03]); for (let i = 0; i < 8; i++) { const dv = new T.Vector3((Math.random() - .5) * 1.4, Math.random() * .35, 0).multiplyScalar(ws * .5); const m = fx(GLOW, q0, ws * .16, .6, (u, mm, f) => { mm.position.copy(f.p0).addScaledVector(dv, u); mm.material.opacity = .7 * (1 - u); }); m.material.color.set(0xd8c8a0); } }
    else if (a === 'claw') { const q = p.clone().add(fq.set(d * ws * (.12 + .1 * cn), ws * (.1 - .1 * cn), .02)); fx(d < 0 ? FLIP(CLAW) : CLAW, q, ws * (1.05 - .12 * cn), .8, (u, m, f) => { const g0 = u < .15 ? .6 + u * 2.6 : 1; m.material.opacity = u < .15 ? u / .15 : 1 - (u - .15) / .85; m.scale.setScalar(f.s * g0); }, -d * (.25 + (cn % 2 ? -.5 : 0))); }
    else if (a === 'peck') { fx(GLOW, p, ws * .45, .3, (u, m) => { m.material.opacity = 1 - u; m.material.color.set(0xfff0b0); }); fx(RINGT, p, ws * .2, .3, (u, m, f) => { m.material.opacity = 1 - u; m.scale.setScalar(f.s * (.5 + 1.5 * u)); }); } }
  function fMagic(p, ws) { fx(GLOW, p, ws * .9, .8, (u, m, f) => { m.material.opacity = Math.sin(u * Math.PI); m.scale.setScalar(f.s * (.5 + u)); }); fx(RINGT, p, ws * .5, .8, (u, m, f) => { m.material.opacity = 1 - u; m.scale.setScalar(f.s * (.4 + 2.4 * u)); });
    for (let i = 0; i < 14; i++) { const an = i / 14 * Math.PI * 2, dv = new T.Vector3(Math.cos(an), Math.sin(an), 0).multiplyScalar(ws * (.7 + Math.random() * .5)); const sp = fx(GLOW, p, ws * .13, .9, (u, m, f) => { m.position.copy(f.p0).addScaledVector(dv, u); m.material.opacity = 1 - u; }); sp.material.color = new T.Color(i % 2 ? 0x9fd8ff : 0xd8a8ff); } }
  function fUpd(g, k, st, t, dt, ph, wv, vx, air, act) {
    const body = g.children[0]; if (!body || !body.isSprite) return; const bw = body.userData.w;
    if (vx > .15 * sc) st.d = 1; else if (vx < -.15 * sc) st.d = -1; const d = st.d || 1, sg = d * FACE[k], ws = g.getWorldScale(fq).x * FH;
    if (!st.next) st.next = t + (k === 'station' ? 1.2 : .8 + Math.random() * 2);
    if (act && t > st.next && !st.a) { const L = FACT[k]; st.a = L[Math.floor(Math.random() * L.length)]; st.t0 = t; st.next = t + (k === 'station' ? 1.6 + Math.random() : FACT[k][0] === 'slash' ? 1.6 + Math.random() * 1.4 : 2.4 + Math.random() * 2.2); st.done = 0; st.last = 0; }
    let sy = 0, rot = air ? .04 * Math.sin(t * 1.7) : Math.sin(ph) * .06 * wv, ox = 0, oy = air ? .05 * Math.sin(t * 2.4) : Math.abs(Math.sin(ph)) * .06 * wv;
    if (st.a) { const a = st.a, u = (t - st.t0) / FDUR[a];
      if (u >= 1 || !act) { st.a = null; st.sw = 0; st.trail = false; st.flap = 0; }
      else { const once = at => { if (!st.done && u >= at) { st.done = 1; fStart(g, k, body, a, d, ws); } };
        if (a === 'slash') { const e = x => x * x * (3 - 2 * x); st.sw = u < .4 ? 1.8 * e(u / .4) : u < .56 ? 1.8 - 2.6 * e((u - .4) / .16) : -.8 * (1 - e((u - .56) / .44)); rot += d * .06 * Math.sin(u * Math.PI); ox += d * .07 * Math.sin(u * Math.PI); st.trail = u > .38 && u < .6; once(.48); }
        else if (a === 'block') { rot += d * .12 * Math.sin(u * Math.PI); ox -= d * .05 * Math.sin(u * Math.PI); once(.1); }
        else if (a === 'magic') { const e = x => x * x * (3 - 2 * x); st.sw = u < .3 ? 1.1 * e(u / .3) : u < .42 ? 1.1 - 1.7 * e((u - .3) / .12) : u < .8 ? -.6 + .08 * Math.sin((u - .42) * 40) : -.6 * (1 - e((u - .8) / .2)); oy += .08 * Math.sin(u * Math.PI); rot += d * .05 * Math.sin(u * Math.PI); st.trail = u > .28 && u < .44; if (!st.done && u >= .42) { st.done = 1; st.magicAt = 1; } }
        else if (a === 'shoot') { if (u > .3) ox -= d * .07 * Math.sin((u - .3) / .7 * Math.PI); once(.3); }
        else if (a === 'claw') { if (u < .22) { const v = u / .22; rot -= d * .2 * v; ox -= d * .07 * v; sy = -.1 * v; } else if (u < .85) { const v = (u - .22) / .63, ph3 = v * 3, n = Math.floor(ph3), fr3 = ph3 - n, sw = Math.sin(fr3 * Math.PI); rot += d * (-.2 + .2 * v) + d * (n % 2 ? -.34 : .34) * sw; ox += d * (.22 * Math.sin(v * Math.PI)) + (Math.random() - .5) * .025; sy = .07 * sw - .03; if (n + 1 > st.last && n < 3) { st.last = n + 1; st.cn = n; fStart(g, k, body, a, d, ws, n); } } else { const v = (u - .85) / .15; rot *= 1 - v; } }
        else if (a === 'flap') { const h2 = Math.abs(Math.sin(u * Math.PI * 2)); oy += .38 * h2 * (1 - u * .3); st.flap = 1; rot += d * .04 * Math.sin(u * 20); if (h2 < .08 && u > .4 && !st.done) { st.done = 1; fStart(g, k, body, 'dust', d, ws); } }
        else if (a === 'peck') { const w3 = Math.abs(Math.sin(u * Math.PI * 3)); rot -= d * .32 * w3; ox += d * .05 * w3; const n = Math.floor(u * 3 + .5); if (n > st.last && n <= 3) { st.last = n; fStart(g, k, body, a, d, ws); } }
        else if (a === 'breath') { rot += d * .05 * Math.sin(u * Math.PI); if (u > .1 && u < .9) { const p = fAnc(g, body, FANC[k].breath), n = Math.min(8, Math.floor((t - (st.lf || t - .02)) / .018)); if (n > 0) st.lf = t; if (Math.random() < .4) fx(GLOW, p, ws * .55, .18, (q, m) => { m.material.opacity = 1 - q; m.material.color.set(0xffb060); });
            for (let j = 0; j < n; j++) { const dir = new T.Vector3(d * (.9 + Math.random() * .2), (Math.random() - .55) * .35, 0).normalize(), L = ws * (3.4 + Math.random() * 1.2), q0 = j / Math.max(1, n) * Math.min(.5, dt / .6);
              fx(FIRET, p, ws * .4, .6, (q, m, f) => { q = Math.min(1, q + q0); m.position.copy(f.p0).addScaledVector(dir, L * q); m.scale.setScalar(f.s * (1 + q * 4.5)); m.material.opacity = q < .06 ? .3 + q * 11 : 1 - (q - .06) / .94; m.material.rotation = q * 3; }); } } } } }
    faceMap(body, sg < 0); body.scale.x = bw * (1 - sy * .5); body.scale.y = body.userData.h * (1 + sy); body.userData.sg = sg; body.position.x = ox; body.position.y = body.userData.y0 + oy; body.material.rotation = rot;
    const cr = Math.cos(rot), sr = Math.sin(rot), fr = air ? (k === 'dog' ? 14 : k === 'station' ? 5 : 7) : (k === 'dog' ? 9 : 3.5), fl = air || k === 'dog' ? 1 : .35;
    for (let i = 1; i < g.children.length; i++) { const w = g.children[i], q = w.userData; if (w.name === 'fsword') { const lx = q.x0 * sg, ly = q.y1, ang = rot + sg * q.rs * (st.sw || 0);
        w.position.set(ox + lx * cr - ly * sr, body.position.y + lx * sr + ly * cr, .01); w.center.x = sg < 0 ? 1 - q.cx : q.cx; faceMap(w, sg < 0); w.material.rotation = ang;
        if (st.magicAt && q.tip) { st.magicAt = 0; const tx = q.tip[0] * sg, ty = q.tip[1], ca = Math.cos(ang), sa = Math.sin(ang); fMagic(g.localToWorld(fv.set(w.position.x + tx * ca - ty * sa, w.position.y + tx * sa + ty * ca, 0)).clone(), ws); }
        if (st.trail) { const n = Math.max(1, Math.min(5, Math.round(Math.abs(ang - (q.la ?? ang)) / .12))); for (let j = 1; j <= n; j++) fGhost(w, g, (q.la ?? ang) + (ang - (q.la ?? ang)) * j / n); } q.la = ang; continue; }
      if (w.name === 'fcwing') { const lx = q.x0 * sg, ly = q.y1, fa = st.flap ? .9 * (.5 + .5 * Math.sin(t * 26)) : .06 * Math.sin(t * 3); w.position.set(ox + lx * cr - ly * sr, body.position.y + lx * sr + ly * cr, .01); faceMap(w, sg < 0); w.center.x = sg < 0 ? 1 - q.cx : q.cx; w.material.rotation = rot - sg * fa; continue; }
      if (w.name !== 'fwing') continue; const lx = q.x0 * sg, ly = q.y1;
      w.position.set(ox + lx * cr - ly * sr, body.position.y + lx * sr + ly * cr, -.01); const f = Math.cos(t * fr + q.side + (q.far ? .5 : 0)); faceMap(w, sg < 0); w.center.x = sg < 0 ? 1 - q.cx : q.cx; w.scale.x = q.w * (1 - fl * .3 * (.5 + .5 * f)); w.material.rotation = rot + sg * q.side * fl * .32 * f; }
  }
  let fDir = 1; const fSt = {};
  if (FANT) window.__kkFantPos = () => { const v = bot.getWorldPosition(new T.Vector3()).project(cam), r = R.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; };
  if (FANT) window.__kkFantAct = a => { const st = fSt[form]; if (st) { if (a) { st.a = a; st.t0 = performance.now() / 1000; st.done = 0; st.last = 0; st.next = st.t0 + 9; } else { st.next = 0; st.a = null; } } return form; };
  function animParts(P, t, ph, wv) {
    P.tleg.forEach(o => { o.rotation.x = Math.sin(ph) * .55 * wv * o.userData.s; }); P.tarm.forEach(o => { o.rotation.x = Math.sin(ph) * .44 * wv * o.userData.s; });
    const fl = .15 + .55 * (.5 + .5 * Math.sin(t * 9)); P.wingZ.forEach(o => { o.rotation.z = o.userData.s * (fl - .3); }); P.wingX.forEach(o => { o.rotation.x = -o.userData.s * (fl - .25); });
    P.tailY.forEach(o => { o.rotation.y = .3 * Math.sin(t * 2.2); });
  }
  const FORMS = FANT ? FANTF : { robot: robotG, heli: heliG, helibot: hbG, truck: truckG, truckbot: tbG, dog: dgG, station: stG };
  rotor.name = hbRotor.name = 'spinY'; tailR.name = 'spinZ'; hbTail.name = 'spinX'; wheels.forEach(w => { w.name = 'wheel'; });
  dgLegs.forEach(l => { l.hip.name = 'hip'; l.hip.userData.ph = l.ph; l.kn.name = 'knee'; l.kn.userData.ph = l.ph; });
  tbLegs.forEach((l, i) => { l.name = 'tleg'; l.userData.s = i ? -1 : 1; }); tbArms.forEach((l, i) => { l.name = 'tarm'; l.userData.s = i ? 1 : -1; });
  [heliG, truckG, hbG, tbG, dgG, stG].forEach(g => { g.scale.setScalar(0); g.visible = false; });
  if (FANT) { robotG.visible = false; robotG.scale.setScalar(.0001); Object.values(FORMS).forEach(g => { if (g !== FORMS.robot) { g.scale.setScalar(0); g.visible = false; } }); }

  /* ── 본거지(고리 · 화면 · 바닥)를 한 묶음으로: 예전 그림 자리(figwrap)에 맞춰 놓고 크기를 맞춘다 ── */
  /* 고리를 깡이 크기에 맞춰 키움: 고리 · 12/3/6/9시 아이콘은 가운데에서 HG 배로 벌리고, 바깥(화면 · 단추 · 빛 선 끝)은 그만큼 밀어 냄 */
  { const HG = 1.85, CY = 1.72, R0 = 1.75, UP = 1.5 * (HG - 1), OUT = 1.62 * (HG - 1) + .1;
    hub.scale.setScalar(HG);
    const rad = v => { v.x *= HG; v.y = CY + (v.y - CY) * HG; };
    const outer = v => { const y0 = v.y; if (v.y > 2.5) v.y += UP; if (Math.abs(v.x) > 1.65 && Math.abs(y0 - 4.22) > .05) v.x += Math.sign(v.x) * OUT; };
    clock.forEach(n => rad(n.position));
    [...flowN, btnLine].forEach(o => outer(o.position)); panels.forEach(q => { outer(q.g.position); q.y = q.g.position.y; });
    wires.forEach(w => { w.cur.points.forEach(q => { if (Math.hypot(q.x, q.y - CY) <= R0) rad(q); else outer(q); }); w.ln.geometry.setFromPoints(w.cur.getPoints(64)); }); }
  { const low = new Set([floor, grid, fpool, pad, flare, beam, core, coreW, under, ...ripples, ...motes]);
    S.children.forEach(o => { if (o === bot || o === key || o.isHemisphereLight || low.has(o)) return; o.position.y += LIFT; });
    wires.forEach(w => w.cur.points.forEach(q => { q.y += LIFT; })); panels.forEach(q => { q.y += LIFT; }); }
  const base = new T.Group(); [...S.children].forEach(o => { if (o !== bot && o !== key && !o.isHemisphereLight) base.add(o); }); S.add(base);
  const stars = [[phone ? 420 : 900, .1, .95, 80, 30, -12, 22], [phone ? 150 : 320, .17, .85, 80, 30, -12, 22], [phone ? 120 : 260, .045, .9, 30, 12, -4, 8]].map(([n, sz, op, W, Hh, z0, zr]) => { const p = []; for (let i = 0; i < n; i++) p.push((Math.random() - .5) * W, -1 + Math.random() * Hh, z0 - Math.random() * zr); const m = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), new T.PointsMaterial({ map: GLOW, color: 0xffe6cc, size: sz, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false })); S.add(m); return m; });
  const NEB = [radial([[0, 'rgba(200,80,20,.32)'], [1, 'rgba(200,80,20,0)']]), radial([[0, 'rgba(255,140,40,.24)'], [1, 'rgba(255,140,40,0)']])];
  [[-9, 9, -22, 18, 0], [10, 12, -24, 22, 1], [2, 16, -26, 16, 0], [13, 4, -20, 14, 0], [-13, 4, -20, 12, 1], [5, 6, -18, 10, 1]].forEach(([x, y, z, sz, k]) => { const m = spr(NEB[k], sz, .55); m.position.set(x, y, z); S.add(m); });
  const POLE = tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(200,230,255,.8)'); g.addColorStop(1, 'rgba(120,180,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    x.globalCompositeOperation = 'lighter'; [[0, 64, 128, 64], [64, 0, 64, 128]].forEach(([a, b, c, d]) => { const l = x.createLinearGradient(a, b, c, d); l.addColorStop(0, 'rgba(180,220,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,.95)'); l.addColorStop(1, 'rgba(180,220,255,0)'); x.fillStyle = l; if (a === 0) x.fillRect(0, 62.5, 128, 3); else x.fillRect(62.5, 0, 3, 128); }); });
  const poles = [[-12, 6.5], [-7, 7.8], [-2.6, 4.4], [1.8, 7.2], [6, 5], [10.5, 7.6], [13, 3.8], [-10, 3.2], [3.4, 2.9], [-1, 8.2], [-5, 2.6], [8.5, 2.4]].map(([x, y], i) => { const m = spr(POLE, .42 + (i % 3) * .1, 1); m.userData.s = m.scale.x; m.position.set(x, y, -16 - (i % 4)); m.userData.p = i * 1.7; S.add(m); return m; });
  const shoot = new T.Sprite(new T.SpriteMaterial({ map: tex(128, 8, (x) => { const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, 'rgba(180,230,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 2, 128, 4); }), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
  shoot.scale.set(3, .06, 1); shoot.userData.y = 12; S.add(shoot); let shootAt = 3, shootDir = 1;
  const wrap = fig.closest('.ag-figwrap') || fig;
  const D = 9, ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), hit = new T.Vector3();
  let SW = 1, SH = 1, sc = 1;
  const METT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 16; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(255,140,60,0)'); g.addColorStop(.5, 'rgba(255,180,110,.35)'); g.addColorStop(.9, 'rgba(255,235,200,.9)'); g.addColorStop(1, 'rgba(255,255,255,1)');
    const v = x.createLinearGradient(0, 0, 0, 16); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.5, '#fff'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 16); x.globalCompositeOperation = 'destination-in'; x.fillStyle = v; x.fillRect(0, 0, 256, 16); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const met = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: METT, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); met.visible = false; S.add(met);
  const metHead = spr(GLOW, 1, 1); metHead.material.color = new T.Color(0xffe2b8); metHead.visible = false; S.add(metHead);
  let metAt = 1.5, metN = 0, metT0 = -9, metDur = 1.6, metA = new T.Vector3(), metB = new T.Vector3();
  const toWorld = (px, py, z = 0) => { ndc.set(px / SW * 2 - 1, -(py / SH) * 2 + 1); ray.setFromCamera(ndc, cam); plane.constant = -z; return ray.ray.intersectPlane(plane, hit) ? hit.clone() : new T.Vector3(); };
  let push = 0;
  function pushTalk(hr) {
    const talk = host.querySelector('.ag-talk'); if (!talk) return;
    const tr = talk.getBoundingClientRect(), wr0 = wrap.getBoundingClientRect(); let need = 0;
    if (tr.width && tr.left > wr0.left + wr0.width / 2 && tr.top < wr0.bottom) {
      let right = -1e9; panels.forEach(pp => { if (pp.g.position.x < 0) return; pp.g.updateMatrixWorld(true); [[.6, .6], [.6, -.6]].forEach(([u, v]) => { const q = new T.Vector3(u, v, 0); pp.g.localToWorld(q); q.project(cam); right = Math.max(right, (q.x + 1) / 2 * SW); }); });
      need = Math.max(0, Math.round(right + hr.left - (tr.left - push) + 14));
      need = Math.min(need, Math.max(0, hr.width - tr.width - wr0.width - 24));
    }
    if (Math.abs(need - push) > 2) { push = need; host.style.setProperty('--ag-push', push + 'px'); requestAnimationFrame(resize); }
  }
  function resize() {
    const host = cv.parentElement, hr = host.getBoundingClientRect(); SW = Math.max(1, cv.clientWidth); SH = Math.max(1, cv.clientHeight); R.setSize(SW, SH, false);
    cam.aspect = SW / SH; cam.position.set(0, 2.1, D); cam.lookAt(0, 1.6, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const r = wrap.getBoundingClientRect(), cx = r.left - hr.left + r.width / 2, top = r.top - hr.top + r.height * .02, bot0 = r.bottom - hr.top - r.height * .02;
    const a = toWorld(cx, top), b = toWorld(cx, bot0), wl = toWorld(r.left - hr.left - r.width * .25, bot0), wr = toWorld(r.right - hr.left + r.width * .25, bot0);
    sc = Math.max(.25, Math.min((a.y - b.y) / 7.8, (wr.x - wl.x) / 9.4));
    base.scale.setScalar(sc); base.position.set(b.x, b.y, 0); bot.scale.setScalar(sc * K);
    base.updateMatrixWorld(true);
    { const tb = host.querySelector('.ag-chips:not([hidden])'), tp = host.querySelector('.ag-top'); let lim = 0;
      [tb, tp].forEach(el => { if (el && el.offsetParent !== null) { const q = el.getBoundingClientRect(); if (q.height) lim = Math.max(lim, q.bottom - hr.top); } }); lim += 16;
      const w0 = new T.Vector3(); flowN[0].getWorldPosition(w0); w0.y += .32 * sc; const q0 = w0.project(cam), y0 = (1 - q0.y) / 2 * SH;
      if (y0 < lim) { const b2 = toWorld(cx, bot0 + (lim - y0)); base.position.set(b2.x, b2.y, 0); base.updateMatrixWorld(true); } }
    { const bt = host.querySelector('.ag-bottom'), lim = bt ? bt.getBoundingClientRect().top - hr.top - 10 : SH * .92;
      let pz = 3.25; for (; pz > .6; pz -= .1) { const q = new T.Vector3(0, 0, pz + 1.3).applyMatrix4(base.matrixWorld).project(cam); if ((1 - q.y) / 2 * SH < lim) break; }
      const nw = new T.Vector3(); clock[2].getWorldPosition(nw); const nq = nw.project(cam);
      const p0 = new T.Vector3(0, 0, pz).applyMatrix4(base.matrixWorld).project(cam), p1 = new T.Vector3(1, 0, pz).applyMatrix4(base.matrixWorld).project(cam);
      PZ = pz; PX = (nq.x - p0.x) / (p1.x - p0.x || 1);
      pad.position.set(PX, .01, PZ); ripples.forEach(m => m.position.set(PX, .012, PZ)); flare.position.set(PX, .016, PZ); fpool.position.set(PX, .004, PZ * .7); under.position.set(PX, .35, PZ + .4); }
    pushTalk(hr);
  }
  const ro = new ResizeObserver(resize); ro.observe(cv); ro.observe(wrap); [host.querySelector('.ag-chips'), host.querySelector('.ag-top'), host.querySelector('.ag-bottom')].forEach(el => el && ro.observe(el)); resize(); setTimeout(resize, 600); setTimeout(resize, 1800);

  /* ── 돌아다니기: 고리에서 쉬다가 → 소방헬기로 변신해 화면을 날거나, 소방차로 변신해 바닥을 달리고 → 돌아와서 원래 모습으로.
     옆 단추로 모습을 고르면 그 모습으로 계속 돌아다니고, 빈 곳을 누르면 그리로 간다. 생각 · 말할 때(자동일 때)는 곧장 집으로 ── */
  const home = () => new T.Vector3(base.position.x, base.position.y + BASE * sc, base.position.z + .15 * sc);
  const TH = .36 * .83 / .95, GH = FANT ? { truck: .61, dog: .61, delf: .61, spart: .61, cock: .62, truckbot: .69, station: .78 } : { truck: TH, truckbot: .72, dog: .6, station: 1.02 };
  const AIR = f => f === 'heli' || f === 'helibot' || f === 'demon' || (FANT && f === 'station'), GROUND = f => !!FORMS[f] && f !== 'robot' && !AIR(f);
  for (const [k, sp] of Object.entries(FSP)) sp.userData.y0 = sp.position.y = GROUND(k) ? -(GH[k] || TH) - .02 : -sp.userData.h * .5;
  const GHF = GH;
  const floorY = (f = form) => base.position.y + (GH[f] || TH) * sc * K;
  const park = () => new T.Vector3(base.position.x + PX * sc, floorY(), base.position.z + PZ * sc);
  const pos = home(), vel = new T.Vector3(), off = new T.Vector3();
  let wantMerge = 0, lockAt = 0, walkPh = 0, dogPh = 0, stPh = 0, mergeTo = false, mode = 'home', until = performance.now() / 1000 + 4, wps = [], heading = 0, lock = null, form = 'robot', prev = 'robot', mt = 1, burstAt = -9;
  const pick = () => { const z = (Math.random() * 2.6 - 1.4) * sc; const v = toWorld(SW * (.08 + Math.random() * .84), SH * (.14 + Math.random() * .58), z); v.y = Math.max(base.position.y + .9 * sc, v.y); return v; };
  const vtan = () => Math.tan(T.MathUtils.degToRad(cam.fov / 2));
  const yLow = () => { const bt = host.querySelector('.ag-bottom'), hr = cv.getBoundingClientRect(); if (!bt) return -.6; const y = bt.getBoundingClientRect().top - hr.top - 30; return Math.max(-.6, 1 - 2 * y / SH); };
  /* 소방차가 바퀴까지 화면 안에 다 보이고, 아래 입력 칸 뒤로 들어가지 않는 자리인지 */
  const DIM = FANT ? { truck: [.45, .3, -.61, .8], dog: [.45, .3, -.61, .8], delf: [.45, .3, -.61, .8], spart: [.45, .3, -.61, .8], cock: [.45, .3, -.62, .75], truckbot: [.55, .5, -.69, .9], station: [.7, 1.3, -.78, 1.1] } : { truck: [.95, .4, -TH, .5], truckbot: [.5, .3, -.72, .78], dog: [.9, .3, -.6, .75], station: [.8, .45, -1.02, 1.6] };
  const truckFits = (v, f = form) => { const u = sc * K, lo = yLow() + .02, [hx, hz, y0, y1] = DIM[f] || DIM.truck; for (const dx of [-1, 1]) for (const dz of [-hz, hz]) for (const dy of [y0, y1]) { const q = new T.Vector3(v.x + dx * hx * u, v.y + dy * u, v.z + dz * u).project(cam); if (q.x < -.95 || q.x > .95 || q.y > .9 || (dy < 0 && q.y < lo)) return false; } return true; };
  const pickFloor = (f = form, from = pos) => { let side = from.x > base.position.x + PX * sc ? -1 : 1; if (Math.random() < .25) side = -side;
    const pl = new T.Plane(new T.Vector3(0, 1, 0), -floorY(f)), hz = new T.Vector3(0, floorY(f), base.position.z - 2.5 * sc).project(cam), yTop = Math.max(.35, (1 - hz.y) / 2), yBot = (1 - yLow()) / 2;
    for (let i = 0; i < 70; i++) { if (i === 45) side = -side; const sh = 1 - (i % 45) / 60;
      const px = .5 + side * (.04 + Math.random() * .46) * sh, py = yTop + Math.random() * Math.max(.02, yBot - yTop);
      ndc.set(px * 2 - 1, 1 - py * 2); ray.setFromCamera(ndc, cam); const v = ray.ray.intersectPlane(pl, new T.Vector3());
      if (v && v.z < D - 2.5 && truckFits(v, f)) return v; }
    const v = park(); v.y = floorY(f); return v; };
  const trail = Array.from({ length: phone ? 14 : 26 }, () => { const m = spr(GLOW, .12, 0); S.add(m); return m; }); let ti = 0, tAt = 0;
  const thr = spr(GLOW, .5, 0); bot.add(thr); if (FANT) thr.visible = false; thr.position.set(0, -.78, 0);
  const burst = spr(GLOW, 1, 0); S.add(burst);
  const ringB = new T.Mesh(new T.RingGeometry(.9, 1, 64), ADD(0x9fe4ff, 0)); S.add(ringB);
  const sparks = Array.from({ length: 14 }, () => { const m = spr(GLOW, .12, 0); m.userData.d = new T.Vector3(); S.add(m); return m; });
  function setForm(f, t) { if (f === form) return; prev = form; form = f; mt = 0; burstAt = t; sparks.forEach(m => m.userData.d.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(.6 + Math.random())); }
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const sstep = x => x * x * (3 - 2 * x);
  function fly(t, dt, busy) {
    if (!lock && busy && (mode === 'fly' || mode === 'drive')) { mode = 'back'; wps = []; }
    if (lock === 'all' && t - lockAt > 10) lockAt = t - 9.9;
    if (!lock && mode === 'home' && !busy && t > until) { const f = CL[Math.floor(Math.random() * CL.length)]; setForm(f, t); mode = AIR(f) ? 'fly' : 'drive'; wps = []; { let q = pos.clone(); for (let n = 3 + Math.floor(Math.random() * 3); n > 0; n--) { q = AIR(f) ? pick() : pickFloor(f, q); wps.push(q); } } until = t + (AIR(f) ? 3 : 5); }
    if (lock && t - lockAt > (lock === 'station' ? 15 : 10)) { lock = null; mark(); wps = []; mode = 'back'; until = t + 2; }
    if (lock && lock !== 'robot' && lock !== 'all') { if (!wps.length) { wps = [AIR(lock) ? pick() : pickFloor(lock, pos)]; until = t + (AIR(lock) ? 3 : 5); } }
    let tgt = home();
    if (mode === 'fly' || mode === 'drive') {
      tgt = wps[0] || tgt;
      if (GROUND(form)) { tgt = tgt.clone(); tgt.y = floorY(); }
      if (wps.length && (pos.distanceTo(tgt) < .35 * sc || t > until)) { wps.shift(); until = t + (mode === 'drive' ? 5 : 3); if (!wps.length && !lock) mode = 'back';
        else if (!lock && Math.random() < .45) { const same = CL.filter(k => k !== form && AIR(k) === AIR(form)), sw = same[Math.floor(Math.random() * same.length)]; if (sw) { setForm(sw, t); until = t + 4; } } }
    }
    if (mode === 'back') {
      tgt = GROUND(form) ? park() : home();
      if (pos.distanceTo(tgt) < .12 * sc) { if (form !== 'robot') setForm('robot', t); if (form === 'robot' && pos.distanceTo(home()) < .1 * sc) { mode = 'home'; until = t + 3 + Math.random() * 3; } }
    }
    const car = GROUND(form), walker = form === 'truckbot' || form === 'station';
    const k = mode === 'home' ? 6 : car ? 2 : 2.6, dmp = mode === 'home' ? 5 : car ? 2.6 : 2.2;
    vel.addScaledVector(tgt.clone().sub(pos), k * dt).multiplyScalar(Math.max(0, 1 - dmp * dt));
    const mx = (FANT && GROUND(form) && !walker ? 1.9 : form === 'station' ? 1.3 : walker ? 1.7 : form === 'dog' ? 2.3 : car ? 2.8 : 4.5) * sc; if (vel.length() > mx) vel.setLength(mx);
    pos.addScaledVector(vel, dt);
    if (car && mt > .5 && pos.y < floorY()) { pos.y = floorY(); if (vel.y < 0) vel.y = 0; }
    if (car && mt > .5) { pos.y = L(pos.y, floorY(), 1 - Math.exp(-dt * 6)); vel.y *= .9; }
    const hv = Math.hypot(vel.x, vel.z), sp = vel.length() / mx, fast = mode !== 'home' ? Math.min(1, sp * 2) : 0;
    // 몸 방향
    let rx = 0, rz = 0;
    if (FANT || form === 'robot' || form === 'helibot' || form === 'demon' || walker) { const want = fast > .2 ? Math.atan2(vel.x, Math.max(.2, vel.z + .6 * vel.length())) * .9 : 0; heading += wrapA(want - heading) * (1 - Math.exp(-dt * 4)); rx = Math.max(-.5, Math.min(.5, vel.z * .12 / sc + vel.y * -.08 / sc)); rz = -vel.x * .14 / sc; }
    else {
      if (hv > .12 * mx) heading += wrapA(Math.atan2(-vel.z, vel.x) - heading) * (1 - Math.exp(-dt * (car ? 5 : 3)));
      else if ((form === 'heli' || form === 'dog') && hv < .05 * mx) heading += wrapA(-.7 - heading) * (1 - Math.exp(-dt * 1.5));
      if (form === 'heli') { rz = -Math.min(.4, hv / mx * .6) + .04 * Math.sin(t * 2); rx = .05 * Math.sin(t * 1.3); }
      if (form === 'truck') { truck.position.y = .008 * Math.sin(t * 30) * Math.min(1, hv / mx * 3); wheels.forEach(w => { w.rotation.z -= hv * dt / (.14 * .83 * sc * K); }); }
    }
    bot.rotation.set(rx, heading, rz);
    // 변신(줄었다 커지며 빙글, 빛 터짐)
    mt = Math.min(1, mt + dt / .75);
    const a = prev === form ? 0 : 1 - sstep(Math.min(1, mt * 2)), b = prev === form ? 1 : sstep(Math.max(0, mt * 2 - 1));
    for (const [n, g] of Object.entries(FORMS)) { const v = n === form ? b : n === prev ? a : 0; g.scale.setScalar(Math.max(.0001, v)); g.visible = v > .002; g.rotation.y = (1 - v) * Math.PI * 1.5; }
    const e = t - burstAt;
    burst.position.copy(pos); burst.scale.setScalar((.6 + e * 3.5) * sc); burst.material.opacity = Math.max(0, 1 - e / .55);
    ringB.position.copy(pos); ringB.quaternion.copy(cam.quaternion); ringB.scale.setScalar((.3 + e * 2.6) * sc); ringB.material.opacity = Math.max(0, .9 - e / .6);
    sparks.forEach(m => { m.position.copy(pos).addScaledVector(m.userData.d, e * 1.6 * sc); m.material.opacity = Math.max(0, 1 - e / .7); m.scale.setScalar(.12 * sc); });
    // 빛 꼬리 · 추진 빛 · 날개 · 경광등
    if (fast > .15 && t - tAt > .035) { tAt = t; const m = trail[ti++ % trail.length]; m.position.copy(pos).add(new T.Vector3(0, (car ? -.3 : -.45) * sc, 0)); m.userData.t = t; }
    trail.forEach(m => { const g = t - (m.userData.t ?? -9); m.material.opacity = Math.max(0, .8 - g * 1.4); m.scale.setScalar(Math.max(.01, (.22 - g * .15) * sc)); });
    thr.material.opacity = (.25 + fast * .7) * robotG.scale.x;
    if (heliG.visible) { rotor.rotation.y += dt * 26; tailR.rotation.z += dt * 40; hBeacon.material.opacity = Math.sin(t * 9) > .4 ? 1 : .1; }
    if (truckG.visible) { const on = Math.sin(t * 12) > 0; sirR.material.opacity = on ? 1 : .08; sirB.material.opacity = on ? .08 : 1; }
    if (tbG.visible) { const on = Math.sin(t * 12) > 0; tbR.material.opacity = on ? 1 : .08; tbB.material.opacity = on ? .08 : 1;
      const wv = Math.min(1, hv / mx * 2.5); walkPh += hv * dt / (.2 * sc * K); const sw = Math.sin(walkPh) * .55 * wv;
      tbLegs[0].rotation.x = sw; tbLegs[1].rotation.x = -sw; tbArms[0].rotation.x = -sw * .8; tbArms[1].rotation.x = sw * .8; tb.position.y = Math.abs(Math.sin(walkPh)) * .035 * wv;
      if (wv < .1) { tbArms[0].rotation.z = -.08 - .1 * Math.sin(t * 2); tbArms[1].rotation.z = .08 + .1 * Math.sin(t * 2); } }
    if (dgG.visible) { const wv = Math.min(1, hv / mx * 2.5); dogPh += hv * dt / (.13 * sc * K);
      dgLegs.forEach(l => { const a = Math.sin(dogPh + l.ph); l.hip.rotation.z = a * .55 * wv; l.kn.rotation.z = Math.max(0, -Math.cos(dogPh + l.ph)) * .7 * wv; });
      dg.position.y = Math.abs(Math.sin(dogPh)) * .025 * wv; dgHead.rotation.z = .06 * Math.sin(t * 1.5) - .05 * wv; dgTail.rotation.z = .9 + .25 * Math.sin(t * (wv > .1 ? 14 : 5));
      const on = Math.sin(t * 12) > 0; dgR.material.opacity = on ? 1 : .08; dgB.material.opacity = on ? .08 : 1; }
    if (stG.visible) { const wv = Math.min(1, hv / mx * 2.5); stPh += hv * dt / (.26 * sc * K); const sw = Math.sin(stPh) * .45 * wv;
      stLegs[0].rotation.x = sw; stLegs[1].rotation.x = -sw; stArms[0].rotation.x = -sw * .9; stArms[1].rotation.x = sw * .9; st.position.y = Math.abs(Math.sin(stPh)) * .05 * wv; st.rotation.z = .03 * Math.sin(stPh) * wv;
      if (wv < .1) { stArms[0].rotation.z = -.12 - .15 * Math.sin(t * 1.6); stArms[1].rotation.z = .12 + .15 * Math.sin(t * 1.6); }
      const on = Math.sin(t * 10) > 0; stR.material.opacity = on ? 1 : .08; stB.material.opacity = on ? .08 : 1; stTop.material.opacity = Math.sin(t * 6) > .3 ? 1 : .15; stFlag.rotation.y = .35 * Math.sin(t * 4); stFlag.scale.x = 1 - .12 * Math.abs(Math.sin(t * 5)); stNoz.material.opacity = .4 + .35 * Math.sin(t * 8); }
    if (FANT) { fph += hv * dt / (.2 * sc * K); const wv = Math.min(1, hv / mx * 2.5); if (vel.x > .15 * sc) fDir = 1; else if (vel.x < -.15 * sc) fDir = -1;
      for (const k of [form, prev]) { const g = FORMS[k]; if (!g || !g.visible) continue; g.quaternion.copy(bot.quaternion).invert(); fUpd(g, k, fSt[k] || (fSt[k] = {}), t, dt, fph, wv, vel.x, !GROUND(k), k === form && mt > .9 && bot.visible); } for (const k of [form, prev]) if (FORMS[k] && FORMS[k].visible && PARTS[k]) animParts(PARTS[k], t, fph, wv);
      if (wizOrb) { wizOrb.material.opacity = .6 + .35 * Math.sin(t * 5); wizOrb.scale.setScalar(.45 + .08 * Math.sin(t * 7)); }
      if (FORMS.helibot.visible) FORMS.helibot.position.y = .05 * Math.sin(t * 2); }
    if (hbG.visible) { hbRotor.rotation.y += dt * 24; hbTail.rotation.x += dt * 36; hbBeacon.material.opacity = Math.sin(t * 9) > .4 ? 1 : .1; hbArms[0].rotation.z = -.2 - .15 * Math.sin(t * 3); hbArms[1].rotation.z = .2 + .15 * Math.sin(t * 3); hbt.position.y = .03 * Math.sin(t * 2.4); }
    return form === 'robot' ? Math.max(0, 1 - pos.distanceTo(home()) / (.6 * sc)) * (mode === 'home' ? 1 : .5) * b : 0;
  }
  let clones = [], cloneEnd = -1, allT0 = -99, revealAt = -99, splitDone = true;
  const orb = G(); S.add(orb);
  const orbCore = spr(GLOW, 1, 0), orbHalo = spr(GLOW, 2.4, 0); orb.add(orbHalo, orbCore);
  const orbBall = new T.Mesh(new T.SphereGeometry(.5, 32, 24), ADD(0xbfeeff, 0)); orb.add(orbBall);
  const fRings = [], fFl = [];
  if (FANT) { orbBall.material.color.set(0xffb070); orbHalo.material.map = FIREG; orbHalo.material.needsUpdate = true;
    const mm = new T.MeshPhysicalMaterial({ color: 0xd8dde6, metalness: 1, roughness: .18, clearcoat: 1, transparent: true, opacity: 0 });
    [[.62, .03], [.74, .022], [.86, .035]].forEach(([r, w], i) => { const m = new T.Mesh(new T.TorusGeometry(r, w, 12, 64), mm.clone()); m.rotation.set(i * .9, i * .5, 0); orb.add(m); fRings.push(m);
      for (let k = 0; k < 6; k++) { const n = new T.Mesh(new T.BoxGeometry(.05, .02, .09), m.material); const a = k / 6 * Math.PI * 2; n.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); n.rotation.z = a; m.add(n); } });
    for (let k = 0; k < 22; k++) { const f = spr(FIREG, .5, 0); f.userData = { a: Math.random() * 6.28, r: .7 + Math.random() * .7, y: (Math.random() - .5) * 1.2, s: .6 + Math.random() * 1.2, z: .5 + Math.random() * .9 }; orb.add(f); fFl.push(f); } }
  const orbSp = Array.from({ length: 22 }, (_, i) => { const m = spr(GLOW, .16, 0); m.userData = { a: Math.random() * 6.28, b: Math.random() * 6.28, s: 1.5 + Math.random() * 2.5, r: .5 + Math.random() * .7 }; orb.add(m); return m; });
  function orbShow(t, v, pull) { orb.position.copy(bot.position); orb.scale.setScalar(sc * K * .9); orb.visible = v > .002;
    if (!orb.visible) return; const tw = .85 + .15 * Math.sin(t * 23);
    orbCore.material.opacity = v * tw; orbCore.scale.setScalar(.6 + .5 * v); orbHalo.material.opacity = .55 * v; orbHalo.scale.setScalar(1.6 + .9 * v + .15 * Math.sin(t * 7));
    orbBall.material.opacity = .32 * v; orbBall.scale.setScalar(.5 + .55 * v);
    orbSp.forEach((m, i) => { const u = m.userData, a = u.a + t * u.s, r = u.r * (.35 + .65 * pull); m.position.set(Math.cos(a) * Math.cos(u.b + t) * r, Math.sin(u.b + t * .7) * r * .8, Math.sin(a) * Math.cos(u.b + t) * r); m.material.opacity = v * (Math.sin(t * 13 + i) > 0 ? 1 : .35); m.scale.setScalar(.1 + .1 * Math.abs(Math.sin(t * 9 + i))); });
    if (FANT) { fRings.forEach((m, i) => { m.material.opacity = Math.min(1, v * 1.4); m.rotation.x += .02 * (i + 1); m.rotation.y -= .015 * (i + 1.5); m.scale.setScalar(.6 + .4 * v); });
      fFl.forEach((f, i) => { const u = f.userData, a = u.a + t * u.s, r = u.r * (.5 + .5 * pull) * (1 + .15 * Math.sin(t * 3 + i)); f.position.set(Math.cos(a) * r, u.y + .2 * Math.sin(t * 2 + i), Math.sin(a) * r * .6); f.material.opacity = v * (.55 + .35 * Math.sin(t * 7 + i)); f.material.rotation = a; f.scale.setScalar(u.z * (.8 + .4 * Math.sin(t * 5 + i))); });
      orbCore.scale.setScalar(.8 + .7 * v); } }
  function spawnClones(t) {
    clones.forEach(c => S.remove(c.g)); clones = [];
    allT0 = t; splitDone = false; revealAt = -99; cloneEnd = t + 1 + 10; sparks.forEach(m => m.userData.d.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(.8 + Math.random()));
    CL.forEach((f, i) => {
      const g = G(); const m = FORMS[f].clone(true); if (FANT) m.traverse(o => { if (o.isSprite) o.material = o.material.clone(); }); m.visible = true; m.scale.setScalar(1); m.rotation.set(0, 0, 0); g.add(m); S.add(g);
      const parts = { spinY: [], spinZ: [], spinX: [], wheel: [], hip: [], knee: [], tleg: [], tarm: [], wingZ: [], wingX: [], tailY: [] }; m.traverse(o => { if (parts[o.name]) parts[o.name].push(o); });
      const p = bot.position.clone(), a = (i / CL.length) * Math.PI * 2, v = new T.Vector3(Math.cos(a), .6 + .5 * Math.sin(a), .3).multiplyScalar(3 * sc);
      clones.push({ f, g, m, parts, pos: p, vel: v, born: t + 1 + i * .05, wps: [], until: 0, hd: 0, ph: 0 }); });
  }
  const v0 = new T.Vector3();
  function runClones(t, dt) {
    // 구슬 · 기본 깡이 크기
    let rv = 1, ov = 0, pull = 1;
    if (clones.length) { const g = t - allT0;
      if (g < 1) { rv = 1 - sstep(Math.min(1, g / .8)); ov = sstep(Math.min(1, g / .7)); pull = 1 - g; }
      else if (g < 1.7) { if (!splitDone) { splitDone = true; burstAt = t; sparks.forEach(m => m.userData.d.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(1 + Math.random())); } ov = 1 - (g - 1) / .7; rv = sstep((g - 1) / .7); }
      if (t > cloneEnd) { const q = Math.min(1, (t - cloneEnd) / .9); rv = Math.min(rv, 1 - sstep(q)); ov = Math.max(ov, sstep(q)); pull = 1 - q * .7; } }
    else if (t - revealAt < .9) { const q = (t - revealAt) / .9; ov = 1 - q; rv = sstep(q); pull = .3 + q; }
    bot.scale.setScalar(sc * K * Math.max(.0001, rv)); bot.visible = rv > .002; orbShow(t, ov, pull);
    if (!clones.length) return;
    const hm = bot.position, back = t > cloneEnd;
    for (const c of clones) {
      const air = AIR(c.f), u = sc * K, age = t - c.born;
      if (age < 0) { c.g.visible = false; continue; } c.g.visible = true;
      let tgt;
      if (back) tgt = hm.clone();
      else { if (!c.wps.length || c.pos.distanceTo(c.wps[0]) < .35 * sc || t > c.until) { { let best = null, bd = -1; for (let n = 0; n < (air ? 4 : 8); n++) { const v = air ? pick() : pickFloor(c.f, n % 2 ? c.pos : v0.set(-c.pos.x, 0, 0)); let md = 1e9; for (const o of clones) if (o !== c && AIR(o.f) === air) { md = Math.min(md, v.distanceTo(o.pos), o.wps[0] ? v.distanceTo(o.wps[0]) : 1e9); } if (md > bd) { bd = md; best = v; } } c.wps = [best]; } c.until = t + (air ? 2.6 : 4); } tgt = c.wps[0]; }
      const k = air ? 2.6 : 2.2, dmp = air ? 2.2 : 2.6, mx = (air ? 4.5 : c.f === 'truckbot' ? 1.9 : 2.6) * sc;
      c.vel.addScaledVector(tgt.clone().sub(c.pos), (back ? 4 : k) * dt).multiplyScalar(Math.max(0, 1 - dmp * dt)); if (c.vel.length() > mx * (back ? 1.6 : 1)) c.vel.setLength(mx * (back ? 1.6 : 1));
      if (!back && age > .4) for (const o of clones) { if (o === c || AIR(o.f) !== air || t < o.born) continue; const dx = c.pos.x - o.pos.x, dz = (c.pos.z - o.pos.z) * (FANT ? .6 : 1), dy = air ? c.pos.y - o.pos.y : 0, d = Math.hypot(dx, dy, dz), md = (FANT ? (air ? 2.2 : 2.9) : (air ? 1.5 : 2.1)) * u;
        if (d < md && d > 1e-4) { const f = (md - d) / md * 9 * sc * dt; c.vel.x += dx / d * f; c.vel.z += dz / d * f; if (air) c.vel.y += dy / d * f; if (d < md * .7) { c.pos.x += dx / d * (md * .7 - d) * .5; c.pos.z += dz / d * (md * .7 - d) * .5; } } }
      if (FANT && !back && age > .4) { // 화면에서 그림끼리 겹치지 않게 옆으로 민다
        const q = c.pos.clone().project(cam), qt = c.pos.clone().add(v0.set(0, (FSP[c.f] ? FSP[c.f].userData.h : 1.3) * u, 0)).project(cam), ch = Math.abs(qt.y - q.y), cw = ch * (FSP[c.f] ? FSP[c.f].userData.w / FSP[c.f].userData.h : 1) * SH / SW;
        for (const o of [...clones, { f: form, pos: bot.position, born: bot.visible ? 0 : 1e9 }]) { if (o === c || t < o.born) continue; const r = o.pos.clone().project(cam), oh = ch, ow = oh * (FSP[o.f] ? FSP[o.f].userData.w / FSP[o.f].userData.h : 1) * SH / SW;
          const ox = (cw + ow) * .5 * .92 - Math.abs(q.x - r.x), oy = ch * .85 - Math.abs((q.y + (air ? 0 : ch * .5)) - (r.y + (AIR(o.f) ? 0 : oh * .5)));
          if (ox > 0 && oy > 0) { const sx = q.x >= r.x ? 1 : -1; c.vel.x += sx * Math.min(ox, .5) * (o.wps ? 30 : 55) * sc * dt; if (!o.wps && ox > .08) c.pos.x += sx * ox * .08 * sc; if (air) c.vel.y += (q.y >= r.y ? 1 : -1) * Math.min(oy, .3) * 8 * sc * dt; else c.vel.z += (q.y >= r.y ? -1 : 1) * Math.min(oy, .3) * 6 * sc * dt; } } }
      c.pos.addScaledVector(c.vel, dt);
      if (!air && !back && age > .5) { c.pos.y = L(c.pos.y, floorY(c.f), 1 - Math.exp(-dt * 6)); c.vel.y *= .9; }
      const hv = Math.hypot(c.vel.x, c.vel.z), wv = Math.min(1, hv / mx * 2.5);
      if (FANT || c.f === 'helibot' || c.f === 'truckbot' || c.f === 'demon') c.hd += wrapA(Math.atan2(c.vel.x, Math.max(.2, c.vel.z + .6 * c.vel.length())) * .9 - c.hd) * (1 - Math.exp(-dt * 4));
      else if (hv > .12 * mx) c.hd += wrapA(Math.atan2(-c.vel.z, c.vel.x) - c.hd) * (1 - Math.exp(-dt * 4));
      const grow = sstep(Math.min(1, age / .6)), shrink = back ? Math.min(1, c.pos.distanceTo(hm) / (1.6 * sc)) : 1, s1 = grow * shrink;
      c.g.position.copy(c.pos); c.g.scale.setScalar(Math.max(.0001, u * s1));  c.g.rotation.set(0, c.hd, c.f === 'heli' ? -Math.min(.4, hv / mx * .6) : 0); c.m.rotation.y = (1 - grow) * Math.PI * 2; if (FANT) { c.g.rotation.set(0, 0, 0); c.m.rotation.set(0, 0, 0); fUpd(c.m, c.f, c.fs || (c.fs = {}), t, dt, c.ph, wv, c.vel.x, air, grow > .95 && !back); }
      c.parts.spinY.forEach(o => { o.rotation.y += dt * 25; }); c.parts.spinZ.forEach(o => { o.rotation.z += dt * 40; }); c.parts.spinX.forEach(o => { o.rotation.x += dt * 36; });
      c.parts.wheel.forEach(o => { o.rotation.z -= hv * dt / (.14 * .83 * u); });
      c.ph += hv * dt / ((c.f === 'dog' ? .13 : .2) * u);
      c.parts.hip.forEach(o => { o.rotation.z = Math.sin(c.ph + o.userData.ph) * .55 * wv; }); c.parts.knee.forEach(o => { o.rotation.z = Math.max(0, -Math.cos(c.ph + o.userData.ph)) * .7 * wv; });
      animParts(c.parts, t, c.ph, wv);
      c.done = back && (c.pos.distanceTo(hm) < .25 * sc || t > cloneEnd + 3);
    }
    if (back && t > cloneEnd + .9 && clones.every(c => c.done)) { clones.forEach(c => S.remove(c.g)); clones = []; burstAt = t; revealAt = t; if (mergeTo) { mergeTo = false; prev = form = 'station'; mt = 1; lock = 'station'; lockAt = t; mode = 'drive'; wps = []; mark(); } else if (lock === 'all') { lock = null; mark(); mode = 'back'; until = t + 2; } }
  }
  /* 옆 단추: 기본 깡이 / 소방헬기 깡이 / 소방차 깡이 */
  const bar = document.createElement('div'); bar.className = 'ag-forms'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '깡이 모습 바꾸기');
  const mark = () => bar.querySelectorAll('.ag-form').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.f === (lock === 'station' ? 'merge' : lock))); b.title = b.getAttribute('aria-label') + (b.dataset.f === lock ? ' (한 번 더 누르면 풀림)' : ''); });
  const canMerge = t => lock === 'all' && clones.length === CL.length && splitDone && t < cloneEnd && !mergeTo;
  function choose(k) { const t = performance.now() / 1000;
    if (k === 'merge') { if (lock === 'station') { lock = null; wps = []; mode = 'back'; until = t + 2; mark(); return; } if (!canMerge(t)) return; mergeTo = true; cloneEnd = t; mark(); return; }
    if (lock === k) { lock = null; wps = []; mode = 'back'; until = t + 2; if (k === 'all') cloneEnd = t; mark(); return; }
    if (lock === 'all' && k !== 'all') { clones.forEach(c => S.remove(c.g)); clones = []; revealAt = -99; mergeTo = false; }
    lock = k; lockAt = t; wps = [];
    if (k === 'robot' || k === 'all') { setForm('robot', t); mode = 'back'; if (k === 'all') spawnClones(t); }
    else { setForm(k, t); mode = AIR(k) ? 'fly' : 'drive'; }
    mark(); }
  (FANT ? [['robot', '군주', '군주 깡이'], ['truck', '기사', '기사 깡이'], ['helibot', '마법사', '마법사 깡이'], ['truckbot', '버그베어', '버그베어 깡이'], ['dog', '요정', '요정 깡이'], ['spart', '데스나이트', '데스나이트 깡이'], ['delf', '늑대인간', '늑대인간 깡이'], ['heli', '드레이크', '드레이크 깡이'], ['cock', '코카트리스', '코카트리스 깡이'], ['all', '전부', '분신술: 모든 모습 나오기'], ['merge', '합체', '합체: 거대한 흑룡(전부 나왔을 때)']] : [['robot', '기본', '기본 깡이'], ['heli', '헬기', '소방헬기 깡이'], ['helibot', '헬기로봇', '소방헬기 로봇 깡이'], ['truck', '소방차', '소방차 깡이'], ['truckbot', '소방차로봇', '소방차 로봇 깡이'], ['dog', '로봇개', '4족 보행 로봇개 깡이'], ['all', '전부', '분신술: 모든 깡이 나오기'], ['merge', '합체', '합체: 소방서 로봇 깡이(전부 나왔을 때)']]).forEach(([k, l, tt]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ag-form'; b.dataset.f = k; b.title = tt; b.setAttribute('aria-label', tt); b.innerHTML = ICON[k] + `<span>${l}</span>`; b.addEventListener('click', e => { e.stopPropagation(); choose(k); }); bar.appendChild(b); });
  cv.parentElement.appendChild(bar); mark();
  const btns = [...bar.querySelectorAll('.ag-form')], tmpV = new T.Vector3();
  function placeBtns() { flowN.forEach((n, i) => { n.getWorldPosition(tmpV); const c = tmpV.clone().project(cam), e = tmpV.clone().add(new T.Vector3(FR * sc, 0, 0)).project(cam); const x = (c.x + 1) / 2 * SW, y = (1 - c.y) / 2 * SH, rad = Math.max(16, Math.abs(e.x - c.x) / 2 * SW * 1.15); const b = btns[i].style; b.left = x.toFixed(1) + 'px'; b.top = y.toFixed(1) + 'px'; b.width = b.height = (rad * 2).toFixed(1) + 'px'; }); }
  const fplane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  /* 화면 어디서든 깡이를 누르면 대답한다 */
  const scr = new T.Vector3();
  const onTap = e => { if (e.target.closest('button, input, a, textarea, .ag-say, .ag-prev, .ag-you, .ag-chips, .ag-hist, .ag-bottom, .ag-top')) return; const hr = cv.getBoundingClientRect(); scr.copy(bot.position).project(cam); const x = (scr.x + 1) / 2 * SW + hr.left, y = (1 - scr.y) / 2 * SH + hr.top; const edge = bot.position.clone().add(new T.Vector3(0, .7 * sc * K, 0)).project(cam); const rad = Math.abs(edge.y - scr.y) / 2 * SH * 1.3; if (Math.hypot(e.clientX - x, e.clientY - y) < rad) return fig.click();
    if (!lock || lock === 'robot' || lock === 'all' || e.target.closest('.ag-forms')) return; const px = e.clientX - hr.left, py = e.clientY - hr.top;
    if (AIR(lock)) { const v = toWorld(px, py, 0); v.y = Math.max(base.position.y + .9 * sc, v.y); wps = [v]; }
    else { ndc.set(px / SW * 2 - 1, -(py / SH) * 2 + 1); ray.setFromCamera(ndc, cam); fplane.constant = -floorY(); const v = ray.ray.intersectPlane(fplane, new T.Vector3()); if (!v || v.z > D - 2.5) return; if (!truckFits(v, form)) { for (let k = 1; k <= 12; k++) { const w = v.clone().lerp(park(), k / 12); if (truckFits(w)) { wps = [w]; break; } } } else wps = [v]; }
    until = performance.now() / 1000 + 6; lockAt = performance.now() / 1000; };
  cv.parentElement.addEventListener('pointerdown', onTap);

  /* ── 움직임 ── */
  const ease = p => p < .5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2, bump = p => Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
  const L = (a, b, k) => a + (b - a) * k;
  const EMO = { spin: 1.6, jump: 1.3, cheer: 1.8, peek: 2.4, sit: 4, dance: 3.2, run: 2.8, salute: 2.4, flip: 1.5, bounce: 1.8 };
  let emo = '', emoAt = 0, blinkAt = 2, last = performance.now() / 1000;
  const cur = {}; const sm = (k, v, s) => (cur[k] = L(cur[k] ?? v, v, s));
  function pose(t, dt) {
    const cls = fig.className, speak = /\bspeak\b/.test(cls), think = /\bthink\b/.test(cls), wave = /\bwave\b/.test(cls);
    const m = cls.match(/\bemo-(\w+)/); const e = m && EMO[m[1]] ? m[1] : '';
    if (e !== emo) { emo = e; emoAt = t; }
    const p = emo ? Math.min(1, (t - emoAt) / EMO[emo]) : 0, k = emo ? ease(p) : 0, b = bump(p);
    const ex = parseFloat(fig.style.getPropertyValue('--ex')) || 0, ey = parseFloat(fig.style.getPropertyValue('--ey')) || 0;
    let y = .07 * Math.sin(t * 1.9), x = 0, rx = 0, ry = .15 * Math.sin(t * .5), rz = .05 * Math.sin(t * 1.1), sc = 1;
    let hx = -ey * .05 + .05 * Math.sin(t * .9), hy = ex * .1, hz = .06 * Math.sin(t * .7);
    let hL = .25 + .1 * Math.sin(t * 2), hR = -.25 - .1 * Math.sin(t * 2 + 1);
    if (think) { hz = .25; hx = .1; hR = -2.2; }
    if (wave) { hR = -2.4 + .5 * Math.sin(t * 12); rz = -.08; }
    if (speak) hx += .05 * Math.sin(t * 7);
    switch (emo) {
      case 'spin': ry = Math.PI * 2 * k; y += b * .25; break;
      case 'jump': y += b * .6; sc = 1 + .08 * Math.sin(p * Math.PI * 2); hL = 2.4 * b; hR = -2.4 * b; break;
      case 'cheer': y += Math.abs(Math.sin(p * Math.PI * 4)) * .3; hL = 2.6 + .4 * Math.sin(t * 14); hR = -2.6 - .4 * Math.sin(t * 14); ry = Math.sin(p * Math.PI * 2) * .5; break;
      case 'peek': hy = Math.sin(p * Math.PI * 2) * .9; ry = Math.sin(p * Math.PI * 2) * .4; x = Math.sin(p * Math.PI * 2) * .2; break;
      case 'sit': { const s = bump(Math.min(1, p * 1.25)); y -= .35 * s; sc = 1 - .06 * s; hz = .15 * s; break; }
      case 'dance': x = Math.sin(p * Math.PI * 4) * .3; rz = Math.sin(p * Math.PI * 4) * .3; y += Math.abs(Math.sin(p * Math.PI * 8)) * .15; hL = 1.2 + Math.sin(t * 9); hR = -1.2 + Math.cos(t * 9); hz = -rz * .7; break;
      case 'run': x = Math.sin(p * Math.PI * 2) * .55; rz = -Math.cos(p * Math.PI * 2) * .3; ry = Math.cos(p * Math.PI * 2) * .6; break;
      case 'salute': rx = -.15 * b; hR = -2.6 * b; hx = -.1 * b; sc = 1 + .12 * b; break;
      case 'flip': y += b * .7; rx = -Math.PI * 2 * k; break;
      case 'bounce': y += Math.abs(Math.sin(p * Math.PI * 4)) * .35; sc = 1 + .06 * Math.cos(p * Math.PI * 8); break;
    }
    const s = 1 - Math.exp(-dt * 10), sF = emo === 'spin' || emo === 'flip' ? 1 : s;
    off.set(sm('x', x, s), sm('y', y, s), 0);
    body.rotation.x = sm('rx', rx, sF); body.rotation.y = sm('ry', ry, sF); body.rotation.z = sm('rz', rz, s); body.scale.setScalar(sm('sc', sc, s));
    head.rotation.x = sm('hx', hx, s); head.rotation.y = sm('hy', hy, s); head.rotation.z = sm('hz', hz, s);
    hands[0].rotation.z = sm('hl', hL, s); hands[1].rotation.z = sm('hr', hR, s);
    if (t > blinkAt) blinkAt = t + 2.5 + Math.random() * 3;
    const bl = Math.max(0, 1 - Math.abs(t - (blinkAt - .12)) / .08); eyes.forEach(o => { o.scale.y = 1 - bl * .85; });
    mouth.visible = speak; if (speak) mbars.forEach((o, n) => { o.scale.y = .4 + Math.abs(Math.sin(t * 14 + n * 1.3)) * 1.6; });
    if (lordIn) { lordIn.rotation.copy(body.rotation); lordIn.scale.copy(body.scale); lordHead.rotation.copy(head.rotation); lordArms[0].rotation.z = -.12 - Math.max(0, hands[0].rotation.z - .25) * .9; lordArms[1].rotation.z = .12 + Math.max(0, -hands[1].rotation.z - .25) * .9; }
    return think;
  }
  function animate(t, think, near) {
    const f = think ? 3 : 1;
    ticks.rotation.z = -t * .08 * f; segRing.rotation.z = t * .35 * f; segRing2.rotation.z = Math.PI * 1.45 + t * .35 * f; dots.rotation.z = t * .12 * f; outer.rotation.z = -t * .05;
    sweep.rotation.z = -t * 1.6 * f;
    dr1.rotation.y = t * .4 * f; dr2.rotation.y = -t * .7 * f; dr3.rotation.y = t * .15;
    ripples.forEach((m, i) => { const q = ((t * .45 + i / 3) % 1); m.scale.setScalar(.4 + q * 1.6); m.material.opacity = .6 * (1 - q); });
    flare.material.opacity = .7 + .25 * Math.sin(t * 5); core.material.opacity = .8 + .2 * Math.sin(t * 9);
    const lb = bot.position.clone().sub(base.position).divideScalar(sc), grd = GROUND(form) && mt > .5, ft = grd ? (GH[form] || TH) * K - .02 : (form === 'robot' ? .72 : .62) * K; const bA = new T.Vector3(lb.x, Math.max(.05, lb.y - ft), lb.z), bB = new T.Vector3(lb.x + (grd ? 0 : PX), .01, Math.min(PZ, Math.max(-1, lb.z + (grd ? 0 : PZ - .15))));
    pad.position.set(bB.x, .01, bB.z); ripples.forEach(m => m.position.set(bB.x, .012, bB.z)); flare.position.set(bB.x, .016, bB.z); fpool.position.set(bB.x, .004, bB.z * .7); under.position.set(bB.x, .35, bB.z + .4);
    const on = (.5 + .5 * Math.max(near, form === 'robot' ? .6 : .35)) * Math.min(1, (bA.y - .05) / .4); beam.material.opacity = .55 * on; core.material.opacity *= on; coreW.material.opacity = .35 * on; const bd = bA.clone().sub(bB), bl = Math.max(.001, bd.length()); bd.normalize(); [beam, core, coreW].forEach(o => { o.position.copy(bB).addScaledVector(bd, bl / 2); o.quaternion.setFromUnitVectors(UPV, bd); o.scale.y = bl; });
    motes.forEach(m => { const u = m.userData, q = (t * u.s + u.o) % 1; m.position.copy(bB).addScaledVector(bd, q * bl).add(new T.Vector3(Math.cos(u.a + t) * u.r * (1 - q), 0, Math.sin(u.a + t) * u.r * (1 - q))); m.material.opacity = Math.sin(q * Math.PI); });
    wires.forEach(w => { const q = (t * w.sp * f + w.o) % 1; w.m.position.copy(w.cur.getPoint(q)); w.m.material.opacity = Math.sin(q * Math.PI); });
    nodes.forEach((n, i) => { n.position.z = (n.userData.z ??= n.position.z) + .03 * Math.sin(t * 1.4 + i); });
    { const ci = Math.floor(t / 3) % 4; clock.forEach((n, i) => n.userData.set(i === ci)); }
    { const cur = (lock === 'station' ? 'merge' : lock) || (mode === 'home' || mode === 'back' ? 'robot' : form); flowN.forEach((n, i) => n.userData.set(FK[i] === cur)); }
    nodes.forEach(n => { n.userData.pop = Math.max(0, n.userData.pop - .04); const hot = n.userData.hot ? 1.08 : 1; n.scale.setScalar(hot + .18 * Math.sin(n.userData.pop * Math.PI)); });
    panels.forEach(p => { p.g.position.y = p.y + .05 * Math.sin(t * 1.1 + p.p); });
    hubBack.material.opacity = .75 + .2 * Math.sin(t * 2.3);
    stars[2].material.opacity = .7 + .25 * Math.sin(t * 2.3 + 2); poles.forEach(m => { const u = m.userData, w = Math.max(0, Math.sin(t * 3.1 + u.p)) ** 8, v = .55 + .25 * Math.sin(t * 5.3 + u.p * 2) + .4 * w; m.material.opacity = Math.min(1, v); m.scale.setScalar(u.s * (.8 + .55 * w + .12 * Math.sin(t * 7 + u.p))); m.material.rotation = .25 * w; });
    stars[0].material.opacity = .75 + .2 * Math.sin(t * 1.7); stars[1].material.opacity = .5 + .4 * Math.sin(t * 2.9 + 1);
    if (t > shootAt + 1.4) { shootAt = t + 4 + Math.random() * 6; shootDir = Math.random() < .5 ? -1 : 1; shoot.userData.y = 8 + Math.random() * 8; }
    { const q = (t - shootAt) / 1.2; if (q >= 0 && q <= 1) { shoot.position.set(shootDir * (-18 + q * 36), shoot.userData.y - q * 5, -20); shoot.material.rotation = shootDir > 0 ? -.14 : Math.PI + .14; shoot.material.opacity = Math.sin(q * Math.PI); } else shoot.material.opacity = 0; }
    { // 큰 유성: 3초마다 뒷배경을 가로질러, 왼쪽 위 → 오른쪽 아래 / 오른쪽 위 → 왼쪽 아래를 번갈아 (각도는 매번 다르게)
      if (t > metAt) { const R = (a, b) => a + Math.random() * (b - a), [h0, h1] = metN++ % 2 ? [R(9.3, 11.8), R(3.2, 6)] : [R(.2, 2.7), R(6, 8.8)], at = h => { const a = h / 12 * Math.PI * 2; return [SW * (.5 + .62 * Math.sin(a)), SH * (.5 - .62 * Math.cos(a))]; };
        metA = toWorld(...at(h0), -11); metB = toWorld(...at(h1), -11); metT0 = t; metDur = 1.4 + Math.random() * .7; metAt = t + 3; }
      const u = (t - metT0) / metDur;
      if (u >= 0 && u <= 1) { const e = u * u * (3 - 2 * u), hd = metA.clone().lerp(metB, e), dir = metB.clone().sub(metA), Lt = dir.length() * .4, op = Math.min(1, u / .12, (1 - u) / .25); dir.normalize();
        met.position.copy(hd).addScaledVector(dir, -Lt / 2); met.rotation.z = Math.atan2(dir.y, dir.x); met.scale.set(Lt, Lt * .07, 1); met.material.opacity = op; met.visible = true;
        metHead.position.copy(hd); metHead.material.opacity = op; metHead.scale.setScalar(Lt * .16); metHead.visible = true; }
      else met.visible = metHead.visible = false; }
  }
  let raf = 0, shown = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const now = performance.now() / 1000, dt = Math.min(.05, now - last); last = now;
    const panelEl = fig.closest('.ag-full');
    if (!fig.isConnected || document.hidden || (panelEl && panelEl.hidden)) return;
    placeBtns(); const think = pose(now, dt), busy = think || /\bspeak\b/.test(fig.className); const near = fly(now, dt, busy); runClones(now, dt); if (wantMerge && now > wantMerge) { wantMerge = 0; if (canMerge(now)) choose('merge'); } { const mb = btns[btns.length - 1], on = canMerge(now) || lock === 'station'; if (mb.disabled === on) { mb.disabled = !on; mb.classList.toggle('ag-ready', on && lock !== 'station'); } }
    bot.position.copy(pos).addScaledVector(off, sc * (form === "robot" ? 1 : 1 - Math.min(1, mt * 2))); animate(now, think, near);
    if (FANT) fxRun(now);
    R.render(S, cam);
    if (cv.style.opacity === '0' && ++shown >= 3) { cv.style.opacity = '1'; ready && ready(); }
  }
  frame();
  function sayForm(k) { const t = performance.now() / 1000;
    if (k === 'auto') { if (lock === 'all') { cloneEnd = Math.min(cloneEnd, t); return 'auto'; } if (lock) { lock = null; wps = []; mode = 'back'; until = t + 2; mark(); } return 'auto'; }
    if (k === 'merge') { if (lock === 'station') return 'already'; if (canMerge(t)) { choose('merge'); return 'merge'; } if (lock !== 'all') choose('all'); wantMerge = t + 2.6; return 'merge-soon'; }
    if (!FORMS[k] && k !== 'all') return 'none';
    if (lock === k || (k === 'robot' && !lock && form === 'robot' && mode === 'home')) { lockAt = t; return 'already'; }
    choose(k); return k; }
  return { form: sayForm, stop() { cancelAnimationFrame(raf); ro.disconnect(); cv.parentElement && cv.parentElement.removeEventListener('pointerdown', onTap); R.dispose(); bar.remove(); cv.remove(); fig.classList.remove('is3d'); } };
}
