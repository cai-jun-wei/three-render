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
    tmp.set(px - sg * 0.3 + sg * 0.6 * u, BY1 - 0.06 + 0.035 * Math.sin(u * Math.PI), (c - 0.5) * 0.9); put(tmp, C_OUT, 1.4 * Math.sin(u * Math.PI) ** 0.5); }
  MIM.count = n; MIM.instanceMatrix.needsUpdate = true; MIM.instanceColor.needsUpdate = true;
}

// ---------- falling feather ----------
const FALL = (() => { const m = new THREE.Mesh(featherGeo(0.3, 0.11), new THREE.MeshStandardMaterial({ map: featherTex, side: THREE.DoubleSide, roughness: 0.75 })); const g = new THREE.Group(); g.add(m); m.position.y = -0.15; B.add(g); return g; })();
const TOPM = TOP.children.filter(c => c.isMesh); TOPM.forEach(m => { m.material = m.material.clone(); m.material.transparent = true; });
const featherMeshes = []; FE.children.forEach(c => featherMeshes.push(c));

