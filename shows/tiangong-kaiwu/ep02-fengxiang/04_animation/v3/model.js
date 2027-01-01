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

