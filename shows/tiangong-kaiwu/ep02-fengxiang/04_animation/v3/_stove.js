// ---------- stove ----------
const STOVE = new THREE.Group(); STOVE.position.set(0, 0, 2.55); B.add(STOVE);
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
add(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 20).rotateX(Math.PI / 2), ironRust, B, 0, 0.27, 1.78);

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

