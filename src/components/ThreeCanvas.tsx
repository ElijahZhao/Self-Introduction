import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  getConnectionHint,
  isConstrainedConnection,
  shouldSkipPrewarm,
} from '../utils/network';
import { MODEL_PRESETS } from '../data/modelsConfig';
import { getModelCandidateUrls } from '../utils/assetUrl';
import gsap from 'gsap';
import { useLang } from '../i18n';
import {
  PersonaConfig,
  OrbitModuleId,
  ScreenCoord,
  AccessoryState,
  ThemeMode,
  BuiltinModelId,
} from '../types';
import { audioEngine } from '../services/audioEngine';
import { createContactShadowTexture } from '../utils/faceTextureGenerator';
import { fitTextScale } from '../utils/stageFit';

interface ActiveShockwave {
  group: THREE.Group;
  primaryRing: THREE.Mesh;
  glowRing: THREE.Mesh;
  sparkles: THREE.Mesh[];
  age: number;
  duration: number;
  maxScale: number;
}

interface WandererEntry {
  group: THREE.Group;
  mixer: THREE.AnimationMixer;
  idle: THREE.AnimationAction | null;
  walk: THREE.AnimationAction | null;
  state: 'idle' | 'walk';
  path: THREE.Vector3[];
  targetIdx: number;
  speed: number;
  baseY: number;
  timer: number;
  /** True when the model ships no skeletal animation clips — movement is
   *  faked with a bob (walking) / rest pose (idle). */
  noAnim?: boolean;
  /** Accumulated time for procedural bob. */
  t?: number;
}

interface ActivePunch {
  group: THREE.Group;
  baseScale: THREE.Vector3;
  timer: number;
  duration: number;
}

/** Decorative chibi animal — ground ones amble at random, air ones circle. */
interface AnimalEntry {
  group: THREE.Group;
  mixer: THREE.AnimationMixer;
  walk: THREE.AnimationAction | null;
  idle: THREE.AnimationAction | null;
  mode: 'ground' | 'air';
  /** ground: wandering target + rest timer */
  target: THREE.Vector3;
  /** ground: angular home sector so the herd spreads instead of clumping */
  sector: number;
  state: 'walk' | 'idle';
  timer: number;
  speed: number;
  /** air: orbit parameters */
  radius: number;
  height: number;
  angle: number;
  angSpeed: number;
  bobAmp: number;
  bobPhase: number;
  t: number;
}

// Boost base-color texture saturation without touching scene lighting.
// Re-renders the texture through a canvas with CSS saturate filter, keeps
// brightness (lighting domain) untouched. Returns a new texture (or the
// original when canvas/filter is unavailable).
const boostTextureSaturation = (tex: THREE.Texture | null, factor: number): THREE.Texture | null => {
  if (!tex || !tex.image) return tex;
  const img = tex.image as HTMLImageElement | HTMLCanvasElement;
  if (!img || !img.width || !img.height) return tex;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return tex;
    ctx.filter = `saturate(${factor})`;
    ctx.drawImage(img as CanvasImageSource, 0, 0);
    const boosted = new THREE.CanvasTexture(canvas);
    boosted.colorSpace = tex.colorSpace;
    boosted.flipY = tex.flipY;
    boosted.wrapS = tex.wrapS;
    boosted.wrapT = tex.wrapT;
    boosted.anisotropy = tex.anisotropy;
    tex.dispose();
    return boosted;
  } catch {
    // fallback: keep original texture on any canvas/filter failure
    return tex;
  }
};


interface ThreeCanvasProps {
  currentPersona: PersonaConfig;
  accessories: AccessoryState;
  hairColor: number;
  themeMode: ThemeMode;
  activeModelId: BuiltinModelId;
  onSelectOrbitItem: (moduleId: OrbitModuleId) => void;
  onHoverOrbitItem: (item: { id: OrbitModuleId; emoji: string; label: string; coords: ScreenCoord } | null) => void;
  onUpdateBadgeCoords: (coords: ScreenCoord | null) => void;
  onModelLoadedMessage?: (msg: string) => void;
  onLoadProgress?: (progress: number, statusText: string) => void;
  onLoadComplete?: () => void;
  onWelcomeInteract?: () => void;
  /** Terminal stage failure: GPU context lost, or the protagonist never loaded. */
  onFatalError?: (reason?: 'context-lost' | 'assets') => void;
}

export const ThreeCanvas: React.FC<ThreeCanvasProps> = ({
  currentPersona,
  accessories,
  hairColor,
  themeMode,
  activeModelId,
  onSelectOrbitItem,
  onHoverOrbitItem,
  onUpdateBadgeCoords,
  onModelLoadedMessage,
  onLoadProgress,
  onLoadComplete,
  onWelcomeInteract,
  onFatalError,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // References to 3D scene objects
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const characterPivotRef = useRef<THREE.Group | null>(null);
  const externalModelRef = useRef<THREE.Group | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const currentActionsRef = useRef<{ [key: string]: THREE.AnimationAction }>({});
  const activeOrbitTargetRef = useRef<THREE.Group | null>(null);
  // Drone-swarm welcome text (points sampled from canvas-rendered text)
  const textPointsRef = useRef<THREE.Points | null>(null);
  const textGroupRef = useRef<THREE.Group | null>(null);
  // World width of the current text formation at scale 1, for portrait fitting.
  const textWorldWidthRef = useRef(6.6);
  const textHoverRef = useRef(false);
  const textColliderRef = useRef<THREE.Mesh | null>(null);
  // Particle text carousel: fixed pool + target positions for lerp transitions
  const textTargetPosRef = useRef<Float32Array | null>(null);
  const textIndexRef = useRef(0);

  // Lights & Materials for theme adaptation
  const lightsRef = useRef<{
    hemiLight?: THREE.HemisphereLight;
    dirLight?: THREE.DirectionalLight;
    fillLight?: THREE.DirectionalLight;
    rimLight?: THREE.DirectionalLight;
    themeRimLight?: THREE.PointLight;
    backHighlightLight?: THREE.DirectionalLight;
  }>({});

  const pedestalMeshesRef = useRef<{
    baseBottom?: THREE.Mesh;
    baseTop?: THREE.Mesh;
    pedestalMat?: THREE.MeshStandardMaterial;
    seamMat?: THREE.MeshBasicMaterial;
    grooveMat?: THREE.MeshBasicMaterial;
    contactShadowMat?: THREE.MeshBasicMaterial;
  }>({});

  const orbitingItemsRef = useRef<THREE.Group[]>([]);
  const orbitRingsRef = useRef<THREE.Object3D[]>([]);
  const orbitWorldRef = useRef<THREE.Group | null>(null);
  const wanderersRef = useRef<WandererEntry[]>([]);
  const animalsRef = useRef<AnimalEntry[]>([]);
  const rippleRingsRef = useRef<{ mesh: THREE.Mesh; active: boolean; age: number; delay: number }[]>([]);
  const ambientParticlesRef = useRef<{
    group: THREE.Group | null;
    mat: THREE.PointsMaterial | null;
  }>({ group: null, mat: null });
  const shockwavesRef = useRef<ActiveShockwave[]>([]);
  const punchedItemsRef = useRef<ActivePunch[]>([]);
  const dressupParticlesRef = useRef<THREE.Mesh[]>([]);

  // Drag-to-rotate and motion state
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const targetRotationYRef = useRef(0.12);
  const currentRotationYRef = useRef(0.12);
  const characterJumpOffsetRef = useRef(0);
  const characterJumpVelocityRef = useRef(0);
  const pointerDownPosRef = useRef({ x: 0, y: 0 });
  const hoveredItemRef = useRef<THREE.Group | null>(null);
  const chipRefs = useRef<Partial<Record<OrbitModuleId, HTMLDivElement | null>>>({});
  const visitorRef = useRef<{
    group: THREE.Group;
    mixer: THREE.AnimationMixer | null;
    walk: THREE.AnimationAction | null;
    idle: THREE.AnimationAction | null;
  } | null>(null);
  const roamApiRef = useRef<{ enter: () => void; exit: () => void } | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const [roamOn, setRoamOn] = useState(false);
  // Touch controls: virtual stick vector (x = strafe, y = forward, both -1..1)
  const roamStickRef = useRef({ x: 0, y: 0 });
  const stickKnobRef = useRef<HTMLDivElement | null>(null);
  const stickPointerRef = useRef({ id: -1, cx: 0, cy: 0, max: 40 });
  const roamJumpRef = useRef<() => void>(() => {});

  // --- Loading orchestration: real aggregated progress across every GLB ---
  // Critical set = current character + 3 interactive orbit GLBs (saturn, earth-moon,
  // pickup sphere); the paper plane is procedural and ready instantly. All decorative
  // GLBs are tracked too so the progress bar reflects true remaining work.
  const loadedModelsRef = useRef<Set<string>>(new Set());
  const criticalModelsRef = useRef<Set<string>>(new Set());
  const allModelsRef = useRef<string[]>([]);
  const releasedRef = useRef(false);
  const releaseTimerRef = useRef<number | null>(null);
  const perfFrameRef = useRef(0);
  const { pick, t, lang } = useLang();
  // Current character path, readable from the loading orchestration callbacks
  // (force-release fallback must wait for the protagonist, never release an
  // empty pedestal ahead of it).
  const characterPathRef = useRef<string>('');
  // Fully-decoded character GLB scenes for instant persona switching. After the
  // first load, the other 4 characters are warmed in the background so a switch
  // just re-parents a ready scene instead of re-parsing Draco on the main thread.
  const characterSceneCacheRef = useRef<Map<string, THREE.Group>>(new Map());
  // GPU-pre-warmed character paths: their textures/geometry were already
  // uploaded once via renderer.compile(), so the first switch is a cheap
  // re-parent instead of a synchronous buffer upload on the critical path.
  const gpuWarmedRef = useRef<Set<string>>(new Set());

  // Keep latest callbacks in ref
  const callbacksRef = useRef({
    onSelectOrbitItem,
    onHoverOrbitItem,
    onUpdateBadgeCoords,
    onModelLoadedMessage,
    onLoadProgress,
    onLoadComplete,
    onWelcomeInteract,
    onFatalError,
  });

  // ── Particle text carousel (drone-formation re-shuffle) ──
  // Spanish gets its own carousel; Chinese/English keep the original mix so
  // existing behaviour is unchanged.
  const PARTICLE_TEXTS = useMemo(() => {
    if (lang === 'es') {
      return [
        'Bienvenido, visitante',
        'Escribe buen código y conserva el pelo',
        'Hay 10 tipos de personas...',
        'Depurando hasta el amanecer; el bug te saluda',
        'Te contaría un chiste UDP, pero quizá no lo captes.',
        'Que cada commit pase a la primera',
        '404: inspiración no encontrada',
        'Hello World es donde todo empieza',
        'Una consulta SQL entra en un bar...',
        'while(true) { keepCoding(); }',
        'La vida es corta; uso Python',
        'Funciona en mi máquina',
        'Montañas, lagos y mares, todo en código',
        'La luz de las estrellas no apura al viajero',
        'const life = code + coffee;',
        '¿Estás ahí? Ayúdame a arreglar un bug',
      ];
    }
    if (lang === 'de') {
      return [
        'Willkommen, Besucher',
        'Schreib guten Code und behalte deine Haare',
        'Es gibt 10 Arten von Menschen...',
        'Debuggen bis zum Morgengrauen; der Bug grüßt',
        'Ich würde dir einen UDP-Witz erzählen, aber du bekommst ihn vielleicht nicht.',
        'Möge jeder Commit beim ersten Mal grün sein',
        '404: Inspiration nicht gefunden',
        'Hello World ist, wo alles beginnt',
        'Eine SQL-Abfrage geht in eine Bar...',
        'while(true) { keepCoding(); }',
        'Das Leben ist kurz; ich nehme Python',
        'Läuft auf meiner Maschine',
        'Berge, Seen und Meere, alles in Code',
        'Das Sternenlicht drängt den Reisenden nicht',
        'const life = code + coffee;',
        'Bist du da? Hilf mir, einen Bug zu fixen',
      ];
    }
    if (lang === 'fr') {
      return [
        'Bienvenue, visiteur',
        'Écris du bon code et garde tes cheveux',
        'Il existe 10 types de personnes...',
        'Déboguer jusqu’à l’aube ; le bug te salue',
        'Je te raconterais bien une blague UDP, mais tu risques de ne pas la recevoir.',
        'Que chaque commit passe du premier coup',
        '404 : inspiration introuvable',
        'Hello World, c’est là que tout commence',
        'Une requête SQL entre dans un bar...',
        'while(true) { keepCoding(); }',
        'La vie est courte ; j’utilise Python',
        'Ça marche sur ma machine',
        'Montagnes, lacs et mers, tout en code',
        'La lumière des étoiles ne presse pas le voyageur',
        'const life = code + coffee;',
        'T’es là ? Aide-moi à corriger un bug',
      ];
    }
    if (lang === 'ar') {
      return [
        'مرحبًا بك أيها الزائر',
        'اكتب شيفرة جيدة واحتفظ بشعرك',
        'هناك 10 أنواع من الناس...',
        'نصحّح الأخطاء حتى الفجر؛ والخطأ يحيّيك',
        'كنت سأروي لك نكتة UDP، لكن قد لا تصلك.',
        'ليكن كل commit ناجحًا من المرة الأولى',
        '404: الإلهام غير موجود',
        'Hello World هي حيث يبدأ كل شيء',
        'استعلام SQL يدخل إلى حانة...',
        'while(true) { keepCoding(); }',
        'الحياة قصيرة؛ أستخدم Python',
        'تعمل على جهازي',
        'جبال وبحيرات وبحار، كلها في الشيفرة',
        'ضوء النجوم لا يستعجل المسافر',
        'const life = code + coffee;',
        'هل أنت هناك؟ ساعدني في إصلاح خطأ',
      ];
    }
    // Chinese and English keep the original mixed-language carousel.
    return [
      '欢迎来访者',
      '代码写得好，头发掉得少',
      'There are 10 types of people...',
      'debug 到凌晨，bug 说你好',
      'I would tell you a UDP joke, but you might not get it.',
      '愿你今天的 commit 都一次通过',
      '404: 灵感未找到',
      'Hello World 是一切的开始',
      'A SQL query walks into a bar...',
      'while(true) { keepCoding(); }',
      '人生苦短，我用 Python',
      'It works on my machine',
      '山川湖海，皆入代码',
      '星光不问赶路人',
      'const life = code + coffee;',
      '在吗？帮我改个 bug',
    ];
  }, [lang]);
  const particleTextsRef = useRef(PARTICLE_TEXTS);
  const MAX_TEXT_PARTICLES = 4000;

  // Shrink the text group on narrow portrait screens so long localized lines
  // fit the camera frustum instead of being clipped at both edges. The render
  // loop only writes position/rotation/opacity, never scale, so this survives.
  const applyTextFit = useCallback(() => {
    const group = textGroupRef.current;
    const camera = cameraRef.current;
    if (!group || !camera) return;
    const scale = fitTextScale({
      worldWidth: textWorldWidthRef.current,
      distance: camera.position.distanceTo(group.position),
      fovDeg: camera.fov,
      aspect: camera.aspect,
    });
    group.scale.setScalar(scale);
  }, []);

  const setTextMessage = useCallback((msg: string) => {
    const targets = textTargetPosRef.current;
    if (!targets) return;
    const cvs = document.createElement('canvas');
    cvs.width = 640;
    cvs.height = 180;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cvs.width, cvs.height);
    const charLen = msg.length;
    // Probe a large font first, then scale down so the whole line fits inside
    // the 640px canvas with margin (long ZH/EN strings were getting clipped).
    const probeSize = charLen > 14 ? 56 : charLen > 10 ? 68 : charLen > 7 ? 80 : 96;
    ctx.font = `900 ${probeSize}px "PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Noto Naskh Arabic", "Geeza Pro", "Tahoma", sans-serif`;
    const measured = ctx.measureText(msg).width;
    const SAFE_WIDTH = 600;
    const fontSize = Math.max(24, Math.min(probeSize, (probeSize * SAFE_WIDTH) / Math.max(1, measured)));
    ctx.font = `900 ${fontSize}px "PingFang SC", "Noto Sans SC", "Microsoft YaHei", "Noto Naskh Arabic", "Geeza Pro", "Tahoma", sans-serif`;
    // Record the actual advance width in world units (x sampling scale 0.011)
    // so applyTextFit can scale per message instead of using the worst case.
    textWorldWidthRef.current = Math.max(1, ctx.measureText(msg).width * 0.011);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(msg, cvs.width / 2, cvs.height / 2);
    const imgData = ctx.getImageData(0, 0, cvs.width, cvs.height).data;
    const step = 3;
    let idx = 0;
    for (let y = 0; y < cvs.height; y += step) {
      for (let x = 0; x < cvs.width; x += step) {
        const alpha = imgData[(y * cvs.width + x) * 4 + 3];
        if (alpha > 128 && idx < MAX_TEXT_PARTICLES) {
          targets[idx * 3] = (x - cvs.width / 2) * 0.011;
          targets[idx * 3 + 1] = -(y - cvs.height / 2) * 0.011;
          targets[idx * 3 + 2] = 0;
          idx++;
        }
      }
    }
    for (let i = idx; i < MAX_TEXT_PARTICLES; i++) {
      targets[i * 3] = 999;
      targets[i * 3 + 1] = 999;
      targets[i * 3 + 2] = 0;
    }
    applyTextFit();
  }, [applyTextFit, MAX_TEXT_PARTICLES]);

  // Language switch: re-form the current particle text in the new language.
  useEffect(() => {
    particleTextsRef.current = PARTICLE_TEXTS;
    textIndexRef.current = 0;
    if (textPointsRef.current) setTextMessage(particleTextsRef.current[0]);
  }, [PARTICLE_TEXTS, setTextMessage]);

  // Auto-rotate particle text every 10 seconds (drone formation re-shuffle)
  useEffect(() => {
    const interval = setInterval(() => {
      textIndexRef.current = (textIndexRef.current + 1) % particleTextsRef.current.length;
      setTextMessage(particleTextsRef.current[textIndexRef.current]);
    }, 10000);
    return () => clearInterval(interval);
    // The carousel reads the latest language-specific array through a ref, so
    // the interval does not need to restart on every language change.
  }, [setTextMessage]);

  useEffect(() => {
    callbacksRef.current = {
      onSelectOrbitItem,
      onHoverOrbitItem,
      onUpdateBadgeCoords,
      onModelLoadedMessage,
      onLoadProgress,
      onLoadComplete,
      onWelcomeInteract,
      onFatalError,
    };
  });

  // Report a model as arrived; recompute aggregated progress. Critical models
  // (character + interactive orbit GLBs) gate the loading-screen release, with
  // an 8s fallback timer so a slow decoration can never trap the visitor.
  const reportModelArrived = (url: string) => {
    // Once released, freeze progress at 100 — later arrivals (or the 8s
    // fallback) must not drag the LoadingScreen back below its fade-out
    // threshold of 100.
    if (releasedRef.current) return;
    loadedModelsRef.current.add(url);
    const all = allModelsRef.current;
    const total = all.length || 1;
    const done = all.filter((u) => loadedModelsRef.current.has(u)).length;
    const criticalDone =
      criticalModelsRef.current.size > 0
        ? [...criticalModelsRef.current].every((u) => loadedModelsRef.current.has(u))
        : false;
    const pct = Math.min(95, Math.round(15 + (done / total) * 80));
    const text = criticalDone
      ? pick(`正在补缀环绕装饰 (${done}/${total})…`, `Finishing decorations (${done}/${total})…`, `Terminando las decoraciones orbitales (${done}/${total})…`, `Deko wird ergänzt (${done}/${total})…`, `Finitions des décors (${done}/${total})…`, `جارٍ إكمال الزخارف (${done}/${total})…`)
      : pick(`正在构筑展台 (${done}/${total})…`, `Building stage (${done}/${total})…`, `Construyendo el escenario (${done}/${total})…`, `Bühne wird aufgebaut (${done}/${total})…`, `Construction de la scène (${done}/${total})…`, `جارٍ بناء المنصة (${done}/${total})…`);
    callbacksRef.current.onLoadProgress?.(pct, text);
    if (criticalDone && !releasedRef.current) {
      releasedRef.current = true;
      performance.mark?.('stage:release');
      if (releaseTimerRef.current) window.clearTimeout(releaseTimerRef.current);
      // LoadingScreen fades out only at displayPercent >= 100, so push to 100
      // on release; decorations keep streaming in underneath.
      callbacksRef.current.onLoadProgress?.(100, pick('展台就绪，正在补缀环绕细节…', 'Stage ready, finishing details…', 'Escenario listo, terminando los detalles…', 'Bühne bereit, Details folgen…', 'Scène prête, finitions en cours…', 'المنصة جاهزة، جارٍ إكمال التفاصيل…'));
      callbacksRef.current.onLoadComplete?.();
    }
  };

  const forceReleaseLoading = () => {
    if (releasedRef.current) return;
    // The protagonist is the core of the pedestal: the 8s fallback exists so a
    // slow decoration can never trap the visitor, but it must NOT release ahead
    // of the character (that produced an empty stage). If the character has not
    // arrived yet, skip — reportModelArrived() re-checks on arrival.
    if (!loadedModelsRef.current.has(characterPathRef.current)) return;
    releasedRef.current = true;
    callbacksRef.current.onLoadProgress?.(100, pick('展台就绪', 'Ready', 'Listo', 'Bereit', 'Prêt', 'جاهز'));
    callbacksRef.current.onLoadComplete?.();
  };

  // Background byte-prefetch of the other 4 character GLBs via THREE.Cache, so
  // switching personas later skips the network round-trip on weak connections.
  const prefetchCharacterModels = (currentPath: string) => {
    THREE.Cache.enabled = true;
    MODEL_PRESETS.forEach((p) => {
      if (p.path === currentPath) return;
      const url = getModelCandidateUrls(p.path)[0];
      if (!url || THREE.Cache.get(url)) return;
      fetch(url)
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.arrayBuffer();
        })
        .then((buf) => {
          try {
            THREE.Cache.add(url, buf);
          } catch {}
        })
        .catch(() => {});
    });
  };

  // Shared character polish used by both the live loader and the warm cache:
  // vinyl material tuning + pedestal calibration (same rules for both paths so
  // a warmed scene is visually identical to one loaded on demand).
  const prepareCharacterScene = (scene: THREE.Object3D) => {
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const m = (child as THREE.Mesh).material;
        if (m && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
          const stdMat = m as THREE.MeshStandardMaterial;
          stdMat.roughness = 0.65;
          stdMat.metalness = Math.max(stdMat.metalness ?? 0.05, 0.08);
          stdMat.envMapIntensity = 0.7;
          stdMat.map = boostTextureSaturation(stdMat.map, 1.25);
        }
      }
    });

    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetHeight = 2.25;
    const scale = targetHeight / maxDim;
    scene.scale.setScalar(scale);

    const scaledBox = new THREE.Box3().setFromObject(scene);
    scene.position.y = -scaledBox.min.y;
    scene.position.x = -(scaledBox.min.x + scaledBox.max.x) / 2;
    scene.position.z = -(scaledBox.min.z + scaledBox.max.z) / 2;

    // Persist the pedestal calibration so a warmed/cached scene can be reset to
    // its exact pose before each entrance animation (entrance tweens scale/y and
    // must never accumulate across rapid switches).
    scene.userData.pedestal = {
      scale,
      x: scene.position.x,
      y: scene.position.y,
      z: scene.position.z,
    };
  };

  // Entrance animation pool: 5 distinct arrival motions, picked at random on
  // every persona switch. Each entry starts from a deliberate off-pedestal pose
  // and lands exactly on the calibrated pose, so warmed/cached scenes never
  // accumulate tween state across rapid switches.
  type EntranceAnim = (scene: THREE.Object3D, s0: number, y0: number) => void;
  // Visitors who asked for reduced motion get the final pose instead of a
  // spring/bounce arrival; motion here is decoration, not information.
  /** Performance marks (production too) so a real-device report reads
   *  "stage:start → stage:character → stage:release" instead of "慢".
   */
  const mark = (name: string) => {
    try {
      performance.mark?.(name);
    } catch {
      /* older engines without User Timing: measurement is optional */
    }
  };

  /**
   * Portrait phones see roughly a third of the horizontal field a desktop does,
   * which used to leave every orbiting item off-screen. Pull the camera back,
   * widen the lens a touch, and shrink the orbit container so at least the inner
   * interactive items (Saturn, energy orb) stay in frame; the hero shrinks only
   * slightly (fov 35 → 40 at a 10% longer distance).
   */
  const STAGE_PORTRAIT_ASPECT = 0.9;
  const orbitScaleFor = (aspect: number): number => (aspect < STAGE_PORTRAIT_ASPECT ? 0.6 : 1);
  const applyStageFraming = (camera: THREE.PerspectiveCamera, aspect: number) => {
    const portrait = aspect < STAGE_PORTRAIT_ASPECT;
    camera.fov = portrait ? 40 : 35;
    camera.position.set(0, portrait ? 3.4 : 3.8, portrait ? 9.2 : 8.4);
    camera.updateProjectionMatrix();
  };

  const prefersReducedMotion = (): boolean =>
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const entranceAnimations: EntranceAnim[] = [
    // 1. Spring pop: scale up with overshoot + rise
    (scene, s0, y0) => {
      scene.scale.setScalar(s0 * 0.8);
      scene.position.y = y0 - 0.38;
      gsap.to(scene.scale, { x: s0, y: s0, z: s0, duration: 0.55, ease: 'back.out(1.4)' });
      gsap.to(scene.position, { y: y0, duration: 0.55, ease: 'power2.out' });
    },
    // 2. Side turn-in: swing around from a half-rotation
    (scene, s0, _y0) => {
      scene.rotation.y = -Math.PI / 2;
      scene.scale.setScalar(s0 * 0.85);
      gsap.to(scene.rotation, { y: 0, duration: 0.7, ease: 'power2.out' });
      gsap.to(scene.scale, { x: s0, y: s0, z: s0, duration: 0.7, ease: 'back.out(1.6)' });
    },
    // 3. Zoom fade: pure scale-up from 0.5
    (scene, s0, _y0) => {
      scene.scale.setScalar(s0 * 0.5);
      gsap.to(scene.scale, { x: s0, y: s0, z: s0, duration: 0.6, ease: 'power2.out' });
    },
    // 4. Drop from above: bouncy landing
    (scene, s0, y0) => {
      scene.position.y = y0 + 1.0;
      scene.scale.setScalar(s0 * 0.9);
      gsap.to(scene.position, { y: y0, duration: 0.8, ease: 'bounce.out' });
      gsap.to(scene.scale, { x: s0, y: s0, z: s0, duration: 0.5, ease: 'power2.out' });
    },
    // 5. Jelly wobble: overshoot then settle
    (scene, s0, y0) => {
      scene.scale.setScalar(s0 * 0.7);
      scene.position.y = y0 - 0.2;
      gsap.to(scene.scale, {
        keyframes: [
          { x: s0 * 1.12, y: s0 * 1.12, z: s0 * 1.12, duration: 0.32 },
          { x: s0, y: s0, z: s0, duration: 0.28 },
        ],
        ease: 'power2.out',
      });
      gsap.to(scene.position, { y: y0, duration: 0.45, ease: 'power2.out' });
    },
  ];

  // GPU pre-warm: upload geometry + WebP textures to the GL context via a
  // hidden compile scene, then drop it. Subsequent switches re-parent the
  // cached scene with zero upload stall. Shared by the warm pipeline and the
  // first (live) load, so the protagonist is pre-warmed too.
  const gpuPreWarmScene = (path: string, scene: THREE.Object3D) => {
    if (!rendererRef.current || gpuWarmedRef.current.has(path)) return;
    try {
      const hidden = new THREE.Scene();
      hidden.add(scene);
      if (cameraRef.current) {
        rendererRef.current.compile(hidden, cameraRef.current);
      }
      hidden.remove(scene);
      gpuWarmedRef.current.add(path);
    } catch {}
  };

  // Decode the other 4 character GLBs in the background (DRACO + material
  // polish + calibration) so switching personas later is an instant re-parent,
  // not a main-thread parse. Runs after each successful load; idempotent.
  // Warm the other 4 character GLBs in the background — but ONLY after the
  // loading screen has been released, one at a time (600ms stagger), and only
  // in browser idle slots. Decoding 4 × ~800KB Draco buffers simultaneously
  // right after the protagonist is ready is the main cause of the long "empty
  // pedestal" hang: it saturates the main thread and starves every other load.
  // Each decoded scene is also pushed through renderer.compile() on a hidden
  // scene so textures/geometry are already on the GPU — the first switch is
  // then a cheap re-parent instead of a synchronous upload stall.
  const warmCharacterCache = (currentPath: string) => {
    const pending = MODEL_PRESETS.filter(
      (p) => p.path !== currentPath && !characterSceneCacheRef.current.has(p.path)
    );
    if (pending.length === 0) return;
    // requestIdleCallback with a hard 2s timeout: even on a busy main thread
    // (or under software rendering) the warm decodes are guaranteed to start,
    // so a mid-warm persona switch never falls back to a blocking live decode.
    const ric = (window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }).requestIdleCallback;
    const idleScheduler = ric
      ? (cb: () => void) => ric(cb, { timeout: 2000 })
      : (cb: () => void) => window.setTimeout(cb, 0);

    pending.forEach((p, i) => {
      const url = getModelCandidateUrls(p.path)[0];
      if (!url) return;
      // Wait for the visitor to be released first, then stagger one decode per
      // ~600ms so a single frame never runs two heavy decodes back to back.
      window.setTimeout(() => {
        idleScheduler(() => {
          if (characterSceneCacheRef.current.has(p.path)) return;
          const warmLoader = new GLTFLoader();
          const warmDraco = new DRACOLoader();
          warmDraco.setDecoderPath('draco/');
          warmLoader.setDRACOLoader(warmDraco);
          warmLoader.load(
            url,
            (gltf) => {
              if (characterSceneCacheRef.current.has(p.path)) return;
              try {
                prepareCharacterScene(gltf.scene);
                characterSceneCacheRef.current.set(p.path, gltf.scene);
                gpuPreWarmScene(p.path, gltf.scene);
              } catch {}
            },
            undefined,
            () => {}
          );
        });
      }, 1500 + i * 600);
    });
  };

  // Project 3D vector to 2D screen coordinate
  const toScreenPosition = (worldVec: THREE.Vector3): ScreenCoord => {
    if (!cameraRef.current) return { x: 0, y: 0 };
    const vec = worldVec.clone();
    vec.project(cameraRef.current);
    const widthHalf = 0.5 * window.innerWidth;
    const heightHalf = 0.5 * window.innerHeight;
    return {
      x: vec.x * widthHalf + widthHalf,
      y: -(vec.y * heightHalf) + heightHalf,
    };
  };

  // Spawn high-impact translucent 3D expanding shockwave ring at world coordinates
  const spawn3DShockwave = (worldPos: THREE.Vector3, colorHex: number = 0x38bdf8) => {
    if (!sceneRef.current) return;
    const group = new THREE.Group();
    group.position.copy(worldPos);

    // 1. Primary High-Definition Crisp Expanding Ring
    const primaryGeo = new THREE.RingGeometry(0.82, 0.98, 64);
    const primaryMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const primaryRing = new THREE.Mesh(primaryGeo, primaryMat);
    primaryRing.rotation.x = -Math.PI / 2;
    primaryRing.scale.set(0.12, 0.12, 0.12);
    group.add(primaryRing);

    // 2. Halo Glow Ring
    const glowGeo = new THREE.RingGeometry(0.66, 0.86, 64);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const glowRing = new THREE.Mesh(glowGeo, glowMat);
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.scale.set(0.1, 0.1, 0.1);
    group.add(glowRing);

    // 3. High-Speed Radial Burst Sparks for punchy hit feedback
    const sparkles: THREE.Mesh[] = [];
    const sparkCount = 14;
    for (let i = 0; i < sparkCount; i++) {
      const spark = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.045, 0),
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const angle = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const speed = 2.2 + Math.random() * 1.5;
      spark.userData = {
        vx: Math.cos(angle) * speed,
        vz: Math.sin(angle) * speed,
        vy: (Math.random() - 0.5) * 0.6,
      };
      sparkles.push(spark);
      group.add(spark);
    }

    sceneRef.current.add(group);
    shockwavesRef.current.push({
      group,
      primaryRing,
      glowRing,
      sparkles,
      age: 0,
      duration: 0.55,
      maxScale: 1.85,
    });
  };

  // Elastic recoil bounce for clicked 3D objects
  const elasticPunchItem = (target: THREE.Group) => {
    const existing = punchedItemsRef.current.find((p) => p.group === target);
    if (existing) {
      existing.timer = 0;
      return;
    }
    punchedItemsRef.current.push({
      group: target,
      baseScale: target.scale.clone(),
      timer: 0,
      duration: 0.35,
    });
  };

  // Burst particles for dress-up sparkles
  const spawnDressupBurst = (hexColor: number) => {
    if (!sceneRef.current) return;
    for (let i = 0; i < 22; i++) {
      const p = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.075, 0),
        new THREE.MeshBasicMaterial({ color: hexColor, transparent: true, opacity: 0.95 })
      );
      const angle = (i / 22) * Math.PI * 2;
      const r = 0.45 + Math.random() * 0.25;
      p.position.set(Math.cos(angle) * r, 0.95 + (Math.random() - 0.5) * 0.4, Math.sin(angle) * r);
      p.userData = {
        vx: Math.cos(angle) * (0.035 + Math.random() * 0.02),
        vy: 0.032 + Math.random() * 0.035,
        vz: Math.sin(angle) * (0.035 + Math.random() * 0.02),
        life: 1.0,
      };
      sceneRef.current.add(p);
      dressupParticlesRef.current.push(p);
    }
  };

  // Initialize Three.js Scene
  useEffect(() => {
    const container = containerRef.current;
    mark('stage:start');
    if (!container) return;

    // Register every GLB that will stream in during this mount (character is
    // registered by its own loading effect; orbit + decor models listed here).
    const currentPreset =
      MODEL_PRESETS.find((p) => p.id === activeModelId) || MODEL_PRESETS[0];
    const characterPath = currentPreset.path;
    characterPathRef.current = characterPath;
    allModelsRef.current = [
      characterPath,
      'models/saturn.glb',
      'models/earth_moon.glb',
      'models/orb-pickup_sphere-transformed.glb',
      'models/orb-planet_5-transformed.glb',
      'models/orb-spaceship_finnthefrog-transformed.glb',
      'models/orb-rover_1-transformed.glb',
      'models/orb-rover_2-transformed.glb',
      'models/decor-speeder.glb',
      'models/decor-satellite-dish.glb',
      'models/decor-astronaut.glb',
      'models/decor-miner.glb',
      'models/decor-meteor.glb',
      // Steve / Villager were pulled from the scene (files kept for archive).
      // Leaving them here made the "(done/total)" counter stop at 14/16 forever.
      'models/Wolf.glb',
    ];
    // On a constrained link the overlay holds only what cannot be faked: the
    // character and the interactive energy orb (~750 KB instead of ~940 KB).
    // Saturn and Earth-Moon have visible placeholders, so they pop into detail
    // instead of adding another second of blank screen.
    const constrained = isConstrainedConnection(getConnectionHint());
    criticalModelsRef.current = new Set([
      characterPath,
      'models/orb-pickup_sphere-transformed.glb',
      ...(constrained ? [] : ['models/saturn.glb', 'models/earth_moon.glb']),
    ]);
    // Fallback release: never trap the visitor behind a slow decoration.
    releaseTimerRef.current = window.setTimeout(forceReleaseLoading, 8000);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
    applyStageFraming(camera, width / height);
    camera.lookAt(0, 0.72, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Cinema-grade ACES Filmic Tone Mapping
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.7;
    rendererRef.current = renderer;

    // GPU context loss (driver reset, sleep/wake, VRAM pressure) does not throw —
    // it silently freezes the canvas. Escalate it to App so the visitor gets a
    // readable fallback instead of a dead frame.
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      callbacksRef.current.onFatalError?.('context-lost');
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    // Orbit controls: drag to orbit around the scene, wheel/pinch to zoom
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.72, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 13;
    controls.minPolarAngle = 0.3;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.rotateSpeed = 0.75;
    renderer.domElement.style.touchAction = 'none';
    controlsRef.current = controls;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Studio-like ambient environment (soft global fill, lifts model shading)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const environmentScene = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(environmentScene, 0.04).texture;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    // Studio Key, Fill and Rim Lights
    // Warm soft key light with natural skin-tone tint
    const hemiLight = new THREE.HemisphereLight(0xfff0dc, 0xe8d5bc, 0.55);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffe6c4, 0.5);
    dirLight.position.set(-4.5, 5.0, 5.8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 22;
    const d = 4.2;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0004;
    dirLight.shadow.radius = 4;
    scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xffddbb, 0.3);
    fillLight.position.set(-4.5, 3.8, 3.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe3c2, 0.6);
    rimLight.position.set(-4.2, 4.5, -4.8);
    scene.add(rimLight);

    // Dynamic Theme-based Point Light for rich volumetric rim edge lighting
    const themeRimLight = new THREE.PointLight(currentPersona.orbitColor || 0x38bdf8, 1.2, 9, 1.8);
    themeRimLight.position.set(-2.8, 2.4, -3.2);
    scene.add(themeRimLight);

    // Back glancing highlight for crisp hair and shoulder silhouette
    const backHighlightLight = new THREE.DirectionalLight(0xfff2e0, 0.45);
    backHighlightLight.position.set(3.8, 5.2, -4.5);
    scene.add(backHighlightLight);

    lightsRef.current = { hemiLight, dirLight, fillLight, rimLight, themeRimLight, backHighlightLight };

    // Floor Shadow Receiver Plane
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.ShadowMaterial({ opacity: 0.14 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.22;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // -------------------------------------------------------------------------
    // Build Double-Tier Pedestal & Orbit Rings
    // -------------------------------------------------------------------------
    const pedestalGroup = new THREE.Group();
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.28,
      metalness: 0.04,
    });
    pedestalMeshesRef.current.pedestalMat = pedestalMat;

    const baseBottom = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.48, 0.16, 64),
      pedestalMat
    );
    baseBottom.position.y = -0.12;
    baseBottom.receiveShadow = true;
    baseBottom.castShadow = true;
    pedestalGroup.add(baseBottom);
    pedestalMeshesRef.current.baseBottom = baseBottom;

    const seamMat = new THREE.MeshBasicMaterial({
      color: currentPersona.orbitColor,
      transparent: true,
      opacity: 0.78,
    });
    const seamRing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.36, 1.36, 0.035, 64),
      seamMat
    );
    seamRing.position.y = -0.02;
    pedestalGroup.add(seamRing);
    pedestalMeshesRef.current.seamMat = seamMat;

    const baseTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.32, 1.35, 0.14, 64),
      pedestalMat
    );
    baseTop.position.y = 0.06;
    baseTop.receiveShadow = true;
    baseTop.castShadow = true;
    pedestalGroup.add(baseTop);
    pedestalMeshesRef.current.baseTop = baseTop;

    const grooveMat = new THREE.MeshBasicMaterial({ color: 0xdce3ef, side: THREE.DoubleSide });
    const topGroove = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.15, 64), grooveMat);
    topGroove.rotation.x = -Math.PI / 2;
    topGroove.position.y = 0.132;
    pedestalGroup.add(topGroove);
    pedestalMeshesRef.current.grooveMat = grooveMat;

    // Soft Blurred Contact Shadow Disc
    const contactShadowTexture = createContactShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTexture,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    });
    const contactShadowDisc = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), contactShadowMat);
    contactShadowDisc.rotation.x = -Math.PI / 2;
    contactShadowDisc.position.y = 0.133;
    pedestalGroup.add(contactShadowDisc);
    pedestalMeshesRef.current.contactShadowMat = contactShadowMat;

    scene.add(pedestalGroup);

    // Orbit container: rings + orbiting items live here so a narrow portrait
    // viewport can pull the whole orbit in without scaling the character.
    const measureEntryTop = (group: THREE.Group) => {
      // Highest visible vertex in group-local units: the invisible hit sphere and
      // any hidden placeholder must be skipped, otherwise the tag floats away.
      group.updateWorldMatrix(true, true);
      const toLocal = new THREE.Matrix4().copy(group.matrixWorld).invert();
      const box = new THREE.Box3();
      const tmp = new THREE.Box3();
      const mat4 = new THREE.Matrix4();
      group.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || mesh.userData?.orbitId || !mesh.visible) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        if (mats.every((m) => !m || !m.visible)) return;
        if (!mesh.geometry) return;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const bb = mesh.geometry.boundingBox;
        if (!bb) return;
        mat4.multiplyMatrices(toLocal, mesh.matrixWorld);
        tmp.copy(bb).applyMatrix4(mat4);
        if (Number.isFinite(tmp.max.y)) box.union(tmp);
      });
      return Number.isFinite(box.max.y) ? box.max.y : 0.4;
    };

    const chipVec = new THREE.Vector3();
    const charVec = new THREE.Vector3();
    const charScreen = new THREE.Vector3();
    const orbitWorld = new THREE.Group();
    scene.add(orbitWorld);
    orbitWorldRef.current = orbitWorld;

    // 3 Concentric Glowing Orbital Rings
    const radii = [2.05, 2.68, 3.32];
    orbitRingsRef.current = [];
    radii.forEach((radius, idx) => {
      const ringGeo = new THREE.RingGeometry(radius - 0.015, radius + 0.015, 128);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: idx === 1 ? 0.75 : 0.5,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = -0.08 + idx * 0.01;
      orbitWorld.add(ringMesh);
      orbitRingsRef.current.push(ringMesh);

      // Track beads
      const beadMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3 })
      );
      beadMesh.userData = { radius, angle: idx * 2.1 + 0.8, speed: 0.18 + idx * 0.04 };
      orbitWorld.add(beadMesh);
      orbitRingsRef.current.push(beadMesh);
    });

    // -------------------------------------------------------------------------
    // Build Masterpiece 3D Chibi Figurines & External Loader Group
    // -------------------------------------------------------------------------
    const characterPivot = new THREE.Group();
    characterPivot.position.set(0, 0.13, 0);
    scene.add(characterPivot);
    characterPivotRef.current = characterPivot;

    // Hit collider for character rotation drag
    const hitCylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 2.5, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitCylinder.position.y = 1.1;
    hitCylinder.userData = { isCharacter: true };
    characterPivot.add(hitCylinder);

    // -------------------------------------------------------------------------
    // Build 4 Orbiting 3D Objects
    // -------------------------------------------------------------------------
    orbitingItemsRef.current = [];

    interface OrbitItemMeta {
      id?: string;
      emoji?: string;
      label?: string;
      radius?: number;
      angle?: number;
      speed?: number;
      baseY?: number;
      orientToTangent?: boolean;
    }
    const registerItem = (group: THREE.Group, meta: OrbitItemMeta) => {
      const isDecorative = !meta.id;
      if (!isDecorative) {
        const collider = new THREE.Mesh(
          new THREE.SphereGeometry(0.5, 16, 16),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        collider.userData = { orbitId: meta.id };
        group.add(collider);
        group.userData = { ...meta, collider };
      } else {
        group.userData = { ...meta };
      }
      orbitWorld.add(group);
      orbitingItemsRef.current.push(group);
    };

    // -------------------------------------------------------------------------
    // Load Open-Source 3D Models for Orbiting Items (Saturn, Fox, Plane, Earth-Moon)
    // -------------------------------------------------------------------------
    const gltfOrbitLoader = new GLTFLoader();
    const orbitDracoLoader = new DRACOLoader();
    orbitDracoLoader.setDecoderPath('draco/');
    gltfOrbitLoader.setDRACOLoader(orbitDracoLoader);

    // 1. 🪐 Saturn (SolarSystemLowPoly GitHub)
    const planetGroup = new THREE.Group();
    // Elegant placeholder while GLB streams in
    const saturnPlaceholder = new THREE.Group();
    const planetSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 32, 32),
      new THREE.MeshStandardMaterial({ color: 0xf3d5b5, roughness: 0.38, metalness: 0.05 })
    );
    planetSphere.castShadow = true;
    saturnPlaceholder.add(planetSphere);
    const saturnRing = new THREE.Mesh(
      new THREE.RingGeometry(0.33, 0.52, 64),
      new THREE.MeshStandardMaterial({
        color: 0xe8c49e,
        side: THREE.DoubleSide,
        roughness: 0.42,
        transparent: true,
        opacity: 0.9,
      })
    );
    saturnRing.rotation.x = Math.PI * 0.42;
    saturnRing.rotation.y = 0.22;
    saturnPlaceholder.add(saturnRing);
    planetGroup.add(saturnPlaceholder);

    const saturnUrls = getModelCandidateUrls('models/saturn.glb');
    const loadSaturnModel = (idx = 0) => {
      if (idx >= saturnUrls.length) return;
      gltfOrbitLoader.load(
        saturnUrls[idx],
        (gltf) => {
          saturnPlaceholder.visible = false;
          const s = gltf.scene;
          const b = new THREE.Box3().setFromObject(s);
          const size = b.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          s.scale.setScalar(0.58 / maxDim);
          s.rotation.z = THREE.MathUtils.degToRad(26.7);
          s.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          planetGroup.add(s);
          reportModelArrived('models/saturn.glb');
        },
        undefined,
        () => loadSaturnModel(idx + 1)
      );
    };
    loadSaturnModel();

    registerItem(planetGroup, {
      id: 'about',
      emoji: '🪐',
      label: 'about',
      radius: 2.15,
      angle: 2.3,
      speed: 0.22,
      baseY: 0.28,
    });

    // 2. ✈️ Origami Paper Airplane (Video exact aesthetic: crisp matte paper, dihedral wings & keel)
    const planeGroup = new THREE.Group();
    const planeGeo = new THREE.BufferGeometry();
    const paperVertices = new Float32Array([
      // Left wing upper
      0, 0, 0.46,   -0.42, 0.08, -0.28,   -0.05, 0.02, -0.22,
      // Right wing upper
      0, 0, 0.46,    0.05, 0.02, -0.22,    0.42, 0.08, -0.28,
      // Central fold left keel
      0, 0, 0.46,   -0.05, 0.02, -0.22,    0, -0.15, -0.26,
      // Central fold right keel
      0, 0, 0.46,    0, -0.15, -0.26,     0.05, 0.02, -0.22,
      // Wing underside bevel left
      0, -0.15, -0.26, -0.05, 0.02, -0.22, -0.42, 0.08, -0.28,
      // Wing underside bevel right
      0, -0.15, -0.26,  0.42, 0.08, -0.28,   0.05, 0.02, -0.22,
    ]);
    planeGeo.setAttribute('position', new THREE.BufferAttribute(paperVertices, 3));
    planeGeo.computeVertexNormals();

    const paperMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.32,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const planeMesh = new THREE.Mesh(planeGeo, paperMat);
    planeMesh.castShadow = true;
    planeGroup.add(planeMesh);

    // Subtle dark fold line along the center ridge
    const creaseMat = new THREE.LineBasicMaterial({ color: 0xd1d5db, linewidth: 2 });
    const creaseGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0.46),
      new THREE.Vector3(0, 0.02, -0.22),
    ]);
    const creaseLine = new THREE.Line(creaseGeo, creaseMat);
    planeGroup.add(creaseLine);

    registerItem(planeGroup, {
      id: 'projects',
      emoji: '✈️',
      label: 'projects',
      radius: 3.82,
      angle: 0.45,
      speed: 0.32,
      baseY: 0.38,
      orientToTangent: true,
    });

    // 4. 🎧 Celestial Orbit Node / Earth-Moon (SolarSystemLowPoly GitHub)
    const contactGroup = new THREE.Group();
    const earthPlaceholder = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.35 })
    );
    earthPlaceholder.castShadow = true;
    contactGroup.add(earthPlaceholder);

    const earthUrls = getModelCandidateUrls('models/earth_moon.glb');
    const loadEarthModel = (idx = 0) => {
      if (idx >= earthUrls.length) return;
      gltfOrbitLoader.load(
        earthUrls[idx],
        (gltf) => {
          earthPlaceholder.visible = false;
          const es = gltf.scene;
          const b = new THREE.Box3().setFromObject(es);
          const size = b.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          es.scale.setScalar(0.48 / maxDim);
          es.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          contactGroup.add(es);
          reportModelArrived('models/earth_moon.glb');
        },
        undefined,
        () => loadEarthModel(idx + 1)
      );
    };
    loadEarthModel();

    registerItem(contactGroup, {
      id: 'contact',
      emoji: '🎧',
      label: 'contact',
      radius: 4.55,
      angle: 2.2,
      speed: 0.16,
      baseY: 0.35,
    });

    // -------------------------------------------------------------------------
    // Decorative Orbiting Orbs (no interaction) — Quaternius Ultimate Space Kit
    // (CC0-1.0, https://quaternius.com/packs/ultimatespacekit.html)
    // -------------------------------------------------------------------------
    const loadDecorativeOrb = (
      group: THREE.Group,
      fileName: string,
      scale: number,
      tiltDeg = 0
    ) => {
      const urls = getModelCandidateUrls(`models/${fileName}`);
      const load = (idx = 0) => {
        if (idx >= urls.length) return;
        gltfOrbitLoader.load(
          urls[idx],
          (gltf) => {
            const s = gltf.scene;
            const b = new THREE.Box3().setFromObject(s);
            const size = b.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            s.scale.setScalar(scale / maxDim);
            if (tiltDeg) s.rotation.z = THREE.MathUtils.degToRad(tiltDeg);
            s.traverse((child) => {
              if ((child as THREE.Mesh).isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
              }
            });
            group.add(s);
            reportModelArrived(`models/${fileName}`);
          },
          undefined,
          () => load(idx + 1)
        );
      };
      load();
    };

    // -------------------------------------------------------------------------
    // Wandering blocky characters — Minecraft Steve/Villager/Wolf (CC-BY
    // bone names so animation clips retarget cleanly onto the character).
    // They amble along a polygon around the pedestal: idle ↔ walk state machine.
    // -------------------------------------------------------------------------
    const loadWanderer = (
      group: THREE.Group,
      charFile: string,
      animFile: string | null,
      opts: { scale: number; path: THREE.Vector3[]; speed: number; baseY: number }
    ) => {
      // The KayKit T-Pose idle keeps arms spread wide like a mannequin. Rewrite
      // the idle clip's arm tracks so the character rests with arms naturally
      // down (rotate each keyframe by a fixed delta in bone-local space).
      const relaxIdleArms = (clip: THREE.AnimationClip) => {
        const down = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
        const q = new THREE.Quaternion();
        for (const track of clip.tracks) {
          if (
            !(
              track.name.includes('upperarm') ||
              track.name.includes('lowerarm') ||
              track.name.includes('hand')
            )
          ) {
            continue;
          }
          if (track instanceof THREE.QuaternionKeyframeTrack) {
            for (let i = 0; i < track.values.length; i += 4) {
              q.set(track.values[i], track.values[i + 1], track.values[i + 2], track.values[i + 3]);
              q.multiply(down);
              track.values[i] = q.x;
              track.values[i + 1] = q.y;
              track.values[i + 2] = q.z;
              track.values[i + 3] = q.w;
            }
          }
        }
      };

      const charUrls = getModelCandidateUrls(`models/${charFile}`);
      const animUrls = animFile ? getModelCandidateUrls(`models/${animFile}`) : null;
      const loadChar = (idx = 0) => {
        if (idx >= charUrls.length) return;
        gltfOrbitLoader.load(
          charUrls[idx],
          (charGltf) => {
            const s = charGltf.scene;
            const b = new THREE.Box3().setFromObject(s);
            const size = b.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z) || 1;
            s.scale.setScalar(opts.scale / maxDim);
            // Align feet to ground: Sketchfab exports use arbitrary anchors,
            // so lift the mesh until its lowest point sits on y = baseY.
            b.setFromObject(s);
            s.position.y -= b.min.y;
            s.traverse((child) => {
              if ((child as THREE.Mesh).isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
              }
            });
            const finish = (clips: THREE.AnimationClip[]) => {
              const pickClip = (kw: string) =>
                clips.find((c) => c.name.toLowerCase().includes(kw)) || null;
              const idleClip = pickClip('t-pose') || pickClip('idle') || pickClip('jump_idle') || null;
              const walkClip = pickClip('walking_a') || pickClip('walk') || pickClip('running_a') || null;
              const mixer: THREE.AnimationMixer | null = new THREE.AnimationMixer(s);
              if (idleClip) relaxIdleArms(idleClip);
              // KayKit walk clips carry a hip-height curve (0.32–0.38) that
              // lifts the whole skeleton off the ground while walking. Pin the
              // hip Y track to the bind-pose height (0.4057) so feet stay on
              // the floor; leg swing (rotation) is unaffected.
              if (walkClip) {
                const HIP_Y = 0.4057;
                for (const track of walkClip.tracks) {
                  if (track.name === 'hips.position[y]' && track instanceof THREE.NumberKeyframeTrack) {
                    for (let i = 0; i < track.values.length; i++) track.values[i] = HIP_Y;
                  }
                }
              }
              const p0 = opts.path[0];
              group.position.set(p0.x, opts.baseY, p0.z);
              group.add(s);
              const entry: WandererEntry = {
                group,
                mixer,
                idle: idleClip ? mixer.clipAction(idleClip) : null,
                walk: walkClip ? mixer.clipAction(walkClip) : null,
                state: 'idle',
                path: opts.path,
                targetIdx: 1, // start by walking toward the 2nd node — path[0]
                // is the spawn point itself, so aiming at it would idle forever
                speed: opts.speed,
                baseY: opts.baseY,
                // Short first idle so visitors see them amble quickly.
                timer: 0.7 + Math.random() * 1.0,
                noAnim: !idleClip && !walkClip,
                t: Math.random() * 10,
              };
              if (entry.idle) entry.idle.play();
              else if (entry.noAnim) group.position.y = opts.baseY;
              wanderersRef.current.push(entry);
              reportModelArrived(`models/${charFile}`);
            };
            if (animUrls) {
              const loadAnim = (ai = 0) => {
                if (ai >= animUrls.length) { finish(charGltf.animations || []); return; }
                gltfOrbitLoader.load(
                  animUrls[ai],
                  (animGltf) => finish(animGltf.animations || []),
                  undefined,
                  () => loadAnim(ai + 1)
                );
              };
              loadAnim();
            } else {
              finish(charGltf.animations || []);
            }
          },
          undefined,
          () => loadChar(idx + 1)
        );
      };
      loadChar();
    };

    const updateWanderers = (delta: number) => {
      const tmpDir = new THREE.Vector3();
      const entries = wanderersRef.current;
      // Collision: only the 4 interactive orbit rings (Saturn 2.15, plane
      // 3.82, contact 4.55, energy orb 3.6) are big enough to matter; purely
      // decorative orbiters (r 4.7–6.55) stay clear of the safety band. 0.34
      // = true-contact clearance; the old 0.6 froze wanderers whenever Saturn
      // (r 2.15) swept past paths at r 2.4–2.8 ("stuck while trying to walk").
      const blockedByOrbit = (x: number, z: number) => {
        for (const g of orbitingItemsRef.current) {
          if (!g.userData?.id) continue;
          const dx = g.position.x - x;
          const dz = g.position.z - z;
          if (dx * dx + dz * dz < 0.34 * 0.34) return true;
        }
        return false;
      };
      const stopAndRest = (w: WandererEntry, rest: number) => {
        if (w.state === 'walk') {
          w.state = 'idle';
          w.walk?.fadeOut(0.35);
          if (w.idle) w.idle.reset().fadeIn(0.35).play();
        }
        w.timer = rest;
      };
      for (let i = 0; i < entries.length; i++) {
        const w = entries[i];
        w.t = (w.t ?? 0) + delta;
        if (w.state === 'idle') {
          w.timer -= delta;
          if (w.timer <= 0 && (w.walk || w.noAnim)) {
            const target = w.path[w.targetIdx];
            tmpDir.set(target.x - w.group.position.x, 0, target.z - w.group.position.z);
            if (tmpDir.length() > 0.05 && !blockedByOrbit(w.group.position.x, w.group.position.z)) {
              w.state = 'walk';
              w.walk?.reset().play();
              if (w.idle) w.idle.fadeOut(0.35);
            } else {
              // stay put a little longer when blocked or already at target
              w.timer = 0.6;
            }
          }
          if (w.noAnim) w.group.position.y = w.baseY + Math.sin((w.t ?? 0) * 1.6) * 0.015;
        } else if (w.walk || w.noAnim) {
          const target = w.path[w.targetIdx];
          tmpDir.set(target.x - w.group.position.x, 0, target.z - w.group.position.z);
          const dist = tmpDir.length();
          const nx = w.group.position.x + tmpDir.normalize().x * Math.min(w.speed * delta, dist);
          const nz = w.group.position.z + tmpDir.z * Math.min(w.speed * delta, dist);
          // mutual exclusion: other wanderer too close? 0.34 + phase-shifted
          // spawns keep the three from dead-locking each other at load; they
          // only give way briefly when paths actually cross.
          let tooClose = false;
          for (let k = 0; k < entries.length; k++) {
            if (k === i) continue;
            const o = entries[k];
            const dx = o.group.position.x - nx;
            const dz = o.group.position.z - nz;
            if (dx * dx + dz * dz < 0.34 * 0.34) {
              tooClose = true;
              break;
            }
          }
          if (dist < 0.06 || blockedByOrbit(nx, nz) || tooClose) {
            stopAndRest(w, tooClose || blockedByOrbit(nx, nz) ? 0.6 : 0.5);
            if (dist < 0.06) {
              // reached node: next time pick the following node
              w.targetIdx = (w.targetIdx + 1) % w.path.length;
            }
          } else {
            w.group.position.x = nx;
            w.group.position.z = nz;
            const yaw = Math.atan2(tmpDir.x, tmpDir.z);
            let dy = yaw - w.group.rotation.y;
            while (dy > Math.PI) dy -= Math.PI * 2;
            while (dy < -Math.PI) dy += Math.PI * 2;
            w.group.rotation.y += dy * Math.min(1, delta * 8);
          }
          if (w.noAnim) w.group.position.y = w.baseY + Math.sin((w.t ?? 0) * 9) * 0.06;
        }
        w.mixer.update(delta);
      }
    };

    // -------------------------------------------------------------------------
    // Visitor avatar (roam mode). Corgi from the same CC0 gobkit pack as the
    // scene animals: neutral, cute, and it ships idle/walk clips, so taking
    // control never looks like sliding a statue. It waits in the outer court
    // until the visitor presses the roam button.
    // -------------------------------------------------------------------------
    const visitorGroup = new THREE.Group();
    visitorGroup.position.set(4.6, 0, 1.7);
    visitorGroup.rotation.y = -2.2;
    scene.add(visitorGroup);
    const visitor: {
      group: THREE.Group;
      mixer: THREE.AnimationMixer | null;
      walk: THREE.AnimationAction | null;
      idle: THREE.AnimationAction | null;
      /** Head bone, used to lead a turn before the body finishes rotating. */
      head: THREE.Object3D | null;
    } = { group: visitorGroup, mixer: null, walk: null, idle: null, head: null };
    visitorRef.current = visitor;

    gltfOrbitLoader.load('models/visitor/Corgi.glb', (gltf) => {
      const s = gltf.scene;
      s.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(s);
      const size = box.getSize(new THREE.Vector3());
      const k = size.y > 0.001 ? 0.62 / size.y : 1;
      s.scale.setScalar(k);
      box.setFromObject(s);
      s.position.y -= box.min.y;
      s.traverse((c) => {
        const mesh = c as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        }
      });
      visitorGroup.add(s);
      const mixer = new THREE.AnimationMixer(s);
      const idleClip = gltf.animations.find((a) => /idle/i.test(a.name)) || null;
      const walkClip = gltf.animations.find((a) => /walk/i.test(a.name)) || null;
      visitor.mixer = mixer;
      visitor.idle = idleClip ? mixer.clipAction(idleClip) : null;
      visitor.walk = walkClip ? mixer.clipAction(walkClip) : null;
      visitor.head = s.getObjectByName('Head') ?? null;
      visitor.idle?.play();
    });

    const roam = {
      active: false,
      snapCam: false,
      seen: false,
      yaw: visitorGroup.rotation.y,
      // Camera yaw is deliberately kept separate from the body yaw. Deriving the
      // chase cam from `visitorGroup.rotation.y` means the lens always sits
      // exactly behind the head, so the avatar can only ever show its back and
      // turning reads as "the world spins". GTA-style: the body turns to the
      // stick, the camera holds its own heading and only recentres while the
      // player walks forward.
      camYaw: visitorGroup.rotation.y,
      dragging: false,
      dragX: 0,
      keys: new Set<string>(),
      savedPos: new THREE.Vector3(),
      savedTarget: new THREE.Vector3(),
      // Jump state: the CC0 corgi pack ships idle/walk/attack/dead only, so the
      // hop is a small physics arc plus squash-and-stretch and a nose tilt.
      vy: 0,
      y: 0,
      onGround: true,
      landPulse: 0,
    };

    const setRoam = (on: boolean) => {
      if (roam.active === on) return;
      roam.active = on;
      setRoamOn(on);
      // On phones the dock and the music button step aside while roaming so the
      // stick and the jump button get the bottom corners to themselves.
      document.body.classList.toggle('roaming', on);
      roamStickRef.current.x = 0;
      roamStickRef.current.y = 0;
      stickPointerRef.current.id = -1;
      if (stickKnobRef.current) stickKnobRef.current.style.transform = 'translate(0px, 0px)';
      if (on) {
        roam.seen = true;
        roam.savedPos.copy(camera.position);
        roam.savedTarget.copy(controls.target);
        controls.enabled = false;
        roam.snapCam = true;
        hoveredItemRef.current = null;
        callbacksRef.current.onHoverOrbitItem?.(null);
        // Face away from wherever the lens already points, so entering roam
        // never starts with the avatar running straight at the camera.
        const look = new THREE.Vector3();
        camera.getWorldDirection(look);
        look.y = 0;
        roam.camYaw = look.lengthSq() > 1e-6 ? Math.atan2(look.x, look.z) : visitorGroup.rotation.y;
        roam.yaw = roam.camYaw;
        visitorGroup.rotation.y = roam.camYaw;
        roam.dragging = false;
      } else {
        controls.enabled = true;
        camera.position.copy(roam.savedPos);
        controls.target.copy(roam.savedTarget);
        camera.lookAt(roam.savedTarget);
        controls.update();
        visitor.walk?.fadeOut(0.2);
        visitor.idle?.reset().fadeIn(0.2).play();
        for (const w of wanderersRef.current) w.group.visible = true;
        roam.keys.clear();
        roam.vy = 0;
        roam.y = 0;
        roam.onGround = true;
        roam.landPulse = 0;
        visitorGroup.position.y = 0;
        visitorGroup.scale.set(1, 1, 1);
        visitorGroup.rotation.x = 0;
      }
    };
    roamApiRef.current = { enter: () => setRoam(true), exit: () => setRoam(false) };

    const doJump = () => {
      if (!roam.active || !roam.onGround) return;
      roam.vy = 4.05;
      roam.onGround = false;
    };
    roamJumpRef.current = doJump;

    const handleRoamKeyDown = (e: KeyboardEvent) => {
      if (!roam.active) return;
      roam.keys.add(e.code);
      if (e.code === 'Escape') setRoam(false);
      if (e.code === 'Space') doJump();
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    };
    const handleRoamKeyUp = (e: KeyboardEvent) => {
      roam.keys.delete(e.code);
    };

    // -------------------------------------------------------------------------
    // Decorative chibi animals (gobkit free pack, CC0). Four amble at random on
    // the floor, two circle overhead. Pure scenery — deliberately outside the
    // visitor-NPC system, so they never take input or block a click.
    // -------------------------------------------------------------------------
    const ANIMAL_SPECS: {
      file: string;
      mode: 'ground' | 'air';
      /** Target height in scene units (a rigged human is ~0.8). */
      height: number;
      /** Native model height, measured off-screen — rigged Box3 is unreliable. */
      nativeHeight: number;
      speed: number;
      /** Include this one on narrow screens (phones get a reduced set). */
      mobile?: boolean;
    }[] = [
      { file: 'Hare.glb', mode: 'ground', height: 0.32, nativeHeight: 5.0, speed: 0.52 },
      { file: 'Squirrel.glb', mode: 'ground', height: 0.28, nativeHeight: 5.0, speed: 0.46 },
      { file: 'Hedgehog.glb', mode: 'ground', height: 0.24, nativeHeight: 5.0, speed: 0.3 },
      { file: 'Fox.glb', mode: 'ground', height: 0.40, nativeHeight: 4.06, speed: 0.58 },
      { file: 'RockhopperPenguin.glb', mode: 'air', height: 0.52, nativeHeight: 5.0, speed: 0, mobile: true },
      { file: 'Peacock.glb', mode: 'air', height: 0.54, nativeHeight: 5.0, speed: 0, mobile: true },
    ];

    // Portrait phone framing is much tighter, so the herd stays in a narrower
    // band there — otherwise every animal sits outside the visible stage. 1.48
    // is the pedestal's outer radius.
    // The floor plane is 30x30, so the herd can use the whole stage instead of
    // hugging the orbit rings. 1.48 is the pedestal's outer radius.
    const narrowScreen = typeof window !== 'undefined' && window.innerWidth < 768;
    // 70% of destinations sit in the outer band, 30% drift back toward the
    // pedestal. Sampling an annulus uniformly already leans outward, but the
    // inner ring still read as "crowded", so the split is explicit.
    const innerMin = narrowScreen ? 1.68 : 2.9;
    const innerMax = narrowScreen ? 1.95 : 3.7;
    const outerMin = narrowScreen ? 1.95 : 4.4;
    const outerMax = narrowScreen ? 2.35 : 6.2;
    const randomRoamRadius = () =>
      Math.random() < 0.7
        ? outerMin + Math.random() * (outerMax - outerMin)
        : innerMin + Math.random() * (innerMax - innerMin);

    // Each animal owns a quarter of the stage, so four of them spread out across
    // the floor instead of converging on the same ring.
    const pickGroundTarget = (from: THREE.Vector3, sector: number) => {
      for (let i = 0; i < 10; i++) {
        // +45 deg offset: sectors land on the diagonals, so no animal parks
        // directly behind the avatar where its silhouette overlaps the character.
        const ang = sector * (Math.PI / 2) + Math.PI / 4 + (Math.random() - 0.5) * 1.2;
        const r = randomRoamRadius();
        const x = Math.cos(ang) * r;
        const z = Math.sin(ang) * r;
        if (Math.hypot(x - from.x, z - from.z) > 0.75) return new THREE.Vector3(x, 0, z);
      }
      return new THREE.Vector3(-from.x, 0, -from.z);
    };

    const loadAnimals = () => {
      // StrictMode (and any re-entry) runs the effect twice; without this reset
      // every animal would load again and the scene would hold two herds.
      animalsRef.current = [];
      const narrow = narrowScreen;
      const airCount = { n: 0 };
      const groundCount = { n: 0 };
      ANIMAL_SPECS.forEach((spec) => {
        if (narrow && !spec.mobile) return;
        const group = new THREE.Group();
        const urls = getModelCandidateUrls(`models/animals/${spec.file}`);
        const load = (idx = 0) => {
          if (idx >= urls.length) return;
          gltfOrbitLoader.load(
            urls[idx],
            (gltf) => {
              const s = gltf.scene;
              s.scale.setScalar(spec.height / spec.nativeHeight);
              s.traverse((child) => {
                const mesh = child as THREE.Mesh;
                if (mesh.isMesh) {
                  mesh.castShadow = true;
                  mesh.receiveShadow = false;
                }
              });
              group.add(s);

              const mixer = new THREE.AnimationMixer(s);
              const byName = (kw: string) =>
                gltf.animations.find((c) => c.name.toLowerCase().includes(kw)) || null;
              const walkClip = byName('walk');
              const idleClip = byName('idle');
              const walk = walkClip ? mixer.clipAction(walkClip) : null;
              const idle = idleClip ? mixer.clipAction(idleClip) : null;

              const spawnAng = Math.random() * Math.PI * 2;
              const entry: AnimalEntry = {
                group,
                mixer,
                walk,
                idle,
                mode: spec.mode,
                target: new THREE.Vector3(),
                sector: 0,
                state: 'idle',
                // Stagger the first rest so six animals don't step off together.
                timer: 0.4 + Math.random() * 2.2,
                speed: spec.speed,
                radius: 0,
                height: 0,
                angle: 0,
                angSpeed: 0,
                bobAmp: 0,
                bobPhase: 0,
                t: Math.random() * 8,
              };

              if (spec.mode === 'ground') {
                entry.sector = groundCount.n % 4;
                groundCount.n += 1;
                const spawnR = randomRoamRadius();
                const spawnAngle = entry.sector * (Math.PI / 2) + Math.PI / 4 + (Math.random() - 0.5) * 1.0;
                group.position.set(Math.cos(spawnAngle) * spawnR, 0, Math.sin(spawnAngle) * spawnR);
                group.rotation.y = Math.random() * Math.PI * 2;
                entry.target = pickGroundTarget(group.position, entry.sector);
                idle?.play();
              } else {
                // Two fliers on separate rings/heights so they never cross.
                entry.radius = (narrow ? 1.85 : 3.4) + airCount.n * (narrow ? 0.45 : 1.5);
                entry.height = (narrow ? 1.35 : 1.72) + airCount.n * (narrow ? 0.45 : 0.52);
                entry.angle = spawnAng;
                entry.angSpeed = (airCount.n === 0 ? 1 : -1) * (0.2 + airCount.n * 0.07);
                entry.bobAmp = 0.06 + airCount.n * 0.03;
                entry.bobPhase = Math.random() * Math.PI * 2;
                airCount.n += 1;
                group.position.set(
                  Math.cos(entry.angle) * entry.radius,
                  entry.height,
                  Math.sin(entry.angle) * entry.radius * 0.82
                );
                walk?.play();
              }

              scene.add(group);
              animalsRef.current.push(entry);
              reportModelArrived(`models/animals/${spec.file}`);
            },
            undefined,
            () => load(idx + 1)
          );
        };
        load();
      });
    };

    const updateAnimals = (delta: number) => {
      const dir = new THREE.Vector3();
      for (const a of animalsRef.current) {
        a.t += delta;
        if (a.mode === 'ground') {
          if (a.state === 'idle') {
            a.timer -= delta;
            if (a.timer <= 0) {
              a.target.copy(pickGroundTarget(a.group.position, a.sector));
              a.state = 'walk';
              a.idle?.fadeOut(0.3);
              a.walk?.reset().fadeIn(0.3).play();
            }
          } else {
            dir.set(a.target.x - a.group.position.x, 0, a.target.z - a.group.position.z);
            const dist = dir.length();
            if (dist < 0.08) {
              a.state = 'idle';
              a.timer = 1.2 + Math.random() * 3.4;
              a.walk?.fadeOut(0.3);
              a.idle?.reset().fadeIn(0.3).play();
            } else {
              dir.normalize();
              const step = Math.min(a.speed * delta, dist);
              a.group.position.x += dir.x * step;
              a.group.position.z += dir.z * step;
              // Models are authored facing +Z.
              const yaw = Math.atan2(dir.x, dir.z);
              let dy = yaw - a.group.rotation.y;
              while (dy > Math.PI) dy -= Math.PI * 2;
              while (dy < -Math.PI) dy += Math.PI * 2;
              a.group.rotation.y += dy * Math.min(1, delta * 6);
            }
          }
        } else {
          a.angle += a.angSpeed * delta;
          a.group.position.set(
            Math.cos(a.angle) * a.radius,
            a.height + Math.sin(a.t * 1.3 + a.bobPhase) * a.bobAmp,
            Math.sin(a.angle) * a.radius * 0.82
          );
          a.group.rotation.y = Math.atan2(-Math.sin(a.angle), Math.cos(a.angle) * 0.82);
          a.group.rotation.z = Math.sin(a.t * 0.9 + a.bobPhase) * 0.14;
        }
        a.mixer.update(delta);
      }
    };

    loadAnimals();

    // Tiny planet (outer-most orbit)
    const tinyPlanetGroup = new THREE.Group();
    loadDecorativeOrb(tinyPlanetGroup, 'orb-planet_5-transformed.glb', 0.4);
    registerItem(tinyPlanetGroup, {
      emoji: '🪨',
      label: '小行星',
      radius: 6.1,
      angle: 0.7,
      speed: 0.12,
      baseY: 0.1,
      orientToTangent: true,
    });

    // Spaceship (outer orbit, tilted flight pose)
    const spaceshipGroup = new THREE.Group();
    loadDecorativeOrb(spaceshipGroup, 'orb-spaceship_finnthefrog-transformed.glb', 0.5, 18);
    registerItem(spaceshipGroup, {
      emoji: '🚀',
      label: '小飞船',
      radius: 5.55,
      angle: 3.4,
      speed: 0.16,
      baseY: 0.55,
      orientToTangent: true,
    });

    // Lunar rover (mid-outer orbit, low altitude)
    const roverGroup = new THREE.Group();
    loadDecorativeOrb(roverGroup, 'orb-rover_1-transformed.glb', 0.42);
    registerItem(roverGroup, {
      emoji: '🛰️',
      label: '月球车',
      radius: 4.9,
      angle: 5.1,
      speed: 0.19,
      baseY: -0.05,
      orientToTangent: true,
    });

    // Rover mk2 (outer orbit) + glowing pickup sphere (inner decor orbit)
    const rover2Group = new THREE.Group();
    loadDecorativeOrb(rover2Group, 'orb-rover_2-transformed.glb', 0.45);
    registerItem(rover2Group, {
      emoji: '🚙',
      label: '探索车',
      radius: 5.9,
      angle: 1.9,
      speed: 0.14,
      baseY: 0.3,
      orientToTangent: true,
    });

    // -------------------------------------------------------------------------
    // Scene decorations (Kenney Space Kit, CC0-1.0, static GLBs, no textures —
    // mesh vertex colors only, so rendering is deterministic across GPUs).
    // All are pure decorations (no id → not interactive, no collider).
    // -------------------------------------------------------------------------

    // Craft Speeder A — hovering sci-fi speeder (2 m wide source)
    const decorSpeederGroup = new THREE.Group();
    loadDecorativeOrb(decorSpeederGroup, 'decor-speeder.glb', 0.55);
    registerItem(decorSpeederGroup, {
      emoji: '🏎️',
      label: '悬浮快艇',
      radius: 5.25,
      angle: 2.35,
      speed: 0.17,
      baseY: 0.5,
      orientToTangent: true,
    });

    // Satellite Dish Detailed — comms dish on the outer ring
    const decorDishGroup = new THREE.Group();
    loadDecorativeOrb(decorDishGroup, 'decor-satellite-dish.glb', 0.5);
    registerItem(decorDishGroup, {
      emoji: '📡',
      label: '卫星天线',
      radius: 6.35,
      angle: 0.15,
      speed: 0.11,
      baseY: 0.12,
      orientToTangent: true,
    });

    // Astronaut A — standing space explorer near the stage floor
    const decorAstronautGroup = new THREE.Group();
    loadDecorativeOrb(decorAstronautGroup, 'decor-astronaut.glb', 0.9);
    registerItem(decorAstronautGroup, {
      emoji: '🧑‍🚀',
      label: '宇航员',
      radius: 4.72,
      angle: 4.75,
      speed: 0.21,
      baseY: -0.05,
      orientToTangent: true,
    });

    // Craft Miner — cargo mining ship cruising the outer orbit
    const decorMinerGroup = new THREE.Group();
    loadDecorativeOrb(decorMinerGroup, 'decor-miner.glb', 0.5);
    registerItem(decorMinerGroup, {
      emoji: '⛏️',
      label: '采矿船',
      radius: 5.7,
      angle: 5.85,
      speed: 0.15,
      baseY: 0.55,
      orientToTangent: true,
    });

    // Meteor Detailed — rocky meteorite on the outermost ring
    const decorMeteorGroup = new THREE.Group();
    loadDecorativeOrb(decorMeteorGroup, 'decor-meteor.glb', 0.45);
    registerItem(decorMeteorGroup, {
      emoji: '☄️',
      label: '陨石',
      radius: 6.55,
      angle: 3.05,
      speed: 0.1,
      baseY: 0.35,
      orientToTangent: true,
    });

    // -------------------------------------------------------------------------
    // Wandering characters — KayKit Knight & Mage (CC0, native animation rigs
    // from Rig_Medium_MovementBasic). They idle/walk around the pedestal along
    // the r 2.9–3.25 safety band (clear of Saturn 2.15 / plane 3.82 / other
    // orbiters); spawn points are phase-shifted so the two don't dead-lock on
    // load. The Minecraft Wolf stays as a static orbit orb (raw GLB, no rig).
    // -------------------------------------------------------------------------
    const wolfOrbitGroup = new THREE.Group();
    loadDecorativeOrb(wolfOrbitGroup, 'Wolf.glb', 0.55);
    registerItem(wolfOrbitGroup, {
      emoji: '🐺',
      label: '白狼',
      radius: 2.7,
      angle: 2.6,
      speed: 0.3,
      baseY: 0,
      orientToTangent: true,
    });

    const knightWanderGroup = new THREE.Group();
    loadWanderer(knightWanderGroup, 'Knight.glb', 'Rig_Medium_MovementBasic.glb', {
      scale: 0.8,
      baseY: 0,
      speed: 0.55,
      // Wide patrol band r≈2.6–3.8 (east half, x>0) so the knight roams a
      // much larger arc instead of hugging the inner orbit ring.
      // Wide patrol band r≈3.7–6.0 (east half) so the knight works the outer
      // court with the animals instead of circling the pedestal.
      path: [
        new THREE.Vector3(5.45, 0, 1.6),
        new THREE.Vector3(4.15, 0, 3.0),
        new THREE.Vector3(3.6, 0, 1.0),
        new THREE.Vector3(3.95, 0, -0.9),
        new THREE.Vector3(5.2, 0, -1.75),
        new THREE.Vector3(5.95, 0, 0.45),
      ],
    });
    scene.add(knightWanderGroup);

    const mageWanderGroup = new THREE.Group();
    loadWanderer(mageWanderGroup, 'Mage.glb', 'Rig_Medium_MovementBasic.glb', {
      scale: 0.78,
      baseY: 0,
      speed: 0.4,
      // Wide patrol band r≈2.65–3.7 (west half, x<0), mirrored to the knight.
      // Mirrored wide band (west half), r≈3.6–5.9.
      path: [
        new THREE.Vector3(-5.35, 0, 1.5),
        new THREE.Vector3(-4.05, 0, 2.95),
        new THREE.Vector3(-3.55, 0, 0.95),
        new THREE.Vector3(-3.85, 0, -0.95),
        new THREE.Vector3(-5.15, 0, -1.7),
        new THREE.Vector3(-5.85, 0, 0.4),
      ],
    });
    scene.add(mageWanderGroup);

    const glowSphereGroup = new THREE.Group();
    loadDecorativeOrb(glowSphereGroup, 'orb-pickup_sphere-transformed.glb', 0.55);
    registerItem(glowSphereGroup, {
      id: 'hobbies',
      emoji: '🔮',
      label: 'hobbies',
      radius: 3.6,
      angle: 4.4,
      speed: 0.22,
      baseY: 0.75,
    });

    // -------------------------------------------------------------------------
    // Drone-Swarm Particle Text Carousel (fixed pool + lerp re-formation)
    // Canvas 2D → pixel sampling → THREE.Points; floats above behind the stage.
    // -------------------------------------------------------------------------
    try {
      // Fixed particle pool so transitions are smooth re-formation (no rebuild)
      const positions = new Float32Array(MAX_TEXT_PARTICLES * 3);
      const targetPositions = new Float32Array(MAX_TEXT_PARTICLES * 3);
      for (let i = 0; i < MAX_TEXT_PARTICLES; i++) {
        positions[i * 3] = 999; positions[i * 3 + 1] = 999; positions[i * 3 + 2] = 0;
        targetPositions[i * 3] = 999; targetPositions[i * 3 + 1] = 999; targetPositions[i * 3 + 2] = 0;
      }
      textTargetPosRef.current = targetPositions;

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: 0x4da6ff,
        size: 0.07,
        transparent: true,
        opacity: 0.95,
        sizeAttenuation: true,
        depthWrite: false,
      });
      const pts = new THREE.Points(geo, mat);
      // Particles start far away (999) and lerp in; without this the stale
      // bounding sphere keeps the whole constellation frustum-culled → invisible.
      pts.frustumCulled = false;
      const textGroup = new THREE.Group();
      textGroup.add(pts);
      textGroup.position.set(0, 2.7, -1.4);
      textGroup.rotation.x = -0.05;
      scene.add(textGroup);
      textPointsRef.current = pts;
      textGroupRef.current = textGroup;

      // Initial message — particles form immediately (no fly-in from far away,
      // which was getting frustum-culled / invisible). Carousel transitions
      // still lerp between formations.
      setTextMessage(particleTextsRef.current[0]);
      positions.set(targetPositions);

      // Invisible collider for hover/click interaction on the particle text
        const textCollider = new THREE.Mesh(
          new THREE.SphereGeometry(1.35, 12, 12),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        textCollider.userData = { isWelcomeText: true };
        textCollider.scale.set(2.6, 0.9, 1.2);
        textGroup.add(textCollider);
        textColliderRef.current = textCollider;
    } catch (error) {
      console.warn('Drone text generation failed:', error);
    }

    // -------------------------------------------------------------------------
    // Ambient Particle Field & Saturn-style Particle Ring (decorative, no light)
    // -------------------------------------------------------------------------
    const ambientParticlesGroup = new THREE.Group();
    const particleCount = 420;
    const particlePositions = new Float32Array(particleCount * 3);
    const particleSpeeds = new Float32Array(particleCount);
    const particleRadii = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const band = i < 260 ? 0 : 1; // 0: inner soft halo, 1: outer particle ring
      const radius = band === 0
        ? 1.7 + Math.random() * 1.6
        : 3.6 + Math.random() * 1.9;
      const angle = Math.random() * Math.PI * 2;
      const yBase = band === 0
        ? 0.1 + Math.random() * 1.8
        : -0.55 + Math.random() * 1.3;
      particlePositions[i * 3] = Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = yBase;
      particlePositions[i * 3 + 2] = Math.sin(angle) * radius;
      particleRadii[i] = radius;
      particleSpeeds[i] = 0.05 + Math.random() * 0.14;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: currentPersona.orbitColor || 0x5ba8ff,
      size: 0.035,
      transparent: true,
      opacity: 0.75,
      sizeAttenuation: true,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    particles.userData = { speeds: particleSpeeds, radii: particleRadii, count: particleCount };
    ambientParticlesGroup.add(particles);
    ambientParticlesGroup.position.y = 0.15;
    scene.add(ambientParticlesGroup);
    ambientParticlesRef.current = { group: ambientParticlesGroup, mat: particleMat };

    // -------------------------------------------------------------------------
    // Concentric Blue Soundwave Ripple Pool
    // -------------------------------------------------------------------------
    rippleRingsRef.current = [];
    for (let i = 0; i < 4; i++) {
      const ringGeo = new THREE.RingGeometry(0.18, 0.24, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x4da6ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.0,
      });
      const mesh = new THREE.Mesh(ringGeo, ringMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      scene.add(mesh);
      rippleRingsRef.current.push({
        mesh,
        active: false,
        age: 0,
        delay: i * 0.16,
      });
    }

    // -------------------------------------------------------------------------
    // Pointer Events
    // -------------------------------------------------------------------------
    const updateMouseCoords = (e: MouseEvent | PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (roam.active) {
        // Drag anywhere on the stage to swing the chase camera — the same
        // gesture GTA uses to look around while on foot.
        roam.dragging = true;
        roam.dragX = e.clientX;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        return;
      }
      pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
      updateMouseCoords(e);
      isDraggingRef.current = true;
      dragStartXRef.current = e.clientX;
      // Let OrbitControls own camera drag; suppress hover feedback while dragging
      if (controlsRef.current) controlsRef.current.enabled = true;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (roam.active) {
        if (!roam.dragging) return;
        roam.camYaw += (e.clientX - roam.dragX) * 0.006;
        roam.dragX = e.clientX;
        return;
      }
      updateMouseCoords(e);

      if (isDraggingRef.current) {
        return; // camera orbit handled by OrbitControls
      }

      if (!cameraRef.current) return;
      raycaster.setFromCamera(mouse, cameraRef.current);

      // Welcome-text hover (drone constellation)
      if (textColliderRef.current) {
        const textHits = raycaster.intersectObject(textColliderRef.current, false);
        if (textHits.length > 0) {
          if (!textHoverRef.current) {
            textHoverRef.current = true;
            audioEngine.playSFX('hover');
          }
          document.body.style.cursor = 'pointer';
          callbacksRef.current.onHoverOrbitItem(null);
          return;
        }
      }
      textHoverRef.current = false;

      const colliders = orbitingItemsRef.current
        .map((g) => g.userData.collider)
        .filter((c): c is THREE.Object3D => !!c);
      const intersects = raycaster.intersectObjects(colliders, false);

      if (intersects.length > 0) {
        const hitId = intersects[0].object.userData.orbitId as OrbitModuleId;
        const itemGroup = orbitingItemsRef.current.find((g) => g.userData.id === hitId);
        if (itemGroup) {
          if (hoveredItemRef.current !== itemGroup) {
            hoveredItemRef.current = itemGroup;
            audioEngine.playSFX('hover');
          }
          document.body.style.cursor = 'pointer';
          const screenPos = toScreenPosition(itemGroup.position);
          callbacksRef.current.onHoverOrbitItem({
            id: hitId,
            emoji: itemGroup.userData.emoji,
            label: itemGroup.userData.label,
            coords: screenPos,
          });
          return;
        }
      }

      hoveredItemRef.current = null;
      document.body.style.cursor = 'default';
      callbacksRef.current.onHoverOrbitItem(null);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (roam.active) {
        roam.dragging = false;
        return;
      }
      isDraggingRef.current = false;
      const moveDist = Math.hypot(
        e.clientX - pointerDownPosRef.current.x,
        e.clientY - pointerDownPosRef.current.y
      );
      if (moveDist > 6) return;

      updateMouseCoords(e);
      if (!cameraRef.current) return;
      raycaster.setFromCamera(mouse, cameraRef.current);

      // Welcome-text tap: particle burst + shockwave + welcome callback
      if (textColliderRef.current) {
        const textHits = raycaster.intersectObject(textColliderRef.current, false);
        if (textHits.length > 0) {
          const hitP = textHits[0].point.clone();
          spawn3DShockwave(hitP, 0x4da6ff);
          audioEngine.playSFX('tap');
          // Tap cycles to the next carousel message
          textIndexRef.current = (textIndexRef.current + 1) % particleTextsRef.current.length;
          setTextMessage(particleTextsRef.current[textIndexRef.current]);
          callbacksRef.current.onWelcomeInteract?.();
          return;
        }
      }

      const orbitColliders = orbitingItemsRef.current
        .map((g) => g.userData.collider)
        .filter((c): c is THREE.Object3D => !!c);
      const characterHitMeshes: THREE.Object3D[] = [];
      if (characterPivotRef.current) {
        characterPivotRef.current.traverse((c) => {
          if ((c as THREE.Mesh).isMesh && c.visible) {
            characterHitMeshes.push(c);
          }
        });
      }

      const intersects = raycaster.intersectObjects([...orbitColliders, ...characterHitMeshes], true);

      if (intersects.length > 0) {
        const hit = intersects[0];
        const hitPos = hit.point;

        // Check if orbit module collider was hit
        let hitId: OrbitModuleId | null = null;
        let itemGroup: THREE.Group | undefined;
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (cur.userData?.orbitId) {
            hitId = cur.userData.orbitId as OrbitModuleId;
            itemGroup = orbitingItemsRef.current.find((g) => g.userData.id === hitId);
            break;
          }
          cur = cur.parent;
        }

        if (itemGroup && hitId) {
          // Trigger high-impact 3D expanding shockwave ring at exact intersection point
          const ripplePos = hitPos.clone();
          spawn3DShockwave(ripplePos, currentPersona.orbitColor || 0x38bdf8);
          elasticPunchItem(itemGroup);
          audioEngine.playSFX('tap');
          activeOrbitTargetRef.current = itemGroup;
          callbacksRef.current.onSelectOrbitItem(hitId);
        } else if (characterPivotRef.current) {
          // Character model or center stage tapped
          const impactPos = hitPos ? hitPos.clone() : new THREE.Vector3(0, 0.13, 0);
          spawn3DShockwave(impactPos, currentPersona.orbitColor || 0x38bdf8);
          if (externalModelRef.current) {
            elasticPunchItem(externalModelRef.current);
          }
          characterJumpVelocityRef.current = 0.082;
          audioEngine.playSFX('dressup');
        }
      }
    };

    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const w = containerRef.current.clientWidth || window.innerWidth;
      const h = containerRef.current.clientHeight || window.innerHeight;
      cameraRef.current.aspect = w / h;
      // While roaming the follow camera owns the transform; resetting to the
      // stage framing here (mobile URL-bar resize, rotation) would yank the
      // view back to the pedestal mid-walk.
      if (!roam.active) applyStageFraming(cameraRef.current, w / h);
      orbitWorldRef.current?.scale.setScalar(orbitScaleFor(w / h));
      applyTextFit();
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleRoamKeyDown);
    window.addEventListener('keyup', handleRoamKeyUp);

    // -------------------------------------------------------------------------
    // Animation Loop
    // -------------------------------------------------------------------------
    const clock = new THREE.Clock();
    let animId: number;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      // Update orbit controls damping (skip while the visitor is driving)
      if (controlsRef.current?.enabled) controlsRef.current.update();

      // ---- Roam mode: third-person control of the visitor avatar -------------
      if (roam.active) {
        // The input frame hangs off the camera yaw, not the body: W always means
        // "away from the lens" regardless of which way the avatar is facing.
        const fwd = new THREE.Vector3(Math.sin(roam.camYaw), 0, Math.cos(roam.camYaw));
        const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
        const move = new THREE.Vector3();
        const keys = roam.keys;
        if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(fwd);
        if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(fwd);
        if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(right);
        if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(right);
        // Virtual stick (touch): push up walks forward, sideways strafes.
        const stick = roamStickRef.current;
        if (Math.hypot(stick.x, stick.y) > 0.08) {
          move.addScaledVector(fwd, stick.y);
          move.addScaledVector(right, stick.x);
        }

        if (move.lengthSq() > 1e-4) {
          // Partial stick deflection is a slow walk; keys always hit full speed.
          const throttle = Math.min(1, move.length());
          move.normalize();
          visitorGroup.position.addScaledVector(move, 2.15 * throttle * delta);
          roam.yaw = Math.atan2(move.x, move.z);
          if (visitor.walk && visitor.idle && !visitor.walk.isRunning()) {
            visitor.idle.fadeOut(0.16);
            visitor.walk.reset().fadeIn(0.16).play();
          }
        } else if (visitor.idle && visitor.walk && !visitor.idle.isRunning()) {
          visitor.walk.fadeOut(0.16);
          visitor.idle.reset().fadeIn(0.16).play();
        }

        // Jump arc: gravity pulls the hop back to the floor, landing sets a
        // short squash pulse. Stretch scales with vertical speed, and the body
        // tilts nose-up on the way up and nose-down on the way down.
        if (!roam.onGround) {
          roam.vy -= 13.5 * delta;
          roam.y += roam.vy * delta;
          if (roam.y <= 0) {
            roam.y = 0;
            roam.vy = 0;
            roam.onGround = true;
            roam.landPulse = 1;
          }
        }
        visitorGroup.position.y = roam.y;
        roam.landPulse *= Math.exp(-delta * 9);
        const stretch = roam.onGround ? 0 : Math.min(Math.abs(roam.vy) * 0.035, 0.14);
        const squashY = 1 + stretch - roam.landPulse * 0.2;
        const squashXZ = 1 - stretch * 0.45 + roam.landPulse * 0.1;
        visitorGroup.scale.set(squashXZ, squashY, squashXZ);
        const targetPitch = roam.onGround ? 0 : Math.max(-0.2, Math.min(0.2, -roam.vy * 0.045));
        visitorGroup.rotation.x += (targetPitch - visitorGroup.rotation.x) * Math.min(1, delta * 12);

        // Stay on the stage and never walk through a clickable orbiter.
        const rr = Math.hypot(visitorGroup.position.x, visitorGroup.position.z);
        if (rr > 8.4) {
          visitorGroup.position.x *= 8.4 / rr;
          visitorGroup.position.z *= 8.4 / rr;
        }
        for (const g of orbitingItemsRef.current) {
          if (!g.userData?.id) continue;
          const dx = visitorGroup.position.x - g.position.x;
          const dz = visitorGroup.position.z - g.position.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.62 && d > 1e-4) {
            visitorGroup.position.x = g.position.x + (dx / d) * 0.62;
            visitorGroup.position.z = g.position.z + (dz / d) * 0.62;
          }
        }

        // The knight and the mage give the avatar room: they step aside rather
        // than standing in the lens or walking through the corgi.
        for (const w of wanderersRef.current) {
          const dx = w.group.position.x - visitorGroup.position.x;
          const dz = w.group.position.z - visitorGroup.position.z;
          const d = Math.hypot(dx, dz);
          if (d < 3.0) {
            const nx = d > 1e-4 ? dx / d : 1;
            const nz = d > 1e-4 ? dz / d : 0;
            const step = Math.min((3.0 - d) * delta * 2.2, 0.12);
            w.group.position.x += nx * step;
            w.group.position.z += nz * step;
          }
        }

        let dy = roam.yaw - visitorGroup.rotation.y;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        visitorGroup.rotation.y += dy * Math.min(1, delta * 10);

        // The head leads the turn, like a dog on a leash looking into the corner
        // before the body follows; it recentres once the input stops.
        if (visitor.head) {
          const lead = Math.max(-0.55, Math.min(0.55, dy * 1.6));
          const headTarget = move.lengthSq() > 1e-4 ? lead : 0;
          visitor.head.rotation.y += (headTarget - visitor.head.rotation.y) * Math.min(1, delta * 9);
        }

        // Camera trails behind the avatar's shoulders and eases in. Portrait
        // phones are narrow: pull back and up so the corgi and some of the
        // stage still fit between the stick and the jump button.
        // Recentre only while walking forward: strafing or backing up keeps the
        // camera put, which is what lets you see the avatar turn and face you.
        if (move.lengthSq() > 1e-4 && move.dot(fwd) > 0.55) {
          let dcy = roam.yaw - roam.camYaw;
          while (dcy > Math.PI) dcy -= Math.PI * 2;
          while (dcy < -Math.PI) dcy += Math.PI * 2;
          roam.camYaw += dcy * Math.min(1, delta * 1.6);
        }
        const back = new THREE.Vector3(Math.sin(roam.camYaw), 0, Math.cos(roam.camYaw));
        const portraitChase = camera.aspect < STAGE_PORTRAIT_ASPECT;
        const chaseDist = portraitChase ? 5.1 : 3.95;
        const chaseHeight = portraitChase ? 2.35 : 1.86;
        const desired = new THREE.Vector3(
          visitorGroup.position.x - back.x * chaseDist,
          chaseHeight + roam.y * 0.35,
          visitorGroup.position.z - back.z * chaseDist
        );
        // Keep the lens out of the knight, the mage and the orbiting entries:
        // without this the follow cam ends up inside a model and fills the
        // screen with a shoulder plate.
        // An armoured knight is roughly 1.6 units wide: anything closer than
        // that fills the lens, so the follow cam shoulders its way outward and
        // lifts a little instead of clipping through.
        for (const g of orbitingItemsRef.current) {
          if (!g.userData?.id) continue;
          const dx = desired.x - g.position.x;
          const dz = desired.z - g.position.z;
          const bd = Math.hypot(dx, dz);
          if (bd < 1.3 && bd > 1e-4) {
            desired.x = g.position.x + (dx / bd) * 1.3;
            desired.z = g.position.z + (dz / bd) * 1.3;
          }
        }
        for (const w of wanderersRef.current) {
          const dx = desired.x - w.group.position.x;
          const dz = desired.z - w.group.position.z;
          if (Math.hypot(dx, dz) < 2.4) desired.y += 1.15;
        }
        if (roam.snapCam) {
          camera.position.copy(desired);
          roam.snapCam = false;
        } else {
          camera.position.lerp(desired, 1 - Math.exp(-delta * 3.1));
        }
        camera.lookAt(visitorGroup.position.x, 0.5 + roam.y * 0.6, visitorGroup.position.z);

        // A knight standing inside the lens ruins the shot; while roaming the
        // two background characters drop out when they get too close and return
        // once the camera has moved on.
        for (const w of wanderersRef.current) {
          const cd = Math.hypot(
            w.group.position.x - camera.position.x,
            w.group.position.z - camera.position.z
          );
          w.group.visible = cd > 2.6;
        }
      }
      if (visitor.mixer) visitor.mixer.update(delta);

      // Name tags follow their models; keep them hidden while roaming.
      if (roam.active) {
        (['about', 'projects', 'hobbies', 'contact'] as const).forEach((id) => {
          const chip = chipRefs.current[id];
          if (chip) chip.style.opacity = '0';
        });
      }
      if (bubbleRef.current) {
        const bp = new THREE.Vector3(
          visitorGroup.position.x,
          1.02,
          visitorGroup.position.z
        ).project(camera);
        const bw = containerRef.current?.clientWidth ?? 0;
        const bh = containerRef.current?.clientHeight ?? 0;
        if (roam.active || roam.seen || bp.z >= 1 || bw <= 0) {
          bubbleRef.current.style.opacity = '0';
        } else if (bw < 560) {
          // On a phone the corgi sits off to the side of a tall stage, so a
          // projected tag lands on the protagonist. Pin the greeting under the
          // header instead, full width of the safe area.
          bubbleRef.current.style.transform = `translate(-50%, 0) translate(${(bw / 2).toFixed(1)}px, 136px)`;
          bubbleRef.current.style.opacity = '1';
        } else {
          const bx = Math.min(Math.max((bp.x * 0.5 + 0.5) * bw, 110), bw - 110);
          const by = Math.min(Math.max((-bp.y * 0.5 + 0.5) * bh - 26, 90), bh - 120);
          bubbleRef.current.style.transform = `translate(-50%,-100%) translate(${bx.toFixed(1)}px, ${by.toFixed(1)}px)`;
          bubbleRef.current.style.opacity = '1';
        }
      }

      // Update Skeletal Animations (Character)
      if (mixerRef.current) {
        mixerRef.current.update(delta);
      }

      // Update wandering blocky characters (idle ↔ walk along their path)
      updateWanderers(delta);

      // Decorative animals: ground roamers + airborne fliers
      updateAnimals(delta);

      // Smooth rotation dampening
      currentRotationYRef.current += (targetRotationYRef.current - currentRotationYRef.current) * 0.11;
      const rot = currentRotationYRef.current;
      if (characterPivotRef.current) {
        characterPivotRef.current.rotation.y = rot;

        if (characterJumpOffsetRef.current > 0 || characterJumpVelocityRef.current !== 0) {
          characterJumpOffsetRef.current += characterJumpVelocityRef.current;
          characterJumpVelocityRef.current -= 0.0065;
          if (characterJumpOffsetRef.current <= 0) {
            characterJumpOffsetRef.current = 0;
            characterJumpVelocityRef.current = 0;
          }
        }
        // Subtle floating bobbing
        characterPivotRef.current.position.y =
          0.13 + Math.sin(elapsed * 2.2) * 0.022 + characterJumpOffsetRef.current;
      }

      // Dynamic Environmental Rim & Contour Lighting micro-adjustment on model rotation
      const lights = lightsRef.current;
      if (lights.rimLight) {
        // High-angle silhouette rim light dynamically sweeps to catch hair & shoulder contours
        const rimAngle = -rot * 0.65 + Math.PI * 0.82;
        const rimDist = 5.2;
        lights.rimLight.position.set(
          Math.sin(rimAngle) * rimDist,
          4.5 + Math.sin(rot * 0.75) * 0.45,
          Math.cos(rimAngle) * rimDist
        );
      }

      if (lights.themeRimLight) {
        // Theme-colored soft volumetric point light follows opposite side at shoulder height
        const themeAngle = -rot * 0.82 - Math.PI * 0.65;
        const themeDist = 3.3;
        lights.themeRimLight.position.set(
          Math.sin(themeAngle) * themeDist,
          2.0 + Math.cos(rot * 0.5) * 0.35,
          Math.cos(themeAngle) * themeDist
        );
      }

      if (lights.backHighlightLight) {
        // Crisp hair and shoulder edge glint
        const backAngle = -rot * 0.38 + Math.PI * 1.18;
        lights.backHighlightLight.position.set(
          Math.sin(backAngle) * 4.6,
          5.0,
          Math.cos(backAngle) * 4.6
        );
      }

      if (lights.fillLight) {
        // Soft front-fill balance
        const fillAngle = -rot * 0.22 - Math.PI * 0.28;
        lights.fillLight.position.set(
          Math.sin(fillAngle) * 4.4,
          3.6,
          Math.cos(fillAngle) * 4.4
        );
      }

      // Orbiting items
      if (orbitWorldRef.current) {
      const target = orbitScaleFor(camera.aspect);
      if (Math.abs(orbitWorldRef.current.scale.x - target) > 0.001) {
        orbitWorldRef.current.scale.setScalar(target);
      }
    }
    const orbitSpeedMultiplier = hoveredItemRef.current ? 0.25 : 1.0;
      // Torso of the protagonist in screen space: name tags step aside for it.
      charScreen.set(0, 1.05, 0).project(camera);
      orbitingItemsRef.current.forEach((group, idx) => {
        const meta = group.userData;
        meta.angle += meta.speed * delta * orbitSpeedMultiplier;
        const x = Math.cos(meta.angle) * meta.radius;
        const z = Math.sin(meta.angle) * meta.radius;
        const bobY = meta.baseY + Math.sin(elapsed * 2.6 + idx * 1.5) * 0.055;
        group.position.set(x, bobY, z);

        // Static affordance: each clickable entry carries a small floating name
        // tag. Bloom / trail effects are wiped out by this bright stage, and an
        // outline ring flattened the models' silhouettes, so the cue is a plain
        // UI chip that stays visible without touching the model.
        if (meta.id) {
          const chip = chipRefs.current[meta.id as OrbitModuleId];
          if (chip && roam.active) {
            chip.style.opacity = '0';
          } else if (chip) {
            charVec.copy(charScreen);
            const worldScale = orbitScaleFor(camera.aspect);
            // Anchor on the model's real top: several of these groups carry the
            // mesh well below their origin, so projecting the pivot left the tag
            // hovering in empty space. The box is measured once, after load.
            if (meta.chipTop === undefined && elapsed > 3.5) {
              meta.chipTop = measureEntryTop(group);
            }
            const topY =
              bobY + (((meta.chipTop as number) ?? 0.4) + 0.08) * ((meta.hoverScale as number) || 1);
            chipVec.set(x * worldScale, topY * worldScale, z * worldScale).project(camera);
            const w = containerRef.current?.clientWidth ?? 0;
            const h = containerRef.current?.clientHeight ?? 0;
            if (chipVec.z < 1 && w > 0) {
              const rawX = (chipVec.x * 0.5 + 0.5) * w;
              const rawY = (-chipVec.y * 0.5 + 0.5) * h;
              // A tag over the protagonist's face reads as a glitch: instead of
              // hiding it (which left only two of the four visible most of the
              // time), lift it clear of the head so every entry keeps its label.
              const charX = (charVec.x * 0.5 + 0.5) * w;
              const charY = (-charVec.y * 0.5 + 0.5) * h;
              const overCharacter =
                Math.abs(rawX - charX) < h * 0.11 && Math.abs(rawY - charY) < h * 0.24;
              const onScreen = rawX > 18 && rawX < w - 18;
              const sx = Math.min(Math.max(rawX, 40), w - 40);
              const sy = overCharacter ? charY - h * 0.29 : rawY - 26;
              chip.style.transform = `translate(-50%,-100%) translate(${sx.toFixed(1)}px, ${Math.max(sy, 78).toFixed(1)}px)`;
              chip.style.opacity = hoveredItemRef.current === group || !onScreen ? '0' : '1';
            } else {
              chip.style.opacity = '0';
            }
          }
        }

        // Clickable entries swell slightly under the pointer. A ring around the
        // model changed its silhouette and read as clutter, so the affordance
        // only shows up on hover; the collider is counter-scaled to keep the hit
        // area constant and avoid hover flicker at the edge.
        if (meta.id) {
          const target = hoveredItemRef.current === group ? 1.12 : 1;
          const prev = (meta.hoverScale as number) ?? 1;
          const next = prev + (target - prev) * Math.min(1, delta * 10);
          if (Math.abs(next - prev) > 0.0005) {
            meta.hoverScale = next;
            group.scale.setScalar(next);
            const col = meta.collider as THREE.Mesh | undefined;
            if (col) col.scale.setScalar(1 / next);
          }

        }

        if (meta.orientToTangent) {
          const tangentAngle = -meta.angle;
          group.rotation.y = tangentAngle;
          group.rotation.z = Math.sin(elapsed * 2.2) * 0.12;
        } else if (meta.id === 'hobbies') {
          group.rotation.y = -meta.angle + Math.PI * 0.25;
        } else {
          group.rotation.y += delta * 0.65;
        }
      });

      // Track beads
      orbitRingsRef.current.forEach((obj) => {
        if (obj.userData?.radius) {
          obj.userData.angle += obj.userData.speed * delta;
          obj.position.set(
            Math.cos(obj.userData.angle) * obj.userData.radius,
            -0.07,            Math.sin(obj.userData.angle) * obj.userData.radius
          );
        }
      });

      // Ambient particle field: slow collective spin + per-particle bob
      const ap = ambientParticlesRef.current;
      if (ap.group && ap.mat) {
        ap.group.rotation.y += delta * 0.03;
        const posAttr = (ap.group.children[0] as THREE.Points)?.geometry.getAttribute('position');
        if (posAttr) {
          const speeds = ap.group.children[0].userData.speeds as Float32Array;
          const radii = ap.group.children[0].userData.radii as Float32Array;
          const count = speeds?.length ?? 0;
          const arr = posAttr.array as Float32Array;
          for (let i = 0; i < count; i++) {
            const angle = Math.atan2(arr[i * 3 + 2], arr[i * 3]);
            const nextAngle = angle + speeds[i] * delta;
            arr[i * 3] = Math.cos(nextAngle) * radii[i];
            arr[i * 3 + 2] = Math.sin(nextAngle) * radii[i];
            arr[i * 3 + 1] += Math.sin(elapsed * 1.4 + i) * 0.0004;
          }
          posAttr.needsUpdate = true;
        }
        ap.mat.color.set(currentPersona.orbitColor || 0x5ba8ff);
      }

      // Drone-swarm welcome text: gentle float, slow spin, breathing opacity
      if (textGroupRef.current && textPointsRef.current) {
        const tg = textGroupRef.current;
        tg.position.y = 2.7 + Math.sin(elapsed * 0.5) * 0.12;
        tg.rotation.y = Math.sin(elapsed * 0.22) * 0.18;
        const tm = textPointsRef.current.material as THREE.PointsMaterial;
        tm.opacity = 0.75 + Math.sin(elapsed * 0.9) * 0.2;
        // Hover: swell the constellation for an interactive feel
        const targetSize = textHoverRef.current ? 0.105 : 0.07;
        tm.size += (targetSize - tm.size) * Math.min(1, delta * 8);
        // Lerp each particle toward its target position (drone re-formation)
        if (textTargetPosRef.current) {
          const posAttr = textPointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          const tgt = textTargetPosRef.current;
          const k = Math.min(1, delta * 5);
          for (let i = 0; i < MAX_TEXT_PARTICLES; i++) {
            arr[i * 3] += (tgt[i * 3] - arr[i * 3]) * k;
            arr[i * 3 + 1] += (tgt[i * 3 + 1] - arr[i * 3 + 1]) * k;
            arr[i * 3 + 2] += (tgt[i * 3 + 2] - arr[i * 3 + 2]) * k;
          }
          posAttr.needsUpdate = true;
        }
      }

      // Update Expanding 3D Shockwave Rings (Translucent & Dissipating at Exact Hit Coordinate)
      for (let i = shockwavesRef.current.length - 1; i >= 0; i--) {
        const sw = shockwavesRef.current[i];
        sw.age += delta / sw.duration;
        if (sw.age >= 1.0) {
          scene.remove(sw.group);
          sw.primaryRing.geometry.dispose();
          (sw.primaryRing.material as THREE.Material).dispose();
          sw.glowRing.geometry.dispose();
          (sw.glowRing.material as THREE.Material).dispose();
          sw.sparkles.forEach((s) => {
            s.geometry.dispose();
            (s.material as THREE.Material).dispose();
          });
          shockwavesRef.current.splice(i, 1);
          continue;
        }

        // Fast ease-out cubic for punchy impact
        const t = sw.age;
        const ease = 1 - Math.pow(1 - t, 3);
        const currentScale = 0.15 + ease * sw.maxScale;
        sw.primaryRing.scale.set(currentScale, currentScale, currentScale);
        sw.glowRing.scale.set(currentScale * 0.88, currentScale * 0.88, currentScale * 0.88);

        const fade = Math.max(0, 1 - t);
        (sw.primaryRing.material as THREE.MeshBasicMaterial).opacity = fade * 0.92;
        (sw.glowRing.material as THREE.MeshBasicMaterial).opacity = fade * 0.68;

        sw.sparkles.forEach((spark) => {
          spark.position.x += spark.userData.vx * delta;
          spark.position.z += spark.userData.vz * delta;
          spark.position.y += spark.userData.vy * delta;
          spark.rotation.x += 0.18;
          spark.rotation.y += 0.18;
          (spark.material as THREE.MeshBasicMaterial).opacity = fade * 0.95;
          spark.scale.setScalar(Math.max(0.08, fade));
        });
      }

      // Update Elastic Item Punches (Hit Impact Bounce)
      for (let i = punchedItemsRef.current.length - 1; i >= 0; i--) {
        const p = punchedItemsRef.current[i];
        p.timer += delta;
        if (p.timer >= p.duration) {
          p.group.scale.copy(p.baseScale);
          punchedItemsRef.current.splice(i, 1);
        } else {
          const t = p.timer / p.duration;
          // Spring overshoot oscillation
          const bounce = Math.sin(t * Math.PI * 2.5) * Math.exp(-t * 5.5) * 0.22;
          const factor = 1 + bounce;
          p.group.scale.set(p.baseScale.x * factor, p.baseScale.y * factor, p.baseScale.z * factor);
        }
      }

      // Floating Badge positioning
      if (activeOrbitTargetRef.current) {
        const screenPos = toScreenPosition(activeOrbitTargetRef.current.position);
        callbacksRef.current.onUpdateBadgeCoords(screenPos);
      } else {
        callbacksRef.current.onUpdateBadgeCoords(null);
      }

      // Dressup Particles
      const particles = dressupParticlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.position.x += p.userData.vx;
        p.position.y += p.userData.vy;
        p.position.z += p.userData.vz;
        p.rotation.x += 0.08;
        p.rotation.y += 0.08;
        p.userData.life -= delta * 1.6;
        (p.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.userData.life);
        if (p.userData.life <= 0) {
          scene.remove(p);
          particles.splice(i, 1);
        }
      }

      renderer.render(scene, camera);

      // Lightweight perf survey: log draw calls & triangle count every 120
      // frames (roughly every 2 s at 60 fps) after the first 300 frames, so
      // scene additions can be sanity-checked without a profiler.
      perfFrameRef.current++;
      if (perfFrameRef.current === 300 || perfFrameRef.current % 120 === 0) {
        if (import.meta.env.DEV) {
          const info = renderer.info.render;
          console.info(
            `[perf] frame=${perfFrameRef.current} drawCalls=${info.calls} triangles=${info.triangles}`
          );
        }
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      for (const a of animalsRef.current) {
        scene.remove(a.group);
        a.mixer.stopAllAction();
      }
      animalsRef.current = [];
      if (controlsRef.current) {
        controlsRef.current.dispose();
        controlsRef.current = null;
      }
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('webglcontextlost', handleContextLost);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleRoamKeyDown);
      window.removeEventListener('keyup', handleRoamKeyUp);
      document.body.classList.remove('roaming');
      renderer.dispose();
      if (container.contains(domEl)) {
        container.removeChild(domEl);
      }
    };
    // One-shot scene construction: props read inside are captured at mount time
    // and are updated by their own effects; adding them here would rebuild the
    // entire WebGL stage on every persona/theme change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update theme lighting, pedestal & rings
  useEffect(() => {
    const isDark = themeMode === 'dark';
    const lights = lightsRef.current;

    if (lights.hemiLight) {
      if (isDark) {
        lights.hemiLight.color.setHex(0x475569);
        lights.hemiLight.groundColor.setHex(0x0f172a);
        lights.hemiLight.intensity = 0.7;
      } else {
        lights.hemiLight.color.setHex(0xffffff);
        lights.hemiLight.groundColor.setHex(0xdfe4ea);
        lights.hemiLight.intensity = 0.98;
      }
    }

    if (lights.dirLight) {
      if (isDark) {
        lights.dirLight.color.setHex(0xcfd8dc);
        lights.dirLight.intensity = 0.68;
      } else {
        lights.dirLight.color.setHex(0xfff8f0);
        lights.dirLight.intensity = 0.92;
      }
    }

    if (lights.rimLight) {
      if (isDark) {
        lights.rimLight.color.setHex(currentPersona.orbitColor);
        lights.rimLight.intensity = 1.35;
      } else {
        lights.rimLight.color.setHex(currentPersona.orbitColor);
        lights.rimLight.intensity = 0.95;
      }
    }

    if (lights.themeRimLight) {
      lights.themeRimLight.color.setHex(currentPersona.orbitColor);
      lights.themeRimLight.intensity = isDark ? 2.4 : 1.7;
    }

    if (lights.backHighlightLight) {
      lights.backHighlightLight.color.setHex(isDark ? 0xffffff : 0xfffaed);
      lights.backHighlightLight.intensity = isDark ? 0.9 : 0.72;
    }

    const pedestal = pedestalMeshesRef.current;
    if (pedestal.pedestalMat) {
      pedestal.pedestalMat.color.setHex(isDark ? 0x182234 : 0xf8fafc);
      pedestal.pedestalMat.roughness = isDark ? 0.45 : 0.28;
    }
    if (pedestal.grooveMat) {
      pedestal.grooveMat.color.setHex(isDark ? 0x223048 : 0xdce3ef);
    }
    if (pedestal.seamMat) {
      pedestal.seamMat.color.setHex(currentPersona.orbitColor);
      pedestal.seamMat.opacity = isDark ? 0.95 : 0.78;
    }
    if (pedestal.contactShadowMat) {
      pedestal.contactShadowMat.opacity = isDark ? 0.85 : 0.76;
    }

    orbitRingsRef.current.forEach((obj, idx) => {
      if (obj instanceof THREE.Mesh && obj.geometry instanceof THREE.RingGeometry) {
        (obj.material as THREE.MeshBasicMaterial).color.setHex(
          isDark ? currentPersona.orbitColor : 0xffffff
        );
        (obj.material as THREE.MeshBasicMaterial).opacity = isDark ? 0.65 : idx === 1 ? 0.75 : 0.5;
      }
    });
  }, [themeMode, currentPersona]);

  // Sync Persona colors & jump hop on persona change
  useEffect(() => {
    if (pedestalMeshesRef.current.seamMat) {
      pedestalMeshesRef.current.seamMat.color.setHex(currentPersona.orbitColor);
    }

    // Play persona hop / wave action if available
    targetRotationYRef.current += Math.PI * 2;
    characterJumpVelocityRef.current = 0.088;
    spawnDressupBurst(currentPersona.orbitColor);

    // If active model has a wave / dance action, trigger it
    if (currentActionsRef.current['Wave']) {
      const waveAction = currentActionsRef.current['Wave'];
      waveAction.reset().fadeIn(0.2).play();
      setTimeout(() => {
        waveAction.fadeOut(0.3);
      }, 1800);
    } else if (currentActionsRef.current['Dance']) {
      const danceAction = currentActionsRef.current['Dance'];
      danceAction.reset().fadeIn(0.2).play();
      setTimeout(() => {
        danceAction.fadeOut(0.4);
      }, 2000);
    }
  }, [currentPersona, accessories, hairColor]);

  // Load Model Preset GLB（5 个手办主角团，静态模型 + 待机浮动）
  useEffect(() => {
    // Candidate URLs and Model Meta resolution
    const preset = MODEL_PRESETS.find((p) => p.id === activeModelId) || MODEL_PRESETS[0];
    const modelDisplayName = pick(preset.name, preset.nameEn || preset.name, preset.nameEs, preset.nameDe, preset.nameFr, preset.nameAr);
    const candidateUrls = getModelCandidateUrls(preset.path);

    callbacksRef.current.onModelLoadedMessage?.(pick(`正在载入 3D 模型【${modelDisplayName}】...`, `Loading 3D model [${modelDisplayName}]...`, `Cargando el modelo 3D [${modelDisplayName}]...`, `3D-Modell wird geladen [${modelDisplayName}]...`, `Chargement du modèle 3D [${modelDisplayName}]...`, `جارٍ تحميل النموذج ثلاثي الأبعاد [${modelDisplayName}]...`));

    let isCancelled = false;
    const loader = new GLTFLoader();
    
    // Draco 解码器本地分发（public/draco/，随 three r160 附带），
    // 避免运行时依赖 gstatic CDN——5 个主角模型均为 Draco 编码，解码器是硬依赖
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('draco/');
    loader.setDRACOLoader(dracoLoader);

    const tryLoadCandidate = (index: number) => {
      if (isCancelled) return;
      if (index >= candidateUrls.length) {
        console.error('All model candidate URLs failed to load:', candidateUrls);
        // A persona switch keeps the outgoing model, so a toast is enough. On
        // the very first load there is nothing on the pedestal — a 2.8s toast
        // would hide the real problem, so escalate to a persistent fallback.
        if (externalModelRef.current) {
          callbacksRef.current.onModelLoadedMessage?.(pick(`载入【${modelDisplayName}】失败，已保留当前角色`, `Failed to load [${modelDisplayName}], keeping current`, `No se pudo cargar [${modelDisplayName}]; se mantiene el personaje actual`, `[${modelDisplayName}] konnte nicht geladen werden, aktuelles Modell bleibt`, `Échec du chargement de [${modelDisplayName}], le personnage actuel est conservé`, `تعذّر تحميل [${modelDisplayName}]، وتم الاحتفاظ بالشخصية الحالية`));
        } else {
          callbacksRef.current.onFatalError?.('assets');
        }
        // Mark arrival anyway so the loading screen can never be stuck behind a
        // broken character asset (the release fallback also waits on it).
        reportModelArrived(preset.path);
        return;
      }

      const targetUrl = candidateUrls[index];
      loader.load(
        targetUrl,
        (gltf) => {
          if (isCancelled || !characterPivotRef.current) return;
          // Keep the outgoing character on stage during the switch; fade it out
          // only once the new one is ready (cross-fade, no empty pedestal gap).
          const outgoing = externalModelRef.current;
          if (mixerRef.current) {
            mixerRef.current.stopAllAction();
            mixerRef.current = null;
          }
          currentActionsRef.current = {};

          // Prefer the warm-decoded scene when available (instant switch); the
          // cache entry was already polished + calibrated by prepareCharacterScene.
          let modelScene: THREE.Group;
          const cached = characterSceneCacheRef.current.get(preset.path);
          if (cached) {
            modelScene = cached;
          } else {
            modelScene = gltf.scene;
            prepareCharacterScene(modelScene);
            // P0: cache the protagonist too. Warm skips the current character,
            // so without this every switch back to the default avatar would
            // re-parse Draco on the main thread (~2.4s measured long task).
            characterSceneCacheRef.current.set(preset.path, modelScene);
            gpuPreWarmScene(preset.path, modelScene);
          }
          externalModelRef.current = modelScene;

          // Bone Armature Animations (Idle, Wave, Dance)
          if (gltf.animations && gltf.animations.length > 0 && !cached) {
            const mixer = new THREE.AnimationMixer(modelScene);
            mixerRef.current = mixer;

            gltf.animations.forEach((clip) => {
              currentActionsRef.current[clip.name] = mixer.clipAction(clip);
            });

            // Play default Idle or first animation
            const idleAction =
              currentActionsRef.current['Idle'] ||
              currentActionsRef.current['idle'] ||
              mixer.clipAction(gltf.animations[0]);
            idleAction.play();
          }

          // Entrance animation: pick one of 5 arrival motions at random.
          // Reset to the calibrated pedestal pose first so entrance tweens
          // never accumulate on a reused (warmed) scene.
          const cal = (modelScene.userData.pedestal as
            | { scale: number; x: number; y: number; z: number }
            | undefined);
          if (cal) {
            modelScene.scale.setScalar(cal.scale);
            modelScene.position.set(cal.x, cal.y, cal.z);
          }
          const s0 = cal ? cal.scale : modelScene.scale.x;
          const y0 = cal ? cal.y : modelScene.position.y;
          const pickEntrance =
            entranceAnimations[Math.floor(Math.random() * entranceAnimations.length)];

          // P0: re-parent first, animate one frame later. The add triggers the
          // synchronous geometry/texture upload to the GPU; if the entrance
          // tween starts on that same frame, the upload + tween + old-model
          // fade collapse into a single >100ms hitch. Waiting one frame lets
          // the upload settle, then the entrance starts cleanly.
          characterPivotRef.current.add(modelScene);
          const startEntrance = () => {
            if (isCancelled) return;
            mark('stage:character');
            if (!prefersReducedMotion()) pickEntrance(modelScene, s0, y0);
            else mark('stage:entrance-instant');

            // Fade the outgoing model out underneath the fresh entrance.
            if (outgoing && outgoing !== modelScene) {
              const oldScale = outgoing.scale.x;
              gsap.to(outgoing.scale, {
                x: oldScale * 0.88,
                y: oldScale * 0.88,
                z: oldScale * 0.88,
                duration: 0.22,
                ease: 'power2.in',
                onComplete: () => {
                  characterPivotRef.current?.remove(outgoing);
                },
              });
            }
          };
          // Double rAF: the first frame commits the new model to the GPU, the
          // second starts the motion, keeping the two heaviest costs apart.
          requestAnimationFrame(() => {
            requestAnimationFrame(startEntrance);
          });

          audioEngine.playSFX('dressup');
          callbacksRef.current.onModelLoadedMessage?.(pick(`已载入：${modelDisplayName}`, `Loaded: ${modelDisplayName}`, `Cargado: ${modelDisplayName}`, `Geladen: ${modelDisplayName}`, `Chargé : ${modelDisplayName}`, `تم التحميل: ${modelDisplayName}`));
          // Report arrival into the aggregated loader; the loading screen is
          // released once all critical models (character + interactive orbit
          // GLBs) are in, with an 8s fallback timer that never runs ahead of
          // the protagonist.
          reportModelArrived(preset.path);
          // Byte-prefetch + full DRACO warm-decode of the other characters so
          // the next switch is instant. Skipped on saveData / 2G-3G links: that
          // is ~4 MB of GLB the visitor may never switch to.
          if (!shouldSkipPrewarm(getConnectionHint())) {
            prefetchCharacterModels(preset.path);
            warmCharacterCache(preset.path);
          }
        },
        (xhr) => {
          if (xhr.lengthComputable && xhr.total > 0) {
            const raw = Math.round((xhr.loaded / xhr.total) * 100);
            const mapped = Math.min(98, Math.max(28, Math.round(28 + raw * 0.7)));
            callbacksRef.current.onLoadProgress?.(mapped, pick(`正在加载 3D 角色 (${mapped}%)...`, `Loading 3D character (${mapped}%)...`, `Cargando el personaje 3D (${mapped}%)...`, `3D-Figur wird geladen (${mapped}%)...`, `Chargement du personnage 3D (${mapped}%)...`, `جارٍ تحميل الشخصية ثلاثية الأبعاد (${mapped}%)...`));
          } else if (xhr.loaded > 0) {
            const approxTotal = 1.0 * 1024 * 1024;
            const approx = Math.min(95, Math.max(28, Math.round(28 + (xhr.loaded / approxTotal) * 68)));
            callbacksRef.current.onLoadProgress?.(approx, pick(`正在传输 3D 资产数据...`, `Transferring 3D assets...`, `Transfiriendo los recursos 3D...`, `3D-Assets werden übertragen...`, `Transfert des ressources 3D...`, `جارٍ نقل الأصول ثلاثية الأبعاد...`));
          }
        },
        (err) => {
          console.warn(`Failed to load model from candidate ${index + 1}/${candidateUrls.length} (${targetUrl}):`, err);
          if (!isCancelled) {
            tryLoadCandidate(index + 1);
          }
        }
      );
    };

    tryLoadCandidate(0);

    return () => {
      isCancelled = true;
    };
    // Keyed on the selected character only: entrance animations, pick() and the
    // warm-cache helpers are read through refs/closures and must not restart the
    // load (that would re-download the GLB on every language toggle).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModelId]);

  // ---- Touch controls (virtual stick + jump) -------------------------------
  const applyStick = (clientX: number, clientY: number) => {
    const st = stickPointerRef.current;
    let dx = clientX - st.cx;
    let dy = clientY - st.cy;
    const len = Math.hypot(dx, dy);
    if (len > st.max) {
      dx = (dx / len) * st.max;
      dy = (dy / len) * st.max;
    }
    if (stickKnobRef.current) {
      stickKnobRef.current.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    }
    // Screen-up is forward in the third-person chase view.
    roamStickRef.current.x = dx / st.max;
    roamStickRef.current.y = -dy / st.max;
  };

  const releaseStick = () => {
    stickPointerRef.current.id = -1;
    roamStickRef.current.x = 0;
    roamStickRef.current.y = 0;
    if (stickKnobRef.current) stickKnobRef.current.style.transform = 'translate(0px, 0px)';
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerRef.current.id !== -1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    stickPointerRef.current = {
      id: e.pointerId,
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      max: Math.max(24, rect.width * 0.32),
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture is a nicety; plain moves still work */
    }
    applyStick(e.clientX, e.clientY);
    e.preventDefault();
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerRef.current.id !== e.pointerId) return;
    applyStick(e.clientX, e.clientY);
  };

  const handleStickEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerRef.current.id !== e.pointerId) return;
    releaseStick();
  };

  return (
    <>
      <div id="canvas-container" ref={containerRef} aria-label={t('canvas.aria')} />
      {/* Sibling of the canvas mount point: the renderer wipes that node's
          children on init, which would take React-managed tags with it. */}
      <div className="entry-chips" aria-hidden="true">
        {(['about', 'projects', 'hobbies', 'contact'] as const).map((id) => (
          <div
            key={id}
            className="entry-chip"
            ref={(el) => {
              chipRefs.current[id] = el;
            }}
          >
            {t(`dock.module.${id}`)}
          </div>
        ))}
      </div>
      <button
        type="button"
        className="roam-toggle"
        style={
          roamOn
            ? { background: 'rgba(61, 49, 104, 0.92)', color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }
            : undefined
        }
        onClick={() => (roamOn ? roamApiRef.current?.exit() : roamApiRef.current?.enter())}
      >
        <span aria-hidden="true">{roamOn ? '🚪' : '🎮'}</span>
        {roamOn ? t('roam.exit') : t('roam.enter')}
      </button>
      <div className="visitor-bubble" ref={bubbleRef}>
        <b>{t('roam.bubble.title')}</b>
        <span>{t('roam.bubble.body')}</span>
      </div>
      {roamOn && <div className="roam-hint">{t('roam.hint')}</div>}
      {roamOn && <div className="roam-hint-touch">{t('roam.hintTouch')}</div>}
      {roamOn && (
        <div
          className="roam-stick"
          role="group"
          aria-label={t('roam.stick')}
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickEnd}
          onPointerCancel={handleStickEnd}
          onLostPointerCapture={handleStickEnd}
        >
          <div className="roam-stick-knob" ref={stickKnobRef} />
        </div>
      )}
      {roamOn && (
        <button
          type="button"
          className="roam-jump"
          onPointerDown={(e) => {
            e.preventDefault();
            roamJumpRef.current();
          }}
        >
          <span aria-hidden="true">⤒</span>
          {t('roam.jump')}
        </button>
      )}
    </>
  );
};
