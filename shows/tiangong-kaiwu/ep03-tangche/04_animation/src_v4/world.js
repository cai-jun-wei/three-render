
// =================== world ===================
const ZC = 1.2, ZR = -1.0, R0 = 0.32, CX = 0.345, RB = 0.14, RT = 1.55, CY = 0.85;
const JX = 1.1, JY0 = -1.95, JY1 = -0.55;
const soilM = pbr('tex4/red_laterite_soil_stones', [10, 1.6], { color: '#E0B890' }, 'nor_gl');
const dirtM = pbr('tex4/brown_mud_leaves_01', [16, 12], { color: '#D9C2A0' }, 'nor_gl');
const stoneM = pbr('tex/stone', [1.5, 1], { color: '#E4D8C4' });
const woodM = pbr('tex/plank', [1, 1], { color: '#E2BE94' });
const barkM = pbr('tex/bark', [1, 2], { color: '#CFAE86' });
const rollM = pbr('tex/roll', [2, 1], { color: '#E8B888' });
// top ground
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(40, 32), dirtM); g.rotation.x = -Math.PI / 2; g.position.set(0, 0, ZC - 16); g.receiveShadow = true; scene.add(g); }
// jar profile (outer), inner = outer - wall
const JP = [[0.0, JY0], [0.36, JY0], [0.46, JY0 + 0.25], [0.55, -1.15], [0.56, -0.95], [0.46, -0.72], [0.3, -0.6], [0.27, JY1]];
const jr = y => { for (let i = 0; i < JP.length - 1; i++) if (y <= JP[i + 1][1]) { const u = (y - JP[i][1]) / (JP[i + 1][1] - JP[i][1]); return lerp(JP[i][0], JP[i + 1][0], u); } return JP[JP.length - 1][0]; };
const JW = 0.05; const jri = y => Math.max(0, jr(y) - JW);
// soil face with holes (jar + pipe trench)
{ const s = new THREE.Shape(); s.moveTo(-20, -6); s.lineTo(20, -6); s.lineTo(20, 0); s.lineTo(JX + 0.08, 0); s.lineTo(JX + 0.08, -0.5);
  // jar right side down, around bottom, up left side
  const N = 40; for (let i = N; i >= 0; i--) { const y = lerp(JY0, -0.5, i / N); s.lineTo(JX + Math.max(jr(Math.min(y, JY1)), 0.08), y); }
  for (let i = 0; i <= N; i++) { const y = lerp(JY0, -0.5, i / N); s.lineTo(JX - Math.max(jr(Math.min(y, JY1)), 0.08), y); }
  s.lineTo(JX - 0.08, -0.5); s.lineTo(JX - 0.08, 0); s.lineTo(-20, 0); s.lineTo(-20, -6);
  const g = new THREE.ShapeGeometry(s, 4); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 40 + 0.5, p.getY(i) / 6 + 1);
  const f = new THREE.Mesh(g, soilM); f.position.z = ZC; f.receiveShadow = true; scene.add(f);
  // topsoil band + slight dark edge
  const band = new THREE.Mesh(new THREE.PlaneGeometry(40, 0.18), new THREE.MeshStandardMaterial({ color: '#5A3E28', roughness: 1, transparent: true, opacity: 0.55 })); band.position.set(0, -0.09, ZC + 0.002); scene.add(band);
  // cavity back wall (dark) behind the holes
  const cav = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.0), new THREE.MeshStandardMaterial({ color: '#4A2E1E', roughness: 1 })); cav.position.set(JX, -1.0, ZC - 0.6); scene.add(cav); }
// jar: back half, inner surface visible, cut rim strip
const clayM = new THREE.MeshStandardMaterial({ color: '#8E5A3A', roughness: 0.7, side: THREE.DoubleSide });
const clayIn = new THREE.MeshStandardMaterial({ color: '#6E4029', roughness: 0.8, side: THREE.DoubleSide });
{ const pts = JP.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y)); const out = new THREE.Mesh(new THREE.LatheGeometry(pts, 40, Math.PI / 2, Math.PI), clayM); out.position.set(JX, 0, ZC); scene.add(out);
  const pin = JP.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r - JW), Math.max(y, JY0 + JW))); const inn = new THREE.Mesh(new THREE.LatheGeometry(pin, 40, Math.PI / 2, Math.PI), clayIn); inn.position.set(JX, 0, ZC); scene.add(inn);
  // rim strip at the cut plane (both sides + bottom)
  const s = new THREE.Shape(); const N = 40; for (let i = 0; i <= N; i++) { const y = lerp(JY0, JY1, i / N); s[i ? 'lineTo' : 'moveTo'](JX + jr(y), y); }
  for (let i = N; i >= 0; i--) { const y = lerp(JY0 + JW, JY1, i / N); s.lineTo(JX + jri(y), y); } s.lineTo(JX - jri(JY0 + JW), JY0 + JW);
  for (let i = 0; i <= N; i++) { const y = lerp(JY0 + JW, JY1, i / N); s.lineTo(JX - jri(y), y); } for (let i = N; i >= 0; i--) { const y = lerp(JY0, JY1, i / N); s.lineTo(JX - jr(y), y); }
  const rim = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: '#B27A52', roughness: 0.8 })); rim.position.z = ZC + 0.003; scene.add(rim); }
// juice in jar: front cut face + back half body + surface
const juiceM = new THREE.MeshPhysicalMaterial({ color: '#C8C23A', roughness: 0.15, clearcoat: 1, emissive: '#5A5208', emissiveIntensity: 0.25 });
const juiceFaceM = new THREE.MeshStandardMaterial({ color: '#B9B030', roughness: 0.35, emissive: '#4A4406', emissiveIntensity: 0.3 });
const JFACE = new THREE.Mesh(new THREE.BufferGeometry(), juiceFaceM); JFACE.position.z = ZC + 0.004; scene.add(JFACE);
const JSURF = new THREE.Mesh(new THREE.CircleGeometry(1, 48, 0, Math.PI).rotateX(-Math.PI / 2), juiceM); scene.add(JSURF); // half disc toward -z after rotation? fix below

function setJar(level) { // level 0..1 of the inner height
  const y1 = lerp(JY0 + JW, JY1 - 0.1, level); JFACE.visible = JSURF.visible = level > 0.01; if (!JFACE.visible) return;
  const s = new THREE.Shape(); const N = 30; for (let i = 0; i <= N; i++) { const y = lerp(JY0 + JW, y1, i / N); s[i ? 'lineTo' : 'moveTo'](JX + jri(y), y); }
  for (let i = N; i >= 0; i--) { const y = lerp(JY0 + JW, y1, i / N); s.lineTo(JX - jri(y), y); }
  JFACE.geometry.dispose(); JFACE.geometry = new THREE.ShapeGeometry(s); const r = jri(y1); JSURF.scale.set(r, 1, r); JSURF.position.set(JX, y1, ZC); }
// pipe (bamboo, back half) in a trench
const bambooM = new THREE.MeshStandardMaterial({ color: '#B9A257', roughness: 0.6, side: THREE.DoubleSide });
{ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 16, 1, true, Math.PI / 2, Math.PI), bambooM); p.position.set(JX, -0.27, ZC); scene.add(p);
  for (const y of [-0.1, -0.42]) { const n = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 6, 16, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI), bambooM); n.position.set(JX, y, ZC); scene.add(n); } }
// ---------- mill ----------
const MILL = new THREE.Group(); scene.add(MILL);
const SLAB = box(2.3, RB, 1.7, stoneM, 0, RB / 2, ZR, MILL);
const rollers = [-1, 1].map((s, k) => { const g = new THREE.Group(); g.position.set(s * CX, 0, ZR); MILL.add(g);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(R0, R0, RT - RB - 0.12, 40), rollM); c.position.y = (RB + RT - 0.12) / 2; c.castShadow = true; c.receiveShadow = true; g.add(c);
  const ironM = new THREE.MeshStandardMaterial({ color: '#3A3430', roughness: 0.45, metalness: 0.7 });
  for (const y of [RB + 0.12, RT - 0.28]) { const h = new THREE.Mesh(new THREE.TorusGeometry(R0 + 0.004, 0.016, 8, 48).rotateX(Math.PI / 2), ironM); h.position.y = y; g.add(h); }
  const teeth = new THREE.Group(); teeth.position.y = RT - 0.07; g.add(teeth);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(R0 - 0.03, R0 - 0.03, 0.14, 32), woodM); teeth.add(hub);
  for (let i = 0; i < 12; i++) { const a = (i + (k ? 0.5 : 0)) / 12 * Math.PI * 2; const tb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.08), woodM); tb.position.set(Math.cos(a) * (R0 + 0.02), 0, -Math.sin(a) * (R0 + 0.02)); tb.rotation.y = a; tb.castShadow = true; teeth.add(tb); }
  const ax = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, k === 0 ? 1.05 : 0.8, 12), barkM); ax.position.y = RT + (k === 0 ? 0.52 : 0.4); g.add(ax);
  return { g, c, teeth, ax }; });
const FRAME = new THREE.Group(); MILL.add(FRAME);
box(0.16, 2.2, 0.2, woodM, -1.05, 1.1, ZR, FRAME); box(0.16, 2.2, 0.2, woodM, 1.05, 1.1, ZR, FRAME); box(2.4, 0.16, 0.24, woodM, 0, 2.18, ZR, FRAME);
// pole + rope + ox
const POLE = new THREE.Group(); POLE.position.set(-CX, 2.52, ZR); MILL.add(POLE);
const PR = 1.75; { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, PR + 0.15, 10).rotateZ(Math.PI / 2), barkM); p.position.set((PR + 0.15) / 2, 0, 0); p.castShadow = true; POLE.add(p);
  const r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.3, 6), new THREE.MeshStandardMaterial({ color: '#C9A86A', roughness: 1 })); r.position.set(PR, -0.65, 0); POLE.add(r); }
const OX = new THREE.Group(); scene.add(OX);
{ const oxM = new THREE.MeshStandardMaterial({ color: '#6E4A30', roughness: 0.85 }), oxL = new THREE.MeshStandardMaterial({ color: '#C2A080', roughness: 0.8 }), oxD = new THREE.MeshStandardMaterial({ color: '#221912', roughness: 0.6 }), hornM = new THREE.MeshStandardMaterial({ color: '#EDE2CC', roughness: 0.5 });
  const S = new THREE.Group(); S.scale.setScalar(0.8); OX.add(S); OX.userData.S = S;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.95, 8, 16).rotateX(Math.PI / 2), oxM); body.position.y = 1.05; body.scale.set(1, 1.05, 1); body.castShadow = true; S.add(body);
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), oxM); hump.position.set(0, 1.42, -0.5); hump.scale.set(1, 0.7, 1.2); S.add(hump);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.42, 0.55, 3, 0.12), oxM); head.position.set(0, 1.2, -1.02); head.rotation.x = 0.45; head.castShadow = true; S.add(head);
  const snout = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.25, 0.2, 3, 0.08), oxL); snout.position.set(0, 1.0, -1.25); snout.rotation.x = 0.45; S.add(snout);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 10), hornM); h.position.set(s * 0.21, 1.45, -0.95); h.rotation.z = -s * 0.9; S.add(h);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), oxM); e.scale.set(1.4, 0.6, 0.8); e.position.set(s * 0.26, 1.3, -0.92); S.add(e);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), oxD); eye.position.set(s * 0.18, 1.3, -1.2); S.add(eye); }
  const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 10).rotateZ(Math.PI / 2), barkM); yoke.position.set(0, 1.55, -0.72); S.add(yoke);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.012, 0.6, 6), oxM); tail.position.set(0, 0.9, 0.95); tail.rotation.x = 0.25; S.add(tail);
  OX.userData.legs = [[-0.22, -0.55, 0], [0.22, -0.55, Math.PI], [-0.22, 0.55, Math.PI], [0.22, 0.55, 0]].map(([x, z, ph]) => { const g = new THREE.Group(); g.position.set(x, 0.85, z); S.add(g); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.78, 10), oxM); l.position.y = -0.39; l.castShadow = true; g.add(l); const hf = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 10), oxD); hf.position.y = -0.8; g.add(hf); return { g, ph }; }); }
function setOx(x, z, heading, walkPhase, vis = true) { OX.visible = vis; OX.position.set(x, 0, z); OX.rotation.y = heading; OX.userData.legs.forEach(L => L.g.rotation.x = 0.45 * Math.sin(walkPhase + L.ph)); OX.userData.S.position.y = 0.025 * Math.abs(Math.sin(walkPhase)); }
// cane pile next to feeder (inside the ox circle)
const caneStalkM = new THREE.MeshStandardMaterial({ color: '#4E7A2C', roughness: 0.5 });
{ const pr = rng(31); for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.9, 10).rotateX(Math.PI / 2), caneStalkM); c.position.set(-0.78 + (i % 4) * 0.1, 0.045 + Math.floor(i / 4) * 0.08, -0.05 + pr() * 0.1); c.rotation.y = (pr() - 0.5) * 0.2; c.castShadow = true; MILL.add(c); } }
// ---------- yard (first attempts) ----------
const YX = -4.3;
const YARD = new THREE.Group(); scene.add(YARD);
box(0.42, 0.42, 0.34, woodM, YX, 0.21, 0.15, YARD); // stool
const BOWL = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0], [0.12, 0.01], [0.16, 0.08], [0.15, 0.085], [0.11, 0.02], [0.001, 0.02]].map(([a, b]) => new THREE.Vector2(a, b)), 24), new THREE.MeshStandardMaterial({ color: '#E8E0D0', roughness: 0.35, side: THREE.DoubleSide })); BOWL.position.set(YX + 0.55, 0, 0.55); YARD.add(BOWL);
const BOWLJ = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20).rotateX(-Math.PI / 2), juiceM); BOWLJ.position.set(YX + 0.55, 0.025, 0.55); YARD.add(BOWLJ);
const ROCK = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), stoneM); ROCK.scale.set(1.2, 0.8, 1); ROCK.castShadow = true; YARD.add(ROCK);
const YCANE = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.0, 10), caneStalkM); YCANE.castShadow = true; YARD.add(YCANE); // handheld cane
const SMASHC = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.9, 10).rotateZ(Math.PI / 2), caneStalkM); SMASHC.position.set(YX + 0.75, 0.045, 0.45); YARD.add(SMASHC);
const STAIN = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#6A5020', roughness: 0.6, transparent: true, opacity: 0.7 })); STAIN.position.set(YX + 0.75, 0.004, 0.55); YARD.add(STAIN);
const SEEP = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshStandardMaterial({ color: '#5A3A12', roughness: 0.6, transparent: true, opacity: 0.6 })); SEEP.position.set(YX + 0.75, -0.05, ZC + 0.006); scene.add(SEEP);
// ---------- fire pit ----------
const FX = -1.75, FZ = 0.55; const FIRE = new THREE.Group(); FIRE.position.set(FX, 0, FZ); scene.add(FIRE);
{ for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), stoneM); s.position.set(Math.cos(a) * 0.22, 0.04, Math.sin(a) * 0.22); s.castShadow = true; FIRE.add(s); }
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 6).rotateZ(Math.PI / 2), barkM); l.position.y = 0.05; l.rotation.y = i * 0.8; FIRE.add(l); } }
const flameM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#FF9A30').multiplyScalar(1.6), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const FLAMES = [...Array(5)].map((_, i) => { const f = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 8, 1, true), flameM); f.position.set((i - 2) * 0.05, 0.15, (i % 2 - 0.5) * 0.06); FIRE.add(f); return f; });
const fireLight = new THREE.PointLight(0xFF9040, 0, 2.5); fireLight.position.set(0, 0.35, 0); FIRE.add(fireLight);
function setFire(t, amt) { FLAMES.forEach((f, i) => { const k = amt * (0.7 + 0.3 * Math.sin(t * 17 + i * 2.1)); f.visible = amt > 0.02; f.scale.set(0.8 + 0.4 * k, 0.2 + 1.6 * k, 0.8 + 0.4 * k); f.position.y = 0.05 + 0.15 * k; }); fireLight.intensity = 2.0 * amt; }
// ---------- background: cane field, hills, clouds ----------
{ const pr = rng(77); const N = 650; const st = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.035, 2.4, 5), new THREE.MeshStandardMaterial({ color: '#93A957', roughness: 0.7 }), N);
  const lf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.09, 1.3).translate(0, 0.65, 0), new THREE.MeshStandardMaterial({ color: '#86AE4E', roughness: 0.8, side: THREE.DoubleSide }), N * 3);
  let k = 0; for (let i = 0; i < N; i++) { const x = -16 + pr() * 32, z = -7 - pr() * 10, h = 0.75 + pr() * 0.3; _m.compose(_p.set(x, 1.2 * h, z), _q.setFromEuler(_e.set((pr() - 0.5) * 0.12, 0, (pr() - 0.5) * 0.12)), _s.set(1, h, 1)); st.setMatrixAt(i, _m);
    for (let j = 0; j < 3; j++) { _m.compose(_p.set(x, (1.6 + pr() * 0.7) * h, z), _q.setFromEuler(_e.set(0.9 + pr() * 0.6, pr() * 6.28, 0, 'YXZ')), _s.set(1, 1, 1)); lf.setMatrixAt(k++, _m); } }
  st.castShadow = true; scene.add(st); scene.add(lf);
  const hillM = new THREE.MeshStandardMaterial({ color: '#7E9C62', roughness: 1 }); const pr2 = rng(5);
  for (let i = 0; i < 7; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), hillM); h.scale.set(10 + pr2() * 10, 3 + pr2() * 4, 6); h.position.set(-40 + i * 13, -1, -40 - pr2() * 10); scene.add(h); }
  const cc = document.createElement('canvas'); cc.width = cc.height = 128; const g = cc.getContext('2d'); for (let i = 0; i < 9; i++) { const x = 30 + Math.random() * 68, y = 50 + Math.random() * 30, r = 18 + Math.random() * 22; const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); }
  const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace; const cm = new THREE.SpriteMaterial({ map: ct, transparent: true, depthWrite: false, fog: false });
  for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(cm); s.scale.set(14 + pr2() * 10, 7 + pr2() * 4, 1); s.position.set(-30 + i * 8 + pr2() * 4, 9 + pr2() * 6, -55); scene.add(s); } }
