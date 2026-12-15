import * as THREE from 'three';
import { KitPatternId } from '../types/game';
import { createJerseyTexture } from './textures';

export type PlayerAnimState =
  | 'idle'
  | 'run'
  | 'kick'
  | 'tackle'
  | 'celebrate'
  | 'celebrate_mate'
  | 'gk_despair'
  | 'slump';

export interface PlayerVisualSpec {
  jerseyNumber: number;
  kitPrimary: string;
  kitSecondary: string;
  kitPattern?: KitPatternId;
  shortsColor?: string;
  socksColor?: string;
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'spiky' | 'curly' | 'sweatband' | 'bun';
  isGoalkeeper?: boolean;
}

export interface ArticulatedPlayerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  activeRing: THREE.Mesh;
  passRing: THREE.Mesh;
  pressRing: THREE.Mesh;
  animPhase: number;
  disposables: Array<{ dispose: () => void }>;
}

export function buildArticulatedPlayer(
  spec: PlayerVisualSpec,
  shadowTexture: THREE.Texture,
  anisotropy: number
): ArticulatedPlayerRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const root = new THREE.Group();

  // Soft contact shadow directly on the ground
  const shadowGeo = new THREE.PlaneGeometry(1.5, 1.5);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.03;
  root.add(shadowMesh);
  disposables.push(shadowGeo, shadowMat);

  // Active player selection ring
  const ringGeo = new THREE.RingGeometry(0.62, 0.8, 32);
  const activeMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const activeRing = new THREE.Mesh(ringGeo, activeMat);
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.04;
  activeRing.visible = false;
  root.add(activeRing);

  const passRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  const passRing = new THREE.Mesh(ringGeo, passRingMat);
  passRing.rotation.x = -Math.PI / 2;
  passRing.position.y = 0.04;
  passRing.visible = false;
  root.add(passRing);

  const pressRingGeo = new THREE.RingGeometry(0.66, 0.9, 32);
  const pressRingMat = new THREE.MeshBasicMaterial({
    color: 0xff4500,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const pressRing = new THREE.Mesh(pressRingGeo, pressRingMat);
  pressRing.rotation.x = -Math.PI / 2;
  pressRing.position.y = 0.045;
  pressRing.visible = false;
  root.add(pressRing);
  disposables.push(ringGeo, activeMat, passRingMat, pressRingGeo, pressRingMat);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.95;
  root.add(bodyPivot);

  const primaryColor = spec.isGoalkeeper ? '#10b981' : spec.kitPrimary;
  const secondaryColor = spec.isGoalkeeper ? '#fef08a' : spec.kitSecondary;
  const pattern: KitPatternId = spec.isGoalkeeper ? 'classic' : spec.kitPattern || 'classic';

  const jerseyTex = createJerseyTexture(
    spec.jerseyNumber,
    primaryColor,
    secondaryColor,
    anisotropy,
    pattern
  );
  disposables.push(jerseyTex);

  const skinMat = new THREE.MeshStandardMaterial({
    color: spec.skinTone,
    roughness: 0.58,
    metalness: 0.02,
  });
  const jerseyMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    roughness: 0.48,
    metalness: 0.06,
  });
  const plainKitMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    roughness: 0.5,
    metalness: 0.05,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: spec.isGoalkeeper ? '#064e3b' : spec.shortsColor || '#1e1b4b',
    roughness: 0.65,
    metalness: 0.04,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: spec.isGoalkeeper ? secondaryColor : spec.socksColor || secondaryColor,
    roughness: 0.55,
    metalness: 0.05,
  });
  const cleatMat = new THREE.MeshStandardMaterial({
    color: spec.isGoalkeeper ? '#f43f5e' : '#fbbf24',
    roughness: 0.25,
    metalness: 0.35,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: spec.hairColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.15,
    metalness: 0.1,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.3,
    metalness: 0.05,
  });
  const sweatbandMat = new THREE.MeshStandardMaterial({
    color: '#f43f5e',
    roughness: 0.45,
    metalness: 0.1,
  });

  disposables.push(
    skinMat,
    jerseyMat,
    plainKitMat,
    shortsMat,
    sockMat,
    cleatMat,
    hairMat,
    eyeMat,
    whiteMat,
    sweatbandMat
  );

  // 1. Torso (Jersey with number)
  const torsoGeo = new THREE.BoxGeometry(0.68, 0.74, 0.38);
  const torsoMesh = new THREE.Mesh(torsoGeo, [
    plainKitMat,
    plainKitMat,
    plainKitMat,
    plainKitMat,
    jerseyMat,
    jerseyMat,
  ]);
  torsoMesh.position.y = 0.26;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  bodyPivot.add(torsoMesh);
  disposables.push(torsoGeo);

  // Collar trim
  const collarGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.09, 12);
  const collarMesh = new THREE.Mesh(collarGeo, whiteMat);
  collarMesh.position.y = 0.65;
  bodyPivot.add(collarMesh);
  disposables.push(collarGeo);

  // Shorts waist
  const pelvisGeo = new THREE.BoxGeometry(0.64, 0.28, 0.36);
  const pelvisMesh = new THREE.Mesh(pelvisGeo, shortsMat);
  pelvisMesh.position.y = -0.18;
  pelvisMesh.castShadow = true;
  bodyPivot.add(pelvisMesh);
  disposables.push(pelvisGeo);

  // 2. Head Group (Head + Eyes + Hair/Sweatband)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.94;
  bodyPivot.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.28, 18, 16);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headGroup.add(headMesh);
  disposables.push(headGeo);

  // Eyes (+Z is player forward facing)
  const eyeWhiteGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const pupilGeo = new THREE.SphereGeometry(0.032, 8, 8);
  [-0.095, 0.095].forEach((ex) => {
    const ew = new THREE.Mesh(eyeWhiteGeo, whiteMat);
    ew.position.set(ex, 0.03, 0.23);
    headGroup.add(ew);

    const ep = new THREE.Mesh(pupilGeo, eyeMat);
    ep.position.set(ex, 0.03, 0.268);
    headGroup.add(ep);
  });
  disposables.push(eyeWhiteGeo, pupilGeo);

  // Hair variations
  const capGeo = new THREE.SphereGeometry(0.295, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const hairCap = new THREE.Mesh(capGeo, hairMat);
  hairCap.rotation.x = -0.15;
  hairCap.position.y = 0.02;
  hairCap.castShadow = true;
  headGroup.add(hairCap);
  disposables.push(capGeo);

  if (spec.hairStyle === 'spiky') {
    const spikeGeo = new THREE.ConeGeometry(0.09, 0.22, 7);
    for (let i = -1; i <= 1; i++) {
      const spike = new THREE.Mesh(spikeGeo, hairMat);
      spike.position.set(i * 0.11, 0.31, 0.02);
      spike.rotation.z = -i * 0.28;
      headGroup.add(spike);
    }
    disposables.push(spikeGeo);
  } else if (spec.hairStyle === 'curly') {
    const puffGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const offsets = [
      [-0.18, 0.22, 0.05],
      [0, 0.28, 0.05],
      [0.18, 0.22, 0.05],
      [-0.22, 0.12, -0.1],
      [0.22, 0.12, -0.1],
    ];
    offsets.forEach(([x, y, z]) => {
      const puff = new THREE.Mesh(puffGeo, hairMat);
      puff.position.set(x, y, z);
      headGroup.add(puff);
    });
    disposables.push(puffGeo);
  } else if (spec.hairStyle === 'sweatband') {
    const bandGeo = new THREE.CylinderGeometry(0.295, 0.295, 0.085, 18, 1, true);
    const band = new THREE.Mesh(bandGeo, sweatbandMat);
    band.position.y = 0.11;
    headGroup.add(band);
    disposables.push(bandGeo);
  } else if (spec.hairStyle === 'bun') {
    const bunGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const bun = new THREE.Mesh(bunGeo, hairMat);
    bun.position.set(0, 0.24, -0.22);
    headGroup.add(bun);
    disposables.push(bunGeo);
  }

  // 3. Arms (Left & Right Pivots)
  const sleeveGeo = new THREE.CylinderGeometry(0.11, 0.1, 0.24, 10);
  const forearmGeo = new THREE.CylinderGeometry(0.085, 0.075, 0.34, 10);
  const handGeo = new THREE.SphereGeometry(0.085, 10, 10);
  disposables.push(sleeveGeo, forearmGeo, handGeo);

  const buildArm = (xSign: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xSign * 0.44, 0.54, 0);

    const sleeve = new THREE.Mesh(sleeveGeo, plainKitMat);
    sleeve.position.y = -0.1;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.position.y = -0.34;
    forearm.castShadow = true;
    armPivot.add(forearm);

    const hand = new THREE.Mesh(handGeo, spec.isGoalkeeper ? cleatMat : skinMat);
    hand.position.y = -0.54;
    armPivot.add(hand);

    bodyPivot.add(armPivot);
    return armPivot;
  };

  const leftArmPivot = buildArm(-1);
  const rightArmPivot = buildArm(1);

  // 4. Legs (Shorts leg + Thigh + Tall Sock + Bright Cleat)
  const shortsLegGeo = new THREE.CylinderGeometry(0.145, 0.135, 0.24, 10);
  const thighGeo = new THREE.CylinderGeometry(0.11, 0.095, 0.22, 10);
  const sockGeo = new THREE.CylinderGeometry(0.098, 0.082, 0.34, 10);
  const cleatGeo = new THREE.BoxGeometry(0.18, 0.12, 0.32);
  disposables.push(shortsLegGeo, thighGeo, sockGeo, cleatGeo);

  const buildLeg = (xSign: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xSign * 0.18, -0.26, 0);

    const sLeg = new THREE.Mesh(shortsLegGeo, shortsMat);
    sLeg.position.y = -0.1;
    sLeg.castShadow = true;
    legPivot.add(sLeg);

    const thigh = new THREE.Mesh(thighGeo, skinMat);
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const sock = new THREE.Mesh(sockGeo, sockMat);
    sock.position.y = -0.5;
    sock.castShadow = true;
    legPivot.add(sock);

    const cleat = new THREE.Mesh(cleatGeo, cleatMat);
    cleat.position.set(0, -0.66, 0.06);
    cleat.castShadow = true;
    legPivot.add(cleat);

    bodyPivot.add(legPivot);
    return legPivot;
  };

  const leftLegPivot = buildLeg(-1);
  const rightLegPivot = buildLeg(1);

  return {
    root,
    bodyPivot,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    activeRing,
    passRing,
    pressRing,
    animPhase: Math.random() * Math.PI * 2,
    disposables,
  };
}

export function animatePlayerRig(
  rig: ArticulatedPlayerRig,
  state: PlayerAnimState,
  speedRatio: number,
  dt: number,
  stateTimer: number
): void {
  const damp = 1 - Math.exp(-14 * dt);

  if (state === 'celebrate') {
    // Scorer celebration: opening backflip/jump then joyful spins & fist pumps
    if (stateTimer < 1.35) {
      const jumpHeight = Math.abs(Math.sin(stateTimer * 4.8)) * 1.25;
      rig.bodyPivot.position.y = 0.95 + jumpHeight;
      rig.bodyPivot.rotation.x = -(stateTimer * 6.8) % (Math.PI * 2);
      rig.bodyPivot.rotation.y = THREE.MathUtils.lerp(rig.bodyPivot.rotation.y, 0, damp);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, damp);
      rig.headGroup.rotation.set(0, 0, 0);
      rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.x, -2.65, damp);
      rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.x, -2.65, damp);
      rig.leftArmPivot.rotation.z = -0.35;
      rig.rightArmPivot.rotation.z = 0.35;
      rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(rig.leftLegPivot.rotation.x, 0.25, damp);
      rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(rig.rightLegPivot.rotation.x, -0.25, damp);
    } else {
      const jumpHeight = Math.abs(Math.sin(stateTimer * 5.6)) * 0.78;
      rig.bodyPivot.position.y = 0.95 + jumpHeight;
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, -0.1, damp);
      rig.bodyPivot.rotation.y = Math.sin(stateTimer * 4.2) * 0.55;
      rig.bodyPivot.rotation.z = Math.sin(stateTimer * 6.0) * 0.1;
      rig.headGroup.rotation.x = -0.14;
      rig.headGroup.rotation.y = Math.sin(stateTimer * 3.5) * 0.22;
      rig.leftArmPivot.rotation.x = -2.75 + Math.sin(stateTimer * 10) * 0.28;
      rig.rightArmPivot.rotation.x = -2.75 - Math.sin(stateTimer * 10) * 0.28;
      rig.leftArmPivot.rotation.z = -0.45;
      rig.rightArmPivot.rotation.z = 0.45;
      rig.leftLegPivot.rotation.x = Math.sin(stateTimer * 5.6) * 0.32;
      rig.rightLegPivot.rotation.x = -Math.sin(stateTimer * 5.6) * 0.32;
    }
    return;
  }

  if (state === 'celebrate_mate') {
    const phase = rig.animPhase;
    const jumpHeight = Math.abs(Math.sin(stateTimer * 6.0 + phase)) * 0.68;
    rig.bodyPivot.position.y = 0.95 + jumpHeight;
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, -0.06, damp);
    rig.bodyPivot.rotation.y = Math.sin(stateTimer * 3.8 + phase) * 0.35;
    rig.bodyPivot.rotation.z = Math.sin(stateTimer * 5.2 + phase) * 0.08;
    rig.headGroup.rotation.x = -0.1;
    rig.headGroup.rotation.y = Math.sin(stateTimer * 4 + phase) * 0.2;
    rig.leftArmPivot.rotation.x = -2.45 + Math.sin(stateTimer * 9.5 + phase) * 0.35;
    rig.rightArmPivot.rotation.x = -2.45 + Math.cos(stateTimer * 9.5 + phase) * 0.35;
    rig.leftArmPivot.rotation.z = -0.38;
    rig.rightArmPivot.rotation.z = 0.38;
    rig.leftLegPivot.rotation.x = Math.sin(stateTimer * 6.0 + phase) * 0.2;
    rig.rightLegPivot.rotation.x = -Math.sin(stateTimer * 6.0 + phase) * 0.2;
    return;
  }

  if (state === 'gk_despair') {
    if (stateTimer < 0.45) {
      // Surprised flinch on goal
      const recoil = Math.sin((stateTimer / 0.45) * Math.PI);
      rig.bodyPivot.position.y = 0.95 + recoil * 0.32;
      rig.bodyPivot.rotation.x = -0.22 * recoil;
      rig.bodyPivot.rotation.y = 0;
      rig.bodyPivot.rotation.z = 0;
      rig.headGroup.rotation.set(-0.18, 0, 0);
      rig.leftArmPivot.rotation.x = -1.35;
      rig.rightArmPivot.rotation.x = -1.35;
      rig.leftArmPivot.rotation.z = -0.95;
      rig.rightArmPivot.rotation.z = 0.95;
      rig.leftLegPivot.rotation.x = 0.2;
      rig.rightLegPivot.rotation.x = -0.2;
    } else {
      // Disappointed crouch & head shake
      rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.72, damp);
      rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.34, damp);
      rig.bodyPivot.rotation.y = THREE.MathUtils.lerp(rig.bodyPivot.rotation.y, 0, damp);
      rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, damp);
      rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0.38, damp);
      rig.headGroup.rotation.y = Math.sin(stateTimer * 4.5) * 0.28;
      rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.x, -2.1, damp);
      rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.x, -2.1, damp);
      rig.leftArmPivot.rotation.z = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.z, 0.24, damp);
      rig.rightArmPivot.rotation.z = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.z, -0.24, damp);
      rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(rig.leftLegPivot.rotation.x, -0.55, damp);
      rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(rig.rightLegPivot.rotation.x, -0.55, damp);
    }
    return;
  }

  if (state === 'slump') {
    // Brief conceding morale slump: hunched shoulders, bowed head, drooping arms
    const sway = Math.sin(stateTimer * 2.6 + rig.animPhase) * 0.04;
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.88, damp);
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.24 + sway, damp);
    rig.bodyPivot.rotation.y = THREE.MathUtils.lerp(rig.bodyPivot.rotation.y, 0, damp);
    rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, sway, damp);
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0.42, damp);
    rig.headGroup.rotation.y = Math.sin(stateTimer * 2.2 + rig.animPhase) * 0.14;
    rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.x, 0.32, damp);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.x, 0.32, damp);
    rig.leftArmPivot.rotation.z = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.z, -0.08, damp);
    rig.rightArmPivot.rotation.z = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.z, 0.08, damp);
    rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(rig.leftLegPivot.rotation.x, -0.1, damp);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(rig.rightLegPivot.rotation.x, 0.08, damp);
    return;
  }

  // Smoothly restore celebration/slump secondary offsets for normal gameplay states
  rig.bodyPivot.rotation.y = THREE.MathUtils.lerp(rig.bodyPivot.rotation.y, 0, damp);
  rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(rig.bodyPivot.rotation.z, 0, damp);
  rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0, damp);
  rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, 0, damp);

  if (state === 'tackle') {
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.45, damp);
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, -1.08, damp);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(rig.rightLegPivot.rotation.x, -1.25, damp);
    rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(rig.leftLegPivot.rotation.x, 0.45, damp);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.x, 0.85, damp);
    rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.x, -0.6, damp);
    return;
  }

  if (state === 'kick') {
    const swing = Math.sin(Math.min(1, stateTimer * 4.5) * Math.PI);
    rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.98, damp);
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, -0.22 * swing, damp);
    rig.rightLegPivot.rotation.x = -1.35 * swing;
    rig.leftLegPivot.rotation.x = 0.38 * swing;
    rig.leftArmPivot.rotation.x = -0.8 * swing;
    rig.rightArmPivot.rotation.x = 0.7 * swing;
    return;
  }

  if (state === 'run' && speedRatio > 0.08) {
    rig.animPhase += dt * (8.5 + speedRatio * 7.5);
    const swing = Math.sin(rig.animPhase) * (0.45 + speedRatio * 0.5);
    const bounce = Math.abs(Math.cos(rig.animPhase)) * 0.1 * speedRatio;

    rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.95 + bounce, damp);
    rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0.14 * speedRatio, damp);
    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;
    rig.leftArmPivot.rotation.x = -swing * 0.85;
    rig.rightArmPivot.rotation.x = swing * 0.85;
    rig.leftArmPivot.rotation.z = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.z, -0.14, damp);
    rig.rightArmPivot.rotation.z = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.z, 0.14, damp);
    return;
  }

  // Idle breathing
  rig.animPhase += dt * 2.5;
  const breath = Math.sin(rig.animPhase) * 0.025;
  rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.95 + breath, damp);
  rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, 0, damp);
  rig.leftLegPivot.rotation.x = THREE.MathUtils.lerp(rig.leftLegPivot.rotation.x, 0, damp);
  rig.rightLegPivot.rotation.x = THREE.MathUtils.lerp(rig.rightLegPivot.rotation.x, 0, damp);
  rig.leftArmPivot.rotation.x = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.x, 0, damp);
  rig.rightArmPivot.rotation.x = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.x, 0, damp);
  rig.leftArmPivot.rotation.z = THREE.MathUtils.lerp(rig.leftArmPivot.rotation.z, -0.12, damp);
  rig.rightArmPivot.rotation.z = THREE.MathUtils.lerp(rig.rightArmPivot.rotation.z, 0.12, damp);
}
