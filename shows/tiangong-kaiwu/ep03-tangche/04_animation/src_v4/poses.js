const POSES = {
  feed: { LeftArm: [0, 1.0, -0.25], RightArm: [0, 1.0, -0.25], LeftForeArm: [0, 0.45, 0], RightForeArm: [0, 0.45, 0], Spine: [0.25, 0, 0] },
  chew: { RightArm: [0, 1.05, -0.35], RightForeArm: [0, 2.3, 0], Head: [0.12, 0, 0] },
  sit: { LeftUpLeg: [1.15, 0, 0], RightUpLeg: [1.15, 0, 0], LeftLeg: [1.35, 0, 0], RightLeg: [1.35, 0, 0], Spine: [0.15, 0, 0], LeftArm: [0, 0.4, -0.1], LeftForeArm: [0, 0.9, 0] },
  smashUp: { LeftArm: [0, 2.7, -0.1], RightArm: [0, 2.7, -0.1], LeftForeArm: [0, 0.2, 0], RightForeArm: [0, 0.2, 0], Spine: [-0.12, 0, 0] },
  smashDown: { LeftArm: [0, 0.95, -0.2], RightArm: [0, 0.95, -0.2], Spine: [0.65, 0, 0], Head: [-0.2, 0, 0] },
  cheer: { LeftArm: [0, 0.3, 2.3], RightArm: [0, 0.3, 2.3], LeftForeArm: [0, 0, 0.3], RightForeArm: [0, 0, 0.3] },
  fold: { LeftArm: [0, 0.35, -0.3], RightArm: [0, 0.35, -0.3], LeftForeArm: [0, 1.4, 0], RightForeArm: [0, 1.4, 0], Spine: [0.35, 0, 0] },
  throwBack: { RightArm: [0, -0.9, 0.2], Spine: [0, -0.3, 0] },
  throwFwd: { RightArm: [0, 1.6, 0], Spine: [0.2, 0.3, 0] },
  lift: { LeftArm: [0, 0.5, 1.6], RightArm: [0, 0.5, 1.6], LeftForeArm: [0, 0, 0.8], RightForeArm: [0, 0, 0.8] },
  point: { RightArm: [0, 1.4, 0.3] },
};
// axis fix: model faces +z; forward arm raise / elbow flex is -y, forward bend/hip flex is -x
for (const k in POSES) for (const b in POSES[k]) { const e = POSES[k][b]; if (/(Arm|ForeArm)$/.test(b)) POSES[k][b] = [e[0], -e[1], e[2]]; if (/^(Spine|Head|LeftUpLeg|RightUpLeg)$/.test(b)) POSES[k][b] = [-e[0], e[1], e[2]]; }
// right-side bones were written with left-side semantics (y forward/flex, z outward); mirror them
for (const k in POSES) for (const b in POSES[k]) if (/^Right(Arm|ForeArm|Hand|Shoulder)$/.test(b)) { const e = POSES[k][b]; POSES[k][b] = [e[0], -e[1], -e[2]]; }
