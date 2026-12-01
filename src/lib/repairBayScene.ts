import * as THREE from 'three';

export type RepairEngineType = 'turbofan' | 'turbojet' | 'turboprop' | 'turboshaft' | 'piston';

export type RepairToolId =
  | 'torque-wrench'
  | 'blend-stone'
  | 'borescope'
  | 'lockwire-pliers'
  | 'multimeter';

export type DefectVisualKind =
  | 'blade-nick'
  | 'fluid-nut'
  | 'thermal-soot'
  | 'unwired-bolt'
  | 'chafed-harness';

export interface RepairToolSpec {
  id: RepairToolId;
  name: string;
  shortName: string;
  specLabel: string;
  usage: string;
  slotOffset: [number, number, number];
  accentHex: string;
}

export interface EngineDefectSpec {
  id: string;
  code: string;
  title: string;
  zoneLabel: string;
  requiredToolId: RepairToolId;
  visualKind: DefectVisualKind;
  actionVerb: string;
  targetSpec: string;
  faultSummary: string;
  repairedSummary: string;
  defectWorldPos: [number, number, number];
  standPos: [number, number, number];
  repairDurationSec: number;
}

export interface EngineProcessStage {
  step: number;
  label: string;
  station: string;
  metrics: string;
  explanation: string;
  focusPos: [number, number, number];
  accentHex: string;
}

export interface EngineProcessSpec {
  cycleName: string;
  summary: string;
  stages: EngineProcessStage[];
}

export interface RepairEngineProfile {
  id: RepairEngineType;
  name: string;
  categoryLabel: string;
  subtitle: string;
  defects: EngineDefectSpec[];
}

export const ENGINE_PROCESS_SPECS: Record<RepairEngineType, EngineProcessSpec> = {
  turbofan: {
    cycleName: 'Brayton Continuous Cycle · High-Bypass Twin Spool',
    summary: 'Cold bypass airflow (~80% thrust) wraps around a high-pressure Brayton gas core (~20% jet thrust).',
    stages: [
      {
        step: 1,
        label: '1. Intake & Fan (N1)',
        station: 'Station 1–2',
        metrics: '15°C · 1.4 bar · 80% Bypass Thrust',
        explanation: 'Wide-chord titanium fan blades draw ambient air, accelerating most through the cold bypass duct.',
        focusPos: [-1.82, 0, 0],
        accentHex: '#38BDF8',
      },
      {
        step: 2,
        label: '2. Axial Compressor (N2)',
        station: 'Station 2.5–3',
        metrics: '520°C · 32:1 Pressure Ratio',
        explanation: 'Multi-stage rotating blades and stators squeeze core airflow into dense high-pressure gas.',
        focusPos: [-0.45, 0, 0],
        accentHex: '#FBBF24',
      },
      {
        step: 3,
        label: '3. Annular Combustor',
        station: 'Station 4',
        metrics: '1,650°C · Constant Pressure',
        explanation: 'Fuel nozzles atomize Jet-A1 continuously into compressed air, expanding energy inside the liner.',
        focusPos: [0.58, 0, 0],
        accentHex: '#F97316',
      },
      {
        step: 4,
        label: '4. Turbine & Mixed Nozzle',
        station: 'Station 5–9',
        metrics: '620°C · Mach 0.85 Jet',
        explanation: 'HPT & LPT stages extract torque to spin N2/N1 shafts; remaining core gas exhausts aft.',
        focusPos: [2.15, 0, 0],
        accentHex: '#EF4444',
      },
    ],
  },
  turbojet: {
    cycleName: 'Pure Axial Brayton Cycle + Afterburner Reheat',
    summary: '100% of intake airflow passes through the core and afterburner to produce high-velocity supersonic jet thrust.',
    stages: [
      {
        step: 1,
        label: '1. Shock Spike & IGV',
        station: 'Intake',
        metrics: '120°C · 2.1 bar Ram',
        explanation: 'Conical shock spike slows supersonic air cleanly into subsonic flow before inlet guide vanes.',
        focusPos: [-1.62, 0, 0],
        accentHex: '#38BDF8',
      },
      {
        step: 2,
        label: '2. Dual Axial Compressor',
        station: 'LP + HP Stages',
        metrics: '580°C · 15.5:1 PR',
        explanation: '8 axial compressor stages ram all engine mass flow tightly toward the cannular flame tubes.',
        focusPos: [-0.95, 0, 0],
        accentHex: '#FBBF24',
      },
      {
        step: 3,
        label: '3. Cannular Flame Tubes',
        station: 'Combustion',
        metrics: '1,420°C · Continuous Burn',
        explanation: '8 individual flame cans mix fuel and primary air for stable high-speed combustion.',
        focusPos: [0.35, 0, 0],
        accentHex: '#F97316',
      },
      {
        step: 4,
        label: '4. Reheat & Variable Petals',
        station: 'Afterburner',
        metrics: '1,750°C · Mach 2.0+ Exhaust',
        explanation: 'Extra fuel ignites in oxygen-rich turbine exhaust; variable petals accelerate thrust.',
        focusPos: [2.1, 0, 0],
        accentHex: '#EF4444',
      },
    ],
  },
  turboprop: {
    cycleName: 'Reverse-Flow Free-Turbine Brayton Cycle',
    summary: 'Air enters from the rear plenum, flows forward through the core, and spins an independent propeller shaft.',
    stages: [
      {
        step: 1,
        label: '1. Aft Plenum & Compressor',
        station: 'Rear → Forward',
        metrics: '380°C · 11:1 Axial+Centrifugal',
        explanation: 'Inlet air enters aft inertial screen and travels forward through axial and centrifugal impellers.',
        focusPos: [1.35, 0, 0],
        accentHex: '#38BDF8',
      },
      {
        step: 2,
        label: '2. Reverse-Flow Burner',
        station: 'Folded Combustor',
        metrics: '1,150°C · 180° Fold',
        explanation: 'Compressed air turns 180° into the compact annular combustor and ignites smoothly.',
        focusPos: [0.12, 0, 0],
        accentHex: '#F97316',
      },
      {
        step: 3,
        label: '3. Free Power Turbine & Stubs',
        station: 'Twin Exhaust',
        metrics: '30,000 RPM Gas → Torque',
        explanation: 'Gas drives the compressor turbine then an uncoupled power turbine before exiting twin front stubs.',
        focusPos: [-0.78, 0.2, 0],
        accentHex: '#EF4444',
      },
      {
        step: 4,
        label: '4. Planetary RGB & 4-Blade Prop',
        station: 'Reduction Gearbox',
        metrics: '1,700 RPM · 1,200 SHP',
        explanation: '2-stage planetary reduction gearbox steps turbine speed down to drive the 4-blade propeller.',
        focusPos: [-1.85, 0, 0],
        accentHex: '#10B981',
      },
    ],
  },
  turboshaft: {
    cycleName: 'Twin-Spool Turboshaft · Coaxial Shaft Drive',
    summary: 'Optimized for zero jet thrust: hot gas energy converts into high-torque shaft power for rotorcraft.',
    stages: [
      {
        step: 1,
        label: '1. IPS Particle Separator',
        station: 'Scroll Intake',
        metrics: '20°C · Centrifugal FOD Clean',
        explanation: 'Swirling intake scroll throws sand and dust outward overboard before air enters the compressor.',
        focusPos: [-1.45, 0, 0],
        accentHex: '#38BDF8',
      },
      {
        step: 2,
        label: '2. Blisk + Impeller Compression',
        station: '5 Axial + 1 Cent.',
        metrics: '440°C · 17:1 PR',
        explanation: '5 axial blisk stages plus a titanium centrifugal impeller compress airflow radially into the diffuser.',
        focusPos: [-0.4, 0, 0],
        accentHex: '#FBBF24',
      },
      {
        step: 3,
        label: '3. Annular Burner & Gas Gen',
        station: 'Core Hot Section',
        metrics: '1,320°C · Core Sustain',
        explanation: 'Fuel burns cleanly to spin the 2-stage gas generator turbine sustaining compressor RPM.',
        focusPos: [0.3, 0, 0],
        accentHex: '#F97316',
      },
      {
        step: 4,
        label: '4. Free Turbine & Rotor Shaft',
        station: 'Aft Output Drive',
        metrics: '20,900 RPM · 1,900 SHP',
        explanation: '2-stage power turbine drives the aft coaxial output shaft to turn helicopter main transmission.',
        focusPos: [1.8, 0, 0],
        accentHex: '#10B981',
      },
    ],
  },
  piston: {
    cycleName: '4-Stroke Otto Cycle (Suck · Squeeze · Bang · Blow)',
    summary: 'Four opposed cylinders fire sequentially (1-3-2-4) to turn the crankshaft and front 2-blade propeller.',
    stages: [
      {
        step: 1,
        label: '1. Intake Stroke (Suck)',
        station: 'Cylinders 1–4',
        metrics: '45°C · Vacuum Induction',
        explanation: 'Descending piston creates suction drawing metered avgas-air mixture past the open intake valve.',
        focusPos: [-0.78, 0.14, 0.6],
        accentHex: '#38BDF8',
      },
      {
        step: 2,
        label: '2. Compression Stroke (Squeeze)',
        station: '8.5:1 Ratio',
        metrics: '320°C · 12 bar Sealed',
        explanation: 'Both valves close tightly; upward piston motion squeezes the fuel-air charge for maximum burn.',
        focusPos: [0.14, 0.14, 0.6],
        accentHex: '#FBBF24',
      },
      {
        step: 3,
        label: '3. Power Stroke (Bang)',
        station: 'Dual Magneto Spark',
        metrics: '2,100°C · 45 bar Peak',
        explanation: 'Dual spark plugs fire before TDC; expanding flame pushes piston down to turn crank & propeller.',
        focusPos: [-0.64, 0.14, -0.6],
        accentHex: '#F97316',
      },
      {
        step: 4,
        label: '4. Exhaust Stroke (Blow)',
        station: 'Exhaust Stacks',
        metrics: '820°C · Scavenge Out',
        explanation: 'Exhaust valve opens; rising piston sweeps burnt combustion gases cleanly out lower exhaust pipes.',
        focusPos: [0.28, 0.14, -0.6],
        accentHex: '#EF4444',
      },
    ],
  },
};

export const REPAIR_TOOLS: RepairToolSpec[] = [
  {
    id: 'blend-stone',
    name: 'Rotary Blend Stone',
    shortName: 'Blend Stone',
    specLabel: '18,000 RPM · Carbide',
    usage: 'Blend out minor blade/impeller leading-edge FOD nicks.',
    slotOffset: [-0.44, 1.04, -0.04],
    accentHex: '#38BDF8',
  },
  {
    id: 'torque-wrench',
    name: 'Digital Torque Wrench',
    shortName: 'Torque Wrench',
    specLabel: '10–80 Nm · Calibrated',
    usage: 'Torque fuel/oil unions, cylinder & flange nuts to AMM spec.',
    slotOffset: [-0.22, 1.04, -0.02],
    accentHex: '#F59E0B',
  },
  {
    id: 'borescope',
    name: 'Video Borescope Probe',
    shortName: 'Borescope',
    specLabel: '6 mm Articulated LED',
    usage: 'Inspect combustor liner, HPT blades & cylinder valves.',
    slotOffset: [0.0, 1.04, 0.0],
    accentHex: '#10B981',
  },
  {
    id: 'lockwire-pliers',
    name: 'Safety-Wire Pliers',
    shortName: 'Lockwire Pliers',
    specLabel: '0.032" Inconel Wire',
    usage: 'Install positive double-twist safety lockwire on plugs & bolts.',
    slotOffset: [0.22, 1.04, -0.02],
    accentHex: '#A855F7',
  },
  {
    id: 'multimeter',
    name: 'Milliohm & Crimp Kit',
    shortName: 'Crimper / Meter',
    specLabel: '< 0.05 Ω Continuity',
    usage: 'Re-sleeve chafed ignition/sensor harnesses and verify continuity.',
    slotOffset: [0.44, 1.04, -0.04],
    accentHex: '#EF4444',
  },
];

export const REPAIR_ENGINES: RepairEngineProfile[] = [
  {
    id: 'turbofan',
    name: 'CFM56-7B',
    categoryLabel: 'Turbofan',
    subtitle: 'High-Bypass Twin-Spool Turbofan · Boeing 737 NG',
    defects: [
      {
        id: 'tf-fan-nick',
        code: 'DEF-01',
        title: 'Fan Blade #4 Leading-Edge FOD Nick',
        zoneLabel: 'Front Fan Rotor',
        requiredToolId: 'blend-stone',
        visualKind: 'blade-nick',
        actionVerb: 'Blend Blade Contour',
        targetSpec: '10:1 Smooth Blend',
        faultSummary: '1.8 mm jagged foreign-object notch on titanium fan leading edge.',
        repairedSummary: 'Blended to smooth aerodynamic radius; stress riser eliminated.',
        defectWorldPos: [-1.84, 2.38, 0.48],
        standPos: [-2.1, 0, 1.78],
        repairDurationSec: 2.1,
      },
      {
        id: 'tf-fuel-nut',
        code: 'DEF-02',
        title: 'HMU Fuel Manifold B-Nut Weep',
        zoneLabel: 'Upper Core HMU',
        requiredToolId: 'torque-wrench',
        visualKind: 'fluid-nut',
        actionVerb: 'Torque B-Nut 42 Nm',
        targetSpec: '42.0 Nm + Witness Paint',
        faultSummary: 'Backed-off union B-nut with iridescent Jet-A1 seepage collar.',
        repairedSummary: 'Torqued to 42.0 Nm, witness-marked, dry under pressure.',
        defectWorldPos: [-0.14, 2.52, 0.48],
        standPos: [-0.15, 0, 1.72],
        repairDurationSec: 2.3,
      },
      {
        id: 'tf-comb-soot',
        code: 'DEF-03',
        title: 'Combustor Port Carbon Fouling Check',
        zoneLabel: 'Mid-Core Burner Port',
        requiredToolId: 'borescope',
        visualKind: 'thermal-soot',
        actionVerb: 'Borescope Combustor',
        targetSpec: 'TBC Intact · No Crack',
        faultSummary: 'Localized carbon plume & thermal streak around igniter port.',
        repairedSummary: 'Borescope verified intact TBC; port plug seated flush.',
        defectWorldPos: [0.68, 2.12, 0.56],
        standPos: [0.68, 0, 1.72],
        repairDurationSec: 2.0,
      },
      {
        id: 'tf-chip-wire',
        code: 'DEF-04',
        title: 'AGB Chip Detector Missing Lockwire',
        zoneLabel: 'Lower Gearbox',
        requiredToolId: 'lockwire-pliers',
        visualKind: 'unwired-bolt',
        actionVerb: 'Twist 0.032" Lockwire',
        targetSpec: '6–8 Twists / Inch',
        faultSummary: 'Magnetic chip detector plug seated without positive safety wire.',
        repairedSummary: 'Double-twist Inconel wire anchored in tightening direction.',
        defectWorldPos: [-0.6, 0.72, 0.34],
        standPos: [-0.6, 0, 1.65],
        repairDurationSec: 2.2,
      },
      {
        id: 'tf-ign-lead',
        code: 'DEF-05',
        title: 'Chafed Ignition Exciter Lead Grommet',
        zoneLabel: 'Aft Core Harness',
        requiredToolId: 'multimeter',
        visualKind: 'chafed-harness',
        actionVerb: 'Sleeve & Test < 0.05 Ω',
        targetSpec: '0.02 Ω Shield Continuity',
        faultSummary: 'Frayed stainless braiding exposing copper coaxial shield near clamp.',
        repairedSummary: 'PTFE sleeve & P-clamp fitted; shield resistance 0.02 Ω.',
        defectWorldPos: [0.42, 1.05, 0.52],
        standPos: [0.42, 0, 1.68],
        repairDurationSec: 2.0,
      },
      {
        id: 'tf-hpt-check',
        code: 'DEF-06',
        title: 'HPT Stage 1 Tip Shroud Heat Distress',
        zoneLabel: 'Aft Hot Turbine',
        requiredToolId: 'borescope',
        visualKind: 'thermal-soot',
        actionVerb: 'Inspect HPT Stage 1',
        targetSpec: 'Tip Clearance Nominal',
        faultSummary: 'Oxidation blister around aft turbine borescope access boss.',
        repairedSummary: 'Stage 1 HPT blades serviceable; borescope plug torqued.',
        defectWorldPos: [1.46, 1.98, 0.62],
        standPos: [1.48, 0, 1.76],
        repairDurationSec: 2.1,
      },
      {
        id: 'tf-hyd-fitting',
        code: 'DEF-07',
        title: 'Cowl Actuator Hydraulic Union Seep',
        zoneLabel: 'Forward Fan Frame',
        requiredToolId: 'torque-wrench',
        visualKind: 'fluid-nut',
        actionVerb: 'Torque AN Union 36 Nm',
        targetSpec: '36.0 Nm Dry Seal',
        faultSummary: 'Skydrol amber hydraulic weeping film on actuator union collar.',
        repairedSummary: 'Flared union torqued to 36.0 Nm; torque stripe applied.',
        defectWorldPos: [-1.18, 1.24, 0.78],
        standPos: [-1.2, 0, 1.72],
        repairDurationSec: 2.2,
      },
    ],
  },
  {
    id: 'turbojet',
    name: 'Olympus 593',
    categoryLabel: 'Turbojet',
    subtitle: 'Twin-Spool Axial Pure Turbojet + Reheat Nozzle',
    defects: [
      {
        id: 'tj-igv-nick',
        code: 'DEF-01',
        title: 'Inlet Guide Vane #2 Leading-Edge Nick',
        zoneLabel: 'Axial Intake IGV',
        requiredToolId: 'blend-stone',
        visualKind: 'blade-nick',
        actionVerb: 'Blend IGV Vane Edge',
        targetSpec: 'Zero Stress Riser',
        faultSummary: 'Foreign object dent on titanium inlet guide vane.',
        repairedSummary: 'IGV leading edge blended smoothly within AMM depth limit.',
        defectWorldPos: [-1.62, 1.92, 0.56],
        standPos: [-1.75, 0, 1.72],
        repairDurationSec: 2.0,
      },
      {
        id: 'tj-bleed-bolt',
        code: 'DEF-02',
        title: 'Compressor Bleed Flange Bolt Loose',
        zoneLabel: 'HP Compressor Case',
        requiredToolId: 'torque-wrench',
        visualKind: 'fluid-nut',
        actionVerb: 'Torque Flange 48 Nm',
        targetSpec: '48.0 Nm High-Temp',
        faultSummary: 'Sooty air-leak stain around backed-off bleed flange bolt.',
        repairedSummary: 'Flange bolt torqued to 48.0 Nm with witness paint.',
        defectWorldPos: [-0.62, 2.26, 0.45],
        standPos: [-0.62, 0, 1.72],
        repairDurationSec: 2.2,
      },
      {
        id: 'tj-flame-tube',
        code: 'DEF-03',
        title: 'Cannular Flame Tube Hot-Spot Check',
        zoneLabel: 'Mid Burner Module',
        requiredToolId: 'borescope',
        visualKind: 'thermal-soot',
        actionVerb: 'Probe Flame Tube #3',
        targetSpec: 'No Interconnector Warp',
        faultSummary: 'Thermal hot-spot carbon trail at burner inspection boss.',
        repairedSummary: 'Flame tube & cross-fire tubes verified serviceable.',
        defectWorldPos: [0.35, 2.08, 0.55],
        standPos: [0.35, 0, 1.7],
        repairDurationSec: 2.0,
      },
      {
        id: 'tj-scav-wire',
        code: 'DEF-04',
        title: 'Main Scavenge Filter Plug Unwired',
        zoneLabel: 'Lower Sump Pad',
        requiredToolId: 'lockwire-pliers',
        visualKind: 'unwired-bolt',
        actionVerb: 'Lockwire Scavenge Plug',
        targetSpec: '0.032" Double-Twist',
        faultSummary: 'Scavenge screen hex plug missing safety wire after oil check.',
        repairedSummary: 'Positive stainless lockwire secured across boss lug.',
        defectWorldPos: [-0.45, 0.85, 0.42],
        standPos: [-0.45, 0, 1.68],
        repairDurationSec: 2.1,
      },
      {
        id: 'tj-egt-harness',
        code: 'DEF-05',
        title: 'EGT Thermocouple Lead Shield Chafe',
        zoneLabel: 'Turbine Loom',
        requiredToolId: 'multimeter',
        visualKind: 'chafed-harness',
        actionVerb: 'Repair Loom & Test Ω',
        targetSpec: '< 0.04 Ω Continuity',
        faultSummary: 'Heat-hardened braided shield split near turbine casing clamp.',
        repairedSummary: 'High-temp PTFE sleeve installed; 0.02 Ω verified.',
        defectWorldPos: [1.08, 1.32, 0.56],
        standPos: [1.08, 0, 1.72],
        repairDurationSec: 2.1,
      },
      {
        id: 'tj-petal-wire',
        code: 'DEF-06',
        title: 'Reheat Nozzle Petal Link Pin Unwired',
        zoneLabel: 'Variable Exhaust',
        requiredToolId: 'lockwire-pliers',
        visualKind: 'unwired-bolt',
        actionVerb: 'Safety-Wire Link Pin',
        targetSpec: 'Inconel 0.032" Wire',
        faultSummary: 'Exhaust clamshell linkage clevis bolt lacking safety wire.',
        repairedSummary: 'Inconel lockwire installed across clevis pin lugs.',
        defectWorldPos: [2.28, 1.65, 0.62],
        standPos: [2.35, 0, 1.75],
        repairDurationSec: 2.2,
      },
      {
        id: 'tj-reheat-drain',
        code: 'DEF-07',
        title: 'Afterburner Spray Ring Union Seep',
        zoneLabel: 'Reheat Jetpipe',
        requiredToolId: 'torque-wrench',
        visualKind: 'fluid-nut',
        actionVerb: 'Torque Manifold 40 Nm',
        targetSpec: '40.0 Nm Fuel-Tight',
        faultSummary: 'Fuel sheen around reheat manifold supply union.',
        repairedSummary: 'Union torqued to 40.0 Nm and witness striped.',
        defectWorldPos: [1.82, 2.2, 0.42],
        standPos: [1.82, 0, 1.74],
        repairDurationSec: 2.2,
      },
    ],
  },
  {
    id: 'turboprop',
    name: 'PT6A-67',
    categoryLabel: 'Turboprop',
    subtitle: 'Reverse-Flow Free-Turbine Turboprop · 4-Blade Prop',
    defects: [
      {
        id: 'tp-prop-nick',
        code: 'DEF-01',
        title: 'Propeller Blade #2 Leading-Edge Nick',
        zoneLabel: '4-Blade Propeller',
        requiredToolId: 'blend-stone',
        visualKind: 'blade-nick',
        actionVerb: 'Dress Prop Blade Nick',
        targetSpec: 'Smooth Sweep Blend',
        faultSummary: 'Runway gravel impact nick on outboard aluminum prop edge.',
        repairedSummary: 'Blended smoothly; aerodynamic profile & balance preserved.',
        defectWorldPos: [-2.02, 2.48, 0.32],
        standPos: [-2.15, 0, 1.82],
        repairDurationSec: 2.1,
      },
      {
        id: 'tp-gov-nut',
        code: 'DEF-02',
        title: 'Propeller Governor Oil Line Seep',
        zoneLabel: 'Reduction Gearbox',
        requiredToolId: 'torque-wrench',
        visualKind: 'fluid-nut',
        actionVerb: 'Torque Gov Union 32 Nm',
        targetSpec: '32.0 Nm Calibrated',
        faultSummary: 'Turbine oil misting around backed-off governor feed union.',
        repairedSummary: 'Torqued to 32.0 Nm; wiped clean & torque-striped.',
        defectWorldPos: [-1.18, 2.14, 0.45],
        standPos: [-1.2, 0, 1.72],
        repairDurationSec: 2.2,
      },
      {
        id: 'tp-hot-section',
        code: 'DEF-03',
        title: 'Reverse-Flow Combustor Hot-Section',
        zoneLabel: 'C-Flange Hot Section',
        requiredToolId: 'borescope',
        visualKind: 'thermal-soot',
        actionVerb: 'Borescope C-Flange',
        targetSpec: 'No Nozzle Streaking',
        faultSummary: 'Carbon fouling halo around reverse-flow borescope boss.',
        repairedSummary: 'Liner & compressor-turbine vanes clear; plug reseated.',
        defectWorldPos: [0.22, 2.15, 0.5],
        standPos: [0.22, 0, 1.72],
        repairDurationSec: 2.0,
      },
      {
        id: 'tp-rgb-wire',
        code: 'DEF-04',
        title: 'RGB Chip Detector Missing Lockwire',
        zoneLabel: 'Lower Nose Gearbox',
        requiredToolId: 'lockwire-pliers',
        visualKind: 'unwired-bolt',
        actionVerb: 'Lockwire RGB Plug',
        targetSpec: '0.032" Stainless Wire',
        faultSummary: 'Reduction gearbox magnetic chip plug missing safety wire.',
        repairedSummary: 'Double-twist safety wire properly anchored.',
        defectWorldPos: [-1.3, 1.05, 0.4],
        standPos: [-1.32, 0, 1.68],
        repairDurationSec: 2.2,
      },
      {
        id: 'tp-torque-lead',
        code: 'DEF-05',
        title: 'Torquemeter Sensor Loom Chafe',
        zoneLabel: 'Mid-Core Harness',
        requiredToolId: 'multimeter',
        visualKind: 'chafed-harness',
        actionVerb: 'Sleeve & Test < 0.05 Ω',
        targetSpec: '0.02 Ω Shield Ground',
        faultSummary: 'Abraded braided sensor cable rubbing against exhaust shroud.',
        repairedSummary: 'New PTFE sleeve & clamp installed; 0.02 Ω verified.',
        defectWorldPos: [-0.36, 1.24, 0.52],
        standPos: [-0.36, 0, 1.68],
        repairDurationSec: 2.0,
      },
      {
        id: 'tp-bleed-nut',
        code: 'DEF-06',
        title: 'Compressor Bleed Valve Flange Torque',
        zoneLabel: 'Aft Gas Generator',
        requiredToolId: 'torque-wrench',
        visualKind: 'fluid-nut',
        actionVerb: 'Torque Bleed Nuts 28 Nm',
        targetSpec: '28.0 Nm Even Clamp',
        faultSummary: 'Backed-off bleed valve mounting nut showing soot trace.',
        repairedSummary: 'Nuts torqued evenly to 28.0 Nm with witness stripe.',
        defectWorldPos: [1.05, 1.98, 0.52],
        standPos: [1.05, 0, 1.74],
        repairDurationSec: 2.1,
      },
      {
        id: 'tp-plenum-burr',
        code: 'DEF-07',
        title: 'Aft Intake Plenum Lip FOD Burr',
        zoneLabel: 'Rear Plenum Screen',
        requiredToolId: 'blend-stone',
        visualKind: 'blade-nick',
        actionVerb: 'Deburr Intake Lip',
        targetSpec: 'Flush Smooth Edge',
        faultSummary: 'Sharp metallic burr on rear compressor plenum inlet vane.',
        repairedSummary: 'Deburred smoothly; zero loose FOD filings remaining.',
        defectWorldPos: [1.72, 1.68, 0.58],
        standPos: [1.75, 0, 1.76],
        repairDurationSec: 1.9,
      },
    ],
  },
  {
    id: 'turboshaft',
    name: 'GE T700',
    categoryLabel: 'Turboshaft',
    subtitle: 'Modular Rotorcraft Turboshaft · IPS + Output Shaft',
    defects: [
      {
        id: 'ts-ips-burr',
        code: 'DEF-01',
        title: 'IPS Swirl Vane Sand Erosion Burr',
        zoneLabel: 'Inlet Particle Separator',
        requiredToolId: 'blend-stone',
        visualKind: 'blade-nick',
        actionVerb: 'Blend IPS Vane Burr',
        targetSpec: 'Smooth Inlet Contour',
        faultSummary: 'Eroded jagged burr on forward IPS swirl vane lip.',
        repairedSummary: 'Contoured smooth with rotary stone; FOD cleaned.',
        defectWorldPos: [-1.52, 2.02, 0.55],
        standPos: [-1.55, 0, 1.74],
        repairDurationSec: 2.0,
      },
      {
        id: 'ts-np-bolt',
        code: 'DEF-02',
        title: 'Power-Turbine Np Sensor Flange Seep',
        zoneLabel: 'Top Accessory Module',
        requiredToolId: 'torque-wrench',
        visualKind: 'fluid-nut',
        actionVerb: 'Torque Sensor 24 Nm',
        targetSpec: '24.0 Nm Calibrated',
        faultSummary: 'Slight oil film weeping past backed-off Np flange nut.',
        repairedSummary: 'Torqued to 24.0 Nm; flange wiped & witness-marked.',
        defectWorldPos: [-0.48, 2.42, 0.4],
        standPos: [-0.48, 0, 1.7],
        repairDurationSec: 2.1,
      },
      {
        id: 'ts-gg-soot',
        code: 'DEF-03',
        title: 'Gas Generator Turbine Borescope',
        zoneLabel: 'Mid Hot Core',
        requiredToolId: 'borescope',
        visualKind: 'thermal-soot',
        actionVerb: 'Probe GG Stage 1',
        targetSpec: 'Zero Leading-Edge Burn',
        faultSummary: 'Thermal soot streak around stage-1 turbine inspection port.',
        repairedSummary: 'GG turbine blades serviceable; plug torqued flush.',
        defectWorldPos: [0.42, 2.02, 0.52],
        standPos: [0.42, 0, 1.7],
        repairDurationSec: 2.0,
      },
      {
        id: 'ts-spline-wire',
        code: 'DEF-04',
        title: 'Output Drive Flange Bolts Unwired',
        zoneLabel: 'Aft Output Shaft',
        requiredToolId: 'lockwire-pliers',
        visualKind: 'unwired-bolt',
        actionVerb: 'Lockwire Output Flange',
        targetSpec: '0.032" Double-Twist',
        faultSummary: 'Helicopter transmission coupling bolts missing safety wire.',
        repairedSummary: 'All coupling bolts double-twist wired in tension.',
        defectWorldPos: [1.96, 1.68, 0.45],
        standPos: [2.02, 0, 1.74],
        repairDurationSec: 2.3,
      },
      {
        id: 'ts-solenoid-lead',
        code: 'DEF-05',
        title: 'Overspeed Solenoid Harness Chafe',
        zoneLabel: 'Side Core Loom',
        requiredToolId: 'multimeter',
        visualKind: 'chafed-harness',
        actionVerb: 'Re-Sleeve & Test Ω',
        targetSpec: '< 0.05 Ω Continuity',
        faultSummary: 'Split wire conduit exposing conductor near accessory mount.',
        repairedSummary: 'PTFE sleeve & cushioned clamp installed; 0.02 Ω verified.',
        defectWorldPos: [0.05, 1.25, 0.56],
        standPos: [0.05, 0, 1.68],
        repairDurationSec: 2.0,
      },
      {
        id: 'ts-hmu-return',
        code: 'DEF-06',
        title: 'HMU Fuel Return Union Under-Torque',
        zoneLabel: 'Top Fuel Control',
        requiredToolId: 'torque-wrench',
        visualKind: 'fluid-nut',
        actionVerb: 'Torque Return Line 34 Nm',
        targetSpec: '34.0 Nm Fuel-Tight',
        faultSummary: 'Jet-A1 weeping stain around loose HMU return B-nut.',
        repairedSummary: 'Torqued to 34.0 Nm with fresh witness stripe.',
        defectWorldPos: [-0.92, 2.26, 0.44],
        standPos: [-0.92, 0, 1.7],
        repairDurationSec: 2.2,
      },
      {
        id: 'ts-sump-wire',
        code: 'DEF-07',
        title: 'Lower Gearbox Sump Plug Unwired',
        zoneLabel: 'Lower Sump Housing',
        requiredToolId: 'lockwire-pliers',
        visualKind: 'unwired-bolt',
        actionVerb: 'Lockwire Sump Plug',
        targetSpec: '6–8 Twists / Inch',
        faultSummary: 'Oil sump drain plug missing safety lockwire.',
        repairedSummary: 'Safety wire installed cleanly to housing tab.',
        defectWorldPos: [-0.62, 0.92, 0.44],
        standPos: [-0.62, 0, 1.68],
        repairDurationSec: 2.1,
      },
    ],
  },
  {
    id: 'piston',
    name: 'Lycoming IO-360',
    categoryLabel: 'Piston',
    subtitle: '4-Cylinder Horizontally Opposed Air-Cooled Piston',
    defects: [
      {
        id: 'pi-prop-nick',
        code: 'DEF-01',
        title: 'Propeller Blade Tip Stone Nick',
        zoneLabel: '2-Blade Prop Nose',
        requiredToolId: 'blend-stone',
        visualKind: 'blade-nick',
        actionVerb: 'Blend Prop Blade Edge',
        targetSpec: '10:1 Smooth Blend',
        faultSummary: 'Sharp gravel chip on forward aluminum propeller blade edge.',
        repairedSummary: 'Blended smooth without stress notch; corrosion-treated.',
        defectWorldPos: [-1.85, 2.45, 0.25],
        standPos: [-1.95, 0, 1.78],
        repairDurationSec: 2.0,
      },
      {
        id: 'pi-intake-nut',
        code: 'DEF-02',
        title: 'Cylinder #3 Intake Flange Loose Nuts',
        zoneLabel: 'Front Starboard Cylinder',
        requiredToolId: 'torque-wrench',
        visualKind: 'fluid-nut',
        actionVerb: 'Torque Flange 25 Nm',
        targetSpec: '25.0 Nm Calibrated',
        faultSummary: 'Blue avgas dye stain around backed-off intake flange nut.',
        repairedSummary: 'Torqued to 25.0 Nm; flange sealed & witness-marked.',
        defectWorldPos: [-0.36, 1.98, 0.72],
        standPos: [-0.36, 0, 1.74],
        repairDurationSec: 2.2,
      },
      {
        id: 'pi-exhaust-valve',
        code: 'DEF-03',
        title: 'Cylinder #2 Exhaust Valve Borescope',
        zoneLabel: 'Aft Spark Plug Boss',
        requiredToolId: 'borescope',
        visualKind: 'thermal-soot',
        actionVerb: 'Borescope Cyl #2 Valve',
        targetSpec: 'Symmetric Valve Pattern',
        faultSummary: 'Lead-carbon fouling halo on upper spark plug boss.',
        repairedSummary: 'Exhaust valve symmetry verified; plug torqued cleanly.',
        defectWorldPos: [0.56, 1.98, 0.72],
        standPos: [0.56, 0, 1.74],
        repairDurationSec: 2.0,
      },
      {
        id: 'pi-sump-wire',
        code: 'DEF-04',
        title: 'Oil Pressure Screen Plug Unwired',
        zoneLabel: 'Lower Induction Sump',
        requiredToolId: 'lockwire-pliers',
        visualKind: 'unwired-bolt',
        actionVerb: 'Lockwire Oil Screen',
        targetSpec: '0.032" Stainless Wire',
        faultSummary: 'Rear suction oil screen hex plug lacking positive lockwire.',
        repairedSummary: 'Double-twist safety wire anchored to sump boss.',
        defectWorldPos: [0.08, 1.02, 0.44],
        standPos: [0.08, 0, 1.68],
        repairDurationSec: 2.1,
      },
      {
        id: 'pi-plead-wire',
        code: 'DEF-05',
        title: 'Right Magneto P-Lead Shield Chafe',
        zoneLabel: 'Aft Accessory Case',
        requiredToolId: 'multimeter',
        visualKind: 'chafed-harness',
        actionVerb: 'Sleeve & Test P-Lead',
        targetSpec: '< 0.05 Ω Shield Ground',
        faultSummary: 'Chafed magneto P-lead braiding risking ungrounded hot mag.',
        repairedSummary: 'Insulated sleeve & P-clamp fitted; ground continuity 0.02 Ω.',
        defectWorldPos: [1.18, 1.72, 0.56],
        standPos: [1.22, 0, 1.72],
        repairDurationSec: 2.1,
      },
      {
        id: 'pi-rocker-seep',
        code: 'DEF-06',
        title: 'Cylinder #1 Rocker Cover Oil Seep',
        zoneLabel: 'Front Valve Cover',
        requiredToolId: 'torque-wrench',
        visualKind: 'fluid-nut',
        actionVerb: 'Torque Cover 12 Nm',
        targetSpec: '12.0 Nm Gasket Seal',
        faultSummary: 'Amber AeroShell oil weep around loose valve cover screw.',
        repairedSummary: 'Torqued evenly to 12.0 Nm; clean dry gasket seal.',
        defectWorldPos: [-0.36, 1.56, 0.88],
        standPos: [-0.36, 0, 1.74],
        repairDurationSec: 2.0,
      },
      {
        id: 'pi-mag-wire',
        code: 'DEF-07',
        title: 'Magneto Hold-Down Clamp Unwired',
        zoneLabel: 'Rear Magneto Housing',
        requiredToolId: 'lockwire-pliers',
        visualKind: 'unwired-bolt',
        actionVerb: 'Lockwire Mag Housing',
        targetSpec: '6–8 Twists / Inch',
        faultSummary: 'Accessory case magneto nut missing safety wire.',
        repairedSummary: 'Safety wire secured cleanly across housing lugs.',
        defectWorldPos: [1.15, 1.32, 0.5],
        standPos: [1.18, 0, 1.7],
        repairDurationSec: 2.2,
      },
    ],
  },
];

// Backward-compatible export for default Turbofan defects
export const ENGINE_DEFECTS: EngineDefectSpec[] = REPAIR_ENGINES[0].defects;

export const TROLLEY_POS = new THREE.Vector3(-4.1, 0, 1.2);
export const TROLLEY_STAND_POS = new THREE.Vector3(-3.15, 0, 1.55);

function hash2(i: number, seed: number): number {
  const n = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

export function createSpinnerSwirlTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18202c';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(0, y, 512, 1);
  }

  ctx.strokeStyle = '#f1f5f9';
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 440);
  ctx.bezierCurveTo(180, 320, 320, 210, 512, 90);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-512, 440);
  ctx.bezierCurveTo(-332, 320, -192, 210, 0, 90);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createEngineCowlTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#304156');
  grad.addColorStop(0.5, '#253345');
  grad.addColorStop(1, '#1d2837');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  for (let i = 0; i < 1800; i++) {
    const x = hash2(i, 1) * 1024;
    const y = hash2(i, 2) * 512;
    const w = 12 + hash2(i, 3) * 44;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(x, y, w, 1.5);
  }

  ctx.strokeStyle = 'rgba(10, 15, 24, 0.68)';
  ctx.lineWidth = 2.5;
  for (let x = 128; x < 1024; x += 256) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 128; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
  for (let x = 128; x < 1024; x += 256) {
    for (let y = 16; y < 512; y += 22) {
      ctx.beginPath();
      ctx.arc(x - 7, y, 1.6, 0, Math.PI * 2);
      ctx.arc(x + 7, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = 'rgba(226, 232, 240, 0.62)';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('CFM / POWERPLANT · ACCESS LATCH', 152, 86);
  ctx.fillStyle = 'rgba(217, 119, 6, 0.72)';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('▲ DANGER JET INTAKE · NO STEP', 430, 220);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createAcousticLinerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b2430';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#090d14';
  for (let y = 8; y < 512; y += 14) {
    const shift = ((y / 14) % 2) * 7;
    for (let x = 8; x < 512; x += 14) {
      ctx.beginPath();
      ctx.arc(x + shift, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createInconelExhaustTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#64748b');
  grad.addColorStop(0.28, '#786b59');
  grad.addColorStop(0.58, '#4e4456');
  grad.addColorStop(0.85, '#2b2d36');
  grad.addColorStop(1, '#1a1b21');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1200; i++) {
    const x = hash2(i, 7) * 512;
    const y = hash2(i, 8) * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(x, y, 2, 24);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSweptFanBladeGeometry(lengthScale = 1): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.075, 0.0);
  shape.quadraticCurveTo(-0.095, 0.24 * lengthScale, -0.055, 0.56 * lengthScale);
  shape.quadraticCurveTo(-0.025, 0.76 * lengthScale, 0.015, 0.82 * lengthScale);
  shape.lineTo(0.085, 0.78 * lengthScale);
  shape.quadraticCurveTo(0.115, 0.45 * lengthScale, 0.085, 0.16 * lengthScale);
  shape.lineTo(0.055, 0.0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    steps: 6,
  });
  geo.center();

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const twistAngle = (y + 0.41 * lengthScale) * 0.62;
    const cosA = Math.cos(twistAngle);
    const sinA = Math.sin(twistAngle);
    pos.setX(i, x * cosA - z * sinA);
    pos.setZ(i, x * sinA + z * cosA);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createHangarFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createRadialGradient(512, 512, 80, 512, 512, 720);
  bg.addColorStop(0, '#2a3341');
  bg.addColorStop(1, '#18202c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 4200; i++) {
    const x = hash2(i, 11) * 1024;
    const y = hash2(i, 12) * 1024;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.055)';
    ctx.fillRect(x, y, 2 + hash2(i, 13) * 4, 2 + hash2(i, 14) * 4);
  }

  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = 'rgba(8, 12, 18, 0.14)';
    ctx.beginPath();
    ctx.ellipse(
      240 + hash2(i, 21) * 560,
      300 + hash2(i, 22) * 420,
      20 + hash2(i, 23) * 55,
      8 + hash2(i, 24) * 24,
      hash2(i, 25) * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(8, 12, 18, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 1024; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(217, 149, 24, 0.72)';
  ctx.lineWidth = 10;
  ctx.setLineDash([34, 16]);
  ctx.strokeRect(212, 292, 600, 440);
  ctx.restore();

  ctx.fillStyle = 'rgba(217, 149, 24, 0.65)';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BAY 04 · UNIVERSAL PROPULSION STAND', 512, 266);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('FOD CONTROLLED WORK AREA · TOOL CHECK REQUIRED', 512, 774);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHangarWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b2534';
  ctx.fillRect(0, 0, 1024, 512);

  for (let x = 0; x < 1024; x += 24) {
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.fillRect(x, 0, 8, 512);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(x + 12, 0, 8, 512);
  }

  ctx.fillStyle = '#252f3d';
  ctx.fillRect(0, 380, 1024, 132);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, 372, 1024, 8);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.32)';
  ctx.font = 'bold 38px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('MAINTENANCE HANGAR BAY 04', 512, 210);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createToolFoamTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#171c26';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 240);

  for (let i = 0; i < 5; i++) {
    const x = 36 + i * 94;
    ctx.fillStyle = '#070a10';
    ctx.fillRect(x, 42, 64, 172);
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, 42, 64, 172);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildHangarEnvironment(maxAnisotropy: number): THREE.Group {
  const env = new THREE.Group();

  const floorTex = createHangarFloorTexture(maxAnisotropy);
  const floorGeo = new THREE.PlaneGeometry(24, 24);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.42,
    metalness: 0.16,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.receiveShadow = true;
  floor.name = 'hangar-floor';
  floor.userData.isWalkableFloor = true;
  env.add(floor);

  const wallTex = createHangarWallTexture(maxAnisotropy);
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: 0.72,
    metalness: 0.35,
  });
  const beamMat = new THREE.MeshStandardMaterial({
    color: 0x2b3648,
    roughness: 0.45,
    metalness: 0.78,
  });
  const chockRubber = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
    metalness: 0.05,
  });
  const ledFixtureMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 8, 0.4), wallMat);
  backWall.position.set(0, 4, -6.5);
  backWall.receiveShadow = true;
  env.add(backWall);

  for (let x = -8; x <= 8; x += 4) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 8, 0.36), beamMat);
    col.position.set(x, 4, -6.15);
    col.castShadow = true;
    env.add(col);

    const overhead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 13), beamMat);
    overhead.position.set(x, 7.15, 0);
    env.add(overhead);

    if (Math.abs(x) <= 4) {
      const fixtureHousing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.38), beamMat);
      fixtureHousing.position.set(x, 6.85, 0.5);
      env.add(fixtureHousing);

      const ledLens = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.04, 0.28), ledFixtureMat);
      ledLens.position.set(x, 6.78, 0.5);
      env.add(ledLens);
    }
  }

  for (const cx of [-2.05, 2.45]) {
    const chock = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.22, 3), chockRubber);
    chock.rotation.z = Math.PI / 2;
    chock.position.set(cx, 0.07, 1.06);
    chock.castShadow = true;
    env.add(chock);
  }

  const bollardYellow = new THREE.MeshStandardMaterial({
    color: 0xc27803,
    roughness: 0.42,
    metalness: 0.35,
  });
  for (const bx of [-5.8, 5.2]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.88, 16), bollardYellow);
    bollard.position.set(bx, 0.44, -3.2);
    bollard.castShadow = true;
    env.add(bollard);
  }

  return env;
}

export function buildEngineStandAndTurbofan(
  maxAnisotropy = 4,
  engineType: RepairEngineType = 'turbofan'
): {
  group: THREE.Group;
  fanRotor: THREE.Group;
} {
  const root = new THREE.Group();

  const standYellow = new THREE.MeshStandardMaterial({
    color: 0xc2870e,
    roughness: 0.44,
    metalness: 0.42,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x1c2430,
    roughness: 0.42,
    metalness: 0.86,
  });
  const brushedTi = new THREE.MeshStandardMaterial({
    color: 0xc4cdd8,
    roughness: 0.24,
    metalness: 0.92,
  });
  const chromeLip = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.96,
  });
  const cowlMat = new THREE.MeshStandardMaterial({
    map: createEngineCowlTexture(maxAnisotropy),
    roughness: 0.36,
    metalness: 0.68,
    side: THREE.DoubleSide,
  });
  const linerMat = new THREE.MeshStandardMaterial({
    map: createAcousticLinerTexture(maxAnisotropy),
    roughness: 0.78,
    metalness: 0.18,
    side: THREE.BackSide,
  });
  const spinnerMat = new THREE.MeshStandardMaterial({
    map: createSpinnerSwirlTexture(maxAnisotropy),
    roughness: 0.34,
    metalness: 0.55,
  });
  const exhaustMat = new THREE.MeshStandardMaterial({
    map: createInconelExhaustTexture(maxAnisotropy),
    roughness: 0.32,
    metalness: 0.88,
    side: THREE.DoubleSide,
  });
  const combustorMat = new THREE.MeshStandardMaterial({
    color: 0x8c5a3c,
    emissive: 0x451a03,
    emissiveIntensity: 0.22,
    roughness: 0.42,
    metalness: 0.72,
    side: THREE.DoubleSide,
  });

  // Universal tubular engine maintenance stand grounded at y = 0
  [0.95, -0.95].forEach((z) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.14), standYellow);
    rail.position.set(0.2, 0.14, z);
    rail.castShadow = true;
    rail.receiveShadow = true;
    root.add(rail);
  });

  for (const cx of [-1.85, 2.25]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 2.04), standYellow);
    cross.position.set(cx, 0.14, 0);
    cross.castShadow = true;
    root.add(cross);

    for (const cz of [-0.95, 0.95]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 16), darkSteel);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(cx, 0.09, cz);
      root.add(wheel);
    }
  }

  for (const sx of [-1.05, 1.35]) {
    for (const sz of [-0.9, 0.9]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 1.15, 12), standYellow);
      post.position.set(sx, 0.72, sz);
      post.rotation.z = sx < 0 ? -0.14 : 0.14;
      post.rotation.x = sz < 0 ? 0.25 : -0.25;
      post.castShadow = true;
      root.add(post);
    }
    const saddle = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.052, 12, 28, Math.PI),
      standYellow
    );
    saddle.rotation.y = Math.PI / 2;
    saddle.rotation.z = Math.PI;
    saddle.position.set(sx, 1.68, 0);
    root.add(saddle);
  }

  const engine = new THREE.Group();
  engine.position.set(0, 1.68, 0);
  root.add(engine);

  const fanRotor = new THREE.Group();

  if (engineType === 'turbofan') {
    fanRotor.position.x = -1.82;
    engine.add(fanRotor);

    const spinnerGeo = new THREE.ConeGeometry(0.32, 0.68, 32);
    spinnerGeo.rotateZ(Math.PI / 2);
    const spinner = new THREE.Mesh(spinnerGeo, spinnerMat);
    spinner.position.x = -0.34;
    fanRotor.add(spinner);

    const hubGeo = new THREE.CylinderGeometry(0.35, 0.36, 0.28, 32);
    hubGeo.rotateZ(Math.PI / 2);
    fanRotor.add(new THREE.Mesh(hubGeo, brushedTi));

    const sweptBladeGeo = createSweptFanBladeGeometry(1);
    for (let i = 0; i < 22; i++) {
      const ang = (i / 22) * Math.PI * 2;
      const blade = new THREE.Mesh(sweptBladeGeo, brushedTi);
      blade.position.set(0, Math.cos(ang) * 0.73, Math.sin(ang) * 0.73);
      blade.rotation.x = ang;
      blade.rotation.y = 0.36;
      blade.castShadow = true;
      fanRotor.add(blade);
    }

    const fanCowlGeo = new THREE.CylinderGeometry(1.23, 1.25, 1.12, 40, 1, true, Math.PI * 0.6, Math.PI * 1.45);
    fanCowlGeo.rotateZ(Math.PI / 2);
    const fanCowl = new THREE.Mesh(fanCowlGeo, cowlMat);
    fanCowl.position.x = -1.72;
    fanCowl.castShadow = true;
    engine.add(fanCowl);

    const innerBarrelGeo = new THREE.CylinderGeometry(1.19, 1.21, 1.1, 40, 1, true, Math.PI * 0.6, Math.PI * 1.45);
    innerBarrelGeo.rotateZ(Math.PI / 2);
    const innerBarrel = new THREE.Mesh(innerBarrelGeo, linerMat);
    innerBarrel.position.x = -1.72;
    engine.add(innerBarrel);

    const intakeLip = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.05, 16, 48, Math.PI * 1.45), chromeLip);
    intakeLip.rotation.y = Math.PI / 2;
    intakeLip.rotation.x = -Math.PI * 0.1;
    intakeLip.position.x = -2.28;
    engine.add(intakeLip);

    for (let s = 0; s < 6; s++) {
      const r = 0.72 - s * 0.045;
      const xPos = -1.02 + s * 0.24;
      const diskGeo = new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.12, 24);
      diskGeo.rotateZ(Math.PI / 2);
      const disk = new THREE.Mesh(diskGeo, darkSteel);
      disk.position.x = xPos;
      engine.add(disk);

      for (let b = 0; b < 16; b++) {
        const ang = (b / 16) * Math.PI * 2;
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.035, r * 0.45, 0.075), brushedTi);
        bl.position.set(xPos, Math.cos(ang) * r * 0.78, Math.sin(ang) * r * 0.78);
        bl.rotation.x = ang;
        bl.rotation.y = 0.26;
        engine.add(bl);
      }
    }

    const compCaseGeo = new THREE.CylinderGeometry(0.77, 0.58, 1.42, 36, 1, true, Math.PI * 0.55, Math.PI * 1.35);
    compCaseGeo.rotateZ(Math.PI / 2);
    const compCase = new THREE.Mesh(compCaseGeo, cowlMat);
    compCase.position.x = -0.45;
    engine.add(compCase);

    const combGeo = new THREE.CylinderGeometry(0.54, 0.56, 0.84, 32, 1, true);
    combGeo.rotateZ(Math.PI / 2);
    const comb = new THREE.Mesh(combGeo, combustorMat);
    comb.position.x = 0.58;
    engine.add(comb);

    const hmu = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.3), brushedTi);
    hmu.position.set(-0.32, 0.86, 0.36);
    hmu.castShadow = true;
    engine.add(hmu);

    engine.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.32, 0.86, 0.45),
            new THREE.Vector3(-0.12, 0.84, 0.48),
            new THREE.Vector3(0.24, 0.62, 0.28),
          ]),
          14,
          0.032,
          10,
          false
        ),
        chromeLip
      )
    );

    engine.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.7, 0.48, 0.55),
            new THREE.Vector3(0.1, 0.32, 0.58),
            new THREE.Vector3(0.72, 0.42, 0.54),
          ]),
          14,
          0.018,
          8,
          false
        ),
        darkSteel
      )
    );

    for (let t = 0; t < 4; t++) {
      const r = 0.52 + t * 0.08;
      const tDiskGeo = new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.11, 24);
      tDiskGeo.rotateZ(Math.PI / 2);
      const tDisk = new THREE.Mesh(tDiskGeo, darkSteel);
      tDisk.position.x = 1.18 + t * 0.25;
      engine.add(tDisk);
    }

    const tCaseGeo = new THREE.CylinderGeometry(0.58, 0.82, 1.08, 36, 1, true, Math.PI * 0.5, Math.PI * 1.4);
    tCaseGeo.rotateZ(Math.PI / 2);
    const tCase = new THREE.Mesh(tCaseGeo, darkSteel);
    tCase.position.x = 1.56;
    engine.add(tCase);

    const nozGeo = new THREE.CylinderGeometry(0.76, 0.52, 0.92, 36, 1, true);
    nozGeo.rotateZ(Math.PI / 2);
    const noz = new THREE.Mesh(nozGeo, exhaustMat);
    noz.position.x = 2.48;
    engine.add(noz);

    const plugGeo = new THREE.ConeGeometry(0.3, 0.88, 28);
    plugGeo.rotateZ(-Math.PI / 2);
    const plug = new THREE.Mesh(plugGeo, exhaustMat);
    plug.position.x = 2.58;
    engine.add(plug);

    const gearbox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 0.52), brushedTi);
    gearbox.position.set(-0.6, -0.96, 0.04);
    gearbox.castShadow = true;
    engine.add(gearbox);

    const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.58, 12), darkSteel);
    towerShaft.position.set(-0.6, -0.58, 0);
    engine.add(towerShaft);

    const exciter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.18), darkSteel);
    exciter.position.set(0.34, -0.74, 0.44);
    engine.add(exciter);
  } else if (engineType === 'turbojet') {
    // Slender Supersonic Pure Axial Turbojet + Cannular Tubes + Variable Reheat Nozzle
    fanRotor.position.x = -1.62;
    engine.add(fanRotor);

    const spikeGeo = new THREE.ConeGeometry(0.24, 0.92, 28);
    spikeGeo.rotateZ(Math.PI / 2);
    const spike = new THREE.Mesh(spikeGeo, spinnerMat);
    spike.position.x = -0.35;
    fanRotor.add(spike);

    const igvBladeGeo = createSweptFanBladeGeometry(0.54);
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const b = new THREE.Mesh(igvBladeGeo, brushedTi);
      b.position.set(0, Math.cos(ang) * 0.44, Math.sin(ang) * 0.44);
      b.rotation.x = ang;
      b.rotation.y = 0.28;
      fanRotor.add(b);
    }

    const intakeRing = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.045, 14, 42), chromeLip);
    intakeRing.rotation.y = Math.PI / 2;
    intakeRing.position.x = -1.78;
    engine.add(intakeRing);

    const compCowlGeo = new THREE.CylinderGeometry(0.74, 0.62, 1.55, 36, 1, true, Math.PI * 0.55, Math.PI * 1.4);
    compCowlGeo.rotateZ(Math.PI / 2);
    const compCowl = new THREE.Mesh(compCowlGeo, cowlMat);
    compCowl.position.x = -1.0;
    engine.add(compCowl);

    for (let s = 0; s < 8; s++) {
      const r = 0.66 - s * 0.02;
      const diskGeo = new THREE.CylinderGeometry(r * 0.65, r * 0.65, 0.09, 20);
      diskGeo.rotateZ(Math.PI / 2);
      const disk = new THREE.Mesh(diskGeo, darkSteel);
      disk.position.x = -1.42 + s * 0.19;
      engine.add(disk);
    }

    // Cannular flame tubes
    for (let c = 0; c < 8; c++) {
      const ang = (c / 8) * Math.PI * 2;
      const tubeGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.85, 16);
      tubeGeo.rotateZ(Math.PI / 2);
      const tube = new THREE.Mesh(tubeGeo, combustorMat);
      tube.position.set(0.35, Math.cos(ang) * 0.42, Math.sin(ang) * 0.42);
      engine.add(tube);
    }

    // Reheat afterburner jetpipe & variable exhaust petals
    const jetPipeGeo = new THREE.CylinderGeometry(0.62, 0.66, 1.45, 32, 1, true);
    jetPipeGeo.rotateZ(Math.PI / 2);
    const jetPipe = new THREE.Mesh(jetPipeGeo, exhaustMat);
    jetPipe.position.x = 1.52;
    engine.add(jetPipe);

    for (let p = 0; p < 14; p++) {
      const ang = (p / 14) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.03), exhaustMat);
      petal.position.set(2.42, Math.cos(ang) * 0.58, Math.sin(ang) * 0.58);
      petal.rotation.x = ang;
      petal.rotation.z = -0.18;
      engine.add(petal);
    }

    const sump = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.42), darkSteel);
    sump.position.set(-0.45, -0.78, 0.08);
    engine.add(sump);
  } else if (engineType === 'turboprop') {
    // PT6A Reverse-Flow Free-Turbine Turboprop with 4-Blade Propeller & Twin Exhaust Stacks
    fanRotor.position.x = -1.98;
    engine.add(fanRotor);

    const propConeGeo = new THREE.ConeGeometry(0.28, 0.62, 28);
    propConeGeo.rotateZ(Math.PI / 2);
    const propCone = new THREE.Mesh(propConeGeo, chromeLip);
    propCone.position.x = -0.3;
    fanRotor.add(propCone);

    const propBladeGeo = createSweptFanBladeGeometry(1.38);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const pBlade = new THREE.Mesh(propBladeGeo, darkSteel);
      pBlade.position.set(0, Math.cos(ang) * 0.68, Math.sin(ang) * 0.68);
      pBlade.rotation.x = ang;
      pBlade.rotation.y = 0.42;
      pBlade.castShadow = true;
      fanRotor.add(pBlade);
    }

    // Front 2-stage planetary reduction gearbox
    const rgbGeo = new THREE.CylinderGeometry(0.32, 0.44, 0.72, 28);
    rgbGeo.rotateZ(Math.PI / 2);
    const rgb = new THREE.Mesh(rgbGeo, brushedTi);
    rgb.position.x = -1.38;
    rgb.castShadow = true;
    engine.add(rgb);

    // Governor dome
    const gov = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 16), darkSteel);
    gov.position.set(-1.18, 0.46, 0.14);
    engine.add(gov);

    // Twin swept exhaust stubs
    for (const side of [-1, 1]) {
      const stubGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.55, 16);
      const stub = new THREE.Mesh(stubGeo, exhaustMat);
      stub.position.set(-0.78, 0.24, side * 0.54);
      stub.rotation.x = side * 0.65;
      stub.rotation.z = 0.35;
      engine.add(stub);
    }

    // Reverse-flow core & C-flange housing
    const coreGeo = new THREE.CylinderGeometry(0.46, 0.48, 1.9, 32, 1, true, Math.PI * 0.55, Math.PI * 1.4);
    coreGeo.rotateZ(Math.PI / 2);
    const core = new THREE.Mesh(coreGeo, cowlMat);
    core.position.x = 0.05;
    engine.add(core);

    const innerHot = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.25, 24), combustorMat);
    innerHot.rotation.z = Math.PI / 2;
    innerHot.position.x = 0.12;
    engine.add(innerHot);

    // Aft plenum screen & accessory gearbox
    const screenGeo = new THREE.CylinderGeometry(0.5, 0.46, 0.65, 28);
    screenGeo.rotateZ(Math.PI / 2);
    const screen = new THREE.Mesh(screenGeo, linerMat);
    screen.position.x = 1.42;
    engine.add(screen);

    const aftAgb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.38, 0.48), darkSteel);
    aftAgb.position.set(1.88, -0.1, 0);
    engine.add(aftAgb);
  } else if (engineType === 'turboshaft') {
    // GE T700 Modular Rotorcraft Turboshaft with IPS & Aft Coaxial Output Shaft
    fanRotor.position.x = -1.48;
    engine.add(fanRotor);

    const ipsBodyGeo = new THREE.CylinderGeometry(0.58, 0.52, 0.78, 32);
    ipsBodyGeo.rotateZ(Math.PI / 2);
    const ipsBody = new THREE.Mesh(ipsBodyGeo, cowlMat);
    ipsBody.position.x = -1.35;
    ipsBody.castShadow = true;
    engine.add(ipsBody);

    const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 14, 36), chromeLip);
    lipRing.rotation.y = Math.PI / 2;
    lipRing.position.x = -1.74;
    engine.add(lipRing);

    const topMod = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.56), brushedTi);
    topMod.position.set(-0.62, 0.68, 0);
    topMod.castShadow = true;
    engine.add(topMod);

    const coreGeo = new THREE.CylinderGeometry(0.48, 0.44, 1.85, 32, 1, true, Math.PI * 0.5, Math.PI * 1.45);
    coreGeo.rotateZ(Math.PI / 2);
    const core = new THREE.Mesh(coreGeo, cowlMat);
    core.position.x = 0.05;
    engine.add(core);

    const hotCore = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.95, 24), combustorMat);
    hotCore.rotation.z = Math.PI / 2;
    hotCore.position.x = 0.25;
    engine.add(hotCore);

    // Angled aft exhaust scroll & power turbine output shaft
    const exhGeo = new THREE.CylinderGeometry(0.42, 0.5, 0.9, 28, 1, true);
    exhGeo.rotateZ(Math.PI / 2);
    const exh = new THREE.Mesh(exhGeo, exhaustMat);
    exh.position.set(1.42, 0.08, -0.15);
    exh.rotation.y = 0.22;
    engine.add(exh);

    const outShaftGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.95, 20);
    outShaftGeo.rotateZ(Math.PI / 2);
    const outShaft = new THREE.Mesh(outShaftGeo, chromeLip);
    outShaft.position.x = 1.82;
    engine.add(outShaft);

    const outFlangeGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.08, 20);
    outFlangeGeo.rotateZ(Math.PI / 2);
    const outFlange = new THREE.Mesh(outFlangeGeo, brushedTi);
    outFlange.position.x = 2.02;
    engine.add(outFlange);

    const lowerSump = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.3, 0.48), darkSteel);
    lowerSump.position.set(-0.55, -0.68, 0);
    engine.add(lowerSump);
  } else {
    // Lycoming IO-360 Horizontally Opposed 4-Cylinder Air-Cooled Piston Engine
    fanRotor.position.x = -1.85;
    engine.add(fanRotor);

    const propSpinner = new THREE.ConeGeometry(0.24, 0.5, 28);
    propSpinner.rotateZ(Math.PI / 2);
    const sp = new THREE.Mesh(propSpinner, chromeLip);
    sp.position.x = -0.25;
    fanRotor.add(sp);

    const pistonBladeGeo = createSweptFanBladeGeometry(1.45);
    for (let i = 0; i < 2; i++) {
      const ang = i * Math.PI;
      const pb = new THREE.Mesh(pistonBladeGeo, darkSteel);
      pb.position.set(0, Math.cos(ang) * 0.7, Math.sin(ang) * 0.7);
      pb.rotation.x = ang;
      pb.rotation.y = 0.38;
      pb.castShadow = true;
      fanRotor.add(pb);
    }

    // Cast aluminum crankcase & crankshaft snout
    const snoutGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.55, 20);
    snoutGeo.rotateZ(Math.PI / 2);
    const snout = new THREE.Mesh(snoutGeo, brushedTi);
    snout.position.x = -1.48;
    engine.add(snout);

    const crankcase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.56, 0.54), brushedTi);
    crankcase.position.set(-0.35, 0.05, 0);
    crankcase.castShadow = true;
    engine.add(crankcase);

    // 4 Opposed Finned Cylinders (2 port, 2 starboard) + rocker covers + exhaust stacks
    const cylPositions: [number, number][] = [
      [-0.78, 0.66],
      [0.14, 0.66],
      [-0.64, -0.66],
      [0.28, -0.66],
    ];
    cylPositions.forEach(([cx, cz]) => {
      const barrelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.66, 20);
      barrelGeo.rotateX(Math.PI / 2);
      const barrel = new THREE.Mesh(barrelGeo, darkSteel);
      barrel.position.set(cx, 0.14, cz * 0.78);
      barrel.castShadow = true;
      engine.add(barrel);

      // Cooling fins
      for (let f = 0; f < 6; f++) {
        const finGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.025, 20);
        finGeo.rotateX(Math.PI / 2);
        const fin = new THREE.Mesh(finGeo, brushedTi);
        fin.position.set(cx, 0.14, cz * (0.48 + f * 0.1));
        engine.add(fin);
      }

      const rockerCover = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.14), darkSteel);
      rockerCover.position.set(cx, 0.14, cz * 1.18);
      engine.add(rockerCover);
    });

    // Lower oil induction sump & rear dual magnetos
    const oilSump = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.42, 0.48), darkSteel);
    oilSump.position.set(-0.25, -0.45, 0);
    engine.add(oilSump);

    for (const mz of [-0.24, 0.24]) {
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.22), darkSteel);
      mag.position.set(0.88, 0.05, mz);
      engine.add(mag);
    }
  }

  return { group: root, fanRotor };
}

export function buildToolMesh(toolId: RepairToolId): THREE.Group {
  const g = new THREE.Group();
  g.userData.toolId = toolId;

  const chrome = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    metalness: 0.94,
    roughness: 0.16,
  });
  const darkGrip = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.12,
    roughness: 0.82,
  });

  switch (toolId) {
    case 'torque-wrench': {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.38, 12), chrome);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.z = 0.18;
      g.add(shaft);

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.16, 12), darkGrip);
      handle.rotation.x = Math.PI / 2;
      handle.position.z = 0.02;
      g.add(handle);

      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.034, 16), chrome);
      head.position.z = 0.38;
      g.add(head);

      const lcd = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.014, 0.076),
        new THREE.MeshStandardMaterial({
          color: 0xd97706,
          emissive: 0x92400e,
          emissiveIntensity: 0.45,
        })
      );
      lcd.position.set(0, 0.019, 0.18);
      g.add(lcd);
      break;
    }

    case 'blend-stone': {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.026, 0.22, 16),
        new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.55, roughness: 0.35 })
      );
      body.rotation.x = Math.PI / 2;
      body.position.z = 0.12;
      g.add(body);

      const collet = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.06, 12), chrome);
      collet.rotation.x = Math.PI / 2;
      collet.position.z = 0.26;
      g.add(collet);

      const stone = new THREE.Mesh(
        new THREE.ConeGeometry(0.022, 0.065, 14),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, metalness: 0.18 })
      );
      stone.rotation.x = Math.PI / 2;
      stone.position.z = 0.32;
      g.add(stone);
      break;
    }

    case 'borescope': {
      const handset = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.034, 0.14), darkGrip);
      handset.position.set(0, 0, 0.06);
      g.add(handset);

      const screen = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.008, 0.072),
        new THREE.MeshStandardMaterial({
          color: 0x059669,
          emissive: 0x047857,
          emissiveIntensity: 0.45,
        })
      );
      screen.position.set(0, 0.018, 0.07);
      g.add(screen);

      const probeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0.13),
        new THREE.Vector3(0.015, 0.02, 0.24),
        new THREE.Vector3(-0.01, 0.01, 0.36),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(probeCurve, 12, 0.0075, 8, false), chrome));

      const tipLed = new THREE.Mesh(
        new THREE.SphereGeometry(0.012, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0xf8fafc,
          emissive: 0x34d399,
          emissiveIntensity: 0.9,
        })
      );
      tipLed.position.set(-0.01, 0.01, 0.365);
      g.add(tipLed);
      break;
    }

    case 'lockwire-pliers': {
      const jaw1 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.26), chrome);
      jaw1.position.set(-0.011, 0, 0.15);
      jaw1.rotation.y = 0.05;
      g.add(jaw1);

      const jaw2 = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.26), chrome);
      jaw2.position.set(0.011, 0, 0.15);
      jaw2.rotation.y = -0.05;
      g.add(jaw2);

      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.04, 12),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 })
      );
      knob.rotation.x = Math.PI / 2;
      knob.position.z = 0.01;
      g.add(knob);
      break;
    }

    case 'multimeter': {
      const meterBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.084, 0.036, 0.16),
        new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.58, metalness: 0.12 })
      );
      meterBody.position.set(0, 0, 0.08);
      g.add(meterBody);

      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 16), darkGrip);
      dial.position.set(0, 0.02, 0.06);
      g.add(dial);

      const probeRod = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.18, 8), chrome);
      probeRod.rotation.x = Math.PI / 2;
      probeRod.position.set(0.02, 0, 0.24);
      g.add(probeRod);
      break;
    }
  }

  g.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.userData.toolId = toolId;
    }
  });

  return g;
}

export function buildToolTrolley(maxAnisotropy: number): {
  trolleyGroup: THREE.Group;
  trayToolMeshes: Record<RepairToolId, THREE.Group>;
} {
  const trolley = new THREE.Group();
  trolley.position.copy(TROLLEY_POS);

  const industrialCrimson = new THREE.MeshStandardMaterial({
    color: 0x881b1b,
    roughness: 0.34,
    metalness: 0.56,
  });
  const darkTrim = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.55,
    metalness: 0.55,
  });
  const chrome = new THREE.MeshStandardMaterial({
    color: 0xdbe2ea,
    roughness: 0.18,
    metalness: 0.92,
  });

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.88, 0.62), industrialCrimson);
  cabinet.position.set(0, 0.54, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  trolley.add(cabinet);

  for (const cx of [-0.52, 0.52]) {
    for (const cz of [-0.22, 0.22]) {
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 14), darkTrim);
      caster.rotation.z = Math.PI / 2;
      caster.position.set(cx, 0.05, cz);
      trolley.add(caster);
    }
  }

  for (let d = 0; d < 4; d++) {
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.03), darkTrim);
    drawer.position.set(0, 0.24 + d * 0.18, 0.315);
    trolley.add(drawer);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.022, 0.03), chrome);
    handle.position.set(0, 0.26 + d * 0.18, 0.335);
    trolley.add(handle);
  }

  const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.54, 12), chrome);
  pushBar.rotation.x = Math.PI / 2;
  pushBar.position.set(0.68, 0.92, 0);
  trolley.add(pushBar);

  const foamTex = createToolFoamTexture(maxAnisotropy);
  const foam = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.04, 0.54),
    new THREE.MeshStandardMaterial({ map: foamTex, roughness: 0.88, metalness: 0.05 })
  );
  foam.position.set(0, 1.0, 0);
  foam.receiveShadow = true;
  trolley.add(foam);

  const trayToolMeshes = {} as Record<RepairToolId, THREE.Group>;
  REPAIR_TOOLS.forEach((spec) => {
    const toolMesh = buildToolMesh(spec.id);
    toolMesh.position.set(...spec.slotOffset);
    toolMesh.rotation.y = Math.PI * 0.05;
    trolley.add(toolMesh);
    trayToolMeshes[spec.id] = toolMesh;
  });

  return { trolleyGroup: trolley, trayToolMeshes };
}

export interface MechanicRig {
  root: THREE.Group;
  hips: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  rightForearm: THREE.Group;
  rightHandSocket: THREE.Group;
  head: THREE.Group;
}

export function buildMechanicCharacter(variant: 'primary' | 'partner' = 'primary'): MechanicRig {
  const root = new THREE.Group();
  const isPartner = variant === 'partner';

  const coverallMat = new THREE.MeshStandardMaterial({
    color: isPartner ? 0x134e4a : 0x1b2638,
    roughness: 0.86,
    metalness: 0.04,
  });
  const kneePadMat = new THREE.MeshStandardMaterial({
    color: 0x111722,
    roughness: 0.78,
    metalness: 0.08,
  });
  const reflectiveMat = new THREE.MeshStandardMaterial({
    color: isPartner ? 0xfbbf24 : 0xcbd5e1,
    emissive: isPartner ? 0x78350f : 0x000000,
    emissiveIntensity: isPartner ? 0.25 : 0,
    roughness: 0.28,
    metalness: 0.45,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: isPartner ? 0xb57f5c : 0xc99674,
    roughness: 0.72,
    metalness: 0.02,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    roughness: 0.72,
    metalness: 0.1,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x1a1512,
    roughness: 0.68,
    metalness: 0.08,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: isPartner ? 0xb45309 : 0x263244,
    roughness: 0.55,
    metalness: 0.12,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.55,
  });

  const hips = new THREE.Group();
  hips.position.y = 0.89;
  root.add(hips);

  const makeLeg = (xOffset: number) => {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.4, 14), coverallMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    leg.add(thigh);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.14), kneePadMat);
    kneePad.position.set(0, -0.41, 0.015);
    leg.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.064, 0.39, 14), coverallMat);
    shin.position.y = -0.61;
    shin.castShadow = true;
    leg.add(shin);

    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.071, 0.069, 0.038, 14), reflectiveMat);
    stripe.position.y = -0.67;
    leg.add(stripe);

    const bootUpper = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.09, 0.22), bootMat);
    bootUpper.position.set(0, -0.825, 0.035);
    bootUpper.castShadow = true;
    leg.add(bootUpper);

    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.026, 0.235), kneePadMat);
    bootSole.position.set(0, -0.876, 0.035);
    leg.add(bootSole);

    return leg;
  };

  const leftLeg = makeLeg(-0.115);
  const rightLeg = makeLeg(0.115);
  hips.add(leftLeg, rightLeg);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.155, 0.24, 16), coverallMat);
  waist.scale.set(1.12, 1, 0.72);
  waist.position.y = 0.12;
  waist.castShadow = true;
  hips.add(waist);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.165, 0.3, 16), coverallMat);
  chest.scale.set(1.15, 1, 0.74);
  chest.position.y = 0.38;
  chest.castShadow = true;
  hips.add(chest);

  const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.34, 8, 12), coverallMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.y = 0.5;
  shoulders.castShadow = true;
  hips.add(shoulders);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.055, 0.25), kneePadMat);
  belt.position.y = 0.03;
  hips.add(belt);

  const buckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.058, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 })
  );
  buckle.position.set(0, 0.03, 0.126);
  hips.add(buckle);

  const chestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.032, 0.28), reflectiveMat);
  chestStripe.position.y = 0.36;
  hips.add(chestStripe);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 12), skinMat);
  neck.position.set(0, 0.57, 0);
  hips.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.69, 0.01);
  hips.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.112, 20, 18), skinMat);
  cranium.scale.set(0.88, 1.06, 0.96);
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.075, 0.125), skinMat);
  jaw.position.set(0, -0.055, 0.02);
  head.add(jaw);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.119, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    capMat
  );
  cap.scale.set(0.92, 1.02, 1.0);
  cap.position.y = 0.02;
  cap.castShadow = true;
  head.add(cap);

  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.014, 0.1), capMat);
  brim.position.set(0, 0.035, 0.12);
  head.add(brim);

  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.04, 0.06), visorMat);
  goggles.position.set(0, 0.01, 0.095);
  head.add(goggles);

  const makeGlovedHand = () => {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.075, 0.036), gloveMat);
    palm.position.y = -0.03;
    hand.add(palm);

    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.055, 0.028), gloveMat);
    fingers.position.set(0, -0.08, 0.008);
    fingers.rotation.x = -0.25;
    hand.add(fingers);

    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.045, 0.024), gloveMat);
    thumb.position.set(0.038, -0.035, 0.02);
    thumb.rotation.z = -0.35;
    hand.add(thumb);
    return hand;
  };

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.255, 0.49, 0);
  hips.add(leftArm);

  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.25, 12), coverallMat);
  lUpper.position.y = -0.13;
  lUpper.castShadow = true;
  leftArm.add(lUpper);

  const lLower = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.24, 12), coverallMat);
  lLower.position.y = -0.36;
  lLower.castShadow = true;
  leftArm.add(lLower);

  const lHand = makeGlovedHand();
  lHand.position.y = -0.47;
  leftArm.add(lHand);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.255, 0.49, 0);
  hips.add(rightArm);

  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.25, 12), coverallMat);
  rUpper.position.y = -0.13;
  rUpper.castShadow = true;
  rightArm.add(rUpper);

  const rightForearm = new THREE.Group();
  rightForearm.position.set(0, -0.25, 0);
  rightArm.add(rightForearm);

  const rLower = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.24, 12), coverallMat);
  rLower.position.y = -0.12;
  rLower.castShadow = true;
  rightForearm.add(rLower);

  const rHand = makeGlovedHand();
  rHand.position.y = -0.23;
  rightForearm.add(rHand);

  const rightHandSocket = new THREE.Group();
  rightHandSocket.position.set(0, -0.27, 0.04);
  rightForearm.add(rightHandSocket);

  return {
    root,
    hips,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    rightForearm,
    rightHandSocket,
    head,
  };
}

export interface DefectVisualHandles {
  root: THREE.Group;
  faultGroup: THREE.Group;
  repairedGroup: THREE.Group;
  ringMesh: THREE.Mesh;
}

export function buildDefectVisuals(defect: EngineDefectSpec): DefectVisualHandles {
  const root = new THREE.Group();
  root.position.set(...defect.defectWorldPos);
  root.userData.defectId = defect.id;

  const faultGroup = new THREE.Group();
  const repairedGroup = new THREE.Group();
  repairedGroup.visible = false;
  root.add(faultGroup, repairedGroup);

  const amberBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.8,
  });

  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.007, 10, 28), amberBeaconMat);
  ringMesh.userData.defectId = defect.id;
  root.add(ringMesh);

  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 10, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.userData.defectId = defect.id;
  root.add(hitProxy);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.22 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.35 });

  if (defect.visualKind === 'blade-nick') {
    // Jagged dark stress crevice + upturned metallic impact burr on leading edge
    const crevice = new THREE.Mesh(
      new THREE.ConeGeometry(0.026, 0.065, 3),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7, metalness: 0.5 })
    );
    crevice.rotation.z = Math.PI * 0.5;
    faultGroup.add(crevice);

    const burr = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.055, 0.018),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, metalness: 0.65, roughness: 0.45 })
    );
    burr.position.set(0.01, 0.015, 0.012);
    burr.rotation.z = 0.42;
    faultGroup.add(burr);

    const smoothBlend = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.085, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.14 })
    );
    repairedGroup.add(smoothBlend);
  } else if (defect.visualKind === 'fluid-nut') {
    // Boss flange + backed-off hex nut + glossy iridescent wet oil/fuel stain ring
    const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.045, 16), darkMetal);
    boss.rotation.z = Math.PI / 2;
    faultGroup.add(boss);

    const looseNut = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.044, 0.055, 6),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.25 })
    );
    looseNut.rotation.z = Math.PI / 2;
    looseNut.position.x = 0.042;
    faultGroup.add(looseNut);

    const oilStain = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.014, 10, 20),
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        roughness: 0.06,
        metalness: 0.25,
        transparent: true,
        opacity: 0.82,
      })
    );
    oilStain.rotation.y = Math.PI / 2;
    oilStain.position.x = 0.02;
    faultGroup.add(oilStain);

    const seatedNut = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.055, 6), steelMat);
    seatedNut.rotation.z = Math.PI / 2;
    const torqueSeal = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.012, 0.012),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
    );
    torqueSeal.position.set(0.01, 0.045, 0);
    repairedGroup.add(seatedNut, torqueSeal);
  } else if (defect.visualKind === 'thermal-soot') {
    // Soot charcoal halo + oxidized heat-blistered collar
    const sootHalo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.078, 0.018, 18),
      new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.96, metalness: 0.05 })
    );
    sootHalo.rotation.x = Math.PI / 2;
    faultGroup.add(sootHalo);

    const blister = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.04, 0.05, 14),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.55, metalness: 0.62 })
    );
    blister.rotation.x = Math.PI / 2;
    blister.position.z = 0.02;
    faultGroup.add(blister);

    const cleanPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.075, 14), steelMat);
    cleanPlug.rotation.x = Math.PI / 2;
    repairedGroup.add(cleanPlug);
  } else if (defect.visualKind === 'unwired-bolt') {
    // Twin drilled hex bolts missing safety wire + realistic inspection flag
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.03), darkMetal);
    faultGroup.add(pad);
    for (const bx of [-0.04, 0.04]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.045, 6), steelMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(bx, 0, 0.025);
      faultGroup.add(bolt);
    }
    const redFlag = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.028, 0.004),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 })
    );
    redFlag.position.set(0.05, -0.04, 0.03);
    redFlag.rotation.z = -0.35;
    faultGroup.add(redFlag);

    const cleanPad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.03), darkMetal);
    repairedGroup.add(cleanPad);
    for (const bx of [-0.04, 0.04]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.045, 6), steelMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(bx, 0, 0.025);
      repairedGroup.add(bolt);
    }
    const wireSpan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 0.095, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.16 })
    );
    wireSpan.rotation.z = Math.PI / 2;
    wireSpan.position.set(0, 0, 0.035);
    repairedGroup.add(wireSpan);
  } else {
    // Braided conduit chafed open exposing copper/PTFE inner core + dark scorch mark
    const braidL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.055, 10), steelMat);
    braidL.rotation.z = Math.PI / 2;
    braidL.position.x = -0.05;
    const braidR = braidL.clone();
    braidR.position.x = 0.05;
    const exposedCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 0.07, 10),
      new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.75, roughness: 0.35 })
    );
    exposedCore.rotation.z = Math.PI / 2;
    const charSpot = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.95 })
    );
    charSpot.position.y = 0.01;
    faultGroup.add(braidL, braidR, exposedCore, charSpot);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.15, 12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.15 })
    );
    sleeve.rotation.z = Math.PI / 2;
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 16), steelMat);
    clamp.rotation.y = Math.PI / 2;
    repairedGroup.add(sleeve, clamp);
  }

  root.traverse((obj) => {
    obj.userData.defectId = defect.id;
  });

  return { root, faultGroup, repairedGroup, ringMesh };
}

export interface EngineProcessVisualHandles {
  root: THREE.Group;
  update: (dt: number, elapsed: number, activeStageIndex: number) => void;
}

export function buildEngineProcessVisuals(
  engineType: RepairEngineType,
  engineCenterY = 1.68
): EngineProcessVisualHandles {
  const root = new THREE.Group();
  root.position.y = engineCenterY;

  const processSpec = ENGINE_PROCESS_SPECS[engineType];

  // 120 animated aerodynamic / thermodynamic particles
  const COUNT = 120;
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const phases = new Float32Array(COUNT);
  const lanes = new Float32Array(COUNT); // 0..1 radial or lane selector
  const angles = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i++) {
    phases[i] = i / COUNT;
    lanes[i] = (i * 0.6180339887) % 1;
    angles[i] = ((i * 2.39996) % (Math.PI * 2));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.082,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  root.add(points);

  // Stage highlight ring + core combustion glow light
  const stageRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.018, 10, 40),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
    })
  );
  stageRing.rotation.y = Math.PI / 2;
  root.add(stageRing);

  const coreGlow = new THREE.PointLight(0xf97316, 1.8, 3.8);
  coreGlow.position.set(0.35, 0, 0);
  root.add(coreGlow);

  // Optional 4-stroke cylinder firing orbs for Piston OR shaft torque rings for Turboshaft/Turboprop
  const pistonOrbs: THREE.Mesh[] = [];
  if (engineType === 'piston') {
    const cylCoords: [number, number][] = [
      [-0.78, 0.52],
      [0.14, 0.52],
      [-0.64, -0.52],
      [0.28, -0.52],
    ];
    cylCoords.forEach(([cx, cz]) => {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 14, 12),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
      );
      orb.position.set(cx, 0.14, cz);
      root.add(orb);
      pistonOrbs.push(orb);
    });
  }

  let shaftRing: THREE.Mesh | null = null;
  if (engineType === 'turboshaft' || engineType === 'turboprop') {
    shaftRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.02, 8, 24, Math.PI * 1.45),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.9 })
    );
    shaftRing.rotation.y = Math.PI / 2;
    shaftRing.position.x = engineType === 'turboshaft' ? 1.88 : -1.52;
    root.add(shaftRing);
  }

  const cCold = new THREE.Color(0x38bdf8);
  const cComp = new THREE.Color(0xfbbf24);
  const cBurn = new THREE.Color(0xf97316);
  const cHot = new THREE.Color(0xef4444);
  const cShaft = new THREE.Color(0x10b981);
  const tmpColor = new THREE.Color();

  const update = (dt: number, elapsed: number, activeStageIndex: number) => {
    const stage = processSpec.stages[activeStageIndex] || processSpec.stages[0];
    stageRing.position.set(...stage.focusPos);
    if (engineType === 'piston') {
      stageRing.rotation.y = 0;
      stageRing.scale.setScalar(0.36 + Math.sin(elapsed * 5) * 0.04);
    } else {
      stageRing.rotation.y = Math.PI / 2;
      stageRing.scale.setScalar(0.82 + Math.sin(elapsed * 5) * 0.06);
    }
    (stageRing.material as THREE.MeshBasicMaterial).color.set(stage.accentHex);

    coreGlow.intensity = 1.45 + Math.sin(elapsed * 14) * 0.35;

    if (shaftRing) {
      shaftRing.rotation.x += dt * 7.5;
    }

    if (engineType === 'piston' && pistonOrbs.length === 4) {
      // Firing order 1-3-2-4 across 4-stroke cycle
      const offsets = [0, 0.5, 0.25, 0.75];
      pistonOrbs.forEach((orb, idx) => {
        const cycle = (elapsed * 0.65 + offsets[idx]) % 1;
        const m = orb.material as THREE.MeshBasicMaterial;
        if (cycle < 0.25) {
          m.color.copy(cCold); // Intake
          orb.scale.setScalar(0.9);
        } else if (cycle < 0.5) {
          m.color.copy(cComp); // Compression
          orb.scale.setScalar(0.75 + (cycle - 0.25) * 0.8);
        } else if (cycle < 0.75) {
          m.color.copy(cBurn); // Ignition / Power Bang
          orb.scale.setScalar(1.35 - (cycle - 0.5) * 1.4);
        } else {
          m.color.copy(cHot); // Exhaust
          orb.scale.setScalar(0.85);
        }
      });
    }

    for (let i = 0; i < COUNT; i++) {
      const speed = engineType === 'turbojet' ? 0.62 : engineType === 'piston' ? 0.38 : 0.5;
      phases[i] = (phases[i] + dt * speed) % 1;
      const t = phases[i];
      const lane = lanes[i];
      const ang = angles[i] + elapsed * (lane > 0.45 ? 1.8 : 0.7);

      let x = 0;
      let y = 0;
      let z = 0;

      if (engineType === 'turbofan') {
        const isBypass = lane < 0.55;
        x = -2.5 + t * 5.6;
        if (isBypass) {
          const r = 0.94 + Math.sin(t * Math.PI) * 0.14;
          y = Math.cos(ang) * r;
          z = Math.sin(ang) * r;
          tmpColor.copy(cCold);
        } else {
          const r = t < 0.35 ? 0.48 - t * 0.45 : t < 0.65 ? 0.34 : 0.44 - (t - 0.65) * 0.2;
          y = Math.cos(ang) * r;
          z = Math.sin(ang) * r;
          if (t < 0.25) tmpColor.copy(cCold);
          else if (t < 0.5) tmpColor.copy(cComp);
          else if (t < 0.72) tmpColor.copy(cBurn);
          else tmpColor.copy(cHot);
        }
      } else if (engineType === 'turbojet') {
        x = -2.25 + t * 5.6;
        const r = t < 0.35 ? 0.52 - t * 0.55 : t < 0.65 ? 0.36 : 0.46;
        y = Math.cos(ang) * r;
        z = Math.sin(ang) * r;
        if (t < 0.2) tmpColor.copy(cCold);
        else if (t < 0.45) tmpColor.copy(cComp);
        else if (t < 0.7) tmpColor.copy(cBurn);
        else tmpColor.copy(cHot);
      } else if (engineType === 'turboprop') {
        if (lane < 0.4) {
          // Front propeller slipstream moving aft
          x = -2.2 + t * 2.1;
          const r = 0.85;
          y = Math.cos(ang) * r;
          z = Math.sin(ang) * r;
          tmpColor.copy(cCold);
        } else {
          // Reverse-flow core: enters rear plenum x=1.65 -> forward -> out twin exhaust stubs
          if (t < 0.72) {
            const ct = t / 0.72;
            x = 1.65 - ct * 2.4;
            const r = 0.32;
            y = Math.cos(ang) * r;
            z = Math.sin(ang) * r;
            if (ct < 0.38) tmpColor.copy(cCold);
            else if (ct < 0.68) tmpColor.copy(cComp);
            else tmpColor.copy(cBurn);
          } else {
            const et = (t - 0.72) / 0.28;
            const side = i % 2 === 0 ? 1 : -1;
            x = -0.78 + et * 0.45;
            y = 0.26 + et * 0.35;
            z = side * (0.52 + et * 0.55);
            tmpColor.copy(cHot);
          }
        }
      } else if (engineType === 'turboshaft') {
        if (lane < 0.25) {
          // Torque transfer particles spiraling around aft coaxial shaft
          x = 1.35 + t * 1.05;
          const r = 0.2;
          y = Math.cos(ang * 2.5) * r;
          z = Math.sin(ang * 2.5) * r;
          tmpColor.copy(cShaft);
        } else {
          x = -1.9 + t * 4.2;
          const r = t < 0.2 ? 0.52 : 0.32;
          const zShift = t > 0.72 ? -(t - 0.72) * 1.4 : 0;
          y = Math.cos(ang) * r;
          z = Math.sin(ang) * r + zShift;
          if (t < 0.22) tmpColor.copy(cCold);
          else if (t < 0.48) tmpColor.copy(cComp);
          else if (t < 0.72) tmpColor.copy(cBurn);
          else tmpColor.copy(cHot);
        }
      } else {
        // Piston prop wash + lower exhaust plume
        if (lane < 0.65) {
          x = -2.05 + t * 2.95;
          const r = 0.82;
          y = Math.cos(ang) * r;
          z = Math.sin(ang) * r;
          tmpColor.copy(cCold);
        } else {
          const side = i % 2 === 0 ? 1 : -1;
          x = 0.1 + t * 1.1;
          y = -0.25 - t * 0.42;
          z = side * (0.45 + t * 0.22);
          tmpColor.copy(t < 0.4 ? cBurn : cHot);
        }
      }

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    (geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  };

  return { root, update };
}
