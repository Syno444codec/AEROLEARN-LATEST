import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  HelpCircle,
  Layers,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Play,
  Pause,
  Compass,
  Scale,
  BookOpen,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { ENGINE_MODELS } from '../data/curriculum';
import { ENGINE_LAB_VOCABULARY } from '../data/extraEngineModels';
import { useFeedback } from '../lib/feedbackSystem';
import {
  buildEngineProcessVisuals,
  createAcousticLinerTexture,
  createEngineCowlTexture,
  createInconelExhaustTexture,
  createSpinnerSwirlTexture,
  createSweptFanBladeGeometry,
  ENGINE_PROCESS_SPECS,
  RepairEngineType,
} from '../lib/repairBayScene';
import { EngineCategory, EngineComponentSpec, EngineModelSpec } from '../types/aerolearn';

function categoryToProcessType(cat: EngineCategory): RepairEngineType {
  if (cat === 'Turbojet Engine') return 'turbojet';
  if (cat === 'Turboprop Engine') return 'turboprop';
  if (cat === 'Turboshaft Engine') return 'turboshaft';
  if (cat === 'Piston Aircraft Engine') return 'piston';
  return 'turbofan';
}

interface EngineLabViewProps {
  bookmarkedComponents: string[];
  onToggleBookmarkComponent: (compId: string) => void;
  onAwardLabXp?: (label: string) => void;
}

const CATEGORIES: ('All' | EngineCategory)[] = [
  'All',
  'Turbofan Engine',
  'Turbojet Engine',
  'Turboprop Engine',
  'Turboshaft Engine',
  'Piston Aircraft Engine',
];

const _vec3 = new THREE.Vector3();

function buildProceduralComponentMesh(
  comp: EngineComponentSpec,
  engine: EngineModelSpec,
  sectionCut: boolean
): THREE.Group {
  const group = new THREE.Group();
  group.name = comp.id;
  group.userData.componentId = comp.id;

  const brushedMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color(comp.colorHex),
    metalness: 0.88,
    roughness: 0.24,
  });

  const darkAlloy = new THREE.MeshStandardMaterial({
    color: 0x1a222d,
    metalness: 0.84,
    roughness: 0.36,
  });

  const warmCombustor = new THREE.MeshStandardMaterial({
    color: 0x9a5b38,
    emissive: 0x451a03,
    emissiveIntensity: 0.26,
    metalness: 0.68,
    roughness: 0.38,
  });

  const casingMat = new THREE.MeshStandardMaterial({
    map: createEngineCowlTexture(4),
    metalness: 0.72,
    roughness: 0.36,
    side: THREE.DoubleSide,
  });

  const phiLength = sectionCut ? Math.PI * 1.15 : Math.PI * 2;
  const phiStart = sectionCut ? Math.PI * 0.45 : 0;

  switch (comp.partType) {
    case 'fan': {
      // Swirled matte-charcoal spinner cone
      const spinnerGeo = new THREE.ConeGeometry(0.32, 0.68, 32);
      spinnerGeo.rotateZ(Math.PI / 2);
      const spinnerMat = new THREE.MeshStandardMaterial({
        map: createSpinnerSwirlTexture(4),
        metalness: 0.52,
        roughness: 0.32,
      });
      const spinner = new THREE.Mesh(spinnerGeo, spinnerMat);
      spinner.position.x = -2.15;
      group.add(spinner);

      // Hub disk
      const hubGeo = new THREE.CylinderGeometry(0.34, 0.36, 0.28, 32);
      hubGeo.rotateZ(Math.PI / 2);
      const hub = new THREE.Mesh(hubGeo, brushedMetal);
      hub.position.x = -1.78;
      group.add(hub);

      // Swept wide-chord titanium fan blades
      const bladeCount = engine.id === 'ge90-115b' ? 22 : 20;
      const bladeGeo = createSweptFanBladeGeometry();
      for (let i = 0; i < bladeCount; i++) {
        const angle = (i / bladeCount) * Math.PI * 2;
        const blade = new THREE.Mesh(bladeGeo, brushedMetal);
        blade.position.set(-1.78, Math.cos(angle) * 0.73, Math.sin(angle) * 0.73);
        blade.rotation.x = angle;
        blade.rotation.y = 0.36;
        group.add(blade);
      }

      // Outer fan cowl + inner perforated acoustic liner + polished anti-ice lip
      const cowlGeo = new THREE.CylinderGeometry(1.22, 1.24, 1.05, 40, 1, true, phiStart, phiLength);
      cowlGeo.rotateZ(Math.PI / 2);
      const cowl = new THREE.Mesh(cowlGeo, casingMat);
      cowl.position.x = -1.72;
      group.add(cowl);

      const linerGeo = new THREE.CylinderGeometry(1.18, 1.2, 1.03, 40, 1, true, phiStart, phiLength);
      linerGeo.rotateZ(Math.PI / 2);
      const linerMat = new THREE.MeshStandardMaterial({
        map: createAcousticLinerTexture(4),
        roughness: 0.78,
        metalness: 0.16,
        side: THREE.BackSide,
      });
      const liner = new THREE.Mesh(linerGeo, linerMat);
      liner.position.x = -1.72;
      group.add(liner);

      const lipGeo = new THREE.TorusGeometry(1.22, 0.045, 14, 48, sectionCut ? Math.PI * 1.15 : Math.PI * 2);
      const lip = new THREE.Mesh(
        lipGeo,
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.96, roughness: 0.14 })
      );
      lip.rotation.y = Math.PI / 2;
      if (sectionCut) lip.rotation.x = -Math.PI * 0.08;
      lip.position.x = -2.24;
      group.add(lip);

      group.userData.spinAxis = 'x';
      break;
    }

    case 'compressor': {
      const stages = 6;
      for (let s = 0; s < stages; s++) {
        const radius = 0.72 - s * 0.045;
        const xPos = -1.05 + s * 0.24;
        const diskGeo = new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, 0.12, 24);
        diskGeo.rotateZ(Math.PI / 2);
        const disk = new THREE.Mesh(diskGeo, darkAlloy);
        disk.position.x = xPos;
        group.add(disk);

        const blades = 16;
        const bladeGeo = new THREE.BoxGeometry(0.04, radius * 0.45, 0.08);
        for (let b = 0; b < blades; b++) {
          const ang = (b / blades) * Math.PI * 2;
          const bl = new THREE.Mesh(bladeGeo, brushedMetal);
          bl.position.set(xPos, Math.cos(ang) * radius * 0.78, Math.sin(ang) * radius * 0.78);
          bl.rotation.x = ang;
          bl.rotation.y = 0.25;
          group.add(bl);
        }
      }

      const compCaseGeo = new THREE.CylinderGeometry(0.76, 0.56, 1.42, 32, 1, true, phiStart, phiLength);
      compCaseGeo.rotateZ(Math.PI / 2);
      const compCase = new THREE.Mesh(compCaseGeo, casingMat);
      compCase.position.x = -0.45;
      group.add(compCase);
      group.userData.spinAxis = 'x';
      break;
    }

    case 'combustor': {
      const innerGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.86, 28, 1, true);
      innerGeo.rotateZ(Math.PI / 2);
      const inner = new THREE.Mesh(innerGeo, darkAlloy);
      inner.position.x = 0.58;
      group.add(inner);

      const linerGeo = new THREE.CylinderGeometry(0.52, 0.54, 0.82, 32, 1, true, phiStart, phiLength);
      linerGeo.rotateZ(Math.PI / 2);
      const liner = new THREE.Mesh(linerGeo, warmCombustor);
      liner.position.x = 0.58;
      group.add(liner);

      // Fuel nozzle manifold bosses
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        if (sectionCut && Math.sin(ang) > 0.25) continue;
        const nozzleGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10);
        const noz = new THREE.Mesh(nozzleGeo, brushedMetal);
        noz.position.set(0.24, Math.cos(ang) * 0.54, Math.sin(ang) * 0.54);
        noz.rotation.z = ang;
        group.add(noz);
      }
      break;
    }

    case 'turbine': {
      const tStages = 4;
      for (let t = 0; t < tStages; t++) {
        const r = 0.52 + t * 0.08;
        const xPos = 1.2 + t * 0.26;
        const tDiskGeo = new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.11, 24);
        tDiskGeo.rotateZ(Math.PI / 2);
        const tDisk = new THREE.Mesh(tDiskGeo, darkAlloy);
        tDisk.position.x = xPos;
        group.add(tDisk);

        const blades = 18;
        const tbGeo = new THREE.BoxGeometry(0.04, r * 0.48, 0.09);
        for (let b = 0; b < blades; b++) {
          const ang = (b / blades) * Math.PI * 2;
          const tb = new THREE.Mesh(tbGeo, brushedMetal);
          tb.position.set(xPos, Math.cos(ang) * r * 0.78, Math.sin(ang) * r * 0.78);
          tb.rotation.x = ang;
          tb.rotation.y = -0.3;
          group.add(tb);
        }
      }
      const tCaseGeo = new THREE.CylinderGeometry(0.56, 0.82, 1.1, 32, 1, true, phiStart, phiLength);
      tCaseGeo.rotateZ(Math.PI / 2);
      const tCase = new THREE.Mesh(tCaseGeo, casingMat);
      tCase.position.x = 1.58;
      group.add(tCase);
      group.userData.spinAxis = 'x';
      break;
    }

    case 'nozzle': {
      const inconelMat = new THREE.MeshStandardMaterial({
        map: createInconelExhaustTexture(4),
        metalness: 0.88,
        roughness: 0.3,
        side: THREE.DoubleSide,
      });
      const outerNozGeo = new THREE.CylinderGeometry(0.76, 0.52, 0.96, 36, 1, true, phiStart, phiLength);
      outerNozGeo.rotateZ(Math.PI / 2);
      const outerNoz = new THREE.Mesh(outerNozGeo, inconelMat);
      outerNoz.position.x = 2.55;
      group.add(outerNoz);

      const plugGeo = new THREE.ConeGeometry(0.32, 0.95, 28);
      plugGeo.rotateZ(-Math.PI / 2);
      const plug = new THREE.Mesh(plugGeo, inconelMat);
      plug.position.x = 2.65;
      group.add(plug);
      break;
    }

    case 'gearbox': {
      const boxGeo = new THREE.BoxGeometry(0.68, 0.34, 0.54);
      const box = new THREE.Mesh(boxGeo, brushedMetal);
      box.position.set(-0.6, -1.08, 0);
      group.add(box);

      const towerGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.62, 12);
      const tower = new THREE.Mesh(towerGeo, darkAlloy);
      tower.position.set(-0.6, -0.68, 0);
      group.add(tower);
      break;
    }

    case 'fuel': {
      const hmuGeo = new THREE.BoxGeometry(0.45, 0.28, 0.28);
      const hmu = new THREE.Mesh(hmuGeo, brushedMetal);
      hmu.position.set(-0.3, 0.95, 0.35);
      group.add(hmu);

      const pipeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.3, 0.95, 0.35),
        new THREE.Vector3(0.0, 0.85, 0.45),
        new THREE.Vector3(0.24, 0.58, 0.15),
      ]);
      const pipeGeo = new THREE.TubeGeometry(pipeCurve, 16, 0.035, 8, false);
      const pipe = new THREE.Mesh(pipeGeo, brushedMetal);
      group.add(pipe);
      break;
    }

    case 'oil': {
      const tankGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.52, 16);
      const tank = new THREE.Mesh(tankGeo, brushedMetal);
      tank.position.set(-0.5, 0.72, -0.68);
      group.add(tank);

      const lineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.5, 0.52, -0.68),
        new THREE.Vector3(-0.6, 0.2, -0.55),
        new THREE.Vector3(-0.6, -0.4, -0.2),
      ]);
      const lineGeo = new THREE.TubeGeometry(lineCurve, 12, 0.03, 8, false);
      const line = new THREE.Mesh(lineGeo, darkAlloy);
      group.add(line);
      break;
    }

    case 'ignition': {
      const exciterGeo = new THREE.BoxGeometry(0.34, 0.22, 0.18);
      const exciter = new THREE.Mesh(exciterGeo, brushedMetal);
      exciter.position.set(0.35, -0.82, -0.52);
      group.add(exciter);

      const leadCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.35, -0.72, -0.52),
        new THREE.Vector3(0.48, -0.58, -0.4),
        new THREE.Vector3(0.52, -0.5, -0.15),
      ]);
      const leadGeo = new THREE.TubeGeometry(leadCurve, 12, 0.025, 8, false);
      const lead = new THREE.Mesh(leadGeo, darkAlloy);
      group.add(lead);
      break;
    }

    case 'propeller': {
      const propHubGeo = new THREE.ConeGeometry(0.24, 0.52, 20);
      propHubGeo.rotateZ(Math.PI / 2);
      const propHub = new THREE.Mesh(propHubGeo, brushedMetal);
      propHub.position.x = -2.25;
      group.add(propHub);

      const pBladeGeo = new THREE.BoxGeometry(0.05, 1.35, 0.14);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        const pBlade = new THREE.Mesh(pBladeGeo, darkAlloy);
        pBlade.position.set(-2.05, Math.cos(ang) * 0.72, Math.sin(ang) * 0.72);
        pBlade.rotation.x = ang;
        pBlade.rotation.y = 0.28;
        group.add(pBlade);
      }
      group.userData.spinAxis = 'x';
      break;
    }

    case 'cylinders': {
      const crankcaseGeo = new THREE.BoxGeometry(1.4, 0.55, 0.65);
      const crankcase = new THREE.Mesh(crankcaseGeo, darkAlloy);
      crankcase.position.set(-0.2, 0, 0);
      group.add(crankcase);

      const cylGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.52, 16);
      cylGeo.rotateX(Math.PI / 2);
      const positions = [
        [-0.6, 0.08, 0.52],
        [0.15, 0.08, 0.52],
        [-0.45, 0.08, -0.52],
        [0.3, 0.08, -0.52],
      ];
      positions.forEach(([x, y, z]) => {
        const cyl = new THREE.Mesh(cylGeo, brushedMetal);
        cyl.position.set(x, y, z);
        group.add(cyl);
      });
      break;
    }
  }

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
      obj.userData.componentId = comp.id;
    }
  });

  return group;
}

export const EngineLabView: React.FC<EngineLabViewProps> = ({
  bookmarkedComponents,
  onToggleBookmarkComponent,
  onAwardLabXp,
}) => {
  const { playSound } = useFeedback();
  const [selectedCategory, setSelectedCategory] = useState<'All' | EngineCategory>('All');
  const [selectedEngineId, setSelectedEngineId] = useState<string>(ENGINE_MODELS[0].id);
  const [selectedComponentId, setSelectedComponentId] = useState<string>(
    ENGINE_MODELS[0].components[0].id
  );
  const [labSectionTab, setLabSectionTab] = useState<'explore' | 'compare' | 'vocabulary'>('explore');
  const [difficultyLevel, setDifficultyLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [guidedIndex, setGuidedIndex] = useState<number | null>(null);
  const [compareIds, setCompareIds] = useState<[string, string]>(['cfm56-7b', 'pw1000g']);
  const [vocabFilter, setVocabFilter] = useState<string>('ALL');
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [explodedToggle, setExplodedToggle] = useState<boolean>(false);
  const [detachingComponentId, setDetachingComponentId] = useState<string | null>(null);
  const [sectionView, setSectionView] = useState<boolean>(false);
  const [isSpinning, setIsSpinning] = useState<boolean>(true);
  const [hiddenComponents, setHiddenComponents] = useState<Record<string, boolean>>({});
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [showProcessFlow, setShowProcessFlow] = useState<boolean>(true);
  const [processStageIndex, setProcessStageIndex] = useState<number>(0);
  const [processAutoCycle, setProcessAutoCycle] = useState<boolean>(true);
  const [testMode, setTestMode] = useState<boolean>(false);
  const [testTargetId, setTestTargetId] = useState<string | null>(null);
  const [testFeedback, setTestFeedback] = useState<{ correct: boolean; message: string } | null>(
    null
  );

  const filteredEngines = useMemo(
    () =>
      selectedCategory === 'All'
        ? ENGINE_MODELS
        : ENGINE_MODELS.filter((e) => e.category === selectedCategory),
    [selectedCategory]
  );

  const activeEngine = useMemo(
    () => ENGINE_MODELS.find((e) => e.id === selectedEngineId) || ENGINE_MODELS[0],
    [selectedEngineId]
  );

  const activeProcessType = useMemo(
    () => categoryToProcessType(activeEngine.category),
    [activeEngine.category]
  );
  const activeProcess = ENGINE_PROCESS_SPECS[activeProcessType];

  const activeComponent = useMemo(
    () =>
      activeEngine.components.find((c) => c.id === selectedComponentId) ||
      activeEngine.components[0],
    [activeEngine, selectedComponentId]
  );

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const explodeTargetRef = useRef<number>(explodeFactor);
  const isSpinningRef = useRef<boolean>(isSpinning);
  const selectedComponentRef = useRef<string>(selectedComponentId);
  const testModeRef = useRef<boolean>(testMode);
  const testTargetRef = useRef<string | null>(testTargetId);
  const showProcessFlowRef = useRef<boolean>(showProcessFlow);
  const processStageIndexRef = useRef<number>(processStageIndex);

  explodeTargetRef.current = explodeFactor;
  isSpinningRef.current = isSpinning;
  selectedComponentRef.current = selectedComponentId;
  testModeRef.current = testMode;
  testTargetRef.current = testTargetId;
  showProcessFlowRef.current = showProcessFlow;
  processStageIndexRef.current = processStageIndex;

  useEffect(() => {
    if (!showProcessFlow || !processAutoCycle) return;
    const timer = window.setInterval(() => {
      setProcessStageIndex((idx) => (idx + 1) % 4);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [showProcessFlow, processAutoCycle]);

  const toggleExplodedView = () => {
    const next = !explodedToggle;
    setExplodedToggle(next);
    setExplodeFactor(next ? 1 : 0);
  };

  useEffect(() => {
    if (!explodedToggle && explodeFactor === 0) {
      setDetachingComponentId(null);
      return;
    }
    const timers: number[] = [];
    activeEngine.components.forEach((comp, idx) => {
      const t = window.setTimeout(() => {
        setDetachingComponentId(comp.id);
      }, idx * 240);
      timers.push(t);
    });
    const clearTimer = window.setTimeout(() => {
      setDetachingComponentId(null);
    }, activeEngine.components.length * 240 + 450);
    timers.push(clearTimer);
    return () => timers.forEach((t) => clearTimeout(t));
  }, [explodedToggle, activeEngine]);

  const handleSelectEngine = (engine: EngineModelSpec) => {
    playSound('click');
    setSelectedEngineId(engine.id);
    setSelectedComponentId(engine.components[0].id);
    setHiddenComponents({});
    setExplodeFactor(0);
    setExplodedToggle(false);
    setDetachingComponentId(null);
    setGuidedIndex(null);
    setTestMode(false);
    setTestFeedback(null);
  };

  const handleComponentPick = (compId: string) => {
    if (testModeRef.current && testTargetRef.current) {
      const targetComp = activeEngine.components.find((c) => c.id === testTargetRef.current);
      const pickedComp = activeEngine.components.find((c) => c.id === compId);
      if (compId === testTargetRef.current) {
        playSound('correct');
        setTestFeedback({
          correct: true,
          message: `Correct! You identified the ${targetComp?.name}.`,
        });
        onAwardLabXp?.(`3D Lab Identification: ${targetComp?.name}`);
      } else {
        playSound('incorrect');
        setTestFeedback({
          correct: false,
          message: `You clicked ${pickedComp?.name || 'another part'}. Locate the ${targetComp?.name}.`,
        });
      }
    } else {
      playSound('click');
    }
    setSelectedComponentId(compId);
  };

  const handlePickRef = useRef(handleComponentPick);
  handlePickRef.current = handleComponentPick;

  const startTestYourself = () => {
    playSound('nav');
    const randomComp =
      activeEngine.components[Math.floor(Math.random() * activeEngine.components.length)];
    setGuidedIndex(null);
    setTestMode(true);
    setTestTargetId(randomComp.id);
    setTestFeedback(null);
  };

  const handleStartGuidedMode = () => {
    playSound('nav');
    setTestMode(false);
    setTestFeedback(null);
    setGuidedIndex(0);
    setSelectedComponentId(activeEngine.components[0].id);
    setExplodeFactor(0.45);
    setExplodedToggle(true);
  };

  const handleStepGuidedMode = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= activeEngine.components.length) {
      setGuidedIndex(null);
      return;
    }
    playSound('click');
    setGuidedIndex(nextIdx);
    setSelectedComponentId(activeEngine.components[nextIdx].id);
  };

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1628);
    scene.fog = new THREE.FogExp2(0x0b1628, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(3.2, 2.2, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 3-Point Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
    keyLight.position.set(5, 7, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    // Hangar Floor Grid & Ground Contact Plane
    const grid = new THREE.GridHelper(16, 24, 0x1e3a5f, 0x152744);
    grid.position.y = -1.65;
    scene.add(grid);

    const groundGeo = new THREE.CircleGeometry(4.5, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x091221,
      roughness: 0.9,
      metalness: 0.1,
      transparent: true,
      opacity: 0.85,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = -1.67;
    ground.receiveShadow = true;
    scene.add(ground);

    // Build procedural assembly for current engine
    const engineGroup = new THREE.Group();
    const componentGroups: Record<
      string,
      { group: THREE.Group; offset: [number, number, number]; currentExplode: number }
    > = {};

    activeEngine.components.forEach((comp) => {
      const compGroup = buildProceduralComponentMesh(comp, activeEngine, sectionView);
      compGroup.visible = !hiddenComponents[comp.id];
      engineGroup.add(compGroup);
      componentGroups[comp.id] = {
        group: compGroup,
        offset: comp.explodeOffset,
        currentExplode: explodeTargetRef.current,
      };
    });
    scene.add(engineGroup);

    const processHandles = buildEngineProcessVisuals(categoryToProcessType(activeEngine.category), 0);
    processHandles.root.visible = showProcessFlowRef.current;
    scene.add(processHandles.root);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 12;
    controls.target.set(0, 0, 0);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(engineGroup.children, true);
      if (intersects.length > 0) {
        const hitId = intersects[0].object.userData.componentId as string | undefined;
        if (hitId) {
          handlePickRef.current(hitId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let elapsed = 0;

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;
      controls.update();

      const targetExp = explodeTargetRef.current;
      const activeId = selectedComponentRef.current;

      Object.entries(componentGroups).forEach(([id, entry]) => {
        entry.currentExplode = THREE.MathUtils.damp(entry.currentExplode, targetExp, 6, dt);
        _vec3.set(
          entry.offset[0] * entry.currentExplode,
          entry.offset[1] * entry.currentExplode,
          entry.offset[2] * entry.currentExplode
        );
        entry.group.position.copy(_vec3);

        if (isSpinningRef.current && entry.group.userData.spinAxis === 'x') {
          entry.group.rotation.x += dt * (showProcessFlowRef.current ? 3.4 : 1.4);
        }

        const isSel = id === activeId;
        entry.group.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (mat && mat.emissive && mat.color.getHex() !== 0xea580c) {
              mat.emissive.setHex(isSel ? 0x0284c7 : 0x000000);
              mat.emissiveIntensity = isSel ? 0.35 : 0;
            }
          }
        });
      });

      processHandles.root.visible = showProcessFlowRef.current;
      if (showProcessFlowRef.current) {
        processHandles.update(dt, elapsed, processStageIndexRef.current);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      [engineGroup, processHandles.root].forEach((grp) => {
        grp.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh || (obj as THREE.Points).isPoints) {
            mesh.geometry?.dispose();
            if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
            else mesh.material?.dispose();
          }
        });
      });
      renderer.dispose();
    };
  }, [activeEngine, sectionView, hiddenComponents]);

  const toggleHideComponent = (id: string) => {
    setHiddenComponents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Engine Category Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-700">
            <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
            {ENGINE_MODELS.length} Interactive Propulsion Architectures
          </div>
          <h1 className="text-2xl font-display font-semibold text-slate-900 tracking-tight mt-0.5">
            Interactive 3D Aircraft Engine Lab
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Rotate, zoom, inspect cross-sections, compare engine families, and run guided walkthroughs across Turbofan, Turboprop, Turboshaft, Turbojet &amp; Piston systems.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  playSound('click');
                  setDifficultyLevel(lvl);
                }}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                  difficultyLevel === lvl
                    ? 'bg-[#0B192C] text-cyan-300'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  playSound('click');
                  setSelectedCategory(cat);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat === 'All' ? 'All Engines' : cat.replace(' Engine', '')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Mode Switcher Bar (3D Explorer vs Comparison Matrix vs Component Vocabulary) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl">
          <button
            type="button"
            onClick={() => setLabSectionTab('explore')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
              labSectionTab === 'explore'
                ? 'bg-[#0B192C] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            3D Engine Explorer
          </button>
          <button
            type="button"
            onClick={() => setLabSectionTab('compare')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
              labSectionTab === 'compare'
                ? 'bg-[#0B192C] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            Engine Comparison Matrix
          </button>
          <button
            type="button"
            onClick={() => setLabSectionTab('vocabulary')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer ${
              labSectionTab === 'vocabulary'
                ? 'bg-[#0B192C] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Component Vocabulary (8 Systems)
          </button>
        </div>

        <button
          type="button"
          onClick={handleStartGuidedMode}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-sky-600 hover:bg-sky-700 text-white cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5" />
          Guided Engine Tour
        </button>
      </div>

      {/* Engine Model Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        {filteredEngines.map((eng) => {
          const isActive = eng.id === activeEngine.id;
          return (
            <button
              key={eng.id}
              onClick={() => handleSelectEngine(eng)}
              className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#0B192C] text-white border-cyan-500/50 shadow-sm'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-sky-400'
              }`}
            >
              <div className={`text-[10px] font-medium truncate ${isActive ? 'text-cyan-300' : 'text-slate-500'}`}>
                {eng.category.replace(' Engine', '')}
              </div>
              <div className="font-semibold text-xs sm:text-sm mt-0.5 truncate">{eng.name}</div>
              <div className={`text-[11px] mt-0.5 font-mono-num truncate ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                {eng.thrustOrPower}
              </div>
            </button>
          );
        })}
      </div>

      {labSectionTab === 'compare' && (
        <div className="aero-surface-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                Propulsion Architecture Comparison Matrix
              </h2>
              <p className="text-xs text-slate-500">
                Compare bypass ratio, spool configuration, thrust/shaft rating, and inspection considerations side-by-side.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={compareIds[0]}
                onChange={(e) => setCompareIds([e.target.value, compareIds[1]])}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-800"
              >
                {ENGINE_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    Engine A: {m.name}
                  </option>
                ))}
              </select>
              <select
                value={compareIds[1]}
                onChange={(e) => setCompareIds([compareIds[0], e.target.value])}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-800"
              >
                {ENGINE_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    Engine B: {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {compareIds.map((cmpId, slot) => {
              const eng = ENGINE_MODELS.find((m) => m.id === cmpId) || ENGINE_MODELS[0];
              return (
                <div key={`${slot}-${eng.id}`} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                    <div>
                      <div className="text-[11px] font-semibold text-sky-700">{eng.manufacturer} · {eng.category}</div>
                      <h3 className="text-base font-semibold text-slate-900">{eng.name}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectEngine(eng);
                        setLabSectionTab('explore');
                      }}
                      className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-[#0B192C] text-white cursor-pointer"
                    >
                      Open 3D Model
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-500">Bypass / Layout</div>
                      <div className="font-semibold text-slate-900 mt-0.5">{eng.bypassRatio}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-500">Rating</div>
                      <div className="font-semibold font-mono-num text-slate-900 mt-0.5">{eng.thrustOrPower}</div>
                    </div>
                  </div>
                  <div className="text-xs text-slate-700">{eng.description}</div>
                  <div className="text-xs text-slate-600">
                    <strong>Primary Aircraft:</strong> {eng.application}
                  </div>
                  <div className="text-xs text-slate-600">
                    <strong>Core Modules ({eng.components.length}):</strong>{' '}
                    {eng.components.map((c) => c.name).join(' · ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {labSectionTab === 'vocabulary' && (
        <div className="aero-surface-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                Component Knowledge &amp; 8-System Technical Vocabulary
              </h2>
              <p className="text-xs text-slate-500">
                Core terminology across Intake/Fan, Compressor, Combustor, Turbine, Exhaust, Accessory Gearbox, Fuel/Oil, and Ignition.
              </p>
            </div>
            <select
              value={vocabFilter}
              onChange={(e) => setVocabFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-800"
            >
              <option value="ALL">All 8 Systems</option>
              {ENGINE_LAB_VOCABULARY.map((v) => (
                <option key={v.system} value={v.system}>
                  {v.system}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ENGINE_LAB_VOCABULARY.filter(
              (v) => vocabFilter === 'ALL' || v.system === vocabFilter
            ).map((item) => (
              <div
                key={item.term}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-sky-700">{item.system}</span>
                  <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 font-medium">
                    {item.level}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-900">{item.term}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.definition}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Split: 3D Viewport (Left) + Component Inspector (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: 3D Interactive Stage */}
        <div className="xl:col-span-8 flex flex-col gap-4">
          <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0B1628] engine-stage-box flex flex-col">
            {/* Minimal Top Overlay Spec Header (No backdrop-filter over WebGL) */}
            <div className="relative z-10 flex items-center justify-between px-4 py-2.5 sm:py-3 bg-[#0B1628]/95 border-b border-slate-800/80">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  {activeEngine.name} — {activeEngine.manufacturer}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {activeEngine.glbNote} · {difficultyLevel} Mode · BPR {activeEngine.bypassRatio}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={startTestYourself}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  3D Lab Quiz
                </button>
              </div>
            </div>

            {guidedIndex !== null && (
              <div className="relative z-10 px-4 py-2.5 bg-sky-950/95 border-b border-sky-700/70 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-sky-100">
                  <span className="font-semibold text-cyan-300">
                    Guided Tour ({guidedIndex + 1}/{activeEngine.components.length}):
                  </span>{' '}
                  {activeEngine.components[guidedIndex]?.name} —{' '}
                  {activeEngine.components[guidedIndex]?.location}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={guidedIndex === 0}
                    onClick={() => handleStepGuidedMode(guidedIndex - 1)}
                    className="px-2.5 py-1 text-[11px] rounded bg-slate-800 text-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepGuidedMode(guidedIndex + 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] rounded bg-cyan-400 text-slate-950 font-semibold cursor-pointer"
                  >
                    {guidedIndex + 1 >= activeEngine.components.length ? 'Finish Tour' : 'Next'}
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}

            {/* Test Yourself Banner if active */}
            {testMode && testTargetId && (
              <div className="relative z-10 px-4 py-2.5 bg-amber-950/90 border-b border-amber-700/60 flex items-center justify-between gap-4">
                <div className="text-xs text-amber-100">
                  <span className="font-semibold text-amber-300">Identification Challenge:</span> Click directly on the{' '}
                  <span className="font-semibold underline">
                    {activeEngine.components.find((c) => c.id === testTargetId)?.name}
                  </span>{' '}
                  in the 3D engine model.
                  {testFeedback && (
                    <span className={`ml-2 font-medium ${testFeedback.correct ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {testFeedback.message}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => {
                    setTestMode(false);
                    setTestFeedback(null);
                  }}
                  className="text-xs text-amber-200 hover:text-white underline shrink-0 cursor-pointer"
                >
                  Exit Quiz
                </button>
              </div>
            )}

            {/* Isolated WebGL Canvas Mount */}
            <div ref={canvasMountRef} className="w-full flex-1 min-h-[240px] sm:min-h-[400px] touch-none cursor-grab active:cursor-grabbing" />

            {/* Collapsible Bottom Control Dock (Solid dark surface, no backdrop-filter) */}
            <div className="relative z-10 flex flex-col items-center">
              <button
                onClick={() => setDockCollapsed((c) => !c)}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-slate-300 bg-[#0F213B] border border-b-0 border-slate-700 rounded-t-lg hover:text-white cursor-pointer"
              >
                {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                {dockCollapsed ? 'Show Controls' : 'Hide Controls'}
              </button>

              {!dockCollapsed && (
                <div className="w-full bg-[#0F213B] border-t border-slate-700/80 px-4 py-3 flex flex-wrap items-center justify-between gap-4">
                  {/* Exploded Toggle + Fine Slider */}
                  <div className="flex items-center gap-3 min-w-[260px]">
                    <button
                      onClick={toggleExplodedView}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        explodedToggle || explodeFactor > 0.1
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      {explodedToggle ? 'Assemble View' : 'Exploded View'}
                    </button>
                    <input
                      id="explode-slider"
                      aria-label="Exploded View Separation"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={explodeFactor}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setExplodeFactor(val);
                        setExplodedToggle(val > 0.15);
                      }}
                      className="w-24 accent-amber-400 cursor-pointer"
                    />
                    <span className="font-mono-num text-xs text-slate-300">
                      {Math.round(explodeFactor * 100)}%
                    </span>
                  </div>

                  {/* Action Toggles */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setShowProcessFlow((p) => !p)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        showProcessFlow
                          ? 'bg-orange-500 text-slate-950 border-orange-400'
                          : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      {showProcessFlow ? 'Process On' : 'Engine Process'}
                    </button>

                    <button
                      onClick={() => setSectionView((s) => !s)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        sectionView
                          ? 'bg-sky-600 text-white border-sky-500'
                          : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      <Scissors className="w-3.5 h-3.5" />
                      Section View
                    </button>

                    <button
                      onClick={() => setIsSpinning((s) => !s)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isSpinning
                          ? 'bg-slate-800 text-emerald-300 border-slate-700'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {isSpinning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {isSpinning ? 'Pause Spool' : 'Run Spool'}
                    </button>

                    <button
                      onClick={() => {
                        setExplodeFactor(0);
                        setExplodedToggle(false);
                        setDetachingComponentId(null);
                        setSectionView(false);
                        setHiddenComponents({});
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Assembly
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Interactive 4-Stage Engine Process Cycle Breakdown */}
          {showProcessFlow && (
            <div className="bg-slate-950 text-white border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-orange-400">
                    How It Processes · {activeProcess.cycleName}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{activeProcess.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setProcessAutoCycle((a) => !a)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {processAutoCycle ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {processAutoCycle ? 'Auto-Cycling' : 'Paused'}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeProcess.stages.map((st, idx) => {
                  const isCur = idx === processStageIndex;
                  return (
                    <button
                      key={st.step}
                      type="button"
                      onClick={() => {
                        setProcessAutoCycle(false);
                        setProcessStageIndex(idx);
                      }}
                      className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                        isCur
                          ? 'bg-slate-900 border-sky-400 ring-1 ring-sky-400/50'
                          : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-sky-300 truncate">{st.label}</div>
                      <div className="text-[10px] font-mono-num text-amber-300 mt-0.5 truncate">
                        {st.metrics}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1 line-clamp-2">
                        {st.explanation}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Component List Strip */}
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Engine Component Explorer ({activeEngine.components.length} Modules)
              </h3>
              <span className="text-xs text-slate-500">
                {explodeFactor > 0.1
                  ? 'Detached · Select any module to inspect'
                  : 'Click to inspect · Toggle eye to hide/show sub-assemblies'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {activeEngine.components.map((comp) => {
                const isSelected = comp.id === activeComponent.id;
                const isDetaching = comp.id === detachingComponentId;
                const isHidden = !!hiddenComponents[comp.id];
                return (
                  <div
                    key={comp.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs transition-all ${
                      isDetaching
                        ? 'bg-amber-50 border-amber-500 text-amber-950 font-semibold ring-2 ring-amber-300/60'
                        : isSelected
                          ? 'bg-sky-50 border-sky-500 text-slate-900 font-medium'
                          : explodeFactor > 0.15
                            ? 'bg-sky-50/40 border-sky-200 text-slate-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <button
                      onClick={() => handleComponentPick(comp.id)}
                      className="flex-1 text-left truncate cursor-pointer"
                    >
                      {comp.name}
                    </button>
                    <button
                      onClick={() => toggleHideComponent(comp.id)}
                      title={isHidden ? 'Show component' : 'Hide component'}
                      className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
                    >
                      {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Component Details & Specifications */}
        <div className="xl:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="text-xs font-medium text-sky-700">
                  {activeEngine.name} · {activeComponent.partType.toUpperCase()}
                </div>
                <h2 className="text-xl font-semibold text-slate-900 mt-1">
                  {activeComponent.name}
                </h2>
                <div className="text-xs text-slate-500 mt-1">
                  Location: {activeComponent.location}
                </div>
              </div>
              <button
                onClick={() => onToggleBookmarkComponent(activeComponent.id)}
                className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                  bookmarkedComponents.includes(activeComponent.id)
                    ? 'bg-amber-50 border-amber-300 text-amber-600'
                    : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                }`}
                title="Bookmark 3D component"
              >
                <Bookmark className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Primary Function
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {activeComponent.functionDesc}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                Working Principle
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {activeComponent.workingPrinciple}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                Main Characteristics
              </h3>
              <ul className="space-y-1.5">
                {activeComponent.characteristics.map((ch) => (
                  <li key={ch} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <span>{ch}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
              <h3 className="text-xs font-semibold text-amber-900 uppercase tracking-wider mb-1">
                Maintenance Considerations
              </h3>
              <p className="text-xs text-amber-950/90 leading-relaxed">
                {activeComponent.maintenanceConsiderations}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
            <span>Application: {activeEngine.application}</span>
            <span className="inline-flex items-center gap-1 text-slate-600">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Drag to orbit
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
