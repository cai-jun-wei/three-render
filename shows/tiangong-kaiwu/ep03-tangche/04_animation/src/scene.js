import * as THREE from 'three';

const W = 1080, H = 1920; const QP = new URLSearchParams(location.search);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
await document.fonts.load('900 60px NSC');
const TL = await (await fetch('timeline.json')).json();
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const s5 = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const easeOutBack = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const win = (t, a, b, fi = 0.2, fo = 0.2) => sstep(a, a + fi, t) * (1 - sstep(b - fo, b, t));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const canvas = document.getElementById('c');
const PV = QP.get('pv') === '1'; const RSC = PV ? 0.5 : 1;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * RSC, H * RSC, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 200);
{ const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 0, 960); lg.addColorStop(0, '#6E4C34'); lg.addColorStop(0.45, '#93694A'); lg.addColorStop(1, '#5E412D'); g.fillStyle = lg; g.fillRect(0, 0, 540, 960);
  const rg = g.createRadialGradient(270, 480, 20, 270, 480, 520); rg.addColorStop(0, 'rgba(255,205,145,0.38)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 540, 960);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
scene.add(new THREE.HemisphereLight(0xFFE8CC, 0x5A4030, 1.15));
const key = new THREE.DirectionalLight(0xFFD7A8, 2.7); key.position.set(-5, 9, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; scene.add(key);
const fill = new THREE.DirectionalLight(0xFFE2C0, 1.0); fill.position.set(6, 3, 8); scene.add(fill);
const rim = new THREE.DirectionalLight(0xA8C8FF, 0.7); rim.position.set(3, 5, -7); scene.add(rim);

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, ...o });
const DIMS = []; const reg = (m) => { DIMS.push([m, m.color.clone()]); return m; };
function dimAll(k) { for (const [m, b] of DIMS) m.color.copy(b).multiplyScalar(k); }
function woodTex(seed, base, dark, stripes = 0) {
  const r = rng(seed); const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 60; i++) { const x0 = r() * 512; g.strokeStyle = `rgba(${dark},${0.08 + r() * 0.18})`; g.lineWidth = 1 + r() * 3; g.beginPath(); for (let y = 0; y <= 256; y += 8) { const x = x0 + 6 * Math.sin(y * 0.03 + i); y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  for (let k = 0; k < stripes; k++) { const x = (k + 0.5) * 512 / stripes; g.fillStyle = `rgba(${dark},0.55)`; g.fillRect(x - 7, 0, 14, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const box = (w, h, d, m, x, y, z) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; scene.add(me); return me; };
const cylY = new THREE.CylinderGeometry(1, 1, 1, 18);

// ---------- floor, base, frame ----------
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), reg(mat('#94694A', { roughness: 0.95 }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const BASE_TOP = 0.6;
const stone = reg(mat('#C2B196', { roughness: 0.9 }));
box(3.0, BASE_TOP, 2.4, stone, 0, BASE_TOP / 2, 0);
const grooveM = reg(mat('#8C7B62', { roughness: 0.9 }));
box(1.75, 0.03, 0.2, grooveM, 0.95, BASE_TOP + 0.005, 0.62); box(0.3, 0.03, 0.2, grooveM, 0.08, BASE_TOP + 0.005, 0.35);
box(0.35, 0.06, 0.18, grooveM, 1.62, BASE_TOP - 0.04, 0.62); // spout
const woodM = reg(new THREE.MeshStandardMaterial({ map: woodTex(3, '#C8925A', '90,55,25'), roughness: 0.7 }));
box(0.18, 2.3, 0.22, woodM, -1.32, BASE_TOP + 1.15, -1.0); box(0.18, 2.3, 0.22, woodM, 1.32, BASE_TOP + 1.15, -1.0);
box(3.0, 0.2, 0.26, woodM, 0, 2.82, -1.0); box(3.0, 0.2, 0.26, woodM, 0, 2.82, 0); box(0.2, 0.2, 1.0, woodM, -1.32, 2.82, -0.5); box(0.2, 0.2, 1.0, woodM, 1.32, 2.82, -0.5);

// ---------- rollers ----------
const R0 = 0.42, CX = 0.445, RY0 = BASE_TOP, RY1 = 2.2;
const rollTex = woodTex(7, '#B98450', '70,40,18', 10);
const rollers = [-1, 1].map((s, k) => {
  const g = new THREE.Group(); g.position.set(s * CX, 0, 0); scene.add(g);
  const m = reg(new THREE.MeshStandardMaterial({ map: rollTex, roughness: 0.65, emissive: '#000000' }));
  const c = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, RY1 - RY0 - 0.2, 40), m); c.position.y = (RY0 + RY1 - 0.2) / 2; c.castShadow = true; g.add(c);
  const tm = reg(mat('#9A6A3C', { roughness: 0.6, emissive: '#000000' }));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(R0 - 0.04, R0 - 0.04, 0.2, 32), tm); hub.position.y = RY1 - 0.1; g.add(hub);
  for (let i = 0; i < 14; i++) { const a = (i + (k ? 0.5 : 0)) / 14 * Math.PI * 2; const tb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.1), tm); tb.position.set(Math.cos(a) * (R0 + 0.02), RY1 - 0.1, -Math.sin(a) * (R0 + 0.02)); tb.rotation.y = a; g.add(tb); }
  const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, k === 0 ? 1.2 : 0.62, 14), woodM); ax.position.y = RY1 + (k === 0 ? 0.6 : 0.31); g.add(ax);
  return { g, m, tm };
});
const POLE = new THREE.Group(); rollers[0].g.add(POLE); POLE.position.y = 3.25;
const poleM = new THREE.MeshStandardMaterial({ map: woodTex(9, '#B07A48', '80,45,20'), roughness: 0.7, transparent: true });
{ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 6, 12).rotateZ(Math.PI / 2), poleM); p.position.x = 3.0; p.castShadow = true; POLE.add(p); }

// roller angle from speed profile
const VK = [[0, 0.434], [8.9, 0.0], [9.6, 0.0], [10.6, 0.434], [29.0, 0.434], [29.4, 0.55], [33.1, 0.55], [33.5, 1.3], [36.3, 1.3], [37.0, 0.35], [43, 0.35]];
const vAt = t => { for (let i = 0; i < VK.length - 1; i++) if (t <= VK[i + 1][0]) return lerp(VK[i][1], VK[i + 1][1], s5((t - VK[i][0]) / (VK[i + 1][0] - VK[i][0]))); return VK[VK.length - 1][1]; };
const DT = 1 / 240, NS = Math.ceil(44 / DT); const ANG = new Float32Array(NS); { let a = 0; for (let k = 0; k < NS; k++) { ANG[k] = a; a += vAt(k * DT) / R0 * DT; } }
const angAt = t => ANG[clamp(Math.round(t / DT), 0, NS - 1)];

// rotation arrows (orange arcs) on top of rollers
const ORANGE = new THREE.Color('#FF8A2A').multiplyScalar(1.5), BLUE = new THREE.Color('#3FC8FF').multiplyScalar(1.5), JUICE = new THREE.Color('#D8F04A');
function arcArrow(cx, dir) {
  const g = new THREE.Group(); g.position.set(cx, RY1 - 0.3, 0); scene.add(g);
  const m = new THREE.MeshBasicMaterial({ color: ORANGE, toneMapped: false, transparent: true });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 10, 48, Math.PI * 1.4), m); arc.rotation.x = -Math.PI / 2; g.add(arc);
  const a1 = Math.PI * 1.4; const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 16), m); head.position.set(Math.cos(a1) * 0.5, 0, -Math.sin(a1) * 0.5); head.rotation.set(0, 0, 0); head.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(-Math.sin(a1), 0, -Math.cos(a1))); g.add(head);
  if (dir < 0) g.scale.z = -1;
  return { g, m };
}
const ARC = [arcArrow(-CX, 1), arcArrow(CX, -1)];
// blue push arrows toward the gap
const BLU = [-1, 1].map(s => { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: BLUE, toneMapped: false, transparent: true });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12).rotateX(Math.PI / 2), m); g.add(sh); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 16).rotateX(-Math.PI / 2), m); hd.position.z = -0.42; g.add(hd);
  g.position.set(s * 0.2, 1.6, 0.9); g.rotation.y = -s * 0.5; scene.add(g); return { g, m }; });

// ---------- bucket ----------
const bucketM = reg(new THREE.MeshStandardMaterial({ map: woodTex(11, '#A8733F', '70,40,18', 16), roughness: 0.7, side: THREE.DoubleSide }));
const BK = V3(2.12, 0, 0.62), BKR = 0.42, BKH = 0.52;
{ const b = new THREE.Mesh(new THREE.CylinderGeometry(BKR, BKR * 0.9, BKH, 32, 1, true), bucketM); b.position.set(BK.x, BKH / 2, BK.z); b.castShadow = true; scene.add(b);
  const bt = new THREE.Mesh(new THREE.CircleGeometry(BKR * 0.9, 32).rotateX(-Math.PI / 2), bucketM); bt.position.set(BK.x, 0.02, BK.z); scene.add(bt);
  for (const y of [0.1, 0.42]) { const r = new THREE.Mesh(new THREE.TorusGeometry(BKR * (y > 0.3 ? 0.99 : 0.93), 0.018, 8, 40).rotateX(Math.PI / 2), reg(mat('#5A4030'))); r.position.set(BK.x, y, BK.z); scene.add(r); } }
const liqM = new THREE.MeshStandardMaterial({ color: '#C9DB3C', roughness: 0.25, emissive: '#6A7A10', emissiveIntensity: 0.4 });
const LIQ = new THREE.Mesh(new THREE.CylinderGeometry(BKR * 0.92, BKR * 0.9, 1, 32), liqM); LIQ.position.set(BK.x, 0, BK.z); scene.add(LIQ);

// ---------- cane (ring geometry, CPU deformed) ----------
const NZ = 70, NSG = 18;
function ringGeo(r) { const g = new THREE.BufferGeometry(); const pos = new Float32Array((NZ + 1) * NSG * 3 + 2 * 3); const col = new Float32Array(pos.length); const idx = [];
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NSG; j++) { const a = i * NSG + j, b = i * NSG + (j + 1) % NSG, c = (i + 1) * NSG + j, d = (i + 1) * NSG + (j + 1) % NSG; idx.push(a, c, b, b, c, d); }
  const cA = (NZ + 1) * NSG, cB = cA + 1; for (let j = 0; j < NSG; j++) { idx.push(cA, j, (j + 1) % NSG); idx.push(cB, NZ * NSG + (j + 1) % NSG, NZ * NSG + j); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.userData.r = r; return g; }
const caneG = ringGeo(0.13), juiceG = ringGeo(0.095);
const caneM = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.55, roughness: 0.4, depthWrite: false, side: THREE.DoubleSide });
const juiceM = new THREE.MeshStandardMaterial({ color: '#D8F04A', emissive: '#8FA81A', emissiveIntensity: 0.55, roughness: 0.3, transparent: true, opacity: 0.95 });
const CANE = new THREE.Mesh(caneG, caneM); CANE.renderOrder = 5; const JUI = new THREE.Mesh(juiceG, juiceM); scene.add(JUI); scene.add(CANE); CANE.frustumCulled = JUI.frustumCulled = false;
const cGreen = new THREE.Color('#5FA83A'), cNode = new THREE.Color('#3E6E22'), cDry = new THREE.Color('#D9C28A'), cPurple = new THREE.Color('#7A4A6A');
// st: {tip (world z of tip), L, y, lift, xoff, pre:[sx,sy], post:[sx,sy], dry (0..1), alpha, juice (bool)}
function setCane(st) {
  CANE.visible = JUI.visible = st.alpha > 0.01; if (!CANE.visible) return; caneM.opacity = 0.55 * st.alpha; juiceM.opacity = 0.95 * st.alpha;
  for (const [G, isJ] of [[caneG, false], [juiceG, true]]) {
    const P = G.attributes.position.array, C = G.attributes.color.array, r = G.userData.r;
    for (let i = 0; i <= NZ; i++) {
      const zl = i / NZ * st.L; const zw = st.tip + zl; const f = sstep(0.07, -0.07, zw) * st.gapF; // 1 = passed
      const sx = lerp(st.pre[0], st.post[0], f), sy = lerp(st.pre[1], st.post[1], f);
      const js = isJ ? (st.juice ? (1 - f) : 0) : 1; const endTaper = isJ ? Math.min(1, zl / 0.06, (st.L - zl) / 0.06) : 1;
      const node = Math.abs(((zl / 0.38) % 1) - 0.5) > 0.45 ? 1 : 0; const cc = cGreen.clone().lerp(cPurple, 0.25).lerp(cNode, node * 0.8).lerp(cDry, clamp(st.dry + f * 0.25));
      for (let j = 0; j < NSG; j++) { const a = j / NSG * Math.PI * 2; const k = (i * NSG + j) * 3; const rr = r * js * endTaper;
        P[k] = st.xoff + Math.cos(a) * rr * sx; P[k + 1] = st.y + Math.sin(a) * rr * sy; P[k + 2] = st.tip + zl * st.zs; C[k] = cc.r; C[k + 1] = cc.g; C[k + 2] = cc.b; }
    }
    const cA = (NZ + 1) * NSG * 3; P[cA] = st.xoff; P[cA + 1] = st.y; P[cA + 2] = st.tip; P[cA + 3] = st.xoff; P[cA + 4] = st.y; P[cA + 5] = st.tip + st.L * st.zs;
    for (let q = 0; q < 6; q++) C[cA + q] = q % 3 === 1 ? 0.6 : 0.4;
    G.attributes.position.needsUpdate = true; G.attributes.color.needsUpdate = true; G.computeVertexNormals(); G.computeBoundingSphere();
  }
}
// pass schedule: each pass {a: start feed (tip at gap), b: tail leaves gap, L, pre, post, dry0, dry1, juice0, juice1 (gauge)}
const CY = 1.15; const PASSES = [];
PASSES.push({ a: -0.6, b: 4.6, L: 2.2, pre: [1, 1], post: [0.28, 1.55], dry0: 0, dry1: 0.2, g0: 1, g1: 1, juice: true, s1: true });
PASSES.push({ a: 19.75, b: 24.95, L: 2.2, pre: [1, 1], post: [0.28, 1.55], dry0: 0, dry1: 0.2, g0: 1, g1: 0.55, juice: true });
PASSES.push({ a: 30.95, b: 32.95, L: 1.1, pre: [0.6, 1.5], post: [0.22, 1.7], dry0: 0.25, dry1: 0.45, g0: 0.55, g1: 0.3 });
{ let t = 33.55; const gs = [0.3, 0.15, 0.06, 0.0]; for (let k = 0; k < 3; k++) { PASSES.push({ a: t + 0.2, b: t + 0.95, L: 1.1, pre: [0.45 - k * 0.08, 1.6], post: [0.2 - k * 0.03, 1.75], dry0: 0.45 + k * 0.18, dry1: 0.6 + k * 0.2, g0: gs[k], g1: gs[k + 1] }); t += 1.0; } }
function caneAt(t) {
  let P = null; if (t < 5.0) P = PASSES[0]; else if (t < 17.6) return { alpha: 0 };
  else { P = PASSES.find((p, i) => i > 0 && t < p.b + 0.6) || PASSES[PASSES.length - 1]; }
  const st = { L: P.L, y: CY, xoff: 0, pre: P.pre, post: P.post, dry: P.dry0, alpha: 1, juice: !!P.juice, zs: 1, gapF: 1, tip: 0 };
  if (P.s1) { const u = clamp((t - P.a) / (P.b - P.a)); st.tip = lerp(0.0, -P.L, u) - 0.02; st.alpha = 1 - sstep(4.6, 4.95, t); st.dry = lerp(P.dry0, P.dry1, u); return st; }
  const k = PASSES.indexOf(P);
  if (t < P.a) {
    if (k === 1) { const u = s5((t - 17.75) / (19.55 - 17.75)); st.tip = lerp(2.4, 0.1, u); st.alpha = sstep(17.6, 17.9, t); if (t >= 19.55) st.tip = lerp(0.1, 0.04, (t - 19.55) / 0.2); return st; }
    const prev = PASSES[k - 1]; const d0 = k === 2 ? 29.6 : prev.b + 0.02, d1 = P.a - 0.03;
    if (t < d0) { st.L = prev.L; st.pre = prev.post; st.post = prev.post; st.tip = -prev.L - 0.35 * clamp((t - prev.b) / 0.6); st.dry = prev.dry1; st.juice = false; return st; }
    const u = clamp((t - d0) / (d1 - d0)); const cb = -prev.L - 0.35 + prev.L / 2, cf = 0.05 + P.L / 2;
    const Lc = lerp(prev.L, P.L, s5(u / 0.5)); const c = lerp(cb, cf, s5((u - 0.2) / 0.6));
    st.L = Lc; st.tip = c - Lc / 2; st.y = CY + 1.3 * sstep(0, 0.22, u) * (1 - sstep(0.78, 1, u));
    st.pre = [lerp(prev.post[0], P.pre[0], s5(u / 0.5)), lerp(prev.post[1], P.pre[1], s5(u / 0.5))]; st.post = st.pre; st.gapF = 0; st.dry = lerp(prev.dry1, P.dry0, u); st.juice = false; return st;
  }
  const u = clamp((t - P.a) / (P.b - P.a)); st.tip = lerp(0.04, -P.L, u) - (t > P.b ? 0.35 * clamp((t - P.b) / 0.6) : 0); st.dry = lerp(P.dry0, P.dry1, u);
  return st;
}
const gaugeAt = t => { let g = 1; for (const p of PASSES) { if (p.s1) continue; if (t >= p.b) g = p.g1; else if (t >= p.a) { g = lerp(p.g0, p.g1, (t - p.a) / (p.b - p.a)); break; } else break; } return g; };
const flowAt = t => { let f = 0; for (const p of PASSES) f = Math.max(f, win(t, p.a, p.b + 0.9, 0.15, 0.6)); return f; };
const bucketAt = t => { let lv = 0.0; const gs = PASSES.filter(p => !p.s1); for (const p of gs) { const u = clamp((t - p.a - 0.5) / (p.b - p.a + 0.5)); lv += (p.g0 - p.g1) * 0.82 * u; } return clamp(lv, 0.0, 0.92); };

// ---------- juice particles ----------
const NP = 160; const dropG = new THREE.SphereGeometry(0.02, 8, 6); const dropM = new THREE.MeshStandardMaterial({ color: '#D8F04A', emissive: '#A0B820', emissiveIntensity: 0.7, roughness: 0.2 });
const DROPS = new THREE.InstancedMesh(dropG, dropM, NP); DROPS.frustumCulled = false; scene.add(DROPS);
const flowPath = new THREE.CatmullRomCurve3([V3(0, CY - 0.1, 0.12), V3(0.05, BASE_TOP + 0.04, 0.25), V3(0.15, BASE_TOP + 0.03, 0.55), V3(0.8, BASE_TOP + 0.03, 0.62), V3(1.6, BASE_TOP + 0.03, 0.62), V3(1.85, BASE_TOP - 0.1, 0.62), V3(BK.x - 0.1, 0.3, BK.z)]);
const streamM = new THREE.MeshStandardMaterial({ color: '#D8F04A', emissive: '#A0B820', emissiveIntensity: 0.6, roughness: 0.2, transparent: true, opacity: 0 });
const STREAM = new THREE.Mesh(new THREE.TubeGeometry(flowPath, 120, 0.032, 8, false), streamM); scene.add(STREAM);
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const PR = rng(5); const PD = [...Array(NP)].map(() => ({ o: PR(), sx: PR() - 0.5, sz: PR() - 0.5, sp: 0.6 + PR() * 0.8 }));
function drops(t, spray) {
  const f = flowAt(t); streamM.opacity = 0.85 * f; STREAM.visible = f > 0.01;
  for (let i = 0; i < NP; i++) { const d = PD[i]; let vis = false;
    if (i < 100) { // along path
      const per = 1.4; const u = ((t / per + d.o) % 1); const born = t - u * per; if (flowAt(born) > 0.3) { flowPath.getPointAt(Math.min(0.999, u), _p); _p.x += d.sx * 0.05; _p.z += d.sz * 0.05; vis = true; }
    } else { // spray at gap
      const per = 0.5; const u = ((t / per + d.o) % 1); const born = t - u * per; const amt = Math.max(flowAt(born), spray); if (amt > 0.3) { const sp = d.sp * (1 + spray); _p.set(d.sx * 1.2 * u * sp, CY + 0.2 * d.sz + (0.5 * u - 2.2 * u * u) * sp, 0.15 + Math.abs(d.sz) * 0.8 * u * sp); vis = true; }
    }
    _s.setScalar(vis ? 1 : 0.0001); _m.compose(_p, _q, _s); DROPS.setMatrixAt(i, _m);
  }
  DROPS.instanceMatrix.needsUpdate = true;
}

// ---------- analogy props (far away, seen through PiP) ----------
// dough + rolling pins at x=40
const DX = 40; const doughM = reg(mat('#F2E2BE', { roughness: 0.85 }));
const pinM = reg(new THREE.MeshStandardMaterial({ map: woodTex(13, '#C58B55', '80,45,20', 6), roughness: 0.6 }));
const PINS = [0.58, -0.08].map(y => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.8, 32).rotateZ(Math.PI / 2), pinM); p.position.set(DX, y + 0.5, 0); scene.add(p); return p; });
const DBLOCK = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1), doughM); scene.add(DBLOCK); const DSHEET = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 1), doughM); scene.add(DSHEET);
const GAPY = 0.75; // between pins (pin centers 1.08 and 0.42 => surfaces 0.78 and 0.72)
function dough(t) { const p = s5((t - 5.3) / 3.3); const L0 = 1.1; const bl = L0 * (1 - p); DBLOCK.visible = bl > 0.01; DBLOCK.scale.set(1, 0.55, Math.max(0.01, bl)); DBLOCK.position.set(DX, GAPY, 0.3 + bl / 2);
  const sl = Math.min(3.5, L0 * p * 8); DSHEET.visible = sl > 0.01; DSHEET.scale.set(1, 0.06, Math.max(0.01, sl)); DSHEET.position.set(DX, GAPY, 0.3 - 0.3 - sl / 2 + 0.0);
  const ang = p * 6; PINS[0].rotation.x = ang; PINS[1].rotation.x = -ang; }
// towel at x=80
const TX = 80; const towelG = new THREE.BoxGeometry(0.5, 2.2, 0.06, 1, 60, 1); const towelBase = towelG.attributes.position.array.slice();
{ const c = new Float32Array(towelBase.length); for (let i = 0; i < c.length; i += 3) { const y = towelBase[i + 1]; const s = Math.floor((y + 1.1) / 0.22) % 2; c[i] = s ? 0.55 : 0.95; c[i + 1] = s ? 0.78 : 0.97; c[i + 2] = s ? 0.95 : 1.0; } towelG.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
const TOWEL = new THREE.Mesh(towelG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); TOWEL.position.set(TX, 1.4, 0); scene.add(TOWEL);
const barM = reg(mat('#9A6A3C')); box(1.0, 0.1, 0.1, barM, TX, 2.55, 0);
const WD = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshStandardMaterial({ color: '#7FD0FF', emissive: '#3A90C0', emissiveIntensity: 0.6 }), 24); WD.frustumCulled = false; scene.add(WD);
function towel(t) { const tw = s5((t - 30.9) / 1.9) * Math.PI * 3.2; const P = towelG.attributes.position.array;
  for (let i = 0; i < P.length; i += 3) { const x = towelBase[i], y = towelBase[i + 1], z = towelBase[i + 2]; const a = tw * (1.1 - y) / 2.2; const sq = 1 - 0.55 * clamp(tw / 10) * Math.sin(Math.PI * (1.1 - y) / 2.2); P[i] = (x * Math.cos(a) - z * Math.sin(a)) * sq; P[i + 2] = (x * Math.sin(a) + z * Math.cos(a)) * sq; P[i + 1] = y; }
  towelG.attributes.position.needsUpdate = true; towelG.computeVertexNormals();
  const on = t > 31.2 && t < 33.3; for (let i = 0; i < 24; i++) { const u = ((t * 1.6 + i / 24) % 1); _p.set(TX + (i % 5 - 2) * 0.05, 0.25 - u * 1.5, ((i * 7) % 5 - 2) * 0.03); _s.setScalar(on ? 1 : 0.0001); _m.compose(_p, _q, _s); WD.setMatrixAt(i, _m); } WD.instanceMatrix.needsUpdate = true; }
const pfloor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), reg(mat('#94694A'))); pfloor.rotation.x = -Math.PI / 2; pfloor.position.set(60, -0.9, 0); scene.add(pfloor);
