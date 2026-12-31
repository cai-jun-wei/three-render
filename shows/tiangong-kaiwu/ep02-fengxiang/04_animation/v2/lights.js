// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0xFFE3C2, 0x3A2A20, 0.55));
const key = new THREE.DirectionalLight(0xFFD7A8, 3.2); key.position.set(-4, 7, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 25 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 4; scene.add(key);
const rim = new THREE.DirectionalLight(0xA8C8FF, 1.4); rim.position.set(5, 4, -6); scene.add(rim);
const inner = new THREE.PointLight(0xFFB070, 2.5, 4, 2); inner.position.set(0, 1.7, 0.2); scene.add(inner);
const fl = new THREE.PointLight(0xFF8A3A, 1.2, 3, 2); fl.position.set(0, 0.0, 0.5); scene.add(fl);
const dl = new THREE.PointLight(0xFFC890, 0.9, 3, 2); dl.position.set(0, 0.6, 1.3); scene.add(dl);
const cl = new THREE.PointLight(0xFFC890, 1.8, 3, 2); cl.position.set(-0.8, 1.6, 0.9); scene.add(cl);

const lowFill = new THREE.DirectionalLight(0xFFD6B0, 0.6); lowFill.position.set(1, 0.6, 6); scene.add(lowFill);
