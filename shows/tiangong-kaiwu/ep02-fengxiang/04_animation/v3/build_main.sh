cd /workspace/work/tiangong-ep02 && python3 - <<'PY'
d='v3/'
mp=open(d+'main_part.js').read()
mo=open(d+'_motes.js').read().replace("put(tmp, C_OUT, 1.4 * Math.sin(u * Math.PI) ** 0.5)","put(tmp, C_OUT, 2.2 * Math.sin(u * Math.PI) ** 0.5)")
st=open(d+'_stove.js').read().replace("const STOVE = new THREE.Group(); STOVE.position.set(0, 0, 2.55); B.add(STOVE);","const STOVE = new THREE.Group(); STOVE.position.set(-2.65, 0, 0); STOVE.rotation.y = -Math.PI / 2; B.add(STOVE);").replace("add(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 20).rotateX(Math.PI / 2), ironRust, B, 0, 0.27, 1.78);\n","")
cap=open(d+'_capt.js').read(); i=mp.index("const flashEl"); mp=mp[:i]+cap+mp[i:]
open(d+'anim.js','w').write(open(d+'_helpers.js').read()+open(d+'core.js').read()+mo+st+mp)
open(d+'main.js','w').write(open(d+'model.js').read()+open(d+'lights.js').read()+open(d+'anim.js').read())
PY
