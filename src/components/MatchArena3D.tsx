import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  buildCandyStadium,
  CandyStadiumRig,
  GOAL_DEPTH,
  GOAL_HALF_WIDTH,
  GOAL_HEIGHT,
  PITCH_HALF_X,
  PITCH_HALF_Z,
  WaferChunkParticle,
  WaferGoalBlock,
} from '../three/candyStadium';
import {
  animatePlayerRig,
  ArticulatedPlayerRig,
  buildArticulatedPlayer,
  PlayerAnimState,
} from '../three/playerModel';
import {
  createContactShadowTexture,
  createIceCreamTexture,
  createWaferBlockTexture,
} from '../three/textures';
import { DRAFT_OPPONENTS } from '../data/players';
import { MatchConfig, MatchResult, MatchStarAward, PlayerCardData, PlayerRarity, PositionCode, TeamKitConfig } from '../types/game';
import { soundEngine } from '../utils/audio';
import { PlayerCardGraphic } from './PlayerCardGraphic';
import { Trophy, Volume2, VolumeX, ArrowLeft, Sparkles, Flame, Cookie, ShieldAlert, Crown, Star } from 'lucide-react';

interface MatchArena3DProps {
  matchConfig: MatchConfig;
  starting11: PlayerCardData[];
  teamGen: number;
  playerKit: TeamKitConfig;
  muted: boolean;
  onToggleMute: () => void;
  onMatchFinish: (result: MatchResult) => void;
  onAbortMatch: () => void;
}

interface SimActor {
  id: string;
  name: string;
  gen: number;
  team: 'player' | 'ai';
  role: 'GK' | 'DEF' | 'MID' | 'FWD';
  dessertTheme?: string;
  rarity?: PlayerRarity;
  card: PlayerCardData;
  homePos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  facingAngle: number;
  rig: ArticulatedPlayerRig;
  animState: PlayerAnimState;
  stateTimer: number;
  speedMult: number;
  shootPower: number;
  tackleCooldown: number;
  goals: number;
  assists: number;
  shots: number;
  passes: number;
  tackles: number;
  saves: number;
}

interface CandyRainItem {
  mesh: THREE.Mesh;
  velY: number;
  rotVel: THREE.Vector3;
  age: number;
}

interface SplashDrop {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
}

interface TrailSpark {
  mesh: THREE.Mesh;
  age: number;
}

// Pre-allocated math helpers outside render loop (Zero GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

function selectMatchSquad(starting11: PlayerCardData[]): PlayerCardData[] {
  const gk = starting11.find((p) => p.role === 'GK') || starting11[0];
  const defs = starting11.filter((p) => p.role === 'DEF' && p.id !== gk.id);
  const mids = starting11.filter((p) => p.role === 'MID' && p.id !== gk.id);
  const fwds = starting11.filter((p) => p.role === 'FWD' && p.id !== gk.id);

  const chosen: PlayerCardData[] = [gk];
  const pool = [...defs.slice(0, 1), ...mids.slice(0, 1), ...fwds.slice(0, 2)];
  for (const p of pool) {
    if (chosen.length < 5 && !chosen.some((c) => c.id === p.id)) chosen.push(p);
  }
  for (const p of starting11) {
    if (chosen.length < 5 && !chosen.some((c) => c.id === p.id)) chosen.push(p);
  }
  return chosen.slice(0, 5);
}

export const MatchArena3D: React.FC<MatchArena3DProps> = ({
  matchConfig,
  starting11,
  teamGen,
  playerKit,
  muted,
  onToggleMute,
  onMatchFinish,
  onAbortMatch,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [playerScore, setPlayerScore] = useState(0);
  const [aiScore, setAiScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(90);
  const [waferCountLive, setWaferCountLive] = useState(0);
  const [chocolateBuffSec, setChocolateBuffSec] = useState(0);
  const [goalBanner, setGoalBanner] = useState<{
    team: 'player' | 'ai';
    playerScore: number;
    aiScore: number;
    isPowerGoal: boolean;
  } | null>(null);
  const [fullTimeUi, setFullTimeUi] = useState<{
    won: boolean;
    draw: boolean;
    playerScore: number;
    opponentScore: number;
    starPlayer: MatchStarAward;
    showStarCard: boolean;
  } | null>(null);
  const [badgePos, setBadgePos] = useState<{ x: number; y: number; name: string; gen: number; visible: boolean }>({
    x: 0,
    y: 0,
    name: '',
    gen: 100,
    visible: false,
  });
  const [pressActiveUi, setPressActiveUi] = useState(false);
  const [pressStaminaUi, setPressStaminaUi] = useState(100);
  const [pressLockedUi, setPressLockedUi] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [matchEndedResult, setMatchEndedResult] = useState<MatchResult | null>(null);

  // Input refs (updated from keyboard & touch joystick without re-rendering WebGL)
  const keysRef = useRef<Record<string, boolean>>({});
  const joyRef = useRef<{ active: boolean; dx: number; dy: number }>({ active: false, dx: 0, dy: 0 });
  const pressHeldRef = useRef(false);
  const pressTapTimerRef = useRef(0);
  const skipFullTimeRef = useRef(false);
  const actionQueueRef = useRef<{ pass: boolean; shoot: boolean; power: boolean }>({
    pass: false,
    shoot: false,
    power: false,
  });
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [pressedAction, setPressedAction] = useState<'pass' | 'shoot' | 'power' | null>(null);
  const joyBaseRef = useRef<HTMLDivElement | null>(null);

  const callbacksRef = useRef({ onMatchFinish });
  callbacksRef.current = { onMatchFinish };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === ' ') {
        e.preventDefault();
        actionQueueRef.current.pass = true;
      } else if (k === 'e') {
        actionQueueRef.current.shoot = true;
      } else if (e.key === 'Shift') {
        actionQueueRef.current.power = true;
      } else if (k === 'q' || k === 'c') {
        if (!e.repeat) {
          pressTapTimerRef.current = 0.55;
        }
        pressHeldRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = false;
      if (k === 'q' || k === 'c') {
        if (!keysRef.current['q'] && !keysRef.current['c']) {
          pressHeldRef.current = false;
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL probe
    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color('#ffd3e8');
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2('#ffd3e8', 0.0062);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 240);
    camera.position.set(0, 17, 25);
    camera.lookAt(0, 0, 0);

    // Mandatory Studio RoomEnvironment for crisp PBR highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#b6e0ff', '#f59e0b', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff6e5', 1.75);
    keyLight.position.set(16, 28, 18);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 85;
    keyLight.shadow.camera.left = -32;
    keyLight.shadow.camera.right = 32;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#f472b6', 0.65);
    rimLight.position.set(-18, 14, -22);
    scene.add(rimLight);

    const anisotropy = renderer.capabilities.getMaxAnisotropy();
    const stadium: CandyStadiumRig = buildCandyStadium(scene, anisotropy);
    const contactShadowTex = createContactShadowTexture();

    // Ice Cream Ball
    const vanillaTex = createIceCreamTexture(false, anisotropy);
    const chocoTex = createIceCreamTexture(true, anisotropy);
    const ballGeo = new THREE.SphereGeometry(0.46, 24, 20);
    const ballMat = new THREE.MeshPhysicalMaterial({
      map: vanillaTex,
      roughness: 0.32,
      metalness: 0.02,
      clearcoat: 0.4,
      clearcoatRoughness: 0.25,
    });
    const ballMesh = new THREE.Mesh(ballGeo, ballMat);
    ballMesh.castShadow = true;
    ballMesh.position.set(0, 0.46, 0);
    scene.add(ballMesh);

    const ballShadowGeo = new THREE.PlaneGeometry(1.1, 1.1);
    const ballShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    });
    const ballShadow = new THREE.Mesh(ballShadowGeo, ballShadowMat);
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.set(0, 0.035, 0);
    scene.add(ballShadow);

    // Particle pools
    const waferChunkTex = createWaferBlockTexture(anisotropy);
    const waferChunkGeo = new THREE.BoxGeometry(0.42, 0.36, 0.42);
    const waferChunkMat = new THREE.MeshStandardMaterial({ map: waferChunkTex, roughness: 0.55 });
    const waferChunks: WaferChunkParticle[] = [];

    const splashGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const splashMat = new THREE.MeshPhysicalMaterial({
      color: '#4a210f',
      roughness: 0.12,
      clearcoat: 0.9,
    });
    const splashDrops: SplashDrop[] = [];

    const trailGeo = new THREE.SphereGeometry(0.24, 8, 8);
    const trailMat = new THREE.MeshBasicMaterial({
      color: '#f59e0b',
      transparent: true,
      opacity: 0.85,
    });
    const trailSparks: TrailSpark[] = [];

    const candyRainGeos = [
      new THREE.TorusGeometry(0.32, 0.14, 8, 16), // Donut
      new THREE.BoxGeometry(0.55, 0.18, 0.32), // Chocolate bar
      new THREE.SphereGeometry(0.24, 10, 8), // Candy ball
    ];
    const candyRainMats = [
      new THREE.MeshStandardMaterial({ color: '#ff4d8d', roughness: 0.3 }),
      new THREE.MeshStandardMaterial({ color: '#5c2a14', roughness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.25 }),
    ];
    const candyRainItems: CandyRainItem[] = [];

    // Build 5v5 Squads (use temporary Draft squad if in Draft mode)
    const activeRosterSource =
      matchConfig.mode === 'draft' && matchConfig.draftSquad && matchConfig.draftSquad.length >= 5
        ? matchConfig.draftSquad
        : starting11;
    const playerSquad5 = selectMatchSquad(activeRosterSource);
    const playerSlots: Array<{ role: 'GK' | 'DEF' | 'MID' | 'FWD'; x: number; z: number }> = [
      { role: 'GK', x: -21.5, z: 0 },
      { role: 'DEF', x: -13.5, z: 0 },
      { role: 'MID', x: -6.5, z: -5.5 },
      { role: 'FWD', x: -2.2, z: 4.5 },
      { role: 'FWD', x: -1.8, z: -0.5 },
    ];
    const aiSlots: Array<{ role: 'GK' | 'DEF' | 'MID' | 'FWD'; x: number; z: number }> = [
      { role: 'GK', x: 21.5, z: 0 },
      { role: 'DEF', x: 13.5, z: 0 },
      { role: 'MID', x: 7.0, z: 5.5 },
      { role: 'FWD', x: 3.5, z: -4.5 },
      { role: 'FWD', x: 3.2, z: 0.8 },
    ];

    const actors: SimActor[] = [];

    playerSquad5.forEach((p, idx) => {
      const slot = playerSlots[idx];
      const rig = buildArticulatedPlayer(
        {
          jerseyNumber: p.jerseyNumber,
          kitPrimary: playerKit.primaryColor,
          kitSecondary: playerKit.secondaryColor,
          kitPattern: playerKit.pattern,
          shortsColor: playerKit.shortsColor,
          socksColor: playerKit.socksColor,
          skinTone: p.skinTone,
          hairColor: p.hairColor,
          hairStyle: p.hairStyle,
          isGoalkeeper: slot.role === 'GK',
        },
        contactShadowTex,
        anisotropy
      );
      rig.root.position.set(slot.x, 0, slot.z);
      rig.root.rotation.y = Math.PI / 2;
      scene.add(rig.root);

      const genBonus = 1 + (p.gen - 100) * 0.009;
      actors.push({
        id: p.id,
        name: p.name,
        gen: p.gen,
        team: 'player',
        role: slot.role,
        dessertTheme: p.dessertTheme,
        rarity: p.rarity,
        card: p,
        homePos: new THREE.Vector3(slot.x, 0, slot.z),
        pos: new THREE.Vector3(slot.x, 0, slot.z),
        vel: new THREE.Vector3(),
        facingAngle: Math.PI / 2,
        rig,
        animState: 'idle',
        stateTimer: 0,
        speedMult: genBonus,
        shootPower: 1 + (p.shootStat - 100) * 0.008,
        tackleCooldown: 0,
        goals: 0,
        assists: 0,
        shots: 0,
        passes: 0,
        tackles: 0,
        saves: 0,
      });
    });

    const aiNames = matchConfig.opponentPlayerNames;
    const aiSkinTones = ['#f3c6a5', '#c88c66', '#e9b794', '#8b573b', '#f8d2b6'];
    const aiHairStyles: Array<'short' | 'spiky' | 'curly' | 'sweatband' | 'bun'> = [
      'short',
      'spiky',
      'sweatband',
      'curly',
      'bun',
    ];

    aiSlots.forEach((slot, idx) => {
      const rig = buildArticulatedPlayer(
        {
          jerseyNumber: [1, 4, 8, 10, 9][idx],
          kitPrimary: matchConfig.opponentKitPrimary,
          kitSecondary: matchConfig.opponentKitSecondary,
          skinTone: aiSkinTones[idx],
          hairColor: '#261a14',
          hairStyle: aiHairStyles[idx],
          isGoalkeeper: slot.role === 'GK',
        },
        contactShadowTex,
        anisotropy
      );
      rig.root.position.set(slot.x, 0, slot.z);
      rig.root.rotation.y = -Math.PI / 2;
      scene.add(rig.root);

      const aiScale = 0.86 + matchConfig.aiDifficulty * 0.16;
      const aiJersey = [1, 4, 8, 10, 9][idx];
      const aiPosCodes: PositionCode[] = ['KL', 'STP', 'MO', 'SĞK', 'SNT'];
      const aiName = aiNames[idx] || `Rakip ${idx + 1}`;
      const aiRarity: PlayerRarity = matchConfig.opponentGen >= 120 ? 'star' : 'standard';
      const aiCard: PlayerCardData = {
        id: `ai_${idx}`,
        name: aiName,
        position: aiPosCodes[idx],
        role: slot.role,
        jerseyNumber: aiJersey,
        baseGen: matchConfig.opponentGen,
        gen: matchConfig.opponentGen,
        maxGen: matchConfig.opponentGen,
        rarity: aiRarity,
        dessertTheme: matchConfig.opponentName,
        skinTone: aiSkinTones[idx],
        hairColor: '#261a14',
        hairStyle: aiHairStyles[idx],
        accentColor: matchConfig.opponentKitPrimary,
        speedStat: matchConfig.opponentGen,
        shootStat: matchConfig.opponentGen,
        passStat: matchConfig.opponentGen,
      };
      actors.push({
        id: `ai_${idx}`,
        name: aiName,
        gen: matchConfig.opponentGen,
        team: 'ai',
        role: slot.role,
        dessertTheme: matchConfig.opponentName,
        rarity: aiRarity,
        card: aiCard,
        homePos: new THREE.Vector3(slot.x, 0, slot.z),
        pos: new THREE.Vector3(slot.x, 0, slot.z),
        vel: new THREE.Vector3(),
        facingAngle: -Math.PI / 2,
        rig,
        animState: 'idle',
        stateTimer: 0,
        speedMult: aiScale,
        shootPower: aiScale,
        tackleCooldown: 0,
        goals: 0,
        assists: 0,
        shots: 0,
        passes: 0,
        tackles: 0,
        saves: 0,
      });
    });

    // Match Physics State
    const ballPos = new THREE.Vector3(0, 0.46, 0);
    const ballVel = new THREE.Vector3(0, 0, 0);
    let lastTouchActor: SimActor | null = null;
    let previousTouchActor: SimActor | null = null;
    let lastPlayerTouch: SimActor | null = actors[4];
    let activePlayerIdx = 4; // Forward starts near kickoff
    let isPowerShotBall = false;
    let chocolateBuffTimer = 0;
    let powerShotZoomTimer = 0;
    let goalFreezeTimer = 0;
    let celebratingScorerIdx = 4;
    let fullTimePhase: 'none' | 'celebrating' | 'summary' = 'none';
    let fullTimeTimer = 0;
    let fullTimeElapsed = 0;
    let fullTimeRainAcc = 0;
    let starSpotlightShown = false;
    let starActorIdx = 4;
    let fullTimeCelebTeam: 'player' | 'ai' = 'player';
    let pendingFullTimeResult: MatchResult | null = null;
    let matchTimer = 90;
    let pScore = 0;
    let aScore = 0;
    let wafersBrokenTotal = 0;
    let waferBlocksCount = 0;
    let matchOver = false;
    let lastReportedSecond = 90;
    let lastReportedBuff = 0;
    let trailSpawnAcc = 0;
    let cheerBoost = 0;
    let pressStamina = 100;
    let pressCooldownLocked = false;
    let activePressTeammateIdx = -1;
    let lastReportedPressStamina = 100;
    let lastReportedPressActive = false;
    let lastReportedPressLocked = false;
    skipFullTimeRef.current = false;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    soundEngine.playWhistle(false);

    const spawnWaferExplosion = (blocks: WaferGoalBlock[], impactPos: THREE.Vector3, maxBreak = 4) => {
      const unbroken = blocks
        .filter((b) => !b.broken)
        .sort((a, b) => a.homePos.distanceToSquared(impactPos) - b.homePos.distanceToSquared(impactPos))
        .slice(0, maxBreak);

      if (unbroken.length === 0) return;

      soundEngine.playWaferCrunch();
      unbroken.forEach((blk) => {
        blk.broken = true;
        blk.respawnTimer = 16;
        blk.mesh.visible = false;

        waferBlocksCount += 1;
        wafersBrokenTotal += 5;
        setWaferCountLive(wafersBrokenTotal);

        for (let k = 0; k < 2; k++) {
          const chunk = new THREE.Mesh(waferChunkGeo, waferChunkMat);
          chunk.position.copy(blk.homePos);
          chunk.castShadow = true;
          scene.add(chunk);
          waferChunks.push({
            mesh: chunk,
            vel: new THREE.Vector3(
              (Math.random() - 0.5) * 9,
              4.5 + Math.random() * 5,
              (Math.random() - 0.5) * 9
            ),
            rotVel: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9),
            age: 0,
            flyingToHud: false,
          });
        }
      });
    };

    const spawnChocolateSplash = (x: number, z: number) => {
      soundEngine.playChocolateSplash();
      chocolateBuffTimer = 8.0;
      ballMat.map = chocoTex;
      ballMat.clearcoat = 0.95;
      ballMat.needsUpdate = true;

      for (let i = 0; i < 16; i++) {
        const drop = new THREE.Mesh(splashGeo, splashMat);
        drop.position.set(x, 0.3, z);
        scene.add(drop);
        splashDrops.push({
          mesh: drop,
          vel: new THREE.Vector3(
            (Math.random() - 0.5) * 7.5,
            4.5 + Math.random() * 5.5,
            (Math.random() - 0.5) * 7.5
          ),
          age: 0,
        });
      }
    };

    const spawnCandyRain = (count = 54, center?: THREE.Vector3) => {
      for (let i = 0; i < count; i++) {
        const geo = candyRainGeos[i % candyRainGeos.length];
        const mat = candyRainMats[i % candyRainMats.length];
        const mesh = new THREE.Mesh(geo, mat);
        if (center && i < Math.floor(count * 0.45)) {
          mesh.position.set(
            center.x + (Math.random() - 0.5) * 14,
            7 + Math.random() * 10,
            center.z + (Math.random() - 0.5) * 12
          );
        } else {
          mesh.position.set(
            (Math.random() - 0.5) * 44,
            12 + Math.random() * 14,
            (Math.random() - 0.5) * 28
          );
        }
        scene.add(mesh);
        candyRainItems.push({
          mesh,
          velY: -(3.2 + Math.random() * 4.2),
          rotVel: new THREE.Vector3(Math.random() * 5, Math.random() * 5, Math.random() * 5),
          age: 0,
        });
      }
    };

    const resetPositionsForKickoff = () => {
      ballPos.set(0, 0.46, 0);
      ballVel.set(0, 0, 0);
      isPowerShotBall = false;
      actors.forEach((a) => {
        a.pos.copy(a.homePos);
        a.vel.set(0, 0, 0);
        a.animState = 'idle';
        a.stateTimer = 0;
        a.facingAngle = a.team === 'player' ? Math.PI / 2 : -Math.PI / 2;
        a.rig.bodyPivot.rotation.set(0, 0, 0);
        a.rig.bodyPivot.position.y = 0.95;
        a.rig.headGroup.rotation.set(0, 0, 0);
      });
      activePlayerIdx = 4;
    };

    const computeMatchStar = (): { actor: SimActor; award: MatchStarAward } => {
      const winnerTeam: 'player' | 'ai' = pScore >= aScore ? 'player' : 'ai';
      const candidates = actors.filter((a) => a.team === winnerTeam);
      let bestActor = candidates[candidates.length - 1] || actors[4];
      let bestScore = -1;

      candidates.forEach((a) => {
        const rating =
          a.goals * 12 +
          a.assists * 7 +
          a.saves * 6 +
          a.tackles * 4.5 +
          a.shots * 2 +
          a.passes * 1.4 +
          a.gen * 0.06;
        if (rating > bestScore) {
          bestScore = rating;
          bestActor = a;
        }
      });

      let contribution = 'Yüksek Tempo · Takım Lideri';
      if (bestActor.goals > 0 && bestActor.assists > 0) {
        contribution = `${bestActor.goals} Gol · ${bestActor.assists} Asist`;
      } else if (bestActor.goals > 0) {
        contribution =
          bestActor.shots > bestActor.goals
            ? `${bestActor.goals} Gol · ${bestActor.shots} Şut`
            : `${bestActor.goals} Muhteşem Gol`;
      } else if (bestActor.assists > 0) {
        contribution = `${bestActor.assists} Asist · ${bestActor.passes} Pas`;
      } else if (bestActor.role === 'GK' && bestActor.saves > 0) {
        contribution = `${bestActor.saves} Kritik Kurtarış`;
      } else if (bestActor.tackles > 0) {
        contribution = `${bestActor.tackles} Top Kapma · ${bestActor.passes} Pas`;
      } else if (bestActor.passes > 0) {
        contribution = `${bestActor.passes} İsabetli Pas`;
      }

      return {
        actor: bestActor,
        award: {
          name: bestActor.name,
          gen: bestActor.gen,
          team: bestActor.team,
          teamName: bestActor.team === 'player' ? 'TATLI İMPARATORLUK' : matchConfig.opponentName,
          contribution,
          dessertTheme: bestActor.dessertTheme,
          rarity: bestActor.rarity,
          card: bestActor.card,
        },
      };
    };

    const triggerGoal = (scoringTeam: 'player' | 'ai') => {
      goalFreezeTimer = 4.0;
      cheerBoost = 1.0;
      soundEngine.playGoalFanfare();
      soundEngine.playWhistle(false);

      let scorerActor: SimActor;
      if (scoringTeam === 'player') {
        pScore += 1;
        setPlayerScore(pScore);
        scorerActor = lastPlayerTouch || actors[activePlayerIdx];
      } else {
        aScore += 1;
        setAiScore(aScore);
        scorerActor = lastTouchActor?.team === 'ai' ? lastTouchActor : actors[9];
      }

      scorerActor.goals += 1;
      if (
        previousTouchActor &&
        previousTouchActor.team === scoringTeam &&
        previousTouchActor !== scorerActor
      ) {
        previousTouchActor.assists += 1;
      }

      celebratingScorerIdx = actors.indexOf(scorerActor);
      spawnCandyRain(56, scorerActor.pos);

      setGoalBanner({
        team: scoringTeam,
        playerScore: pScore,
        aiScore: aScore,
        isPowerGoal: isPowerShotBall,
      });

      actors.forEach((a) => {
        a.vel.set(0, 0, 0);
        a.stateTimer = 0;
        if (a === scorerActor) {
          a.animState = 'celebrate';
        } else if (a.team === scoringTeam) {
          a.animState = 'celebrate_mate';
        } else if (a.role === 'GK') {
          a.animState = 'gk_despair';
        } else {
          a.animState = 'slump';
        }
      });
    };

    const kickBallFromActor = (actor: SimActor, dirX: number, dirZ: number, speed: number, liftY: number, powerShot: boolean) => {
      const buffMult = chocolateBuffTimer > 0 ? 1.5 : 1.0;
      const len = Math.hypot(dirX, dirZ) || 1;
      ballVel.set((dirX / len) * speed * buffMult, liftY, (dirZ / len) * speed * buffMult);
      isPowerShotBall = powerShot;
      if (lastTouchActor && lastTouchActor !== actor) {
        previousTouchActor = lastTouchActor;
      }
      lastTouchActor = actor;
      if (actor.team === 'player') lastPlayerTouch = actor;
      actor.animState = 'kick';
      actor.stateTimer = 0;

      if (actor.role === 'GK') {
        actor.saves += 1;
      } else if (speed < 19) {
        actor.passes += 1;
      } else {
        actor.shots += 1;
      }

      if (powerShot) {
        powerShotZoomTimer = 0.75;
        soundEngine.playPowerShot();
      } else {
        soundEngine.playKick(speed < 20);
      }
    };

    let frameId = 0;
    let lastTime = performance.now();
    let elapsedTotal = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsedTotal += dt;

      if (!matchOver) {
        // Chocolate Buff timer
        if (chocolateBuffTimer > 0) {
          chocolateBuffTimer = Math.max(0, chocolateBuffTimer - dt);
          if (chocolateBuffTimer === 0) {
            ballMat.map = vanillaTex;
            ballMat.clearcoat = 0.4;
            ballMat.needsUpdate = true;
          }
          const roundedBuff = Math.ceil(chocolateBuffTimer * 10) / 10;
          if (Math.abs(roundedBuff - lastReportedBuff) >= 0.2 || chocolateBuffTimer === 0) {
            lastReportedBuff = roundedBuff;
            setChocolateBuffSec(roundedBuff);
          }

          // Fiery chocolate trail particles
          trailSpawnAcc += dt;
          if (trailSpawnAcc >= 0.035 && ballVel.lengthSq() > 4) {
            trailSpawnAcc = 0;
            const spark = new THREE.Mesh(trailGeo, trailMat);
            spark.position.copy(ballPos);
            scene.add(spark);
            trailSparks.push({ mesh: spark, age: 0 });
          }
        } else if (isPowerShotBall && ballVel.lengthSq() > 64) {
          trailSpawnAcc += dt;
          if (trailSpawnAcc >= 0.03) {
            trailSpawnAcc = 0;
            const spark = new THREE.Mesh(trailGeo, trailMat);
            spark.position.copy(ballPos);
            scene.add(spark);
            trailSparks.push({ mesh: spark, age: 0 });
          }
        }

        if (powerShotZoomTimer > 0) powerShotZoomTimer = Math.max(0, powerShotZoomTimer - dt);
        if (cheerBoost > 0) cheerBoost = Math.max(0, cheerBoost - dt * 0.38);

        if (fullTimePhase === 'celebrating') {
          fullTimeElapsed += dt;
          fullTimeTimer -= dt;
          fullTimeRainAcc += dt;
          cheerBoost = 0.9;

          if (fullTimeRainAcc >= 2.2) {
            fullTimeRainAcc = 0;
            spawnCandyRain(34, actors[starActorIdx].pos);
          }

          if (!starSpotlightShown && fullTimeElapsed >= 5.0) {
            starSpotlightShown = true;
            soundEngine.playStarSpotlight();
            spawnCandyRain(36, actors[starActorIdx].pos);
            setFullTimeUi((prev) => (prev ? { ...prev, showStarCard: true } : prev));
          }

          // Gather celebrating team around center pitch & keep conceding squad slumped
          const huddleRadius = 4.2;
          let mateSlot = 0;
          for (let i = 0; i < actors.length; i++) {
            const a = actors[i];
            a.stateTimer += dt;
            if (a.team === fullTimeCelebTeam) {
              let targetX = 0;
              let targetZ = 0;
              if (i === starActorIdx) {
                targetX = 0;
                targetZ = 1.6;
                a.animState = 'celebrate';
              } else {
                const angle = ((mateSlot / 4) * Math.PI * 1.3) - Math.PI * 0.65;
                targetX = Math.sin(angle) * huddleRadius;
                targetZ = -Math.cos(angle) * huddleRadius * 0.65 - 0.6;
                mateSlot += 1;
                a.animState = 'celebrate_mate';
              }
              a.pos.x = THREE.MathUtils.lerp(a.pos.x, targetX, 1 - Math.exp(-3.2 * dt));
              a.pos.z = THREE.MathUtils.lerp(a.pos.z, targetZ, 1 - Math.exp(-3.2 * dt));
              const lookAngle = Math.atan2(camera.position.x - a.pos.x, camera.position.z - a.pos.z);
              let diff = lookAngle - a.facingAngle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              a.facingAngle += diff * (1 - Math.exp(-6 * dt));
            } else {
              a.animState = a.role === 'GK' ? 'gk_despair' : 'slump';
            }
          }

          if ((fullTimeTimer <= 0 || skipFullTimeRef.current) && pendingFullTimeResult) {
            fullTimePhase = 'summary';
            matchOver = true;
            setFullTimeUi(null);
            setMatchEndedResult(pendingFullTimeResult);
          }
        } else if (goalFreezeTimer > 0) {
          goalFreezeTimer -= dt;
          const scorer = actors[celebratingScorerIdx];
          for (let i = 0; i < actors.length; i++) {
            const a = actors[i];
            a.stateTimer += dt;
            if (a === scorer) {
              // Scorer turns gently toward camera and glides slightly toward center
              if (a.stateTimer < 0.8) {
                a.pos.x = THREE.MathUtils.lerp(a.pos.x, THREE.MathUtils.clamp(a.pos.x, -16, 16), 1 - Math.exp(-2.5 * dt));
              }
              const camYaw = Math.atan2(camera.position.x - a.pos.x, camera.position.z - a.pos.z);
              let diff = camYaw - a.facingAngle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              a.facingAngle += diff * (1 - Math.exp(-7 * dt));
            } else if (a.team === scorer.team) {
              const d = a.pos.distanceTo(scorer.pos);
              if (d > 2.6 && d < 18 && a.stateTimer < 1.2) {
                const dx = scorer.pos.x - a.pos.x;
                const dz = scorer.pos.z - a.pos.z;
                a.pos.x += (dx / d) * 4.5 * dt;
                a.pos.z += (dz / d) * 4.5 * dt;
                a.facingAngle = Math.atan2(dx, dz);
              }
            }
          }
          if (goalFreezeTimer <= 0) {
            setGoalBanner(null);
            resetPositionsForKickoff();
            soundEngine.playWhistle(false);
          }
        } else {
          // Match Clock
          matchTimer = Math.max(0, matchTimer - dt);
          const sec = Math.ceil(matchTimer);
          if (sec !== lastReportedSecond) {
            lastReportedSecond = sec;
            setTimeLeft(sec);
          }
          if (matchTimer <= 0) {
            fullTimePhase = 'celebrating';
            fullTimeTimer = 9.5;
            fullTimeElapsed = 0;
            fullTimeRainAcc = 0;
            starSpotlightShown = false;
            setGoalBanner(null);
            soundEngine.playWhistle(true);
            const won = pScore > aScore;
            const draw = pScore === aScore;
            soundEngine.playFullTimeFanfare(pScore >= aScore);

            const baseWafers = won ? 80 : draw ? 50 : 30;
            const goalBonus = pScore * 15;
            const totalWafers = baseWafers + goalBonus + wafersBrokenTotal;
            let goldReward = won ? 3 : 1;
            let tournamentChampion = false;
            let draftChampion = false;
            let extraDraftWafers = 0;

            if (matchConfig.mode === 'tournament') {
              if (won && matchConfig.roundIndex === 2) {
                goldReward = 15;
                tournamentChampion = true;
              } else if (won) {
                goldReward = 4;
              } else {
                goldReward = 1;
              }
            } else if (matchConfig.mode === 'draft') {
              const stageMeta = DRAFT_OPPONENTS[matchConfig.draftStageIndex ?? 0];
              if (won && stageMeta) {
                goldReward = stageMeta.goldReward;
                extraDraftWafers = stageMeta.waferReward;
                draftChampion = (matchConfig.draftStageIndex ?? 0) === 1;
              } else {
                goldReward = 1;
              }
            }

            const { actor: starActor, award: starAward } = computeMatchStar();
            starActorIdx = actors.indexOf(starActor);
            fullTimeCelebTeam = pScore >= aScore ? 'player' : 'ai';

            pendingFullTimeResult = {
              playerScore: pScore,
              opponentScore: aScore,
              won,
              wafersEarned: totalWafers + (tournamentChampion ? 250 : 0) + extraDraftWafers,
              waferBlocksBroken: waferBlocksCount,
              goldChocolateEarned: goldReward,
              mode: matchConfig.mode,
              tournamentChampion,
              draftChampion,
              starPlayer: starAward,
            };

            actors.forEach((a) => {
              a.vel.set(0, 0, 0);
              a.stateTimer = 0;
              if (a.team === fullTimeCelebTeam) {
                a.animState = a === starActor ? 'celebrate' : 'celebrate_mate';
              } else {
                a.animState = a.role === 'GK' ? 'gk_despair' : 'slump';
              }
            });
            ballPos.set(0, 0.46, 0);
            ballVel.set(0, 0, 0);
            spawnCandyRain(70, new THREE.Vector3(0, 0, 0));

            setFullTimeUi({
              won,
              draw,
              playerScore: pScore,
              opponentScore: aScore,
              starPlayer: starAward,
              showStarCard: false,
            });
          } else {

          // Active player input vector
          let inX = 0;
          let inZ = 0;
          const k = keysRef.current;
          if (k['w'] || k['arrowup']) inZ -= 1;
          if (k['s'] || k['arrowdown']) inZ += 1;
          if (k['a'] || k['arrowleft']) inX -= 1;
          if (k['d'] || k['arrowright']) inX += 1;
          if (joyRef.current.active) {
            inX += joyRef.current.dx;
            inZ += joyRef.current.dy;
          }
          const inLen = Math.hypot(inX, inZ);
          if (inLen > 1) {
            inX /= inLen;
            inZ /= inLen;
          }

          const activeActor = actors[activePlayerIdx];
          const buffSpeed = chocolateBuffTimer > 0 ? 1.5 : 1.0;

          // Handle Action Queue (Pass / Shoot / Power Shot)
          const distToBall = activeActor.pos.distanceTo(ballPos);
          const q = actionQueueRef.current;
          if (q.pass || q.shoot || q.power) {
            if (distToBall < 2.35) {
              if (q.power || q.shoot) {
                const isPower = q.power;
                const targetX = PITCH_HALF_X + 0.5;
                const aimZ = inLen > 0.2 ? THREE.MathUtils.clamp(ballPos.z + inZ * 5.2, -3.5, 3.5) : (Math.random() - 0.5) * 2.8;
                const dx = targetX - ballPos.x;
                const dz = aimZ - ballPos.z;
                const spd = (isPower ? 30 : 22) * activeActor.shootPower;
                const distToGoal = Math.max(4, dx);
                const lift = isPower
                  ? THREE.MathUtils.clamp(distToGoal * 0.14, 1.3, 3.3)
                  : THREE.MathUtils.clamp(distToGoal * 0.11, 1.0, 2.6);
                kickBallFromActor(activeActor, dx, dz, spd, lift, isPower);
              } else if (q.pass) {
                // Find best teammate in aim direction or forward
                let bestTeammate: SimActor | null = null;
                let bestScore = -999;
                const aimDirX = inLen > 0.2 ? inX : Math.sin(activeActor.facingAngle);
                const aimDirZ = inLen > 0.2 ? inZ : Math.cos(activeActor.facingAngle);
                for (let i = 0; i < 5; i++) {
                  if (i === activePlayerIdx) continue;
                  const mate = actors[i];
                  const tx = mate.pos.x - activeActor.pos.x;
                  const tz = mate.pos.z - activeActor.pos.z;
                  const d = Math.hypot(tx, tz) || 1;
                  const dot = (tx / d) * aimDirX + (tz / d) * aimDirZ;
                  const score = dot * 10 - d * 0.15;
                  if (score > bestScore) {
                    bestScore = score;
                    bestTeammate = mate;
                  }
                }
                if (bestTeammate) {
                  kickBallFromActor(
                    activeActor,
                    bestTeammate.pos.x - ballPos.x,
                    bestTeammate.pos.z - ballPos.z,
                    17.5,
                    1.2,
                    false
                  );
                  activePlayerIdx = actors.indexOf(bestTeammate);
                }
              }
            } else if (q.pass) {
              // Without ball: Switch to nearest teammate to ball OR slide tackle if close!
              let nearestIdx = activePlayerIdx;
              let nearestD = Infinity;
              for (let i = 1; i < 5; i++) {
                const d = actors[i].pos.distanceTo(ballPos);
                if (d < nearestD) {
                  nearestD = d;
                  nearestIdx = i;
                }
              }
              if (nearestIdx !== activePlayerIdx && distToBall > 4.2) {
                activePlayerIdx = nearestIdx;
              } else if (activeActor.tackleCooldown <= 0) {
                // Slide tackle!
                activeActor.animState = 'tackle';
                activeActor.stateTimer = 0;
                activeActor.tackleCooldown = 1.1;
                const tx = ballPos.x - activeActor.pos.x;
                const tz = ballPos.z - activeActor.pos.z;
                const tl = Math.hypot(tx, tz) || 1;
                activeActor.vel.set((tx / tl) * 14, 0, (tz / tl) * 14);
                soundEngine.playKick(true);
              }
            }
            q.pass = false;
            q.shoot = false;
            q.power = false;
          }

          // Determine closest AI outfielder to ball for AI pressing
          let closestAiChaserIdx = 9;
          let minAiDist = Infinity;
          for (let i = 6; i < 10; i++) {
            const d = actors[i].pos.distanceTo(ballPos);
            if (d < minAiDist) {
              minAiDist = d;
              closestAiChaserIdx = i;
            }
          }

          // Team Press (Second Defender Press) Logic
          if (pressTapTimerRef.current > 0) {
            pressTapTimerRef.current = Math.max(0, pressTapTimerRef.current - dt);
          }
          const userWantsPress = pressHeldRef.current || pressTapTimerRef.current > 0;
          const opponentPossessing = lastTouchActor?.team === 'ai' || minAiDist < 2.6;
          const canExecutePress = userWantsPress && !pressCooldownLocked && pressStamina > 0;
          const pressIsActiveNow = canExecutePress && opponentPossessing;

          if (canExecutePress) {
            pressStamina = Math.max(0, pressStamina - 28 * dt);
            if (pressStamina <= 0) {
              pressCooldownLocked = true;
              pressTapTimerRef.current = 0;
            }
          } else {
            pressStamina = Math.min(100, pressStamina + 22 * dt);
            if (pressCooldownLocked && pressStamina >= 35) {
              pressCooldownLocked = false;
            }
          }

          // Pick nearest AI-controlled outfield teammate to apply double-team pressure
          activePressTeammateIdx = -1;
          if (pressIsActiveNow) {
            let bestMateDist = Infinity;
            for (let i = 1; i < 5; i++) {
              if (i === activePlayerIdx) continue;
              const d = actors[i].pos.distanceTo(ballPos);
              if (d < bestMateDist) {
                bestMateDist = d;
                activePressTeammateIdx = i;
              }
            }
          }

          const roundedStamina = Math.round(pressStamina);
          if (Math.abs(roundedStamina - lastReportedPressStamina) >= 2 || roundedStamina === 0 || roundedStamina === 100) {
            lastReportedPressStamina = roundedStamina;
            setPressStaminaUi(roundedStamina);
          }
          if (pressIsActiveNow !== lastReportedPressActive) {
            lastReportedPressActive = pressIsActiveNow;
            setPressActiveUi(pressIsActiveNow);
          }
          if (pressCooldownLocked !== lastReportedPressLocked) {
            lastReportedPressLocked = pressCooldownLocked;
            setPressLockedUi(pressCooldownLocked);
          }

          // Update All 10 Actors
          for (let i = 0; i < actors.length; i++) {
            const actor = actors[i];
            actor.stateTimer += dt;
            if (actor.tackleCooldown > 0) actor.tackleCooldown = Math.max(0, actor.tackleCooldown - dt);

            const isActiveUser = i === activePlayerIdx;
            const isPressingMate = i === activePressTeammateIdx;
            const baseSpeed = 9.4 * actor.speedMult * (isActiveUser ? buffSpeed : 1.0);

            if (actor.animState === 'tackle' && actor.stateTimer < 0.42) {
              actor.pos.addScaledVector(actor.vel, dt);
              actor.vel.multiplyScalar(Math.exp(-3.5 * dt));
              if (actor.pos.distanceTo(ballPos) < 1.35) {
                actor.tackles += 1;
                kickBallFromActor(actor, 1, (Math.random() - 0.5) * 0.5, 13, 1.4, false);
              }
            } else {
              if (actor.animState === 'kick' && actor.stateTimer > 0.28) {
                actor.animState = 'idle';
              }
              if (actor.animState === 'tackle' && actor.stateTimer >= 0.42) {
                actor.animState = 'idle';
              }

              let desiredVx = 0;
              let desiredVz = 0;

              if (isActiveUser) {
                desiredVx = inX * baseSpeed;
                desiredVz = inZ * baseSpeed;
              } else if (actor.role === 'GK') {
                // Goalkeeper guards goal line & tracks ball Z
                const goalX = actor.team === 'player' ? -PITCH_HALF_X + 1.8 : PITCH_HALF_X - 1.8;
                const targetZ = THREE.MathUtils.clamp(ballPos.z * 0.55, -GOAL_HALF_WIDTH + 0.6, GOAL_HALF_WIDTH - 0.6);
                const dx = goalX - actor.pos.x;
                const dz = targetZ - actor.pos.z;
                const dist = Math.hypot(dx, dz);
                if (dist > 0.2) {
                  const spd = Math.min(baseSpeed * 0.85, dist * 4.5);
                  desiredVx = (dx / dist) * spd;
                  desiredVz = (dz / dist) * spd;
                }
                // GK clears ball if close
                if (actor.pos.distanceTo(ballPos) < 1.55) {
                  const clearDir = actor.team === 'player' ? 1 : -1;
                  kickBallFromActor(actor, clearDir, (Math.random() - 0.5) * 0.7, 19, 3.2, false);
                }
              } else if (actor.team === 'player') {
                if (isPressingMate) {
                  // Aggressive Second-Defender Press toward ball carrier!
                  const dx = ballPos.x - actor.pos.x;
                  const dz = ballPos.z - actor.pos.z;
                  const dist = Math.hypot(dx, dz) || 1;
                  const pressSpd = baseSpeed * 1.28;
                  desiredVx = (dx / dist) * pressSpd;
                  desiredVz = (dz / dist) * pressSpd;

                  if (dist < 1.5 && actor.tackleCooldown <= 0) {
                    actor.animState = 'tackle';
                    actor.stateTimer = 0;
                    actor.tackleCooldown = 1.25;
                    actor.tackles += 1;
                    actor.vel.set((dx / dist) * 14.5, 0, (dz / dist) * 14.5);
                    kickBallFromActor(actor, 1, (Math.random() - 0.5) * 0.45, 13.5, 1.3, false);
                  }
                } else {
                  // Friendly teammate AI positioning
                  const ballSideShift = THREE.MathUtils.clamp(ballPos.x * 0.35, -7, 8);
                  const targetX = THREE.MathUtils.clamp(actor.homePos.x + ballSideShift, -PITCH_HALF_X + 3, PITCH_HALF_X - 3);
                  const targetZ = THREE.MathUtils.clamp(actor.homePos.z + ballPos.z * 0.25, -PITCH_HALF_Z + 2, PITCH_HALF_Z - 2);
                  const dx = targetX - actor.pos.x;
                  const dz = targetZ - actor.pos.z;
                  const dist = Math.hypot(dx, dz);
                  if (dist > 0.6) {
                    const spd = Math.min(baseSpeed * 0.75, dist * 2.5);
                    desiredVx = (dx / dist) * spd;
                    desiredVz = (dz / dist) * spd;
                  }
                }
              } else {
                // Opponent AI
                if (i === closestAiChaserIdx) {
                  const dx = ballPos.x - actor.pos.x;
                  const dz = ballPos.z - actor.pos.z;
                  const dist = Math.hypot(dx, dz) || 1;
                  const spd = baseSpeed * 0.92;
                  desiredVx = (dx / dist) * spd;
                  desiredVz = (dz / dist) * spd;

                  if (dist < 1.3 && actor.stateTimer > 0.35) {
                    if (actor.pos.x < -7.5) {
                      // AI shoots at player's left goal!
                      kickBallFromActor(
                        actor,
                        -PITCH_HALF_X - ballPos.x,
                        (Math.random() - 0.5) * 4.6 - ballPos.z,
                        19 * actor.shootPower,
                        2.5,
                        Math.random() < 0.25
                      );
                    } else {
                      // AI dribbles / advances toward left goal
                      kickBallFromActor(actor, -1, (Math.random() - 0.5) * 0.6, 10.5, 0.5, false);
                    }
                  }
                } else {
                  const shift = THREE.MathUtils.clamp(ballPos.x * 0.35, -9, 7);
                  const targetX = THREE.MathUtils.clamp(actor.homePos.x + shift, -PITCH_HALF_X + 3, PITCH_HALF_X - 2);
                  const targetZ = THREE.MathUtils.clamp(actor.homePos.z + ballPos.z * 0.28, -PITCH_HALF_Z + 2, PITCH_HALF_Z - 2);
                  const dx = targetX - actor.pos.x;
                  const dz = targetZ - actor.pos.z;
                  const dist = Math.hypot(dx, dz);
                  if (dist > 0.6) {
                    const spd = Math.min(baseSpeed * 0.72, dist * 2.4);
                    desiredVx = (dx / dist) * spd;
                    desiredVz = (dz / dist) * spd;
                  }
                }
              }

              const velDamp = 1 - Math.exp(-12 * dt);
              actor.vel.x = THREE.MathUtils.lerp(actor.vel.x, desiredVx, velDamp);
              actor.vel.z = THREE.MathUtils.lerp(actor.vel.z, desiredVz, velDamp);
              actor.pos.addScaledVector(actor.vel, dt);

              // Keep actors within stadium apron bounds
              actor.pos.x = THREE.MathUtils.clamp(actor.pos.x, -PITCH_HALF_X + 0.5, PITCH_HALF_X - 0.5);
              actor.pos.z = THREE.MathUtils.clamp(actor.pos.z, -PITCH_HALF_Z - 0.6, PITCH_HALF_Z + 0.6);

              const spdNow = Math.hypot(actor.vel.x, actor.vel.z);
              if (spdNow > 0.4) {
                const targetYaw = Math.atan2(actor.vel.x, actor.vel.z);
                let diff = targetYaw - actor.facingAngle;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                actor.facingAngle += diff * (1 - Math.exp(-14 * dt));
              }

              if (actor.animState !== 'kick') {
                actor.animState = spdNow > 0.65 ? 'run' : 'idle';
              }

              // Dribble magnetism for active player
              if (isActiveUser && actor.pos.distanceTo(ballPos) < 1.15 && ballPos.y < 1.3 && actor.animState !== 'kick') {
                const fwdX = Math.sin(actor.facingAngle);
                const fwdZ = Math.cos(actor.facingAngle);
                const dribbleTargetX = actor.pos.x + fwdX * 0.92;
                const dribbleTargetZ = actor.pos.z + fwdZ * 0.92;
                ballPos.x = THREE.MathUtils.lerp(ballPos.x, dribbleTargetX, 1 - Math.exp(-18 * dt));
                ballPos.z = THREE.MathUtils.lerp(ballPos.z, dribbleTargetZ, 1 - Math.exp(-18 * dt));
                ballVel.x = actor.vel.x * 1.08;
                ballVel.z = actor.vel.z * 1.08;
                lastTouchActor = actor;
                lastPlayerTouch = actor;
              }
            }
          }

          // Ball Physics
          ballVel.y -= 18.5 * dt; // Gravity
          ballPos.addScaledVector(ballVel, dt);

          // Ground bounce & friction
          if (ballPos.y <= 0.46) {
            ballPos.y = 0.46;
            if (ballVel.y < -2.2) {
              ballVel.y = -ballVel.y * 0.52;
            } else {
              ballVel.y = 0;
            }
            const grassDrag = Math.exp(-1.55 * dt);
            ballVel.x *= grassDrag;
            ballVel.z *= grassDrag;
          } else {
            const airDrag = Math.exp(-0.25 * dt);
            ballVel.x *= airDrag;
            ballVel.z *= airDrag;
          }

          // Spin ice cream scoop ball realistically
          ballMesh.rotation.z -= (ballVel.x * dt) / 0.46;
          ballMesh.rotation.x += (ballVel.z * dt) / 0.46;

          // Check Chocolate River Splash on Both Sidelines!
          if (Math.abs(ballPos.z) > PITCH_HALF_Z + 0.55) {
            const signZ = Math.sign(ballPos.z);
            spawnChocolateSplash(ballPos.x, signZ * (PITCH_HALF_Z + 2.0));
            // Bounce ball back onto pitch cleanly with chocolate buff!
            ballPos.z = signZ * (PITCH_HALF_Z - 1.1);
            ballVel.z = -signZ * Math.max(5.5, Math.abs(ballVel.z) * 0.75);
            ballVel.y = 4.2;
          }

          // Instant Goal Scoring & Non-Blocking Destructible Wafer Goal Structure
          const inGoalMouthZ = Math.abs(ballPos.z) < GOAL_HALF_WIDTH - 0.32;
          const underCrossbar = ballPos.y <= GOAL_HEIGHT - 0.1;

          // 1. Check Goal Line Crossing FIRST — goals count immediately without requiring blocks to break
          if (ballPos.x >= PITCH_HALF_X && inGoalMouthZ && underCrossbar) {
            if (isPowerShotBall) {
              spawnWaferExplosion(stadium.rightGoalBlocks, ballPos, 5);
            }
            triggerGoal('player');
          } else if (ballPos.x <= -PITCH_HALF_X && inGoalMouthZ && underCrossbar) {
            if (isPowerShotBall) {
              spawnWaferExplosion(stadium.leftGoalBlocks, ballPos, 5);
            }
            triggerGoal('ai');
          } else {
            // 2. Outer Post / Crossbar Frame Collision (never blocks open goal mouth)
            if (Math.abs(ballPos.x) >= PITCH_HALF_X - 0.36 && Math.abs(ballPos.x) <= PITCH_HALF_X + 0.36) {
              const nearPost =
                Math.abs(Math.abs(ballPos.z) - GOAL_HALF_WIDTH) < 0.35 && ballPos.y <= GOAL_HEIGHT + 0.35;
              const nearBar =
                Math.abs(ballPos.z) <= GOAL_HALF_WIDTH + 0.35 && Math.abs(ballPos.y - GOAL_HEIGHT) < 0.32;
              if (nearPost || nearBar) {
                const targetBlocks = ballPos.x > 0 ? stadium.rightGoalBlocks : stadium.leftGoalBlocks;
                if (isPowerShotBall) {
                  spawnWaferExplosion(targetBlocks, ballPos, 5);
                }
                ballVel.x = -ballVel.x * 0.72;
                ballPos.x = Math.sign(ballPos.x) * (PITCH_HALF_X - 0.52);
              }
            }

            if (Math.abs(ballPos.x) > PITCH_HALF_X + GOAL_DEPTH - 0.35 && inGoalMouthZ) {
              ballVel.x = -ballVel.x * 0.4;
              ballPos.x = Math.sign(ballPos.x) * (PITCH_HALF_X + GOAL_DEPTH - 0.4);
            } else if (Math.abs(ballPos.x) > PITCH_HALF_X + 0.25 && !inGoalMouthZ) {
              // Endline bounce back into pitch for fast arcade flow
              const signX = Math.sign(ballPos.x);
              ballPos.x = signX * (PITCH_HALF_X - 0.6);
              ballVel.x = -signX * Math.max(4.5, Math.abs(ballVel.x) * 0.65);
            }
          }
        }
        }
      }

      // Sync actor meshes & animations
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        a.rig.root.position.copy(a.pos);
        a.rig.root.rotation.y = a.facingAngle;
        const showGoalStarRing = goalFreezeTimer > 0 && i === celebratingScorerIdx;
        const showFullTimeStarRing = fullTimePhase === 'celebrating' && starSpotlightShown && i === starActorIdx;
        a.rig.activeRing.visible =
          (fullTimePhase === 'none' && goalFreezeTimer <= 0 && i === activePlayerIdx) ||
          showGoalStarRing ||
          showFullTimeStarRing;
        a.rig.passRing.visible = false;
        const isPressRingVisible =
          i === activePressTeammateIdx && !matchOver && goalFreezeTimer <= 0 && fullTimePhase === 'none';
        a.rig.pressRing.visible = isPressRingVisible;
        if (isPressRingVisible) {
          const pulseScale = 1 + Math.sin(elapsedTotal * 14) * 0.14;
          a.rig.pressRing.scale.setScalar(pulseScale);
          (a.rig.pressRing.material as THREE.MeshBasicMaterial).opacity =
            0.7 + Math.sin(elapsedTotal * 14) * 0.25;
        }
        const speedRatio = Math.min(1, Math.hypot(a.vel.x, a.vel.z) / 10);
        animatePlayerRig(a.rig, a.animState, speedRatio, dt, a.stateTimer);
      }

      // Sync ball & shadow
      ballMesh.position.copy(ballPos);
      ballShadow.position.set(ballPos.x, 0.035, ballPos.z);
      const shadowScale = Math.max(0.45, 1 - (ballPos.y - 0.46) * 0.14);
      ballShadow.scale.setScalar(shadowScale);

      // Update Wafer Chunks (bounce then fly toward HUD resource counter!)
      for (let i = waferChunks.length - 1; i >= 0; i--) {
        const c = waferChunks[i];
        c.age += dt;
        if (!c.flyingToHud && c.age > 1.1) {
          c.flyingToHud = true;
        }
        if (c.flyingToHud) {
          _v1.set(camera.position.x + 12, camera.position.y + 8, camera.position.z - 6);
          c.mesh.position.lerp(_v1, 1 - Math.exp(-8 * dt));
          c.mesh.scale.multiplyScalar(Math.exp(-2.8 * dt));
          if (c.age > 1.85) {
            scene.remove(c.mesh);
            waferChunks.splice(i, 1);
            continue;
          }
        } else {
          c.vel.y -= 18 * dt;
          c.mesh.position.addScaledVector(c.vel, dt);
          if (c.mesh.position.y < 0.2) {
            c.mesh.position.y = 0.2;
            c.vel.y = -c.vel.y * 0.45;
            c.vel.x *= 0.8;
            c.vel.z *= 0.8;
          }
          c.mesh.rotation.x += c.rotVel.x * dt;
          c.mesh.rotation.y += c.rotVel.y * dt;
        }
      }

      // Update Chocolate Splash Drops
      for (let i = splashDrops.length - 1; i >= 0; i--) {
        const s = splashDrops[i];
        s.age += dt;
        s.vel.y -= 16 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.scale.setScalar(Math.max(0.01, 1 - s.age * 1.1));
        if (s.age > 0.9 || s.mesh.position.y < -0.2) {
          scene.remove(s.mesh);
          splashDrops.splice(i, 1);
        }
      }

      // Update Chocolate/Power Trail Sparks
      for (let i = trailSparks.length - 1; i >= 0; i--) {
        const sp = trailSparks[i];
        sp.age += dt;
        sp.mesh.scale.setScalar(Math.max(0.01, 1 - sp.age * 2.5));
        if (sp.age > 0.4) {
          scene.remove(sp.mesh);
          trailSparks.splice(i, 1);
        }
      }

      // Update 3D Candy Rain
      for (let i = candyRainItems.length - 1; i >= 0; i--) {
        const item = candyRainItems[i];
        item.age += dt;
        item.mesh.position.y += item.velY * dt;
        item.mesh.rotation.x += item.rotVel.x * dt;
        item.mesh.rotation.y += item.rotVel.y * dt;
        if (item.age > 4.2 || item.mesh.position.y < -0.5) {
          scene.remove(item.mesh);
          candyRainItems.splice(i, 1);
        }
      }

      // Stadium update (flowing chocolate rivers & jumping gummy bears)
      stadium.update(dt, elapsedTotal, cheerBoost);

      // Smooth 3D Broadcast Camera (damped tracking, scorer celebration focus, & full-time gentle orbit)
      const camDamp = 1 - Math.exp(-5.0 * dt);
      let targetFov = 44;

      if (fullTimePhase === 'celebrating') {
        const starActor = actors[starActorIdx];
        if (starSpotlightShown) {
          targetFov = 34;
          const orbitAngle = (fullTimeElapsed - 5.0) * 0.52;
          _camTarget.set(
            starActor.pos.x + Math.sin(orbitAngle) * 7.8,
            4.6,
            starActor.pos.z + Math.cos(orbitAngle) * 7.8
          );
          _lookTarget.set(starActor.pos.x, 1.35, starActor.pos.z);
        } else {
          targetFov = 40;
          const orbitAngle = -0.35 + fullTimeElapsed * 0.42;
          _camTarget.set(
            Math.sin(orbitAngle) * 14.5,
            8.2,
            Math.cos(orbitAngle) * 14.5
          );
          _lookTarget.set(0, 1.15, 0);
        }
        camera.position.lerp(_camTarget, 1 - Math.exp(-3.4 * dt));
        camera.lookAt(_lookTarget);
      } else if (goalFreezeTimer > 0) {
        targetFov = 36;
        const scorer = actors[celebratingScorerIdx];
        const celebAngle = Math.sin((4.0 - goalFreezeTimer) * 0.85) * 3.2;
        _camTarget.set(
          THREE.MathUtils.clamp(scorer.pos.x * 0.82 + celebAngle, -15, 15),
          9.8,
          THREE.MathUtils.clamp(scorer.pos.z * 0.65 + 14.5, 9, 22)
        );
        camera.position.lerp(_camTarget, 1 - Math.exp(-4.2 * dt));
        _lookTarget.set(scorer.pos.x, 1.3, scorer.pos.z);
        camera.lookAt(_lookTarget);
      } else {
        targetFov = powerShotZoomTimer > 0 ? 37 : 44;
        _camTarget.set(
          THREE.MathUtils.clamp(ballPos.x * 0.62, -14, 14),
          powerShotZoomTimer > 0 ? 14.5 : 16.8,
          24.2 + THREE.MathUtils.clamp(ballPos.z * 0.3, -4, 4)
        );
        camera.position.lerp(_camTarget, camDamp);
        _lookTarget.set(ballPos.x * 0.65, 0.8, ballPos.z * 0.35);
        camera.lookAt(_lookTarget);
      }

      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
        camera.updateProjectionMatrix();
      }

      // Project active player's (or celebrating star's) 3D head position to screen for floating Turkish Name + GEN tag
      const tagActor =
        fullTimePhase === 'celebrating'
          ? actors[starActorIdx]
          : goalFreezeTimer > 0
            ? actors[celebratingScorerIdx]
            : actors[activePlayerIdx];
      _proj.set(tagActor.pos.x, tagActor.pos.y + 2.55, tagActor.pos.z);
      _proj.project(camera);
      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || window.innerHeight;
      const sx = (_proj.x * 0.5 + 0.5) * cw;
      const sy = (-_proj.y * 0.5 + 0.5) * ch;
      const visible =
        fullTimePhase !== 'summary' &&
        !matchOver &&
        _proj.z < 1 &&
        sx > 30 &&
        sx < cw - 30 &&
        sy > 30 &&
        sy < ch - 30;
      setBadgePos({
        x: Math.round(sx),
        y: Math.round(sy),
        name: tagActor.name,
        gen: tagActor.gen,
        visible,
      });

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);

      actors.forEach((a) => {
        scene.remove(a.rig.root);
        a.rig.disposables.forEach((d) => d.dispose());
      });
      stadium.dispose();
      ballGeo.dispose();
      ballMat.dispose();
      vanillaTex.dispose();
      chocoTex.dispose();
      ballShadowGeo.dispose();
      ballShadowMat.dispose();
      contactShadowTex.dispose();
      waferChunkTex.dispose();
      waferChunkGeo.dispose();
      waferChunkMat.dispose();
      splashGeo.dispose();
      splashMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      candyRainGeos.forEach((g) => g.dispose());
      candyRainMats.forEach((m) => m.dispose());
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [matchConfig, starting11, playerKit]);

  // Virtual Joystick pointer handlers
  const updateJoystickFromPointer = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyRef.current = { active: true, dx: dx / maxR, dy: dy / maxR };
    setJoyActive(true);
    setJoyKnob({ x: dx, y: dy });
  };

  const resetJoystick = () => {
    joyRef.current = { active: false, dx: 0, dy: 0 };
    setJoyActive(false);
    setJoyKnob({ x: 0, y: 0 });
  };

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  if (webglError) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#180d29] p-6">
        <div className="fc-card max-w-md rounded-2xl p-6 text-center">
          <h2 className="font-display text-2xl font-extrabold text-amber-300">3D Stadyum Başlatılamadı</h2>
          <p className="mt-2 text-sm text-purple-200">
            Tarayıcınızda WebGL desteği kapalı görünüyor. Lütfen donanım hızlandırmayı açıp tekrar deneyin.
          </p>
          <button
            onClick={onAbortMatch}
            className="mt-5 rounded-xl bg-amber-400 px-6 py-2.5 font-display text-sm font-extrabold text-slate-950"
          >
            Ana Merkeze Dön
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-30 overflow-hidden bg-[#ffd3e8] select-none">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Active Player Floating Name Tag + GEN Badge */}
      {badgePos.visible && !matchEndedResult && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
          style={{ left: `${badgePos.x}px`, top: `${badgePos.y}px` }}
        >
          <div className="flex items-center gap-1.5 rounded-lg border border-amber-300/80 bg-[#1a0d2e]/90 px-2.5 py-0.5 shadow-lg">
            <span className="font-mono-num text-xs font-extrabold text-amber-300">{badgePos.gen}</span>
            <span className="text-xs font-bold whitespace-nowrap text-white">{badgePos.name}</span>
          </div>
        </div>
      )}

      {/* Top Broadcast Scoreboard & Live Resource HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:p-4">
        <button
          onClick={() => {
            soundEngine.playUiClick();
            onAbortMatch();
          }}
          className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/20 bg-[#1a0d2e]/90 px-3 py-2 text-xs font-bold text-white shadow-lg transition hover:bg-[#2a154a]"
        >
          <ArrowLeft className="h-4 w-4 text-amber-300" />
          <span className="hidden sm:inline whitespace-nowrap">Maçtan Çık</span>
        </button>

        {/* Scoreboard */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center overflow-hidden rounded-xl border border-amber-300/40 bg-[#1a0d2e]/92 shadow-xl">
            <div
              className="flex items-center gap-2 px-3 py-1.5 sm:px-4"
              style={{ backgroundColor: playerKit.primaryColor }}
            >
              <span className="font-display text-xs font-black tracking-wide text-white sm:text-sm whitespace-nowrap">
                TATLI İMP.
              </span>
              <span className="font-mono-num text-xs font-bold text-amber-200">{teamGen}</span>
            </div>
            <div className="flex items-center gap-2.5 px-3.5 py-1.5 font-mono-num text-lg font-black text-white sm:text-xl">
              <span>{playerScore}</span>
              <span className="text-amber-300">-</span>
              <span>{aiScore}</span>
            </div>
            <div
              className="flex items-center gap-2 px-3 py-1.5 sm:px-4"
              style={{ backgroundColor: matchConfig.opponentKitPrimary }}
            >
              <span className="font-mono-num text-xs font-bold text-white/90">{matchConfig.opponentGen}</span>
              <span className="font-display text-xs font-black tracking-wide text-white sm:text-sm whitespace-nowrap">
                {matchConfig.opponentName}
              </span>
            </div>
            <div className="border-l border-white/15 bg-[#110820] px-3 py-1.5 font-mono-num text-sm font-extrabold text-amber-300">
              {formatClock(timeLeft)}
            </div>
          </div>

          {chocolateBuffSec > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-400/70 bg-[#4a210f]/95 px-3 py-1 text-xs font-extrabold text-amber-200 shadow-lg">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>Çikolatalı Dondurma · 1.5x Hız ({chocolateBuffSec.toFixed(1)} sn)</span>
            </div>
          )}

          {pressActiveUi && (
            <div className="flex items-center gap-1.5 rounded-lg border border-orange-400/80 bg-[#5c160b]/95 px-3 py-1 text-xs font-black tracking-wide text-orange-200 shadow-lg">
              <ShieldAlert className="h-3.5 w-3.5 text-orange-400" />
              <span>PRES AKTİF!</span>
            </div>
          )}
        </div>

        {/* Live Wafer Counter + Mute */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-[#1a0d2e]/92 px-3 py-1.5 shadow-lg">
            <Cookie className="h-4 w-4 text-amber-300" />
            <span className="font-mono-num text-xs font-extrabold text-amber-300 sm:text-sm">
              +{waferCountLive}
            </span>
          </div>
          <button
            onClick={onToggleMute}
            aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-[#1a0d2e]/92 text-white shadow-lg transition hover:bg-[#2d174e]"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
          </button>
        </div>
      </div>

      {/* Minimal Per-Goal Celebration Banner (3-5 seconds, no large scorer name across screen) */}
      {goalBanner && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4">
          <div
            className={`rounded-2xl border-2 px-6 py-2.5 text-center shadow-2xl ${
              goalBanner.team === 'player'
                ? 'border-amber-300 bg-gradient-to-r from-rose-600 via-amber-500 to-rose-600'
                : 'border-sky-300 bg-gradient-to-r from-slate-900 via-sky-700 to-slate-900'
            }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-200" />
              <span className="font-display text-2xl font-black tracking-wider text-white sm:text-3xl">
                GOL!
              </span>
              {goalBanner.isPowerGoal && (
                <span className="rounded-md bg-black/30 px-2 py-0.5 text-[10px] font-black tracking-wider text-amber-200 uppercase">
                  SÜPER ŞUT
                </span>
              )}
            </div>
            <div className="mt-1 rounded-lg bg-black/30 px-3 py-0.5 font-mono-num text-xs font-extrabold text-white sm:text-sm">
              TATLI İMP. {goalBanner.playerScore} - {goalBanner.aiScore} {matchConfig.opponentName}
            </div>
          </div>
        </div>
      )}

      {/* Full-Time 3D Pitch Celebration & Maçın Tatlı Yıldızı Card Spotlight (9.5 seconds) */}
      {fullTimeUi && !matchEndedResult && (
        <div className="pointer-events-none fixed inset-x-0 top-18 bottom-5 z-30 flex flex-col items-center justify-between px-4">
          <div className="rounded-2xl border border-amber-300/75 bg-[#1a0d2e]/92 px-5 py-2.5 text-center shadow-2xl">
            <div className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
              SON DÜDÜK ÇALDI
            </div>
            <div className="mt-0.5 font-display text-xl font-black text-white sm:text-2xl">
              {fullTimeUi.won
                ? 'KAZANAN: TATLI İMPARATORLUK!'
                : fullTimeUi.draw
                  ? 'MAÇ BERABERE SONA ERDİ!'
                  : `KAZANAN: ${matchConfig.opponentName}!`}
            </div>
            <div className="mt-0.5 font-mono-num text-base font-black text-amber-300">
              {fullTimeUi.playerScore} - {fullTimeUi.opponentScore}
            </div>
          </div>

          {fullTimeUi.showStarCard ? (
            <div className="pointer-events-auto flex w-full max-w-md flex-col items-center rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-[#2d1350] via-[#1c0c34] to-[#3b1912] p-5 text-center shadow-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/60 bg-amber-400/20 px-3.5 py-1 text-xs font-black tracking-wider text-amber-300 uppercase">
                <Crown className="h-4 w-4 text-amber-300" />
                <span>Maçın Tatlı Yıldızı</span>
              </div>

              <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:text-left">
                {fullTimeUi.starPlayer.card && (
                  <div className="shrink-0">
                    <PlayerCardGraphic player={fullTimeUi.starPlayer.card} size="md" />
                  </div>
                )}

                <div className="flex flex-col items-center sm:items-start">
                  <div className="font-display text-2xl font-black text-white">
                    {fullTimeUi.starPlayer.name}
                  </div>
                  <div className="mt-0.5 text-xs font-extrabold text-amber-200">
                    {fullTimeUi.starPlayer.teamName}
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-black/40 px-3 py-1 font-mono-num text-xs font-black text-amber-300">
                    <span>{fullTimeUi.starPlayer.gen} GEN</span>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-extrabold text-emerald-300">
                    <Star className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                    <span>{fullTimeUi.starPlayer.contribution}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  soundEngine.playUiClick();
                  skipFullTimeRef.current = true;
                }}
                className="fc-gloss-btn mt-4 w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 font-display text-xs font-black text-slate-950 shadow-lg"
              >
                Maç Sonuçlarına Geç
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                soundEngine.playUiClick();
                skipFullTimeRef.current = true;
              }}
              className="pointer-events-auto rounded-xl border border-white/25 bg-[#1a0d2e]/90 px-4 py-2 text-xs font-bold text-amber-200 shadow-lg transition hover:bg-[#2a154a]"
            >
              Kutlamayı Atla
            </button>
          )}
        </div>
      )}

      {/* Bottom Controls: Compact Virtual Joystick (Bottom-Left) + Action Buttons (Bottom-Right) + Slim PC Hints */}
      {!matchEndedResult && !fullTimeUi && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-2.5 pb-2.5 sm:px-3.5 sm:pb-3">
          {/* Compact Semi-Transparent Virtual Joystick */}
          <div
            ref={joyBaseRef}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              updateJoystickFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (joyRef.current.active) {
                updateJoystickFromPointer(e.clientX, e.clientY);
              }
            }}
            onPointerUp={resetJoystick}
            onPointerCancel={resetJoystick}
            className={`pointer-events-auto relative flex h-20 w-20 touch-none items-center justify-center rounded-full border border-white/30 bg-[#1a0d2e]/55 shadow-lg transition-opacity duration-150 sm:h-24 sm:w-24 ${
              joyActive ? 'opacity-100' : 'opacity-70 hover:opacity-90'
            }`}
          >
            <div className="h-10 w-10 rounded-full border border-white/15 sm:h-11 sm:w-11" />
            <div
              className="absolute h-8 w-8 rounded-full border-2 border-amber-300/90 bg-gradient-to-br from-amber-400 to-rose-500 shadow-md sm:h-10 sm:w-10"
              style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
            />
          </div>

          {/* Slim PC Keyboard Legend */}
          <div className="hidden rounded-lg border border-white/15 bg-[#1a0d2e]/70 px-3 py-1 text-[11px] font-medium text-purple-100/90 shadow lg:flex lg:items-center lg:gap-2.5">
            <span>WASD / Oklar: Hareket</span>
            <span aria-hidden="true">·</span>
            <span>Boşluk: Pas</span>
            <span aria-hidden="true">·</span>
            <span className="text-orange-300">Q / C: Pres</span>
            <span aria-hidden="true">·</span>
            <span>E: Şut</span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300">Shift: Sert Şut</span>
          </div>

          {/* Compact Corner Action Buttons */}
          <div className="pointer-events-auto flex items-end gap-1.5 sm:gap-2">
            <button
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                pressHeldRef.current = true;
                pressTapTimerRef.current = 0.55;
              }}
              onPointerUp={() => {
                pressHeldRef.current = false;
              }}
              onPointerCancel={() => {
                pressHeldRef.current = false;
              }}
              className={`fc-gloss-btn relative flex h-11 w-11 touch-none flex-col items-center justify-center overflow-hidden rounded-xl border px-1 py-0.5 font-display text-[10px] leading-tight font-black shadow-lg transition-opacity duration-150 sm:h-12 sm:w-12 sm:text-[11px] ${
                pressActiveUi ? 'opacity-100' : 'opacity-70 hover:opacity-95 active:opacity-100'
              } ${
                pressLockedUi
                  ? 'border-slate-500/70 bg-slate-800/85 text-slate-300'
                  : pressActiveUi
                    ? 'border-orange-200 bg-gradient-to-b from-orange-500 to-red-700 text-white'
                    : 'border-orange-300/75 bg-gradient-to-b from-orange-500 to-rose-700 text-white'
              }`}
            >
              <ShieldAlert className="h-3 w-3 shrink-0" />
              <span>PRES</span>
              <span className="text-[8px] leading-none font-semibold text-orange-100 sm:text-[9px]">
                {pressLockedUi ? 'Doluyor' : 'Q / C'}
              </span>
              {/* Stamina / Cooldown bar */}
              <div className="absolute inset-x-1 bottom-0.5 h-1 overflow-hidden rounded-full bg-black/50">
                <div
                  className={`h-full transition-all duration-75 ${
                    pressLockedUi ? 'bg-rose-400' : 'bg-amber-300'
                  }`}
                  style={{ width: `${pressStaminaUi}%` }}
                />
              </div>
            </button>

            <button
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setPressedAction('pass');
                actionQueueRef.current.pass = true;
              }}
              onPointerUp={() => setPressedAction((prev) => (prev === 'pass' ? null : prev))}
              onPointerCancel={() => setPressedAction((prev) => (prev === 'pass' ? null : prev))}
              className={`fc-gloss-btn flex h-11 w-11 touch-none flex-col items-center justify-center rounded-xl border border-sky-300/70 bg-gradient-to-b from-sky-500 to-blue-700 px-1 py-0.5 font-display text-[10px] leading-tight font-black text-white shadow-lg transition-opacity duration-150 sm:h-12 sm:w-12 sm:text-[11px] ${
                pressedAction === 'pass' ? 'opacity-100' : 'opacity-70 hover:opacity-95 active:opacity-100'
              }`}
            >
              <span>PAS</span>
              <span className="text-[8px] leading-none font-semibold text-sky-100 sm:text-[9px]">Boşluk</span>
            </button>

            <button
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setPressedAction('shoot');
                actionQueueRef.current.shoot = true;
              }}
              onPointerUp={() => setPressedAction((prev) => (prev === 'shoot' ? null : prev))}
              onPointerCancel={() => setPressedAction((prev) => (prev === 'shoot' ? null : prev))}
              className={`fc-gloss-btn flex h-11 w-11 touch-none flex-col items-center justify-center rounded-xl border border-rose-300/70 bg-gradient-to-b from-rose-500 to-pink-700 px-1 py-0.5 font-display text-[10px] leading-tight font-black text-white shadow-lg transition-opacity duration-150 sm:h-12 sm:w-12 sm:text-[11px] ${
                pressedAction === 'shoot' ? 'opacity-100' : 'opacity-70 hover:opacity-95 active:opacity-100'
              }`}
            >
              <span>ŞUT</span>
              <span className="text-[8px] leading-none font-semibold text-rose-100 sm:text-[9px]">E</span>
            </button>

            <button
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setPressedAction('power');
                actionQueueRef.current.power = true;
              }}
              onPointerUp={() => setPressedAction((prev) => (prev === 'power' ? null : prev))}
              onPointerCancel={() => setPressedAction((prev) => (prev === 'power' ? null : prev))}
              className={`fc-gloss-btn flex h-13 w-13 touch-none flex-col items-center justify-center rounded-xl border border-amber-200 bg-gradient-to-b from-amber-400 via-orange-500 to-rose-600 px-1 py-0.5 text-center font-display text-[9.5px] leading-none font-black text-slate-950 shadow-xl transition-opacity duration-150 sm:h-14 sm:w-14 sm:text-[10.5px] ${
                pressedAction === 'power' ? 'opacity-100' : 'opacity-75 hover:opacity-95 active:opacity-100'
              }`}
            >
              <Sparkles className="mb-0.5 h-3 w-3 shrink-0 text-slate-950" />
              <span>SERT ŞUT</span>
              <span className="mt-0.5 text-[8px] leading-none font-bold text-slate-900 sm:text-[9px]">Shift</span>
            </button>
          </div>
        </div>
      )}

      {/* Full-Time Match Result Modal */}
      {matchEndedResult && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
          <div className="fc-card-gold w-full max-w-md rounded-3xl p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300">
              <Trophy className="h-9 w-9" />
            </div>
            <h2 className="mt-3 font-display text-3xl font-black text-white">
              {matchEndedResult.tournamentChampion || matchEndedResult.draftChampion
                ? 'ŞAMPİYON OLDUN!'
                : matchEndedResult.won
                  ? 'MUHTEŞEM ZAFER!'
                  : matchEndedResult.playerScore === matchEndedResult.opponentScore
                    ? 'BERABERE BİTTİ!'
                    : 'MÜCADELE DEVAM EDİYOR!'}
            </h2>
            <p className="mt-1 text-sm font-semibold text-amber-200">
              TATLI İMPARATORLUK {matchEndedResult.playerScore} - {matchEndedResult.opponentScore}{' '}
              {matchConfig.opponentName}
            </p>

            {matchEndedResult.starPlayer && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-gradient-to-r from-amber-500/20 via-rose-500/15 to-amber-500/20 p-3.5 text-left">
                <div className="flex items-center gap-3">
                  {matchEndedResult.starPlayer.card ? (
                    <div className="shrink-0">
                      <PlayerCardGraphic player={matchEndedResult.starPlayer.card} size="sm" />
                    </div>
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-amber-300 bg-gradient-to-b from-amber-400 to-orange-500 text-slate-950 shadow">
                      <span className="font-mono-num text-base font-black leading-none">
                        {matchEndedResult.starPlayer.gen}
                      </span>
                      <span className="text-[8px] font-black">GEN</span>
                    </div>
                  )}
                  <div>
                    <div className="inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-amber-300 uppercase">
                      <Crown className="h-3 w-3" />
                      <span>Maçın Tatlı Yıldızı</span>
                    </div>
                    <div className="font-display text-base font-black text-white">
                      {matchEndedResult.starPlayer.name}
                    </div>
                    <div className="mt-0.5 font-mono-num text-xs font-bold text-amber-200">
                      {matchEndedResult.starPlayer.gen} GEN · {matchEndedResult.starPlayer.teamName}
                    </div>
                    <div className="mt-0.5 text-xs font-semibold text-emerald-300">
                      {matchEndedResult.starPlayer.contribution}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3 text-left">
              <div className="rounded-xl border border-amber-400/30 bg-black/30 p-3">
                <div className="text-xs font-semibold text-amber-200/80">Kazanılan Gofret Parçası</div>
                <div className="mt-1 font-mono-num text-xl font-black text-amber-300">
                  +{matchEndedResult.wafersEarned}
                </div>
              </div>
              <div className="rounded-xl border border-amber-400/30 bg-black/30 p-3">
                <div className="text-xs font-semibold text-amber-200/80">Altın Çikolata</div>
                <div className="mt-1 font-mono-num text-xl font-black text-yellow-300">
                  +{matchEndedResult.goldChocolateEarned}
                </div>
              </div>
            </div>

            {matchEndedResult.waferBlocksBroken > 0 && (
              <p className="mt-3 text-xs font-semibold text-amber-100">
                Kaleden kırılan çıtır gofret blokları: {matchEndedResult.waferBlocksBroken} adet!
              </p>
            )}

            <button
              onClick={() => {
                soundEngine.playUiClick();
                callbacksRef.current.onMatchFinish(matchEndedResult);
              }}
              className="fc-gloss-btn mt-6 w-full rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3.5 font-display text-base font-black text-slate-950 shadow-xl"
            >
              Ödülleri Topla ve Devam Et
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
