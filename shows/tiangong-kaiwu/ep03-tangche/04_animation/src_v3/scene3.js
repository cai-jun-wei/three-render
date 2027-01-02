import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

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
scene.add(new THREE.HemisphereLight(0xFFE8CC, 0x5A4030, 0.55));
const key = new THREE.DirectionalLight(0xFFD2A0, 3.2); key.position.set(-4, 10, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; scene.add(key);
const fill = new THREE.DirectionalLight(0xFFE2C0, 1.0); fill.position.set(6, 3, 8); scene.add(fill);
const rim = new THREE.DirectionalLight(0xA8C8FF, 0.7); rim.position.set(3, 5, -7); scene.add(rim);
{ const pm = new THREE.PMREMGenerator(renderer); const hdr = await new RGBELoader().loadAsync('tex/hay_bales.hdr'); scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose(); pm.dispose(); }
scene.environmentIntensity = 0.55; scene.fog = new THREE.Fog(0x6E4C34, 16, 34);
const LM = new THREE.LoadingManager(); const TEX_READY = new Promise(res => { LM.onLoad = res; }); const TL_ = new THREE.TextureLoader(LM);
function pbr(name, rep = [1, 1], o = {}) { const ld = (m, srgb) => { const t = TL_.load(`tex/${name}_${m}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: ld('diff', true), normalMap: ld('nor'), roughnessMap: ld('rough'), roughness: 1, normalScale: new THREE.Vector2(1, 1), ...o }); }

const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, ...o });
const DIMS = []; const reg = (m) => { DIMS.push([m, m.color.clone()]); return m; };
function dimAll(k) { for (const [m, b] of DIMS) m.color.copy(b).multiplyScalar(k); }
function woodTex(seed, base, dark, stripes = 0) {
  const r = rng(seed); const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 60; i++) { const x0 = r() * 512; g.strokeStyle = `rgba(${dark},${0.08 + r() * 0.18})`; g.lineWidth = 1 + r() * 3; g.beginPath(); for (let y = 0; y <= 256; y += 8) { const x = x0 + 6 * Math.sin(y * 0.03 + i); y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  for (let k = 0; k < stripes; k++) { const x = (k + 0.5) * 512 / stripes; g.fillStyle = `rgba(${dark},0.55)`; g.fillRect(x - 7, 0, 14, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const box = (w, h, d, m, x, y, z) => { const me = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.18), m); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; scene.add(me); return me; };
const cylY = new THREE.CylinderGeometry(1, 1, 1, 18);

// ---------- floor, base, frame ----------
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), reg(pbr('floor', [14, 14], { color: '#C9A27E' }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const BASE_TOP = 0.6;
const stone = reg(pbr('stone', [2, 1], { color: '#E8DCC6' }));
box(3.0, BASE_TOP, 2.4, stone, 0, BASE_TOP / 2, 0);
const grooveM = reg(mat('#8C7B62', { roughness: 0.9 }));
// channel built later (v3)
const woodM = reg(pbr('plank', [1, 1], { color: '#E6C29A' }));
box(0.18, 2.3, 0.22, woodM, -1.32, BASE_TOP + 1.15, -1.0); box(0.18, 2.3, 0.22, woodM, 1.32, BASE_TOP + 1.15, -1.0);
box(3.0, 0.2, 0.26, woodM, 0, 2.82, -1.0); box(3.0, 0.2, 0.26, woodM, 0, 2.82, 0); box(0.2, 0.2, 1.0, woodM, -1.32, 2.82, -0.5); box(0.2, 0.2, 1.0, woodM, 1.32, 2.82, -0.5);

// ---------- rollers ----------
const R0 = 0.42, CX = 0.445, RY0 = BASE_TOP, RY1 = 2.2;
const rollTex = woodTex(7, '#B98450', '70,40,18', 10);
const rollers = [-1, 1].map((s, k) => {
  const g = new THREE.Group(); g.position.set(s * CX, 0, 0); scene.add(g);
  const m = reg(pbr('roll', [2, 1], { color: '#E8B888', emissive: '#000000' }));
  const c = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, RY1 - RY0 - 0.2, 40), m); c.position.y = (RY0 + RY1 - 0.2) / 2; c.castShadow = true; g.add(c);
  const tm = reg(pbr('roll', [1, 1], { color: '#D9A878', emissive: '#000000' }));
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(R0 - 0.04, R0 - 0.04, 0.2, 32), tm); hub.position.y = RY1 - 0.1; g.add(hub);
  for (let i = 0; i < 14; i++) { const a = (i + (k ? 0.5 : 0)) / 14 * Math.PI * 2; const tb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.1), tm); tb.position.set(Math.cos(a) * (R0 + 0.02), RY1 - 0.1, -Math.sin(a) * (R0 + 0.02)); tb.rotation.y = a; g.add(tb); }
  const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, k === 0 ? 1.2 : 0.62, 14), woodM); ax.position.y = RY1 + (k === 0 ? 0.6 : 0.31); g.add(ax);
  return { g, m, tm };
});
const POLE = new THREE.Group(); rollers[0].g.add(POLE); POLE.position.y = 3.25;
const poleM = pbr('bark', [4, 1], { color: '#D8B48C', transparent: true });
{ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 4.7, 12).rotateZ(Math.PI / 2), poleM); p.position.set(2.35, -0.85, 0); p.rotation.z = -0.347; p.castShadow = true; POLE.add(p); }

// roller angle from speed profile
const VK = [[0, 0.434], [8.9, 0.0], [9.4, 0.0], [10.2, 0.16], [12.6, 0.16], [14.2, 0.434], [29.0, 0.434], [29.4, 0.55], [33.1, 0.55], [33.5, 1.3], [36.3, 1.3], [37.0, 0.35], [43, 0.35]];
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
const bucketM = reg(pbr('plank', [3, 1], { color: '#D9A878', side: THREE.DoubleSide }));
const BK = V3(2.12, 0, 0.62), BKR = 0.42, BKH = 0.52;
{ const b = new THREE.Mesh(new THREE.CylinderGeometry(BKR, BKR * 0.9, BKH, 32, 1, true), bucketM); b.position.set(BK.x, BKH / 2, BK.z); b.castShadow = true; scene.add(b);
  const bt = new THREE.Mesh(new THREE.CircleGeometry(BKR * 0.9, 32).rotateX(-Math.PI / 2), bucketM); bt.position.set(BK.x, 0.02, BK.z); scene.add(bt);
  for (const y of [0.1, 0.42]) { const r = new THREE.Mesh(new THREE.TorusGeometry(BKR * (y > 0.3 ? 0.99 : 0.93), 0.018, 8, 40).rotateX(Math.PI / 2), reg(mat('#5A4030'))); r.position.set(BK.x, y, BK.z); scene.add(r); } }
const liqM = new THREE.MeshPhysicalMaterial({ color: '#B9C43A', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, emissive: '#6A7A10', emissiveIntensity: 0.15, envMapIntensity: 1.4 });
const LQR = 22, LQS = 56; const surfG = (() => { const g = new THREE.BufferGeometry(); const pos = new Float32Array((LQR * LQS + 1) * 3); const idx = [];
  for (let j = 0; j < LQS; j++) idx.push(LQR * LQS, (j + 1) % LQS, j);
  for (let i = 0; i < LQR - 1; i++) for (let j = 0; j < LQS; j++) { const a = i * LQS + j, b = i * LQS + (j + 1) % LQS, c = a + LQS, d = b + LQS; idx.push(a, b, c, b, d, c); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return g; })();
const LIQ = new THREE.Mesh(surfG, liqM); LIQ.frustumCulled = false; scene.add(LIQ);
const liqBodyM = new THREE.MeshStandardMaterial({ color: '#7E8A22', roughness: 0.3 });
const LIQB = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), liqBodyM); scene.add(LIQB);

// ---------- cane (ring geometry, CPU deformed) ----------
const NZ = 120, NSG = 28; const CNOISE = [...Array((NZ + 1) * NSG)].map((_, k) => { const x = Math.sin(k * 12.9898) * 43758.5453; return x - Math.floor(x); });
function ringGeo(r) { const g = new THREE.BufferGeometry(); const pos = new Float32Array((NZ + 1) * NSG * 3 + 2 * 3); const col = new Float32Array(pos.length); const idx = [];
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NSG; j++) { const a = i * NSG + j, b = i * NSG + (j + 1) % NSG, c = (i + 1) * NSG + j, d = (i + 1) * NSG + (j + 1) % NSG; idx.push(a, c, b, b, c, d); }
  const cA = (NZ + 1) * NSG, cB = cA + 1; for (let j = 0; j < NSG; j++) { idx.push(cA, j, (j + 1) % NSG); idx.push(cB, NZ * NSG + (j + 1) % NSG, NZ * NSG + j); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.userData.r = r; return g; }
const caneG = ringGeo(0.13), juiceG = ringGeo(0.095);
const caneM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.45, side: THREE.DoubleSide });
const juiceM = new THREE.MeshStandardMaterial({ color: '#D8F04A', emissive: '#8FA81A', emissiveIntensity: 0.3, roughness: 0.3, transparent: true, opacity: 0.95 });
const CANE = new THREE.Mesh(caneG, caneM); CANE.renderOrder = 5; const JUI = new THREE.Mesh(juiceG, juiceM); scene.add(JUI); scene.add(CANE); CANE.frustumCulled = JUI.frustumCulled = false;
const cGreen = new THREE.Color('#4A8A26'), cNode = new THREE.Color('#3E6E22'), cDry = new THREE.Color('#D9C28A'), cPurple = new THREE.Color('#7A4A6A');
// st: {tip (world z of tip), L, y, lift, xoff, pre:[sx,sy], post:[sx,sy], dry (0..1), alpha, juice (bool)}
function setCane(st) {
  CANE.visible = st.alpha > 0.01; JUI.visible = false; if (!CANE.visible) return; caneM.transparent = st.alpha < 0.999; caneM.opacity = st.alpha; caneM.depthWrite = !caneM.transparent;
  const G = caneG, P = G.attributes.position.array, C = G.attributes.color.array, r = G.userData.r; const cc = new THREE.Color();
  for (let i = 0; i <= NZ; i++) {
    const zl = i / NZ * st.L; const zw = st.tip + zl * st.zs;
    const node = Math.exp(-Math.pow((((zl / 0.38) % 1) - 0.5) * 2 - 0, 2) * 0) * (Math.abs(((zl / 0.38) % 1) - 0.5) > 0.46 ? 1 : 0);
    const hx0 = r * st.pre[0], hy0 = r * st.pre[1]; let hx = hx0, hy = hy0, c = 0, ps = 0;
    if (st.gapF > 0.5) {
      const w = Math.abs(zw) < R0 ? CX - Math.sqrt(R0 * R0 - zw * zw) : 9; const hp = r * st.post[0] * (1 + 0.3 * clamp(-zw / 0.35));
      hx = zw >= 0 ? Math.min(hx0, w * 0.97) : Math.min(hx0, w * 0.97, hp);
      c = clamp(1 - hx / hx0); ps = sstep(0.02, -0.06, zw);
      const bulge = zw > 0 ? Math.exp(-Math.pow((zw - 0.3) / 0.06, 2)) : 0;
      hy = hy0 * (1 + 0.8 * c) * (1 + 0.08 * bulge); hx *= 1 + 0.05 * bulge;
    }
    const nodeK = 1 + 0.05 * node * (1 - c);
    const n = 2 + 8 * c; const wet = Math.exp(-Math.pow(zw / 0.16, 2)) * (st.gapF > 0.5 ? 1 : 0);
    cc.copy(cGreen).multiplyScalar(0.85).lerp(cPurple, 0.18 + 0.12 * Math.sin(zl * 9)).lerp(cNode, node * 0.7).lerp(cDry, clamp(st.dry + ps * 0.45)); cc.multiplyScalar(0.62 * (1 - 0.3 * wet));
    for (let j = 0; j < NSG; j++) { const a = j / NSG * Math.PI * 2; const k = (i * NSG + j) * 3; const ca = Math.cos(a), sa = Math.sin(a);
      const ex = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n), ey = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n);
      const fr = 1 + ps * 0.14 * (CNOISE[i * NSG + j] - 0.5) * 2;
      P[k] = st.xoff + ex * hx * fr * nodeK; P[k + 1] = st.y + ey * hy * fr * nodeK; P[k + 2] = zw;
      const sh = 0.92 + 0.08 * CNOISE[(i * 7 + j * 3) % CNOISE.length] * (1 + ps * 2); C[k] = cc.r * sh; C[k + 1] = cc.g * sh; C[k + 2] = cc.b * sh; }
  }
  const cA = (NZ + 1) * NSG * 3; P[cA] = st.xoff; P[cA + 1] = st.y; P[cA + 2] = st.tip; P[cA + 3] = st.xoff; P[cA + 4] = st.y; P[cA + 5] = st.tip + st.L * st.zs;
  for (let q = 0; q < 6; q++) C[cA + q] = [0.42, 0.40, 0.22][q % 3];
  G.attributes.position.needsUpdate = true; G.attributes.color.needsUpdate = true; G.computeVertexNormals(); G.computeBoundingSphere();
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
const NP = 160; const dropG = new THREE.SphereGeometry(0.02, 8, 6); const dropM = new THREE.MeshStandardMaterial({ color: '#D8F04A', emissive: '#A0B820', emissiveIntensity: 0.25, roughness: 0.2 });
const DROPS = new THREE.InstancedMesh(dropG, dropM, NP); DROPS.frustumCulled = false; scene.add(DROPS);
const flowPath = new THREE.CatmullRomCurve3([V3(0, CY - 0.1, 0.12), V3(0.05, BASE_TOP + 0.04, 0.25), V3(0.15, BASE_TOP + 0.03, 0.55), V3(0.8, BASE_TOP + 0.03, 0.62), V3(1.6, BASE_TOP + 0.03, 0.62), V3(1.85, BASE_TOP - 0.1, 0.62), V3(BK.x - 0.1, 0.3, BK.z)]);
const streamM = new THREE.MeshStandardMaterial({ color: '#D8F04A', emissive: '#A0B820', emissiveIntensity: 0.22, roughness: 0.2, transparent: true, opacity: 0 });
const STREAM = new THREE.Mesh(new THREE.TubeGeometry(flowPath, 120, 0.032, 8, false), streamM); scene.add(STREAM);
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
const PR = rng(5); const PD = [...Array(NP)].map(() => ({ o: PR(), sx: PR() - 0.5, sz: PR() - 0.5, sp: 0.6 + PR() * 0.8 }));
const JST = { amt: 0, land: V3(2.05, 0.03, 0.62), top: true };
const FOAM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 5), new THREE.MeshStandardMaterial({ color: '#F3F0C8', roughness: 0.3, transparent: true, opacity: 0.85 }), 40); FOAM.frustumCulled = false; scene.add(FOAM);
function drops(t, spray) {
  STREAM.visible = false; const f = flowAt(t); const sq = caneAt(t); const squeezing = sq.alpha > 0.5 && sq.gapF > 0.5 && sq.tip < 0.02 && sq.tip + sq.L > 0.02;
  for (let i = 0; i < NP; i++) { const d = PD[i]; let vis = false; _s.set(1, 1, 1);
    if (i < 46) { // juice squeezed out at the nip, runs/falls down
      const per = 0.55; const u = ((t / per + d.o) % 1); const born = t - u * per; const sb = caneAt(born); const ok = sb.alpha > 0.5 && sb.gapF > 0.5 && sb.tip < 0.02 && sb.tip + sb.L > 0.02;
      if (ok) { const tt = u * per; const side = d.sx > 0 ? 1 : -1; const v = (0.08 + 0.25 * d.sp) * (1 + 1.5 * spray); const top = d.sz > 0;
        const y0 = CY + (top ? 1 : -1) * 0.07; _p.set(side * (0.03 + v * 0.35 * tt), y0 + (top ? 0.12 : 0) * tt - 4.9 * tt * tt, 0.06 + 0.12 * Math.abs(d.sz) + v * 0.5 * tt);
        if (_p.y > BASE_TOP + 0.01) { vis = true; const st = Math.min(2.6, 1 + 9.8 * tt * 0.6); _s.set(0.7, st, 0.7); } }
    } else if (i < 86) { // splash at the bucket impact
      const per = 0.38; const u = ((t / per + d.o) % 1); const tt = u * per;
      if (JST.amt > 0.2) { const ang = d.o * 40; const vr = 0.15 + 0.35 * d.sp * 0.5, vy = 0.5 + 0.6 * Math.abs(d.sz);
        _p.set(JST.land.x + Math.cos(ang) * vr * tt, JST.land.y + vy * tt - 4.9 * tt * tt, JST.land.z + Math.sin(ang) * vr * tt);
        if (_p.y > JST.land.y - 0.005) { vis = true; const k = 0.55 * (1 - u * 0.5); _s.set(k, k * 1.8, k); } }
    }
    if (!vis) _s.setScalar(0.0001); _m.compose(_p, _q, _s); DROPS.setMatrixAt(i, _m);
  }
  DROPS.instanceMatrix.needsUpdate = true;
  for (let i = 0; i < 40; i++) { const d = PD[i + 50]; const per = 2.2; const u = ((t / per + d.o) % 1); let sc = 0.0001;
    if (JST.amt > 0.2 && JST.top) { const ang = d.o * 53; const rr = 0.03 + u * 0.22 * (0.6 + d.sp * 0.4); _p.set(JST.land.x + Math.cos(ang) * rr, JST.land.y + 0.004, JST.land.z + Math.sin(ang) * rr); sc = (1 - u) * (0.6 + d.sp * 0.5); }
    _s.set(sc, sc * 0.35, sc); _m.compose(_p, _q, _s); FOAM.setMatrixAt(i, _m); }
  FOAM.instanceMatrix.needsUpdate = true;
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

// ================== v2 dressing ==================
// iron hoops, pegs, rope lashing
const ironM = reg(new THREE.MeshStandardMaterial({ color: '#3A3430', roughness: 0.45, metalness: 0.7 }));
rollers.forEach(r => { for (const y of [RY0 + 0.15, RY1 - 0.42]) { const h = new THREE.Mesh(new THREE.TorusGeometry(R0 + 0.005, 0.022, 8, 48).rotateX(Math.PI / 2), ironM); h.position.y = y; r.g.add(h); } });
const ropeM = reg(new THREE.MeshStandardMaterial({ color: '#C9A86A', roughness: 0.95 }));
for (const x of [-1.32, 1.32]) { for (let k = 0; k < 5; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 6, 20).rotateX(Math.PI / 2), ropeM); r.position.set(x, 2.55 + k * 0.045, -1.0); scene.add(r); }
  for (const z of [-1.0, 0]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10).rotateX(Math.PI / 2), reg(mat('#6B4A2A'))); p.position.set(x, 2.82, z); scene.add(p); } }
// workshop walls + beam of light
const wallM = reg(pbr('plank', [6, 2], { color: '#B88A60' }));
{ const w1 = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), wallM); w1.position.set(0, 3.5, -5); w1.receiveShadow = true; scene.add(w1);
  const w2 = new THREE.Mesh(new THREE.PlaneGeometry(18, 7), wallM); w2.rotation.y = Math.PI / 2; w2.position.set(-5.5, 3.5, 2); w2.receiveShadow = true; scene.add(w2);
  const post = reg(pbr('bark', [1, 3], { color: '#C09870' })); for (const [x, z] of [[-5.3, -4.8], [-5.3, 1], [1.5, -4.8]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 7, 12), post); p.position.set(x, 3.5, z); p.castShadow = true; scene.add(p); } }
const beamM = new THREE.MeshBasicMaterial({ color: 0xFFD9A0, transparent: true, opacity: 0.022, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
const BEAM = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.5, 9, 24, 1, true), beamM); BEAM.position.set(-2.4, 4.6, -1.6); BEAM.rotation.set(0.35, 0, -0.55); scene.add(BEAM);
const DUST = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 5, 4), new THREE.MeshBasicMaterial({ color: 0xFFE8C0, transparent: true, opacity: 0.8, fog: false }), 140); DUST.frustumCulled = false; scene.add(DUST);
const DR = rng(21); const DD = [...Array(140)].map(() => [DR() * 2 - 1, DR(), DR() * 2 - 1, DR()]);
function dust(t) { for (let i = 0; i < 140; i++) { const d = DD[i]; const u = (d[1] + t * 0.02 * (0.5 + d[3])) % 1; _p.set(-1.6 + d[0] * 1.4 + Math.sin(t * 0.3 + i) * 0.15, 0.6 + u * 4.2, -0.6 + d[2] * 1.4 + Math.cos(t * 0.25 + i) * 0.15); _s.setScalar(0.6 + d[3]); _m.compose(_p, _q, _s); DUST.setMatrixAt(i, _m); } DUST.instanceMatrix.needsUpdate = true; }
// cane pile + bagasse pile
{ const cm = reg(new THREE.MeshStandardMaterial({ color: '#5E9A3A', roughness: 0.45 })); const pr = rng(31);
  for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 12).rotateZ(Math.PI / 2), cm); c.position.set(-2.6 + (i % 5) * 0.02, 0.1 + Math.floor(i / 5) * 0.18, 2.2 + (i % 5) * 0.21 + Math.floor(i / 5) * 0.1); c.rotation.y = 1.2 + (pr() - 0.5) * 0.15; c.castShadow = true; scene.add(c); }
  const bm = reg(new THREE.MeshStandardMaterial({ color: '#D8C48E', roughness: 0.9 })); for (let i = 0; i < 22; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.2), bm); b.position.set(-1.6 + pr() * 0.8, 0.03 + i * 0.025, -2.6 + pr() * 0.6); b.rotation.y = pr() * 3; b.rotation.z = (pr() - 0.5) * 0.2; b.castShadow = true; scene.add(b); } }
// ox (stylized), attached to the pole end
const OX = new THREE.Group(); POLE.add(OX); OX.position.set(4.7, -3.25, 0);
const oxM = new THREE.MeshStandardMaterial({ color: '#7A4E2E', roughness: 0.8, transparent: true }), oxL = new THREE.MeshStandardMaterial({ color: '#C9A27A', roughness: 0.8, transparent: true }), oxD = new THREE.MeshStandardMaterial({ color: '#2A1D14', roughness: 0.6, transparent: true }), hornM = new THREE.MeshStandardMaterial({ color: '#F1E6D0', roughness: 0.5, transparent: true });
const OXM = [oxM, oxL, oxD, hornM];
{ const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.95, 8, 16).rotateX(Math.PI / 2), oxM); body.position.y = 1.05; body.castShadow = true; OX.add(body);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.42, 0.55, 3, 0.12), oxM); head.position.set(0, 1.25, -1.0); head.rotation.x = 0.35; head.castShadow = true; OX.add(head);
  const snout = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.26, 0.2, 3, 0.08), oxL); snout.position.set(0, 1.08, -1.25); snout.rotation.x = 0.35; OX.add(snout);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 10), hornM); h.position.set(s * 0.22, 1.5, -0.95); h.rotation.z = -s * 0.9; OX.add(h);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), oxM); e.scale.set(1.4, 0.6, 0.8); e.position.set(s * 0.27, 1.36, -0.9); OX.add(e);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), oxD); eye.position.set(s * 0.19, 1.34, -1.18); OX.add(eye); }
  const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 10).rotateZ(Math.PI / 2), reg(pbr('bark', [1, 1], { color: '#D8B48C' }))); yoke.position.set(0, 1.55, -0.7); OX.add(yoke);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.015, 0.6, 6), oxM); tail.position.set(0, 0.95, 0.95); tail.rotation.x = 0.3; OX.add(tail); }
const LEGS = [[-0.24, -0.55], [0.24, -0.55], [-0.24, 0.55], [0.24, 0.55]].map(([x, z], i) => { const g = new THREE.Group(); g.position.set(x, 0.85, z); OX.add(g); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.78, 10), oxM); l.position.y = -0.39; l.castShadow = true; g.add(l); const hf = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.1, 10), oxD); hf.position.y = -0.8; g.add(hf); return { g, ph: i === 0 || i === 3 ? 0 : Math.PI }; });
function ox(t, a, vis) { OX.visible = vis > 0.01; OXM.forEach(m => m.opacity = vis); const walk = a * R0 / 0.42 * 6; LEGS.forEach(L => L.g.rotation.x = 0.45 * Math.sin(walk + L.ph)); OX.position.y = -3.25 + 0.03 * Math.abs(Math.sin(walk)); }
// ===== v3 liquids =====
function liqTube(curve, seg, rad, wf, hf, upFn) { const g = new THREE.BufferGeometry(); const pos = [], uv = [], idx = []; const T = new THREE.Vector3(), Sd = new THREE.Vector3(), U = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const u = i / seg; curve.getPointAt(u, p); curve.getTangentAt(u, T); const up = upFn ? upFn(p) : new THREE.Vector3(0, 1, 0); Sd.crossVectors(T, up).normalize(); U.crossVectors(Sd, T).normalize(); const w = wf(u), h = hf(u);
    for (let j = 0; j <= rad; j++) { const a = j / rad * Math.PI * 2; const ca = Math.cos(a), sa = Math.sin(a); const fl = sa < 0 ? 0.25 : 1; pos.push(p.x + Sd.x * ca * w + U.x * sa * h * fl, p.y + Sd.y * ca * w + U.y * sa * h * fl, p.z + Sd.z * ca * w + U.z * sa * h * fl); uv.push(u * curve.getLength() * 3, j / rad); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * (rad + 1) + j, b = a + rad + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.userData = { seg, rad }; return g; }
const rippleN = (() => { const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); const im = g.createImageData(N, N); const H = (x, y) => Math.sin(x * 0.3 + Math.sin(y * 0.21) * 2) * 0.5 + Math.sin(y * 0.45 + x * 0.12) * 0.3 + Math.sin((x + y) * 0.7) * 0.2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1); const k = (y * N + x) * 4; im.data[k] = 128 + dx * 90; im.data[k + 1] = 128 + dy * 90; im.data[k + 2] = 255; im.data[k + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const flowM = new THREE.MeshPhysicalMaterial({ color: '#C9D43C', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, normalMap: rippleN, normalScale: new THREE.Vector2(0.6, 0.6), emissive: '#4A5808', emissiveIntensity: 0.25, envMapIntensity: 1.5 });
const YB = BASE_TOP;
const CH = new THREE.CatmullRomCurve3([V3(0, YB, 0.2), V3(0, YB, 0.42), V3(0.12, YB, 0.58), V3(0.38, YB, 0.62), V3(1.5, YB, 0.62), V3(1.87, YB - 0.075, 0.62)], false, 'centripetal');
{ // carved channel: dark wet floor + stone lips, wooden spout trough
  const chG = liqTube(CH, 120, 12, () => 0.085, () => 0.004); const floorM = reg(mat('#5E5040', { roughness: 0.55 })); const ch = new THREE.Mesh(chG, floorM); ch.position.y = 0.0; ch.receiveShadow = true; scene.add(ch);
  const lipM = stone; for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40 * 0.86; const p = CH.getPointAt(u), tg = CH.getTangentAt(u); const sv = new THREE.Vector3().crossVectors(tg, new THREE.Vector3(0, 1, 0)).normalize(); pts.push(p.add(sv.multiplyScalar(0.1 * sd))); }
    const lip = new THREE.Mesh(liqTube(new THREE.CatmullRomCurve3(pts), 60, 10, () => 0.022, () => 0.028), lipM); lip.castShadow = true; lip.receiveShadow = true; scene.add(lip); }
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 18, 1, true, Math.PI, Math.PI).rotateZ(Math.PI / 2), reg(pbr('bark', [1, 1], { color: '#C8A078', side: THREE.DoubleSide }))); tr.position.set(1.68, YB - 0.03, 0.62); tr.rotation.z = -0.2; tr.castShadow = true; scene.add(tr);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), flowM); pool.position.set(0, YB + 0.006, 0.2); pool.scale.set(0.0001, 1, 0.0001); scene.add(pool); window.POOL = pool; }
const RIB = new THREE.Mesh(liqTube(CH, 140, 12, u => 0.062 * (u > 0.93 ? 0.8 : 1), () => 0.016), flowM); RIB.castShadow = false; scene.add(RIB);
const RIVS = [-1, 1].map(sd => { const x = sd * 0.05; const c = new THREE.CatmullRomCurve3([V3(x, CY - 0.06, 0.11), V3(x * 1.05, CY - 0.25, 0.125), V3(x * 0.95, (CY + YB) / 2, 0.13), V3(x * 1.1, YB + 0.12, 0.14), V3(x * 1.4, YB + 0.01, 0.17)]);
  const m = new THREE.Mesh(liqTube(c, 60, 8, u => 0.016 + 0.006 * Math.sin(u * 17), () => 0.007, p => V3(p.x - sd * CX, 0, p.z).normalize()), flowM); scene.add(m); return m; });
const FALL = new THREE.Mesh(new THREE.BufferGeometry(), flowM); FALL.frustumCulled = false; scene.add(FALL);
function setRange(me, head, tail) { const { seg, rad } = me.geometry.userData; const a = Math.floor(clamp(tail) * seg), b = Math.floor(clamp(head) * seg); me.visible = b > a; me.geometry.setDrawRange(a * rad * 6, Math.max(0, b - a) * rad * 6); }
function flowPhase(t) { let P = null, k = -1; PASSES.forEach((p, i) => { if (t >= p.a - 0.001) { P = p; k = i; } }); if (!P) return null;
  let on = P.a + 0.1; const prev = PASSES[k - 1]; if (P.s1 || (prev && prev.b + 0.9 >= P.a)) on = -99; return { on, off: P.b + 0.9 }; }
const _sp = new THREE.Vector3();
function juiceFx(t) {
  rippleN.offset.set(-t * 0.9, t * 0.05); const ph = flowPhase(t); let rh = 0, rt = 1, bh = 0, bt = 1, sa = 0;
  if (ph) { rh = clamp((t - ph.on) / 0.35); rt = clamp((t - ph.off) / 0.35); bh = clamp((t - ph.on - 0.3) / 0.9); bt = clamp((t - ph.off - 0.3) / 0.9); sa = clamp((t - ph.on - 1.2) / 0.15) * (1 - clamp((t - ph.off - 1.1) / 0.25)); }
  RIVS.forEach(m => setRange(m, rh, rt)); setRange(RIB, bh, bt);
  const pl = clamp(rh * 3) * (1 - bt); POOL.scale.set(0.001 + 0.15 * pl, 1, 0.001 + 0.1 * pl); POOL.visible = pl > 0.01;
  const lv = bucketAt(t) * BKH; const top = lv > 0.03; const landY = top ? lv + 0.02 : 0.03; JST.top = top;
  JST.amt = sa; FALL.visible = sa > 0.01;
  if (FALL.visible) { const x0 = 1.9, y0 = YB - 0.09, vx = 0.5; const T = Math.sqrt(Math.max(0.01, (y0 - landY) / 4.9)); const pts = []; for (let i = 0; i <= 24; i++) { const tt = i / 24 * T; pts.push(V3(x0 + vx * tt, y0 - 4.9 * tt * tt, 0.62)); }
    const cv = new THREE.CatmullRomCurve3(pts); const thick = 0.35 + 0.65 * sa; FALL.geometry.dispose();
    FALL.geometry = liqTube(cv, 36, 10, u => (0.028 - 0.012 * u) * thick * (1 + 0.12 * Math.sin(u * 30 - t * 40)), u => (0.028 - 0.012 * u) * thick * (1 + 0.12 * Math.sin(u * 30 - t * 40)), () => V3(0, 0, 1)); JST.land.set(x0 + vx * T, landY, 0.62); }
  // bucket surface with ripples from the impact point
  LIQ.visible = LIQB.visible = top; if (top) { const y = lv + 0.02; const Rr = (BKR * 0.9 + BKR * 0.1 * (y / BKH)) * 0.985; const P = surfG.attributes.position.array; const ix = JST.land.x - BK.x, iz = JST.land.z - BK.z; const amp = 0.01 * sa + 0.0015;
    for (let i = 0; i < LQR; i++) { const rr = (i + 1) / LQR * Rr; for (let j = 0; j < LQS; j++) { const a = j / LQS * Math.PI * 2; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; const d = Math.hypot(x - ix, z - iz);
      const h = amp * Math.sin(d * 55 - t * 14) * Math.exp(-d * 5) + 0.0015 * Math.sin(x * 20 + t * 2) * Math.cos(z * 17 - t * 1.6); const k = (i * LQS + j) * 3; P[k] = BK.x + x; P[k + 1] = y + h * (i === LQR - 1 ? 0.3 : 1); P[k + 2] = BK.z + z; } }
    const c = LQR * LQS * 3; P[c] = BK.x; P[c + 1] = y; P[c + 2] = BK.z; surfG.attributes.position.needsUpdate = true; surfG.computeVertexNormals();
    LIQB.geometry.dispose(); LIQB.geometry = new THREE.CylinderGeometry(Rr * 0.97, BKR * 0.9 * 0.95, y - 0.025, 40, 1, true); LIQB.position.set(BK.x, 0.025 + (y - 0.025) / 2, BK.z); }
}
// bloom composer
const composer = new EffectComposer(renderer); composer.setPixelRatio(1); composer.setSize(W * RSC, H * RSC);
composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(W * RSC / 2, H * RSC / 2), 0.32, 0.5, 0.88); composer.addPass(bloom); composer.addPass(new OutputPass());
{ const v = document.createElement('div'); v.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px;pointer-events:none;background:radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(25,12,4,.55) 100%)'; document.body.insertBefore(v, document.getElementById('ov')); }
