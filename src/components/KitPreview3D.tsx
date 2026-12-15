import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  animatePlayerRig,
  ArticulatedPlayerRig,
  buildArticulatedPlayer,
  PlayerAnimState,
} from '../three/playerModel';
import {
  createContactShadowTexture,
  createWaferPitchTexture,
} from '../three/textures';
import { PlayerCardData, TeamKitConfig } from '../types/game';
import { soundEngine } from '../utils/audio';
import { Eye, Play, RotateCw, Sparkles } from 'lucide-react';

interface KitPreview3DProps {
  kit: TeamKitConfig;
  player: PlayerCardData;
}

type CameraViewPreset = 'front' | 'back' | 'threeQuarter';
type PreviewPose = 'idle' | 'run' | 'celebrate_mate';

const _targetCamPos = new THREE.Vector3();

export const KitPreview3D: React.FC<KitPreview3DProps> = ({ kit, player }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const [pose, setPose] = useState<PreviewPose>('idle');
  const [autoRotate, setAutoRotate] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraViewPreset>('threeQuarter');

  const kitRef = useRef<TeamKitConfig>(kit);
  const playerRef = useRef<PlayerCardData>(player);
  const poseRef = useRef<PreviewPose>(pose);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const camTransitionRef = useRef<{ active: boolean; pos: THREE.Vector3 }>({
    active: false,
    pos: new THREE.Vector3(1.55, 1.85, 3.25),
  });
  const rebuildPlayerRigRef = useRef<(() => void) | null>(null);

  kitRef.current = kit;
  playerRef.current = player;
  poseRef.current = pose;
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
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
        alpha: true,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 360;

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
      setWebglError(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#190b2e');
    scene.fog = new THREE.Fog('#190b2e', 9, 20);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(1.45, 1.82, 3.25);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 1.08, 0);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 2.3;
    controls.maxDistance = 5.2;
    controls.minPolarAngle = 0.65;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 1.45;
    controls.update();

    controls.addEventListener('start', () => {
      camTransitionRef.current.active = false;
    });

    // Studio 3-point lighting
    const hemiLight = new THREE.HemisphereLight(0xfde68a, 0x3b0764, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.3);
    keyLight.position.set(3.2, 5.8, 4.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -2.5;
      keyLight.shadow.camera.right = 2.5;
      keyLight.shadow.camera.top = 3;
      keyLight.shadow.camera.bottom = -2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf472b6, 1.35);
    rimLight.position.set(-3.5, 3.2, -3.4);
    scene.add(rimLight);

    // Grounded Circular Wafer & Candy Showcase Pedestal (bottom-center grounded at Y=0)
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const waferTex = createWaferPitchTexture(maxAnisotropy);
    waferTex.repeat.set(2, 2);
    const contactShadowTex = createContactShadowTexture();

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const plinthGeo = new THREE.CylinderGeometry(1.42, 1.56, 0.22, 48);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#2e1354',
      roughness: 0.42,
      metalness: 0.35,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -0.11;
    plinthMesh.receiveShadow = true;
    stageGroup.add(plinthMesh);

    const topTurfGeo = new THREE.CylinderGeometry(1.36, 1.36, 0.04, 48);
    const topTurfMat = new THREE.MeshStandardMaterial({
      map: waferTex,
      roughness: 0.72,
      metalness: 0.05,
    });
    const topTurfMesh = new THREE.Mesh(topTurfGeo, topTurfMat);
    topTurfMesh.position.y = -0.015;
    topTurfMesh.receiveShadow = true;
    stageGroup.add(topTurfMesh);

    const trimRingGeo = new THREE.TorusGeometry(1.4, 0.045, 16, 48);
    const trimRingMat = new THREE.MeshStandardMaterial({
      color: kitRef.current.secondaryColor,
      roughness: 0.22,
      metalness: 0.65,
    });
    const trimRingMesh = new THREE.Mesh(trimRingGeo, trimRingMat);
    trimRingMesh.rotation.x = Math.PI / 2;
    trimRingMesh.position.y = 0.01;
    stageGroup.add(trimRingMesh);

    // Subtle decorative chocolate floor backdrop disc
    const floorGeo = new THREE.CircleGeometry(8.5, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#120721',
      roughness: 0.85,
      metalness: 0.1,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.22;
    floorMesh.receiveShadow = true;
    stageGroup.add(floorMesh);

    // Player holder group so swapping kit/player never destroys the WebGL scene
    const playerHolder = new THREE.Group();
    scene.add(playerHolder);

    let currentRig: ArticulatedPlayerRig | null = null;

    const rebuildPlayerRig = () => {
      if (currentRig) {
        playerHolder.remove(currentRig.root);
        currentRig.disposables.forEach((d) => d.dispose());
        currentRig = null;
      }
      const p = playerRef.current;
      const k = kitRef.current;
      trimRingMat.color.set(k.secondaryColor);
      currentRig = buildArticulatedPlayer(
        {
          jerseyNumber: p.jerseyNumber,
          kitPrimary: k.primaryColor,
          kitSecondary: k.secondaryColor,
          kitPattern: k.pattern,
          shortsColor: k.shortsColor,
          socksColor: k.socksColor,
          skinTone: p.skinTone,
          hairColor: p.hairColor,
          hairStyle: p.hairStyle,
          isGoalkeeper: false,
        },
        contactShadowTex,
        maxAnisotropy
      );
      playerHolder.add(currentRig.root);
    };

    rebuildPlayerRig();
    rebuildPlayerRigRef.current = rebuildPlayerRig;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let stateTimer = 0;
    let prevPose: PreviewPose = poseRef.current;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);

      if (poseRef.current !== prevPose) {
        prevPose = poseRef.current;
        stateTimer = 0;
      }
      stateTimer += dt;

      if (currentRig) {
        const animState: PlayerAnimState = poseRef.current;
        const speedRatio = animState === 'run' ? 0.85 : 0;
        animatePlayerRig(currentRig, animState, speedRatio, dt, stateTimer);
      }

      if (camTransitionRef.current.active) {
        _targetCamPos.copy(camTransitionRef.current.pos);
        const dampAlpha = 1 - Math.exp(-7 * dt);
        camera.position.lerp(_targetCamPos, dampAlpha);
        if (camera.position.distanceTo(_targetCamPos) < 0.03) {
          camera.position.copy(_targetCamPos);
          camTransitionRef.current.active = false;
        }
      }

      controls.autoRotate = !isSoftwareGl && autoRotateRef.current && !camTransitionRef.current.active;
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      rebuildPlayerRigRef.current = null;
      controls.dispose();
      if (currentRig) {
        currentRig.disposables.forEach((d) => d.dispose());
      }
      plinthGeo.dispose();
      plinthMat.dispose();
      topTurfGeo.dispose();
      topTurfMat.dispose();
      trimRingGeo.dispose();
      trimRingMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      waferTex.dispose();
      contactShadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  // Swap jersey/shorts/socks/player appearance instantaneously on prop changes
  useEffect(() => {
    rebuildPlayerRigRef.current?.();
  }, [
    kit.primaryColor,
    kit.secondaryColor,
    kit.shortsColor,
    kit.socksColor,
    kit.pattern,
    player.id,
    player.jerseyNumber,
    player.skinTone,
    player.hairColor,
    player.hairStyle,
  ]);

  const handleSelectCameraPreset = (preset: CameraViewPreset) => {
    soundEngine.playUiClick();
    setCameraPreset(preset);
    if (preset === 'front') {
      camTransitionRef.current = { active: true, pos: new THREE.Vector3(0, 1.55, 3.45) };
    } else if (preset === 'back') {
      camTransitionRef.current = { active: true, pos: new THREE.Vector3(0, 1.65, -3.45) };
    } else {
      camTransitionRef.current = { active: true, pos: new THREE.Vector3(1.45, 1.82, 3.25) };
    }
  };

  if (webglError) {
    return (
      <div className="flex h-80 w-full items-center justify-center rounded-2xl border border-white/10 bg-black/40 p-6 text-center text-xs font-semibold text-purple-200">
        3D önizleme için WebGL başlatılamadı; lütfen 2D Forma Şeması görünümünü kullanın.
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-amber-300/25 bg-[#190b2e]">
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={mountRef}
        className="h-80 w-full cursor-grab active:cursor-grabbing sm:h-[340px]"
        aria-label="3D Oyuncu Forma Önizlemesi"
      />

      {/* Top Overlay Badges (solid / rgba without backdrop-filter) */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
        <div className="rounded-xl border border-amber-300/40 bg-[#180d29]/90 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 shadow">
          3D Sürükleyerek Döndür
        </div>
        <div className="rounded-xl border border-white/15 bg-[#180d29]/90 px-2.5 py-1 font-mono-num text-[11px] font-black text-white shadow">
          #{player.jerseyNumber} · {player.name}
        </div>
      </div>

      {/* Bottom Compact Control Dock */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#140924] px-3 py-2.5">
        {/* Camera Presets */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => handleSelectCameraPreset('threeQuarter')}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
              cameraPreset === 'threeQuarter'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/10 text-purple-100 hover:bg-white/20'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span>Tam Açı</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectCameraPreset('front')}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
              cameraPreset === 'front'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/10 text-purple-100 hover:bg-white/20'
            }`}
          >
            Ön
          </button>
          <button
            type="button"
            onClick={() => handleSelectCameraPreset('back')}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
              cameraPreset === 'back'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-white/10 text-purple-100 hover:bg-white/20'
            }`}
          >
            Arka
          </button>
        </div>

        {/* Pose & Auto-Rotate Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setPose('idle');
            }}
            className={`rounded-lg px-2 py-1 text-[11px] font-extrabold transition ${
              pose === 'idle'
                ? 'bg-rose-500 text-white'
                : 'bg-white/10 text-purple-100 hover:bg-white/20'
            }`}
          >
            Duruş
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setPose('run');
            }}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-extrabold transition ${
              pose === 'run'
                ? 'bg-rose-500 text-white'
                : 'bg-white/10 text-purple-100 hover:bg-white/20'
            }`}
          >
            <Play className="h-3 w-3" />
            <span>Koş</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setPose('celebrate_mate');
            }}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-extrabold transition ${
              pose === 'celebrate_mate'
                ? 'bg-rose-500 text-white'
                : 'bg-white/10 text-purple-100 hover:bg-white/20'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            <span>Sevinç</span>
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              setAutoRotate((prev) => !prev);
            }}
            title={autoRotate ? 'Otomatik Dönüşü Durdur' : 'Otomatik Döndür'}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-extrabold transition ${
              autoRotate
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                : 'border-white/15 bg-white/10 text-purple-200 hover:bg-white/20'
            }`}
          >
            <RotateCw className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
};
