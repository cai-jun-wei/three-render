import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';

const W = 1080, H = 1920;
const QP = new URLSearchParams(location.search); const RS = +(QP.get('rs') ?? 0.6667); const RW = Math.round(W * RS), RH = Math.round(H * RS);
const TL = await (await fetch('timeline.json')).json();
await document.fonts.load('900 60px NSC'); await document.fonts.load('700 50px NSC');
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const s5 = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const easeOutBack = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const win = (t, a, b, fi = 0.3, fo = 0.3) => sstep(a, a + fi, t) * (1 - sstep(b - fo, b, t));
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------- renderer ----------------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(RW, RH, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
{
  const c = document.createElement('canvas'); c.width = 270; c.height = 480; const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 0, 480); lg.addColorStop(0, '#F6E9D6'); lg.addColorStop(0.55, '#EED9BD'); lg.addColorStop(1, '#E2C7A4');
  g.fillStyle = lg; g.fillRect(0, 0, 270, 480);
  const vg = g.createRadialGradient(135, 220, 120, 135, 240, 380); vg.addColorStop(0, 'rgba(120,80,40,0)'); vg.addColorStop(1, 'rgba(120,80,40,0.22)');
  g.fillStyle = vg; g.fillRect(0, 0, 270, 480);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; scene.background = tx;
}
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 200);

scene.add(new THREE.HemisphereLight(0xFFF1DC, 0x9C7B5E, 1.25));
const key = new THREE.DirectionalLight(0xFFE6C4, 2.3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -5; key.shadow.camera.right = 5; key.shadow.camera.top = 5; key.shadow.camera.bottom = -5; key.shadow.camera.near = 0.5; key.shadow.camera.far = 30; key.shadow.bias = -0.0008; key.shadow.radius = 5;
scene.add(key); scene.add(key.target);
const fill = new THREE.DirectionalLight(0xCFE4FF, 0.6); fill.position.set(-6, 3, 4); scene.add(fill);

const glowM = c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c) });
const xray = (c, o = 0.5) => new THREE.ShaderMaterial({
  uniforms: { uC: { value: new THREE.Color(c) }, uO: { value: o } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `uniform vec3 uC; uniform float uO; varying vec3 vN; varying vec3 vV; void main(){ float f=1.-abs(dot(normalize(vN),normalize(vV))); f=pow(f,1.6); gl_FragColor=vec4(uC, uO*(0.12+0.88*f)); }`
});
const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; };
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
const rbox = (x, y, z, r = 0.04) => new RoundedBoxGeometry(x, y, z, 3, Math.min(r, x / 2.01, y / 2.01, z / 2.01));
const cyl = (r, h, s = 32) => new THREE.CylinderGeometry(r, r, h, s);

// ================= materials =================
const clay = (c, r = 0.82, m = 0) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c), roughness: r, metalness: m });
const MC = {
  wood: clay('#C98B4E'), woodDark: clay('#9E6534'), woodLight: clay('#DDA868'), floor: clay('#D9BC93', 0.95), brick: clay('#B5654A', 0.9), brickDark: clay('#8E4A36', 0.9),
  iron: clay('#4A4F55', 0.5, 0.4), skin: clay('#E9B98E'), sleeve: clay('#4F7FA8'), feather: new THREE.MeshStandardMaterial({ color: new THREE.Color('#FFFFFF'), roughness: 0.6, emissive: new THREE.Color('#555048') }), featherTip: clay('#D9C7A8', 0.7),
  thread: clay('#EFE3CC', 0.8), loomWood: clay('#A8713C'), shuttle: clay('#8C5A2E'),
};
const glassWood = (o = 0.22) => new THREE.MeshStandardMaterial({ color: new THREE.Color('#E2B47C'), roughness: 0.6, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
function bgTex(stops) { const c = document.createElement('canvas'); c.width = 270; c.height = 480; const g = c.getContext('2d'); const lg = g.createLinearGradient(0, 0, 0, 480); stops.forEach(([o, col]) => lg.addColorStop(o, col)); g.fillStyle = lg; g.fillRect(0, 0, 270, 480); const vg = g.createRadialGradient(135, 220, 120, 135, 240, 380); vg.addColorStop(0, 'rgba(120,80,40,0)'); vg.addColorStop(1, 'rgba(120,80,40,0.22)'); g.fillStyle = vg; g.fillRect(0, 0, 270, 480); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const BG_STUDIO = bgTex([[0, '#F4E8D4'], [0.55, '#ECD8BB'], [1, '#DDC19C']]);
const BG_KITCHEN = bgTex([[0, '#E8C59A'], [0.5, '#D9A878'], [1, '#9E6E4A']]);
const BG_LOOM = bgTex([[0, '#F1E3CC'], [0.6, '#E6CFAE'], [1, '#CFAF88']]);
scene.background = BG_STUDIO;

// ================= BELLOWS (origin 0) =================
const BX0 = -1.4, BX1 = 1.4, BY0 = 1.0, BY1 = 2.3, BZ = 0.55, PMIN = -1.0, PMAX = 1.0, ROD_Y = 1.85;
const DOOR_Y = 1.3, DOOR_H = 0.36, DOOR_W = 0.5;
const DUCT_Y0 = 0.5, DUCT_Y1 = 0.95, DUCT_Z = 0.25, PORT_X = 1.2, FLAP_H = 0.4;
const BEL = grp(scene);
mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), MC.floor, BEL, 0, -0.6, 0).castShadow = false;
// legs/platform
for (const x of [-1.25, 1.25]) for (const z of [-0.45, 0.45]) mesh(rbox(0.12, 1.6, 0.12, 0.03), MC.woodDark, BEL, x, 0.2, z);
// panels (translucent), with edge outlines
const panelMat = {}; const panels = {};
function panel(name, geo, x, y, z, rx = 0, ry = 0) {
  const m = glassWood(); panelMat[name] = m; const g = grp(BEL, x, y, z); g.rotation.set(rx, ry, 0);
  const pm = new THREE.Mesh(geo, m); pm.castShadow = false; g.add(pm);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x8E5A2C, transparent: true, opacity: 0.9 })); g.add(e);
  g.userData = { p0: g.position.clone(), r0: g.rotation.clone(), edge: e }; panels[name] = g; return g;
}
const L = BX1 - BX0, Hh = BY1 - BY0;
panel('top', new THREE.BoxGeometry(L + 0.08, 0.06, BZ * 2 + 0.08), 0, BY1 + 0.03, 0);
panel('front', new THREE.BoxGeometry(L + 0.08, Hh, 0.06), 0, (BY0 + BY1) / 2, BZ + 0.03);
panel('back', new THREE.BoxGeometry(L + 0.08, Hh, 0.06), 0, (BY0 + BY1) / 2, -BZ - 0.03);
panel('bottom', new THREE.BoxGeometry(L + 0.08, 0.06, BZ * 2 + 0.08), 0, BY0 - 0.03, 0);
// end plates with door openings (shape with hole)
function endGeo() { const s = new THREE.Shape(); s.moveTo(-BZ - 0.04, BY0 - 0.06); s.lineTo(BZ + 0.04, BY0 - 0.06); s.lineTo(BZ + 0.04, BY1 + 0.06); s.lineTo(-BZ - 0.04, BY1 + 0.06); s.lineTo(-BZ - 0.04, BY0 - 0.06);
  const h = new THREE.Path(); h.moveTo(-DOOR_W / 2, DOOR_Y - DOOR_H / 2); h.lineTo(DOOR_W / 2, DOOR_Y - DOOR_H / 2); h.lineTo(DOOR_W / 2, DOOR_Y + DOOR_H / 2); h.lineTo(-DOOR_W / 2, DOOR_Y + DOOR_H / 2); s.holes.push(h);
  const r = new THREE.Path(); r.absarc(0, ROD_Y, 0.07, 0, Math.PI * 2, false); s.holes.push(r);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }); g.translate(0, 0, -0.035); g.rotateY(Math.PI / 2); return g; }
panel('left', endGeo(), BX0 - 0.035, 0, 0); panel('right', endGeo(), BX1 + 0.035, 0, 0);
// doors (opaque, hinged at top, inside)
function door(x, sgn) { const h = grp(BEL, x, DOOR_Y + DOOR_H / 2 + 0.02, 0); const d = mesh(rbox(0.04, DOOR_H + 0.06, DOOR_W + 0.06, 0.015), MC.woodLight, h, 0, -(DOOR_H + 0.06) / 2, 0); mesh(cyl(0.025, DOOR_W + 0.1, 8).rotateX(Math.PI / 2), MC.iron, h); h.userData.sgn = sgn; h.userData.mesh = d; return h; }
const doorL = door(BX0 + 0.06, 1), doorR = door(BX1 - 0.06, -1);
// piston + rod + handle
const PIST = grp(BEL, PMAX, 0, 0);
const pistonBoard = mesh(rbox(0.09, Hh - 0.04, BZ * 2 - 0.04, 0.02), MC.wood, PIST, 0, (BY0 + BY1) / 2, 0);
const ROD = grp(PIST); mesh(cyl(0.05, 2.6, 12).rotateZ(Math.PI / 2), MC.woodDark, ROD, 1.3, ROD_Y, 0);
const HANDLE = grp(PIST, 2.62, ROD_Y, 0); mesh(cyl(0.07, 0.9, 14).rotateX(Math.PI / 2), MC.woodLight, HANDLE);
// feathers ring (seal)
const FEATH = grp(PIST); const feathers = [];
{ const fg = new THREE.ConeGeometry(0.075, 0.3, 6); fg.scale(1, 1, 0.35);
  const W2 = BZ - 0.03, H0 = BY0 + 0.03, H1 = BY1 - 0.03; const P = [];
  for (let k = 0; k < 16; k++) { const z = -W2 + (k + 0.5) / 16 * 2 * W2; P.push([V3(-0.02, H1 - 0.06, z), 'top'], [V3(-0.02, H0 + 0.06, z), 'bot']); }
  for (let k = 0; k < 14; k++) { const y = H0 + (k + 0.5) / 14 * (H1 - H0); P.push([V3(-0.02, y, W2 - 0.06), 'fr'], [V3(-0.02, y, -W2 + 0.06), 'bk']); }
  P.forEach(([p, side], i) => { const f = mesh(fg, i % 3 ? MC.feather : MC.featherTip, FEATH, p.x, p.y, p.z);
    if (side === 'bot') f.rotation.z = Math.PI; if (side === 'fr') f.rotation.x = Math.PI / 2; if (side === 'bk') f.rotation.x = -Math.PI / 2;
    f.rotation.y += 0; f.userData = { i }; feathers.push(f); });
}
const fallFeather = mesh(new THREE.ConeGeometry(0.07, 0.5, 8).scale(1, 1, 0.25), MC.feather, BEL, 0, 3, 0.4);
// duct under box
const DUCT = grp(BEL);
const ductMat = glassWood(0.34);
{ const g = new THREE.BoxGeometry(L, DUCT_Y1 - DUCT_Y0, DUCT_Z * 2); const m = new THREE.Mesh(g, ductMat); m.position.set(0, (DUCT_Y0 + DUCT_Y1) / 2, 0); DUCT.add(m); const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x8E5A2C })); e.position.copy(m.position); DUCT.add(e); }
for (const x of [-PORT_X, PORT_X]) { const g = new THREE.BoxGeometry(0.22, BY0 - DUCT_Y1 + 0.02, DUCT_Z * 2 - 0.1); const m = new THREE.Mesh(g, ductMat); m.position.set(x, (BY0 + DUCT_Y1) / 2, 0); DUCT.add(m); const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x8E5A2C })); e.position.copy(m.position); DUCT.add(e); }
const outletPipe = mesh(cyl(0.12, 0.45, 20), clay('#7A6A5A', 0.6, 0.2), DUCT, 0, DUCT_Y0 - 0.27, 0); const nozzle = mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.22, 20), clay('#7A6A5A', 0.6, 0.2), DUCT, 0, DUCT_Y0 - 0.56, 0);
const FLAP = grp(DUCT, 0, DUCT_Y1 - 0.01, 0); mesh(rbox(0.05, FLAP_H, DUCT_Z * 2 - 0.06, 0.015), clay('#F2B45A'), FLAP, 0, -FLAP_H / 2, 0); mesh(cyl(0.022, DUCT_Z * 2, 8).rotateX(Math.PI / 2), MC.iron, FLAP);
// chamber tints
const tintL = mesh(new THREE.BoxGeometry(1, Hh - 0.06, BZ * 2 - 0.06), new THREE.MeshBasicMaterial({ color: 0xFF8A2A, transparent: true, opacity: 0, depthWrite: false }), BEL); tintL.castShadow = false;
const tintR = mesh(new THREE.BoxGeometry(1, Hh - 0.06, BZ * 2 - 0.06), new THREE.MeshBasicMaterial({ color: 0x4FC3E8, transparent: true, opacity: 0, depthWrite: false }), BEL); tintR.castShadow = false;
// highlight rings for doors/flap
const hiMat = new THREE.MeshBasicMaterial({ color: 0xFFC940, transparent: true, opacity: 0, depthWrite: false });
const hiDoorL = mesh(new THREE.BoxGeometry(0.06, DOOR_H + 0.14, DOOR_W + 0.14), hiMat.clone(), BEL, BX0 + 0.06, DOOR_Y, 0); hiDoorL.castShadow = false;
const hiDoorR = mesh(new THREE.BoxGeometry(0.06, DOOR_H + 0.14, DOOR_W + 0.14), hiMat.clone(), BEL, BX1 - 0.06, DOOR_Y, 0); hiDoorR.castShadow = false;
const hiFlap = mesh(new THREE.BoxGeometry(0.08, FLAP_H + 0.1, DUCT_Z * 2), hiMat.clone(), FLAP, 0, -FLAP_H / 2, 0); hiFlap.castShadow = false;
// particles
const pGeo = new THREE.SphereGeometry(0.035, 8, 6);
const pMat = new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: new THREE.Color('#222222') });
const NP = 900; const PIM = new THREE.InstancedMesh(pGeo, pMat, NP); PIM.castShadow = false; PIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NP * 3), 3); BEL.add(PIM);
const C_IN = new THREE.Color('#4FC3E8'), C_OUT = new THREE.Color('#FF8A2A');
// stove (kitchen)
const STOVE = grp(BEL, -1.3, 0, 2.1); STOVE.scale.setScalar(0.85); STOVE.rotation.y = 0.5;
mesh(rbox(1.8, 1.6, 1.5, 0.08), MC.brick, STOVE, 0, 0.2, 0); mesh(rbox(1.9, 0.12, 1.6, 0.04), MC.brickDark, STOVE, 0, 1.03, 0);
mesh(new THREE.SphereGeometry(0.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI), MC.iron, STOVE, 0, 1.15, 0).scale.y = 0.6;
const fireHole = mesh(rbox(0.6, 0.5, 0.05, 0.05), clay('#2A1A12'), STOVE, 0, 0.05, 0.76);
const FIRE = grp(STOVE, 0, -0.05, 0.6); const flames = [];
for (let k = 0; k < 9; k++) { const f = mesh(new THREE.ConeGeometry(0.09, 0.35, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(k % 2 ? '#FFB43A' : '#FF6A2A') }), FIRE, -0.22 + k * 0.055, 0.1, (k % 3) * 0.04); f.castShadow = false; flames.push(f); }
const fireLight = new THREE.PointLight(0xFF8A3A, 0, 4, 2); fireLight.position.set(0, 0.2, 1.0); STOVE.add(fireLight);
const pipeToStove = mesh(cyl(0.1, 2.0, 16).rotateX(Math.PI / 2).rotateY(-0.55), MC.iron, BEL, -0.5, DUCT_Y0 - 0.5, 0.85);
// hands
const HANDS = grp(BEL);
const arms = [];
for (const z of [-0.25, 0.25]) { const a = grp(HANDS); mesh(new THREE.CapsuleGeometry(0.11, 1.3, 4, 12).rotateZ(Math.PI / 2), MC.sleeve, a, 0.85, 0.05, 0); mesh(new THREE.SphereGeometry(0.13, 16, 12).scale(1.1, 0.9, 1), MC.skin, a, 0.05, 0, 0); a.userData.z = z; arms.push(a); }

// ================= LOOM (origin 60) =================
const LOOM = grp(scene, 60, 0, 0);
mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), MC.floor, LOOM, 0, -0.6, 0).castShadow = false;
for (const x of [-1.9, 1.9]) mesh(rbox(0.16, 3.6, 0.16, 0.04), MC.loomWood, LOOM, x, 1.2, 0);
mesh(rbox(4.0, 0.16, 0.2, 0.04), MC.loomWood, LOOM, 0, 3.0, 0); mesh(rbox(4.0, 0.16, 0.2, 0.04), MC.loomWood, LOOM, 0, -0.4, 0.2);
{ const im = new THREE.InstancedMesh(cyl(0.008, 3.2, 4), MC.thread, 70); const m4 = new THREE.Matrix4(); for (let k = 0; k < 70; k++) { m4.makeTranslation(-1.72 + k * 0.05, 1.3, 0); im.setMatrixAt(k, m4); } LOOM.add(im); }
const shuttle = grp(LOOM, -2.5, 1.0, 0.06); { const g = new THREE.SphereGeometry(0.2, 20, 12); g.scale(2.2, 0.45, 0.6); mesh(g, MC.shuttle, shuttle); }
const CLOTH_R = 10, CLOTH_C = 34; const clothIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), new THREE.MeshStandardMaterial({ roughness: 0.8 }), CLOTH_R * CLOTH_C); clothIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CLOTH_R * CLOTH_C * 3), 3); LOOM.add(clothIM);
const clothC = []; { const A = new THREE.Color('#C8553D'), B = new THREE.Color('#F2E4C8'), G = new THREE.Color('#E2A93B');
  for (let r = 0; r < CLOTH_R; r++) for (let c = 0; c < CLOTH_C; c++) { const cx = (c % 12) - 5.5, cy = r - 4.5; const d = Math.abs(cx) + Math.abs(cy); clothC.push(d < 3 ? A : (Math.abs(d - 4.5) < 0.6 ? G : B)); } }
// ================= overlay helpers =================
const svg = document.getElementById('ov'); const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
const v2 = new THREE.Vector3();
function project(p) { v2.copy(p).project(camera); return [(v2.x * 0.5 + 0.5) * W, (-v2.y * 0.5 + 0.5) * H]; }
function worldOf(g, x, y, z) { return g.localToWorld(V3(x, y, z)); }
// arrow pool
const ARW = []; for (let k = 0; k < 8; k++) ARW.push(el('polygon', { fill: '#FF5148', stroke: '#2A1D14', 'stroke-width': 7, 'stroke-linejoin': 'round', opacity: 0 }));
const TXT = []; for (let k = 0; k < 8; k++) TXT.push(el('text', { 'font-family': 'NSC', 'font-weight': 900, 'font-size': 56, fill: '#fff', stroke: '#2A1D14', 'stroke-width': 12, 'paint-order': 'stroke', 'text-anchor': 'middle', opacity: 0 }));
const PL = []; for (let k = 0; k < 8; k++) PL.push(el('polyline', { fill: 'none', stroke: '#FF8A2A', 'stroke-width': 10, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0 }));
let ai = 0, ti = 0, pi = 0;
function arrow([x0, y0], [x1, y1], w, color, a) { if (a <= 0.003) return; const e = ARW[ai++]; const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1; const ux = dx / L, uy = dy / L, nx = -uy, ny = ux; const hl = Math.min(L * 0.5, w * 1.6), hw = w * 1.15, sw = w * 0.5;
  const bx = x1 - ux * hl, by = y1 - uy * hl; const P = [[x0 + nx * sw, y0 + ny * sw], [bx + nx * sw, by + ny * sw], [bx + nx * hw, by + ny * hw], [x1, y1], [bx - nx * hw, by - ny * hw], [bx - nx * sw, by - ny * sw], [x0 - nx * sw, y0 - ny * sw]];
  e.setAttribute('points', P.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')); e.setAttribute('fill', color); e.setAttribute('opacity', a.toFixed(3)); }
function label([x, y], s, a, size = 56, color = '#fff') { if (a <= 0.003) return; const e = TXT[ti++]; e.textContent = s; e.setAttribute('x', x.toFixed(1)); e.setAttribute('y', y.toFixed(1)); e.setAttribute('font-size', size); e.setAttribute('fill', color); e.setAttribute('opacity', a.toFixed(3)); }
function poly(pts, a, color = '#FF8A2A', w = 10) { if (a <= 0.003) return; const e = PL[pi++]; e.setAttribute('points', pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')); e.setAttribute('stroke', color); e.setAttribute('stroke-width', w); e.setAttribute('opacity', a.toFixed(3)); }
// ---------------- headlines (times keyed to voice phrases) ----------------
const PS = (s) => { const p = TL.phrases.find(q => q.txt.includes(s)); if (!p) throw new Error('phrase ' + s); return p.start; };
const HL = [
  [PS('拉'), 3.0, '<div class="sm">推，出风</div><div class="mid">拉，<span class="r">也</span>出风</div>', 220],
  [PS('那它到底'), 5.95, '<div class="mid o">它什么时候吸气？</div>', 230],
  [PS('把风箱隔成'), 9.95, '<div class="sm">一块木板</div><div class="mid">隔出两个房间</div>', 220],
  [PS('这三扇'), 12.95, '<div class="sm">机关在</div><div class="mid o">三扇小木门</div>', 220],
  [PS('左边把空气'), 18.95, '<div class="mid"><span class="o">左吹</span> · <span class="b">右吸</span></div>', 240],
  [PS('右边吹'), 24.95, '<div class="mid"><span class="b">左吸</span> · <span class="o">右吹</span></div>', 240],
  [PS('活塞来回走'), PS('风只往'), '<div class="mid">活塞来回走</div>', 240],
  [PS('风只往'), 28.95, '<div class="sm">活塞来回走</div><div class="mid o">风只往一边走！</div>', 220],
  [PS('漏风怎么办'), 33.3, '<div class="mid r">漏风怎么办？</div>', 240],
  [PS('鸡毛'), PS('沿着边'), '<div class="big o">鸡毛！</div>', 220],
  [PS('沿着边'), 37.95, '<div class="big o">鸡毛</div><div class="sm">挡风 · 推得动</div>', 200],
  [PS('你有没有'), 42.95, '<div class="sm">小时候</div><div class="mid">你拉过风箱吗？</div>', 220],
  [43.15, 99, '<div class="sm">下集</div><div class="mid o">木织机怎么记住花纹？</div>', 220],
];
const hlRoot = document.getElementById('hl');
const hlEls = HL.map(([a, b, html, top]) => { const d = document.createElement('div'); d.className = 'h'; d.innerHTML = html; d.style.top = (top - 250) + 'px'; d.style.opacity = 0; hlRoot.appendChild(d); return d; });
function headlines(t) { HL.forEach(([a, b], i) => { const d = hlEls[i]; const on = t >= a && t < b; if (!on) { d.style.display = 'none'; return; } d.style.display = ''; const age = t - a; const k = easeOutBack(age / 0.28); d.style.opacity = Math.min(1, age / 0.08) * (1 - sstep(b - 0.08, b, t)); d.style.transform = `scale(${lerp(0.55, 1, k)})`; }); }
// captions
const PH = TL.phrases.map((p, i, arr) => ({ ...p, show: i < arr.length - 1 ? Math.min(arr[i + 1].start - 0.04, p.end + 0.8) : p.end + 1.0 }));
const capEl = document.getElementById('cap'); const capSpans = PH.map(p => p.g.map(g => { const s = document.createElement('span'); s.textContent = g.text; return s; }));
let curPh = -2;
function captions(t) {
  let idx = -1; for (let i = 0; i < PH.length; i++) if (t >= PH[i].start - 0.06 && t < PH[i].show) idx = i;
  if (idx !== curPh) { capEl.innerHTML = ''; if (idx >= 0) capSpans[idx].forEach(s => capEl.appendChild(s)); curPh = idx; }
  if (idx < 0) { capEl.style.opacity = 0; return; }
  const p = PH[idx]; const age = t - (p.start - 0.06);
  capEl.style.transform = `scale(${lerp(0.9, 1, easeOutBack(age / 0.2))})`; capEl.style.opacity = Math.min(1, age / 0.08);
  p.g.forEach((g, j) => { const on = t >= g.start - 0.03 && (j === p.g.length - 1 || t < p.g[j + 1].start - 0.03); capSpans[idx][j].style.color = on ? '#FFC940' : '#ffffff'; });
}

function camLook(p, q, fov = 32) { camera.position.copy(p); camera.lookAt(q); camera.fov = fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); }
function shadowAt(c, ext = 5) { key.position.copy(c).add(V3(4, 9, 6)); key.target.position.copy(c); key.target.updateMatrixWorld(); const sc = key.shadow.camera; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.updateProjectionMatrix(); }
function orbit(c, r, az, el_, fov, look) { const p = V3(c.x + r * Math.sin(az) * Math.cos(el_), c.y + r * Math.sin(el_), c.z + r * Math.cos(az) * Math.cos(el_)); camLook(p, look || c, fov); }
// ---------------- control ----------------
const CUTS = [0, 3.0, 6.0, 10.0, 13.0, 19.0, 25.0, 29.0, 33.0, 38.0, 43.0];
const flashEl = document.getElementById('flash'); const badgeEl = document.getElementById('badge');
const KEYS = [[0, 1], [0.22, 1], [1.1, -1], [1.6, -1], [2.5, 1], [13.25, 1], [18.5, -1], [20.2, -1], [24.8, 1], [25.2, 1], [26.6, -1], [26.8, -1], [28.4, 1], [29.2, 1], [33.2, 0.05], [34.6, 0.05], [36.3, -1], [36.45, -1], [37.9, 0.4],
  [38.6, 1], [39.5, -0.9], [39.7, -0.9], [40.6, 0.9], [40.8, 0.9], [41.7, -0.9], [41.9, -0.9], [42.8, 0.9], [45, 0.9]];
function pist(t) { if (t <= KEYS[0][0]) return KEYS[0][1]; for (let i = 0; i < KEYS.length - 1; i++) { const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1]; if (t <= t1) return a + (b - a) * s5((t - t0) / (t1 - t0)); } return KEYS[KEYS.length - 1][1]; }
const vel = t => (pist(t + 0.004) - pist(t - 0.004)) / 0.008;
// direction history
const DT = 1 / 120, NSTEP = Math.ceil(46 / DT); const DIR = new Int8Array(NSTEP), FLIPT = new Float32Array(NSTEP), FLOW = new Float32Array(NSTEP);
{ let d = 1, ft = -9, fl = 0; for (let k = 0; k < NSTEP; k++) { const t = k * DT, v = vel(t); if (Math.abs(v) > 0.06) { const s = Math.sign(v); if (s !== d) { d = s; ft = t; } } fl += Math.abs(v) * DT; DIR[k] = d; FLIPT[k] = ft; FLOW[k] = fl; } }
const idx = t => clamp(Math.round(t / DT), 0, NSTEP - 1);
window.__flips = []; for (let k = 1; k < NSTEP; k++) if (DIR[k] !== DIR[k - 1]) window.__flips.push(+(k * DT).toFixed(3));
function flapAngle(t) {
  if (t >= 11.7 && t < 13.0) { const a = s5((t - 11.95) / 0.15) - s5((t - 12.55) / 0.15); return lerp(-0.55, 0.55, a); }
  const k = idx(t); const d = DIR[k], ft = FLIPT[k]; const tgt = d < 0 ? 0.55 : -0.55; return lerp(-tgt, tgt, s5((t - ft) / 0.12));
}
// path helper
function pathPt(P, u, out) { let tot = 0; const Ls = []; for (let i = 0; i < P.length - 1; i++) { const l = P[i].distanceTo(P[i + 1]); Ls.push(l); tot += l; } let d = u * tot; for (let i = 0; i < Ls.length; i++) { if (d <= Ls[i]) return out.copy(P[i]).lerp(P[i + 1], d / Ls[i]); d -= Ls[i]; } return out.copy(P[P.length - 1]); }
const R = rng(5); const PR = []; for (let k = 0; k < NP; k++) PR.push([R(), R(), R(), R()]);
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), tmp = V3(0, 0, 0), col = new THREE.Color();
function particles(t, o) {
  const px = pist(t), v = vel(t), sp = Math.abs(v), k = idx(t), d = DIR[k], tau = t - FLIPT[k], flow = FLOW[k];
  let n = 0; const put = (p, c, s = 1) => { if (n >= NP) return; s4.setScalar(s); m4.compose(p, q4, s4); PIM.setMatrixAt(n, m4); PIM.setColorAt(n, c); n++; };
  // chamber fill
  if (o.fill > 0.01) {
    const cL = d < 0 ? C_IN.clone().lerp(C_OUT, s5(tau / 0.7)) : C_OUT.clone().lerp(C_IN, s5(tau / 0.3));
    const cR = d > 0 ? C_IN.clone().lerp(C_OUT, s5(tau / 0.7)) : C_OUT.clone().lerp(C_IN, s5(tau / 0.3));
    for (let i = 0; i < 300; i++) { if (i % 3 === 2) continue; const [a, b, c, e] = PR[i]; const left = i < 150; const x0 = left ? BX0 + 0.06 : px + 0.08, x1 = left ? px - 0.08 : BX1 - 0.06;
      if (x1 - x0 < 0.02) continue; tmp.set(lerp(x0, x1, a) + 0.02 * Math.sin(t * 3 + e * 9), lerp(BY0 + 0.08, BY1 - 0.08, b), lerp(-BZ + 0.08, BZ - 0.08, c)); put(tmp, left ? cL : cR, 0.75 * o.fill); }
  }
  // exhaust stream
  if (o.flow > 0.01 && sp > 0.05) {
    const side = d < 0 ? -1 : 1; const src = side < 0 ? lerp(BX0 + 0.15, px - 0.1, 0.4) : lerp(px + 0.1, BX1 - 0.15, 0.6);
    const P = [V3(src, 1.6, 0), V3(side * PORT_X, BY0 + 0.05, 0), V3(side * PORT_X, 0.72, 0), V3(0, 0.72, 0), V3(0, DUCT_Y0, 0), V3(0, DUCT_Y0 - 0.8, 0), V3(0, DUCT_Y0 - 1.5, 0)];
    for (let i = 300; i < 560; i++) { const [a, b, c, e] = PR[i]; if (a > sp / 1.1) continue; const u = (b + flow * 0.55) % 1; pathPt(P, u, tmp); tmp.x += (c - 0.5) * 0.12; tmp.z += (e - 0.5) * 0.3; const fade = 1 - s5((u - 0.85) / 0.15); put(tmp, C_OUT, 0.8 * o.flow * fade); }
  }
  // intake stream
  if (o.flow > 0.01 && sp > 0.05) {
    const side = d < 0 ? 1 : -1; const wall = side > 0 ? BX1 : BX0;
    for (let i = 560; i < 760; i++) { const [a, b, c, e] = PR[i]; if (a > sp / 1.1) continue; const u = (b + flow * 0.5) % 1; const inside = side > 0 ? Math.max(px + 0.15, wall - 0.9) : Math.min(px - 0.15, wall + 0.9);
      const P = [V3(wall + side * 1.0, DOOR_Y + (c - 0.5) * 0.25, (e - 0.5) * 0.4), V3(wall, DOOR_Y + (c - 0.5) * 0.2, (e - 0.5) * 0.35), V3(inside, DOOR_Y + (c - 0.5) * 0.7, (e - 0.5) * 0.8)];
      pathPt(P, u, tmp); const fin = s5(u / 0.15) * (1 - s5((u - 0.85) / 0.15)); put(tmp, C_IN, 0.8 * o.flow * fin); }
  }
  // leak over the piston top edge
  if (o.leak > 0.01 && sp > 0.03) {
    for (let i = 760; i < 830; i++) { const [a, b, c, e] = PR[i]; if (a > o.leak) continue; const u = (b + flow * 1.2) % 1; const s = -d; // from compressing side to expanding side
      tmp.set(px - s * 0.35 + s * 0.7 * u, BY1 - 0.12 + 0.1 * Math.sin(u * Math.PI), (c - 0.5) * 0.9); put(tmp, C_OUT, 0.9 * Math.sin(u * Math.PI) ** 0.5); }
  }
  PIM.count = n; PIM.instanceMatrix.needsUpdate = true; PIM.instanceColor.needsUpdate = true;
}
function setPanels(open, opaque, frontFade, topOpen, topFade) {
  const top = panels.top, fr = panels.front;
  top.position.copy(top.userData.p0).add(V3(0, 1.4 * topOpen, -0.3 * topOpen)); top.rotation.x = -0.6 * topOpen;
  fr.position.copy(fr.userData.p0).add(V3(0, 0.2 * open, 1.6 * open)); fr.rotation.x = 0.5 * open;
  for (const [nm, g] of Object.entries(panels)) { const m = panelMat[nm]; let op = lerp(0.22, 1.0, opaque); if (nm === 'front') op *= (1 - frontFade); if (nm === 'top') op *= (1 - topFade); m.opacity = op; m.depthWrite = op > 0.95; g.visible = op > 0.01; g.userData.edge.material.opacity = 0.9 * (nm === 'front' ? 1 - frontFade : (nm === 'top' ? 1 - topFade : 1)); }
  ductMat.opacity = lerp(0.26, 1, opaque);
}
function apply(t) {
  ai = ti = pi = 0;
  let seg = 0; for (let i = 0; i < CUTS.length; i++) if (t >= CUTS[i]) seg = i;
  const ts = t - CUTS[seg];
  BEL.visible = seg < 10; LOOM.visible = seg === 10;
  scene.background = seg === 9 ? BG_KITCHEN : (seg === 10 ? BG_LOOM : BG_STUDIO);
  const px = pist(t), v = vel(t), sp = Math.abs(v), d = DIR[idx(t)];
  PIST.position.x = px;
  // doors & flap
  let dl = clamp(v / 1.1) * 0.95, dr = clamp(-v / 1.1) * 0.95;
  if (seg === 3) { dl = 0.8 * (s5((t - 10.3) / 0.25) - s5((t - 10.85) / 0.25)); dr = 0.8 * (s5((t - 10.9) / 0.25) - s5((t - 11.45) / 0.25)); }
  doorL.rotation.z = dl; doorR.rotation.z = -dr; FLAP.rotation.z = flapAngle(t);
  // panels
  const open = s5((t - 6.25) / 0.55) * (1 - s5((t - 38.15) / 0.8)); const opaque = s5((t - 38.5) / 0.8); const ff = s5((t - 6.5) / 0.5) * (1 - s5((t - 38.15) / 0.6));
  const topOpen = s5((t - 6.25) / 0.55) * (1 - s5((t - 28.6) / 0.6)); const tf = s5((t - 6.5) / 0.5) * (1 - s5((t - 28.6) / 0.5));
  setPanels(open, opaque, ff, topOpen, tf);
  // feathers
  const ring = (t < 29.05) ? 1 : (t < 34.0 ? 0 : 1);
  FEATH.visible = ring > 0; feathers.forEach((f, i) => { const k = t >= 34.0 && t < 35 ? easeOutBack(clamp((t - 34.0 - (i % 30) * 0.008) / 0.3)) : 1; f.scale.setScalar(Math.max(0.001, k)); f.rotation.y = 0.15 * Math.sin(t * 6 + i) * (sp > 0.1 ? 1 : 0.2); });
  pistonBoard.scale.set(1, (t >= 29.0 && t < 34.0) ? 0.93 : 1, (t >= 29.0 && t < 34.0) ? 0.93 : 1);
  fallFeather.visible = t >= 33.35 && t < 34.05; if (fallFeather.visible) { const u = (t - 33.35) / 0.7; fallFeather.position.set(px + 0.25 * Math.sin(u * 6), lerp(3.0, BY1 + 0.05, s5(u)), 0.35 + 0.1 * Math.cos(u * 5)); fallFeather.rotation.set(0.6 * Math.sin(u * 7), u * 3, 1.2 + 0.4 * Math.sin(u * 5)); }
  // tints
  const tl = win(t, 7.1, 9.9, 0.3, 0.3), tr = win(t, 8.0, 9.9, 0.3, 0.3);
  tintL.material.opacity = 0.22 * tl; tintR.material.opacity = 0.22 * tr; tintR.material.color.set('#FF8A2A');
  tintL.scale.x = Math.max(0.01, px - 0.05 - BX0); tintL.position.set((BX0 + px - 0.05) / 2, (BY0 + BY1) / 2, 0); tintR.scale.x = Math.max(0.01, BX1 - px - 0.05); tintR.position.set((px + 0.05 + BX1) / 2, (BY0 + BY1) / 2, 0);
  // highlights
  hiDoorL.material.opacity = 0.55 * win(t, 10.3, 12.95, 0.15, 0.3) * (0.7 + 0.3 * Math.sin(t * 10)); hiDoorR.material.opacity = 0.55 * Math.max(win(t, 10.9, 12.95, 0.15, 0.3), win(t, 16.1, 17.9, 0.15, 0.3)) * (0.7 + 0.3 * Math.sin(t * 10));
  hiDoorL.rotation.z = 0; hiFlap.material.opacity = 0.55 * Math.max(win(t, 11.7, 12.95, 0.15, 0.3), win(t, 20.0, 21.9, 0.15, 0.3)) * (0.7 + 0.3 * Math.sin(t * 10));
  // particles
  const fill = seg >= 9 ? 1 - s5((t - 38.2) / 0.5) : 1; const flow = seg === 1 || seg === 2 || seg === 3 ? 0 : (seg >= 9 ? 1 - s5((t - 38.2) / 0.5) : 1);
  const leak = seg === 7 ? 0.9 : (seg === 8 ? (t < 34.1 ? 0.9 : 0.12) : 0);
  const zoomF = Math.max(s5((t - 11.55) / 0.3) * (t < 13 ? 1 : 0), s5((t - 19.7) / 0.3) * (1 - s5((t - 21.85) / 0.3)) * (seg === 5 ? 1 : 0));
  particles(t, { fill: (seg >= 7 && seg <= 8 ? 0.6 : fill) * (1 - zoomF), flow, leak });
  // kitchen
  STOVE.visible = HANDS.visible = pipeToStove.visible = seg === 9; nozzle.visible = seg !== 9; outletPipe.visible = true;
  if (seg === 9) { const lvl = clamp(0.35 + 0.18 * (t - 38.4) + 0.25 * sp, 0, 1.3); flames.forEach((f, i) => { const fl = 0.6 + 0.4 * Math.sin(t * 17 + i * 2.1) * Math.sin(t * 7.3 + i); f.scale.set(1, (0.5 + lvl) * (0.8 + 0.3 * fl), 1); f.position.y = 0.1 + 0.15 * (0.5 + lvl) * 0.5; }); fireLight.intensity = 3 * lvl; 
    const hp = worldOf(HANDLE, 0, 0, 0).sub(BEL.position); arms.forEach(a => a.position.set(hp.x, hp.y, a.userData.z)); }
  // cameras
  if (seg === 0) { camLook(V3(0.1 + 0.05 * ts, 1.45, 8.0), V3(0.1, 0.95, 0), 32); shadowAt(V3(0, 1, 0), 4); }
  else if (seg === 1) { const k = s5((ts - 0.3) / 2.4); const c = V3(lerp(0.1, 0.25, k), lerp(0.95, 1.05, k), 0); camLook(c.clone().add(V3(0.1, lerp(0.5, 0.8, k), lerp(8.0, 11.0, k))), c, 32); shadowAt(V3(0.5, 1, 0), 5); }
  else if (seg === 2) { const c = V3(0.25, 1.15, 0); orbit(c, 11.5 - 0.6 * s5(ts / 4), 0.35 - 0.1 * s5(ts / 4), 0.28, 32, c); shadowAt(V3(0.5, 1, 0), 5); }
  else if (seg === 3) { const z = s5((t - 11.55) / 0.5); const c = V3(lerp(0.15, 0, z), lerp(1.1, 0.8, z), 0); orbit(c, lerp(10.8, 4.6, z), lerp(0.22, 0.1, z), lerp(0.2, 0.06, z), 32, c); shadowAt(V3(0, 1, 0), 5); }
  else if (seg === 4 || seg === 6) { const c = V3(0.1, 1.05, 0); const az = seg === 6 ? 0.08 * Math.sin(ts * 0.8) : 0.06; orbit(c, 10.6, az, 0.12, 32, c); shadowAt(V3(0.5, 1, 0), 5); }
  else if (seg === 5) { const z = s5((t - 19.7) / 0.45) * (1 - s5((t - 21.85) / 0.5)); const c = V3(lerp(0.1, 0, z), lerp(1.05, 0.75, z), 0); orbit(c, lerp(10.6, 4.6, z), lerp(0.06, 0.1, z), lerp(0.12, 0.06, z), 32, c); shadowAt(V3(0.5, 1, 0), 5); }
  else if (seg === 7 || seg === 8) { const wide = seg === 8 ? s5((t - 36.3) / 1.2) : 0; const c = V3(px + 0.05, lerp(BY1 - 0.2, 1.5, wide), lerp(0.15, 0, wide)); camLook(c.clone().add(V3(lerp(1.5, 1.2, wide), lerp(1.3, 1.0, wide), lerp(3.2, 9.0, wide))), c, 32); shadowAt(V3(px, 1.5, 0), 3); }
  else if (seg === 9) { const k = s5((t - 38.1) / 1.6); const c = V3(lerp(0.3, 0.75, k), lerp(1.3, 0.8, k), lerp(0, 0.9, k)); orbit(c, lerp(9, 13.5, k), lerp(0.1, 0.3, k), lerp(0.2, 0.42, k), 32, c); shadowAt(V3(-1, 1, 0), 7); }
  else { const c = V3(60, 1.25, 0); camLook(V3(60.3, 1.6, 8.6), c, 32); shadowAt(c, 4);
    const u = s5((t - 43.0) / 1.15); shuttle.position.x = lerp(-2.6, 2.6, u); const rows = Math.floor(clamp((t - 43.1) / 1.6) * CLOTH_R + 0.0001);
    let n = 0; for (let r = 0; r < CLOTH_R; r++) for (let c2 = 0; c2 < CLOTH_C; c2++) { const vis = r < rows || (r === rows && (c2 / CLOTH_C) < ((t - 43.1) / 1.6 * CLOTH_R - rows)); if (!vis) continue; m4.makeTranslation(-1.7 + c2 * 0.103, -0.25 + r * 0.103, 0.03); clothIM.setMatrixAt(n, m4); clothIM.setColorAt(n, clothC[r * CLOTH_C + c2]); n++; }
    clothIM.count = n; clothIM.instanceMatrix.needsUpdate = true; if (clothIM.instanceColor) clothIM.instanceColor.needsUpdate = true; }
  // overlays
  const chamberLbl = (seg === 4 || seg === 5) && sp > 0.08 && !(seg === 5 && t < 22.0);
  if (chamberLbl) { const a = clamp(sp / 0.4); const lx = (BX0 + px) / 2, rx = (px + BX1) / 2; const pl = project(V3(lx, BY1 + 0.35, 0)), pr = project(V3(rx, BY1 + 0.35, 0));
    label(pl, d < 0 ? '吹' : '吸', a, 64, d < 0 ? '#FF8A2A' : '#4FC3E8'); label(pr, d < 0 ? '吸' : '吹', a, 64, d < 0 ? '#4FC3E8' : '#FF8A2A'); }
  if (seg === 6) { const a = clamp(sp / 0.5); if (a > 0.02) { const p0 = project(V3(px, BY1 - 0.25, BZ)), p1 = project(V3(px + Math.sign(v) * 0.8, BY1 - 0.25, BZ)); arrow(p0, p1, 40, '#FF5148', a); } }
  if (seg === 6 || seg === 4 || seg === 5) { const a = 0.35 + 0.65 * clamp(sp / 0.5); const p0 = project(V3(0, DUCT_Y0 - 0.35, 0.3)), p1 = project(V3(0, DUCT_Y0 - 1.1, 0.3)); if (!(seg === 5 && t > 19.7 && t < 22.2)) arrow(p0, p1, 46, '#FF8A2A', a); }
  const la = win(t, 7.5, 9.95, 0.2, 0.3); if (la > 0) label(project(V3(px, BY1 + 0.25, BZ)), '活塞板', la, 52, '#FFC940');
  const l1 = win(t, 10.3, 11.55, 0.15, 0.2), l2 = win(t, 10.9, 11.55, 0.15, 0.2), l3 = win(t, 11.75, 12.95, 0.15, 0.3);
  if (l1 > 0) label(project(V3(BX0, DOOR_Y - 0.45, BZ)), '进气门', l1, 46, '#FFC940'); if (l2 > 0) label(project(V3(BX1, DOOR_Y - 0.45, BZ)), '进气门', l2, 46, '#FFC940');
  if (l3 > 0) label(project(V3(0, DUCT_Y0 - 0.12, DUCT_Z)), '换向摆门', l3, 46, '#FFC940');
  const lr = win(t, 16.1, 17.9, 0.15, 0.3); if (lr > 0) label(project(V3(BX1 + 0.1, DOOR_Y - 0.5, BZ)), '看这里', lr, 50, '#4FC3E8');
  badgeEl.style.opacity = (win(t, 0.1, 3.0, 0.2, 0.2) + win(t, 38.0, 45.0, 0.3, 0.05)).toFixed(3);
  let f = 0; for (let i = 1; i < CUTS.length; i++) { if (i === 5 || i === 6 || i === 4 || i === 8) continue; const a = t - CUTS[i]; if (a >= 0 && a < 0.16) f = Math.max(f, (1 - a / 0.16) * 0.6); }
  const end = sstep(TL.duration - 0.4, TL.duration, t); flashEl.style.background = end > 0 ? '#2A1D14' : '#FFF8EC'; flashEl.style.opacity = Math.max(f, end).toFixed(3);
  for (let k = ai; k < ARW.length; k++) ARW[k].setAttribute('opacity', 0); for (let k = ti; k < TXT.length; k++) TXT[k].setAttribute('opacity', 0); for (let k = pi; k < PL.length; k++) PL[k].setAttribute('opacity', 0);
  headlines(t); captions(t);
}
window.seekTo = async (t) => { apply(t); scene.updateMatrixWorld(true); apply(t); renderer.render(scene, camera); renderer.getContext().finish(); return true; };
window.__duration = TL.duration; window.__events = window.__flips;
await document.fonts.ready;
window.__ready = true;
