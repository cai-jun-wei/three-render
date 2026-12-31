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
