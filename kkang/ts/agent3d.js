/* KKANG 에이전트 3D 본체 v2 — 짙은 남색 공간에 은빛 로봇이 빛나는 둥근 고리 안에 떠 있고, 둘레 유리 화면 · 아이콘이 빛 선으로 이어지며,
   아래로 레이저 빛기둥이 바닥의 빛나는 받침과 업무 흐름 아이콘으로 퍼진다. (three.js · WebGL, 후처리 없이 더하기 빛으로 번짐을 만든다)
   · agent.js 가 import('./agent3d.js') 로 불러 start(fig) 를 부른다. WebGL 이 안 되면 그대로 SVG 그림을 쓴다.
   · 상태(말하기 · 생각 · 인사 · 몸짓 emo-*)는 fig 의 class 로 읽는다. 대화창이 닫혀 있거나 탭이 숨으면 그리지 않는다. */
import * as T from './vendor/three/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/three/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

export function start(fig) {
  const cv = document.createElement('canvas'); cv.className = 'ag-3d';
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: false, powerPreference: 'low-power' }); } catch (e) { return null; }
  if (!R.getContext()) return null;
  const host = fig.closest('.ag-full') || fig; host.insertBefore(cv, host.querySelector('.ag-bg') ? host.querySelector('.ag-bg').nextSibling : host.firstChild); host.classList.add('has3d'); fig.classList.add('is3d');
  const phone = matchMedia('(pointer: coarse), (max-width: 900px)').matches;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.75));
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
  R.setClearColor(0x081c40, 1);
  const S = new T.Scene(); S.fog = new T.Fog(0x081c40, 11, 26);
  { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); const g = x.createRadialGradient(100, 118, 0, 128, 128, 190); g.addColorStop(0, '#0B2452'); g.addColorStop(.45, '#071a3c'); g.addColorStop(1, '#020812'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const bt = new T.CanvasTexture(c); bt.colorSpace = T.SRGBColorSpace; S.background = bt; }
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .55;
  const cam = new T.PerspectiveCamera(34, 1, .1, 60);

  /* 빛: 위 앞쪽 흰 빛 + 고리 뒤에서 비추는 파란 빛(로봇 가장자리) + 바닥 레이저에서 올라오는 빛 */
  S.add(new T.HemisphereLight(0xbfd8ff, 0x0a1a3a, .5));
  const key = new T.DirectionalLight(0xffffff, 1.7); key.position.set(1, 4, 5); S.add(key);
  const back = new T.PointLight(0x3fa8ff, 18, 6, 1.6); back.position.set(0, 1.7, -.8); S.add(back);
  const under = new T.PointLight(0x8fe1ff, 6, 3, 2); under.position.set(0, .35, .4); S.add(under);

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
  const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: 0x07152f, metalness: .6, roughness: .45 })); floor.rotation.x = -Math.PI / 2; S.add(floor);
  const gridM = new T.LineBasicMaterial({ color: 0x2f7bff, transparent: true, opacity: .22, blending: T.AdditiveBlending, depthWrite: false });
  const gp = []; for (let i = -12; i <= 12; i++) { gp.push(i * .55, .002, -6, i * .55, .002, 6); gp.push(-7, .002, i * .5, 7, .002, i * .5); }
  S.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(gp, 3)), gridM));
  const fpool = new T.Mesh(new T.CircleGeometry(2.6, 64), new T.MeshBasicMaterial({ map: SOFT, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); fpool.rotation.x = -Math.PI / 2; fpool.position.y = .004; S.add(fpool);
  // 받침: 빛나는 동심원 · 도는 점선 고리 · 퍼지는 물결
  const pad = G(0, .01, 0); S.add(pad);
  [[.55, .012], [.85, .016], [1.2, .01]].forEach(([r, t]) => glowRing(r, t, 0x4fb4ff, pad, [Math.PI / 2, 0, 0]));
  const dashRing = (r, n, w, col, op) => { const g = new T.Group(); for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.RingGeometry(r - w, r + w, 8, 1, i * Math.PI * 2 / n, Math.PI * 2 / n * .55), ADD(col, op)); m.rotation.x = -Math.PI / 2; g.add(m); } pad.add(g); return g; };
  const dr1 = dashRing(1.02, 24, .018, 0xbdf4ff, .8), dr2 = dashRing(.7, 12, .03, 0x6fc6ff, .6), dr3 = dashRing(1.42, 60, .008, 0x8fe1ff, .55);
  const ripples = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(.97, 1, 96), ADD(0x8fe1ff, .6)); m.rotation.x = -Math.PI / 2; m.position.y = .012; S.add(m); return m; });
  const flare = spr(GLOW, 1.1, .9); flare.position.set(0, .05, 0); flare.scale.set(1.6, .5, 1); S.add(flare);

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
  const PATH = { mail: 'M3 5.5h18v13H3ZM3.5 6.5l8.5 7 8.5-7', doc: 'M6 3h8l4 4v14H6ZM14 3v4h4M9 12h6M9 16h6', fire: 'M12 3c4 4.5 7 8.2 7 12a7 7 0 0 1-14 0c0-2.8 1.2-4.8 2.8-6.4 0 2.4 1.2 3.6 2.4 4-.4-4 0-7 1.8-9.6Z',
    chk: 'M4 4h16v16H4ZM8 12l3 3 5-6', ppl: 'M12 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0M19 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M14 14.5c3.5-.5 6.5 1.5 6.5 4.5', gear: 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1', ok: 'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0M8 12l3 3 5-6' };
  const iconTex = (k, col) => tex(128, 128, (x) => { x.translate(28, 28); x.scale(3, 3); x.strokeStyle = col; x.lineWidth = 1.7; x.lineCap = x.lineJoin = 'round'; x.shadowColor = col; x.shadowBlur = 4; x.stroke(new Path2D(PATH[k])); });
  const nodes = [];
  const node = (k, pos, r = .2, hot = false) => {
    const g = G(...pos); S.add(g); const col = hot ? 0xffa860 : 0x6fc6ff;
    g.add(new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: 0x0a1f4a, transparent: true, opacity: .85, toneMapped: false })));
    const ring = glowRing(r, .008, col, g); ring.position.z = .005;
    const ic = new T.Mesh(new T.PlaneGeometry(r * 1.5, r * 1.5), new T.MeshBasicMaterial({ map: iconTex(k, hot ? '#FFE2C4' : '#DDF4FF'), transparent: true, depthWrite: false, toneMapped: false })); ic.position.z = .01; g.add(ic);
    const h = spr(hot ? ORANGE : GLOW, r * 4.2, .35); h.position.z = -.02; g.add(h);
    nodes.push(g); return g;
  };
  node('mail', [-1.62, 1.72, .05]); node('doc', [1.62, 1.72, .05]); node('fire', [0, 3.22, .05], .2, true);
  const flowN = ['chk', 'ppl', 'gear', 'ok'].map((k, i) => node(k, [-1.35 + i * .9, .34, 1.05], .2, i === 3));
  [0, 1, 2].forEach(i => { const g = G(-.9 + i * .9, .34, 1.06); S.add(g); const sh = new T.Shape(); sh.moveTo(-.2, -.012); sh.lineTo(.13, -.012); sh.lineTo(.13, -.05); sh.lineTo(.22, 0); sh.lineTo(.13, .05); sh.lineTo(.13, .012); sh.lineTo(-.2, .012); g.add(new T.Mesh(new T.ShapeGeometry(sh), ADD(0x9fdcff, .9))); });

  /* ── 빛 선(허브 ↔ 아이콘 ↔ 화면, 받침 → 업무 흐름) + 흐르는 빛 알갱이 ── */
  const wires = [];
  const wire = (pts, col = 0x6fc6ff) => {
    const cur = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'catmullrom', 0);
    S.add(new T.Line(new T.BufferGeometry().setFromPoints(cur.getPoints(64)), new T.LineBasicMaterial({ color: col, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })));
    const m = spr(GLOW, .09, 1); S.add(m); wires.push({ cur, m, o: Math.random(), sp: .25 + Math.random() * .2 });
  };
  wire([[-1.18, 1.72, 0], [-1.42, 1.72, .03]]); wire([[1.18, 1.72, 0], [1.42, 1.72, .03]]); wire([[0, 2.9, 0], [0, 3.02, .03]]);
  wire([[-1.62, 1.92, .05], [-1.62, 2.35, -.2], [-1.9, 2.55, -.5]]); wire([[1.62, 1.92, .05], [1.62, 2.35, -.2], [1.95, 2.6, -.5]]);
  wire([[-.2, 3.22, .05], [-1.3, 3.22, -.3], [-1.7, 3.1, -.5]]); wire([[.2, 3.22, .05], [1.3, 3.22, -.3], [1.75, 3.15, -.5]]);
  wire([[-1.62, 1.52, .05], [-1.7, 1.25, -.1], [-2.0, 1.2, -.25]]); wire([[1.62, 1.52, .05], [1.7, 1.25, -.1], [2.0, 1.2, -.25]]);
  [-1.35, -.45, .45, 1.35].forEach(x => wire([[x * .45, .02, .5], [x * .8, .02, .8], [x, .14, 1.05]], 0x8fe1ff));

  /* ── 유리 화면 4장 ── */
  const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  const glassBG = (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(225,238,255,.92)'); g.addColorStop(1, 'rgba(170,200,245,.82)'); x.fillStyle = g; rr(x, 4, 4, w - 8, h - 8, 22); x.fill(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 4; x.stroke(); x.fillStyle = 'rgba(90,130,220,.25)'; rr(x, 4, 4, w - 8, 44, 22); x.fill(); ['#ff6b6b', '#ffc04d', '#5ad17a'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(30 + i * 22, 26, 7, 0, 7); x.fill(); }); };
  const lines = (x, a, b, w, n, gap, col = 'rgba(60,90,160,.45)') => { x.fillStyle = col; for (let i = 0; i < n; i++) { rr(x, a, b + i * gap, w * [1, .82, .94, .66, .88, .74][i % 6], 9, 4.5); x.fill(); } };
  const P = {
    chat: (x, w, h) => { glassBG(x, w, h); x.fillStyle = 'rgba(80,130,230,.55)'; rr(x, 30, 80, 230, 44, 18); x.fill(); x.fillStyle = 'rgba(120,90,255,.75)'; rr(x, 150, 140, 220, 44, 18); x.fill(); x.fillStyle = 'rgba(80,130,230,.45)'; rr(x, 30, 200, 170, 40, 18); x.fill(); lines(x, 30, 260, 300, 1, 22); },
    cal: (x, w, h) => { glassBG(x, w, h); lines(x, 28, 76, 90, 8, 30); [['#7a8cff', 140, 72, 200], ['#ffa24d', 170, 132, 170], ['#4fc6ff', 140, 192, 210], ['#7a8cff', 200, 252, 150]].forEach(([c, a, b, ww]) => { x.fillStyle = c; rr(x, a, b, ww, 20, 10); x.fill(); }); },
    doc: (x, w, h) => { glassBG(x, w, h); x.fillStyle = 'rgba(80,110,240,.8)'; rr(x, 30, 70, 120, 22, 8); x.fill(); lines(x, 30, 112, 320, 11, 26); },
  };
  const panels = [];
  const panel = (kind, pos, ry, w, h) => {
    const t = tex(kind === 'chat' ? 400 : 380, kind === 'chat' ? 300 : 420, P[kind]);
    const g = G(...pos); g.rotation.y = ry; S.add(g);
    g.add(new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: .9, depthWrite: false, toneMapped: false, side: T.DoubleSide, fog: false })));
    const halo = new T.Mesh(new T.PlaneGeometry(w * 1.25, h * 1.25), new T.MeshBasicMaterial({ map: SOFT, transparent: true, opacity: .6, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); halo.position.z = -.02; g.add(halo);
    g.add(new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(w, h)), new T.LineBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: .8, blending: T.AdditiveBlending, toneMapped: false })));
    panels.push({ g, y: pos[1], p: Math.random() * 6 });
  };
  panel('chat', [-2.35, 3.05, -.7], .38, 1.1, .82); panel('cal', [2.35, 3.0, -.7], -.38, 1.05, 1.15);
  panel('doc', [-2.55, 1.15, -.45], .55, .95, 1.25); panel('doc', [2.55, 1.15, -.45], -.55, .95, 1.25);

  /* 반짝이는 먼지(공간감) */
  { const n = phone ? 60 : 140, p = []; for (let i = 0; i < n; i++) p.push((Math.random() - .5) * 9, Math.random() * 4.5, -1.5 - Math.random() * 4); S.add(new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), new T.PointsMaterial({ color: 0x9fd4ff, size: .025, transparent: true, opacity: .7, blending: T.AdditiveBlending, depthWrite: false }))); }

  /* ── 로봇: 둥근 머리 + 달걀 몸통 + 작은 손(팔다리 없이 떠 있음) ── */
  const shell = new T.MeshPhysicalMaterial({ color: 0xeef4fa, metalness: .35, roughness: .22, clearcoat: 1, clearcoatRoughness: .06 });
  const visor = new T.MeshPhysicalMaterial({ color: 0x03060c, metalness: .3, roughness: .04, clearcoat: 1, clearcoatRoughness: .02 });
  const dark = new T.MeshPhysicalMaterial({ color: 0x1b2433, metalness: .6, roughness: .3, clearcoat: .6 });
  const eyeM = new T.MeshBasicMaterial({ color: 0x9ff4ff, toneMapped: false });
  const BASE = 1.58;
  const bot = G(0, BASE, .15); S.add(bot);
  const body = G(0, 0, 0); bot.add(body);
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

  /* ── 본거지(고리 · 화면 · 바닥)를 한 묶음으로: 예전 그림 자리(figwrap)에 맞춰 놓고 크기를 맞춘다 ── */
  const base = new T.Group(); [...S.children].forEach(o => { if (o !== bot && o !== key && !o.isHemisphereLight) base.add(o); }); S.add(base);
  const wrap = fig.closest('.ag-figwrap') || fig;
  const D = 9, ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), hit = new T.Vector3();
  let SW = 1, SH = 1, sc = 1;
  const toWorld = (px, py, z = 0) => { ndc.set(px / SW * 2 - 1, -(py / SH) * 2 + 1); ray.setFromCamera(ndc, cam); plane.constant = -z; return ray.ray.intersectPlane(plane, hit) ? hit.clone() : new T.Vector3(); };
  function resize() {
    const host = cv.parentElement, hr = host.getBoundingClientRect(); SW = Math.max(1, cv.clientWidth); SH = Math.max(1, cv.clientHeight); R.setSize(SW, SH, false);
    cam.aspect = SW / SH; cam.position.set(0, 2.1, D); cam.lookAt(0, 1.6, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const r = wrap.getBoundingClientRect(), cx = r.left - hr.left + r.width / 2, top = r.top - hr.top + r.height * .02, bot0 = r.bottom - hr.top - r.height * .02;
    const a = toWorld(cx, top), b = toWorld(cx, bot0), wl = toWorld(r.left - hr.left - r.width * .25, bot0), wr = toWorld(r.right - hr.left + r.width * .25, bot0);
    sc = Math.max(.25, Math.min((a.y - b.y) / 3.6, (wr.x - wl.x) / 5.6));
    base.scale.setScalar(sc); base.position.set(b.x, b.y, 0); bot.scale.setScalar(sc);
  }
  const ro = new ResizeObserver(resize); ro.observe(cv); ro.observe(wrap); resize();

  /* ── 날아다니기: 고리에서 쉬다가 → 화면 여기저기 몇 군데를 돌고 → 돌아온다. 생각 · 말할 때는 곧장 집으로 ── */
  const home = () => new T.Vector3(base.position.x, base.position.y + BASE * sc, base.position.z + .15 * sc);
  const pos = home(), vel = new T.Vector3(), off = new T.Vector3();
  let mode = 'home', until = performance.now() / 1000 + 4, wps = [], heading = 0;
  const pick = () => { const z = (Math.random() * 2.6 - 1.4) * sc; const v = toWorld(SW * (.08 + Math.random() * .84), SH * (.14 + Math.random() * .62), z); v.y = Math.max(base.position.y + .8 * sc, v.y); return v; };
  const trail = Array.from({ length: phone ? 14 : 26 }, () => { const m = spr(GLOW, .12, 0); S.add(m); return m; }); let ti = 0, tAt = 0;
  const thr = spr(GLOW, .5, 0); bot.add(thr); thr.position.set(0, -.78, 0);
  function fly(t, dt, busy) {
    if (busy && mode !== 'home') { mode = 'back'; wps = []; }
    if (mode === 'home' && !busy && t > until) { mode = 'fly'; wps = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, pick); until = t + 3; }
    let tgt = home();
    if (mode === 'fly') { tgt = wps[0]; if (pos.distanceTo(tgt) < .35 * sc || t > until) { wps.shift(); until = t + 3; if (!wps.length) mode = 'back'; } }
    if (mode === 'back' && pos.distanceTo(tgt) < .08 * sc) { mode = 'home'; until = t + 5 + Math.random() * 4; }
    const k = mode === 'home' ? 6 : 2.6, dmp = mode === 'home' ? 5 : 2.2;
    vel.addScaledVector(tgt.clone().sub(pos), k * dt).multiplyScalar(Math.max(0, 1 - dmp * dt));
    const mx = 4.5 * sc; if (vel.length() > mx) vel.setLength(mx);
    pos.addScaledVector(vel, dt);
    const sp = vel.length() / mx, fast = mode !== 'home' ? Math.min(1, sp * 2) : 0;
    const want = fast > .2 ? Math.atan2(vel.x, Math.max(.2, vel.z + .6 * vel.length())) * .9 : 0;
    heading = L(heading, want, 1 - Math.exp(-dt * 4));
    bot.rotation.set(Math.max(-.5, Math.min(.5, vel.z * .12 / sc + vel.y * -.08 / sc)), heading, -vel.x * .14 / sc);
    // 빛 꼬리 · 발밑 추진 빛
    if (fast > .15 && t - tAt > .035) { tAt = t; const m = trail[ti++ % trail.length]; m.position.copy(pos).add(new T.Vector3(0, -.55 * sc, 0)); m.userData.t = t; m.scale.setScalar(.22 * sc); }
    trail.forEach(m => { const a = t - (m.userData.t ?? -9); m.material.opacity = Math.max(0, .8 - a * 1.4); m.scale.setScalar(Math.max(.01, (.22 - a * .15) * sc)); });
    thr.material.opacity = .25 + fast * .7;
    return mode === 'home' ? Math.max(0, 1 - pos.distanceTo(home()) / (.6 * sc)) : Math.max(0, 1 - pos.distanceTo(home()) / (.6 * sc)) * .5;
  }
  /* 화면 어디서든 깡이를 누르면 대답한다 */
  const scr = new T.Vector3();
  const onTap = e => { if (e.target.closest('button, input, a, textarea, .ag-say, .ag-prev, .ag-you, .ag-chips, .ag-hist, .ag-bottom, .ag-top')) return; const hr = cv.getBoundingClientRect(); scr.copy(bot.position).project(cam); const x = (scr.x + 1) / 2 * SW + hr.left, y = (1 - scr.y) / 2 * SH + hr.top; const edge = bot.position.clone().add(new T.Vector3(0, .7 * sc, 0)).project(cam); const rad = Math.abs(edge.y - scr.y) / 2 * SH * 1.3; if (Math.hypot(e.clientX - x, e.clientY - y) < rad) fig.click(); };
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
    return think;
  }
  function animate(t, think, near) {
    const f = think ? 3 : 1;
    ticks.rotation.z = -t * .08 * f; segRing.rotation.z = t * .35 * f; segRing2.rotation.z = Math.PI * 1.45 + t * .35 * f; dots.rotation.z = t * .12 * f; outer.rotation.z = -t * .05;
    sweep.rotation.z = -t * 1.6 * f;
    dr1.rotation.y = t * .4 * f; dr2.rotation.y = -t * .7 * f; dr3.rotation.y = t * .15;
    ripples.forEach((m, i) => { const q = ((t * .45 + i / 3) % 1); m.scale.setScalar(.4 + q * 1.6); m.material.opacity = .6 * (1 - q); });
    flare.material.opacity = .7 + .25 * Math.sin(t * 5); core.material.opacity = .8 + .2 * Math.sin(t * 9);
    const lp = base.worldToLocal(bot.position.clone()), top = Math.max(.1, lp.y - .78); beam.material.opacity = .55 * near; core.material.opacity *= near; coreW.material.opacity = .35 * near; motes.forEach(m => m.visible = near > .3); beam.scale.y = core.scale.y = coreW.scale.y = top; beam.position.y = core.position.y = coreW.position.y = top / 2;
    motes.forEach(m => { const u = m.userData, q = (t * u.s + u.o) % 1; m.position.set(Math.cos(u.a + t) * u.r * (1 - q), q * top, Math.sin(u.a + t) * u.r * (1 - q)); m.material.opacity = Math.sin(q * Math.PI); });
    wires.forEach(w => { const q = (t * w.sp * f + w.o) % 1; w.m.position.copy(w.cur.getPoint(q)); w.m.material.opacity = Math.sin(q * Math.PI); });
    nodes.forEach((n, i) => { n.position.z = (n.userData.z ??= n.position.z) + .03 * Math.sin(t * 1.4 + i); });
    flowN.forEach((n, i) => { const on = Math.max(0, Math.sin(t * 2.2 * f - i * .9)); n.scale.setScalar(1 + .1 * on ** 6); });
    panels.forEach(p => { p.g.position.y = p.y + .05 * Math.sin(t * 1.1 + p.p); });
    hubBack.material.opacity = .75 + .2 * Math.sin(t * 2.3);
  }
  let raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const now = performance.now() / 1000, dt = Math.min(.05, now - last); last = now;
    const panelEl = fig.closest('.ag-full');
    if (!fig.isConnected || document.hidden || (panelEl && panelEl.hidden)) return;
    const think = pose(now, dt), busy = think || /\bspeak\b/.test(fig.className); const near = fly(now, dt, busy);
    bot.position.copy(pos).addScaledVector(off, sc); animate(now, think, near);
    R.render(S, cam);
  }
  frame();
  return { stop() { cancelAnimationFrame(raf); ro.disconnect(); cv.parentElement && cv.parentElement.removeEventListener('pointerdown', onTap); R.dispose(); cv.remove(); fig.classList.remove('is3d'); } };
}
