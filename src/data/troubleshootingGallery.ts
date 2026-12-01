import { InspectionScenario } from '../types/aerolearn';
import { VERIFIED_MEDIA } from './verifiedMedia';

export interface DiagnosticCaseStudy {
  id: string;
  code: string;
  title: string;
  systemCategory:
    | 'Abnormal EGT'
    | 'Oil System'
    | 'Fuel & Combustion'
    | 'Compressor Aerodynamics'
    | 'Turbine Thermal'
    | 'Vibration'
    | 'Starting Sequence';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  symptomSummary: string;
  simulatedTelemetry: string[];
  systemOptions: string[];
  correctSystem: string;
  rootCauseOptions: string[];
  correctRootCause: string;
  educationalNextAction: string;
  explanation: string;
}

export const TROUBLESHOOTING_CASES: DiagnosticCaseStudy[] = [
  {
    id: 'diag-egt-streak',
    code: 'CASE-EGT-01',
    title: 'Takeoff EGT Margin Erosion & Localized NGV Distress',
    systemCategory: 'Abnormal EGT',
    difficulty: 'Intermediate',
    symptomSummary:
      'During recent takeoff runs, peak EGT climbs steadily closer to amber warning margin without an accompanying jump in fuel flow or N1 thrust.',
    simulatedTelemetry: [
      'N1 RPM: Normal target',
      'Fuel Flow: Normal for ambient OAT',
      'EGT Trend: +28°C higher than baseline (simulated educational trend)',
      'Core Borescope Hint: Uneven soot & heat discoloration on 2 adjacent HPT NGVs',
    ],
    systemOptions: [
      'Fuel Distribution & Combustor Nozzle Sector',
      'Front Titanium Fan Acoustic Liner',
      'Accessory Gearbox Starter Air Valve',
      'Cockpit EICAS Display Backlight',
    ],
    correctSystem: 'Fuel Distribution & Combustor Nozzle Sector',
    rootCauseOptions: [
      'Partially coked or unevenly atomizing fuel nozzle causing a localized hot streak',
      'Loose nose cone spinner bolt reducing bypass ratio',
      'Excessive hydraulic reservoir fluid level',
      'Open cabin outflow valve during climb',
    ],
    correctRootCause:
      'Partially coked or unevenly atomizing fuel nozzle causing a localized hot streak',
    educationalNextAction:
      'Consult the applicable Fault Isolation Manual / AMM to flow-test suspected fuel nozzles and borescope-inspect downstream HPT vanes.',
    explanation:
      'Asymmetric fuel spray droplets burn unevenly, driving localized thermal spikes across specific Nozzle Guide Vanes and raising average EGT readings.',
  },
  {
    id: 'diag-oil-mcd',
    code: 'CASE-OIL-02',
    title: 'Low Oil Pressure Warning & Ferrous Debris Indication',
    systemCategory: 'Oil System',
    difficulty: 'Intermediate',
    symptomSummary:
      'Cruise indications show gradual oil quantity drop, rising oil scavenge temperature, and an illuminated Master Chip Detector advisory.',
    simulatedTelemetry: [
      'Oil Supply Pressure: Decreasing below normal band (simulated)',
      'Oil Temperature: Elevated +18°C above fleet baseline',
      'Cockpit Advisory: ENG OIL CHIP / FILTER BYPASS',
      'Vibration: Slight rise on broadband N2 spectrum',
    ],
    systemOptions: [
      'Mainshaft Bearing Sump & Dry-Sump Scavenge Lubrication Loop',
      'Intake Anti-Ice Bleed Manifold',
      'Turbine Active Clearance Control Duct',
      'External Fuel Drain Mast',
    ],
    correctSystem: 'Mainshaft Bearing Sump & Dry-Sump Scavenge Lubrication Loop',
    rootCauseOptions: [
      'Early bearing race spalling releasing metallic flakes that clog oil screen/FCOC',
      'Over-tightened fan cowl latches',
      'Clogged static pitot probe drain hole',
      'Wrong 400 Hz IDG phase rotation',
    ],
    correctRootCause:
      'Early bearing race spalling releasing metallic flakes that clog oil screen/FCOC',
    educationalNextAction:
      'Remove and inspect magnetic chip plugs and oil filter element for steel flakes vs fuzz per AMM debris-evaluation tables before further ground runs.',
    explanation:
      'Bearing fatigue spalling sheds magnetic steel particles captured by scavenge Magnetic Chip Detectors (MCDs), restricting oil flow and elevating oil temperature.',
  },
  {
    id: 'diag-fuel-leak',
    code: 'CASE-FUEL-03',
    title: 'Fuel Manifold Weeping & Post-Shutdown Drain Mast Drip',
    systemCategory: 'Fuel & Combustion',
    difficulty: 'Beginner',
    symptomSummary:
      'Ground engineer observes steady Jet-A1 fuel odor and dripping from the lower cowling drain mast immediately after engine shutdown.',
    simulatedTelemetry: [
      'External Inspection: Wet Jet-A1 film on lower core cowl',
      'Ignition Switch: Cutoff / Fuel Control Lever OFF',
      'Drip Rate: Steady post-shutdown flow from Fuel/Oil Drain Mast',
    ],
    systemOptions: [
      'Pressurizing & Dump Valve / Fuel Manifold Shroud Seals',
      'Low-Pressure Fan Containment Ring',
      'Pneumatic Starter Turbine Wheel',
      'Thrust Reverser Blocker Door Track',
    ],
    correctSystem: 'Pressurizing & Dump Valve / Fuel Manifold Shroud Seals',
    rootCauseOptions: [
      'Faulty manifold O-ring seal or stuck-open Pressurizing & Dump Valve draining pressurized manifold',
      'Normal water condensation from air-conditioning pack',
      'Damaged titanium fan blade leading edge',
      'Broken magneto P-lead wire',
    ],
    correctRootCause:
      'Faulty manifold O-ring seal or stuck-open Pressurizing & Dump Valve draining pressurized manifold',
    educationalNextAction:
      'Isolate fuel shutoff valve, open cowling with fire guard standby, perform leak-source trace strictly per AMM hazard limits before any engine motoring.',
    explanation:
      'Double-walled fuel shrouds route leaked fuel safely out the drain mast to prevent hot-case fire; weeping requires immediate seal or valve rectification.',
  },
  {
    id: 'diag-comp-surge',
    code: 'CASE-CMP-04',
    title: 'Throttle-Advance Bangs & Momentary Airflow Reversal',
    systemCategory: 'Compressor Aerodynamics',
    difficulty: 'Advanced',
    symptomSummary:
      'During rapid throttle advance from idle, the crew hears two loud thuds accompanied by flame puffing at the intake/exhaust and rapid EGT climb.',
    simulatedTelemetry: [
      'Transient Event: Throttle advance 35% -> 88% N1',
      'Acoustic Cue: Repetitive low-frequency compressor bangs',
      'EGT: Rapid transient spike requiring immediate thrust retard',
      'BITE Status: VSV position disagreement fault recorded (simulated)',
    ],
    systemOptions: [
      'Variable Stator Vane (VSV) & Variable Bleed Valve (VBV) Airflow Control',
      'Exhaust Core Centerbody Plug',
      'Transformer Rectifier Unit (TRU)',
      'Cockpit Flight Data Recorder Harness',
    ],
    correctSystem: 'Variable Stator Vane (VSV) & Variable Bleed Valve (VBV) Airflow Control',
    rootCauseOptions: [
      'Stuck or misrigged VSV actuator/VBV door disrupting front-stage stall margin during spool-up',
      'Excessive 28V DC battery voltage',
      'Slightly chipped ceramic exhaust tailcone paint',
      'Fuel tank water drain contamination only during descent',
    ],
    correctRootCause:
      'Stuck or misrigged VSV actuator/VBV door disrupting front-stage stall margin during spool-up',
    educationalNextAction:
      'Inspect VSV unison ring linkages, LVDT feedback sensors, and compressor front-stage airfoils via borescope per AMM over-temp/surge checklist.',
    explanation:
      'When VSVs lag behind rising N2 speed, front compressor blade angle of attack exceeds stall angle, triggering full-column aerodynamic surge.',
  },
  {
    id: 'diag-hpt-thermal',
    code: 'CASE-HPT-05',
    title: 'HPT Leading-Edge Oxidation & Film-Cooling Hole Blockage',
    systemCategory: 'Turbine Thermal',
    difficulty: 'Advanced',
    symptomSummary:
      'Scheduled borescope reveals flaky white/gray thermal barrier coating spallation and darkened blocked cooling holes on Stage 1 HPT blades.',
    simulatedTelemetry: [
      'Hot Section Status: High cycle count since last shop visit',
      'Observation: Trailing-edge hairline oxidation near tip squealer',
      'Performance Clue: Progressive cruise fuel burn +1.8% higher',
    ],
    systemOptions: [
      'High-Pressure Turbine Cooling Air Path & Superalloy Blade Shroud',
      'Forward Nose Spinner De-Ice Boot',
      'Oil Tank Breather Vent Line',
      'Low-Pressure Compressor Acoustic Ring',
    ],
    correctSystem: 'High-Pressure Turbine Cooling Air Path & Superalloy Blade Shroud',
    rootCauseOptions: [
      'Blocked internal HPC cooling passages causing localized superalloy overheating & TBC breakdown',
      'Improper weight and balance cargo pallet positioning',
      'Over-torqued nose landing gear scissor link',
      'Missing cabin overhead bin latch',
    ],
    correctRootCause:
      'Blocked internal HPC cooling passages causing localized superalloy overheating & TBC breakdown',
    educationalNextAction:
      'Document exact blade index count and defect dimensions under OEM borescope limits to determine serviceability vs engine removal.',
    explanation:
      'Because gas temperatures exceed the base nickel superalloy melting limit, even partial blockage of film-cooling holes rapidly degrades TBC and accelerates creep.',
  },
  {
    id: 'diag-vib-fan',
    code: 'CASE-VIB-06',
    title: 'High N1 Broadband Vibration After Runway Gravel Operation',
    systemCategory: 'Vibration',
    difficulty: 'Beginner',
    symptomSummary:
      'Crew reports noticeable airframe rumble and elevated N1 vibration gauge reading immediately after takeoff from an unimproved wet runway.',
    simulatedTelemetry: [
      'N1 Vibration: 3.8 units (elevated above smooth 0.6 baseline)',
      'N2 Vibration: Normal 0.4 units',
      'EGT / Oil: Normal steady values',
    ],
    systemOptions: [
      'Front Titanium Fan Assembly & Spinner Mass Balance (N1 Spool)',
      'High-Pressure Turbine Stage 2 Shroud',
      'Dual Magneto Grounding P-Lead',
      'FADEC Channel B Logic Card',
    ],
    correctSystem: 'Front Titanium Fan Assembly & Spinner Mass Balance (N1 Spool)',
    rootCauseOptions: [
      'FOD nick/material loss on fan blade or ice/mud asymmetry disturbing N1 rotor mass balance',
      'Worn accessory gearbox starter brush',
      'Low transformer rectifier DC amperage',
      'Stuck aft dilution air scoop',
    ],
    correctRootCause:
      'FOD nick/material loss on fan blade or ice/mud asymmetry disturbing N1 rotor mass balance',
    educationalNextAction:
      'Perform 360-degree visual fan blade inspection, check acoustic liner and spinner alignment, and evaluate fan trim balance weight requirements.',
    explanation:
      'Tracking vibration specifically on N1 vs N2 isolates rotor unbalance immediately to the front fan/LPT assembly.',
  },
  {
    id: 'diag-start-hung',
    code: 'CASE-STRT-07',
    title: 'Slow N2 Acceleration & Stagnation Below Self-Sustaining Idle',
    systemCategory: 'Starting Sequence',
    difficulty: 'Intermediate',
    symptomSummary:
      'During ground start, light-off occurs normally and EGT climbs steadily, but N2 acceleration stalls at ~34% well short of normal ~60% idle.',
    simulatedTelemetry: [
      'Starter Cutout: Not yet reached',
      'N2 Speed: Stalled ~34% (target self-sustaining idle ~58–62%)',
      'EGT: Rising slowly toward upper start limit',
      'Duct Pneumatic Pressure: Fluctuating low during cranking',
    ],
    systemOptions: [
      'Pneumatic Starter Air Supply / Starter Valve & Start Fuel Schedule',
      'Exhaust Tailcone Acoustic Perforations',
      'Wing Flap Asymmetric Skew Sensor',
      'Cabin Entertainment ARINC Bus',
    ],
    correctSystem: 'Pneumatic Starter Air Supply / Starter Valve & Start Fuel Schedule',
    rootCauseOptions: [
      'Insufficient starter torque (low APU bleed duct pressure or partially open starter air valve) causing a Hung Start',
      'Excessive cold bypass airflow from an open thrust reverser',
      'Over-full dry-sump external oil sight glass',
      'Shorted cockpit seatbelt sign relay',
    ],
    correctRootCause:
      'Insufficient starter torque (low APU bleed duct pressure or partially open starter air valve) causing a Hung Start',
    educationalNextAction:
      'Abort start immediately per cockpit QRH/AMM hung-start limit to prevent EGT thermal soak, inspect APU bleed duct/starter valve pressure.',
    explanation:
      'A Hung Start happens when combustion ignites cleanly, but inadequate starter assist torque fails to carry the compressor up to self-sustaining RPM.',
  },
];

export interface RealDamageGalleryItem {
  id: string;
  title: string;
  category: 'Fan & FOD' | 'Hot Section & Turbine' | 'Compressor & Core' | 'Turboshaft / Powerplant';
  imageUrl: string;
  sourcePageUrl: string;
  creator: string;
  license: string;
  attribution: string;
  observableMarkers: string[];
  diagnosticSignificance: string;
  trainingCaveat: string;
}

export const REAL_DAMAGE_GALLERY: RealDamageGalleryItem[] = [
  {
    id: 'gal-birdstrike-cfm',
    title: 'CFM56-5B Fan Blade Leading-Edge FOD & Bird-Strike Deformation',
    category: 'Fan & FOD',
    imageUrl: VERIFIED_MEDIA.birdStrikeFanFod.imageUrl,
    sourcePageUrl: VERIFIED_MEDIA.birdStrikeFanFod.sourcePageUrl,
    creator: VERIFIED_MEDIA.birdStrikeFanFod.creator,
    license: VERIFIED_MEDIA.birdStrikeFanFod.license,
    attribution: VERIFIED_MEDIA.birdStrikeFanFod.attribution,
    observableMarkers: [
      'Asymmetric leading-edge twisting and bent titanium airfoil tips',
      'Impact residue streaking across adjacent blade pressure/suction faces',
      'Potential out-of-balance N1 rotor mass distribution',
    ],
    diagnosticSignificance:
      'Demonstrates why even brief bird or runway-debris ingestion necessitates borescope core inspection beyond the visible front fan stage.',
    trainingCaveat:
      'Real-life historical incident photo (Wikimedia Commons). Blade blend/replacement limits depend strictly on OEM AMM zones.',
  },
  {
    id: 'gal-jt8d-birdstrike',
    title: 'Pratt & Whitney JT8D Titanium Fan Blade Impact Curvature',
    category: 'Fan & FOD',
    imageUrl: VERIFIED_MEDIA.jt8dBirdStrike.imageUrl,
    sourcePageUrl: VERIFIED_MEDIA.jt8dBirdStrike.sourcePageUrl,
    creator: VERIFIED_MEDIA.jt8dBirdStrike.creator,
    license: VERIFIED_MEDIA.jt8dBirdStrike.license,
    attribution: VERIFIED_MEDIA.jt8dBirdStrike.attribution,
    observableMarkers: [
      'Severe outward leading-edge curling across adjacent rotor blades',
      'Visible mid-span clapper/shroud geometry misalignment',
      'Intake guide casing rub witness marks',
    ],
    diagnosticSignificance:
      'Highlights how mid-span shrouds lock adjacent fan blades under centrifugal load and how sudden impact disrupts blade track.',
    trainingCaveat:
      'Genuine Wikimedia Commons museum/incident photography for educational defect pattern training only.',
  },
  {
    id: 'gal-hpt-blade',
    title: 'CFM56 Single-Crystal High-Pressure Turbine Blade Geometry',
    category: 'Hot Section & Turbine',
    imageUrl: VERIFIED_MEDIA.cfm56HptBlade.imageUrl,
    sourcePageUrl: VERIFIED_MEDIA.cfm56HptBlade.sourcePageUrl,
    creator: VERIFIED_MEDIA.cfm56HptBlade.creator,
    license: VERIFIED_MEDIA.cfm56HptBlade.license,
    attribution: VERIFIED_MEDIA.cfm56HptBlade.attribution,
    observableMarkers: [
      'Multi-lobe fir-tree root serrations designed for extreme centrifugal retention',
      'Micro-drilled trailing-edge & leading-edge film cooling passages',
      'Surface heat tint / oxidation boundary zones near airfoil upper span',
    ],
    diagnosticSignificance:
      'Trains engineers to distinguish normal thermal tinting from dangerous ceramic coating spallation, plugged cooling holes, or trailing-edge cracking.',
    trainingCaveat:
      'Real component photography (Wikimedia Commons). Serviceability requires calibrated OEM borescope measurement tolerances.',
  },
  {
    id: 'gal-axial-comp',
    title: 'Multi-Stage Axial Compressor Rotor Airfoils & Converging Annulus',
    category: 'Compressor & Core',
    imageUrl: VERIFIED_MEDIA.axialCompressor.imageUrl,
    sourcePageUrl: VERIFIED_MEDIA.axialCompressor.sourcePageUrl,
    creator: VERIFIED_MEDIA.axialCompressor.creator,
    license: VERIFIED_MEDIA.axialCompressor.license,
    attribution: VERIFIED_MEDIA.axialCompressor.attribution,
    observableMarkers: [
      'Progressively shorter airfoil heights from forward to aft stages',
      'Tight tip-to-casing clearance geometry sensitive to FOD nicking',
      'Rotor disk dovetail slots susceptible to fretting fatigue',
    ],
    diagnosticSignificance:
      'Helps trainees recognize leading-edge nicking, salt/oil fouling, and tip-rub patterns that erode compressor stall margin.',
    trainingCaveat:
      'Educational engineering study reference; consult applicable engine manual for blend radius rules.',
  },
  {
    id: 'gal-cfm56-core',
    title: 'CFM56 Exposed Core Manifold, Accessories & Hot-Path Interface',
    category: 'Compressor & Core',
    imageUrl: VERIFIED_MEDIA.cfm56Core.imageUrl,
    sourcePageUrl: VERIFIED_MEDIA.cfm56Core.sourcePageUrl,
    creator: VERIFIED_MEDIA.cfm56Core.creator,
    license: VERIFIED_MEDIA.cfm56Core.license,
    attribution: VERIFIED_MEDIA.cfm56Core.attribution,
    observableMarkers: [
      'High-pressure stainless steel fuel & bleed tubing routing around core casing',
      'P-clamp and stand-off bracket locations requiring chafe inspection',
      'Split core flange fasteners and borescope access plug bosses',
    ],
    diagnosticSignificance:
      'Illustrates real-world tubing clearance, chafing risk points, and accessory routing under the core cowling.',
    trainingCaveat:
      'Genuine Wikimedia Commons engine photography; never extrapolate fastener torque from visual inspection.',
  },
  {
    id: 'gal-t700-heli',
    title: 'General Electric T700 Modular Turboshaft Maintenance Layout',
    category: 'Turboshaft / Powerplant',
    imageUrl: VERIFIED_MEDIA.t700Turboshaft.imageUrl,
    sourcePageUrl: VERIFIED_MEDIA.t700Turboshaft.sourcePageUrl,
    creator: VERIFIED_MEDIA.t700Turboshaft.creator,
    license: VERIFIED_MEDIA.t700Turboshaft.license,
    attribution: VERIFIED_MEDIA.t700Turboshaft.attribution,
    observableMarkers: [
      'Top-mounted hydro-mechanical/electronic accessory package',
      'Axial-centrifugal compressor flange interface and bleed ducting',
      'Modular flange separation points simplifying field replacement',
    ],
    diagnosticSignificance:
      'Key study aid for helicopter maintenance tracks (UniKL MIAT / PBS) illustrating modular flange & accessory accessibility.',
    trainingCaveat:
      'Genuine Wikimedia Commons museum photograph for academic architecture recognition.',
  },
];

export const EXTRA_INSPECTION_SCENARIOS: InspectionScenario[] = [
  {
    id: 'insp-bearings-oil',
    code: 'Category G & H · Bearings, Seals & Oil Loop',
    category: 'Oil & Fuel / Bearings & Seals',
    engineModel: 'CFM56-7B Sump & Accessory Bay',
    title: 'Dry-Sump Oil Manifold, Bearing Seals & Chip Detector Audit',
    image: VERIFIED_MEDIA.cfm56Core.imageUrl,
    summary:
      'Inspect core external oil/fuel manifolds, bearing sump breather seal vents, and accessory gearbox chip detector bosses for weeping or thermal coking.',
    focusAreas: [
      {
        xPct: 44,
        yPct: 52,
        label: 'Fuel/Oil Manifold & Chafe Clamps',
        note: 'Inspect cushioned P-clamps and B-nuts for witness-mark misalignment or fuel/oil staining.',
      },
      {
        xPct: 68,
        yPct: 44,
        label: 'Sump Vent & Seal Witness Area',
        note: 'Verify absence of carbon oil-coking streaks indicating carbon labyrinth seal blow-by.',
      },
    ],
    expectedDefects: [
      'Weeping oil seal witness streak near lower sump flange',
      'Loose cushioned P-clamp allowing stainless tube chafe contact',
    ],
    checklist: [
      {
        id: 'bo-1',
        label: 'External braided oil & fuel manifold fittings',
        guidance: 'Inspect B-nuts and cushioned clamps for movement, witness paint slip, or fluid film.',
        expectedStatus: 'Unsatisfactory',
        defectTag: 'Loose cushioned P-clamp allowing stainless tube chafe contact',
      },
      {
        id: 'bo-2',
        label: 'Bearing sump labyrinth/carbon seal drain witness check',
        guidance: 'Check lower sump breather/drain area for persistent oil-streak weeping.',
        expectedStatus: 'Requires Further Inspection',
        defectTag: 'Weeping oil seal witness streak near lower sump flange',
      },
      {
        id: 'bo-3',
        label: 'Core flange bolt security & safety wire integrity',
        guidance: 'Confirm visible flange hardware has intact lockwire pigtails.',
        expectedStatus: 'Satisfactory',
      },
    ],
  },
  {
    id: 'insp-borescope-rotor',
    code: 'Category I · Borescope Learning & Axial Blades',
    category: 'Borescope Learning',
    engineModel: 'Axial Core Rotor Training Rig',
    title: 'Borescope Learning — Internal Compressor & Combustor Scan',
    image: VERIFIED_MEDIA.axialCompressor.imageUrl,
    summary:
      'Practice structured internal optical inspection of high-stage axial compressor blades, tip clearance rub bands, and combustor liner cooling holes.',
    focusAreas: [
      {
        xPct: 52,
        yPct: 48,
        label: 'Mid-Stage Rotor Leading Edges',
        note: 'Scan leading edge root-to-tip while slowly hand-cranking N2 pad via accessory drive.',
      },
      {
        xPct: 35,
        yPct: 62,
        label: 'Stator Shroud & Tip Clearance Band',
        note: 'Look for circumferential tip rub scoring caused by hard landing or thermal bow.',
      },
    ],
    expectedDefects: ['Minor blade leading-edge nick in Stage 4 compressor rotor'],
    checklist: [
      {
        id: 'bs-1',
        label: 'Borescope port plug & copper crush gasket removal check',
        guidance: 'Verify clean port threads and zero dropped hardware (FOD protection).',
        expectedStatus: 'Satisfactory',
      },
      {
        id: 'bs-2',
        label: 'Stage 4 compressor airfoil leading-edge contour',
        guidance: 'Assess micro-nick geometry along outer 25% airfoil span.',
        expectedStatus: 'Requires Further Inspection',
        defectTag: 'Minor blade leading-edge nick in Stage 4 compressor rotor',
      },
      {
        id: 'bs-3',
        label: 'Compressor casing abradable rub strip condition',
        guidance: 'Confirm smooth circumferential surface without deep metallic gouging.',
        expectedStatus: 'Satisfactory',
      },
    ],
  },
];
