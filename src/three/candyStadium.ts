import * as THREE from 'three';
import {
  createCandyCaneTexture,
  createChocolateRiverTexture,
  createPitchLinesTexture,
  createWaferBlockTexture,
  createWaferPitchTexture,
} from './textures';

export const PITCH_HALF_X = 24;
export const PITCH_HALF_Z = 15;
export const GOAL_HALF_WIDTH = 4.2;
export const GOAL_HEIGHT = 3.2;
export const GOAL_DEPTH = 2.2;

export interface WaferGoalBlock {
  mesh: THREE.Mesh;
  homePos: THREE.Vector3;
  broken: boolean;
  respawnTimer: number;
}

export interface WaferChunkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  age: number;
  flyingToHud: boolean;
}

export interface CandyStadiumRig {
  group: THREE.Group;
  riverTextures: THREE.CanvasTexture[];
  leftGoalBlocks: WaferGoalBlock[];
  rightGoalBlocks: WaferGoalBlock[];
  gummyInstanced: THREE.InstancedMesh;
  gummyBaseMatrices: Array<{ x: number; y: number; z: number; rotY: number; phase: number; scale: number }>;
  lollipopLights: THREE.PointLight[];
  update: (dt: number, elapsed: number, cheerBoost: number) => void;
  resetGoals: () => void;
  dispose: () => void;
}

export function buildCandyStadium(scene: THREE.Scene, anisotropy: number): CandyStadiumRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const group = new THREE.Group();
  scene.add(group);

  // 1. Vast Outer Candy World Terrain (natural outdoor perimeter, no floating box)
  const terrainGeo = new THREE.CircleGeometry(145, 48);
  const terrainMat = new THREE.MeshStandardMaterial({
    color: '#ffb7d5',
    roughness: 0.85,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.rotation.x = -Math.PI / 2;
  terrainMesh.position.y = -0.18;
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // Surrounding pastel frosting hills & giant donuts/macarons on horizon
  const hillGeo = new THREE.SphereGeometry(14, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const hillColors = ['#ffd6a5', '#caffbf', '#a0c4ff', '#ffc6ff'];
  const hillMats = hillColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: 0.02 })
  );
  disposables.push(hillGeo, ...hillMats);

  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const dist = 68 + (i % 3) * 14;
    const hill = new THREE.Mesh(hillGeo, hillMats[i % hillMats.length]);
    hill.position.set(Math.cos(angle) * dist, -1.2, Math.sin(angle) * dist);
    hill.scale.set(1.3 + (i % 2) * 0.5, 0.55 + (i % 3) * 0.2, 1.3);
    group.add(hill);
  }

  // Giant background frosted donuts
  const donutGeo = new THREE.TorusGeometry(3.4, 1.35, 14, 24);
  const donutIcingGeo = new THREE.TorusGeometry(3.42, 1.15, 12, 24, Math.PI * 2);
  const donutBodyMat = new THREE.MeshStandardMaterial({ color: '#e6a15c', roughness: 0.65 });
  const icingColors = ['#ff5d8f', '#38bdf8', '#facc15', '#a855f7'];
  const icingMats = icingColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.32, metalness: 0.08 })
  );
  disposables.push(donutGeo, donutIcingGeo, donutBodyMat, ...icingMats);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + 0.35;
    const dist = 50 + (i % 2) * 8;
    const donutGroup = new THREE.Group();
    const base = new THREE.Mesh(donutGeo, donutBodyMat);
    const icing = new THREE.Mesh(donutIcingGeo, icingMats[i % icingMats.length]);
    icing.position.z = 0.25;
    donutGroup.add(base, icing);
    donutGroup.position.set(Math.cos(angle) * dist, 4.2, Math.sin(angle) * dist);
    donutGroup.lookAt(0, 4.2, 0);
    group.add(donutGroup);
  }

  // 2. Wafer Stadium Base Apron
  const apronGeo = new THREE.BoxGeometry(PITCH_HALF_X * 2 + 12, 0.4, PITCH_HALF_Z * 2 + 12);
  const apronMat = new THREE.MeshStandardMaterial({
    color: '#c97b36',
    roughness: 0.7,
    metalness: 0.05,
  });
  const apronMesh = new THREE.Mesh(apronGeo, apronMat);
  apronMesh.position.y = -0.21;
  apronMesh.receiveShadow = true;
  group.add(apronMesh);
  disposables.push(apronGeo, apronMat);

  // 3. Crispy Golden Wafer Pitch
  const pitchTex = createWaferPitchTexture(anisotropy);
  const pitchGeo = new THREE.PlaneGeometry(PITCH_HALF_X * 2 + 2, PITCH_HALF_Z * 2 + 1.2);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex,
    roughness: 0.66,
    metalness: 0.04,
  });
  const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0;
  pitchMesh.receiveShadow = true;
  group.add(pitchMesh);
  disposables.push(pitchTex, pitchGeo, pitchMat);

  // Crisp White Icing Lines (+0.02 Y offset + polygonOffset)
  const linesTex = createPitchLinesTexture(anisotropy);
  const linesGeo = new THREE.PlaneGeometry(PITCH_HALF_X * 2 + 1.6, PITCH_HALF_Z * 2 + 1.0);
  const linesMat = new THREE.MeshStandardMaterial({
    map: linesTex,
    transparent: true,
    roughness: 0.35,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const linesMesh = new THREE.Mesh(linesGeo, linesMat);
  linesMesh.rotation.x = -Math.PI / 2;
  linesMesh.position.y = 0.022;
  linesMesh.receiveShadow = true;
  group.add(linesMesh);
  disposables.push(linesTex, linesGeo, linesMat);

  // 4. Animated 3D Chocolate Rivers along BOTH sidelines (z = ±17.2)
  const riverTexTop = createChocolateRiverTexture(anisotropy);
  const riverTexBot = createChocolateRiverTexture(anisotropy);
  const riverTextures = [riverTexTop, riverTexBot];
  const riverGeo = new THREE.BoxGeometry(PITCH_HALF_X * 2 + 10, 0.24, 3.2);
  const riverMatTop = new THREE.MeshPhysicalMaterial({
    map: riverTexTop,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const riverMatBot = new THREE.MeshPhysicalMaterial({
    map: riverTexBot,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const riverTop = new THREE.Mesh(riverGeo, riverMatTop);
  riverTop.position.set(0, -0.05, -(PITCH_HALF_Z + 2.2));
  riverTop.receiveShadow = true;

  const riverBot = new THREE.Mesh(riverGeo, riverMatBot);
  riverBot.position.set(0, -0.05, PITCH_HALF_Z + 2.2);
  riverBot.receiveShadow = true;

  // Wafer riverbanks
  const bankGeo = new THREE.BoxGeometry(PITCH_HALF_X * 2 + 10.4, 0.3, 0.45);
  const bankMat = new THREE.MeshStandardMaterial({ color: '#9c5221', roughness: 0.65 });
  const bank1 = new THREE.Mesh(bankGeo, bankMat);
  bank1.position.set(0, 0.04, -(PITCH_HALF_Z + 3.8));
  const bank2 = new THREE.Mesh(bankGeo, bankMat);
  bank2.position.set(0, 0.04, PITCH_HALF_Z + 3.8);

  group.add(riverTop, riverBot, bank1, bank2);
  disposables.push(riverTexTop, riverTexBot, riverGeo, riverMatTop, riverMatBot, bankGeo, bankMat);

  // 5. Giant Candy Canes & Lollipop Floodlights
  const caneTex = createCandyCaneTexture(anisotropy);
  const caneMat = new THREE.MeshStandardMaterial({
    map: caneTex,
    roughness: 0.28,
    metalness: 0.06,
  });
  disposables.push(caneTex, caneMat);

  const buildCandyCane = (x: number, z: number, rotY: number, scale = 1) => {
    const caneGroup = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 3.6, 0),
      new THREE.Vector3(0.35, 4.45, 0),
      new THREE.Vector3(1.0, 4.45, 0),
      new THREE.Vector3(1.25, 3.8, 0),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.28, 12, false);
    const mesh = new THREE.Mesh(tubeGeo, caneMat);
    mesh.castShadow = true;
    caneGroup.add(mesh);
    caneGroup.position.set(x, 0, z);
    caneGroup.rotation.y = rotY;
    caneGroup.scale.setScalar(scale);
    group.add(caneGroup);
    disposables.push(tubeGeo);
  };

  // Place candy canes behind both goal lines and corners
  [-18, -10, 10, 18].forEach((zOff) => {
    buildCandyCane(-PITCH_HALF_X - 4.2, zOff, 0, 0.9);
    buildCandyCane(PITCH_HALF_X + 4.2, zOff, Math.PI, 0.9);
  });

  // Lollipop Floodlights at the 4 stadium corners
  const stickGeo = new THREE.CylinderGeometry(0.24, 0.28, 11.5, 12);
  const stickMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
  const candyHeadGeo = new THREE.CylinderGeometry(2.0, 2.0, 0.65, 24);
  const swirlRingGeo = new THREE.TorusGeometry(1.2, 0.22, 10, 24);
  const lollipopLights: THREE.PointLight[] = [];
  const lolliColors = ['#ff4d8d', '#38bdf8', '#facc15', '#a855f7'];
  disposables.push(stickGeo, stickMat, candyHeadGeo, swirlRingGeo);

  const corners: Array<[number, number, number]> = [
    [-PITCH_HALF_X - 5, -PITCH_HALF_Z - 6, 0],
    [PITCH_HALF_X + 5, -PITCH_HALF_Z - 6, 1],
    [-PITCH_HALF_X - 5, PITCH_HALF_Z + 6, 2],
    [PITCH_HALF_X + 5, PITCH_HALF_Z + 6, 3],
  ];

  corners.forEach(([cx, cz, idx]) => {
    const tower = new THREE.Group();
    const stick = new THREE.Mesh(stickGeo, stickMat);
    stick.position.y = 5.75;
    stick.castShadow = true;
    tower.add(stick);

    const headMat = new THREE.MeshStandardMaterial({
      color: lolliColors[idx],
      emissive: lolliColors[idx],
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.1,
    });
    const head = new THREE.Mesh(candyHeadGeo, headMat);
    head.rotation.x = Math.PI / 2;
    head.position.y = 12.2;
    head.lookAt(0, 0, 0);
    tower.add(head);

    const ring = new THREE.Mesh(swirlRingGeo, stickMat);
    ring.position.y = 12.2;
    ring.lookAt(0, 0, 0);
    tower.add(ring);

    const pLight = new THREE.PointLight(lolliColors[idx], 18, 48, 1.5);
    pLight.position.set(0, 11.4, 0);
    tower.add(pLight);
    lollipopLights.push(pLight);

    tower.position.set(cx, 0, cz);
    group.add(tower);
    disposables.push(headMat);
  });

  // 6. Candy Stadium Stands & Jumping Gummy Bear Spectators (InstancedMesh)
  const standTierGeo = new THREE.BoxGeometry(PITCH_HALF_X * 2 + 10, 1.2, 4.2);
  const standMat = new THREE.MeshStandardMaterial({ color: '#7e22ce', roughness: 0.65 });
  const standTrimGeo = new THREE.BoxGeometry(PITCH_HALF_X * 2 + 10.2, 0.24, 4.4);
  const standTrimMat = new THREE.MeshStandardMaterial({ color: '#fbcfe8', roughness: 0.35 });
  disposables.push(standTierGeo, standMat, standTrimGeo, standTrimMat);

  for (let tier = 0; tier < 3; tier++) {
    const stand = new THREE.Mesh(standTierGeo, standMat);
    stand.position.set(0, 0.55 + tier * 1.15, -(PITCH_HALF_Z + 6.4 + tier * 3.2));
    stand.receiveShadow = true;
    group.add(stand);

    const trim = new THREE.Mesh(standTrimGeo, standTrimMat);
    trim.position.set(0, 1.2 + tier * 1.15, -(PITCH_HALF_Z + 6.4 + tier * 3.2));
    group.add(trim);
  }

  // Endzone stands (left and right)
  const endStandGeo = new THREE.BoxGeometry(3.8, 1.4, PITCH_HALF_Z * 2 + 2);
  const endStandL = new THREE.Mesh(endStandGeo, standMat);
  endStandL.position.set(-(PITCH_HALF_X + 7.2), 0.7, 0);
  const endStandR = new THREE.Mesh(endStandGeo, standMat);
  endStandR.position.set(PITCH_HALF_X + 7.2, 0.7, 0);
  group.add(endStandL, endStandR);
  disposables.push(endStandGeo);

  // Gummy Bear Spectators using InstancedMesh
  const gummyGeo = new THREE.CapsuleGeometry(0.32, 0.42, 6, 10);
  const gummyMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.18,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.15,
  });
  const gummyBaseMatrices: Array<{ x: number; y: number; z: number; rotY: number; phase: number; scale: number }> = [];

  for (let tier = 0; tier < 3; tier++) {
    const zPos = -(PITCH_HALF_Z + 6.1 + tier * 3.2);
    const yPos = 1.65 + tier * 1.15;
    for (let x = -PITCH_HALF_X - 2; x <= PITCH_HALF_X + 2; x += 1.35) {
      gummyBaseMatrices.push({
        x: x + (tier % 2) * 0.4,
        y: yPos,
        z: zPos,
        rotY: 0,
        phase: Math.random() * Math.PI * 2,
        scale: 0.9 + Math.random() * 0.22,
      });
    }
  }
  for (let z = -PITCH_HALF_Z + 1; z <= PITCH_HALF_Z - 1; z += 1.8) {
    gummyBaseMatrices.push({
      x: -(PITCH_HALF_X + 7.2),
      y: 1.85,
      z,
      rotY: Math.PI / 2,
      phase: Math.random() * Math.PI * 2,
      scale: 0.95,
    });
    gummyBaseMatrices.push({
      x: PITCH_HALF_X + 7.2,
      y: 1.85,
      z,
      rotY: -Math.PI / 2,
      phase: Math.random() * Math.PI * 2,
      scale: 0.95,
    });
  }

  const gummyInstanced = new THREE.InstancedMesh(gummyGeo, gummyMat, gummyBaseMatrices.length);
  gummyInstanced.frustumCulled = false;
  const gummyPalette = [
    new THREE.Color('#ff4d8d'),
    new THREE.Color('#facc15'),
    new THREE.Color('#22c55e'),
    new THREE.Color('#38bdf8'),
    new THREE.Color('#fb923c'),
  ];
  const dummy = new THREE.Object3D();
  gummyBaseMatrices.forEach((b, idx) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.scale.setScalar(b.scale);
    dummy.updateMatrix();
    gummyInstanced.setMatrixAt(idx, dummy.matrix);
    gummyInstanced.setColorAt(idx, gummyPalette[idx % gummyPalette.length]);
  });
  gummyInstanced.instanceMatrix.needsUpdate = true;
  if (gummyInstanced.instanceColor) gummyInstanced.instanceColor.needsUpdate = true;
  gummyInstanced.computeBoundingSphere();
  group.add(gummyInstanced);
  disposables.push(gummyGeo, gummyMat);

  // 7. Destructible Stacked Wafer Goals (Left x = -24, Right x = +24)
  const waferBlockTex = createWaferBlockTexture(anisotropy);
  const waferBlockGeo = new THREE.BoxGeometry(0.58, 0.56, 0.58);
  const waferBlockMat = new THREE.MeshStandardMaterial({
    map: waferBlockTex,
    roughness: 0.58,
    metalness: 0.04,
  });
  const netMat = new THREE.MeshBasicMaterial({
    color: '#fff1f2',
    wireframe: true,
    transparent: true,
    opacity: 0.38,
  });
  disposables.push(waferBlockTex, waferBlockGeo, waferBlockMat, netMat);

  const buildDestructibleGoal = (side: -1 | 1): WaferGoalBlock[] => {
    const blocks: WaferGoalBlock[] = [];
    const goalX = side * PITCH_HALF_X;
    const backX = goalX + side * GOAL_DEPTH;

    // Stacked left & right post wafer blocks (6 high each)
    for (let row = 0; row < 6; row++) {
      const y = 0.28 + row * 0.54;
      [-GOAL_HALF_WIDTH, GOAL_HALF_WIDTH].forEach((zPos) => {
        const mesh = new THREE.Mesh(waferBlockGeo, waferBlockMat);
        mesh.position.set(goalX, y, zPos);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        blocks.push({ mesh, homePos: mesh.position.clone(), broken: false, respawnTimer: 0 });
      });
    }

    // Stacked crossbar wafer blocks across top (13 blocks wide)
    for (let i = -6; i <= 6; i++) {
      const zPos = (i / 6) * GOAL_HALF_WIDTH;
      const mesh = new THREE.Mesh(waferBlockGeo, waferBlockMat);
      mesh.position.set(goalX, GOAL_HEIGHT + 0.16, zPos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      blocks.push({ mesh, homePos: mesh.position.clone(), broken: false, respawnTimer: 0 });
    }

    // Back goal corner pillars (extra crispy targets!)
    for (let row = 0; row < 4; row++) {
      const y = 0.28 + row * 0.56;
      [-GOAL_HALF_WIDTH, GOAL_HALF_WIDTH].forEach((zPos) => {
        const mesh = new THREE.Mesh(waferBlockGeo, waferBlockMat);
        mesh.position.set(backX, y, zPos);
        mesh.castShadow = true;
        group.add(mesh);
        blocks.push({ mesh, homePos: mesh.position.clone(), broken: false, respawnTimer: 0 });
      });
    }

    // Translucent candy net inside frame
    const backNetGeo = new THREE.PlaneGeometry(GOAL_HALF_WIDTH * 2, GOAL_HEIGHT, 10, 6);
    const backNet = new THREE.Mesh(backNetGeo, netMat);
    backNet.position.set(backX, GOAL_HEIGHT / 2, 0);
    backNet.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
    group.add(backNet);

    const topNetGeo = new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HALF_WIDTH * 2, 4, 10);
    const topNet = new THREE.Mesh(topNetGeo, netMat);
    topNet.position.set((goalX + backX) / 2, GOAL_HEIGHT, 0);
    topNet.rotation.x = Math.PI / 2;
    group.add(topNet);

    const sideNetGeo = new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT, 4, 6);
    [-GOAL_HALF_WIDTH, GOAL_HALF_WIDTH].forEach((zPos) => {
      const sNet = new THREE.Mesh(sideNetGeo, netMat);
      sNet.position.set((goalX + backX) / 2, GOAL_HEIGHT / 2, zPos);
      group.add(sNet);
    });

    disposables.push(backNetGeo, topNetGeo, sideNetGeo);
    return blocks;
  };

  const leftGoalBlocks = buildDestructibleGoal(-1);
  const rightGoalBlocks = buildDestructibleGoal(1);

  const resetGoals = () => {
    [...leftGoalBlocks, ...rightGoalBlocks].forEach((b) => {
      b.broken = false;
      b.respawnTimer = 0;
      b.mesh.visible = true;
      b.mesh.position.copy(b.homePos);
      b.mesh.rotation.set(0, 0, 0);
    });
  };

  const update = (dt: number, elapsed: number, cheerBoost: number) => {
    // Scroll chocolate river textures
    riverTexTop.offset.x = (riverTexTop.offset.x + dt * 0.22) % 1;
    riverTexBot.offset.x = (riverTexBot.offset.x - dt * 0.22) % 1;

    // Jump gummy bear spectators
    const jumpAmp = 0.22 + cheerBoost * 0.45;
    const jumpFreq = 3.2 + cheerBoost * 4.5;
    for (let i = 0; i < gummyBaseMatrices.length; i++) {
      const b = gummyBaseMatrices[i];
      const bounce = Math.abs(Math.sin(elapsed * jumpFreq + b.phase)) * jumpAmp;
      dummy.position.set(b.x, b.y + bounce, b.z);
      dummy.rotation.set(0, b.rotY, Math.sin(elapsed * 2 + b.phase) * 0.08);
      dummy.scale.setScalar(b.scale);
      dummy.updateMatrix();
      gummyInstanced.setMatrixAt(i, dummy.matrix);
    }
    gummyInstanced.instanceMatrix.needsUpdate = true;

    // Auto-regenerate broken wafer goal blocks after 16 seconds so kids can keep smashing them
    const allBlocks = [...leftGoalBlocks, ...rightGoalBlocks];
    for (let i = 0; i < allBlocks.length; i++) {
      const blk = allBlocks[i];
      if (blk.broken) {
        blk.respawnTimer -= dt;
        if (blk.respawnTimer <= 0) {
          blk.broken = false;
          blk.mesh.visible = true;
          blk.mesh.position.copy(blk.homePos);
        }
      }
    }
  };

  const dispose = () => {
    scene.remove(group);
    disposables.forEach((d) => d.dispose());
  };

  return {
    group,
    riverTextures,
    leftGoalBlocks,
    rightGoalBlocks,
    gummyInstanced,
    gummyBaseMatrices,
    lollipopLights,
    update,
    resetGoals,
    dispose,
  };
}
