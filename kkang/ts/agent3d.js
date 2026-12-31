/* KKANG 에이전트 3D 본체 — 은빛 로봇과 홀로그램 그래프 화면을 진짜 3D(three.js · WebGL)로 그린다.
   · agent.js 가 import('./agent3d.js') 로 불러 start(fig) 를 부른다. WebGL 이 안 되면 그대로 SVG 그림을 쓴다.
   · 상태(말하기 · 생각 · 인사 · 몸짓 emo-*)는 fig 의 class 로 읽는다. 대화창이 닫혀 있거나 탭이 숨으면 그리지 않는다. */
import * as T from './vendor/three/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/three/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

export function start(fig) {
  const cv = document.createElement('canvas'); cv.className = 'ag-3d';
  let R;
  try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' }); } catch (e) { return null; }
  if (!R.getContext()) return null;
  fig.appendChild(cv); fig.classList.add('is3d');
  const phone = matchMedia('(pointer: coarse), (max-width: 900px)').matches;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, phone ? 1.5 : 2));
  R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const S = new T.Scene();
  const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const cam = new T.PerspectiveCamera(28, 1, .1, 50);

  /* 조명: 위 앞쪽 큰 빛(그림자) + 뒤쪽 하늘색 테두리 빛 + 아래 반사 */
  S.add(new T.HemisphereLight(0xffffff, 0xb8cad3, .55));
  const key = new T.DirectionalLight(0xffffff, 2.3); key.position.set(.6, 6, 2.6); key.castShadow = true;
  key.shadow.mapSize.set(phone ? 512 : 1024, phone ? 512 : 1024); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3, near: .5, far: 20 }); key.shadow.radius = 6; key.shadow.bias = -.0005;
  S.add(key);
  const rim = new T.DirectionalLight(0x8ff0ff, 1.6); rim.position.set(-3, 2.5, -3); S.add(rim);
  const rim2 = new T.DirectionalLight(0xffd6ea, .6); rim2.position.set(3, 1, -2); S.add(rim2);
  const ground = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: .2 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; S.add(ground);

  /* 재질 */
  const shell = new T.MeshPhysicalMaterial({ color: 0xe3ebf0, metalness: .5, roughness: .24, clearcoat: 1, clearcoatRoughness: .08 });
  const dark = new T.MeshPhysicalMaterial({ color: 0x1d252c, metalness: .55, roughness: .32, clearcoat: .7, clearcoatRoughness: .15 });
  const visor = new T.MeshPhysicalMaterial({ color: 0x04070b, metalness: .3, roughness: .04, clearcoat: 1, clearcoatRoughness: .02 });
  const glowC = new T.MeshBasicMaterial({ color: 0xc8ffff, toneMapped: false });
  const cyan = new T.MeshBasicMaterial({ color: 0x66e6f4, toneMapped: false });
  const M = (g, m, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
  const G = (x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); return g; };
  /* 빛 번짐(눈 · 가슴) — 동그란 그라데이션 그림을 더해 그린다 */
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gx = gc.getContext('2d'); const gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(210,255,255,1)'); gr.addColorStop(.35, 'rgba(120,235,255,.55)'); gr.addColorStop(1, 'rgba(120,235,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
  const glowTex = new T.CanvasTexture(gc);
  const glow = (s, op = .9) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); sp.scale.set(s, s, 1); return sp; };

  /* ── 로봇 ── 발바닥이 y=0, 얼굴은 +z(카메라 쪽) */
  const bot = G(-.62, 0, 0); bot.rotation.y = .32; S.add(bot);
  const body = G(0, 0, 0); bot.add(body);
  // 몸통
  const torso = G(0, .68, 0); body.add(torso);
  const tor = M(new T.CapsuleGeometry(.42, .3, 8, 24), shell); tor.scale.set(1, 1, .86); tor.position.y = .4; torso.add(tor);
  const belt = M(new T.TorusGeometry(.37, .055, 12, 40), dark); belt.rotation.x = Math.PI / 2; belt.position.y = .06; torso.add(belt);
  const chestRing = M(new T.TorusGeometry(.085, .018, 10, 32), cyan, false); chestRing.position.set(0, .46, .36); torso.add(chestRing);
  const chestCore = M(new T.SphereGeometry(.05, 16, 12), glowC, false); chestCore.position.set(0, .46, .355); torso.add(chestCore);
  const chestGlow = glow(.34, .7); chestGlow.position.set(0, .46, .39); torso.add(chestGlow);
  const neck = M(new T.CylinderGeometry(.13, .16, .16, 24), dark); neck.position.y = .9; torso.add(neck);
  // 머리
  const head = G(0, .96, 0); torso.add(head);
  const skull = M(new RoundedBoxGeometry(1.06, .9, .9, 6, .38), shell); skull.position.y = .45; head.add(skull);
  const vis = M(new RoundedBoxGeometry(.84, .56, .3, 6, .14), visor); vis.position.set(0, .45, .32); head.add(vis);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const e = M(new T.SphereGeometry(.085, 20, 14), glowC, false); e.scale.set(1, .85, .35); e.position.set(sx * .17, .47, .475); head.add(e);
    const g = glow(.42, .85); g.position.set(sx * .17, .47, .5); head.add(g); eyes.push(e, g);
    const ear = M(new T.CylinderGeometry(.2, .2, .16, 32), dark); ear.rotation.z = Math.PI / 2; ear.position.set(sx * .56, .42, 0); head.add(ear);
    const er = M(new T.TorusGeometry(.11, .016, 10, 32), cyan, false); er.rotation.y = Math.PI / 2; er.position.set(sx * .645, .42, 0); head.add(er);
  }
  const mouth = G(0, .3, .47); head.add(mouth);
  const mbars = [0, 1, 2, 3, 4].map(n => { const b = M(new T.BoxGeometry(.026, .05, .01), glowC, false); b.position.x = (n - 2) * .045; mouth.add(b); return b; }); mouth.visible = false;
  // 팔(어깨 · 팔꿈치 마디)
  const arm = sx => {
    const sh = G(sx * .5, 1.3, 0); body.add(sh);
    sh.add(M(new T.SphereGeometry(.12, 20, 14), dark));
    const up = M(new T.CapsuleGeometry(.1, .2, 6, 16), shell); up.position.y = -.2; sh.add(up);
    const el = G(0, -.38, 0); sh.add(el);
    el.add(M(new T.SphereGeometry(.095, 16, 12), dark));
    const fo = M(new T.CapsuleGeometry(.09, .16, 6, 16), shell); fo.position.y = -.16; el.add(fo);
    const band = M(new T.TorusGeometry(.088, .022, 8, 24), dark); band.rotation.x = Math.PI / 2; band.position.y = -.24; el.add(band);
    const hand = M(new T.SphereGeometry(.13, 20, 16), shell); hand.position.y = -.38; hand.scale.set(1, .95, .9); el.add(hand);
    const th = M(new T.SphereGeometry(.05, 12, 10), shell); th.position.set(-sx * .1, -.34, .07); el.add(th);
    return { sh, el };
  };
  const aL = arm(-1), aR = arm(1);
  // 다리(엉덩이 · 무릎 마디)
  const leg = sx => {
    const hp = G(sx * .2, .66, 0); body.add(hp);
    const th = M(new T.CapsuleGeometry(.13, .14, 6, 16), shell); th.position.y = -.15; hp.add(th);
    const kn = G(0, -.32, 0); hp.add(kn);
    const sn = M(new T.CapsuleGeometry(.12, .08, 6, 16), shell); sn.position.y = -.1; kn.add(sn);
    const ft = M(new RoundedBoxGeometry(.32, .17, .44, 4, .07), dark); ft.position.set(0, -.25, .05); kn.add(ft);
    return { hp, kn };
  };
  const lL = leg(-1), lR = leg(1);

  /* ── 홀로그램 화면: 투명 유리 + 움직이는 그래프(그림판에 그려 붙임) ── */
  const scr = G(.95, 1.22, -.25); scr.rotation.y = -.42; S.add(scr);
  const W = 1.45, H = 1.85;
  const glass = new T.Mesh(new RoundedBoxGeometry(W, H, .03, 4, .012), new T.MeshPhysicalMaterial({ color: 0xe9ffff, metalness: 0, roughness: .06, transparent: true, opacity: .28, clearcoat: 1, depthWrite: false, side: T.DoubleSide }));
  scr.add(glass);
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 654; const px = pc.getContext('2d');
  const ptex = new T.CanvasTexture(pc); ptex.colorSpace = T.SRGBColorSpace; ptex.anisotropy = 4;
  const pan = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshBasicMaterial({ map: ptex, transparent: true, depthWrite: false, toneMapped: false })); pan.position.z = .02; scr.add(pan);
  const edge = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(W, H, .03)), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 })); scr.add(edge);
  const halo = glow(2.6, .25); halo.scale.set(2.3, 2.8, 1); halo.position.z = -.05; scr.add(halo);
  const rr = (x, y, w, h, r) => { px.beginPath(); px.roundRect(x, y, w, h, r); };
  function drawPanel(t, fast) {
    const sp = fast ? 3 : 1, c = px; c.clearRect(0, 0, 512, 654);
    c.lineCap = c.lineJoin = 'round';
    c.fillStyle = 'rgba(60,170,190,.45)'; rr(36, 36, 150, 14, 7); c.fill(); rr(36, 62, 96, 10, 5); c.fill(); rr(36, 82, 120, 10, 5); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; rr(330, 34, 140, 52, 10); c.stroke();
    // 확인 상자 2개(가끔 톡)
    const chk = (x, y, s, ph) => { const k = 1 + .14 * Math.max(0, Math.sin(t * 1.7 * sp + ph)) ** 8; c.save(); c.translate(x, y); c.scale(k, k); c.fillStyle = 'rgba(255,255,255,.35)'; c.strokeStyle = '#fff'; c.lineWidth = 4; rr(-s, -s * .85, s * 2, s * 1.7, 12); c.fill(); c.stroke(); c.lineWidth = 9; c.beginPath(); c.moveTo(-s * .45, 0); c.lineTo(-s * .1, s * .35); c.lineTo(s * .5, -s * .35); c.stroke(); c.restore(); };
    chk(400, 150, 38, 0); chk(112, 560, 46, 2);
    // 톱니(돈다)
    const gear = (x, y, r, a) => { c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, r * .38, 0, 7); c.stroke(); for (let n = 0; n < 8; n++) { c.rotate(Math.PI / 4); c.beginPath(); c.moveTo(r, 0); c.lineTo(r + 13, 0); c.stroke(); } c.restore(); };
    gear(410, 262, 30, t * .8 * sp); gear(420, 572, 38, -t * .6 * sp);
    // 막대그래프(높이가 출렁)
    const bars = [130, 190, 160, 260, 240, 330];
    bars.forEach((h, n) => { const hh = h * (.88 + .12 * Math.sin(t * 1.6 * sp + n)); const x = 52 + n * 58, y = 520 - hh; const g = c.createLinearGradient(0, y, 0, 520); g.addColorStop(0, 'rgba(240,255,255,.95)'); g.addColorStop(1, 'rgba(80,210,225,.25)'); c.fillStyle = g; rr(x, y, 40, hh, 6); c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.stroke(); });
    // 꺾은선(그려지며 올라감) + 화살표
    const pts = [[50, 470], [130, 380], [200, 410], [280, 290], [340, 320], [440, 140]];
    const prog = Math.min(1, ((t * .35 * sp) % 1.6) / 1.1);
    const seg = []; let L = 0; for (let n = 1; n < pts.length; n++) { const d = Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]); seg.push(d); L += d; }
    let rem = L * prog; c.beginPath(); c.moveTo(...pts[0]); let end = pts[0];
    for (let n = 1; n < pts.length && rem > 0; n++) { const f = Math.min(1, rem / seg[n - 1]); end = [pts[n - 1][0] + (pts[n][0] - pts[n - 1][0]) * f, pts[n - 1][1] + (pts[n][1] - pts[n - 1][1]) * f]; c.lineTo(...end); rem -= seg[n - 1]; }
    c.strokeStyle = 'rgba(110,235,250,.45)'; c.lineWidth = 22; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.stroke();
    if (prog >= 1) { c.beginPath(); c.moveTo(400, 140); c.lineTo(440, 140); c.lineTo(440, 180); c.stroke(); }
    pts.slice(1, -1).forEach(p => { c.fillStyle = '#fff'; c.beginPath(); c.arc(p[0], p[1], 9, 0, 7); c.fill(); c.strokeStyle = '#4fd0e0'; c.lineWidth = 3; c.stroke(); });
    // 지나가는 반짝임
    const sx = ((t * .25) % 1.5) * 900 - 200; const sg = c.createLinearGradient(sx - 80, 0, sx + 80, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(0, 0, 512, 654);
    ptex.needsUpdate = true;
  }

  /* ── 크기 맞추기: 로봇 + 화면이 늘 다 보이게 카메라 거리를 정한다 ── */
  const FIT = { cx: .16, cy: 1.12, w: 3.2, h: 2.55 };
  function resize() {
    const w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight); R.setSize(w, h, false);
    cam.aspect = w / h; const vt = Math.tan(T.MathUtils.degToRad(cam.fov / 2));
    const d = Math.max(FIT.h / 2 / vt, FIT.w / 2 / (vt * cam.aspect)) + .9;
    cam.position.set(FIT.cx + .25, FIT.cy + .4, d); cam.lookAt(FIT.cx, FIT.cy, 0); cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(cv); resize();

  /* ── 움직임 ── */
  const ease = p => p < .5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2, bump = p => Math.sin(Math.PI * Math.min(1, Math.max(0, p)));
  const L = (a, b, k) => a + (b - a) * k;
  const EMO = { spin: 1.6, jump: 1.3, cheer: 1.8, peek: 2.4, sit: 4, dance: 3.2, run: 2.8, salute: 2.4, flip: 1.5, bounce: 1.8 };
  let emo = '', emoAt = 0, blinkAt = 2, run = true, last = performance.now() / 1000;
  const cur = {};
  const set = (o, k, v, s) => { const id = o.uuid + k; cur[id] = L(cur[id] ?? v, v, s); return cur[id]; };
  function pose(t, dt) {
    const cls = fig.className, speak = /\bspeak\b/.test(cls), think = /\bthink\b/.test(cls), wave = /\bwave\b/.test(cls);
    const m = cls.match(/\bemo-(\w+)/); const e = m && EMO[m[1]] ? m[1] : '';
    if (e !== emo) { emo = e; emoAt = t; }
    const p = emo ? Math.min(1, (t - emoAt) / EMO[emo]) : 0;
    const ex = parseFloat(fig.style.getPropertyValue('--ex')) || 0, ey = parseFloat(fig.style.getPropertyValue('--ey')) || 0;
    // 기본 자세: 왼손은 내리고, 오른손으로 화면을 가리킨다
    let by = .03 * Math.sin(t * 2.2), brx = 0, bry = 0, brz = .03 * Math.sin(t * 1.1), bx = 0;
    let hx = -ey * .05 + .04 * Math.sin(t * .9), hy = ex * .09 + .12 * Math.sin(t * .6), hz = .05 * Math.sin(t * .7);
    let lSz = -.18, lSx = 0, lEx = -.15, rSz = 1.75, rSx = -.35, rEz = .55 + .12 * Math.sin(t * 3), rEx = 0;
    let tLx = 0, tRx = 0, kL = 0, kR = 0;
    if (think) { hz = .22; hx = .12; lSx = -1.9; lSz = .35; lEx = -1.7; rEz = .3; }
    if (wave) { rSz = 2.75; rSx = 0; rEz = .5 * Math.sin(t * 12); }
    if (speak) { hx += .05 * Math.sin(t * 7); }
    const k = emo ? ease(p) : 0, b = bump(p);
    switch (emo) {
      case 'spin': bry = Math.PI * 2 * k; by += b * .25; lSz = -.7 * b - .18; rSz = L(rSz, .9, b); break;
      case 'jump': by += b * .7; lSz = -2.6 * b - .18; rSz = L(rSz, 2.7, b); kL = kR = -.5 * b; tLx = tRx = .4 * b; break;
      case 'cheer': by += Math.abs(Math.sin(p * Math.PI * 4)) * .3; lSz = -2.8; rSz = 2.8; lEx = rEz = .4 * Math.sin(t * 14); break;
      case 'peek': hy = Math.sin(p * Math.PI * 2) * .9; bry = Math.sin(p * Math.PI * 2) * .35; break;
      case 'sit': { const s = bump(Math.min(1, p * 1.25)); by -= .26 * s; tLx = tRx = -1.25 * s; kL = kR = 1.6 * s; brx = .12 * s; lSx = rSx = -.6 * s; break; }
      case 'dance': bx = Math.sin(p * Math.PI * 4) * .25; brz = Math.sin(p * Math.PI * 4) * .25; by += Math.abs(Math.sin(p * Math.PI * 8)) * .12; lSz = -1.5 - Math.sin(t * 8) * .8; rSz = 1.5 + Math.cos(t * 8) * .8; hz = -brz * .6; break;
      case 'run': { const w = Math.sin(t * 16); tLx = w * .8; tRx = -w * .8; kL = Math.max(0, -w) * 1.2; kR = Math.max(0, w) * 1.2; lSx = -w * .9; rSx = w * .9; rSz = .25; lSz = -.25; by += Math.abs(w) * .08; bx = Math.sin(p * Math.PI * 2) * .35; bry = .5 * Math.sign(Math.cos(p * Math.PI * 2)); break; }
      case 'salute': lSz = -.3; lSx = -2.5; lEx = -1.9; hx = -.08; brx = -.06; break;
      case 'flip': by += b * .9; brx = -Math.PI * 2 * k; lSz = -2.4 * b; rSz = L(rSz, 2.4, b); kL = kR = .9 * b; tLx = tRx = -.7 * b; break;
      case 'bounce': by += Math.abs(Math.sin(p * Math.PI * 4)) * .38; lSz = -.6 - .5 * Math.abs(Math.sin(p * Math.PI * 4)); rSz = L(rSz, 1.2, .5); break;
    }
    const s = 1 - Math.exp(-dt * 12), sF = emo === 'spin' || emo === 'flip' ? 1 : s;
    body.position.y = set(body, 'y', by, s); body.position.x = set(body, 'x', bx, s);
    body.rotation.x = set(body, 'rx', brx, sF); body.rotation.y = set(body, 'ry', bry, sF); body.rotation.z = set(body, 'rz', brz, s);
    head.rotation.x = set(head, 'x', hx, s); head.rotation.y = set(head, 'y', hy, s); head.rotation.z = set(head, 'z', hz, s);
    aL.sh.rotation.z = set(aL.sh, 'z', lSz, s); aL.sh.rotation.x = set(aL.sh, 'x', lSx, s); aL.el.rotation.x = set(aL.el, 'x', lEx, s);
    aR.sh.rotation.z = set(aR.sh, 'z', rSz, s); aR.sh.rotation.x = set(aR.sh, 'x', rSx, s); aR.el.rotation.z = set(aR.el, 'z', rEz, s); aR.el.rotation.x = set(aR.el, 'x', rEx, s);
    lL.hp.rotation.x = set(lL.hp, 'x', tLx, s); lR.hp.rotation.x = set(lR.hp, 'x', tRx, s); lL.kn.rotation.x = set(lL.kn, 'x', kL, s); lR.kn.rotation.x = set(lR.kn, 'x', kR, s);
    // 눈 깜빡 · 말할 때 입 빛
    if (t > blinkAt) blinkAt = t + 2.5 + Math.random() * 3;
    const bl = Math.max(0, 1 - Math.abs(t - (blinkAt - .12)) / .08); eyes.forEach((o, n) => { if (n % 2 === 0) o.scale.y = .85 * (1 - bl * .9); });
    mouth.visible = speak; if (speak) mbars.forEach((o, n) => { o.scale.y = .4 + Math.abs(Math.sin(t * 14 + n * 1.3)) * 1.6; });
    chestGlow.material.opacity = .5 + .3 * Math.sin(t * (think ? 8 : 3));
    // 화면이 살짝 떠다닌다
    scr.position.y = 1.22 + .04 * Math.sin(t * 1.3); scr.rotation.y = -.42 + .03 * Math.sin(t * .7);
    return think;
  }
  let pt = 0, raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const now = performance.now() / 1000, dt = Math.min(.05, now - last); last = now;
    const panel = fig.closest('.ag-full');
    if (!fig.isConnected || document.hidden || (panel && panel.hidden)) return;
    const think = pose(now, dt);
    if (now - pt > (phone ? 1 / 20 : 1 / 30)) { drawPanel(now, think); pt = now; }
    R.render(S, cam);
  }
  drawPanel(0, false); frame();
  return { stop() { cancelAnimationFrame(raf); ro.disconnect(); R.dispose(); cv.remove(); fig.classList.remove('is3d'); } };
}
