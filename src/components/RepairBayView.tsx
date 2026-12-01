import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Eye,
  EyeOff,
  Flame,
  Footprints,
  Hammer,
  LogOut,
  Maximize2,
  Minimize2,
  PackageCheck,
  Pause,
  Play,
  Radio,
  RotateCcw,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  ShieldCheck,
  BookOpen,
  ListOrdered,
} from 'lucide-react';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useFeedback } from '../lib/feedbackSystem';
import {
  buildDefectVisuals,
  buildEngineProcessVisuals,
  buildEngineStandAndTurbofan,
  buildHangarEnvironment,
  buildMechanicCharacter,
  buildToolMesh,
  buildToolTrolley,
  DefectVisualHandles,
  ENGINE_PROCESS_SPECS,
  EngineDefectSpec,
  EngineProcessVisualHandles,
  MechanicRig,
  REPAIR_ENGINES,
  REPAIR_TOOLS,
  RepairEngineProfile,
  RepairEngineType,
  RepairToolId,
  TROLLEY_POS,
  TROLLEY_STAND_POS,
} from '../lib/repairBayScene';
import { InspectionReport, RepairSession } from '../types/aerolearn';

interface RepairBayViewProps {
  studentName: string;
  userId: string;
  isDemoMode: boolean;
  onSubmitReport: (report: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'>) => void;
}

type SoundKind = 'grab' | 'return' | 'ratchet' | 'grind' | 'beep' | 'complete' | 'error';

// Pre-allocated math helpers for zero GC in tick()
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _targetQuat = new THREE.Quaternion();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _lookMat = new THREE.Matrix4();
const _targetWorld = new THREE.Vector3();
const _charPosVec = new THREE.Vector3();
const _camFollowDelta = new THREE.Vector3();
const _yZero = new THREE.Vector3();

function playMechanicSound(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  enabled: boolean,
  kind: SoundKind
) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'grab') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (kind === 'return') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.1);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (kind === 'ratchet') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.035);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.045);
    } else if (kind === 'grind') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.linearRampToValueAtTime(235, now + 0.09);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (kind === 'beep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (kind === 'complete') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(115, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch {
    // AudioContext blocked or unavailable
  }
}

function resolveCollision(pos: THREE.Vector3) {
  // Hangar floor boundary
  pos.x = THREE.MathUtils.clamp(pos.x, -5.3, 4.4);
  pos.z = THREE.MathUtils.clamp(pos.z, -4.1, 4.1);
  pos.y = 0;

  // Engine cradle stand AABB: x in [-2.25, 2.55], z in [-1.15, 1.15]
  const exMin = -2.25;
  const exMax = 2.55;
  const ezMin = -1.15;
  const ezMax = 1.15;
  if (pos.x > exMin && pos.x < exMax && pos.z > ezMin && pos.z < ezMax) {
    const dxMin = Math.abs(pos.x - exMin);
    const dxMax = Math.abs(exMax - pos.x);
    const dzMin = Math.abs(pos.z - ezMin);
    const dzMax = Math.abs(ezMax - pos.z);
    const m = Math.min(dxMin, dxMax, dzMin, dzMax);
    if (m === dxMin) pos.x = exMin;
    else if (m === dxMax) pos.x = exMax;
    else if (m === dzMin) pos.z = ezMin;
    else pos.z = ezMax;
  }

  // FOD Tool Trolley AABB around (-4.1, 0, 1.2)
  const txMin = TROLLEY_POS.x - 0.85;
  const txMax = TROLLEY_POS.x + 0.85;
  const tzMin = TROLLEY_POS.z - 0.54;
  const tzMax = TROLLEY_POS.z + 0.54;
  if (pos.x > txMin && pos.x < txMax && pos.z > tzMin && pos.z < tzMax) {
    const dxMin = Math.abs(pos.x - txMin);
    const dxMax = Math.abs(txMax - pos.x);
    const dzMin = Math.abs(pos.z - tzMin);
    const dzMax = Math.abs(tzMax - pos.z);
    const m = Math.min(dxMin, dxMax, dzMin, dzMax);
    if (m === dxMin) pos.x = txMin;
    else if (m === dxMax) pos.x = txMax;
    else if (m === dzMin) pos.z = tzMin;
    else pos.z = tzMax;
  }
}

interface WalkCommand {
  target: THREE.Vector3;
  lookAt?: THREE.Vector3;
  onArrive?: () => void;
}

function disposeGroupChildren(group: THREE.Group | null) {
  if (!group) return;
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh || (obj as THREE.Points).isPoints) {
      mesh.geometry?.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
          m.dispose();
        });
      } else if (mat) {
        if ('map' in mat && mat.map) (mat.map as THREE.Texture).dispose();
        mat.dispose();
      }
    }
  });
  group.clear();
}

const INITIAL_REPAIRED_BY_ENGINE: Record<RepairEngineType, string[]> = {
  turbofan: [],
  turbojet: [],
  turboprop: [],
  turboshaft: [],
  piston: [],
};

function generateSessionCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `BAY-${suffix}`;
}

function mapDefectIdsToEngineMap(defectIds: string[]): Record<RepairEngineType, string[]> {
  const next: Record<RepairEngineType, string[]> = {
    turbofan: [],
    turbojet: [],
    turboprop: [],
    turboshaft: [],
    piston: [],
  };
  REPAIR_ENGINES.forEach((eng) => {
    const validSet = new Set(eng.defects.map((d) => d.id));
    next[eng.id] = defectIds.filter((id) => validSet.has(id));
  });
  return next;
}

function parseSessionDoc(id: string, data: Record<string, unknown>): RepairSession {
  const asTime = (v: unknown) => {
    if (v && typeof v === 'object' && 'toDate' in v && typeof (v as { toDate: () => Date }).toDate === 'function') {
      return (v as { toDate: () => Date }).toDate().toISOString();
    }
    return new Date().toISOString();
  };
  return {
    id,
    sessionCode: String(data.sessionCode || id),
    engineType: (data.engineType as RepairEngineType) || 'turbofan',
    status: (data.status as RepairSession['status']) || 'waiting',
    hostId: String(data.hostId || ''),
    hostName: String(data.hostName || 'Student 1'),
    guestId: String(data.guestId || ''),
    guestName: String(data.guestName || ''),
    participantIds: Array.isArray(data.participantIds) ? data.participantIds.map(String) : [],
    identifiedDefects: Array.isArray(data.identifiedDefects) ? data.identifiedDefects.map(String) : [],
    repairedDefects: Array.isArray(data.repairedDefects) ? data.repairedDefects.map(String) : [],
    hostTool: String(data.hostTool || ''),
    hostAction: String(data.hostAction || ''),
    hostDefectId: String(data.hostDefectId || ''),
    hostPosX: typeof data.hostPosX === 'number' ? data.hostPosX : -2.2,
    hostPosZ: typeof data.hostPosZ === 'number' ? data.hostPosZ : 2.75,
    guestTool: String(data.guestTool || ''),
    guestAction: String(data.guestAction || ''),
    guestDefectId: String(data.guestDefectId || ''),
    guestPosX: typeof data.guestPosX === 'number' ? data.guestPosX : -1.2,
    guestPosZ: typeof data.guestPosZ === 'number' ? data.guestPosZ : 2.95,
    lastEventText: String(data.lastEventText || ''),
    lastActorName: String(data.lastActorName || ''),
    createdAt: asTime(data.createdAt),
    updatedAt: asTime(data.updatedAt),
  };
}

export const RepairBayView: React.FC<RepairBayViewProps> = ({
  studentName,
  userId,
  isDemoMode,
  onSubmitReport,
}) => {
  const { playSound } = useFeedback();
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [activeEngineType, setActiveEngineType] = useState<RepairEngineType>('turbofan');
  const [heldToolId, setHeldToolId] = useState<RepairToolId | null>(null);
  const [selectedDefectId, setSelectedDefectId] = useState<string>(REPAIR_ENGINES[0].defects[0].id);
  const [identifiedDefectIds, setIdentifiedDefectIds] = useState<string[]>([]);
  const [repairedByEngine, setRepairedByEngine] = useState<Record<RepairEngineType, string[]>>(
    INITIAL_REPAIRED_BY_ENGINE
  );
  const [repairProgress, setRepairProgress] = useState<number>(0);
  const [isRepairing, setIsRepairing] = useState<boolean>(false);
  const [nearTrolley, setNearTrolley] = useState<boolean>(false);
  const [nearDefectId, setNearDefectId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Verify Pre-Repair PPE & FOD Gate, select any engine type, and grab a tool from the red trolley.'
  );
  const [wrongToolCount, setWrongToolCount] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [controlsOpen, setControlsOpen] = useState<boolean>(true);
  const [showDefectMarkers, setShowDefectMarkers] = useState<boolean>(true);
  const [showProcessFlow, setShowProcessFlow] = useState<boolean>(false);
  const [processStageIndex, setProcessStageIndex] = useState<number>(0);
  const [processAutoCycle, setProcessAutoCycle] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [signedScoresByEngine, setSignedScoresByEngine] = useState<
    Partial<Record<RepairEngineType, number>>
  >({});

  // PPE Safety Gate, Tool Identification Guide & Removal/Installation Concept Sequence State
  const [ppeChecks, setPpeChecks] = useState<Record<string, boolean>>({
    eyewear: false,
    esd: false,
    shadowBoard: false,
    ammAwareness: false,
  });
  const [toolGuideOpen, setToolGuideOpen] = useState<boolean>(false);
  const [sequenceDrillOpen, setSequenceDrillOpen] = useState<boolean>(false);
  const [conceptSequence, setConceptSequence] = useState<string[]>([
    'Remove component & cap open fluid/air ports against FOD',
    'Isolate electrical/fuel systems & place warning lockout tags',
    'Install serviceable unit & verify duplicate/shadow-board count',
    'Inspect mating flanges, seals, and mounting studs',
    'Perform pre-removal visual documentation & mark alignment',
  ]);
  const [sequenceVerified, setSequenceVerified] = useState<boolean | null>(null);

  // Real-Time 2-Student Repair Session Collaboration State
  const [coopPanelOpen, setCoopPanelOpen] = useState<boolean>(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<RepairSession | null>(null);
  const [waitingSessions, setWaitingSessions] = useState<RepairSession[]>([]);
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [sessionBusy, setSessionBusy] = useState<boolean>(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const activeEngine: RepairEngineProfile = useMemo(
    () => REPAIR_ENGINES.find((e) => e.id === activeEngineType) || REPAIR_ENGINES[0],
    [activeEngineType]
  );
  const activeDefects = activeEngine.defects;
  const activeProcess = ENGINE_PROCESS_SPECS[activeEngineType];
  const repairedIds = repairedByEngine[activeEngineType] || [];
  const submittedScore = signedScoresByEngine[activeEngineType] ?? null;
  const workOrderSigned = submittedScore !== null;

  // Refs synced with React state for the 60fps Three.js render loop
  const activeEngineRef = useRef<RepairEngineProfile>(REPAIR_ENGINES[0]);
  const heldToolRef = useRef<RepairToolId | null>(null);
  const selectedDefectRef = useRef<string>(REPAIR_ENGINES[0].defects[0].id);
  const repairedByEngineRef = useRef<Record<RepairEngineType, string[]>>(INITIAL_REPAIRED_BY_ENGINE);
  const repairProgressRef = useRef<number>(0);
  const isRepairingRef = useRef<boolean>(false);
  const soundEnabledRef = useRef<boolean>(true);
  const showDefectMarkersRef = useRef<boolean>(true);
  const showProcessFlowRef = useRef<boolean>(false);
  const processStageIndexRef = useRef<number>(0);

  const walkCmdRef = useRef<WalkCommand | null>(null);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const rigRef = useRef<MechanicRig | null>(null);
  const partnerRigRef = useRef<MechanicRig | null>(null);
  const partnerHeldMeshRef = useRef<THREE.Group | null>(null);
  const partnerHeldToolIdRef = useRef<RepairToolId | null>(null);
  const trayToolMeshesRef = useRef<Record<RepairToolId, THREE.Group> | null>(null);
  const heldMeshRef = useRef<THREE.Group | null>(null);
  const defectVisualsRef = useRef<Record<string, DefectVisualHandles>>({});
  const engineHostRef = useRef<THREE.Group | null>(null);
  const defectsHostRef = useRef<THREE.Group | null>(null);
  const processHostRef = useRef<THREE.Group | null>(null);
  const processVisualRef = useRef<EngineProcessVisualHandles | null>(null);
  const fanRotorRef = useRef<THREE.Group | null>(null);
  const maxAnisotropyRef = useRef<number>(4);
  const resetBayTriggerRef = useRef<(() => void) | null>(null);

  const activeSessionRef = useRef<RepairSession | null>(null);
  const isRemoteEngineChangeRef = useRef<boolean>(false);
  const lastRemoteEventRef = useRef<string>('');
  const lastSyncedPosRef = useRef<{ x: number; z: number; at: number }>({
    x: -2.2,
    z: 2.75,
    at: 0,
  });
  const partnerStateRef = useRef<{
    active: boolean;
    toolId: RepairToolId | null;
    action: string;
    defectId: string;
    posX: number;
    posZ: number;
  }>({
    active: false,
    toolId: null,
    action: '',
    defectId: '',
    posX: -1.2,
    posZ: 2.95,
  });

  useEffect(() => {
    activeEngineRef.current = activeEngine;
  }, [activeEngine]);
  useEffect(() => {
    heldToolRef.current = heldToolId;
  }, [heldToolId]);
  useEffect(() => {
    selectedDefectRef.current = selectedDefectId;
  }, [selectedDefectId]);
  useEffect(() => {
    repairedByEngineRef.current = repairedByEngine;
  }, [repairedByEngine]);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);
  useEffect(() => {
    showDefectMarkersRef.current = showDefectMarkers;
    Object.values(defectVisualsRef.current).forEach((h) => {
      h.ringMesh.visible = showDefectMarkers;
    });
  }, [showDefectMarkers]);
  useEffect(() => {
    showProcessFlowRef.current = showProcessFlow;
    if (processHostRef.current) {
      processHostRef.current.visible = showProcessFlow;
    }
  }, [showProcessFlow]);
  useEffect(() => {
    processStageIndexRef.current = processStageIndex;
  }, [processStageIndex]);
  useEffect(() => {
    if (!showProcessFlow || !processAutoCycle) return;
    const timer = window.setInterval(() => {
      setProcessStageIndex((idx) => (idx + 1) % 4);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [showProcessFlow, processAutoCycle]);

  // Listen for waiting Repair Bay sessions & auto-reattach to any active user session
  useEffect(() => {
    if (isDemoMode || !userId) {
      setWaitingSessions([]);
      return;
    }

    const qWaiting = query(collection(db, 'repairSessions'), where('status', '==', 'waiting'));
    const unsubWaiting = onSnapshot(
      qWaiting,
      (snap) => {
        const list = snap.docs
          .map((d) => parseSessionDoc(d.id, d.data() as Record<string, unknown>))
          .filter((s) => s.hostId !== userId);
        setWaitingSessions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'repairSessions')
    );

    const qMine = query(
      collection(db, 'repairSessions'),
      where('participantIds', 'array-contains', userId)
    );
    const unsubMine = onSnapshot(
      qMine,
      (snap) => {
        if (activeSessionRef.current) return;
        const openMine = snap.docs
          .map((d) => parseSessionDoc(d.id, d.data() as Record<string, unknown>))
          .find((s) => s.status === 'waiting' || s.status === 'active');
        if (openMine) {
          setActiveSessionId(openMine.id);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'repairSessions')
    );

    return () => {
      unsubWaiting();
      unsubMine();
    };
  }, [isDemoMode, userId]);

  // Subscribe to the active collaborative RepairSession in real time
  useEffect(() => {
    if (isDemoMode || !userId || !activeSessionId) {
      setActiveSession(null);
      activeSessionRef.current = null;
      partnerStateRef.current.active = false;
      return;
    }

    const unsub = onSnapshot(
      doc(db, 'repairSessions', activeSessionId),
      (snap) => {
        if (!snap.exists()) {
          setActiveSession(null);
          setActiveSessionId(null);
          partnerStateRef.current.active = false;
          setStatusMessage('Repair session was closed by the host.');
          return;
        }
        const remote = parseSessionDoc(snap.id, snap.data() as Record<string, unknown>);
        if (remote.status === 'completed') {
          setActiveSession(null);
          setActiveSessionId(null);
          partnerStateRef.current.active = false;
          setStatusMessage('Collaborative Repair Session ended.');
          return;
        }

        setActiveSession(remote);
        activeSessionRef.current = remote;

        // 1. Sync engine type cleanly without echo loop
        if (remote.engineType !== activeEngineRef.current.id) {
          isRemoteEngineChangeRef.current = true;
          setActiveEngineType(remote.engineType);
        }

        // 2. Sync identified defects & repaired defects across both students
        setIdentifiedDefectIds(remote.identifiedDefects);
        const syncedMap = mapDefectIdsToEngineMap(remote.repairedDefects);
        repairedByEngineRef.current = syncedMap;
        setRepairedByEngine(syncedMap);

        const curDone = syncedMap[remote.engineType] || [];
        Object.entries(defectVisualsRef.current).forEach(([defId, handles]) => {
          const isDone = curDone.includes(defId);
          handles.faultGroup.visible = !isDone;
          handles.repairedGroup.visible = isDone;
          const ringMat = handles.ringMesh.material as THREE.MeshStandardMaterial;
          if (isDone) {
            ringMat.color.setHex(0x10b981);
            ringMat.emissive.setHex(0x059669);
          } else {
            ringMat.color.setHex(0xf59e0b);
            ringMat.emissive.setHex(0xd97706);
          }
        });

        // 3. Update live partner state for 3D avatar & Partner HUD Chip
        const iAmHost = remote.hostId === userId;
        const hasPartner = iAmHost ? Boolean(remote.guestId) : Boolean(remote.hostId);
        const pTool = (iAmHost ? remote.guestTool : remote.hostTool) as RepairToolId | '';
        partnerStateRef.current = {
          active: hasPartner,
          toolId: pTool || null,
          action: iAmHost ? remote.guestAction : remote.hostAction,
          defectId: iAmHost ? remote.guestDefectId : remote.hostDefectId,
          posX: iAmHost ? remote.guestPosX : remote.hostPosX,
          posZ: iAmHost ? remote.guestPosZ : remote.hostPosZ,
        };

        // 4. Surface partner event toast
        const evKey = `${remote.updatedAt}|${remote.lastEventText}`;
        if (
          remote.lastEventText &&
          remote.lastActorName &&
          remote.lastActorName !== studentName.slice(0, 120) &&
          lastRemoteEventRef.current !== evKey
        ) {
          lastRemoteEventRef.current = evKey;
          setStatusMessage(`${remote.lastActorName}: ${remote.lastEventText}`);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `repairSessions/${activeSessionId}`)
    );

    return () => unsub();
  }, [activeSessionId, isDemoMode, studentName, userId]);

  const syncSessionPatch = useCallback(
    async (opts: {
      engineType?: RepairEngineType;
      identifiedDefects?: string[];
      repairedDefects?: string[];
      toolId?: RepairToolId | null;
      action?: string;
      defectId?: string;
      posX?: number;
      posZ?: number;
      eventText?: string;
      status?: RepairSession['status'];
    }) => {
      const sess = activeSessionRef.current;
      if (!sess || isDemoMode || !userId || sess.status === 'completed') return;
      const isHost = sess.hostId === userId;
      const isGuest = sess.guestId === userId;
      if (!isHost && !isGuest) return;

      const patch: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (opts.engineType) patch.engineType = opts.engineType;
      if (opts.identifiedDefects) patch.identifiedDefects = opts.identifiedDefects.slice(0, 40);
      if (opts.repairedDefects) patch.repairedDefects = opts.repairedDefects.slice(0, 40);
      if (opts.status) patch.status = opts.status;

      const prefix = isHost ? 'host' : 'guest';
      if (opts.toolId !== undefined) patch[`${prefix}Tool`] = opts.toolId || '';
      if (opts.action !== undefined) patch[`${prefix}Action`] = opts.action.slice(0, 80);
      if (opts.defectId !== undefined) patch[`${prefix}DefectId`] = opts.defectId.slice(0, 64);
      if (opts.posX !== undefined) patch[`${prefix}PosX`] = Number(THREE.MathUtils.clamp(opts.posX, -9.5, 9.5).toFixed(2));
      if (opts.posZ !== undefined) patch[`${prefix}PosZ`] = Number(THREE.MathUtils.clamp(opts.posZ, -9.5, 9.5).toFixed(2));
      if (opts.eventText !== undefined) {
        patch.lastEventText = opts.eventText.slice(0, 200);
        patch.lastActorName = studentName.slice(0, 120);
      }

      try {
        await updateDoc(doc(db, 'repairSessions', sess.id), patch);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `repairSessions/${sess.id}`);
      }
    },
    [isDemoMode, studentName, userId]
  );

  const syncSessionPositionRef = useRef<(x: number, z: number) => void>(() => {});
  useEffect(() => {
    syncSessionPositionRef.current = (x: number, z: number) => {
      if (!activeSessionRef.current) return;
      void syncSessionPatch({ posX: x, posZ: z });
    };
  }, [syncSessionPatch]);

  const handleCreateSession = useCallback(async () => {
    if (isDemoMode || !userId) {
      setSessionError('Sign in with Google to host a live Repair Session.');
      return;
    }
    setSessionBusy(true);
    setSessionError(null);
    const code = generateSessionCode();
    const curPos = rigRef.current?.root.position;
    const allRepairedFlat = Object.values(repairedByEngineRef.current).flat().slice(0, 40);
    const payload = {
      sessionCode: code,
      engineType: activeEngineRef.current.id,
      status: 'waiting' as const,
      hostId: userId,
      hostName: studentName.slice(0, 120) || 'AME Trainee',
      guestId: '',
      guestName: '',
      participantIds: [userId],
      identifiedDefects: identifiedDefectIds.slice(0, 40),
      repairedDefects: allRepairedFlat,
      hostTool: heldToolRef.current || '',
      hostAction: 'Hosting Bay 04',
      hostDefectId: selectedDefectRef.current || '',
      hostPosX: Number((curPos?.x ?? -2.2).toFixed(2)),
      hostPosZ: Number((curPos?.z ?? 2.75).toFixed(2)),
      guestTool: '',
      guestAction: '',
      guestDefectId: '',
      guestPosX: -1.2,
      guestPosZ: 2.95,
      lastEventText: `Created session ${code} (${activeEngineRef.current.name})`,
      lastActorName: studentName.slice(0, 120) || 'AME Trainee',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'repairSessions', code), payload);
      setActiveSessionId(code);
      setStatusMessage(`Live Repair Session ${code} created! Share code with your partner.`);
    } catch (err) {
      setSessionError('Unable to create session. Check Firebase connection.');
      handleFirestoreError(err, OperationType.CREATE, `repairSessions/${code}`);
    } finally {
      setSessionBusy(false);
    }
  }, [identifiedDefectIds, isDemoMode, studentName, userId]);

  const handleJoinSession = useCallback(
    async (rawCode: string) => {
      if (isDemoMode || !userId) {
        setSessionError('Sign in with Google to join a live Repair Session.');
        return;
      }
      const code = rawCode.trim().toUpperCase();
      if (!code || !/^[A-Z0-9\-]+$/.test(code)) {
        setSessionError('Enter a valid room code (e.g. BAY-7K4M).');
        return;
      }
      setSessionBusy(true);
      setSessionError(null);
      try {
        const ref = doc(db, 'repairSessions', code);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          setSessionError(`Session ${code} not found.`);
          return;
        }
        const existing = parseSessionDoc(snap.id, snap.data() as Record<string, unknown>);
        if (existing.hostId === userId || existing.guestId === userId) {
          setActiveSessionId(existing.id);
          return;
        }
        if (existing.status !== 'waiting' || existing.guestId) {
          setSessionError(`Session ${code} already has 2 students active.`);
          return;
        }
        const curPos = rigRef.current?.root.position;
        await updateDoc(ref, {
          guestId: userId,
          guestName: studentName.slice(0, 120) || 'Partner Student',
          participantIds: [existing.hostId, userId],
          status: 'active',
          guestTool: heldToolRef.current || '',
          guestAction: 'Joined Bay 04',
          guestDefectId: '',
          guestPosX: Number((curPos?.x ?? -1.2).toFixed(2)),
          guestPosZ: Number((curPos?.z ?? 2.95).toFixed(2)),
          lastEventText: `Joined session ${code}`,
          lastActorName: studentName.slice(0, 120) || 'Partner Student',
          updatedAt: serverTimestamp(),
        });
        setActiveSessionId(existing.id);
        setJoinCodeInput('');
        setStatusMessage(`Joined ${existing.hostName} in Repair Session ${code}!`);
      } catch (err) {
        setSessionError('Failed to join Repair Session.');
        handleFirestoreError(err, OperationType.UPDATE, `repairSessions/${code}`);
      } finally {
        setSessionBusy(false);
      }
    },
    [isDemoMode, studentName, userId]
  );

  const handleLeaveSession = useCallback(async () => {
    const sess = activeSessionRef.current;
    if (!sess || isDemoMode || !userId) {
      setActiveSessionId(null);
      setActiveSession(null);
      partnerStateRef.current.active = false;
      return;
    }
    setSessionBusy(true);
    try {
      if (sess.hostId === userId) {
        await updateDoc(doc(db, 'repairSessions', sess.id), {
          status: 'completed',
          hostAction: 'Closed session',
          lastEventText: 'Ended collaborative session',
          lastActorName: studentName.slice(0, 120),
          updatedAt: serverTimestamp(),
        });
      } else if (sess.guestId === userId) {
        await updateDoc(doc(db, 'repairSessions', sess.id), {
          guestId: '',
          guestName: '',
          participantIds: [sess.hostId],
          status: 'waiting',
          guestTool: '',
          guestAction: '',
          guestDefectId: '',
          lastEventText: 'Left Repair Bay session',
          lastActorName: studentName.slice(0, 120),
          updatedAt: serverTimestamp(),
        });
      }
      setActiveSessionId(null);
      setActiveSession(null);
      partnerStateRef.current.active = false;
      setStatusMessage('Left collaborative Repair Session.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `repairSessions/${sess.id}`);
    } finally {
      setSessionBusy(false);
    }
  }, [isDemoMode, studentName, userId]);

  const handleSelectEngineType = useCallback(
    (nextEngine: RepairEngineType) => {
      setActiveEngineType(nextEngine);
      if (activeSessionRef.current) {
        const eng = REPAIR_ENGINES.find((e) => e.id === nextEngine);
        void syncSessionPatch({
          engineType: nextEngine,
          action: `Switched to ${eng?.name || nextEngine}`,
          eventText: `Mounted ${eng?.name || nextEngine} on Bay 04 stand`,
        });
      }
    },
    [syncSessionPatch]
  );

  const activeDefect: EngineDefectSpec = useMemo(
    () => activeDefects.find((d) => d.id === selectedDefectId) || activeDefects[0],
    [activeDefects, selectedDefectId]
  );

  const heldToolSpec = useMemo(
    () => REPAIR_TOOLS.find((t) => t.id === heldToolId) || null,
    [heldToolId]
  );

  const allRepaired = repairedIds.length === activeDefects.length;
  const fodCleared = allRepaired && heldToolId === null;

  // Swap 3D tool mesh in mechanic's hand & update FOD shadow tray visibility
  const equipToolImmediate = useCallback(
    (toolId: RepairToolId | null) => {
      const rig = rigRef.current;
      const tray = trayToolMeshesRef.current;
      if (!rig || !tray) return;

      // Return previous tool visually to tray
      if (heldMeshRef.current) {
        rig.rightHandSocket.remove(heldMeshRef.current);
        heldMeshRef.current.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.geometry.dispose();
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => m.dispose());
            } else {
              mesh.material.dispose();
            }
          }
        });
        heldMeshRef.current = null;
      }

      (Object.keys(tray) as RepairToolId[]).forEach((id) => {
        tray[id].visible = id !== toolId && id !== partnerStateRef.current.toolId;
      });

      if (toolId) {
        const handMesh = buildToolMesh(toolId);
        handMesh.scale.setScalar(1.08);
        rig.rightHandSocket.add(handMesh);
        heldMeshRef.current = handMesh;
        playMechanicSound(audioCtxRef, soundEnabledRef.current, 'grab');
      } else {
        playMechanicSound(audioCtxRef, soundEnabledRef.current, 'return');
      }

      heldToolRef.current = toolId;
      setHeldToolId(toolId);
      isRepairingRef.current = false;
      setIsRepairing(false);
      repairProgressRef.current = 0;
      setRepairProgress(0);

      if (activeSessionRef.current) {
        const spec = toolId ? REPAIR_TOOLS.find((t) => t.id === toolId) : null;
        void syncSessionPatch({
          toolId,
          action: spec ? `Holding ${spec.shortName}` : 'Hands empty (FOD Safe)',
          eventText: spec ? `Grabbed ${spec.shortName}` : 'Returned tool to FOD shadow tray',
        });
      }
    },
    [syncSessionPatch]
  );

  const walkToTrolleyAndHandleTool = useCallback(
    (targetToolId: RepairToolId | 'return-only') => {
      const execute = () => {
        if (targetToolId === 'return-only') {
          if (heldToolRef.current) {
            const prevName =
              REPAIR_TOOLS.find((t) => t.id === heldToolRef.current)?.shortName || 'tool';
            equipToolImmediate(null);
            setStatusMessage(
              `Returned ${prevName} to shadow tray — FOD tool accountability verified.`
            );
          }
          return;
        }

        if (heldToolRef.current === targetToolId) {
          const prevName =
            REPAIR_TOOLS.find((t) => t.id === targetToolId)?.shortName || 'tool';
          equipToolImmediate(null);
          setStatusMessage(`Returned ${prevName} to FOD shadow tray.`);
        } else {
          const spec = REPAIR_TOOLS.find((t) => t.id === targetToolId)!;
          equipToolImmediate(targetToolId);
          setStatusMessage(
            `Grabbed ${spec.name} (${spec.specLabel}). Walk to matching engine defect to repair.`
          );
        }
      };

      const rig = rigRef.current;
      if (rig && rig.root.position.distanceTo(TROLLEY_STAND_POS) < 1.15) {
        execute();
        return;
      }

      setStatusMessage('Walking to FOD tool trolley...');
      isRepairingRef.current = false;
      setIsRepairing(false);
      walkCmdRef.current = {
        target: TROLLEY_STAND_POS.clone(),
        lookAt: TROLLEY_POS.clone(),
        onArrive: execute,
      };
    },
    [equipToolImmediate]
  );

  const walkToDefect = useCallback(
    (defect: EngineDefectSpec, autoStartRepair = false) => {
      setSelectedDefectId(defect.id);
      selectedDefectRef.current = defect.id;
      repairProgressRef.current = 0;
      setRepairProgress(0);
      isRepairingRef.current = false;
      setIsRepairing(false);

      // Mark defect as identified locally & in collaborative session
      setIdentifiedDefectIds((prev) => {
        const next = prev.includes(defect.id) ? prev : [...prev, defect.id].slice(0, 40);
        if (activeSessionRef.current) {
          const baseIdentified = activeSessionRef.current.identifiedDefects;
          const mergedIdentified = baseIdentified.includes(defect.id)
            ? baseIdentified
            : [...baseIdentified, defect.id].slice(0, 40);
          void syncSessionPatch({
            identifiedDefects: mergedIdentified,
            defectId: defect.id,
            action: `Inspecting ${defect.code}`,
            eventText: baseIdentified.includes(defect.id)
              ? undefined
              : `Identified ${defect.code} (${defect.title})`,
          });
        }
        return next;
      });

      const onReach = () => {
        const doneList = repairedByEngineRef.current[activeEngineRef.current.id] || [];
        if (doneList.includes(defect.id)) {
          setStatusMessage(`${defect.code} (${defect.title}) is already serviceable.`);
          return;
        }
        const reqTool = REPAIR_TOOLS.find((t) => t.id === defect.requiredToolId)!;
        if (autoStartRepair) {
          if (heldToolRef.current === defect.requiredToolId) {
            isRepairingRef.current = true;
            setIsRepairing(true);
            setStatusMessage(`Repairing ${defect.code}: ${defect.actionVerb}...`);
            if (activeSessionRef.current) {
              void syncSessionPatch({
                defectId: defect.id,
                action: `Repairing ${defect.code}`,
                eventText: `Started ${defect.actionVerb} on ${defect.code}`,
              });
            }
          } else {
            setWrongToolCount((c) => c + 1);
            playMechanicSound(audioCtxRef, soundEnabledRef.current, 'error');
            setStatusMessage(
              `Wrong tool! ${defect.code} requires ${reqTool.name}. Click it on the red trolley.`
            );
          }
        } else {
          setStatusMessage(
            `Positioned at ${defect.zoneLabel} (${defect.code}). Required tool: ${reqTool.shortName}.`
          );
        }
      };

      const rig = rigRef.current;
      const standVec = new THREE.Vector3(...defect.standPos);
      const lookVec = new THREE.Vector3(...defect.defectWorldPos);

      if (rig && rig.root.position.distanceTo(standVec) < 0.75) {
        onReach();
        return;
      }

      setStatusMessage(`Walking to ${defect.zoneLabel} (${defect.code})...`);
      walkCmdRef.current = {
        target: standVec,
        lookAt: lookVec,
        onArrive: onReach,
      };
    },
    [syncSessionPatch]
  );

  const triggerRepairAction = useCallback(() => {
    const curDefects = activeEngineRef.current.defects;
    const doneList = repairedByEngineRef.current[activeEngineRef.current.id] || [];
    const targetDefect =
      nearDefectId && !doneList.includes(nearDefectId)
        ? curDefects.find((d) => d.id === nearDefectId) || activeDefect
        : activeDefect;

    if (targetDefect.id !== activeDefect.id) {
      setSelectedDefectId(targetDefect.id);
      selectedDefectRef.current = targetDefect.id;
    }

    if (doneList.includes(targetDefect.id)) {
      setStatusMessage(`${targetDefect.code} is already repaired & verified.`);
      return;
    }

    const reqTool = REPAIR_TOOLS.find((t) => t.id === targetDefect.requiredToolId)!;
    if (heldToolRef.current !== targetDefect.requiredToolId) {
      setWrongToolCount((c) => c + 1);
      playMechanicSound(audioCtxRef, soundEnabledRef.current, 'error');
      setStatusMessage(
        heldToolRef.current
          ? `Tool mismatch! Return current tool or grab ${reqTool.name} from trolley.`
          : `Hands empty! Grab ${reqTool.name} from the red tool trolley first.`
      );
      return;
    }

    const rig = rigRef.current;
    const standVec = new THREE.Vector3(...targetDefect.standPos);
    if (!rig || rig.root.position.distanceTo(standVec) > 0.95) {
      walkToDefect(targetDefect, true);
      return;
    }

    if (isRepairingRef.current) {
      isRepairingRef.current = false;
      setIsRepairing(false);
      if (activeSessionRef.current) {
        void syncSessionPatch({ action: `Standing by at ${targetDefect.code}` });
      }
    } else {
      isRepairingRef.current = true;
      setIsRepairing(true);
      setStatusMessage(`Performing ${targetDefect.actionVerb} on ${targetDefect.code}...`);
      if (activeSessionRef.current) {
        const baseId = activeSessionRef.current.identifiedDefects;
        const mergedId = baseId.includes(targetDefect.id)
          ? baseId
          : [...baseId, targetDefect.id].slice(0, 40);
        void syncSessionPatch({
          identifiedDefects: mergedId,
          defectId: targetDefect.id,
          action: `Repairing ${targetDefect.code}`,
          eventText: `Repairing ${targetDefect.code} with ${reqTool.shortName}`,
        });
      }
    }
  }, [activeDefect, nearDefectId, syncSessionPatch, walkToDefect]);

  const completeDefectRef = useRef<(defect: EngineDefectSpec) => void>(() => {});
  useEffect(() => {
    completeDefectRef.current = (defect: EngineDefectSpec) => {
      if (!activeSessionRef.current) return;
      const baseRepaired = activeSessionRef.current.repairedDefects;
      const mergedRepaired = baseRepaired.includes(defect.id)
        ? baseRepaired
        : [...baseRepaired, defect.id].slice(0, 40);
      const baseIdentified = activeSessionRef.current.identifiedDefects;
      const mergedIdentified = baseIdentified.includes(defect.id)
        ? baseIdentified
        : [...baseIdentified, defect.id].slice(0, 40);
      void syncSessionPatch({
        identifiedDefects: mergedIdentified,
        repairedDefects: mergedRepaired,
        defectId: defect.id,
        action: `Rectified ${defect.code}`,
        eventText: `Verified & repaired ${defect.code} (${defect.title})`,
      });
    };
  }, [syncSessionPatch]);

  const handleResetBay = useCallback(() => {
    equipToolImmediate(null);
    const engineId = activeEngineRef.current.id;
    const updatedMap = { ...repairedByEngineRef.current, [engineId]: [] };
    repairedByEngineRef.current = updatedMap;
    setRepairedByEngine(updatedMap);
    repairProgressRef.current = 0;
    setRepairProgress(0);
    isRepairingRef.current = false;
    setIsRepairing(false);
    setWrongToolCount(0);
    setSignedScoresByEngine((prev) => {
      const next = { ...prev };
      delete next[engineId];
      return next;
    });
    setSelectedDefectId(activeEngineRef.current.defects[0].id);
    setStatusMessage(
      `${activeEngineRef.current.name} Bay 04 reset. Grab a tool from the red trolley to begin inspection.`
    );

    activeEngineRef.current.defects.forEach((def) => {
      const h = defectVisualsRef.current[def.id];
      if (h) {
        h.faultGroup.visible = true;
        h.repairedGroup.visible = false;
        const mat = h.ringMesh.material as THREE.MeshStandardMaterial;
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xd97706);
      }
    });

    resetBayTriggerRef.current?.();

    if (activeSessionRef.current) {
      const prefixSet = new Set(activeEngineRef.current.defects.map((d) => d.id));
      const keptRepaired = activeSessionRef.current.repairedDefects.filter((id) => !prefixSet.has(id));
      const keptIdentified = activeSessionRef.current.identifiedDefects.filter((id) => !prefixSet.has(id));
      setIdentifiedDefectIds(keptIdentified);
      void syncSessionPatch({
        repairedDefects: keptRepaired,
        identifiedDefects: keptIdentified,
        toolId: null,
        action: `Reset ${activeEngineRef.current.name} bay`,
        eventText: `Reset ${activeEngineRef.current.name} Bay 04 defects`,
      });
    }
  }, [equipToolImmediate, syncSessionPatch]);

  const ppeReady =
    ppeChecks.eyewear && ppeChecks.esd && ppeChecks.shadowBoard && ppeChecks.ammAwareness;

  const TARGET_REMOVAL_SEQUENCE = [
    'Isolate electrical/fuel systems & place warning lockout tags',
    'Perform pre-removal visual documentation & mark alignment',
    'Remove component & cap open fluid/air ports against FOD',
    'Inspect mating flanges, seals, and mounting studs',
    'Install serviceable unit & verify duplicate/shadow-board count',
  ];

  const moveConceptStep = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= conceptSequence.length) return;
    const copy = [...conceptSequence];
    const tmp = copy[idx];
    copy[idx] = copy[nextIdx];
    copy[nextIdx] = tmp;
    playSound('toolLatch');
    setConceptSequence(copy);
    setSequenceVerified(null);
  };

  const checkConceptSequence = () => {
    const ok = TARGET_REMOVAL_SEQUENCE.every((step, i) => conceptSequence[i] === step);
    setSequenceVerified(ok);
    playSound(ok ? 'repairComplete' : 'incorrect');
  };

  const handleSignOffWorkOrder = useCallback(() => {
    if (!fodCleared || workOrderSigned) return;
    if (!ppeReady) {
      playSound('incorrect');
      setStatusMessage(
        'Complete the Pre-Repair PPE & FOD Safety Gate checklist above before signing off!'
      );
      return;
    }
    const penalty = Math.min(20, wrongToolCount * 4);
    const marksAwarded = Math.max(75, 100 - penalty);
    const payload: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'> = {
      studentName,
      engineModel: `${activeEngine.name} (${activeEngine.categoryLabel} Bay 04)`,
      category: '3D Hangar Defect Rectification',
      marksAwarded,
      defectsIdentified: activeDefects.length,
      totalItems: activeDefects.length,
      observations: `Completed ${activeDefects.length}/${activeDefects.length} interactive ${activeEngine.categoryLabel.toLowerCase()} repairs on ${activeEngine.name} with PPE & FOD tray accountability verified. Mismatches: ${wrongToolCount}.`,
      overallAssessment:
        marksAwarded >= 92
          ? `Zero-FOD ${activeEngine.name} Sign-Off`
          : `${activeEngine.name} Repairs Verified`,
    };
    setSignedScoresByEngine((prev) => ({ ...prev, [activeEngine.id]: marksAwarded }));
    playMechanicSound(audioCtxRef, soundEnabledRef.current, 'complete');
    playSound('repairComplete');
    setStatusMessage(
      `${activeEngine.name} work order signed off (${marksAwarded}% score synced to Leaderboard!).`
    );
    onSubmitReport(payload);
  }, [activeDefects.length, activeEngine, fodCleared, onSubmitReport, playSound, ppeReady, studentName, workOrderSigned, wrongToolCount]);

  // Keyboard bindings (WASD / Arrows / E / F / H)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keysPressedRef.current.add(k);
        // Manual keyboard movement cancels auto-walk
        walkCmdRef.current = null;
      } else if (k === 'e') {
        if (heldToolRef.current) {
          walkToTrolleyAndHandleTool('return-only');
        } else {
          const req =
            activeEngineRef.current.defects.find((d) => d.id === selectedDefectRef.current)
              ?.requiredToolId || 'blend-stone';
          walkToTrolleyAndHandleTool(req);
        }
      } else if (k === 'f' || k === ' ') {
        e.preventDefault();
        triggerRepairAction();
      } else if (k === 'h') {
        setControlsOpen((v) => !v);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerRepairAction, walkToTrolleyAndHandleTool]);

  // Isolated Three.js scene lifecycle
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const test = document.createElement('canvas');
      const gl = test.getContext('webgl2') || test.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 920;
    const height = container.clientHeight || 580;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1628);
    scene.fog = new THREE.FogExp2(0x0b1628, 0.032);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(-1.6, 3.2, 6.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    maxAnisotropyRef.current = maxAnisotropy;

    // Calibrated Industrial Hangar Lighting Rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.8);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.35);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const bayLamp = new THREE.PointLight(0xfffbeb, 1.5, 11);
    bayLamp.position.set(-0.2, 4.6, 1.5);
    scene.add(bayLamp);

    // Hangar, Dynamic Engine Host, FOD Trolley, Character, Dynamic Defects Host
    const hangarGroup = buildHangarEnvironment(maxAnisotropy);
    scene.add(hangarGroup);

    const engineHost = new THREE.Group();
    scene.add(engineHost);
    engineHostRef.current = engineHost;

    const defectsHost = new THREE.Group();
    scene.add(defectsHost);
    defectsHostRef.current = defectsHost;

    const processHost = new THREE.Group();
    processHost.visible = showProcessFlowRef.current;
    scene.add(processHost);
    processHostRef.current = processHost;

    const initialEngine = activeEngineRef.current;
    const { group: standGroup, fanRotor } = buildEngineStandAndTurbofan(
      maxAnisotropy,
      initialEngine.id
    );
    engineHost.add(standGroup);
    fanRotorRef.current = fanRotor;

    const initProc = buildEngineProcessVisuals(initialEngine.id, 1.68);
    processHost.add(initProc.root);
    processVisualRef.current = initProc;

    const { trolleyGroup, trayToolMeshes } = buildToolTrolley(maxAnisotropy);
    scene.add(trolleyGroup);
    trayToolMeshesRef.current = trayToolMeshes;

    const rig = buildMechanicCharacter('primary');
    rig.root.position.set(-2.2, 0, 2.75);
    rig.root.rotation.y = Math.PI * 0.85;
    scene.add(rig.root);
    rigRef.current = rig;

    const partnerRig = buildMechanicCharacter('partner');
    partnerRig.root.position.set(-1.2, 0, 2.95);
    partnerRig.root.rotation.y = Math.PI * 0.85;
    partnerRig.root.visible = false;
    scene.add(partnerRig.root);
    partnerRigRef.current = partnerRig;

    const initialDone = repairedByEngineRef.current[initialEngine.id] || [];
    const defectVisuals: Record<string, DefectVisualHandles> = {};
    initialEngine.defects.forEach((def) => {
      const h = buildDefectVisuals(def);
      const done = initialDone.includes(def.id);
      h.faultGroup.visible = !done;
      h.repairedGroup.visible = done;
      h.ringMesh.visible = showDefectMarkersRef.current;
      if (done) {
        const ringMat = h.ringMesh.material as THREE.MeshStandardMaterial;
        ringMat.color.setHex(0x10b981);
        ringMat.emissive.setHex(0x059669);
      }
      defectsHost.add(h.root);
      defectVisuals[def.id] = h;
    });
    defectVisualsRef.current = defectVisuals;

    // Floor click-to-move destination indicator
    const destRingGeo = new THREE.RingGeometry(0.18, 0.25, 24);
    destRingGeo.rotateX(-Math.PI / 2);
    const destRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const destRing = new THREE.Mesh(destRingGeo, destRingMat);
    destRing.position.y = 0.015;
    destRing.visible = false;
    scene.add(destRing);

    // Pre-allocated 64-particle spark emitter for realistic grinding/torque feedback
    const SPARK_COUNT = 64;
    const sparkPosArr = new Float32Array(SPARK_COUNT * 3);
    const sparkVelArr = new Float32Array(SPARK_COUNT * 3);
    const sparkLifeArr = new Float32Array(SPARK_COUNT);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPosArr, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xfbbf24,
      size: 0.065,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    sparkPoints.visible = false;
    sparkPoints.frustumCulled = false;
    scene.add(sparkPoints);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.6;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(-1.3, 1.35, 0.9);

    resetBayTriggerRef.current = () => {
      rig.root.position.set(-2.2, 0, 2.75);
      rig.root.rotation.y = Math.PI * 0.85;
      walkCmdRef.current = null;
      destRing.visible = false;
      camera.position.set(-1.6, 3.2, 6.2);
      controls.target.set(-1.3, 1.35, 0.9);
    };

    // Pointer picking: tools, defects, or walkable floor
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      // 1. Check clickable tools on red trolley
      const toolHits = raycaster.intersectObjects(trolleyGroup.children, true);
      const hitToolObj = toolHits.find((h) => Boolean(h.object.userData.toolId));
      if (hitToolObj) {
        const toolId = hitToolObj.object.userData.toolId as RepairToolId;
        walkToTrolleyAndHandleTool(toolId);
        return;
      }

      // 2. Check clickable engine defects
      const defectRoots = Object.values(defectVisualsRef.current).map((d) => d.root);
      const defHits = raycaster.intersectObjects(defectRoots, true);
      const hitDef = defHits.find((h) => Boolean(h.object.userData.defectId));
      if (hitDef) {
        const defId = hitDef.object.userData.defectId as string;
        const spec = activeEngineRef.current.defects.find((d) => d.id === defId);
        if (spec) {
          walkToDefect(spec, false);
          return;
        }
      }

      // 3. Walkable floor click-to-move
      const floorHits = raycaster.intersectObjects(hangarGroup.children, true);
      const hitFloor = floorHits.find((h) => Boolean(h.object.userData.isWalkableFloor));
      if (hitFloor) {
        const dest = hitFloor.point.clone();
        dest.y = 0;
        resolveCollision(dest);
        destRing.position.set(dest.x, 0.015, dest.z);
        destRing.visible = true;
        isRepairingRef.current = false;
        setIsRepairing(false);
        walkCmdRef.current = { target: dest };
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || 920;
      const h = container.clientHeight || 580;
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
    let elapsed = 0;
    let walkPhase = 0;
    let partnerWalkPhase = 0;
    let soundPulseTimer = 0;
    let uiSyncTimer = 0;
    const clock = new THREE.Clock();
    const _partnerTarget = new THREE.Vector3();
    const _partnerDelta = new THREE.Vector3();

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

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;
      uiSyncTimer += dt;

      // Spin fan/propeller faster during Engine Process Flow test run; slow windmill otherwise
      const curEngine = activeEngineRef.current;
      const curDefects = curEngine.defects;
      const activeDef =
        curDefects.find((d) => d.id === selectedDefectRef.current) || curDefects[0];
      if (
        fanRotorRef.current &&
        !(isRepairingRef.current && activeDef.visualKind === 'blade-nick')
      ) {
        fanRotorRef.current.rotation.x += dt * (showProcessFlowRef.current ? 5.8 : 0.18);
      }

      if (processHostRef.current) {
        processHostRef.current.visible = showProcessFlowRef.current;
        if (showProcessFlowRef.current && processVisualRef.current) {
          processVisualRef.current.update(dt, elapsed, processStageIndexRef.current);
        }
      }

      // 1. Character movement (keyboard WASD/Arrows or click/station walk command)
      let isMoving = false;
      _moveDir.set(0, 0, 0);

      const keys = keysPressedRef.current;
      if (keys.size > 0) {
        camera.getWorldDirection(_camForward);
        _camForward.y = 0;
        if (_camForward.lengthSq() > 0.0001) _camForward.normalize();
        _camRight.crossVectors(_camForward, _upAxis).normalize();

        if (keys.has('w') || keys.has('arrowup')) _moveDir.add(_camForward);
        if (keys.has('s') || keys.has('arrowdown')) _moveDir.sub(_camForward);
        if (keys.has('d') || keys.has('arrowright')) _moveDir.add(_camRight);
        if (keys.has('a') || keys.has('arrowleft')) _moveDir.sub(_camRight);

        if (_moveDir.lengthSq() > 0.001) {
          _moveDir.normalize();
          destRing.visible = false;
          isRepairingRef.current = false;
          isMoving = true;
        }
      } else if (walkCmdRef.current) {
        const cmd = walkCmdRef.current;
        _moveDir.subVectors(cmd.target, rig.root.position);
        _moveDir.y = 0;
        const dist = _moveDir.length();
        if (dist <= 0.14) {
          rig.root.position.x = cmd.target.x;
          rig.root.position.z = cmd.target.z;
          destRing.visible = false;
          if (cmd.lookAt) {
            _targetWorld.set(cmd.lookAt.x, 0, cmd.lookAt.z);
            _charPosVec.set(rig.root.position.x, 0, rig.root.position.z);
            _lookMat.lookAt(_targetWorld, _charPosVec, _upAxis);
            _targetQuat.setFromRotationMatrix(_lookMat);
            rig.root.quaternion.copy(_targetQuat);
          }
          const cb = cmd.onArrive;
          walkCmdRef.current = null;
          if (cb) cb();
        } else {
          _moveDir.divideScalar(dist);
          isMoving = true;
        }
      }

      if (isMoving) {
        const walkSpeed = 2.75;
        _camFollowDelta.copy(_moveDir).multiplyScalar(walkSpeed * dt);
        const oldX = rig.root.position.x;
        const oldZ = rig.root.position.z;
        rig.root.position.add(_camFollowDelta);
        resolveCollision(rig.root.position);

        // Gently keep camera tracking the technician across the bay
        const movedX = rig.root.position.x - oldX;
        const movedZ = rig.root.position.z - oldZ;
        camera.position.x += movedX * 0.45;
        camera.position.z += movedZ * 0.45;
        controls.target.x += movedX * 0.45;
        controls.target.z += movedZ * 0.45;

        // Smooth yaw toward travel direction
        _yZero.copy(rig.root.position).add(_moveDir);
        _lookMat.lookAt(_yZero, rig.root.position, _upAxis);
        _targetQuat.setFromRotationMatrix(_lookMat);
        rig.root.quaternion.slerp(_targetQuat, Math.min(1, dt * 11));

        walkPhase += dt * 10.5;
        rig.leftLeg.rotation.x = Math.sin(walkPhase) * 0.52;
        rig.rightLeg.rotation.x = -Math.sin(walkPhase) * 0.52;
        rig.leftArm.rotation.x = -Math.sin(walkPhase) * 0.36;
        rig.hips.position.y = 0.88 + Math.abs(Math.sin(walkPhase)) * 0.035;
      } else {
        rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, dt);
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 10, dt);
        rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0, 10, dt);
        rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, 0.88, 10, dt);
      }

      // 2. Right arm tool-carrying & active repairing animation + sparks
      if (isRepairingRef.current && !isMoving) {
        // Face active defect smoothly
        _targetWorld.set(activeDef.defectWorldPos[0], 0, activeDef.defectWorldPos[2]);
        _charPosVec.set(rig.root.position.x, 0, rig.root.position.z);
        _lookMat.lookAt(_targetWorld, _charPosVec, _upAxis);
        _targetQuat.setFromRotationMatrix(_lookMat);
        rig.root.quaternion.slerp(_targetQuat, Math.min(1, dt * 9));

        const toolId = activeDef.requiredToolId;
        // Raise arm toward engine stand height
        const heightBoost = activeDef.defectWorldPos[1] > 1.8 ? -1.45 : -0.95;
        if (toolId === 'torque-wrench') {
          rig.rightArm.rotation.x = heightBoost + Math.sin(elapsed * 11) * 0.28;
          rig.rightForearm.rotation.x = -0.55 + Math.cos(elapsed * 11) * 0.2;
          rig.rightArm.rotation.z = 0;
        } else if (toolId === 'blend-stone') {
          rig.rightArm.rotation.x = heightBoost + Math.sin(elapsed * 22) * 0.08;
          rig.rightForearm.rotation.x = -0.45;
          rig.rightArm.rotation.z = Math.cos(elapsed * 18) * 0.12;
        } else if (toolId === 'lockwire-pliers') {
          rig.rightArm.rotation.x = heightBoost;
          rig.rightForearm.rotation.x = -0.7;
          rig.rightForearm.rotation.z = Math.sin(elapsed * 20) * 0.35;
        } else {
          rig.rightArm.rotation.x = heightBoost + Math.sin(elapsed * 5) * 0.06;
          rig.rightForearm.rotation.x = -0.6;
          rig.rightArm.rotation.z = 0;
        }

        // Advance repair progress
        const nextProg = Math.min(
          1,
          repairProgressRef.current + dt / Math.max(activeDef.repairDurationSec, 1)
        );
        repairProgressRef.current = nextProg;

        // Periodic tool sound pulse
        soundPulseTimer += dt;
        if (soundPulseTimer >= 0.24) {
          soundPulseTimer = 0;
          const snd: SoundKind =
            toolId === 'torque-wrench' || toolId === 'lockwire-pliers'
              ? 'ratchet'
              : toolId === 'blend-stone'
                ? 'grind'
                : 'beep';
          playMechanicSound(audioCtxRef, soundEnabledRef.current, snd);
        }

        // Emit sparks for mechanical tools
        const showSparks = toolId === 'blend-stone' || toolId === 'torque-wrench';
        sparkPoints.visible = showSparks;
        if (showSparks) {
          for (let i = 0; i < SPARK_COUNT; i++) {
            sparkLifeArr[i] -= dt * 2.2;
            if (sparkLifeArr[i] <= 0) {
              sparkLifeArr[i] = 0.25 + Math.random() * 0.45;
              sparkPosArr[i * 3] = activeDef.defectWorldPos[0];
              sparkPosArr[i * 3 + 1] = activeDef.defectWorldPos[1];
              sparkPosArr[i * 3 + 2] = activeDef.defectWorldPos[2];
              sparkVelArr[i * 3] = (Math.random() - 0.5) * 1.8;
              sparkVelArr[i * 3 + 1] = Math.random() * 1.4 - 0.2;
              sparkVelArr[i * 3 + 2] = (Math.random() - 0.3) * 1.8;
            } else {
              sparkVelArr[i * 3 + 1] -= 4.2 * dt;
              sparkPosArr[i * 3] += sparkVelArr[i * 3] * dt;
              sparkPosArr[i * 3 + 1] += sparkVelArr[i * 3 + 1] * dt;
              sparkPosArr[i * 3 + 2] += sparkVelArr[i * 3 + 2] * dt;
            }
          }
          (sparkGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        }

        if (nextProg >= 1) {
          isRepairingRef.current = false;
          setIsRepairing(false);
          setRepairProgress(1);
          sparkPoints.visible = false;

          // Update 3D defect mesh into repaired serviceable hardware
          const handles = defectVisualsRef.current[activeDef.id];
          if (handles) {
            handles.faultGroup.visible = false;
            handles.repairedGroup.visible = true;
            const ringMat = handles.ringMesh.material as THREE.MeshStandardMaterial;
            ringMat.color.setHex(0x10b981);
            ringMat.emissive.setHex(0x059669);
          }

          const currentList = repairedByEngineRef.current[curEngine.id] || [];
          if (!currentList.includes(activeDef.id)) {
            const updated = [...currentList, activeDef.id];
            const updatedMap = { ...repairedByEngineRef.current, [curEngine.id]: updated };
            repairedByEngineRef.current = updatedMap;
            setRepairedByEngine(updatedMap);
            playMechanicSound(audioCtxRef, soundEnabledRef.current, 'complete');
            completeDefectRef.current(activeDef);

            if (updated.length === curDefects.length) {
              setStatusMessage(
                `All ${curDefects.length} defects rectified on ${curEngine.name}! Return the tool to the red trolley (FOD check) before signing off.`
              );
            } else {
              setStatusMessage(`Verified ${activeDef.code}: ${activeDef.repairedSummary}`);
            }
          }
        }
      } else {
        sparkPoints.visible = false;
        const carrying = Boolean(heldToolRef.current);
        const targetShoulder = carrying ? -0.52 : Math.sin(walkPhase) * (isMoving ? 0.34 : 0);
        const targetElbow = carrying ? -0.78 : -0.1;
        rig.rightArm.rotation.x = THREE.MathUtils.damp(
          rig.rightArm.rotation.x,
          targetShoulder,
          10,
          dt
        );
        rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0, 10, dt);
        rig.rightForearm.rotation.x = THREE.MathUtils.damp(
          rig.rightForearm.rotation.x,
          targetElbow,
          10,
          dt
        );
        rig.rightForearm.rotation.z = THREE.MathUtils.damp(
          rig.rightForearm.rotation.z,
          0,
          10,
          dt
        );
      }

      // 2b. Partner Mechanic Real-Time 3D Presence & Tool Animation
      const pState = partnerStateRef.current;
      partnerRig.root.visible = pState.active;
      if (pState.active) {
        if (partnerHeldToolIdRef.current !== pState.toolId) {
          if (partnerHeldMeshRef.current) {
            partnerRig.rightHandSocket.remove(partnerHeldMeshRef.current);
            partnerHeldMeshRef.current.traverse((obj) => {
              const mesh = obj as THREE.Mesh;
              if (mesh.isMesh) {
                mesh.geometry.dispose();
                if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
                else mesh.material.dispose();
              }
            });
            partnerHeldMeshRef.current = null;
          }
          if (pState.toolId) {
            const pm = buildToolMesh(pState.toolId);
            pm.scale.setScalar(1.08);
            partnerRig.rightHandSocket.add(pm);
            partnerHeldMeshRef.current = pm;
          }
          partnerHeldToolIdRef.current = pState.toolId;
          if (trayToolMeshesRef.current) {
            (Object.keys(trayToolMeshesRef.current) as RepairToolId[]).forEach((id) => {
              trayToolMeshesRef.current![id].visible = id !== heldToolRef.current && id !== pState.toolId;
            });
          }
        }

        _partnerTarget.set(pState.posX, 0, pState.posZ);
        _partnerDelta.subVectors(_partnerTarget, partnerRig.root.position);
        _partnerDelta.y = 0;
        const pDist = _partnerDelta.length();
        const partnerMoving = pDist > 0.08;
        if (partnerMoving) {
          const step = Math.min(pDist, 3.2 * dt);
          _partnerDelta.normalize();
          partnerRig.root.position.addScaledVector(_partnerDelta, step);
          _yZero.copy(partnerRig.root.position).add(_partnerDelta);
          _lookMat.lookAt(_yZero, partnerRig.root.position, _upAxis);
          _targetQuat.setFromRotationMatrix(_lookMat);
          partnerRig.root.quaternion.slerp(_targetQuat, Math.min(1, dt * 10));

          partnerWalkPhase += dt * 10.5;
          partnerRig.leftLeg.rotation.x = Math.sin(partnerWalkPhase) * 0.5;
          partnerRig.rightLeg.rotation.x = -Math.sin(partnerWalkPhase) * 0.5;
          partnerRig.leftArm.rotation.x = -Math.sin(partnerWalkPhase) * 0.34;
          partnerRig.hips.position.y = 0.88 + Math.abs(Math.sin(partnerWalkPhase)) * 0.032;
        } else {
          partnerRig.leftLeg.rotation.x = THREE.MathUtils.damp(partnerRig.leftLeg.rotation.x, 0, 10, dt);
          partnerRig.rightLeg.rotation.x = THREE.MathUtils.damp(partnerRig.rightLeg.rotation.x, 0, 10, dt);
          partnerRig.leftArm.rotation.x = THREE.MathUtils.damp(partnerRig.leftArm.rotation.x, 0, 10, dt);
          partnerRig.hips.position.y = THREE.MathUtils.damp(partnerRig.hips.position.y, 0.88, 10, dt);
        }

        const partnerRepairing = pState.action.startsWith('Repairing') && !partnerMoving;
        if (partnerRepairing) {
          const pDef = curDefects.find((d) => d.id === pState.defectId);
          if (pDef) {
            _targetWorld.set(pDef.defectWorldPos[0], 0, pDef.defectWorldPos[2]);
            _lookMat.lookAt(_targetWorld, partnerRig.root.position, _upAxis);
            _targetQuat.setFromRotationMatrix(_lookMat);
            partnerRig.root.quaternion.slerp(_targetQuat, Math.min(1, dt * 9));
          }
          partnerRig.rightArm.rotation.x = -1.1 + Math.sin(elapsed * 12) * 0.24;
          partnerRig.rightForearm.rotation.x = -0.58 + Math.cos(elapsed * 12) * 0.16;
        } else {
          const pCarry = Boolean(pState.toolId);
          partnerRig.rightArm.rotation.x = THREE.MathUtils.damp(
            partnerRig.rightArm.rotation.x,
            pCarry ? -0.52 : 0,
            10,
            dt
          );
          partnerRig.rightForearm.rotation.x = THREE.MathUtils.damp(
            partnerRig.rightForearm.rotation.x,
            pCarry ? -0.78 : -0.1,
            10,
            dt
          );
        }
      }

      // Gentle beacon spin on unrepaired defect rings (when markers enabled)
      const doneForEngine = repairedByEngineRef.current[curEngine.id] || [];
      curDefects.forEach((def, idx) => {
        const h = defectVisualsRef.current[def.id];
        if (!h) return;
        h.ringMesh.visible = showDefectMarkersRef.current;
        if (!showDefectMarkersRef.current) return;
        const done = doneForEngine.includes(def.id);
        if (!done) {
          h.ringMesh.rotation.y = elapsed * 1.4 + idx;
          h.ringMesh.scale.setScalar(
            selectedDefectRef.current === def.id ? 1.15 + Math.sin(elapsed * 4) * 0.08 : 0.92
          );
        } else {
          h.ringMesh.rotation.y = 0;
          h.ringMesh.scale.setScalar(0.85);
        }
      });

      // Throttled HUD state sync (~12 Hz) for proximity, live repair bar & multiplayer pos
      if (uiSyncTimer >= 0.08) {
        uiSyncTimer = 0;
        const closeTrolley = rig.root.position.distanceTo(TROLLEY_STAND_POS) < 1.2;
        setNearTrolley(closeTrolley);

        let closestDef: string | null = null;
        let closestDist = 1.15;
        for (const d of curDefects) {
          _charPosVec.set(...d.standPos);
          const dist = rig.root.position.distanceTo(_charPosVec);
          if (dist < closestDist) {
            closestDist = dist;
            closestDef = d.id;
          }
        }
        setNearDefectId(closestDef);
        if (isRepairingRef.current) {
          setRepairProgress(repairProgressRef.current);
        }

        if (activeSessionRef.current) {
          const nowMs = performance.now();
          const last = lastSyncedPosRef.current;
          const movedSq =
            (rig.root.position.x - last.x) * (rig.root.position.x - last.x) +
            (rig.root.position.z - last.z) * (rig.root.position.z - last.z);
          if (nowMs - last.at >= 320 && movedSq > 0.025) {
            lastSyncedPosRef.current = {
              x: rig.root.position.x,
              z: rig.root.position.z,
              at: nowMs,
            };
            syncSessionPositionRef.current(rig.root.position.x, rig.root.position.z);
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      envTex.dispose();

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh || (obj as THREE.Points).isPoints) {
          mesh.geometry?.dispose();
          const mat = mesh.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => {
              if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
              m.dispose();
            });
          } else if (mat) {
            if ('map' in mat && mat.map) (mat.map as THREE.Texture).dispose();
            mat.dispose();
          }
        }
      });

      renderer.dispose();
      engineHostRef.current = null;
      defectsHostRef.current = null;
      processHostRef.current = null;
      processVisualRef.current = null;
      fanRotorRef.current = null;
      partnerRigRef.current = null;
      partnerHeldMeshRef.current = null;
      partnerHeldToolIdRef.current = null;
      defectVisualsRef.current = {};
      if (container) container.innerHTML = '';
    };
  }, [walkToDefect, walkToTrolleyAndHandleTool]);

  // Swap 3D engine geometry, 7 defect assemblies, and process flow particles dynamically when engine type changes
  useEffect(() => {
    const engineHost = engineHostRef.current;
    const defectsHost = defectsHostRef.current;
    const processHost = processHostRef.current;
    if (!engineHost || !defectsHost) return;

    walkCmdRef.current = null;
    isRepairingRef.current = false;
    setIsRepairing(false);
    repairProgressRef.current = 0;
    setRepairProgress(0);
    setProcessStageIndex(0);

    disposeGroupChildren(engineHost);
    disposeGroupChildren(defectsHost);
    disposeGroupChildren(processHost);

    const { group: standGroup, fanRotor } = buildEngineStandAndTurbofan(
      maxAnisotropyRef.current,
      activeEngine.id
    );
    engineHost.add(standGroup);
    fanRotorRef.current = fanRotor;

    if (processHost) {
      const nextProc = buildEngineProcessVisuals(activeEngine.id, 1.68);
      processHost.add(nextProc.root);
      processVisualRef.current = nextProc;
      processHost.visible = showProcessFlowRef.current;
    }

    const doneIds = repairedByEngineRef.current[activeEngine.id] || [];
    const nextVisuals: Record<string, DefectVisualHandles> = {};
    activeEngine.defects.forEach((def) => {
      const h = buildDefectVisuals(def);
      const done = doneIds.includes(def.id);
      h.faultGroup.visible = !done;
      h.repairedGroup.visible = done;
      h.ringMesh.visible = showDefectMarkersRef.current;
      if (done) {
        const ringMat = h.ringMesh.material as THREE.MeshStandardMaterial;
        ringMat.color.setHex(0x10b981);
        ringMat.emissive.setHex(0x059669);
      }
      defectsHost.add(h.root);
      nextVisuals[def.id] = h;
    });
    defectVisualsRef.current = nextVisuals;

    const firstPending =
      activeEngine.defects.find((d) => !doneIds.includes(d.id)) || activeEngine.defects[0];
    setSelectedDefectId(firstPending.id);
    selectedDefectRef.current = firstPending.id;
    setStatusMessage(
      `Mounted ${activeEngine.name} (${activeEngine.categoryLabel}) — ${activeEngine.defects.length} physical defects ready to inspect & repair.`
    );
  }, [activeEngine]);

  const activeIsRepaired = repairedIds.includes(activeDefect.id);
  const requiredTool = REPAIR_TOOLS.find((t) => t.id === activeDefect.requiredToolId)!;
  const toolMatchesActive = heldToolId === activeDefect.requiredToolId;

  const liveTelemetryLabel = useMemo(() => {
    const pct = Math.round(repairProgress * 100);
    if (activeDefect.requiredToolId === 'torque-wrench') {
      return `Torque: ${(repairProgress * 42).toFixed(1)} / 42.0 Nm`;
    }
    if (activeDefect.requiredToolId === 'multimeter') {
      return repairProgress >= 0.99 ? 'Continuity: 0.02 Ω Verified' : `Testing Continuity: ${pct}%`;
    }
    if (activeDefect.requiredToolId === 'blend-stone') {
      return `18,000 RPM Blend: ${pct}%`;
    }
    if (activeDefect.requiredToolId === 'lockwire-pliers') {
      return `Twists: ${Math.round(repairProgress * 7)} / 7 per inch`;
    }
    return `Borescope Scan: ${pct}%`;
  }, [activeDefect.requiredToolId, repairProgress]);

  const iAmHost = activeSession ? activeSession.hostId === userId : true;
  const partnerName = activeSession
    ? iAmHost
      ? activeSession.guestName
      : activeSession.hostName
    : '';
  const partnerToolId = activeSession
    ? ((iAmHost ? activeSession.guestTool : activeSession.hostTool) as RepairToolId | '')
    : '';
  const partnerToolSpec = partnerToolId
    ? REPAIR_TOOLS.find((t) => t.id === partnerToolId) || null
    : null;
  const partnerAction = activeSession
    ? iAmHost
      ? activeSession.guestAction
      : activeSession.hostAction
    : '';
  const partnerDefectId = activeSession
    ? iAmHost
      ? activeSession.guestDefectId
      : activeSession.hostDefectId
    : '';

  return (
    <div className="space-y-3">
      {/* Educational Aviation Safety Banner + Training Tools */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold">Simulated Hangar Training Exercise Only:</span> Practice FOD-controlled tool selection across all 5 engine types. Displayed torque/values are simulated — physical work requires an approved AMM and licensed engineer release.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setToolGuideOpen((o) => !o);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-sky-700" />
            Tool Guide
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setSequenceDrillOpen((o) => !o);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <ListOrdered className="w-3.5 h-3.5 text-sky-700" />
            Sequence Drill
          </button>
          <button
            type="button"
            onClick={() => setCoopPanelOpen((o) => !o)}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              activeSession
                ? 'bg-emerald-700 border-emerald-800 text-white'
                : 'bg-[#0B192C] border-slate-800 text-white hover:bg-slate-800'
            }`}
          >
            {activeSession ? <Radio className="w-3.5 h-3.5 text-emerald-300 animate-pulse" /> : <Users className="w-3.5 h-3.5 text-cyan-300" />}
            {activeSession
              ? `Live Co-Op · ${activeSession.sessionCode}`
              : 'Real-Time Repair Session'}
          </button>
        </div>
      </div>

      {/* Pre-Repair PPE & FOD Safety Gate */}
      <div className="p-3.5 rounded-2xl bg-[#0B192C] text-white border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className={`w-5 h-5 shrink-0 ${ppeReady ? 'text-emerald-400' : 'text-amber-400'}`} />
          <div>
            <div className="text-xs font-semibold">
              Pre-Repair PPE &amp; FOD Safety Gate{' '}
              <span className={ppeReady ? 'text-emerald-400' : 'text-amber-300'}>
                ({ppeReady ? 'Cleared for Sign-Off' : 'Required Before Sign-Off'})
              </span>
            </div>
            <div className="text-[11px] text-slate-300">
              Confirm hangar personal protective readiness and tool-tray discipline.
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {[
            { key: 'eyewear', label: 'Safety Glasses & Ear Protection' },
            { key: 'esd', label: 'Rings/Jewelry Removed' },
            { key: 'shadowBoard', label: 'Red Trolley Tool Count' },
            { key: 'ammAwareness', label: 'Simulation Disclaimer Read' },
          ].map((item) => {
            const checked = !!ppeChecks[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  playSound('click');
                  setPpeChecks((prev) => ({ ...prev, [item.key]: !prev[item.key] }));
                }}
                className={`px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  checked
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-medium'
                    : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-400'
                }`}
              >
                <Check className={`w-3 h-3 ${checked ? 'opacity-100' : 'opacity-30'}`} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tool & Equipment Identification Guide */}
      {toolGuideOpen && (
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Bay 04 Tool &amp; Equipment Identification Guide
              </h3>
              <p className="text-xs text-slate-500">
                Match each maintenance defect to its designated tool; wrong-tool selections simulate procedural damage risk.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setToolGuideOpen(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {REPAIR_TOOLS.map((tool) => (
              <div key={tool.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <div className="text-xs font-semibold text-[#0B192C]">{tool.name}</div>
                <div className="text-[11px] font-mono-num text-sky-700">{tool.specLabel}</div>
                <p className="text-xs text-slate-600">{tool.usage}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Removal & Installation Concept Sequence Drill */}
      {sequenceDrillOpen && (
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Removal &amp; Installation Concept Sequence Mode ({activeEngine.name})
              </h3>
              <p className="text-xs text-slate-500">
                Order the standard educational concept stages from Step 1 (Lockout) to Step 5 (Duplicate &amp; FOD Check).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSequenceDrillOpen(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="space-y-2">
            {conceptSequence.map((step, idx) => (
              <div
                key={step}
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-md bg-[#0B192C] text-white text-xs font-mono-num font-semibold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-medium text-slate-800">{step}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveConceptStep(idx, -1)}
                    className="p-1 rounded-lg border border-slate-300 bg-white text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === conceptSequence.length - 1}
                    onClick={() => moveConceptStep(idx, 1)}
                    className="p-1 rounded-lg border border-slate-300 bg-white text-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {sequenceVerified !== null && (
              <span
                className={`text-xs font-semibold ${
                  sequenceVerified ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {sequenceVerified
                  ? 'Correct concept sequence verified: Lockout -> Document -> Remove/Cap -> Inspect -> Install/Count.'
                  : 'Sequence mismatch: Always isolate & document before removing, cap open lines, then inspect seals before installation.'}
              </span>
            )}
            <button
              type="button"
              onClick={checkConceptSequence}
              className="aero-btn-primary px-4 py-2 text-xs font-semibold text-white rounded-xl cursor-pointer ml-auto"
            >
              Verify Concept Sequence
            </button>
          </div>
        </div>
      )}

      {/* Real-Time 2-Student Repair Session Panel */}
      {(coopPanelOpen || activeSession) && (
        <div className="p-3 sm:p-3.5 rounded-2xl bg-slate-900 border border-slate-700 text-white space-y-3">
          {isDemoMode ? (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="text-slate-300">
                <strong className="text-sky-300">Real-Time 2-Student Session:</strong> Sign out of Demo Mode and log in with Google so Firestore can synchronize identified defects, tool usage, and 3D mechanic positions live between two students.
              </div>
              <button
                type="button"
                onClick={() => setCoopPanelOpen(false)}
                className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-[11px] self-start cursor-pointer"
              >
                Close
              </button>
            </div>
          ) : activeSession ? (
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-semibold">
                    <Radio className="w-3.5 h-3.5 animate-pulse" />
                    Session {activeSession.sessionCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeSession.sessionCode).catch(() => {});
                      setCopiedCode(true);
                      window.setTimeout(() => setCopiedCode(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] text-slate-200 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedCode ? 'Copied' : 'Copy Code'}
                  </button>
                  <span className="text-[11px] text-slate-400">
                    Identified: <strong className="text-sky-300 font-mono-num">{identifiedDefectIds.length}</strong> · Repaired: <strong className="text-emerald-400 font-mono-num">{activeSession.repairedDefects.length}</strong>
                  </span>
                </div>

                <button
                  type="button"
                  disabled={sessionBusy}
                  onClick={() => void handleLeaveSession()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 text-[11px] font-medium cursor-pointer self-start sm:self-auto"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {iAmHost ? 'End Session' : 'Leave Session'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-sky-500/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sky-300">
                      You ({iAmHost ? 'Host' : 'Partner'}) · {studentName}
                    </span>
                    <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">
                      {heldToolSpec ? heldToolSpec.shortName : 'Hands Empty'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 truncate">
                    {isRepairing ? `Repairing ${activeDefect.code}` : `Selected ${activeDefect.code}`}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-amber-500/40">
                  {partnerName ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-amber-300">
                          Partner · {partnerName}
                        </span>
                        <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-800 text-amber-200">
                          {partnerToolSpec ? partnerToolSpec.shortName : 'Hands Empty'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1 truncate">
                        {partnerAction || 'In Hangar Bay 04'}
                      </div>
                    </>
                  ) : (
                    <div className="text-[11px] text-slate-300 flex items-center justify-between gap-2 h-full">
                      <span>Waiting for second student to join with code <strong className="text-amber-300 font-mono-num">{activeSession.sessionCode}</strong>...</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-white">
                    Real-Time Repair Session (2-Student Sync)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Share one engine bay with a coursemate to inspect defects, pass tools cleanly, and see each other&apos;s actions live.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={sessionBusy}
                  onClick={() => void handleCreateSession()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold cursor-pointer shrink-0 self-start sm:self-auto"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Create Room ({activeEngine.name})
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Enter Room Code (e.g. BAY-7K4M)"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 font-mono-num"
                />
                <button
                  type="button"
                  disabled={sessionBusy || !joinCodeInput.trim()}
                  onClick={() => void handleJoinSession(joinCodeInput)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-semibold cursor-pointer"
                >
                  Join Session
                </button>
              </div>

              {waitingSessions.length > 0 && (
                <div className="pt-1 border-t border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-medium text-slate-400">
                    Open Waiting Sessions ({waitingSessions.length}):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {waitingSessions.map((ws) => (
                      <button
                        key={ws.id}
                        type="button"
                        disabled={sessionBusy}
                        onClick={() => void handleJoinSession(ws.sessionCode)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 inline-flex items-center gap-2 cursor-pointer"
                      >
                        <span className="font-mono-num font-semibold text-sky-300">{ws.sessionCode}</span>
                        <span>{ws.hostName}</span>
                        <span className="text-slate-400">({ws.engineType})</span>
                        <span className="text-emerald-400 font-semibold">Join →</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {sessionError && (
                <div className="text-[11px] text-rose-300">{sessionError}</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5-Engine Type Selector Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {REPAIR_ENGINES.map((eng) => {
          const doneCount = (repairedByEngine[eng.id] || []).length;
          const totalCount = eng.defects.length;
          const isSelected = eng.id === activeEngineType;
          const complete = doneCount === totalCount;
          return (
            <button
              key={eng.id}
              type="button"
              onClick={() => handleSelectEngineType(eng.id)}
              className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer shrink-0 flex items-center gap-2.5 ${
                isSelected
                  ? 'bg-slate-900 border-sky-500 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-sky-300'
              }`}
            >
              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-sky-500">
                  {eng.categoryLabel}
                </div>
                <div className="text-xs font-semibold leading-tight">{eng.name}</div>
              </div>
              <span
                className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded-md font-semibold ${
                  complete
                    ? 'bg-emerald-500/20 text-emerald-500'
                    : isSelected
                      ? 'bg-slate-800 text-amber-300'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {doneCount}/{totalCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main 3D Repair Bay Stage */}
      <div
        ref={stageContainerRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 bg-[#0B1628] h-[100dvh] w-screen select-none'
            : 'relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0B1628] repair-stage-box select-none'
        }
      >
        {/* Isolated WebGL Canvas Container */}
        <div ref={canvasMountRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />

        {contextLost && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center text-white p-6 text-center z-30">
            <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
            <div className="font-semibold">WebGL Context Interrupted</div>
            <p className="text-xs text-slate-300 mt-1">
              Click Reset Bay to reinitialize the 3D hangar hardware context.
            </p>
            <button
              type="button"
              onClick={handleResetBay}
              className="mt-3 px-4 py-2 rounded-lg bg-sky-600 text-xs font-semibold cursor-pointer"
            >
              Reset Bay
            </button>
          </div>
        )}

        {/* Unified Top HUD Stack (Flex column prevents toast/card from ever overlapping buttons) */}
        <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex flex-col gap-1.5 pointer-events-none">
          {controlsOpen ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-slate-950/92 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-xs text-white">
                  <span className="font-semibold text-sky-300">
                    Bay 04 · {activeEngine.name}
                  </span>
                  {isFullscreen && (
                    <select
                      aria-label="Select engine type"
                      value={activeEngineType}
                      onChange={(e) => handleSelectEngineType(e.target.value as RepairEngineType)}
                      className="bg-slate-900 border border-slate-700 rounded-md px-1.5 py-0.5 text-[11px] text-slate-200 cursor-pointer"
                    >
                      {REPAIR_ENGINES.map((eng) => (
                        <option key={eng.id} value={eng.id}>
                          {eng.categoryLabel} · {eng.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <span className="text-slate-500">|</span>
                  <span className="font-mono-num">
                    <strong className={allRepaired ? 'text-emerald-400' : 'text-amber-300'}>
                      {repairedIds.length}/{activeDefects.length}
                    </strong>
                  </span>
                  <span className="text-slate-500 hidden sm:inline">|</span>
                  <span className="hidden sm:inline">
                    In Hand:{' '}
                    <strong className={heldToolSpec ? 'text-sky-300' : 'text-emerald-400'}>
                      {heldToolSpec ? heldToolSpec.shortName : 'Empty (FOD Safe)'}
                    </strong>
                  </span>
                  {activeSession && partnerName && (
                    <>
                      <span className="text-slate-500 hidden md:inline">|</span>
                      <span className="text-[11px] text-amber-300 font-medium">
                        Partner: {partnerName.split(' ')[0]} ·{' '}
                        {partnerToolSpec ? partnerToolSpec.shortName : 'Empty'}
                        {partnerAction ? ` · ${partnerAction}` : ''}
                      </span>
                    </>
                  )}
                </div>

                <div className="pointer-events-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowProcessFlow((p) => !p)}
                    title="Show 3D engine operating process"
                    className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                      showProcessFlow
                        ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                        : 'bg-slate-950/92 border-slate-700/80 text-slate-200 hover:text-white'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">
                      {showProcessFlow ? 'Process On' : 'Process'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDefectMarkers((m) => !m)}
                    title={showDefectMarkers ? 'Hide 3D defect beacon rings' : 'Show 3D defect beacon rings'}
                    className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                      showDefectMarkers
                        ? 'bg-slate-950/92 border-slate-700/80 text-amber-300 hover:text-white'
                        : 'bg-slate-900/90 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    {showDefectMarkers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span className="hidden md:inline">
                      {showDefectMarkers ? 'Markers On' : 'Markers Off'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isFullscreen;
                      setIsFullscreen(next);
                      if (next) {
                        const el = stageContainerRef.current as (HTMLDivElement & { requestFullscreen?: () => Promise<void> }) | null;
                        el?.requestFullscreen?.().catch(() => {});
                        (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape')?.catch(() => {});
                      } else {
                        if (document.fullscreenElement) {
                          document.exitFullscreen?.().catch(() => {});
                        }
                        (screen.orientation as unknown as { unlock?: () => void })?.unlock?.();
                      }
                      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
                    }}
                    title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen / Horizontal Mode'}
                    className="p-1.5 sm:p-2 rounded-xl bg-slate-950/92 border border-slate-700/80 text-slate-200 hover:text-white cursor-pointer"
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((s) => !s)}
                    title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                    className="p-1.5 sm:p-2 rounded-xl bg-slate-950/92 border border-slate-700/80 text-slate-200 hover:text-white cursor-pointer"
                  >
                    {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetBay}
                    title="Reset Bay"
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-slate-950/92 border border-slate-700/80 text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setControlsOpen(false)}
                    title="Hide UI overlays for full 3D perspective (H)"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950/92 border border-slate-700/80 text-xs font-medium text-sky-300 hover:text-white cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hide</span>
                  </button>
                </div>
              </div>

              {/* Status Toast (normal flow below top bar, never overlaps buttons) */}
              {!showProcessFlow && (
                <div className="flex justify-center">
                  <div className="max-w-2xl px-3 py-1 rounded-lg bg-slate-950/88 border border-slate-700/70 text-[11px] text-slate-200 text-center">
                    {statusMessage}
                  </div>
                </div>
              )}

              {/* Live 3D Engine Operating Process Inspector */}
              {showProcessFlow && (
                <div className="pointer-events-auto self-end w-full sm:w-[400px] bg-slate-950/92 border border-slate-700/85 rounded-2xl p-3 text-white space-y-2 shadow-xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-orange-400">
                        Live Engine Process · {activeEngine.categoryLabel}
                      </div>
                      <div className="text-xs font-semibold text-white truncate">
                        {activeProcess.cycleName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProcessAutoCycle((a) => !a)}
                      title={processAutoCycle ? 'Pause stage cycle' : 'Auto-cycle stages'}
                      className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-medium text-slate-200 hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {processAutoCycle ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      {processAutoCycle ? 'Cycling' : 'Paused'}
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    {activeProcess.stages.map((st, idx) => {
                      const active = idx === processStageIndex;
                      return (
                        <button
                          key={st.step}
                          type="button"
                          onClick={() => {
                            setProcessAutoCycle(false);
                            setProcessStageIndex(idx);
                          }}
                          className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                            active
                              ? 'bg-slate-800 border-sky-400 text-white'
                              : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Step {st.step}
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-sky-300">
                        {activeProcess.stages[processStageIndex].label}
                      </span>
                      <span className="font-mono-num text-[10px] text-amber-300">
                        {activeProcess.stages[processStageIndex].metrics}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {activeProcess.stages[processStageIndex].explanation}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-sky-400" /> Intake/Cold
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-amber-400" /> Compress
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-orange-500" /> Burn
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-red-500" /> Exhaust
                    </span>
                    {(activeEngineType === 'turboprop' || activeEngineType === 'turboshaft') && (
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" /> Shaft Drive
                      </span>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Ultra-minimal corner pill in Full Perspective mode */
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setShowProcessFlow((p) => !p)}
                title="Toggle 3D engine airflow process"
                className={`pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                  showProcessFlow
                    ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                    : 'bg-slate-950/75 border-slate-700/80 text-slate-200 hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Process</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !isFullscreen;
                  setIsFullscreen(next);
                  if (next) {
                    const el = stageContainerRef.current as (HTMLDivElement & { requestFullscreen?: () => Promise<void> }) | null;
                    el?.requestFullscreen?.().catch(() => {});
                    (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape')?.catch(() => {});
                  } else {
                    if (document.fullscreenElement) {
                      document.exitFullscreen?.().catch(() => {});
                    }
                    (screen.orientation as unknown as { unlock?: () => void })?.unlock?.();
                  }
                  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
                }}
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen / Horizontal Mode'}
                className="pointer-events-auto p-1.5 rounded-xl bg-slate-950/75 border border-slate-700/80 text-slate-200 hover:text-white cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setControlsOpen(true)}
                title="Show Tools, Defects & Controls (H)"
                className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/85 border border-sky-500/60 text-xs font-semibold text-sky-300 hover:text-white shadow-lg cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                Show UI
              </button>
            </div>
          )}
        </div>

        {/* Minimal Floating Action Prompt when UI is hidden */}
        {!controlsOpen && (nearDefectId || nearTrolley || isRepairing) && (
          <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2">
            {nearDefectId && !repairedIds.includes(nearDefectId) && (
              <button
                type="button"
                onClick={triggerRepairAction}
                className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold shadow-lg cursor-pointer inline-flex items-center gap-1.5"
              >
                <Hammer className="w-3.5 h-3.5" />
                {isRepairing ? liveTelemetryLabel : 'Repair Nearby Defect (F)'}
              </button>
            )}
            {nearTrolley && heldToolId && (
              <button
                type="button"
                onClick={() => walkToTrolleyAndHandleTool('return-only')}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold shadow-lg cursor-pointer inline-flex items-center gap-1.5"
              >
                <PackageCheck className="w-3.5 h-3.5" />
                Return {heldToolSpec?.shortName} (E)
              </button>
            )}
          </div>
        )}

        {/* Mobile Touch D-Pad (shown only when controlsOpen so Full Perspective is 100% clear) */}
        {controlsOpen && (
          <div className="lg:hidden absolute left-2.5 bottom-[208px] sm:bottom-[192px] [@media(max-height:540px)]:bottom-auto [@media(max-height:540px)]:top-1/2 [@media(max-height:540px)]:-translate-y-1/2 z-10 grid grid-cols-3 gap-1 w-24">
            <div />
            {(
              [
                { keyName: 'w', label: 'Walk forward', icon: <ArrowUp className="w-3.5 h-3.5" /> },
                { keyName: 'a', label: 'Walk left', icon: <ArrowLeft className="w-3.5 h-3.5" /> },
                { keyName: 's', label: 'Walk backward', icon: <ArrowDown className="w-3.5 h-3.5" /> },
                { keyName: 'd', label: 'Walk right', icon: <ArrowRight className="w-3.5 h-3.5" /> },
              ] as const
            ).map((btn, idx) => {
              const cell = (
                <button
                  key={btn.keyName}
                  type="button"
                  aria-label={btn.label}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    walkCmdRef.current = null;
                    keysPressedRef.current.add(btn.keyName);
                  }}
                  onPointerUp={() => keysPressedRef.current.delete(btn.keyName)}
                  onPointerLeave={() => keysPressedRef.current.delete(btn.keyName)}
                  onPointerCancel={() => keysPressedRef.current.delete(btn.keyName)}
                  className="w-7 h-7 rounded-lg bg-slate-950/88 border border-slate-700 text-slate-200 active:bg-sky-600 active:text-white flex items-center justify-center touch-none cursor-pointer"
                >
                  {btn.icon}
                </button>
              );
              return idx === 0 ? (
                <React.Fragment key="top-row">
                  {cell}
                  <div />
                </React.Fragment>
              ) : (
                cell
              );
            })}
          </div>
        )}

        {/* Collapsible Bottom Technician Control Dock */}
        {controlsOpen && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3 sm:left-3 sm:right-3 z-10 bg-slate-950/94 border border-slate-700/85 rounded-2xl p-2.5 sm:p-3.5 text-white space-y-2 sm:space-y-3">
            {/* Row 1: Defect Navigation + Active Task & Repair Action */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
              {/* 7 Defect Quick-Walk Buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:flex-wrap lg:overflow-visible">
                <span className="text-[11px] text-slate-400 mr-1 inline-flex items-center gap-1 shrink-0">
                  <Footprints className="w-3.5 h-3.5 text-sky-400" />
                  Defect:
                </span>
                {activeDefects.map((def) => {
                  const done = repairedIds.includes(def.id);
                  const identified = identifiedDefectIds.includes(def.id);
                  const partnerHere = partnerDefectId === def.id && !done;
                  const selected = selectedDefectId === def.id;
                  const nearby = nearDefectId === def.id;
                  return (
                    <button
                      key={def.id}
                      type="button"
                      onClick={() => walkToDefect(def, false)}
                      className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0 ${
                        done
                          ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                          : selected
                            ? 'bg-sky-600 border-sky-400 text-white'
                            : partnerHere
                              ? 'bg-amber-950/70 border-amber-400/70 text-amber-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-sky-500'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      ) : identified ? (
                        <Eye className="w-3 h-3 text-sky-300" />
                      ) : null}
                      <span>{def.code}</span>
                      {partnerHere && (
                        <span className="text-[10px] text-amber-300 font-semibold">· Partner</span>
                      )}
                      {nearby && !done && (
                        <span className="text-[10px] text-amber-300 font-semibold">· At Spot</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Defect Primary Action + Mobile Hide Shortcut */}
              <div className="flex items-center justify-between sm:justify-start gap-2">
                {fodCleared ? (
                  <button
                    type="button"
                    disabled={workOrderSigned}
                    onClick={handleSignOffWorkOrder}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      workOrderSigned
                        ? 'bg-emerald-700 text-white cursor-default'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    {workOrderSigned
                      ? `Work Order Signed (${submittedScore}%)`
                      : 'Sign Off Work Order (+XP)'}
                  </button>
                ) : allRepaired && heldToolId ? (
                  <button
                    type="button"
                    onClick={() => walkToTrolleyAndHandleTool('return-only')}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
                  >
                    <PackageCheck className="w-4 h-4" />
                    Return {heldToolSpec?.shortName} (FOD)
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={activeIsRepaired}
                    onClick={triggerRepairAction}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      activeIsRepaired
                        ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-600/50 cursor-default'
                        : toolMatchesActive
                          ? isRepairing
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                          : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    {activeIsRepaired
                      ? `${activeDefect.code} Rectified`
                      : isRepairing
                        ? liveTelemetryLabel
                        : toolMatchesActive
                          ? `${activeDefect.actionVerb} (F)`
                          : `Need ${requiredTool.shortName}`}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setControlsOpen(false)}
                  className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-medium text-sky-300 cursor-pointer shrink-0"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  Hide
                </button>
              </div>
            </div>

            {/* Active Defect Detail & Progress Bar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-3 items-center pt-1.5 sm:pt-2 border-t border-slate-800">
              <div className="lg:col-span-5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-amber-300">{activeDefect.code}</span>
                  <span className="font-semibold text-white truncate">{activeDefect.title}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {activeIsRepaired ? activeDefect.repairedSummary : activeDefect.faultSummary}
                </div>
                {isRepairing && (
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all duration-75"
                      style={{ width: `${Math.round(repairProgress * 100)}%` }}
                    />
                  </div>
                )}
              </div>

              {/* FOD Shadow-Foam Tool Trolley Slots */}
              <div className="lg:col-span-7 flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:flex-wrap lg:overflow-visible lg:justify-end">
                <span className="text-[11px] text-slate-400 mr-1 inline-flex items-center gap-1 shrink-0">
                  <Wrench className="w-3.5 h-3.5 text-rose-400" />
                  Trolley{nearTrolley ? ' (Near)' : ''}:
                </span>
                {REPAIR_TOOLS.map((tool) => {
                  const inHand = heldToolId === tool.id;
                  const partnerHolding = partnerToolId === tool.id;
                  const isReqForActive =
                    !activeIsRepaired && activeDefect.requiredToolId === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => walkToTrolleyAndHandleTool(tool.id)}
                      title={tool.usage}
                      className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer shrink-0 ${
                        inHand
                          ? 'bg-sky-600 border-sky-300 text-white'
                          : partnerHolding
                            ? 'bg-teal-950/70 border-teal-400/70 text-teal-200'
                            : isReqForActive
                              ? 'bg-amber-950/60 border-amber-400 text-amber-200 hover:bg-amber-900/60'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {inHand
                        ? `Return ${tool.shortName}`
                        : partnerHolding
                          ? `${tool.shortName} (Partner)`
                          : tool.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hidden sm:flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 pt-1">
              <span>
                Controls: <strong className="text-slate-200">WASD / Arrows</strong> Walk ·{' '}
                <strong className="text-slate-200">Click Floor / Tool / Defect</strong> Auto-Move ·{' '}
                <strong className="text-slate-200">F / Space</strong> Repair ·{' '}
                <strong className="text-slate-200">E</strong> Grab/Return Tool ·{' '}
                <strong className="text-slate-200">H</strong> Hide UI ·{' '}
                <strong className="text-slate-200">Drag</strong> Orbit Camera
              </span>
              <span>Spec Target: {activeDefect.targetSpec}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
