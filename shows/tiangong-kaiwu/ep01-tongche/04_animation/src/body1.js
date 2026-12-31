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
