
// =================== farmer (mannequin rig, recoloured) ===================
const GL = await new GLTFLoader().loadAsync('models/Xbot.glb');
function makeFarmer() {
  const root = new THREE.Group(); scene.add(root);
  const m = GL.scene; root.add(m);
  const clothM = new THREE.MeshStandardMaterial({ color: '#56606C', roughness: 0.85 });
  const skinM = new THREE.MeshStandardMaterial({ color: '#C9976E', roughness: 0.7 });
  m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; o.material = o.name.includes('Joints') ? skinM : clothM; } });
  const bones = {}; m.traverse(o => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
  // bamboo hat
  const hatM = new THREE.MeshStandardMaterial({ color: '#D8BD7A', roughness: 0.9, side: THREE.DoubleSide });
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.13, 24, 1, true), hatM); hat.castShadow = true;
  const H = bones.Head; H.add(hat); hat.position.set(0, 0.17 / H.getWorldScale(new THREE.Vector3()).y, 0); hat.scale.setScalar(1 / H.getWorldScale(new THREE.Vector3()).y);
  const mixer = new THREE.AnimationMixer(m); const clips = {}; for (const c of GL.animations) clips[c.name] = mixer.clipAction(c);
  ['idle', 'walk'].forEach(n => { clips[n].play(); clips[n].setEffectiveWeight(0); });
  const rest = {}; for (const k in bones) rest[k] = bones[k].quaternion.clone();
  return { root, m, bones, mixer, clips, hat, rest };
}
const FM = makeFarmer();
const _qq = new THREE.Quaternion();
// pose: {bone:[x,y,z]} local euler offsets, weighted
function applyPose(P, w = 1) { for (const k in P) { const b = FM.bones[k]; if (!b) continue; const e = P[k]; _qq.setFromEuler(_e.set(e[0] * w, e[1] * w, e[2] * w)); b.quaternion.multiply(_qq); } }
function setFarmer(t, x, z, heading, walkW, walkPhaseT, poses) {
  FM.root.position.set(x, 0, z); FM.root.rotation.y = heading;
  FM.clips.idle.setEffectiveWeight(1 - walkW); FM.clips.walk.setEffectiveWeight(walkW);
  FM.clips.idle.time = t % FM.clips.idle.getClip().duration; FM.clips.walk.time = walkPhaseT % FM.clips.walk.getClip().duration;
  if (FM.base) for (const k in FM.bones) FM.bones[k].quaternion.copy(FM.base[k]);
  FM.mixer.update(0);
  FM.base = FM.base || {}; for (const k in FM.bones) (FM.base[k] = FM.base[k] || new THREE.Quaternion()).copy(FM.bones[k].quaternion);
  for (const [P, w] of poses) if (w > 0.001) applyPose(P, w);
  FM.root.updateMatrixWorld(true);
}
