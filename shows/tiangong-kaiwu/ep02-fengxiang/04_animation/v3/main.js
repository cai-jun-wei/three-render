import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1080, H = 1920; const QP = new URLSearchParams(location.search); const SHOT = 0;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(11);
await document.fonts.load('900 60px NSC');

const canvas = document.getElementById('c');
const PV = QP.get('pv') === '1'; const RSC = PV ? 0.5 : 1;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * RSC, H * RSC, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 100);

// ---------- backdrop ----------
{ const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 0, 960); lg.addColorStop(0, '#5A3E2B'); lg.addColorStop(0.45, '#7A563C'); lg.addColorStop(1, '#4A3324'); g.fillStyle = lg; g.fillRect(0, 0, 540, 960);
  const rg = g.createRadialGradient(270, 430, 20, 270, 430, 520); rg.addColorStop(0, 'rgba(255,190,120,0.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 540, 960);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }

// ---------- procedural wood ----------
function woodCanvas(seed, base, dark, w = 1024, h = 256, rings = false) {
  const r = rng(seed); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const n = 90;
  for (let i = 0; i < n; i++) { const y0 = r() * h, amp = 2 + r() * 10, fr = 0.002 + r() * 0.01, ph = r() * 9, lw = 0.6 + r() * 2.6, a = 0.06 + r() * 0.22;
    g.strokeStyle = `rgba(${dark},${a})`; g.lineWidth = lw; g.beginPath();
    for (let x = 0; x <= w; x += 6) { const y = y0 + amp * Math.sin(x * fr + ph) + 3 * Math.sin(x * fr * 3.7 + ph * 2); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  // knots
  for (let k = 0; k < 2; k++) { if (r() < 0.5) continue; const kx = r() * w, ky = r() * h; for (let j = 8; j > 0; j--) { g.strokeStyle = `rgba(${dark},${0.08 + 0.03 * j})`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(kx, ky, j * 5, j * 2.2, 0, 0, Math.PI * 2); g.stroke(); } }
  // pores / speckle
  const id = g.getImageData(0, 0, w, h); for (let i = 0; i < id.data.length; i += 4) { const v = (r() - 0.5) * 18; id.data[i] += v; id.data[i + 1] += v; id.data[i + 2] += v * 0.8; } g.putImageData(id, 0, 0);
  // wear: lighter edges
  const eg = g.createLinearGradient(0, 0, 0, h); eg.addColorStop(0, 'rgba(255,230,190,0.10)'); eg.addColorStop(0.08, 'rgba(255,230,190,0)'); eg.addColorStop(0.92, 'rgba(0,0,0,0)'); eg.addColorStop(1, 'rgba(40,20,5,0.18)'); g.fillStyle = eg; g.fillRect(0, 0, w, h);
  return c;
}
const woodSets = [];
for (let i = 0; i < 6; i++) { const base = ['#B9834F', '#C08A55', '#A8743F', '#B57C46', '#C69560', '#AD7944'][i];
  const c = woodCanvas(100 + i, base, '70,38,14'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  const b = new THREE.CanvasTexture(c); b.wrapS = b.wrapT = THREE.RepeatWrapping; woodSets.push([t, b]); }
function woodMat(i, rough = 0.72, tint) { const [t, b] = woodSets[i % woodSets.length]; const m = new THREE.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 1.2, roughness: rough, metalness: 0 }); if (tint) m.color.set(tint); return m; }
// box with grain running along its longest axis
function board(w, h, d, mi, parent, x, y, z, r = 0.008) {
  const g = new RoundedBoxGeometry(w, h, d, 2, r);
  // re-map uvs by world position so grain follows the long axis
  const pos = g.attributes.position, uv = g.attributes.uv, nor = g.attributes.normal; const long = w >= h && w >= d ? 0 : (h >= d ? 1 : 2);
  const off = R() * 5;
  for (let k = 0; k < pos.count; k++) { const p = [pos.getX(k), pos.getY(k), pos.getZ(k)]; const n = [Math.abs(nor.getX(k)), Math.abs(nor.getY(k)), Math.abs(nor.getZ(k))];
    const ax = n[0] > 0.6 ? 0 : (n[1] > 0.6 ? 1 : 2); const others = [0, 1, 2].filter(a => a !== ax); let u, v;
    if (ax === long) { u = p[others[0]] * 1.2; v = p[others[1]] * 1.2; } else { const o = others.find(a => a !== long); u = p[long] * 0.38 + off; v = p[o] * 1.6 + off; }
    uv.setXY(k, u, v); }
  const m = new THREE.Mesh(g, woodMat(mi)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
const iron = new THREE.MeshStandardMaterial({ color: '#3A3632', roughness: 0.55, metalness: 0.65 });
const ironRust = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#3B3430'; g.fillRect(0, 0, 256, 256); const r = rng(7); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${120 + r() * 60},${60 + r() * 30},${30},${r() * 0.25})`; g.beginPath(); g.arc(r() * 256, r() * 256, r() * 5, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, metalness: 0.45 }); })();
const leather = new THREE.MeshStandardMaterial({ color: '#4A2C1A', roughness: 0.6 });
const sectionMat = new THREE.MeshStandardMaterial({ color: '#E8C9A0', roughness: 0.9 });
const sectionEdge = new THREE.MeshStandardMaterial({ color: '#D2643A', roughness: 0.8 });
const add = (geo, mat, p, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const nail = (p, x, y, z, ax) => { const g = new THREE.CylinderGeometry(0.018, 0.022, 0.012, 10); const m = add(g, iron, p, x, y, z); if (ax === 'z') m.rotation.x = Math.PI / 2; if (ax === 'x') m.rotation.z = Math.PI / 2; return m; };

// ---------- floor ----------
const FLOOR = grp(scene);
for (let i = -14; i <= 14; i++) board(18, 0.08, 0.6, i + 30, FLOOR, 0, -0.04, i * 0.61, 0.01);

// ---------- bellows ----------
const BX0 = -1.4, BX1 = 1.4, BY0 = 1.0, BY1 = 2.3, BZ = 0.55, T = 0.07; const PX = 0;
const B = grp(scene);
// legs + stretchers
for (const x of [-1.2, 1.2]) for (const z of [-0.4, 0.4]) board(0.12, 0.5, 0.12, 3, B, x, 0.25, z, 0.015);
// bottom planks (2) under chambers
board(L(), T, BZ + 0.0, 0, B, 0, BY0 - T / 2, -BZ / 2 - 0.004); board(L(), T, BZ + 0.0, 1, B, 0, BY0 - T / 2, BZ / 2 + 0.004);
function L() { return BX1 - BX0 + 2 * T; }
// back wall 3 planks
for (let k = 0; k < 3; k++) { const h = (BY1 - BY0) / 3; board(L(), h - 0.006, T, k + 2, B, 0, BY0 + h * (k + 0.5), -BZ - T / 2); }
// top 2 planks (shot 1: shown cut away by section; shot 3 keeps top)
const TOP = grp(B); board(L(), T, BZ + 0.04, 4, TOP, 0, BY1 + T / 2, -BZ / 2 + 0.02); board(L(), T, BZ + 0.04, 5, TOP, 0, BY1 + T / 2, BZ / 2 + 0.02);
// front wall: only lower sill + cut section caps
board(L(), 0.16, T, 1, B, 0, BY0 + 0.08, BZ + T / 2);
add(new THREE.BoxGeometry(L(), 0.006, T + 0.002), sectionMat, B, 0, BY0 + 0.163, BZ + T / 2);
const FRONT = grp(B); const FRONTM = [];
{ const h = (BY1 - BY0 - 0.16) / 3; for (let k = 0; k < 3; k++) { const m = board(L(), h - 0.006, T, k + 1, FRONT, 0, BY0 + 0.16 + h * (k + 0.5), BZ + T / 2); m.material = m.material.clone(); m.material.transparent = true; FRONTM.push(m); }
  for (const x of [-1.0, 0, 1.0]) for (const y of [BY0 + 0.3, BY1 - 0.1]) { const n = nail(FRONT, x, y, BZ + T + 0.004, 'z'); } }
// end plates (vertical planks) with door opening
const DOOR_Y = 1.32, DOOR_H = 0.36, DOOR_W = 0.44;
function endPlate(x, side) { const g = grp(B, x, 0, 0);
  const zs = [-0.37, 0, 0.37]; zs.forEach((z, i) => { const w = 0.366; if (i === 1) { // middle plank split around opening
      board(T, DOOR_Y - DOOR_H / 2 - BY0 + 0.07, w, 2, g, 0, (BY0 - 0.07 + DOOR_Y - DOOR_H / 2) / 2, z);
      board(T, BY1 + 0.07 - (DOOR_Y + DOOR_H / 2), w, 3, g, 0, (BY1 + 0.07 + DOOR_Y + DOOR_H / 2) / 2, z);
    } else board(T, BY1 - BY0 + 0.14, w, i + 4, g, 0, (BY0 + BY1) / 2, z); });
  // iron corner straps + nails
  for (const y of [BY0 + 0.05, BY1 - 0.05]) { add(new THREE.BoxGeometry(0.012, 0.08, 0.5), ironRust, g, side * (T / 2 + 0.006), y, -0.32); add(new THREE.BoxGeometry(0.012, 0.08, 0.5), ironRust, g, side * (T / 2 + 0.006), y, 0.32);
    for (const z of [-0.5, -0.2, 0.2, 0.5]) nail(g, side * (T / 2 + 0.014), y, z, 'x'); }
  return g; }
endPlate(BX0 - T / 2, -1); endPlate(BX1 + T / 2, 1);
// inlet doors (hinged at top with leather strap)
function door(x, sgn, ang) { const h = grp(B, x + sgn * 0.045, DOOR_Y + DOOR_H / 2 + 0.03, 0); const d = board(0.035, DOOR_H + 0.08, DOOR_W + 0.08, 0, h, 0, -(DOOR_H + 0.08) / 2, 0, 0.006);
  add(new THREE.BoxGeometry(0.05, 0.12, 0.1), leather, h, -sgn * 0.0, -0.02, -0.12); add(new THREE.BoxGeometry(0.05, 0.12, 0.1), leather, h, 0, -0.02, 0.12);
  nail(h, sgn * 0.03, -0.05, -0.12, 'x'); nail(h, sgn * 0.03, -0.05, 0.12, 'x'); h.rotation.z = sgn * ang; return h; }
const doorL = door(BX0, 1, 0), doorR = door(BX1, -1, 0);
// piston
const P = grp(B, PX, 0, 0);
board(0.1, BY1 - BY0 - 0.06, 2 * BZ - 0.06, 5, P, 0, (BY0 + BY1) / 2, 0, 0.012);
// cross battens on piston
board(0.04, 0.08, 2 * BZ - 0.2, 2, P, 0.07, BY1 - 0.25, 0, 0.01); board(0.04, 0.08, 2 * BZ - 0.2, 2, P, 0.07, BY0 + 0.25, 0, 0.01);
const ROD_Y = 1.85;
{ const rod = new THREE.CylinderGeometry(0.045, 0.045, 2.6, 24).rotateZ(Math.PI / 2); const m = add(rod, woodMat(3, 0.35), P, 1.3, ROD_Y, 0); }
// handle wrapped in cloth
{ const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#6E4A2E'; g.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 10) { g.fillStyle = 'rgba(255,230,200,0.12)'; g.fillRect(0, y, 64, 3); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const hg = grp(P, 2.62, ROD_Y, 0); add(new THREE.CylinderGeometry(0.065, 0.065, 0.7, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), hg); add(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 24).rotateX(Math.PI / 2), iron, hg, 0, 0, 0.38); add(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 24).rotateX(Math.PI / 2), iron, hg, 0, 0, -0.38); }
// feathers
let FE;
function featherGeo(len, wid) { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(wid * 0.9, len * 0.2, wid * 0.8, len * 0.75, 0.0, len); s.bezierCurveTo(-wid * 0.5, len * 0.7, -wid * 0.6, len * 0.25, 0, 0); const g = new THREE.ShapeGeometry(s, 10);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); p.setZ(i, -0.25 * (y / len) ** 2 * len + 0.03 * Math.abs(x) / wid); } g.computeVertexNormals(); return g; }
const featherTex = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d'); const lg = g.createLinearGradient(0, 0, 0, 256); lg.addColorStop(0, '#E9DCC6'); lg.addColorStop(0.5, '#F7F1E6'); lg.addColorStop(1, '#D6C0A0'); g.fillStyle = lg; g.fillRect(0, 0, 128, 256); g.strokeStyle = 'rgba(150,120,90,0.10)'; g.lineWidth = 1; for (let y = -128; y < 256; y += 5) { g.beginPath(); g.moveTo(64, y + 60); g.lineTo(0, y); g.moveTo(64, y + 60); g.lineTo(128, y); g.stroke(); } g.strokeStyle = 'rgba(160,130,100,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 256); g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
{ const fm = new THREE.MeshStandardMaterial({ map: featherTex, side: THREE.DoubleSide, roughness: 0.75 });
  const fg = featherGeo(0.24, 0.1); fg.computeBoundingBox(); { const p = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.2 + 0.5, p.getY(i) / 0.24); }
  FE = grp(P); const r = rng(3);
  const place = (pos, outward, along) => { const f = new THREE.Mesh(fg, fm); f.castShadow = true; f.receiveShadow = true; const q = new THREE.Quaternion();
      const yAxis = outward.clone().multiplyScalar(0.55).add(V3(1, 0, 0)).normalize(); const zAxis = new THREE.Vector3().crossVectors(along, yAxis).normalize(); const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis);
      f.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis)); f.rotateY((r() - 0.5) * 0.15); f.position.copy(pos); FE.add(f);
      };
  const W2 = BZ - 0.04, H0 = BY0 + 0.04, H1 = BY1 - 0.04;
  for (let k = 0; k <= 13; k++) { const z = -W2 + k / 13 * 2 * W2; place(V3(0.05, H1 - 0.05, z), V3(0, 1, 0), V3(0, 0, 1)); place(V3(0.05, H0 + 0.05, z), V3(0, -1, 0), V3(0, 0, 1)); }
  for (let k = 0; k <= 12; k++) { const y = H0 + k / 12 * (H1 - H0); place(V3(0.05, y, W2 - 0.05), V3(0, 0, 1), V3(0, 1, 0)); place(V3(0.05, y, -W2 + 0.05), V3(0, 0, -1), V3(0, 1, 0)); }
}
// duct under box: bottom, back, top=box bottom; front cut
const DY0 = 0.55, DY1 = BY0 - T, DZ = 0.26;
board(L(), 0.06, 2 * DZ + 0.12, 2, B, 0, DY0 - 0.03, 0); board(L(), DY1 - DY0, 0.06, 3, B, 0, (DY0 + DY1) / 2, -DZ - 0.03);
board(L(), 0.05, 0.06, 4, B, 0, DY0 + 0.025, DZ + 0.03); add(new THREE.BoxGeometry(L(), 0.006, 0.062), sectionMat, B, 0, DY0 + 0.052, DZ + 0.03);
for (const sx of [-1, 1]) board(0.06, DY1 - DY0, 2 * DZ + 0.06, 1, B, sx * (L() / 2 - 0.03), (DY0 + DY1) / 2, 0);
// ports: openings in box bottom drawn as dark slots
for (const sx of [-1.2, 1.2]) add(new THREE.BoxGeometry(0.2, T + 0.01, 0.4), new THREE.MeshStandardMaterial({ color: '#1E140D', roughness: 1 }), B, sx, BY0 - T / 2, 0.02);
// flap
const FLAP = grp(B, 0, DY1 - 0.01, 0); board(0.04, DY1 - DY0 - 0.03, 2 * DZ - 0.04, 0, FLAP, 0, -(DY1 - DY0 - 0.03) / 2, 0, 0.006); add(new THREE.CylinderGeometry(0.018, 0.018, 2 * DZ + 0.06, 12).rotateX(Math.PI / 2), iron, FLAP);
// stops for flap
for (const sx of [-1, 1]) board(0.04, 0.06, 2 * DZ, 3, B, sx * 0.17, DY0 + 0.03, 0, 0.005);
// outlet nozzle (iron, tapered) through duct bottom
const NOZ = grp(B, 0, 0, 0);
add(new THREE.CylinderGeometry(0.12, 0.13, 0.1, 28), ironRust, NOZ, 0, DY0 - 0.08, 0);
add(new THREE.CylinderGeometry(0.1, 0.1, DY0 - 0.36, 28), ironRust, NOZ, 0, (DY0 - 0.1 + 0.26) / 2, 0);
add(new THREE.SphereGeometry(0.1, 24, 16), ironRust, NOZ, 0, 0.26, 0);
add(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 28).rotateZ(Math.PI / 2), ironRust, NOZ, -0.6, 0.26, 0);
add(new THREE.CylinderGeometry(0.1, 0.06, 0.5, 28).rotateZ(-Math.PI / 2), ironRust, NOZ, -1.45, 0.26, 0);
add(new THREE.TorusGeometry(0.105, 0.015, 8, 28).rotateY(Math.PI / 2), iron, NOZ, -0.6, 0.26, 0);

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0xFFE3C2, 0x5A4030, 0.9));
const key = new THREE.DirectionalLight(0xFFD7A8, 3.2); key.position.set(-4, 7, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 25 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 4; scene.add(key);
const rim = new THREE.DirectionalLight(0xA8C8FF, 1.4); rim.position.set(5, 4, -6); scene.add(rim);
const inner = new THREE.PointLight(0xFFB070, 2.5, 4, 2); inner.position.set(0, 1.7, 0.2); scene.add(inner);
const fl = new THREE.PointLight(0xFF8A3A, 1.2, 3, 2); fl.position.set(0, 0.0, 0.5); scene.add(fl);
const dl = new THREE.PointLight(0xFFC890, 0.9, 3, 2); dl.position.set(0, 0.6, 1.3); scene.add(dl);
const cl = new THREE.PointLight(0xFFC890, 1.8, 3, 2); cl.position.set(-0.8, 1.6, 0.9); scene.add(cl);

const lowFill = new THREE.DirectionalLight(0xFFD6B0, 0.6); lowFill.position.set(1, 0.6, 6); scene.add(lowFill);
const TL = await (await fetch('timeline.json')).json();
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const s5 = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const easeOutBack = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const win = (t, a, b, fi = 0.2, fo = 0.2) => sstep(a, a + fi, t) * (1 - sstep(b - fo, b, t));


// ================== EP02 v3: clarity-first ==================
// ---------- piston ----------
const KEYS = [[0, 0.9], [0.12, 0.9], [0.95, -0.9], [1.5, -0.9], [2.35, 0.15], [10.3, 0.15], [14.9, -0.9], [15.4, -0.9], [20.6, 0.9],
  [23.6, 0.9], [27.0, -0.05], [28.4, -0.05], [29.3, -0.9], [29.45, -0.9], [30.5, 0.6]];
{ // accelerating strokes at the stove, 31.3 -> 34.6
  let t = 31.3, d = 1.0, x = 0.6; const end = 34.6;
  while (t < end) { const nx = x > 0 ? -0.9 : 0.9; KEYS.push([t + 0.05, x], [t + d, nx]); t += d + 0.05; x = nx; d = Math.max(0.28, d * 0.78); }
  KEYS.push([40, x]);
}
function pist(t) { if (t <= KEYS[0][0]) return KEYS[0][1]; for (let i = 0; i < KEYS.length - 1; i++) { const [t0, a] = KEYS[i], [t1, b] = KEYS[i + 1]; if (t <= t1) return a + (b - a) * s5((t - t0) / Math.max(1e-6, t1 - t0)); } return KEYS[KEYS.length - 1][1]; }
const vel = t => (pist(t + 0.004) - pist(t - 0.004)) / 0.008;
const DT = 1 / 120, NSTEP = Math.ceil(40 / DT); const DIR = new Int8Array(NSTEP), FLIPT = new Float32Array(NSTEP), FLOW = new Float32Array(NSTEP);
{ let d = 1, ft = -9, fl = 0; for (let k = 0; k < NSTEP; k++) { const t = k * DT, v = vel(t); if (Math.abs(v) > 0.06) { const sg = Math.sign(v); if (sg !== d) { d = sg; ft = t; } } fl += Math.abs(v) * DT; DIR[k] = d; FLIPT[k] = ft; FLOW[k] = fl; } }
const idx = t => clamp(Math.round(t / DT), 0, NSTEP - 1);
window.__events = []; for (let k = 1; k < NSTEP; k++) if (DIR[k] !== DIR[k - 1]) window.__events.push(+(k * DT).toFixed(3));
window.__keys = KEYS;
const FA = 0.5;

// ---------- flow arrows ----------
const ORANGE = new THREE.Color('#FF8A2A').multiplyScalar(1.6), BLUE = new THREE.Color('#3FC8FF').multiplyScalar(1.6);
function mkPath(pts, color) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.05, 10, false), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false }));
  tube.renderOrder = 6; B.add(tube);
  const N = 12; const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.24, 14).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color, toneMapped: false }), N); im.frustumCulled = false; im.renderOrder = 7; B.add(im);
  return { curve, tube, im, N, len: curve.getLength() };
}
const _p = new THREE.Vector3(), _tg = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1);
function showPath(P, amt, phase) {
  P.tube.material.opacity = 0.3 * amt; P.tube.visible = amt > 0.01; P.im.visible = amt > 0.01; if (amt <= 0.01) return;
  const sp = 0.7 / P.len; // spacing in u
  for (let i = 0; i < P.N; i++) { const u = ((i / P.N) + phase * 0.6 / P.len) % 1; P.curve.getPointAt(u, _p); P.curve.getTangentAt(u, _tg); _q.setFromUnitVectors(_z, _tg); const f = amt * Math.min(1, u / 0.08, (1 - u) / 0.08); _s.setScalar(Math.max(0.001, f)); _m.compose(_p, _q, _s); P.im.setMatrixAt(i, _m); }
  P.im.instanceMatrix.needsUpdate = true;
}
const outTail = [V3(0, 0.6, 0), V3(0, 0.33, 0), V3(-0.3, 0.26, 0), V3(-1.0, 0.26, 0), V3(-1.75, 0.26, 0)];
const PATHS = {
  exL: mkPath([V3(-0.95, 1.65, 0.3), V3(-1.2, 1.3, 0.3), V3(-1.2, 0.95, 0.2), V3(-1.05, 0.73, 0.15), V3(-0.3, 0.73, 0.15), ...outTail.map(p => p.clone().setZ(0.15))], ORANGE),
  exR: mkPath([V3(0.95, 1.65, 0.3), V3(1.2, 1.3, 0.3), V3(1.2, 0.95, 0.2), V3(1.05, 0.73, 0.15), V3(0.3, 0.73, 0.15), ...outTail.map(p => p.clone().setZ(0.15))], ORANGE),
  inL: mkPath([V3(-2.0, 1.32, 0.2), V3(-1.45, 1.32, 0.2), V3(-1.2, 1.5, 0.25), V3(-1.12, 1.8, 0.3)], BLUE),
  inR: mkPath([V3(2.0, 1.32, 0.2), V3(1.45, 1.32, 0.2), V3(1.2, 1.5, 0.25), V3(1.12, 1.8, 0.3)], BLUE),
};
const PNOZ = mkPath([V3(-1.6, 0.26, 0.15), V3(-2.4, 0.26, 0.15)], ORANGE); // burst out of nozzle

// ---------- state applier (used for main view and split halves) ----------
function setMech(t, px, v, d, flipT, flow, opt = {}) {
  P.position.x = px; B.updateMatrixWorld(true);
  const sp = Math.abs(v);
  doorL.rotation.z = (opt.dl ?? clamp(v / 1.0) * 0.85); doorR.rotation.z = -(opt.dr ?? clamp(-v / 1.0) * 0.85);
  const tgt = d < 0 ? FA : -FA; FLAP.rotation.z = opt.flap ?? lerp(-tgt, tgt, s5((t - flipT) / 0.12));
  const g = opt.noFlow ? 0 : clamp(sp / 0.25);
  showPath(PATHS.exL, d < 0 ? g : 0, flow); showPath(PATHS.exR, d > 0 ? g : 0, flow);
  showPath(PATHS.inL, d > 0 ? g * (opt.inAmt ?? 1) : 0, flow); showPath(PATHS.inR, d < 0 ? g * (opt.inAmt ?? 1) : 0, flow);
  showPath(PNOZ, opt.noz ? g : 0, flow * 1.5);
}

// ---------- labels with leader lines ----------
const svg = document.getElementById('ov'); const SNS = 'http://www.w3.org/2000/svg';
const TAGS = []; for (let i = 0; i < 6; i++) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;font-family:NSC;font-weight:900;white-space:nowrap;transform:translate(-50%,-50%);-webkit-text-stroke:12px #2A1D14;paint-order:stroke fill;display:none'; document.body.appendChild(d);
  const ln = document.createElementNS(SNS, 'line'); ln.setAttribute('stroke-width', 6); ln.setAttribute('stroke-linecap', 'round'); svg.appendChild(ln); const dot = document.createElementNS(SNS, 'circle'); dot.setAttribute('r', 11); dot.setAttribute('stroke', '#2A1D14'); dot.setAttribute('stroke-width', 4); svg.appendChild(dot); TAGS.push({ d, ln, dot }); }
let ti = 0; const pv3 = new THREE.Vector3();
const scr = (p, cam = camera, vp = [0, 0, W, H]) => { pv3.copy(p).project(cam); return [vp[0] + (pv3.x * 0.5 + 0.5) * vp[2], vp[1] + (-pv3.y * 0.5 + 0.5) * vp[3]]; };
function tag(p, text, a, color = '#FFC940', dx = 0, dy = -140, size = 62, cam = camera, vp) {
  if (a <= 0.01) return; const T = TAGS[ti++]; const [x, y] = scr(p, cam, vp); const k = easeOutBack(clamp(a * 1.4));
  T.d.style.display = ''; T.d.textContent = text; T.d.style.color = color; T.d.style.fontSize = size + 'px'; T.d.style.left = (x + dx) + 'px'; T.d.style.top = (y + dy) + 'px'; T.d.style.opacity = a; T.d.style.transform = `translate(-50%,-50%) scale(${lerp(0.6, 1, k)})`;
  T.ln.setAttribute('x1', x + dx); T.ln.setAttribute('y1', y + dy + (dy < 0 ? size * 0.55 : -size * 0.55)); T.ln.setAttribute('x2', x); T.ln.setAttribute('y2', y); T.ln.setAttribute('stroke', color); T.ln.setAttribute('opacity', a);
  T.dot.setAttribute('cx', x); T.dot.setAttribute('cy', y); T.dot.setAttribute('fill', color); T.dot.setAttribute('opacity', a);
}
function tagsReset() { ti = 0; TAGS.forEach(T => { T.d.style.display = 'none'; T.ln.setAttribute('opacity', 0); T.dot.setAttribute('opacity', 0); }); }

// ---------- HUD (door states) ----------
const HUD = document.createElement('div'); HUD.style.cssText = 'position:absolute;left:0;right:0;top:395px;display:flex;justify-content:center;gap:22px;font-family:NSC;font-weight:900;font-size:40px;opacity:0'; document.body.appendChild(HUD);
const chip = () => { const c = document.createElement('div'); c.style.cssText = 'padding:10px 24px;border-radius:40px;background:rgba(30,20,14,.82);color:#fff;border:4px solid #fff;white-space:nowrap'; HUD.appendChild(c); return c; };
const cL = chip(), cF = chip(), cR = chip();
function hud(a, dl, dr, flapR) {
  HUD.style.opacity = a; if (a <= 0) return;
  const st = (c, name, open) => { c.innerHTML = `${name} <span style="color:${open ? '#4FC3E8' : '#FF5148'}">${open ? '开' : '关'}</span>`; c.style.borderColor = open ? '#4FC3E8' : '#FF5148'; };
  st(cL, '左门', dl > 0.2); st(cR, '右门', dr > 0.2); cF.innerHTML = `摆门 <span style="color:#FF8A2A">${flapR ? '→ 封右' : '← 封左'}</span>`; cF.style.borderColor = '#FF8A2A';
}

// ---------- boxes (leak frame, PiP frame, split labels) ----------
const mkBox = (css) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;display:none;' + css; document.body.appendChild(d); return d; };
const LEAKBOX = mkBox('border:8px solid #FF5148;border-radius:18px;box-shadow:0 0 0 4px #2A1D14');
const LEAKMARK = mkBox('white-space:nowrap;font-family:NSC;font-weight:900;font-size:90px;-webkit-text-stroke:12px #2A1D14;paint-order:stroke fill;transform:translate(-50%,-50%)');
const PIPBOX = mkBox('border:8px solid #FFC940;border-radius:24px;box-shadow:0 0 0 5px #2A1D14,0 10px 30px rgba(0,0,0,.5)');
const PIPTAG = mkBox('font-family:NSC;font-weight:900;font-size:44px;color:#2A1D14;background:#FFC940;padding:4px 18px;border-radius:14px');
const SPLIT = [mkBox('font-family:NSC;font-weight:900;font-size:96px;color:#fff;-webkit-text-stroke:14px #2A1D14;paint-order:stroke fill'), mkBox('font-family:NSC;font-weight:900;font-size:96px;color:#fff;-webkit-text-stroke:14px #2A1D14;paint-order:stroke fill')];
const SPLITLINE = mkBox('left:0;right:0;top:956px;height:8px;background:#2A1D14');
const pipCam = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
const splitCam = new THREE.PerspectiveCamera(30, W / (H / 2), 0.05, 100);
const BURST = mkBox('left:0;top:0;width:1080px;height:1920px;background:radial-gradient(circle at 30% 70%, rgba(255,180,80,.9), rgba(255,120,40,.0) 60%);pointer-events:none');
// ---------- motes ----------
const NM = 300; const MIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.013, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), NM); MIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NM * 3), 3); MIM.frustumCulled = false; B.add(MIM);
const MR = rng(21); const MP = []; for (let i = 0; i < NM; i++) MP.push([MR(), MR(), MR(), MR()]);
const C_IN = new THREE.Color('#8FE3FF').multiplyScalar(1.7), C_OUT = new THREE.Color('#FF6A10');
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), tmp = V3(0, 0, 0);
function motes(t, px, fill, leak) {
  const k = idx(t), d = DIR[k], tau = t - FLIPT[k], flow = FLOW[k], sp = Math.abs(vel(t)); let n = 0;
  const put = (p, c, s) => { s4.setScalar(Math.max(0.001, s)); m4.compose(p, q4, s4); MIM.setMatrixAt(n, m4); MIM.setColorAt(n, c); n++; };
  const cL = d < 0 ? C_IN.clone().lerp(C_OUT, s5(tau / 0.7)) : C_OUT.clone().lerp(C_IN, s5(tau / 0.3));
  const cR = d > 0 ? C_IN.clone().lerp(C_OUT, s5(tau / 0.7)) : C_OUT.clone().lerp(C_IN, s5(tau / 0.3));
  if (fill > 0.01) for (let i = 0; i < 240; i++) { const [a, b, c, e] = MP[i]; const left = i < 120; const x0 = left ? BX0 + 0.05 : px + 0.1, x1 = left ? px - 0.1 : BX1 - 0.05; if (x1 - x0 < 0.02) continue;
    tmp.set(lerp(x0, x1, a) + 0.02 * Math.sin(t * 2.3 + e * 9), lerp(BY0 + 0.06, BY1 - 0.06, b) + 0.015 * Math.cos(t * 1.7 + e * 7), lerp(-BZ + 0.06, BZ - 0.06, c)); put(tmp, left ? cL : cR, fill); }
  if (leak > 0.01 && sp > 0.03) for (let i = 240; i < 300; i++) { const [a, b, c, e] = MP[i]; if (a > leak) continue; const u = (b + flow * 0.9) % 1; const sg = -d;
    tmp.set(px - sg * 0.3 + sg * 0.6 * u, BY1 - 0.06 + 0.035 * Math.sin(u * Math.PI), (c - 0.5) * 0.9); put(tmp, C_OUT, 2.2 * Math.sin(u * Math.PI) ** 0.5); }
  MIM.count = n; MIM.instanceMatrix.needsUpdate = true; MIM.instanceColor.needsUpdate = true;
}

// ---------- falling feather ----------
const FALL = (() => { const m = new THREE.Mesh(featherGeo(0.3, 0.11), new THREE.MeshStandardMaterial({ map: featherTex, side: THREE.DoubleSide, roughness: 0.75 })); const g = new THREE.Group(); g.add(m); m.position.y = -0.15; B.add(g); return g; })();
const TOPM = TOP.children.filter(c => c.isMesh); TOPM.forEach(m => { m.material = m.material.clone(); m.material.transparent = true; });
const featherMeshes = []; FE.children.forEach(c => featherMeshes.push(c));

// ---------- stove ----------
const STOVE = new THREE.Group(); STOVE.position.set(-2.65, 0, 0); STOVE.rotation.y = -Math.PI / 2; B.add(STOVE);
const brickTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d'); const r = rng(8); g.fillStyle = '#5A4A40'; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let col = -1; col < 9; col++) { const x = col * 64 + (row % 2) * 32, y = row * 32; const v = 0.75 + r() * 0.3; g.fillStyle = `rgb(${150 * v | 0},${74 * v | 0},${50 * v | 0})`; g.fillRect(x + 3, y + 3, 58, 26); g.fillStyle = `rgba(20,10,5,${r() * 0.35})`; g.fillRect(x + 3, y + 3, 58, 26 * r()); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
{ const bm = new THREE.MeshStandardMaterial({ map: brickTex, bumpMap: brickTex, bumpScale: 2, roughness: 0.92 }); brickTex.repeat.set(2, 2);
  add(new THREE.BoxGeometry(1.3, 0.95, 1.1), bm, STOVE, 0, 0.475, 0); add(new THREE.BoxGeometry(1.4, 0.08, 1.2), new THREE.MeshStandardMaterial({ color: '#3A2E28', roughness: 0.9 }), STOVE, 0, 0.99, 0);
  const pot = add(new THREE.SphereGeometry(0.48, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI), iron, STOVE, 0, 1.15, 0); pot.scale.y = 0.55; add(new THREE.TorusGeometry(0.48, 0.03, 8, 40).rotateX(Math.PI / 2), iron, STOVE, 0, 1.15, 0);
  add(new THREE.BoxGeometry(0.06, 0.4, 0.5), new THREE.MeshStandardMaterial({ color: '#120A06', roughness: 1 }), STOVE, 0.63, 0.3, 0); }
const FIRE = new THREE.Group(); FIRE.position.set(0.62, 0.2, 0); STOVE.add(FIRE); const flames = [];
for (let k = 0; k < 10; k++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.3, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(k % 2 ? '#FFB43A' : '#FF5A1A').multiplyScalar(2.2) })); f.position.set(0.0, 0.08, -0.2 + k * 0.045); const sc = 0.7 + 0.6 * ((k * 37) % 10) / 10; f.scale.set(sc, sc, sc); f.userData.sc = sc; FIRE.add(f); flames.push(f); }
const fireLight = new THREE.PointLight(0xFF7A2A, 0, 4, 2); fireLight.position.set(1.0, 0.35, 0); STOVE.add(fireLight);

// ---------- loom ----------
const LOOM = new THREE.Group(); LOOM.position.set(60, 0, 0); scene.add(LOOM);
for (let i = -4; i <= 4; i++) board(8, 0.08, 0.6, i + 20, LOOM, 0, -0.04, i * 0.61, 0.01);
for (const x of [-1.9, 1.9]) board(0.16, 3.4, 0.16, 2, LOOM, x, 1.7, 0, 0.02);
board(4.0, 0.16, 0.2, 3, LOOM, 0, 3.3, 0, 0.02); board(4.0, 0.2, 0.24, 4, LOOM, 0, 0.2, 0.15, 0.02);
{ const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 3.0, 5), new THREE.MeshStandardMaterial({ color: '#EFE3CC', roughness: 0.8 }), 80); const mm = new THREE.Matrix4(); for (let k = 0; k < 80; k++) { mm.makeTranslation(-1.76 + k * 0.0445, 1.75, 0); im.setMatrixAt(k, mm); } LOOM.add(im); }
const SHUT = new THREE.Group(); SHUT.position.set(-2.6, 1.15, 0.07); LOOM.add(SHUT); { const g = new THREE.SphereGeometry(0.2, 28, 14); g.scale(2.3, 0.42, 0.6); const m = add(g, woodMat(1, 0.4), SHUT); add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 8).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#C8553D' }), SHUT, 0, 0, 0.1); }
const CR = 11, CC = 34; const CLOTH = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.1, 0.02), new THREE.MeshStandardMaterial({ roughness: 0.85 }), CR * CC); CLOTH.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CR * CC * 3), 3); CLOTH.frustumCulled = false; LOOM.add(CLOTH);
const clothC = []; { const A = new THREE.Color('#B8432F'), Bc = new THREE.Color('#EDE0C4'), G = new THREE.Color('#D9A032'); for (let r = 0; r < CR; r++) for (let c = 0; c < CC; c++) { const cx = (c % 12) - 5.5, cy = r - 5; const d = Math.abs(cx) + Math.abs(cy); clothC.push(d < 3 ? A : (Math.abs(d - 4.5) < 0.6 ? G : Bc)); } }
const loomLight = new THREE.PointLight(0xFFD0A0, 3, 8, 2); loomLight.position.set(60.5, 2.2, 2.5); scene.add(loomLight);


// ---------- falling feather ----------
const glowL = new THREE.PointLight(0xFF9A40, 0, 2.2, 2), glowR = new THREE.PointLight(0x5FC8FF, 0, 2.2, 2); glowL.position.set(-0.8, 1.6, 0.4); glowR.position.set(0.8, 1.6, 0.4); scene.add(glowL, glowR);
add(new THREE.CylinderGeometry(0.09, 0.09, 0.45, 20).rotateZ(Math.PI / 2), ironRust, B, -1.9, 0.26, 0); // pipe into stove

// ---------- overlays ----------
const PS = (s) => { const p = TL.phrases.find(q => q.txt.includes(s)); if (!p) throw new Error('phrase ' + s); return p.start; };
const HL = [
  [PS('拉'), 2.92, '<div class="sm">推，出风</div><div class="mid">拉，<span class="r">也</span>出风</div>', 220],
  [PS('那它到底'), 4.85, '<div class="big o">什么时候吸气？</div>', 230],
  [PS('把风箱隔成'), 7.7, '<div class="mid">一块木板 · 两个房间</div>', 250],
  [PS('这三扇'), 10.15, '<div class="mid o">机关：三扇小门</div>', 250],
  [PS('左边把空气'), 15.3, '<div class="mid"><span class="o">左吹</span> · <span class="b">右吸</span></div>', 250],
  [PS('右边吹'), 21.05, '<div class="mid"><span class="b">左吸</span> · <span class="o">右吹</span></div>', 250],
  [PS('活塞来回走'), 23.55, '<div class="mid o">风只往一边走！</div>', 250],
  [PS('漏风怎么办'), 27.05, '<div class="mid r">漏风怎么办？</div>', 250],
  [PS('鸡毛'), 31.2, '<div class="big o">鸡毛！</div>', 220],
  [PS('你有没有'), 35.0, '<div class="mid">你拉过风箱吗？</div>', 250],
  [35.15, 99, '<div class="sm">下集</div><div class="mid o">木织机怎么记住花纹？</div>', 220],
];
const hlRoot = document.getElementById('hl');
const hlEls = HL.map(([a, b, html, top]) => { const d = document.createElement('div'); d.className = 'h'; d.innerHTML = html; d.style.top = (top - 250) + 'px'; d.style.opacity = 0; hlRoot.appendChild(d); return d; });
function headlines(t) { HL.forEach(([a, b], i) => { const d = hlEls[i]; const on = t >= a && t < b; if (!on) { d.style.display = 'none'; return; } d.style.display = ''; const age = t - a; const k = easeOutBack(age / 0.28); d.style.opacity = Math.min(1, age / 0.08) * (1 - sstep(b - 0.08, b, t)); d.style.transform = `scale(${lerp(0.55, 1, k)})`; }); }
const PH = TL.phrases.map((p, i, arr) => ({ ...p, show: i < arr.length - 1 ? Math.min(arr[i + 1].start - 0.04, p.end + 0.8) : p.end + 1.0 }));
const capEl = document.getElementById('cap'); const capSpans = PH.map(p => p.g.map(g => { const s = document.createElement('span'); s.textContent = g.text; return s; }));
let curPh = -2;
function captions(t) {
  let ix = -1; for (let i = 0; i < PH.length; i++) if (t >= PH[i].start - 0.06 && t < PH[i].show) ix = i;
  if (ix !== curPh) { capEl.innerHTML = ''; if (ix >= 0) capSpans[ix].forEach(s => capEl.appendChild(s)); curPh = ix; }
  if (ix < 0) { capEl.style.opacity = 0; return; }
  const p = PH[ix]; const age = t - (p.start - 0.06); capEl.style.transform = `scale(${lerp(0.9, 1, easeOutBack(age / 0.2))})`; capEl.style.opacity = Math.min(1, age / 0.08);
  p.g.forEach((g, j) => { const on = t >= g.start - 0.03 && (j === p.g.length - 1 || t < p.g[j + 1].start - 0.03); capSpans[ix][j].style.color = on ? '#FFC940' : '#ffffff'; });
}
const flashEl = document.getElementById('flash'); const badgeEl = document.getElementById('badge');

// ---------- cameras ----------
const MAIN_P = V3(0.0, 1.7, 12.3), MAIN_L = V3(0.0, 1.34, 0);
const CLOSE_P = V3(0.0, 2.15, 2.7), CLOSE_L = V3(0.0, 2.1, 0);
const WIDE_P = V3(-0.85, 1.6, 16.3), WIDE_L = V3(-0.85, 1.25, 0);
const LOOK = V3(0, 0, 0);
function shake(t, amp) { return V3(amp * Math.sin(t * 91), amp * Math.sin(t * 77 + 1), 0); }
function camAt(t, px) {
  CLOSE_P.x = px; CLOSE_L.x = px;
  let p = MAIN_P.clone(), l = MAIN_L.clone();
  if (t < 2.92) { const s = 0.05 * (Math.exp(-((t - 0.6) ** 2) / 0.02) + Math.exp(-((t - 1.9) ** 2) / 0.02)); p.add(shake(t, s)); }
  else if (t < 4.85) { const u = s5((t - 2.92) / 1.6); p.z = lerp(12.3, 10.8, u); }
  else if (t < 5.6) { const u = s5((t - 4.85) / 0.7); p.z = lerp(10.8, 12.3, u); }
  else if (t >= 23.55 && t < 30.6) { const a = s5((t - 23.55) / 0.9), b = s5((t - 29.4) / 1.1); const w = a * (1 - b); p.lerp(CLOSE_P, w); l.lerp(CLOSE_L, w); }
  else if (t >= 31.2 && t < 35.0) { const u = s5((t - 31.2) / 1.0); p.lerp(WIDE_P, u); l.lerp(WIDE_L, u); const sh = 0.09 * Math.exp(-((t - 34.65) ** 2) / 0.01); p.add(shake(t, sh)); }
  return [p, l];
}

// ---------- apply ----------
const m4b = new THREE.Matrix4();
function fireAt(t, sp) {
  const lvl = clamp(0.35 + 0.22 * (t - 31.3) + 0.3 * clamp(sp), 0, 1.6); const burst = Math.exp(-((t - 34.75) ** 2) / 0.06) * 1.8;
  flames.forEach((f, i) => { const fl = 0.6 + 0.4 * Math.sin(t * 17 + i * 2.1) * Math.sin(t * 7.3 + i); const L = lvl + burst; f.scale.set(f.userData.sc * (1 + 0.4 * burst), f.userData.sc * (0.5 + L) * (0.7 + 0.35 * fl), f.userData.sc * (1 + 0.4 * burst)); f.position.y = 0.06 + 0.1 * L; });
  fireLight.intensity = 6 * (lvl + burst * 2); return burst;
}
let MODE = 'main';
function apply(t) {
  tagsReset(); [LEAKBOX, LEAKMARK, PIPBOX, PIPTAG, SPLITLINE, ...SPLIT].forEach(d => d.style.display = 'none'); BURST.style.display = 'none';
  const loom = t >= 35.0; B.visible = !loom; FLOOR.visible = !loom; LOOM.visible = loom;
  const px = pist(t), v = vel(t), sp = Math.abs(v), k = idx(t), d = DIR[k], flow = FLOW[k];
  const kit = t >= 31.2 && t < 35.0; STOVE.visible = kit || t >= 30.6;
  MODE = (t >= 21.05 && t < 23.55) ? 'split' : 'main';
  // front wall
  const off = s5((t - 5.0) / 0.7) * (1 - s5((t - 30.7) / 0.6));
  FRONT.position.z = 1.4 * off; FRONT.position.y = -0.6 * off; FRONT.rotation.x = 1.2 * off; FRONT.visible = off < 0.98;
  FRONTM.forEach(m => { m.material.opacity = 1 - sstep(0.5, 0.95, off); m.material.depthWrite = off < 0.05; });
  FRONT.children.forEach(c => { if (!FRONTM.includes(c)) c.visible = off < 0.05; });
  // mechanism
  const opt = {}; const freeze = t >= 2.92 && t < 10.15;
  if (freeze) opt.noFlow = true;
  if (t >= 7.7 && t < 10.15) { opt.dl = 0.8 * (s5((t - 7.85) / 0.22) - s5((t - 8.4) / 0.22)); opt.dr = 0.8 * (s5((t - 8.65) / 0.2) - s5((t - 9.15) / 0.2)); opt.flap = t > 9.3 ? FA * Math.sin((t - 9.3) * 7) * Math.exp(-(t - 9.3) * 1.5) : FA; }
  if (t < 2.92) opt.noz = true; if (kit) { opt.noz = true; opt.inAmt = 0.0; }
  if (t >= 23.55 && t < 31.2) opt.noFlow = true;
  setMech(t, px, v, d, FLIPT[k], flow, opt);
  // leak + feathers
  const hide = t >= 23.55 && t < 27.78; FE.visible = !hide;
  featherMeshes.forEach((f, i) => { const kk = t >= 27.78 && t < 28.8 ? easeOutBack(clamp((t - 27.8 - (i % 40) * 0.009) / 0.28)) : 1; f.scale.setScalar(Math.max(0.001, kk)); });
  P.children[0].scale.set(1, hide ? 0.93 : 1, hide ? 0.955 : 1);
  FALL.visible = t >= 27.05 && t < 27.8; if (FALL.visible) { const uu = (t - 27.05) / 0.75; FALL.position.set(px + 0.18 * Math.sin(uu * 5), lerp(2.75, BY1 - 0.05, s5(uu)), 0.35 + 0.08 * Math.cos(uu * 4)); FALL.rotation.set(0.5 * Math.sin(uu * 6), uu * 2.5, 1.3 + 0.4 * Math.sin(uu * 4)); }
  const leak = hide ? 0.95 : 0; motes(t, px, 0, leak);
  glowL.intensity = 5 * win(t, 6.4, 7.7, 0.2, 0.3); glowR.intensity = 5 * win(t, 7.0, 7.7, 0.2, 0.3);
  // stove
  if (STOVE.visible) { const bu = fireAt(t, sp); if (bu > 0.05) { BURST.style.display = ''; BURST.style.opacity = clamp(bu / 1.8); } }
  // loom
  if (loom) { const uu = s5((t - 35.0) / 1.4); SHUT.position.x = lerp(-1.5, 1.5, uu); const prog = clamp((t - 35.15) / 1.7) * CR; const rows = Math.floor(prog);
    let n = 0; for (let r = 0; r < CR; r++) for (let c = 0; c < CC; c++) { const vis = r < rows || (r === rows && c / CC < prog - rows); if (!vis) continue; m4b.makeTranslation(-1.7 + c * 0.103, 0.42 + r * 0.103, 0.03); CLOTH.setMatrixAt(n, m4b); CLOTH.setColorAt(n, clothC[r * CC + c]); n++; }
    CLOTH.count = n; CLOTH.instanceMatrix.needsUpdate = true; CLOTH.instanceColor.needsUpdate = true; }
  // camera
  if (loom) { const u = s5((t - 35.0) / 2.6); camera.position.set(60.2, 1.6, lerp(6.4, 5.9, u)); LOOK.set(60.1, 1.45, 0); }
  else { const [p, l] = camAt(t, px); camera.position.copy(p); LOOK.copy(l); }
  camera.lookAt(LOOK); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  // ---- labels on main view ----
  if (MODE === 'main' && !loom) {
    tag(V3(px, BY1 - 0.15, BZ), '活塞板', win(t, 5.85, 7.7, 0.15, 0.2), '#FFC940', 0, -230);
    const ra = win(t, 6.4, 7.7, 0.15, 0.2), rb = win(t, 7.0, 7.7, 0.15, 0.2);
    tag(V3(-0.75, 1.35, 0.3), '左房间', ra, '#FF8A2A', 0, 120, 56); tag(V3(0.95, 1.35, 0.3), '右房间', rb, '#4FC3E8', 0, 120, 56);
    tag(V3(BX0, DOOR_Y, 0.25), '进气门', win(t, 7.8, 10.15, 0.12, 0.2), '#4FC3E8', 170, -190, 56);
    tag(V3(BX1, DOOR_Y, 0.25), '进气门', win(t, 8.6, 10.15, 0.12, 0.2), '#4FC3E8', -170, -190, 56);
    tag(V3(0, 0.55, 0.3), '换向摆门', win(t, 9.3, 10.15, 0.12, 0.2), '#FF8A2A', 0, 200, 56);
    if ((t >= 10.3 && t < 21.0) && sp > 0.06) { const a = clamp(sp / 0.18);
      tag(V3((BX0 + px) / 2, 1.5, 0.3), d < 0 ? '吹' : '吸', a, d < 0 ? '#FF8A2A' : '#4FC3E8', 0, 0, 96); tag(V3((px + BX1) / 2, 1.5, 0.3), d < 0 ? '吸' : '吹', a, d < 0 ? '#4FC3E8' : '#FF8A2A', 0, 0, 96); }
    tag(V3(BX1 + 0.05, DOOR_Y, 0.3), '它在吸气！', win(t, 13.0, 15.0, 0.15, 0.2), '#4FC3E8', -200, 230, 60);
    tag(V3(-1.7, 0.26, 0.2), '出风', win(t, 0.3, 2.8, 0.1, 0.2), '#FF8A2A', 120, 150, 64);
    // leak frame
    if (t >= 24.3 && t < 29.4) { const a = scr(V3(px - 0.3, BY1 + 0.03, BZ)), b = scr(V3(px + 0.3, BY1 - 0.12, BZ)); const ok = t >= 28.2;
      LEAKBOX.style.display = ''; LEAKBOX.style.left = a[0] + 'px'; LEAKBOX.style.top = a[1] + 'px'; LEAKBOX.style.width = (b[0] - a[0]) + 'px'; LEAKBOX.style.height = (b[1] - a[1]) + 'px'; LEAKBOX.style.borderColor = ok ? '#7ED957' : '#FF5148'; LEAKBOX.style.opacity = win(t, 24.3, 29.4, 0.15, 0.2);
      LEAKMARK.style.display = ''; LEAKMARK.style.left = ((a[0] + b[0]) / 2) + 'px'; LEAKMARK.style.top = (b[1] + 120) + 'px'; LEAKMARK.textContent = ok ? '✓ 不漏了' : '✗ 漏风'; LEAKMARK.style.color = ok ? '#7ED957' : '#FF5148'; LEAKMARK.style.fontSize = '80px'; LEAKMARK.style.opacity = LEAKBOX.style.opacity; }
  }
  // HUD
  hud(win(t, 9.9, 21.0, 0.25, 0.2), doorL.rotation.z, -doorR.rotation.z, d < 0);
  badgeEl.style.opacity = (win(t, 0.05, 2.9, 0.15, 0.15) + win(t, 31.2, 37.6, 0.3, 0.05)).toFixed(3);
  flashEl.style.background = '#120C08'; flashEl.style.opacity = sstep(TL.duration - 0.35, TL.duration, t).toFixed(3);
  headlines(t); captions(t);
}

// ---------- split + PiP rendering ----------
function loopPx(t, push) { const ph = ((t - 21.05) % 1.25) / 1.0; const u = s5(Math.min(ph, 1)); return push ? lerp(0.9, -0.9, u) : lerp(-0.9, 0.9, u); }
const SPLIT_P = V3(0.15, 1.5, 9.0), SPLIT_L = V3(0.15, 1.25, 0);
function renderFrame(t) {
  const sw = W * RSC, sh = H * RSC;
  renderer.setScissorTest(false); renderer.setViewport(0, 0, sw, sh);
  if (MODE === 'split') {
    renderer.clear(); renderer.setScissorTest(true);
    for (const push of [true, false]) {
      const ly = push ? 2.05 : 0.25; splitCam.position.set(0, ly + 0.25, 8.6); splitCam.lookAt(0, ly, 0); splitCam.updateProjectionMatrix(); splitCam.updateMatrixWorld(true);
      const px = loopPx(t, push), v = (loopPx(t + 0.004, push) - loopPx(t - 0.004, push)) / 0.008; const d = push ? -1 : 1;
      setMech(t, px, v, d, -9, t * 1.6, {});
      const y0 = push ? sh / 2 : 0; renderer.setViewport(0, y0, sw, sh / 2); renderer.setScissor(0, y0, sw, sh / 2); renderer.render(scene, splitCam);
      // labels for this half
      const vp = [0, push ? 0 : H / 2, W, H / 2]; const a = clamp(Math.abs(v) / 0.18);
      tag(V3((BX0 + px) / 2, 1.5, 0.3), d < 0 ? '吹' : '吸', a, d < 0 ? '#FF8A2A' : '#4FC3E8', 0, 0, 80, splitCam, vp); tag(V3((px + BX1) / 2, 1.5, 0.3), d < 0 ? '吸' : '吹', a, d < 0 ? '#4FC3E8' : '#FF8A2A', 0, 0, 80, splitCam, vp);
    }
    renderer.setScissorTest(false);
    SPLIT[0].style.display = ''; SPLIT[0].style.left = '50px'; SPLIT[0].style.top = '420px'; SPLIT[0].textContent = '推 ←';
    SPLIT[1].style.display = ''; SPLIT[1].style.left = '50px'; SPLIT[1].style.top = '985px'; SPLIT[1].textContent = '拉 →';
    SPLITLINE.style.display = '';
    return;
  }
  renderer.render(scene, camera);
  // PiP: slow-motion replay of the flap flip
  if (t >= 16.3 && t < 18.5) {
    const a = win(t, 16.3, 18.5, 0.2, 0.2); const x = 600, y = 1040, s = 420;
    const keep = FLAP.rotation.z; FLAP.rotation.z = lerp(FA, -FA, s5((t - 16.7) / 0.9));
    const pathsVis = Object.values(PATHS).map(p => [p.im.visible, p.tube.visible]); showPath(PATHS.exL, 0, 0); showPath(PATHS.exR, s5((t - 17.0) / 0.4), t * 1.2);
    pipCam.position.set(0.0, 0.85, 1.45); pipCam.lookAt(0, 0.72, 0); pipCam.updateProjectionMatrix(); pipCam.updateMatrixWorld(true);
    renderer.setScissorTest(true); const gx = x * RSC, gy = (H - y - s) * RSC, gs = s * RSC; renderer.setViewport(gx, gy, gs, gs); renderer.setScissor(gx, gy, gs, gs); renderer.render(scene, pipCam); renderer.setScissorTest(false);
    FLAP.rotation.z = keep;
    PIPBOX.style.display = ''; PIPBOX.style.left = (x - 8) + 'px'; PIPBOX.style.top = (y - 8) + 'px'; PIPBOX.style.width = s + 'px'; PIPBOX.style.height = s + 'px'; PIPBOX.style.opacity = a;
    PIPTAG.style.display = ''; PIPTAG.style.left = (x + 16) + 'px'; PIPTAG.style.top = (y + 14) + 'px'; PIPTAG.textContent = '慢放 · 摆门翻边'; PIPTAG.style.opacity = a;
  }
}
window.seekTo = async (t) => { apply(t); scene.updateMatrixWorld(true); renderFrame(t); renderer.getContext().finish(); return true; };
window.__duration = TL.duration;
await document.fonts.ready; window.__ready = true;
