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
  wood: clay('#C98B4E'), woodDark: clay('#9E6534'), woodLight: clay('#DDA868'), bamboo: clay('#9CBF58', 0.6), bambooNode: clay('#7E9E3E', 0.6),
  stone: clay('#A59C90', 0.92), stone2: clay('#8F877C', 0.92), bed: clay('#8C7A62', 0.95), bank: clay('#C9A877', 0.95), grass: clay('#9DBE5A', 0.95),
  paddy: clay('#9CC7C0', 0.5), seed: clay('#7DB548', 0.8), skin: clay('#E9B98E'), cloth: clay('#4F7FA8'), cloth2: clay('#C8553D'), hat: clay('#E2C07A'),
  rope: clay('#C9A26B'),
};
// flowing water texture
function streakTex(base, seed, n = 90) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  const r = rng(seed); for (let k = 0; k < n; k++) { const x = r() * 512, y = r() * 256, w = 30 + r() * 120; g.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.35})`; g.lineWidth = 2 + r() * 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + (r() - 0.5) * 6); g.stroke(); if (x + w > 512) { g.beginPath(); g.moveTo(x - 512, y); g.lineTo(x + w - 512, y); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const riverTex = streakTex('#58A9C9', 5); riverTex.repeat.set(6, 1.6);
const chanTex = streakTex('#62B6D6', 9, 60); chanTex.repeat.set(1, 6);
const waterM = new THREE.MeshStandardMaterial({ map: riverTex, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 0.86 });
const chanM = new THREE.MeshStandardMaterial({ map: chanTex, roughness: 0.25, metalness: 0.05 });
const dropM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#7CCBEA'), roughness: 0.15, metalness: 0.05, emissive: new THREE.Color('#1E5F7A') });
const tubeWaterM = new THREE.MeshStandardMaterial({ color: new THREE.Color('#3FA9DC'), roughness: 0.2, emissive: new THREE.Color('#14506E') });
const glassBamboo = new THREE.MeshStandardMaterial({ color: new THREE.Color('#B8DA7A'), roughness: 0.4, transparent: true, opacity: 0.35, depthWrite: false });

// backgrounds
function bgTex(stops) { const c = document.createElement('canvas'); c.width = 270; c.height = 480; const g = c.getContext('2d'); const lg = g.createLinearGradient(0, 0, 0, 480); stops.forEach(([o, col]) => lg.addColorStop(o, col)); g.fillStyle = lg; g.fillRect(0, 0, 270, 480); const vg = g.createRadialGradient(135, 220, 120, 135, 240, 380); vg.addColorStop(0, 'rgba(120,80,40,0)'); vg.addColorStop(1, 'rgba(120,80,40,0.2)'); g.fillStyle = vg; g.fillRect(0, 0, 270, 480); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const BG_DAY = bgTex([[0, '#CFE6EA'], [0.5, '#EDE3CF'], [1, '#E2C9A6']]);
const BG_STUDIO = bgTex([[0, '#F4E8D4'], [0.55, '#ECD8BB'], [1, '#DDC19C']]);
const BG_SUNSET = bgTex([[0, '#F2B27A'], [0.45, '#F6D2A0'], [1, '#C9946A']]);

// ================= RIVER WORLD (origin 0) =================
const R = 2.4, CY = 1.75, NT = 16, TL_ = 0.62, TR_ = 0.085, DELTA = Math.PI / 3, TAU = 0.26;
const RIV = grp(scene);
const water = mesh(new THREE.PlaneGeometry(40, 4.4).rotateX(-Math.PI / 2), waterM, RIV, 0, 0, 0); water.castShadow = false;
mesh(new THREE.BoxGeometry(40, 0.3, 4.6), MC.bed, RIV, 0, -1.45, 0).castShadow = false;
for (const s of [-1, 1]) { const b = mesh(new THREE.BoxGeometry(40, 1.95, 12), MC.bank, RIV, 0, -0.625, s * 8.2); b.castShadow = false; const gtop = mesh(new THREE.BoxGeometry(40, 0.06, 12), MC.grass, RIV, 0, 0.36, s * 8.2); gtop.castShadow = false; }
{ const pl = mesh(rbox(7.5, 1.7, 6.8, 0.1), MC.bank, RIV, -6.6, 1.2, 5.8); pl.castShadow = false; }
// wheel (rotating)
const WHEEL = grp(RIV, 0, CY, 0);
const wheel = grp(WHEEL); // rotates about z
const P_RIM = grp(wheel), P_SPOKE = grp(wheel), P_HUB = grp(WHEEL), P_PAD = grp(wheel), P_TUBE = grp(wheel);
for (const z of [-0.17, 0.17]) mesh(new THREE.TorusGeometry(R, 0.06, 10, 96), MC.wood, P_RIM, 0, 0, z);
for (const z of [-0.17, 0.17]) mesh(new THREE.TorusGeometry(R * 0.55, 0.04, 8, 64), MC.woodDark, P_RIM, 0, 0, z);
for (let k = 0; k < NT; k++) { const a = k / NT * Math.PI * 2; for (const z of [-0.17, 0.17]) { const s = mesh(cyl(0.035, R, 8), MC.woodDark, P_SPOKE, Math.cos(a) * R / 2, Math.sin(a) * R / 2, z); s.rotation.z = a - Math.PI / 2; } }
mesh(cyl(0.3, 0.6, 24).rotateX(Math.PI / 2), MC.woodDark, P_HUB); mesh(cyl(0.11, 2.1, 16).rotateX(Math.PI / 2), MC.wood, P_HUB);
const hubSpin = mesh(new THREE.BoxGeometry(0.66, 0.1, 0.62), MC.wood, wheel); // visible rotation cue on hub
for (let k = 0; k < NT; k++) { const a = (k + 0.5) / NT * Math.PI * 2; const p = mesh(rbox(0.42, 0.05, 0.5, 0.02), MC.woodLight, P_PAD, Math.cos(a) * (R + 0.18), Math.sin(a) * (R + 0.18), 0); p.rotation.z = a; }
const tubes = [];
const Y_ = V3(0, 1, 0);
for (let k = 0; k < NT; k++) {
  const a = k / NT * Math.PI * 2; const b = a + DELTA;
  const dir = V3(Math.cos(b) * Math.cos(TAU), Math.sin(b) * Math.cos(TAU), Math.sin(TAU));
  const base = V3(Math.cos(a) * (R + 0.04), Math.sin(a) * (R + 0.04), 0.02);
  const g = grp(P_TUBE, base.x, base.y, base.z); g.quaternion.setFromUnitVectors(Y_, dir);
  const body = mesh(new THREE.CylinderGeometry(TR_, TR_, TL_, 16, 1, true), MC.bamboo, g, 0, TL_ / 2, 0);
  body.material = MC.bamboo; mesh(cyl(TR_ * 1.02, 0.03, 16), MC.bambooNode, g, 0, 0.0, 0);
  mesh(new THREE.TorusGeometry(TR_, 0.012, 6, 16).rotateX(Math.PI / 2), MC.bambooNode, g, 0, TL_ * 0.5, 0);
  const wtr = mesh(cyl(TR_ * 0.8, 1, 12), tubeWaterM, g, 0, 0.5, 0); wtr.castShadow = false;
  mesh(cyl(0.012, 0.3, 4), MC.rope, g, 0, 0.12, TR_).rotation.x = 0.0;
  tubes.push({ a, g, body, wtr, dir, base });
}
// supports (static)
const SUP = grp(RIV);
for (const z of [-0.75, 0.75]) { for (const s of [-1, 1]) { const l = mesh(rbox(0.18, 3.6, 0.18, 0.05), MC.woodDark, SUP, s * 0.75, 0.1, z); l.rotation.z = s * 0.42; } mesh(rbox(2.4, 0.16, 0.2, 0.05), MC.woodDark, SUP, 0, -0.9, z); mesh(rbox(0.36, 0.3, 0.3, 0.06), MC.wood, SUP, 0, CY, z); }
// trough (collector + channel to field)
const TROUGH = grp(RIV);
const TY = CY + 1.25;
mesh(rbox(1.6, 0.12, 0.5, 0.03), MC.wood, TROUGH, -1.1, TY - 0.2, 0.42);
mesh(rbox(1.6, 0.26, 0.06, 0.02), MC.wood, TROUGH, -1.1, TY - 0.08, 0.2); mesh(rbox(1.6, 0.26, 0.06, 0.02), MC.wood, TROUGH, -1.1, TY - 0.08, 0.66);
mesh(rbox(0.06, 0.26, 0.5, 0.02), MC.wood, TROUGH, -1.88, TY - 0.08, 0.42);
const CH_L = 4.0, CH_DROP = 0.9; const chanAng = Math.atan2(CH_DROP, CH_L);
const chan = grp(TROUGH, -0.75, TY - 0.2, 0.66); chan.rotation.order = 'YXZ'; chan.rotation.y = -0.72; chan.rotation.x = chanAng;
mesh(rbox(0.5, 0.1, CH_L, 0.03), MC.wood, chan, 0, 0, CH_L / 2); mesh(rbox(0.06, 0.24, CH_L, 0.02), MC.wood, chan, -0.25, 0.08, CH_L / 2); mesh(rbox(0.06, 0.24, CH_L, 0.02), MC.wood, chan, 0.25, 0.08, CH_L / 2);
const chanWater = mesh(new THREE.PlaneGeometry(0.42, CH_L).rotateX(-Math.PI / 2), chanM, chan, 0, 0.065, CH_L / 2); chanWater.castShadow = false;
const boxWater = mesh(new THREE.PlaneGeometry(1.5, 0.4).rotateX(-Math.PI / 2), chanM, TROUGH, -1.1, TY - 0.13, 0.42); boxWater.castShadow = false;
for (const zz of [1.2, 2.5]) { const hgt = TY - 0.2 - zz * Math.tan(chanAng) - 0.36; mesh(rbox(0.12, hgt, 0.12, 0.03), MC.woodDark, chan, 0, -hgt / 2 - 0.05, zz).rotation.x = -chanAng; }
// field on +z bank
const FIELD = grp(RIV, 0, 2.06, 0);
mesh(new THREE.BoxGeometry(7.2, 0.04, 6.5), MC.paddy, FIELD, -6.6, 0, 5.8).castShadow = false;
{ const g = new THREE.ConeGeometry(0.05, 0.28, 5); const im = new THREE.InstancedMesh(g, MC.seed, 700); let n = 0; const m4 = new THREE.Matrix4(); const r = rng(4);
  for (let i = 0; i < 35; i++) for (let j = 0; j < 20; j++) { m4.makeTranslation(-10.0 + i * 0.19 + (r() - 0.5) * 0.04, 0.15, 3.1 + j * 0.27); im.setMatrixAt(n++, m4); } FIELD.add(im); }
const outflow = mesh(new THREE.PlaneGeometry(0.4, 1.4).rotateX(-Math.PI / 2), chanM, FIELD, -3.6, 0.03, 4.1); outflow.rotation.y = -0.72; outflow.castShadow = false;
// weir (stone funnel upstream), rises in S4
const WEIR = grp(RIV); const weirStones = [];
for (const s of [-1, 1]) { const r = rng(s > 0 ? 21 : 22); for (let k = 0; k < 14; k++) { const u = k / 13; const x = lerp(-9.5, -2.6, u), z = s * lerp(2.15, 0.62, u); const st = mesh(rbox(0.7, 1.5 + r() * 0.2, 0.55, 0.16), r() > 0.5 ? MC.stone : MC.stone2, WEIR, x, -0.55, z); st.rotation.y = -s * Math.atan2(2.15 - 0.62, 6.9) + (r() - 0.5) * 0.2; st.userData = { y0: -0.55 + 0.15 + r() * 0.1, d: u }; weirStones.push(st); } }
// copies for the ending
const W2 = WHEEL.clone(); W2.position.set(8.5, CY, 0); RIV.add(W2); const W3 = WHEEL.clone(); W3.position.set(17, CY, 0); RIV.add(W3);
const SUP2 = SUP.clone(); SUP2.position.x = 8.5; RIV.add(SUP2); const SUP3 = SUP.clone(); SUP3.position.x = 17; RIV.add(SUP3);
const TR2 = TROUGH.clone(); TR2.position.x = 8.5; RIV.add(TR2); const TR3 = TROUGH.clone(); TR3.position.x = 17; RIV.add(TR3);
const ENDING = [W2, W3, SUP2, SUP3, TR2, TR3];
// stop pin
const PIN = grp(RIV); mesh(rbox(0.2, 0.2, 1.6, 0.06), clay('#E5533D'), PIN, 0, 0, -0.3); mesh(rbox(0.34, 0.34, 0.14, 0.06), MC.woodDark, PIN, 0, 0, -1.1);
const pinGlow = mesh(new THREE.BoxGeometry(0.28, 0.28, 1.7), new THREE.MeshBasicMaterial({ color: 0xFF8A2A, transparent: true, opacity: 0, depthWrite: false }), PIN); pinGlow.castShadow = false;
// droplets
const NDROP = 260; const dropIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), dropM, NDROP); dropIM.castShadow = false; RIV.add(dropIM);
const splashIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 6, 4), dropM, 80); splashIM.castShadow = false; RIV.add(splashIM);

// ================= PEOPLE / FIELD COMPARE (origin 60) =================
const PPL = grp(scene, 60, 0, 0);
mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), MC.grass, PPL, 0, 0, 0).castShadow = false;
const tiles = [], folks = [];
const tileMats = [];
for (let i = 0; i < 20; i++) { const cx = (i % 4) * 1.75 - 2.625, cz = Math.floor(i / 4) * 1.75 - 3.5; const tm = clay('#C9B58A', 0.7); tileMats.push(tm); const t = mesh(rbox(1.6, 0.12, 1.6, 0.04), tm, PPL, cx, 0.06, cz); t.castShadow = false;
  const sm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.04, 0.22, 4), MC.seed, 25); const m4 = new THREE.Matrix4(); for (let k = 0; k < 25; k++) { m4.makeTranslation(cx - 0.6 + (k % 5) * 0.3, 0.22, cz - 0.6 + Math.floor(k / 5) * 0.3); sm.setMatrixAt(k, m4); } PPL.add(sm); t.userData.seeds = sm;
  tiles.push(t);
  const f = grp(PPL, cx + 0.95 * 0 - 0.55, 0.12, cz + 0.55);
  mesh(new THREE.CapsuleGeometry(0.17, 0.32, 4, 12), i === 0 ? MC.cloth2 : MC.cloth, f, 0, 0.36, 0); mesh(new THREE.SphereGeometry(0.15, 16, 12), MC.skin, f, 0, 0.78, 0); mesh(new THREE.ConeGeometry(0.3, 0.14, 20), MC.hat, f, 0, 0.92, 0);
  folks.push(f);
}
const treadle = mesh(rbox(1.3, 0.16, 0.34, 0.05), MC.wood, PPL, -2.625 - 0.1, 0.4, -3.5 + 0.55); treadle.rotation.z = 0.35;

// ================= BOOK PAGE (origin 100) =================
const BOOK = grp(scene, 100, 0, 0);
const pageCv = document.createElement('canvas'); pageCv.width = 1024; pageCv.height = 1400; const pg = pageCv.getContext('2d');
const pageTex = new THREE.CanvasTexture(pageCv); pageTex.colorSpace = THREE.SRGBColorSpace;
const page = mesh(new THREE.PlaneGeometry(3.4, 4.65), new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.9 }), BOOK, 0, 0, 0);
mesh(rbox(3.6, 4.85, 0.12, 0.05), MC.woodDark, BOOK, 0, 0, -0.08);
const QUOTE = '凡河滨有制筒车者堰陂障流绕于车下激轮使转挽水入筒一一倾于枧内流入亩中昼夜不息百亩无忧';
const QCOLS = 6, QPER = 8;
function drawPage(reveal, hl) {
  const g = pg; const r = rng(77);
  g.fillStyle = '#EAD7AE'; g.fillRect(0, 0, 1024, 1400);
  for (let k = 0; k < 2200; k++) { g.fillStyle = `rgba(120,80,30,${r() * 0.06})`; g.fillRect(r() * 1024, r() * 1400, 2 + r() * 6, 2 + r() * 6); }
  const vg = g.createRadialGradient(512, 700, 300, 512, 700, 900); vg.addColorStop(0, 'rgba(140,90,40,0)'); vg.addColorStop(1, 'rgba(120,70,30,0.35)'); g.fillStyle = vg; g.fillRect(0, 0, 1024, 1400);
  g.strokeStyle = 'rgba(150,40,30,0.7)'; g.lineWidth = 6; g.strokeRect(50, 60, 924, 1280); g.lineWidth = 2; g.strokeRect(64, 74, 896, 1252);
  g.lineWidth = 2; for (let c = 0; c <= QCOLS + 1; c++) { const x = 960 - c * 112; g.beginPath(); g.moveTo(x, 74); g.lineTo(x, 1326); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // title column
  g.font = '700 64px SER'; g.fillStyle = '#9C2B1E'; '天工开物·水利'.split('').forEach((ch, i) => g.fillText(ch, 904, 170 + i * 92));
  g.font = '700 96px SER';
  for (let i = 0; i < QUOTE.length; i++) {
    const c = Math.floor(i / QPER), j = i % QPER; const x = 960 - 112 - c * 112 - 56 + 0, y = 160 + j * 142;
    const a = clamp(reveal * QUOTE.length - i); if (a <= 0) continue;
    const isHL = hl > 0 && (i === 5 || i === 6);
    g.globalAlpha = a; g.fillStyle = isHL ? '#C8321E' : '#2A1D14'; g.fillText(QUOTE[i], x, y);
    if (isHL) { g.globalAlpha = hl; g.strokeStyle = '#C8321E'; g.lineWidth = 8; g.beginPath(); g.ellipse(x, y + 71, 70, 150, 0, 0, Math.PI * 2); g.stroke(); }
    g.globalAlpha = 1;
  }
  // seal
  g.fillStyle = '#B5291C'; g.fillRect(110, 1120, 150, 150); g.fillStyle = '#EAD7AE'; g.font = '700 58px SER'; g.fillText('宋应', 185, 1162); g.fillText('星印', 185, 1232);
  pageTex.needsUpdate = true;
}
let lastPage = '';

// ================= wheel kinematics =================
const DT = 1 / 240; const OM = []; const TH = [0];
function omega(t) {
  if (t < 30.2) return 0.55;
  if (t < 31.85) return lerp(0.55, 0.95, s5((t - 30.2) / 0.9));
  if (t < 41.9) return 0.6;
  if (t < 45.6) return t < 43.75 ? 0.6 : 0.6 * (1 - s5((t - 43.75) / 0.55));
  return 0.55 * s5((t - 45.7) / 0.8);
}
for (let k = 1; k < Math.ceil(TL.duration / DT) + 10; k++) TH.push(TH[k - 1] + omega((k - 0.5) * DT) * DT);
const HERO = [[31.85, -175], [33.9, -128], [35.3, -86], [36.74, -8], [38.06, 86], [39.25, 110], [40.32, 122], [41.9, 150]];
function thetaAt(t) {
  if (t >= 31.85 && t < 41.9) { let i = 0; while (i < HERO.length - 2 && t > HERO[i + 1][0]) i++; const [t0, a0] = HERO[i], [t1, a1] = HERO[i + 1]; const u = (t - t0) / (t1 - t0); const e = i === 0 ? u : (i === HERO.length - 2 ? u : u); return (a0 + (a1 - a0) * e) * Math.PI / 180; }
  const k = clamp(t / DT, 0, TH.length - 1); const k0 = Math.floor(k); return lerp(TH[k0], TH[Math.min(k0 + 1, TH.length - 1)], k - k0);
}
const wrapA = a => { a = a % (Math.PI * 2); if (a < -Math.PI) a += Math.PI * 2; if (a > Math.PI) a -= Math.PI * 2; return a; };
const DEG = Math.PI / 180;
function fillOf(al) { // al: world angle of tube base (rad, -pi..pi)
  const d = al / DEG;
  if (d >= -112 && d < -68) return s5((d + 112) / 44);
  if (d >= -68 && d < 105) return 1;
  if (d >= 105 && d < 140) return 1 - s5((d - 105) / 35);
  return 0;
}
function mouthWorld(tb, th, out) { // tube mouth in RIV coordinates for wheel angle th
  const a = tb.a + th, b = a + DELTA; const base = V3(Math.cos(a) * (R + 0.04), Math.sin(a) * (R + 0.04) + CY, 0.02);
  const d = V3(Math.cos(b) * Math.cos(TAU), Math.sin(b) * Math.cos(TAU), Math.sin(TAU)); return out ? base.addScaledVector(d, TL_) : base;
}
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3();
function setWheel(t, opts = {}) {
  const th = thetaAt(t); wheel.rotation.z = th;
  for (const W of [W2, W3]) W.children[0].rotation.z = th * 0.97 + (W === W2 ? 0.3 : 0.7);
  tubes.forEach(tb => { const f = fillOf(wrapA(tb.a + th)); tb.wtr.visible = f > 0.02; tb.wtr.scale.y = Math.max(0.001, f * TL_ * 0.82); tb.wtr.position.y = 0.03 + f * TL_ * 0.41; tb.body.material = opts.xray ? glassBamboo : MC.bamboo; });
  // droplets: pour from tubes at top
  let n = 0; const run = opts.drops ?? 1;
  if (run > 0) {
    tubes.forEach((tb, i) => {
      for (let j = 0; j < 14; j++) {
        if (n >= NDROP) return;
        const ph = ((t * 2.4 + j / 14 + i * 0.37) % 1); const age = ph * 0.5; const te = t - age; const th2 = thetaAt(te); const al = wrapA(tb.a + th2) / DEG;
        if (al < 104 || al > 142) continue;
        const p = mouthWorld(tb, th2, true); p.x += (rng(i * 31 + j)() - 0.5) * 0.08; p.z += 0.05 + age * 0.5; p.y -= 4.9 * age * age;
        if (p.y < TY - 0.16) continue;
        s4.setScalar(run * (0.8 + 0.5 * Math.sin(j * 7.1))); m4.compose(p, q4, s4); dropIM.setMatrixAt(n++, m4);
      }
    });
  }
  dropIM.count = n;
  // splash where paddles enter water (around angle -120..-100)
  let sn = 0; if (run > 0) for (let k = 0; k < 36; k++) { const r = rng(k + 3); const ph = (t * 1.6 + r()) % 1; const x = -2.0 + r() * 1.0, z = (r() - 0.5) * 0.6; const v = 1.2 + r(); const y = v * ph * 0.6 - 4.9 * (ph * 0.6) ** 2; if (y < 0) continue; s4.setScalar(run * 0.6); m4.compose(V3(x + ph * 0.4, y, z), q4, s4); splashIM.setMatrixAt(sn++, m4); } splashIM.count = sn;
  dropIM.instanceMatrix.needsUpdate = true; splashIM.instanceMatrix.needsUpdate = true;
}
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
// ---------------- headlines ----------------
const HL = [
  [2.8, 4.62, '<div class="mid">没电 · 没人推</div>', 260],
  [4.67, 6.55, '<div class="sm">水却往</div><div class="big o">高处走</div>', 220],
  [7.53, 9.2, '<div class="sm">1个人 · 踩1整天</div>', 260],
  [9.25, 10.6, '<div class="big r">5亩</div>', 230],
  [10.66, 11.7, '<div class="mid">筒车 · 昼夜不停</div>', 260],
  [11.73, 13.2, '<div class="big b">100亩</div><div class="sm">≈ 20个人的活</div>', 210],
  [13.24, 14.55, '<div class="big o">筒车</div>', 210],
  [14.6, 17.9, '<div class="sm">一千多年前</div><div class="mid">就在河边转</div>', 220],
  [17.96, 20.1, '<div class="mid">拆开看</div>', 260],
  [23.9, 27.8, '<div class="sm">第一步</div><div class="mid">筑坝 · 逼水</div>', 220],
  [27.88, 31.8, '<div class="sm">水越急</div><div class="mid o">转得越有力</div>', 220],
  [31.9, 35.25, '<div class="sm">秘密在</div><div class="mid o">竹筒的角度</div>', 220],
  [35.3, 36.7, '<div class="sm">在水里</div><div class="mid b">① 勺子 · 舀</div>', 220],
  [36.74, 38.02, '<div class="sm">往上走</div><div class="mid b">② 杯子 · 装</div>', 220],
  [38.06, 41.9, '<div class="sm">转到顶</div><div class="mid o">③ 自己翻 · 倒</div>', 220],
  [41.97, 45.6, '<div class="sm">不用水时</div><div class="mid">插木栓 · 停</div>', 220],
  [45.65, 48.0, '<div class="sm">水推着轮</div><div class="mid o">轮送着水</div>', 220],
  [48.06, 52.55, '<div class="sm">下集预告</div><div class="mid o">一个木箱子</div><div class="mid">吹出熔铁的火？</div>', 190],
  [52.6, 99, '<div class="sm">关注我</div><div class="mid o">看更多古人的巧思</div>', 230],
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
// ---------------- scene control ----------------
const CUTS = [0, 6.6, 13.2, 17.93, 23.85, 31.85, 41.9, 45.6];
const flashEl = document.getElementById('flash'); const badgeEl = document.getElementById('badge');
const hemi = scene.children.find(o => o.isHemisphereLight);
const KEEP = new Set([WHEEL, SUP, TROUGH, PIN, dropIM, splashIM, ...ENDING]);
const ENV = RIV.children.filter(o => !KEEP.has(o));
const heroMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#FFB040'), roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false, emissive: new THREE.Color('#A04800') });
tubes.forEach(tb => { tb.g.userData.p0 = tb.g.position.clone(); });
function setLights(mode) {
  if (mode === 'sunset') { scene.background = BG_SUNSET; key.color.set('#FFB070'); key.intensity = 2.6; hemi.color.set('#FFD9B0'); hemi.groundColor.set('#8A5A3A'); hemi.intensity = 1.0; fill.intensity = 0.35; }
  else { scene.background = mode === 'studio' ? BG_STUDIO : BG_DAY; key.color.set('#FFE6C4'); key.intensity = 2.3; hemi.color.set('#FFF1DC'); hemi.groundColor.set('#9C7B5E'); hemi.intensity = 1.25; fill.intensity = 0.6; }
}
function flowPhase(t) { return 0.12 * t + 0.3 * Math.max(0, Math.min(t, 41.9) - 27.88); }
function chanOn(t) { if (t < 41.9) return 1; if (t < 45.6) return 1 - s5((t - 43.9) / 1.0); return s5((t - 46.4) / 0.8); }

const WARP = await (await fetch('warp.json')).json();
function warp(x) { for (let i = 0; i < WARP.length - 1; i++) { const [a0, b0] = WARP[i], [a1, b1] = WARP[i + 1]; if (x <= a1) return b0 + (b1 - b0) * clamp((x - a0) / (a1 - a0)); } return WARP[WARP.length - 1][1] + (x - WARP[WARP.length - 1][0]); }
function apply(tn) {
  const t = warp(tn);
  ai = ti = pi = 0;
  let seg = 0; for (let i = 0; i < CUTS.length; i++) if (t >= CUTS[i]) seg = i;
  const ts = t - CUTS[seg];
  RIV.visible = PPL.visible = BOOK.visible = false;
  // reset river-world defaults
  ENV.forEach(o => o.visible = true); SUP.visible = true; WEIR.visible = true; ENDING.forEach(o => o.visible = false); PIN.visible = false; SUP.position.set(0, 0, 0); TROUGH.position.set(0, 0, 0);
  P_TUBE.position.set(0, 0, 0); P_PAD.position.set(0, 0, 0); tubes.forEach(tb => tb.g.position.copy(tb.g.userData.p0));
  waterM.opacity = 0.86; setLights('day');
  riverTex.offset.x = -flowPhase(t); chanTex.offset.y = t * 0.9;
  const co = chanOn(t); chanWater.visible = boxWater.visible = outflow.visible = co > 0.05;
  // weir: built from 24.7
  weirStones.forEach(st => { const k = s5((t - 24.7 - st.userData.d * 0.9) / 0.45); st.position.y = st.userData.y0 - 1.7 * (1 - k); st.visible = k > 0.001; });

  if (seg === 1) {
    PPL.visible = true; shadowAt(V3(60, 0, 0), 7);
    const k0 = s5((t - 9.25) / 1.1); tileMats[0].color.set('#C9B58A').lerp(new THREE.Color('#8FC2BE'), k0);
    tiles.forEach((tl, i) => { const k = i === 0 ? 1 : easeOutBack(clamp((t - 10.75 - i * 0.055) / 0.3)); const s = Math.max(0.001, k); tl.scale.set(s, s, s); tl.userData.seeds.visible = i === 0 ? true : k > 0.05; tl.userData.seeds.scale.set(1, i === 0 ? 1 : s, 1); if (i > 0) tileMats[i].color.set('#8FC2BE');
      const f = folks[i]; const fk = i === 0 ? 1 : easeOutBack(clamp((t - 11.75 - i * 0.04) / 0.28)); f.scale.setScalar(Math.max(0.001, fk)); f.position.y = 0.12 + (i === 0 ? 0.07 * Math.abs(Math.sin(t * 6)) : 0); });
    treadle.visible = true;
    const pull = s5((t - 10.7) / 1.4);
    const c = V3(lerp(57.3, 60, pull), lerp(0.4, 0, pull), lerp(-3.0, -0.2, pull));
    orbit(c, lerp(6.5, 17.5, pull), lerp(0.55, 0.35, pull), lerp(0.45, 0.95, pull), 32, c);
    // label on tile 0
    if (t > 9.25) { const p = project(V3(57.375, 0.2, -3.5)); label([p[0], p[1] + 20], '5亩', win(t, 9.3, 11.4, 0.2, 0.3), 60, '#FFC940'); }
  } else {
    RIV.visible = true;
    let drops = 1, xr = false;
    if (seg === 2) {
      const k = s5(ts / 4.73); const c = V3(0.2, 1.9, 0); orbit(c, lerp(19, 14.5, k), lerp(0.15, 0.5, k), lerp(0.04, 0.12, k), 32, c); shadowAt(V3(0, 1.5, 0), 6);
    } else if (seg === 0) {
      const pull = s5((t - 0.5) / 2.9); const c = V3(lerp(-1.1, 0.2, pull), lerp(TY - 0.1, 1.7, pull), lerp(0.5, 0, pull));
      orbit(c, lerp(4.2, 17.5, pull), lerp(0.7, 0.5, pull) + 0.03 * t, lerp(0.3, 0.16, pull), 32, c); shadowAt(V3(0, 1.5, 0), 6);
    } else if (seg === 3) {
      setLights('studio'); ENV.forEach(o => o.visible = false); drops = 0; chanWater.visible = boxWater.visible = false;
      const e = s5((t - 18.1) / 1.0) * (1 - s5((t - 23.0) / 0.8));
      P_TUBE.position.z = 1.5 * e; P_PAD.position.z = -1.35 * e; tubes.forEach(tb => tb.g.position.copy(tb.g.userData.p0).multiplyScalar(1 + 0.22 * e)); TROUGH.position.set(0.9 * e, 0.5 * e, 1.6 * e); SUP.position.y = -1.3 * e;
      orbit(V3(0, 1.8, 0.3), 19.5, 0.75 - 0.25 * s5(ts / 6), 0.22, 32, V3(0, 1.8, 0.3)); shadowAt(V3(0, 1.5, 0), 7);
      const l1 = win(t, 20.19, 23.0, 0.2, 0.3), l2 = win(t, 21.15, 23.0, 0.2, 0.3), l3 = win(t, 22.16, 23.0, 0.2, 0.3);
      if (l1 > 0) { const p = project(worldOf(WHEEL, 0, 0, 0)); label([p[0], p[1] + 20], '大木轮', l1, 60, '#FFC940'); }
      if (l2 > 0) { const p = project(worldOf(tubes[3].g, 0, TL_, 0)); label([p[0] + 40, p[1] - 30], '竹筒', l2, 60, '#A8E66A'); }
      if (l3 > 0) { const p = project(worldOf(TROUGH, -1.1, TY + 0.1, 0.42)); label([p[0] - 30, p[1] - 40], '木槽', l3, 60, '#FFC940'); }
    } else if (seg === 4) {
      const k = s5((t - 27.6) / 2.4); const c = V3(lerp(-3.2, -0.2, k), lerp(0.4, 1.4, k), 0);
      orbit(c, lerp(19.5, 15, k), lerp(0.95, 0.62, k), lerp(0.62, 0.32, k), 32, c); shadowAt(V3(-2, 0.5, 0), 8);
      const fa = win(t, 27.9, 31.8, 0.25, 0.3);
      if (fa > 0) { for (const s of [-1, 0, 1]) { const p0 = project(V3(-8.5, 0.05, s * 1.3)), p1 = project(V3(-3.4, 0.05, s * 0.35)); arrow(p0, p1, 34, '#4FC3E8', fa * s5((t - 27.9 - Math.abs(s) * 0.1) / 0.3)); } }
      const pa = win(t, 29.0, 31.8, 0.25, 0.3);
      if (pa > 0) { const p0 = project(V3(-1.7, -0.25, 0.4)), p1 = project(V3(-0.1, -0.55, 0.4)); arrow(p0, p1, 44, '#FF5148', pa); label([p1[0] + 30, p1[1] + 80], '冲叶板', pa, 48); }
      const ra = win(t, 30.2, 31.8, 0.2, 0.3); if (ra > 0) { const cc = V3(0, CY, 0.3); const pts = []; for (let i = 0; i <= 16; i++) { const a = -0.3 + i / 16 * 1.6 + (t - 30.2) * 1.5; pts.push(project(V3(Math.cos(a) * 1.2, CY + Math.sin(a) * 1.2, 0.35))); } poly(pts, ra, '#FF8A2A', 14); }
    } else if (seg === 5) {
      xr = true; waterM.opacity = 0.55;
      const th = thetaAt(t); const hm = worldOf(tubes[0].g, 0, TL_ * 0.5, 0); SUP.visible = false; xr = false;
      const intro = 1 - s5((t - 32.0) / 1.5); const c = hm.clone().lerp(V3(0.3, CY, 0), 0.6 * intro);
      { const cp = c.clone().add(V3(1.0 + 2.0 * intro, 0.35 + 0.6 * intro, 4.6 + 5.0 * intro)); cp.y = Math.max(cp.y, 0.9); camLook(cp, c, 34); } WEIR.visible = false; shadowAt(V3(0, 1.8, 0), 5);
      const hb = tubes[0];
      const aa = win(t, 33.9, 35.25, 0.2, 0.2);
      if (aa > 0) { const b = worldOf(hb.g, 0, 0, 0), m = worldOf(hb.g, 0, TL_, 0), cc = worldOf(WHEEL, 0, 0, 0.0); const ext = b.clone().sub(cc).normalize().multiplyScalar(0.8).add(b);
        poly([project(cc), project(ext)], aa * 0.9, '#FFFFFF', 7); poly([project(b), project(m)], aa, '#FF8A2A', 14); label([project(m)[0] + 70, project(m)[1]], '斜绑', aa, 50, '#FFC940'); }
    } else if (seg === 6) {
      PIN.visible = true; const pk = s5((t - 42.95) / 0.8); PIN.position.set(-1.45, CY - 0.55, lerp(-2.4, 0.05, pk)); pinGlow.material.opacity = 0.5 * win(t, 42.95, 45.0, 0.2, 0.4) * (0.7 + 0.3 * Math.sin(t * 10));
      drops = 1 - s5((t - 43.85) / 0.7);
      const c = V3(-1.1, CY - 0.3, -0.5); orbit(c, 7.6 - 0.6 * s5(ts / 3.7), -2.2, 0.28, 32, c); shadowAt(V3(-1, 1.5, 0), 5);
      if (t > 43.75 && t < 44.5) camera.position.x += 0.04 * Math.sin(t * 60) * Math.exp(-(t - 43.75) * 6);
    } else if (seg === 7) {
      setLights('sunset'); ENDING.forEach(o => o.visible = true); drops = s5((t - 46.2) / 0.8);
      const k = s5(ts / 9.9); const c = V3(lerp(0.5, 7.5, k), lerp(1.8, 1.4, k), 0);
      orbit(c, lerp(15, 30, k), lerp(0.55, 0.42, k), lerp(0.14, 0.3, k), 32, c); shadowAt(V3(6, 1.5, 0), 14);
    }
    setWheel(t, { xray: xr, drops });
    if (seg === 5) tubes[0].body.material = heroMat;
  }
  badgeEl.style.opacity = (win(t, 0.15, 3.5, 0.25, 0.25) + sstep(52.6, 53.0, t)).toFixed(3);
  let f = 0; for (let i = 1; i < CUTS.length; i++) { const a = t - CUTS[i]; if (a >= 0 && a < 0.18) f = Math.max(f, (1 - a / 0.18) * 0.7); }
  const end = sstep(TL.duration - 0.5, TL.duration, tn); flashEl.style.background = end > 0 ? '#2A1D14' : '#FFF8EC'; flashEl.style.opacity = Math.max(f, end).toFixed(3);
  for (let k = ai; k < ARW.length; k++) ARW[k].setAttribute('opacity', 0); for (let k = ti; k < TXT.length; k++) TXT[k].setAttribute('opacity', 0); for (let k = pi; k < PL.length; k++) PL[k].setAttribute('opacity', 0);
  headlines(t); captions(tn);
}
window.seekTo = async (t) => { apply(t); scene.updateMatrixWorld(true); apply(t); renderer.render(scene, camera); renderer.getContext().finish(); return true; };
window.__duration = TL.duration;
await document.fonts.load('700 60px SER'); await document.fonts.ready;
drawPage(0, 0);
window.__ready = true;
