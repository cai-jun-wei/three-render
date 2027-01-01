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

const canvas = document.getElementById('c');
const PV = QP.get('pv') === '1'; const RSC = PV ? 0.5 : 1;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W * RSC, H * RSC, false); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 100);
{ const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d');
  const lg = g.createLinearGradient(0, 0, 0, 960); lg.addColorStop(0, '#6A4A33'); lg.addColorStop(0.45, '#8A6446'); lg.addColorStop(1, '#5A3E2B'); g.fillStyle = lg; g.fillRect(0, 0, 540, 960);
  const rg = g.createRadialGradient(270, 450, 20, 270, 450, 520); rg.addColorStop(0, 'rgba(255,200,140,0.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 540, 960);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
scene.add(new THREE.HemisphereLight(0xFFE8CC, 0x5A4030, 1.1));
const key = new THREE.DirectionalLight(0xFFD7A8, 2.6); key.position.set(-4, 8, 9); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 6, bottom: -3, near: 1, far: 30 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; scene.add(key);
const fill = new THREE.DirectionalLight(0xFFE2C0, 0.9); fill.position.set(3, 2, 10); scene.add(fill);
const rim = new THREE.DirectionalLight(0xA8C8FF, 0.8); rim.position.set(5, 5, -6); scene.add(rim);

// ---------- pattern ----------
const PAT = ["..#..##..#..", "...######...", ".#..####..#.", "..########..", ".##.####.##.", "############", ".##.####.##.", "..########..", ".#..####..#.", "...######...", "..#..##..#..", ".....##.....", "....####....", ".....##....."];
const NR = PAT.length, NC = 12; const lifts = r => [...PAT[r]].map((c, i) => c === '#' ? i : -1).filter(i => i >= 0);
const XS = [...Array(NC)].map((_, i) => (i - 5.5) * 0.3);

// ---------- geometry helpers ----------
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0, ...o });
const DIMS = []; // [material, baseColor, group]
function reg(m, g) { DIMS.push([m, m.color.clone(), g]); return m; }
const cylY = new THREE.CylinderGeometry(1, 1, 1, 14); // unit, along Y
const _up = V3(0, 1, 0), _d = V3(0, 0, 0), _q = new THREE.Quaternion();
function seg(mesh, a, b, r) { _d.subVectors(b, a); const L = _d.length(); mesh.position.addVectors(a, b).multiplyScalar(0.5); _q.setFromUnitVectors(_up, _d.normalize()); mesh.quaternion.copy(_q); mesh.scale.set(r, Math.max(L, 1e-4), r); }
function rod(a, b, r, m) { const me = new THREE.Mesh(cylY, m); seg(me, a, b, r); me.castShadow = true; scene.add(me); return me; }

// ---------- frame (light outline) ----------
const wood = reg(mat('#C8925A'), 'frame');
const FR = [];
for (const x of [-2.15, 2.15]) { FR.push(rod(V3(x, -1.25, 1.0), V3(x, 4.35, 1.0), 0.055, wood), rod(V3(x, -1.25, -1.9), V3(x, 4.35, -1.9), 0.055, wood), rod(V3(x, 4.3, -1.9), V3(x, 4.3, 1.0), 0.045, wood)); }
FR.push(rod(V3(-2.15, 4.3, -0.5), V3(2.15, 4.3, -0.5), 0.05, wood)); // top bar holding pattern
FR.push(rod(V3(-2.15, 0.98, 0.92), V3(2.15, 0.98, 0.92), 0.075, wood)); // breast beam
FR.push(rod(V3(-2.15, 1.6, -1.85), V3(2.15, 1.6, -1.85), 0.08, wood)); // back beam
FR.push(rod(V3(-2.15, -1.12, 0.95), V3(2.15, -1.12, 0.95), 0.11, wood)); // cloth roll
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), reg(mat('#8A6446', { roughness: 0.95 }), 'floor')); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.3; floor.receiveShadow = true; scene.add(floor);

// ---------- pattern bundle (花本) ----------
const HB_Y0 = 4.15, HB_DY = 0.075, HB_Z = -0.5; const HB_BOT = HB_Y0 - (NR - 1) * HB_DY - 0.12;
const strM = reg(mat('#F3EAD8', { roughness: 0.9 }), 'hb');
for (const x of XS) rod(V3(x, 4.3, HB_Z), V3(x, HB_BOT, HB_Z), 0.014, strM);
const RUNGS = PAT.map((_, r) => { const m = reg(mat('#D9C7A0', { roughness: 0.9, emissive: '#000000' }), 'hb'); const me = rod(V3(XS[0] - 0.12, HB_Y0 - r * HB_DY, HB_Z + 0.02), V3(XS[11] + 0.12, HB_Y0 - r * HB_DY, HB_Z + 0.02), 0.016, m); return { me, m }; });
const beadG = new THREE.SphereGeometry(0.032, 12, 8); const beadM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FF8A2A').multiplyScalar(1.5), toneMapped: false });
const BEADS = lifts(0).map(i => { const b = new THREE.Mesh(beadG, beadM); b.position.set(XS[i], HB_Y0, HB_Z + 0.04); scene.add(b); return b; });

// ---------- cords, warp, weights ----------
const WARP_BACK = (i) => V3(XS[i], 1.6, -1.85), FELL_Z = 0.5, FELL_Y = 0.92;
const PZ = HB_Z; const baseY = 1.6 + (FELL_Y - 1.6) * ((PZ + 1.85) / (FELL_Z + 1.85));
const cordM = [], warpM = [], CORD = [], WA = [], WB = [], WT = [], WEI = [], WCORD = [];
const WARP_BASE = new THREE.Color('#E6D3AE'), ORG = new THREE.Color('#FF8A2A');
for (let i = 0; i < NC; i++) {
  const cm = reg(mat('#EDE2CC', { roughness: 0.9 }), 'cord'); cordM.push(cm); CORD.push(rod(V3(0, 0, 0), V3(0, 1, 0), 0.012, cm));
  const wm = reg(mat('#E6D3AE', { roughness: 0.7, emissive: '#000000' }), 'warp'); warpM.push(wm);
  WA.push(rod(V3(0, 0, 0), V3(0, 1, 0), 0.055, wm)); WB.push(rod(V3(0, 0, 0), V3(0, 1, 0), 0.055, wm));
  const kn = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), wm); scene.add(kn); WT.push(kn);
  WCORD.push(rod(V3(0, 0, 0), V3(0, 1, 0), 0.01, cm));
  const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 10), reg(mat('#B8A04A', { roughness: 0.6 }), 'wt')); wt.castShadow = true; scene.add(wt); WEI.push(wt);
}
let DW = 1, DC = 1;
function setWarp(L, hi) { // L[i] lift, hi[i] highlight 0..1
  for (let i = 0; i < NC; i++) {
    const top = V3(XS[i], baseY + L[i], PZ); const fell = V3(XS[i], FELL_Y, FELL_Z);
    seg(WA[i], WARP_BACK(i), top, 0.055); seg(WB[i], top, fell, 0.055); WT[i].position.copy(top);
    seg(CORD[i], V3(XS[i], HB_BOT, HB_Z), top, hi[i] > 0.5 ? 0.028 : 0.012);
    const wy = 0.42 + L[i]; seg(WCORD[i], top, V3(XS[i], wy + 0.16, PZ), 0.01); WEI[i].position.set(XS[i], wy, PZ);
    warpM[i].color.copy(WARP_BASE).multiplyScalar(DW).lerp(ORG, hi[i]); warpM[i].emissive.copy(ORG).multiplyScalar(0.55 * hi[i]);
    cordM[i].color.set('#EDE2CC').multiplyScalar(DC).lerp(ORG, hi[i]); cordM[i].emissive = cordM[i].emissive || new THREE.Color(); cordM[i].emissive.copy(ORG).multiplyScalar(0.6 * hi[i]);
  }
}
// weft + shuttle
const weftM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#3FC8FF').multiplyScalar(1.3), toneMapped: false });
const WEFT = rod(V3(0, 0, 0), V3(0, 1, 0), 0.04, weftM);
const SHUT = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.5, 6, 14).rotateZ(Math.PI / 2), reg(mat('#8B5A2B', { roughness: 0.5 }), 'shut')); b.scale.set(1, 0.8, 1.1); b.castShadow = true; SHUT.add(b); const q = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10).rotateZ(Math.PI / 2), weftM); SHUT.add(q); } scene.add(SHUT);
function shedY(L, z) { const f = (z - PZ) / (FELL_Z - PZ); return { up: lerp(baseY + L, FELL_Y, f), lo: lerp(baseY, FELL_Y, f) }; }

// ---------- cloth ----------
const CW = 3.6, CH = 2.0; const cc = document.createElement('canvas'); cc.width = 768; cc.height = 448; const cg = cc.getContext('2d');
const ctex = new THREE.CanvasTexture(cc); ctex.colorSpace = THREE.SRGBColorSpace; ctex.anisotropy = 4;
const clothM = new THREE.MeshStandardMaterial({ map: ctex, roughness: 0.8, emissive: '#000000', emissiveMap: ctex, emissiveIntensity: 0 });
const CLOTH = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), clothM); CLOTH.position.set(0, 0.98 - 0.08 - CH / 2, 0.99); CLOTH.receiveShadow = true; scene.add(CLOTH);
const clothTop = new THREE.Mesh(new THREE.PlaneGeometry(CW, 0.45), new THREE.MeshStandardMaterial({ color: '#B8322A', roughness: 0.85 })); clothTop.rotation.x = -Math.PI / 2 + 0.12; clothTop.position.set(0, 0.95, 0.72); scene.add(clothTop);
function drawCloth(rows, alpha = 1, flash = -1) { // rows: array of pattern row idx, oldest first
  const cw = 64, ch = 32; cg.fillStyle = '#B8322A'; cg.fillRect(0, 0, 768, 448);
  cg.strokeStyle = 'rgba(0,0,0,0.10)'; cg.lineWidth = 2; for (let y = 0; y < 448; y += 8) { cg.beginPath(); cg.moveTo(0, y); cg.lineTo(768, y); cg.stroke(); }
  const k = rows.length;
  for (let j = 0; j < k; j++) { const s = k - 1 - j; const y = s * ch; if (y > 448) continue; const r = rows[j]; const a = alpha * (j === k - 1 && flash >= 0 ? 1 : 1);
    for (let c = 0; c < NC; c++) if (PAT[r][c] === '#') { cg.globalAlpha = a; cg.fillStyle = (j === k - 1 && flash > 0) ? `rgb(255,${230 + 25 * flash | 0},${150 + 100 * flash | 0})` : '#F2C14E'; cg.fillRect(c * cw + 3, y + 3, cw - 6, ch - 6); cg.fillStyle = 'rgba(255,255,255,0.25)'; cg.fillRect(c * cw + 3, y + 3, cw - 6, 6); }
    cg.globalAlpha = 1; }
  ctex.needsUpdate = true;
}

// ---------- cycles ----------
// {lu0,lu1,p0,p1,ld0,ld1,row}: lift up, shuttle pass, lower (+beat), row added at ld1
const CYC = [];
CYC.push({ lu0: 7.0, lu1: 7.0, p0: 7.05, p1: 7.85, ld0: 7.9, ld1: 8.2, row: -1, set: [] });
CYC.push({ lu0: 10.45, lu1: 11.05, p0: 11.1, p1: 11.6, ld0: 11.65, ld1: 12.0, row: 0, demo: 1 });
CYC.push({ lu0: 12.45, lu1: 12.75, p0: 12.78, p1: 13.08, ld0: 13.1, ld1: 13.35, row: 1, demo: 1 });
CYC.push({ lu0: 13.5, lu1: 13.8, p0: 13.83, p1: 14.13, ld0: 14.15, ld1: 14.4, row: 2, demo: 1 });
CYC.push({ lu0: 25.9, lu1: 27.9, p0: 29.0, p1: 29.9, ld0: 30.45, ld1: 32.2, row: 0 });
{ let t = 34.85, d = 0.52; for (let r = 1; r < NR; r++) { const a = t; CYC.push({ lu0: a, lu1: a + d * 0.3, p0: a + d * 0.32, p1: a + d * 0.62, ld0: a + d * 0.64, ld1: a + d * 0.95, row: r }); t += d; d = Math.max(0.2, d * 0.9); } window.__s13end = t; }
CYC.forEach(c => { if (!c.set) c.set = lifts(c.row); }); window.__events = CYC;
const LIFT = 0.42;
function mechAt(t) {
  const L = new Array(NC).fill(0), hi = new Array(NC).fill(0); let shut = null, weft = null, cyc = null;
  for (const c of CYC) if (t >= c.lu0 - 0.01 && t < c.ld1 + 0.25) cyc = c;
  if (cyc) {
    const up = cyc.lu1 > cyc.lu0 ? s5((t - cyc.lu0) / (cyc.lu1 - cyc.lu0)) : 1; const dn = s5((t - cyc.ld0) / (cyc.ld1 - cyc.ld0)); const l = (t < cyc.ld0 ? up : 1 - dn) * LIFT * (cyc.set.length ? 1 : 0);
    for (const i of cyc.set) { L[i] = l; hi[i] = clamp(l / LIFT * 1.2); }
    if (t >= cyc.p0 - 0.15 && t < cyc.p1 + 0.15) { const u = s5((t - cyc.p0) / (cyc.p1 - cyc.p0)); shut = lerp(-2.7, 2.7, u); }
    if (t >= cyc.p0) { const bz = t < cyc.ld0 ? -0.05 : lerp(-0.05, FELL_Z - 0.02, s5((t - cyc.ld0) / (cyc.ld1 - cyc.ld0))); const xe = t < cyc.p1 ? lerp(-2.7, 2.7, s5((t - cyc.p0) / (cyc.p1 - cyc.p0))) : 2.3; if (t < cyc.ld1) weft = { z: bz, xe, l }; }
  }
  return { L, hi, shut, weft, cyc };
}
function wovenAt(t) {
  if (t < 3.6) return { rows: [...Array(NR).keys()].reverse(), alpha: 1 - sstep(3.0, 3.6, t) };
  const demo = CYC.filter(c => c.demo && t >= c.ld1).map(c => c.row);
  if (t < 16.4) return { rows: demo, alpha: 1 - sstep(16.0, 16.4, t) };
  return { rows: CYC.filter(c => !c.demo && c.row >= 0 && t >= c.ld1).map(c => c.row), alpha: 1 };
}

// ---------- overlay: svg, tags, boxes ----------
const svg = document.getElementById('ov'); const SNS = 'http://www.w3.org/2000/svg';
const pv3 = new THREE.Vector3(); const scr = (p, cam = camera) => { pv3.copy(p).project(cam); return [(pv3.x * 0.5 + 0.5) * W, (-pv3.y * 0.5 + 0.5) * H]; };
const TAGS = []; for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;font-family:NSC;font-weight:900;white-space:nowrap;transform:translate(-50%,-50%);-webkit-text-stroke:12px #2A1D14;paint-order:stroke fill;display:none'; document.body.appendChild(d);
  const ln = document.createElementNS(SNS, 'line'); ln.setAttribute('stroke-width', 6); ln.setAttribute('stroke-linecap', 'round'); svg.appendChild(ln); const dot = document.createElementNS(SNS, 'circle'); dot.setAttribute('r', 11); dot.setAttribute('stroke', '#2A1D14'); dot.setAttribute('stroke-width', 4); svg.appendChild(dot); TAGS.push({ d, ln, dot }); }
let ti = 0;
function tag(p, text, a, color = '#FFC940', dx = 0, dy = -140, size = 64) {
  if (a <= 0.01) return; const T = TAGS[ti++]; const [x, y] = scr(p); const k = easeOutBack(clamp(a * 1.4));
  T.d.style.display = ''; T.d.textContent = text; T.d.style.color = color; T.d.style.fontSize = size + 'px'; T.d.style.left = (x + dx) + 'px'; T.d.style.top = (y + dy) + 'px'; T.d.style.opacity = a; T.d.style.transform = `translate(-50%,-50%) scale(${lerp(0.6, 1, k)})`;
  const len = Math.hypot(dx, dy) || 1; T.ln.setAttribute('x1', x + dx - dx / len * size * 0.6); T.ln.setAttribute('y1', y + dy - dy / len * size * 0.6); T.ln.setAttribute('x2', x); T.ln.setAttribute('y2', y); T.ln.setAttribute('stroke', color); T.ln.setAttribute('opacity', a);
  T.dot.setAttribute('cx', x); T.dot.setAttribute('cy', y); T.dot.setAttribute('fill', color); T.dot.setAttribute('opacity', a);
}
function tagsReset() { ti = 0; TAGS.forEach(T => { T.d.style.display = 'none'; T.ln.setAttribute('opacity', 0); T.dot.setAttribute('opacity', 0); }); }
const mkBox = (css) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;display:none;' + css; document.body.appendChild(d); return d; };
const REDS = [...Array(8)].map(() => mkBox('border:7px solid #FF5148;border-radius:12px;box-shadow:0 0 0 3px #2A1D14'));
const PBAR = mkBox('left:60px;width:34px;border-radius:17px;background:linear-gradient(#FF5148,#FF8A2A);box-shadow:0 0 0 5px #2A1D14');
const PIPBOX = mkBox('border:8px solid #FFC940;border-radius:24px;box-shadow:0 0 0 5px #2A1D14,0 0 0 3000px rgba(20,12,6,.45)');
const PIPTAG = mkBox('font-family:NSC;font-weight:900;font-size:42px;color:#2A1D14;background:#FFC940;padding:4px 18px;border-radius:14px;white-space:nowrap');
const ARROW = document.createElementNS(SNS, 'g'); svg.appendChild(ARROW);
ARROW.innerHTML = '<path d="M0,-110 L0,40" stroke="#2A1D14" stroke-width="40" stroke-linecap="round"/><path d="M0,-110 L0,40" stroke="#fff" stroke-width="24" stroke-linecap="round"/><path d="M-52,20 L0,90 L52,20 Z" fill="#fff" stroke="#2A1D14" stroke-width="8" stroke-linejoin="round"/>';
const ARTXT = mkBox('font-family:NSC;font-weight:900;font-size:64px;color:#fff;-webkit-text-stroke:12px #2A1D14;paint-order:stroke fill');
const DIMSK = mkBox('left:0;top:0;width:1080px;height:1920px;background:rgba(20,12,6,1)');
// HUD
const HUD = document.createElement('div'); HUD.style.cssText = 'position:absolute;left:0;right:0;top:300px;display:flex;justify-content:center;gap:18px;font-family:NSC;font-weight:900;font-size:42px;opacity:0'; document.body.appendChild(HUD);
const CHIPS = ['① 楼上拉', '② 楼下穿', '③ 松手复位'].map(s => { const c = document.createElement('div'); c.textContent = s; c.style.cssText = 'padding:10px 22px;border-radius:40px;white-space:nowrap;border:4px solid #fff'; HUD.appendChild(c); return c; });
function hud(a, step) { HUD.style.opacity = a; CHIPS.forEach((c, i) => { const on = i === step; c.style.background = on ? '#FF8A2A' : 'rgba(30,20,14,.78)'; c.style.color = on ? '#2A1D14' : 'rgba(255,255,255,.55)'; c.style.borderColor = on ? '#fff' : 'rgba(255,255,255,.35)'; c.style.transform = on ? 'scale(1.08)' : 'scale(1)'; }); }
// progress board
const PB = document.createElement('canvas'); PB.width = 252; PB.height = 292; PB.style.cssText = 'position:absolute;left:800px;top:96px;width:252px;height:292px;border-radius:16px;opacity:0;box-shadow:0 0 0 5px #2A1D14'; document.body.appendChild(PB); const pbg = PB.getContext('2d');
function board(rows, glow) { pbg.fillStyle = '#3A261A'; pbg.fillRect(0, 0, 252, 292); const cs = 20;
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const on = rows.includes(r) && PAT[r][c] === '#'; pbg.fillStyle = on ? (glow > 0 ? `rgb(255,${200 + 40 * glow | 0},${80 + 60 * glow | 0})` : '#F2C14E') : (rows.includes(r) ? '#B8322A' : '#5A3E2B'); pbg.fillRect(6 + c * cs + 1, 6 + r * cs + 1, cs - 2, cs - 2); } }
// cards (S15)
const CARDS = []; for (let r = 0; r < 6; r++) { const d = mkBox('width:720px;height:62px;border-radius:10px;background:#EAD8B0;box-shadow:0 0 0 4px #2A1D14;'); for (let c = 0; c < NC; c++) { const h = document.createElement('div'); h.style.cssText = `position:absolute;left:${28 + c * 56}px;top:15px;width:26px;height:32px;border-radius:6px;background:${PAT[r][c] === '#' ? '#2A1D14' : 'rgba(0,0,0,.08)'}`; d.appendChild(h); } CARDS.push(d); }
const READER = document.createElementNS(SNS, 'g'); svg.appendChild(READER);
READER.innerHTML = '<g fill="none" stroke="#FFF3E0" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"><rect x="300" y="300" width="480" height="300" rx="26"/><rect x="340" y="340" width="230" height="140" rx="12"/><line x1="610" y1="360" x2="740" y2="360"/><line x1="610" y1="400" x2="740" y2="400"/><line x1="610" y1="440" x2="700" y2="440"/><rect x="380" y="540" width="320" height="26" rx="8"/><circle cx="720" cy="520" r="14"/></g>';
const glowEl = mkBox('left:0;top:0;width:1080px;height:1920px;background:linear-gradient(100deg,rgba(255,220,120,0) 30%,rgba(255,220,120,.55) 50%,rgba(255,220,120,0) 70%);mix-blend-mode:screen');
const NEXT = mkBox('left:0;right:0;top:1700px;text-align:center;font-family:NSC;font-weight:900;font-size:46px;color:#FFE7B8;-webkit-text-stroke:10px #2A1D14;paint-order:stroke fill');
NEXT.textContent = '下集预告：竹子怎么变成纸？';

// ---------- headlines / captions ----------
const HL = [
  [0.1, 4.9, '<div class="big">木头织机</div><div class="mid o">怎么记花纹？</div>', 200],
  [8.6, 12.0, '<div class="mid">抬哪根，</div><div class="mid o">哪里就出花</div>', 230],
  [14.1, 15.95, '<div class="big r">上千行</div><div class="mid">每行都不同</div>', 200],
  [16.5, 19.7, '<div class="big o">花本</div><div class="sm">把花纹编成一束线</div>', 200],
  [20.5, 22.35, '<div class="mid">一根横线</div><div class="mid o">= 一行花纹</div>', 230],
  [22.6, 25.45, '<div class="mid">它勾住的</div><div class="mid o">就是要抬的线</div>', 230],
  [33.0, 34.8, '<div class="mid">一行，</div><div class="mid g">织好了！</div>', 230],
  [38.7, 40.2, '<div class="mid o">长出来了！</div>', 250],
  [40.4, 42.7, '<div class="mid">这束线</div><div class="mid o">= 一份程序</div>', 200],
  [47.2, 50.6, '<div class="big o">关注我</div><div class="sm">带你看更多</div><div class="sm">古人的巧思</div>', 200],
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
const badgeEl = document.getElementById('badge'); const flashEl = document.getElementById('flash');

// ---------- camera ----------
const CAM_M = { p: V3(QP.has('cx')?+QP.get('cx'):5.2, QP.has('cy')?+QP.get('cy'):9.2, QP.has('cz')?+QP.get('cz'):19.5), l: V3(0, QP.has('ly')?+QP.get('ly'):1.8, 0) };
const CAM_C = { p: V3(0, 0.0, 3.2), l: V3(0, -0.05, 0.99) };
function setCam(t) { const u = s5((t - 0.15) / 2.6); camera.position.lerpVectors(CAM_C.p, CAM_M.p, u); const l = V3(0, 0, 0).lerpVectors(CAM_C.l, CAM_M.l, u); camera.lookAt(l); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); }

function dimGroups(m) { for (const [mm, base, g] of DIMS) { const k = m[g] ?? 1; mm.color.copy(base).multiplyScalar(k); } }
const pipCam = new THREE.PerspectiveCamera(30, 1, 0.05, 100);
let PIP = null;

function apply(t) {
  setCam(t); tagsReset();
  const M = mechAt(t);
  // highlight groups
  const dimWarp = 1 - 0.6 * win(t, 16.3, 19.8, 0.3, 0.3) - 0.6 * win(t, 40.2, 47.3, 0.4, 0.4);
  const dimHB = 1 - 0.6 * win(t, 4.9, 16.2, 0.3, 0.3) + 0.0;
  const dimAll = 1 - 0.55 * win(t, 40.2, 47.3, 0.4, 0.4);
  dimGroups({ frame: dimAll * 0.95, hb: dimHB * dimAll, cord: dimHB * dimAll, warp: dimWarp, wt: 1, shut: 1, floor: dimAll }); DW = dimWarp; DC = dimHB * dimAll;
  setWarp(M.L, M.hi);
  // S8: cords of row0 orange
  const s8 = win(t, 22.6, 25.5, 0.25, 0.3);
  if (s8 > 0) { const hi = new Array(NC).fill(0); lifts(0).forEach(i => hi[i] = s8); setWarp(M.L, hi.map((h, i) => Math.max(h, M.hi[i]))); }
  // rungs
  const row0On = Math.max(win(t, 20.5, 25.5, 0.2, 0.3), win(t, 25.7, 32.3, 0.2, 0.3));
  let activeRow = -1; if (M.cyc && M.cyc.row >= 0 && !M.cyc.demo && t > 34) activeRow = M.cyc.row;
  RUNGS.forEach(({ me, m }, r) => {
    const used = t > 34.8 && CYC.some(c => !c.demo && c.row === r && t >= c.ld1 && c.lu0 > 34);
    let e = r === 0 ? row0On : (r === activeRow ? 1 : 0);
    const sweep = win(t, 16.5, 19.7, 0.3, 0.3) * (0.45 + 0.2 * Math.sin(t * 6 - r * 0.6));
    m.color.set(used ? '#8A7A5A' : '#D9C7A0').multiplyScalar(dimHB * dimAll); const E = Math.max(e, sweep); m.emissive.set('#FF8A2A').multiplyScalar(1.6 * E); if (E > 0.05) m.color.lerp(new THREE.Color('#FF8A2A'), E);
    const pull = (r === 0 ? 1 : 0) * (t > 25.7 && t < 32.3 ? (t < 30.45 ? s5((t - 25.9) / 2.0) : 1 - s5((t - 30.45) / 0.6)) : 0) + (r === activeRow && M.cyc ? (t < M.cyc.ld0 ? s5((t - M.cyc.lu0) / (M.cyc.lu1 - M.cyc.lu0 + 1e-3)) : 1 - s5((t - M.cyc.ld0) / (M.cyc.ld1 - M.cyc.ld0))) : 0);
    me.position.z = HB_Z + 0.02 + 0.12 * pull; me.position.y = HB_Y0 - r * HB_DY - 0.05 * pull;
    me.scale.x = me.scale.z = 0.016 * (1 + 2.0 * Math.max(e, r === activeRow ? 1 : 0));
  });
  BEADS.forEach(b => { b.visible = row0On > 0.02 && t < 32.4; b.scale.setScalar(Math.max(0.01, row0On * (1 + 0.25 * Math.sin(t * 8)))); b.position.z = RUNGS[0].me.position.z + 0.02; b.position.y = RUNGS[0].me.position.y; });
  // shuttle & weft
  SHUT.visible = M.shut !== null; if (M.shut !== null) { const z = -0.05; const sy = shedY(M.weft ? M.weft.l : 0, z); SHUT.position.set(M.shut, (sy.up + sy.lo) / 2 - 0.02, z); }
  WEFT.visible = !!M.weft; if (M.weft) { const sy = shedY(M.weft.l, M.weft.z); const y = M.weft.z > 0.1 ? lerp((sy.up + sy.lo) / 2, FELL_Y + 0.02, clamp((M.weft.z - 0.1) / 0.4)) : (sy.up + sy.lo) / 2 - 0.03; seg(WEFT, V3(-2.0, y, M.weft.z), V3(Math.max(-1.99, Math.min(M.weft.xe, 2.0)), y, M.weft.z), 0.04); }
  // cloth
  const wv = wovenAt(t); const last = CYC.filter(c => !c.demo && c.row >= 0 && t >= c.ld1).pop();
  const fl = (t > 32.2 && t < 35) ? win(t, 32.3, 34.6, 0.1, 0.5) * (0.6 + 0.4 * Math.sin((t - 32.3) * 10)) : 0;
  drawCloth(wv.rows, wv.alpha, fl);
  const gold = win(t, 38.6, 40.3, 0.15, 0.6); clothM.emissiveIntensity = 0.55 * gold;
  // HUD
  let step = -1; if (t >= 25.5 && t < 28.6) step = 0; else if (t >= 28.6 && t < 30.3) step = 1; else if (t >= 30.3 && t < 32.8) step = 2;
  hud(win(t, 25.5, 32.9, 0.25, 0.25), step);
  // board
  const rowsMain = t > 32.2 ? wovenAt(t).rows : []; PB.style.opacity = win(t, 33.0, 40.35, 0.3, 0.3); if (t > 33) board(rowsMain, gold); PB.style.transform = `scale(${lerp(0.5, 1, easeOutBack((t - 33.0) / 0.35)) * (1 + 0.08 * gold)})`;
  // tags
  tag(V3(XS[11], lerp(1.6, FELL_Y, 0.55), lerp(-1.85, FELL_Z, 0.55)), '经线', win(t, 5.7, 8.2, 0.2, 0.2), '#FFE7B8', 120, -150);
  if (M.weft && t < 8.3) tag(V3(-1.5, FELL_Y + 0.1, M.weft.z), '纬线', win(t, 7.35, 8.3, 0.2, 0.15), '#4FC3E8', -60, 170);
  tag(V3(XS[10], HB_Y0 - 0.5, HB_Z), '花本', win(t, 18.9, 19.75, 0.15, 0.15), '#FF8A2A', 130, -140);
  if (M.shut !== null && t > 28.5 && t < 30.2) tag(SHUT.position, '梭子', win(t, 28.9, 30.1, 0.15, 0.15), '#FFE7B8', 0, -140, 56);
  // red boxes (S5)
  REDS.forEach(b => b.style.display = 'none');
  if (t > 12.4 && t < 14.5 && M.cyc && M.cyc.demo && M.cyc.row > 0) { const a = clamp(M.L[M.cyc.set[0]] / LIFT * 1.5); M.cyc.set.forEach((i, k) => { if (k >= REDS.length) return; const [x, y] = scr(V3(XS[i], baseY + M.L[i], PZ)); const b = REDS[k]; b.style.display = ''; b.style.left = (x - 22) + 'px'; b.style.top = (y - 34) + 'px'; b.style.width = '44px'; b.style.height = '68px'; b.style.opacity = a; }); }
  // progress bar (S5)
  const pb = win(t, 14.1, 15.95, 0.1, 0.2); PBAR.style.display = pb > 0 ? '' : 'none'; if (pb > 0) { const hgt = 900 * s5((t - 14.1) / 0.9); PBAR.style.top = (1450 - hgt) + 'px'; PBAR.style.height = hgt + 'px'; PBAR.style.opacity = pb; PBAR.style.transform = t > 14.95 ? `translateX(${6 * Math.sin(t * 60)}px)` : ''; }
  // arrow (S9-S11 pull)
  const ar = win(t, 25.6, 30.45, 0.2, 0.15); ARROW.setAttribute('opacity', ar); ARTXT.style.display = ar > 0.01 ? '' : 'none';
  if (ar > 0.01) { const [x, y] = scr(V3(XS[0] - 0.5, HB_Y0 - 0.1, HB_Z)); const pull = s5((t - 25.9) / 2.0); ARROW.setAttribute('transform', `translate(${x},${y + 40 * pull})`); ARTXT.style.left = (x - 120) + 'px'; ARTXT.style.top = (y - 100) + 'px'; ARTXT.textContent = '拉'; ARTXT.style.opacity = ar; }
  // traveling dots S8: rendered as svg circles
  dots(t);
  // PiP schedule
  PIP = null;
  if (t >= 19.6 && t < 22.35) PIP = { a: win(t, 19.6, 22.35, 0.25, 0.25), cp: V3(0.3, HB_Y0 - 0.2, 1.6), cl: V3(0, HB_Y0 - 0.3, HB_Z), tag: '花本 · 放大' };
  if (t >= 30.1 && t < 32.85) PIP = { a: win(t, 30.1, 32.85, 0.25, 0.25), cp: V3(3.6, 1.2, 2.2), cl: V3(0.9, 0.75, PZ), tag: '松手 · 坠子把线拉回去', hideCloth: true };
  DIMSK.style.display = 'none';
  // cards S15
  cards(t);
  READER.setAttribute('opacity', win(t, 44.6, 47.3, 0.4, 0.4)); READER.setAttribute('transform', `translate(230,${-60 * (1 - s5((t - 44.5) / 0.6)) - 20})`);
  glowEl.style.display = gold > 0 ? '' : 'none'; glowEl.style.opacity = gold; glowEl.style.backgroundPosition = `${lerp(-1100, 1100, clamp((t - 38.6) / 1.2))}px 0`; glowEl.style.backgroundSize = '200% 100%'; glowEl.style.backgroundRepeat = 'no-repeat';
  NEXT.style.display = t > 47.6 ? '' : 'none'; NEXT.style.opacity = win(t, 47.7, 50.6, 0.3, 0.05);
  badgeEl.style.opacity = (win(t, 0.05, 3.5, 0.15, 0.2) + win(t, 46.9, 50.6, 0.3, 0.05)).toFixed(3);
  flashEl.style.background = '#120C08'; flashEl.style.opacity = sstep(TL.duration - 0.35, TL.duration, t).toFixed(3);
  headlines(t); captions(t);
}
const DOTS = [...Array(8)].map(() => { const c = document.createElementNS(SNS, 'circle'); c.setAttribute('r', 16); c.setAttribute('fill', '#FFE7B8'); c.setAttribute('stroke', '#FF8A2A'); c.setAttribute('stroke-width', 6); svg.appendChild(c); return c; });
function dots(t) {
  const a = win(t, 23.3, 25.45, 0.15, 0.2); const set = lifts(0);
  DOTS.forEach((c, k) => { if (k >= set.length * 2 || a <= 0) { c.setAttribute('opacity', 0); return; } const i = set[k % set.length]; const u = ((t - 23.3) / 0.9 + (k >= set.length ? 0.5 : 0)) % 1; const p = V3(XS[i], lerp(HB_BOT, baseY, u), HB_Z); const [x, y] = scr(p); c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('opacity', a * Math.min(1, u / 0.1, (1 - u) / 0.1)); });
}
function cards(t) {
  CARDS.forEach((d, r) => {
    const a = win(t, 40.5 + r * 0.12, 47.2, 0.2, 0.4); if (a <= 0) { d.style.display = 'none'; return; } d.style.display = '';
    const [sx, sy] = scr(V3(0, HB_Y0 - r * HB_DY, HB_Z));
    const u = s5((t - 40.5 - r * 0.12) / 0.7); const rise = s5((t - 42.9 - r * 0.08) / 1.2);
    const tx = 180, ty = lerp(760, 170, rise) + r * 86 - rise * r * 4;
    const sh = s5((t - 44.3) / 0.7);
    let x = lerp(sx - 360, tx, u), y = lerp(sy - 31, ty, u); let sc = lerp(0.9, 1, u);
    x = lerp(x, 40 - 162, sh); y = lerp(y, 330 + r * 52, sh); sc = lerp(sc, 0.55, sh);
    const flip = Math.sin(Math.PI * clamp((t - 40.5 - r * 0.12) / 0.5)) * 80;
    d.style.left = x + 'px'; d.style.top = y + 'px'; d.style.opacity = a; d.style.transform = `perspective(900px) rotateX(${flip}deg) scale(${sc})`;
  });
}
function renderFrame(t) {
  const sw = W * RSC, sh = H * RSC;
  renderer.setScissorTest(false); renderer.setViewport(0, 0, sw, sh); renderer.render(scene, camera);
  PIPBOX.style.display = 'none'; PIPTAG.style.display = 'none';
  if (PIP) {
    const x = 560, y = 900, s = 470; const keepC = CLOTH.visible; if (PIP.hideCloth) { CLOTH.visible = false; clothTop.visible = false; }
    pipCam.position.copy(PIP.cp); pipCam.lookAt(PIP.cl); pipCam.updateProjectionMatrix(); pipCam.updateMatrixWorld(true);
    renderer.setScissorTest(true); const gx = x * RSC, gy = (H - y - s) * RSC, gs = s * RSC; renderer.setViewport(gx, gy, gs, gs); renderer.setScissor(gx, gy, gs, gs);
    const bg = scene.background; renderer.render(scene, pipCam); renderer.setScissorTest(false); CLOTH.visible = keepC; clothTop.visible = true;
    PIPBOX.style.display = ''; PIPBOX.style.left = (x - 8) + 'px'; PIPBOX.style.top = (y - 8) + 'px'; PIPBOX.style.width = s + 'px'; PIPBOX.style.height = s + 'px'; PIPBOX.style.opacity = PIP.a;
    PIPTAG.style.display = ''; PIPTAG.style.left = (x + 14) + 'px'; PIPTAG.style.top = (y + 14) + 'px'; PIPTAG.textContent = PIP.tag; PIPTAG.style.opacity = PIP.a;
  }
}
window.seekTo = async (t) => { apply(t); scene.updateMatrixWorld(true); renderFrame(t); renderer.getContext().finish(); return true; };
window.__duration = TL.duration;
await document.fonts.ready; window.__ready = true;
