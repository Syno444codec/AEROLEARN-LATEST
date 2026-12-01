import { Chapter, QuizSet } from '../types/aerolearn';
import { VERIFIED_MEDIA } from './verifiedMedia';

export interface InstitutionalSubjectBlock {
  subjectId: string;
  subjectLabel: string;
  semesterNumber: number;
  campusScope: string;
  focusSummary: string;
  chapterIds: string[];
  verificationNote: string;
}

export interface InstitutionalCurriculumTrack {
  trackId: string;
  institutionIds: string[];
  institutionLabel: string;
  campuses: string[];
  programmeTitle: string;
  totalSemesters: number;
  syllabusBasisNote: string;
  subjects: InstitutionalSubjectBlock[];
}

export const INSTITUTION_CURRICULUM_TRACKS: InstitutionalCurriculumTrack[] = [
  {
    trackId: 'pbs-dam',
    institutionIds: ['pbs'],
    institutionLabel: 'PBS — Politeknik Banting Selangor',
    campuses: ['Banting, Selangor (Main Hangar Campus)'],
    programmeTitle: 'Diploma in Aircraft Maintenance Engineering (DAM) Track',
    totalSemesters: 6,
    syllabusBasisNote:
      'Proposed institutional outline aligned to AME training progression · Pending official PBS/JPPKK verification (non-AMM educational reference).',
    subjects: [
      {
        subjectId: 'pbs-s1-elec',
        subjectLabel: 'Aircraft Electrical & Hardware Foundations',
        semesterNumber: 1,
        campusScope: 'Banting, Selangor',
        focusSummary: '400 Hz AC/28V DC power generation, TRUs, safety wire discipline, and basic hand-tool accountability.',
        chapterIds: ['ch-06', 'ch-08'],
        verificationNote: 'General Aircraft Maintenance Theory · Proposed Sem 1',
      },
      {
        subjectId: 'pbs-s2-struct',
        subjectLabel: 'Airframe Structures & Weight/Balance Practice',
        semesterNumber: 2,
        campusScope: 'Banting, Selangor',
        focusSummary: 'Semi-monocoque load paths, fuselage station datum, CG moment computations, and structural corrosion checks.',
        chapterIds: ['ch-07'],
        verificationNote: 'General Aircraft Maintenance Theory · Proposed Sem 2',
      },
      {
        subjectId: 'pbs-s3-piston',
        subjectLabel: 'Reciprocating Powerplants & Ignition Maintenance',
        semesterNumber: 3,
        campusScope: 'Banting, Selangor',
        focusSummary: 'Horizontally opposed Otto cycle, dual-magneto timing concepts, differential compression testing, and FOD checks.',
        chapterIds: ['ch-05', 'ch-08'],
        verificationNote: 'General Maintenance Theory · Proposed Sem 3',
      },
      {
        subjectId: 'pbs-s4-gasturbine',
        subjectLabel: 'Gas Turbine Theory & Compressor Airflow Control',
        semesterNumber: 4,
        campusScope: 'Banting, Selangor',
        focusSummary: 'Brayton cycle propulsion, twin-spool N1/N2 mechanics, VSV/VBV stall scheduling, and bypass aerodynamics.',
        chapterIds: ['ch-01', 'ch-02'],
        verificationNote: 'General Maintenance Theory · Proposed Sem 4',
      },
      {
        subjectId: 'pbs-s5-hotsection',
        subjectLabel: 'Combustion, Hot Section & Borescope Practices',
        semesterNumber: 5,
        campusScope: 'Banting, Selangor',
        focusSummary: 'Annular fuel nozzles, HPT single-crystal cooling, fuel/oil/pneumatic interfaces, and borescope damage recognition.',
        chapterIds: ['ch-03', 'ch-04', 'ch-09'],
        verificationNote: 'Simulated Training & General Theory · Proposed Sem 5',
      },
      {
        subjectId: 'pbs-s6-capstone',
        subjectLabel: 'Helicopter/Turboprop & Line Maintenance Synthesis',
        semesterNumber: 6,
        campusScope: 'Banting, Selangor',
        focusSummary: 'Free power turbine drivetrains, chip-detector diagnostics, and integrated hangar safety sign-off readiness.',
        chapterIds: ['ch-10', 'ch-08'],
        verificationNote: 'Capstone Hangar Simulation Review · Proposed Sem 6',
      },
    ],
  },
  {
    trackId: 'unikl-miat',
    institutionIds: ['unikl-miat'],
    institutionLabel: 'UniKL MIAT — Malaysian Institute of Aviation Technology',
    campuses: ['Dengkil, Selangor (Jenderam Hulu)', 'Subang, Selangor (Hangar Campus)'],
    programmeTitle: 'B.AET / DET Mechanical, Helicopter & Avionics Tracks',
    totalSemesters: 8,
    syllabusBasisNote:
      'Structured for UniKL MIAT Dengkil & Subang aero/helicopter/avionics tracks · Educational study reference pending official faculty validation.',
    subjects: [
      {
        subjectId: 'miat-s1-avionics',
        subjectLabel: 'Avionics Power Buses & Aircraft Electrical Architecture',
        semesterNumber: 1,
        campusScope: 'Dengkil & Subang',
        focusSummary: 'Constant-frequency IDG regulation, bus tie protection, and avionics digital bus interfaces.',
        chapterIds: ['ch-06', 'ch-11'],
        verificationNote: 'UniKL MIAT Avionics & Mechanical Core · Proposed',
      },
      {
        subjectId: 'miat-s2-airframe',
        subjectLabel: 'Airframe Stress Paths, Weight & Balance',
        semesterNumber: 2,
        campusScope: 'Dengkil, Selangor',
        focusSummary: 'Longeron/bulkhead load transfer, CG envelope calculations, and NDT flaw detection.',
        chapterIds: ['ch-07', 'ch-08'],
        verificationNote: 'UniKL MIAT Airframe Core · Proposed',
      },
      {
        subjectId: 'miat-s3-piston-turboprop',
        subjectLabel: 'Reciprocating & Turboprop Powerplant Fundamentals',
        semesterNumber: 3,
        campusScope: 'Subang Hangar Campus',
        focusSummary: 'Lycoming horizontally opposed cylinders paired with PT6A reverse-flow turboprop reduction gearboxes.',
        chapterIds: ['ch-05', 'ch-10'],
        verificationNote: 'UniKL MIAT Powerplant Lab Track · Proposed',
      },
      {
        subjectId: 'miat-s4-propulsion',
        subjectLabel: 'High-Bypass Turbofan & Axial Compression Dynamics',
        semesterNumber: 4,
        campusScope: 'Dengkil & Subang',
        focusSummary: 'Brayton cycle thermodynamics, VSV actuation, and surge-margin diagnostics.',
        chapterIds: ['ch-01', 'ch-02'],
        verificationNote: 'UniKL MIAT Propulsion Track · Proposed',
      },
      {
        subjectId: 'miat-s5-hotpath',
        subjectLabel: 'Combustor Atomization, HPT Cooling & Engine Fuel/Oil',
        semesterNumber: 5,
        campusScope: 'Subang Hangar Campus',
        focusSummary: 'Hot-streak prevention, superalloy thermal barrier coatings, and hydro-mechanical/FADEC fuel metering.',
        chapterIds: ['ch-03', 'ch-04', 'ch-09'],
        verificationNote: 'UniKL MIAT Engine Systems Track · Proposed',
      },
      {
        subjectId: 'miat-s6-heli',
        subjectLabel: 'Helicopter Turboshaft & Avionics Integration',
        semesterNumber: 6,
        campusScope: 'Subang Hangar Campus',
        focusSummary: 'Free-turbine rotor governing, ARINC avionics telemetry, and human factors line audits.',
        chapterIds: ['ch-10', 'ch-11', 'ch-08'],
        verificationNote: 'UniKL MIAT Helicopter & Avionics Synthesis · Proposed',
      },
    ],
  },
  {
    trackId: 'ipta-aerospace',
    institutionIds: ['uthm', 'utm', 'upm', 'usm', 'iium', 'uitm', 'unimap'],
    institutionLabel: 'Malaysian IPTA Aerospace & Aeronautical Faculties',
    campuses: [
      'UTHM Parit Raja',
      'UTM Skudai',
      'UPM Serdang',
      'USM Nibong Tebal',
      'IIUM Gombak',
      'UiTM Shah Alam',
      'UniMAP Arau',
    ],
    programmeTitle: 'B.Eng / B.Tech / Diploma Aerospace & Aeronautical Engineering',
    totalSemesters: 8,
    syllabusBasisNote:
      'Aligned to IPTA Aeronautical & Aerospace Engineering engineering-science outcomes (thermodynamics, propulsion, structures, avionics).',
    subjects: [
      {
        subjectId: 'ipta-s2-structures',
        subjectLabel: 'Aircraft Structures, CG & Aero-Electrical Systems',
        semesterNumber: 2,
        campusScope: 'All IPTA Aeronautical Campuses',
        focusSummary: 'Bending/torsion in semi-monocoque wings, longitudinal CG stability, and 400 Hz aircraft power.',
        chapterIds: ['ch-07', 'ch-06'],
        verificationNote: 'IPTA Engineering Science Core',
      },
      {
        subjectId: 'ipta-s4-propulsion1',
        subjectLabel: 'Aerothermodynamics & Gas Turbine Propulsion I',
        semesterNumber: 4,
        campusScope: 'All IPTA Aeronautical Campuses',
        focusSummary: 'Control-volume thrust equation, Brayton T-s diagrams, and axial vs centrifugal stage pressure rise.',
        chapterIds: ['ch-01', 'ch-02'],
        verificationNote: 'IPTA Propulsion Curriculum Track',
      },
      {
        subjectId: 'ipta-s5-propulsion2',
        subjectLabel: 'Combustion Dynamics, Turbomachinery & Metallurgy',
        semesterNumber: 5,
        campusScope: 'All IPTA Aeronautical Campuses',
        focusSummary: 'Annular stoichiometry, blade-root centrifugal stress, creep mechanics, and engine lubrication/FADEC.',
        chapterIds: ['ch-03', 'ch-04', 'ch-09'],
        verificationNote: 'IPTA Turbomachinery Track',
      },
      {
        subjectId: 'ipta-s6-applied',
        subjectLabel: 'Rotorcraft Turboshafts, Avionics & Reliability Engineering',
        semesterNumber: 6,
        campusScope: 'All IPTA Aeronautical Campuses',
        focusSummary: 'PT6A/T700 turboshaft dynamics, reciprocating engines, avionics data buses, and NDT reliability.',
        chapterIds: ['ch-05', 'ch-10', 'ch-11', 'ch-08'],
        verificationNote: 'IPTA Applied Systems Track',
      },
    ],
  },
  {
    trackId: 'polytechnic-mech',
    institutionIds: ['puo', 'psa', 'psas', 'pis'],
    institutionLabel: 'Malaysian Polytechnics Mechanical & Aviation Technology',
    campuses: ['PUO Ipoh', 'PSA Shah Alam', 'PSAS Behrang', 'PIS Pasir Gudang'],
    programmeTitle: 'DKM / B.Tech Mechanical & Control Systems Track',
    totalSemesters: 6,
    syllabusBasisNote:
      'Polytechnic Mechanical & Aviation Technology bridge track covering thermofluids, electrical fundamentals, and shop safety.',
    subjects: [
      {
        subjectId: 'poly-s1-elec',
        subjectLabel: 'Engineering Electrical Power & Shop Safety',
        semesterNumber: 1,
        campusScope: 'PUO / PSA / PSAS / PIS',
        focusSummary: 'Three-phase AC vs DC rectification, tool control, and workplace human factors.',
        chapterIds: ['ch-06', 'ch-08'],
        verificationNote: 'Polytechnic Core Track · Proposed',
      },
      {
        subjectId: 'poly-s3-mech',
        subjectLabel: 'Applied Mechanics, Structures & Reciprocating Engines',
        semesterNumber: 3,
        campusScope: 'PUO / PSA / PSAS / PIS',
        focusSummary: 'Moments & balance centers, four-stroke thermodynamic cycles, and cylinder inspection.',
        chapterIds: ['ch-07', 'ch-05'],
        verificationNote: 'Polytechnic Applied Mechanics Track · Proposed',
      },
      {
        subjectId: 'poly-s5-thermo',
        subjectLabel: 'Gas Turbine Thermofluids & Engine Support Systems',
        semesterNumber: 5,
        campusScope: 'PUO / PSA / PSAS / PIS',
        focusSummary: 'Brayton cycle efficiency, axial compressors, combustors, turbines, and lubrication cooling loops.',
        chapterIds: ['ch-01', 'ch-02', 'ch-03', 'ch-04', 'ch-09'],
        verificationNote: 'Polytechnic Thermofluids Track · Proposed',
      },
    ],
  },
];

export const SPECIALIZED_INSTITUTION_CHAPTERS: Chapter[] = [
  {
    id: 'ch-09',
    number: 'Chapter 09',
    title: 'Engine Fuel Metering, FADEC & Dry-Sump Lubrication Systems',
    category: 'Aircraft Systems',
    estimatedMinutes: 35,
    verifiedAgainstSyllabus: true,
    diagramImage: VERIFIED_MEDIA.cfm56Core.imageUrl,
    diagramCaption: VERIFIED_MEDIA.cfm56Core.title,
    diagramAttribution: VERIFIED_MEDIA.cfm56Core.attribution,
    institutionTracks: ['pbs', 'unikl-miat', 'uthm', 'utm', 'puo', 'psa'],
    semesterNumbers: [5],
    subjectLabel: 'Engine Accessory & Fluid Systems',
    syllabusBasisNote: 'General Aircraft Systems Theory · Non-AMM Educational Study Module',
    objectives: [
      'Compare Hydro-Mechanical Unit (HMU) fuel metering with dual-channel Full Authority Digital Engine Control (FADEC).',
      'Trace pressure-pump supply and scavenge-pump return paths in a dry-sump gas turbine oil system.',
      'Explain how Fuel-Cooled Oil Coolers (FCOC) exchange heat efficiently between Jet-A1 fuel and synthetic oil.',
    ],
    definitions: [
      {
        term: 'FADEC (Full Authority Digital Engine Control)',
        definition:
          'A dual-channel electronic controller (EEC/ECU) managing fuel schedule, VSV/VBV positioning, overspeed protection, and start sequencing.',
      },
      {
        term: 'Magnetic Chip Detector (MCD)',
        definition:
          'A magnetized sensor plug installed in oil scavenge lines to capture ferrous bearing/gear wear particles for early fault detection.',
      },
      {
        term: 'FCOC (Fuel-Cooled Oil Cooler)',
        definition:
          'A compact heat exchanger using cold pressurized fuel to cool hot engine scavenge oil while pre-heating fuel against ice crystal formation.',
      },
    ],
    subchapters: [
      {
        id: 'ch-09-s1',
        title: '9.1 Dry-Sump Oil Circuit & Bearing Sump Pressurization',
        explanation:
          'Gas turbine engines run continuously hot bearing sumps at high RPM, using synthetic ester-based turbine oils. Because scavenge capacity exceeds supply capacity by ~2:1 to 3:1, oil never pools inside the engine core sump.',
        workingPrinciple:
          'A gear-type pressure pump draws oil from the external tank through a filter and FCOC to bearing nozzles; multi-element scavenge pumps return frothy oil through chip detectors and a de-aerator back to the tank.',
        keyComponents: [
          'External Oil Tank & Sight Glass',
          'Pressure & Multi-Stage Scavenge Pumps',
          'Fuel-Cooled Oil Cooler (FCOC)',
          'Master & Individual Magnetic Chip Detectors',
        ],
        maintenanceNotes:
          'Verify oil service level within the exact post-shutdown time window specified in the applicable engine manual; cold checks often under-read due to gulping.',
        formula: 'Oil Margin Pressure = P_supply - P_reference_sump',
      },
      {
        id: 'ch-09-s2',
        title: '9.2 Dual-Channel FADEC & Fuel Distribution',
        explanation:
          'Modern commercial engines use permanent-magnet alternators (PMAs) mounted on the accessory gearbox to power the FADEC independently of aircraft electrical buses once rotating above ~10–15% N2.',
        workingPrinciple:
          'Channel A and Channel B continuously cross-compare N1, N2, T2, P3, and EGT sensors, commanding torque motors inside the Fuel Metering Unit (FMU) to schedule safe thrust without compressor surge.',
        keyComponents: [
          'Dedicated PMA Alternator',
          'Dual-Channel EEC / ECU',
          'Fuel Metering Unit (FMU)',
          'Fuel Flow Transmitter & Pressurizing/Dump Valve',
        ],
        maintenanceNotes:
          'Check FADEC fault history via cockpit MCDU/BITE training menus before replacing expensive sensors or harnesses.',
      },
    ],
    summary:
      'Fuel and oil loops operate synergistically: FADEC protects thermal and aerodynamic limits via FMU fuel metering while dry-sump lubrication and FCOC heat exchange preserve high-speed mainshaft bearings.',
    revisionQuestions: [
      'Why does the oil scavenge pump flow capacity exceed the pressure pump capacity?',
      'What two benefits does a Fuel-Cooled Oil Cooler provide simultaneously?',
    ],
  },
  {
    id: 'ch-10',
    number: 'Chapter 10',
    title: 'Turboprop Reduction Gearboxes & Helicopter Turboshaft Systems',
    category: 'Propulsion Systems',
    estimatedMinutes: 40,
    verifiedAgainstSyllabus: true,
    diagramImage: VERIFIED_MEDIA.pt6Turboprop.imageUrl,
    diagramCaption: VERIFIED_MEDIA.pt6Turboprop.title,
    diagramAttribution: VERIFIED_MEDIA.pt6Turboprop.attribution,
    institutionTracks: ['pbs', 'unikl-miat', 'uthm', 'utm'],
    semesterNumbers: [3, 6],
    subjectLabel: 'Turboprop & Rotorcraft Powerplants',
    syllabusBasisNote: 'General Rotorcraft & Turboprop Propulsion Theory · Educational Study Module',
    objectives: [
      'Explain free-power-turbine decoupling between gas generator speed (Ng) and propeller/rotor speed (Np/Nr).',
      'Describe planetary reduction gearing required to drop ~30,000+ RPM turbine speeds to ~1,700–2,200 RPM propeller speeds.',
      'Differentiate turboprop beta range / feathering operation from helicopter collective torque governing.',
    ],
    definitions: [
      {
        term: 'Free Power Turbine (FPT)',
        definition:
          'An independent turbine stage driven solely by gas-generator exhaust flow with no mechanical shaft link to the compressor.',
      },
      {
        term: 'Torque Sensor (Torquemeter)',
        definition:
          'A hydromechanical or phase-angle system measuring shaft twist or ring-gear axial thrust inside the reduction gearbox to indicate shaft horsepower.',
      },
    ],
    subchapters: [
      {
        id: 'ch-10-s1',
        title: '10.1 Reverse-Flow Gas Generator & Free Power Turbine',
        explanation:
          'In classic engines such as the Pratt & Whitney PT6A or rotorcraft T700/M250 architectures, a gas generator (compressor + combustor + compressor turbine) supplies hot pressurized gas to an uncoupled free power turbine.',
        workingPrinciple:
          'Air enters aft (on reverse-flow PT6A) or forward (on T700), undergoes axial + centrifugal compression, burns in an annular combustor, spins the compressor turbine, and expands through the free power turbine to drive the output shaft.',
        keyComponents: [
          'Axial + Centrifugal Impeller Compressor',
          'Compressor Turbine (Ng Spool)',
          'Free Power Turbine (Np/Nf Spool)',
          'Two-Stage Planetary Reduction Gearbox (RGB)',
        ],
        maintenanceNotes:
          'Monitor chip detectors in both the accessory section and high-load planetary reduction gearbox; check compressor wash schedules in coastal humid climates like Malaysia.',
        formula: 'SHP = (Torque_ft_lb * RPM) / 5252',
      },
    ],
    summary:
      'Turboprop and turboshaft engines convert gas energy primarily into shaft torque rather than jet exhaust velocity, relying on free power turbines and heavy-duty planetary reduction gearboxes.',
    revisionQuestions: [
      'Why must a high-RPM turbine drive a propeller through a multi-stage reduction gearbox?',
      'What is the operational advantage of a free power turbine during engine start?',
    ],
  },
  {
    id: 'ch-11',
    number: 'Chapter 11',
    title: 'Avionics Data Buses, EFIS Displays & Engine Indication (EICAS)',
    category: 'Electrical Fundamentals',
    estimatedMinutes: 30,
    verifiedAgainstSyllabus: true,
    diagramImage: VERIFIED_MEDIA.hangarEngineer.imageUrl,
    diagramCaption: VERIFIED_MEDIA.hangarEngineer.title,
    diagramAttribution: VERIFIED_MEDIA.hangarEngineer.attribution,
    institutionTracks: ['unikl-miat', 'uthm', 'utm', 'iium', 'uitm'],
    semesterNumbers: [1, 6],
    subjectLabel: 'Avionics & Cockpit Indication Systems',
    syllabusBasisNote: 'General Avionics Architecture Theory · Non-AMM Study Reference',
    objectives: [
      'Describe unidirectional ARINC 429 broadcast twisted-shielded-pair communication principles.',
      'Explain how EICAS/ECAM consolidates N1, EGT, N2, Fuel Flow, and Oil alerts for crew workload reduction.',
    ],
    definitions: [
      {
        term: 'ARINC 429',
        definition:
          'A standard unidirectional, differential two-wire avionics data bus transmitting 32-bit words from one transmitter to up to 20 receivers.',
      },
      {
        term: 'EICAS / ECAM',
        definition:
          'Engine Indicating and Crew Alerting System (Boeing) / Electronic Centralized Aircraft Monitor (Airbus) displaying real-time propulsion parameters and warnings.',
      },
    ],
    subchapters: [
      {
        id: 'ch-11-s1',
        title: '11.1 Differential Avionics Buses & Alert Prioritization',
        explanation:
          'Replacing heavy point-to-point analog wiring looms with digital data buses drastically saves airframe weight and increases fault isolation precision.',
        workingPrinciple:
          'Sensors feed Data Concentrator Units (DCUs) or FADEC channels, which encode digital labels over shielded twisted pairs using bipolar return-to-zero (RZ) signaling.',
        keyComponents: [
          'Twisted Shielded Pair Bus Harness',
          'Data Concentrator Units (DCU)',
          'Primary EICAS / ECAM Engine Display',
          'Master Warning & Caution Annunciators',
        ],
        maintenanceNotes:
          'Always preserve wire shield grounding and ESD wrist-strap precautions when handling Line Replaceable Units (LRUs).',
      },
    ],
    summary:
      'Digital avionics buses link propulsion computers directly to glass-cockpit EICAS/ECAM displays, improving weight efficiency and real-time alert clarity.',
    revisionQuestions: [
      'How many transmitters are permitted on a standard ARINC 429 bus line?',
    ],
  },
];

export const CHAPTER_REVISION_QUIZZES: Record<string, QuizSet> = {
  'ch-01': {
    id: 'rev-ch-01',
    title: 'Chapter 01 Revision Assessment — Brayton Cycle & Spools (10 Formats)',
    category: 'Gas Turbine Engines',
    difficulty: 'Intermediate',
    timeLimitMin: 12,
    questions: [
      {
        id: 'r1-mcq',
        format: 'MCQ',
        topic: 'Gas Turbine Engines',
        prompt: 'In a modern high-bypass commercial turbofan, roughly what share of total thrust comes from the cold bypass air stream?',
        options: ['75%–85%', '10%–20%', '35%–45%', '98%'],
        correctAnswer: '75%–85%',
        explanation: 'High-bypass fans accelerate a huge air mass moderately through the bypass duct, generating 75–85% of total takeoff/cruise thrust.',
        marks: 10,
      },
      {
        id: 'r1-tf',
        format: 'True/False',
        topic: 'Gas Turbine Engines',
        prompt: 'In the gas turbine Brayton cycle, heat addition in the combustor occurs theoretically at constant pressure.',
        options: ['True', 'False'],
        correctAnswer: 'True',
        explanation: 'Unlike the constant-volume Otto piston cycle, a gas turbine maintains open-flow continuous combustion at nearly constant pressure.',
        marks: 10,
      },
      {
        id: 'r1-img',
        format: 'Image Identification',
        topic: 'Gas Turbine Engines',
        image: VERIFIED_MEDIA.turbofanDiagram.imageUrl,
        imageAttribution: VERIFIED_MEDIA.turbofanDiagram.attribution,
        prompt: 'Inspect the FAA turbofan diagram above. Which outer duct carries the lower-velocity cold airflow around the engine core?',
        options: ['Bypass Duct', 'Annular Combustor', 'HPT Nozzle Guide Vane', 'Core Exhaust Cone'],
        correctAnswer: 'Bypass Duct',
        explanation: 'The fan accelerates cold air into the outer bypass duct surrounding the hot core.',
        marks: 10,
      },
      {
        id: 'r1-comp',
        format: 'Component Identification',
        topic: 'Gas Turbine Engines',
        image: VERIFIED_MEDIA.ge90Turbofan.imageUrl,
        imageAttribution: VERIFIED_MEDIA.ge90Turbofan.attribution,
        prompt: 'Identify the prominent composite/titanium rotating assembly visible immediately inside the nacelle intake lip.',
        options: ['Low-Pressure Front Fan Assembly', 'High-Pressure Turbine Disk', 'Accessory Gearbox Tower Shaft', 'Fuel Metering Unit'],
        correctAnswer: 'Low-Pressure Front Fan Assembly',
        explanation: 'The massive wide-chord front fan draws intake air and splits it between the bypass duct and core.',
        marks: 10,
      },
      {
        id: 'r1-match',
        format: 'Matching',
        topic: 'Gas Turbine Engines',
        prompt: 'Match each turbofan station or spool to its mechanical function.',
        matchingPairs: [
          { left: 'N1 Spool', right: 'Connects Front Fan & LPC to LPT' },
          { left: 'N2 Spool', right: 'Connects HPC to High-Pressure Turbine' },
          { left: 'Divergent Intake', right: 'Slows air and increases static pressure' },
          { left: 'EGT Probe', right: 'Monitors turbine exhaust thermal health' },
        ],
        correctAnswer: 'N1->LPT, N2->HPT, Intake->Static pressure, EGT->Thermal health',
        explanation: 'Twin-spool engines separate N1 (Fan/LPC-LPT) and N2 (HPC-HPT) so each compressor runs at stable aerodynamic speed.',
        marks: 20,
      },
      {
        id: 'r1-fill',
        format: 'Fill in the Blank',
        topic: 'Gas Turbine Engines',
        prompt: 'The constant-pressure thermodynamic cycle governing continuous gas turbine operation is the ______ cycle.',
        correctAnswer: 'Brayton',
        acceptableAnswers: ['brayton'],
        explanation: 'George Brayton described the continuous intake-compression-combustion-expansion constant-pressure cycle.',
        marks: 10,
      },
      {
        id: 'r1-seq',
        format: 'Sequence & Ordering',
        topic: 'Gas Turbine Engines',
        prompt: 'Arrange the airflow sequence from front intake to rear exhaust inside the core of a twin-spool turbofan.',
        sequenceItems: [
          'Subsonic Divergent Intake',
          'Low & High Pressure Compressors',
          'Annular Combustion Chamber',
          'High & Low Pressure Turbines',
        ],
        correctAnswer: 'Intake -> Compressors -> Combustor -> Turbines',
        explanation: 'Air enters the intake, undergoes compression, receives heat in the combustor, and expands across HPT then LPT.',
        marks: 15,
      },
      {
        id: 'r1-scen',
        format: 'Technical Scenario',
        topic: 'Gas Turbine Engines',
        prompt: 'During an airframe ramp walkaround, an engineer spots slight delamination on the intake barrel acoustic liner. What is the correct educational action?',
        options: [
          'Record the discrepancy and inspect exact blend/repair limits in the approved AMM before dispatch',
          'Glue the liner flush with standard workshop epoxy immediately without documentation',
          'Ignore the damage because acoustic liners carry no thrust',
          'Increase N1 trim fuel flow to compensate',
        ],
        correctAnswer: 'Record the discrepancy and inspect exact blend/repair limits in the approved AMM before dispatch',
        explanation: 'Loose acoustic liner material poses an immediate FOD ingestion hazard to fan blades and requires AMM disposition.',
        marks: 15,
      },
      {
        id: 'r1-trouble',
        format: 'Troubleshooting',
        topic: 'Gas Turbine Engines',
        prompt: 'During engine start, N2 accelerates properly on the starter, fuel flow initiates, yet N1 remains stationary at 0% on a calm day. Which mechanical fault is suspect?',
        options: [
          'Seized N1 front bearing or foreign object binding the fan assembly',
          'Open cockpit Battery Master switch',
          'Excessive bypass ratio',
          'Normal behavior until climb power',
        ],
        correctAnswer: 'Seized N1 front bearing or foreign object binding the fan assembly',
        explanation: 'Because N1 and N2 are aerodynamically coupled, exhaust gas flow normally rotates N1 smoothly soon after light-off unless mechanically bound.',
        marks: 15,
      },
      {
        id: 'r1-short',
        format: 'Short Answer',
        topic: 'Gas Turbine Engines',
        prompt: 'Name the aerodynamic ratio comparing mass airflow passing around the engine core to mass airflow entering the core.',
        correctAnswer: 'Bypass Ratio',
        acceptableAnswers: ['bypass ratio', 'bpr'],
        explanation: 'Bypass Ratio (BPR) = Bypass Mass Flow / Core Mass Flow.',
        marks: 10,
      },
    ],
  },
  'ch-02': {
    id: 'rev-ch-02',
    title: 'Chapter 02 Revision Assessment — Compressor & Stall Control',
    category: 'Propulsion Systems',
    difficulty: 'Intermediate',
    timeLimitMin: 10,
    questions: [
      {
        id: 'r2-mcq',
        format: 'MCQ',
        topic: 'Propulsion Systems',
        prompt: 'Inside a single axial compressor stage, how do the stationary stator vanes affect airflow leaving the rotating rotor blades?',
        options: [
          'Convert high kinetic velocity into higher static pressure and straighten swirl angle',
          'Accelerate air velocity while dropping static pressure',
          'Atomize Jet-A1 fuel before ignition',
          'Drive the accessory gearbox bevel gear',
        ],
        correctAnswer: 'Convert high kinetic velocity into higher static pressure and straighten swirl angle',
        explanation: 'Stators form divergent passages that diffuse velocity into pressure and set proper incidence onto the next rotor.',
        marks: 10,
      },
      {
        id: 'r2-comp',
        format: 'Component Identification',
        topic: 'Propulsion Systems',
        image: VERIFIED_MEDIA.axialCompressor.imageUrl,
        imageAttribution: VERIFIED_MEDIA.axialCompressor.attribution,
        prompt: 'Observe the open multi-stage axial compressor rotor pictured above. Why do blade chord lengths progressively shorten toward the rear stages?',
        options: [
          'Air density rises dramatically under compression, requiring a smaller annulus flow area',
          'Rear stages spin slower than front fan stages',
          'Shorter blades hold less oil pressure',
          'To allow bypass air to enter mid-compressor',
        ],
        correctAnswer: 'Air density rises dramatically under compression, requiring a smaller annulus flow area',
        explanation: 'Maintaining steady axial velocity while pressure and density climb requires a converging annulus passage.',
        marks: 10,
      },
      {
        id: 'r2-match',
        format: 'Matching',
        topic: 'Propulsion Systems',
        prompt: 'Match each compressor stability feature to its purpose.',
        matchingPairs: [
          { left: 'VSV (Variable Stator Vanes)', right: 'Pivot closed at low RPM to maintain smooth angle of attack' },
          { left: 'VBV (Variable Bleed Valves)', right: 'Dump excess low-pressure air into bypass duct' },
          { left: 'Twin-Spool Split', right: 'Lets LPC and HPC rotate at optimal independent speeds' },
        ],
        correctAnswer: 'VSV->Pivot closed, VBV->Dump excess air, Twin-Spool->Independent speeds',
        explanation: 'VSVs, VBVs, and multi-spool shafts work together to preserve compressor stall margin across throttle transients.',
        marks: 15,
      },
      {
        id: 'r2-seq',
        format: 'Sequence & Ordering',
        topic: 'Propulsion Systems',
        prompt: 'Order the aerodynamic progression from normal operation to full compressor surge.',
        sequenceItems: [
          'Rapid throttle slam or dirty airfoil blades disturb incidence',
          'Local boundary-layer airflow separates on front rotor stage (stall)',
          'Pressure ratio collapses across multiple stages',
          'High-pressure combustor gas reverses violently forward (surge)',
        ],
        correctAnswer: 'Disturbed incidence -> Local stall -> Pressure collapse -> Reversal surge',
        explanation: 'Localized stall can escalate into full-column surge if bleed valves or VSVs fail to restore pressure margin.',
        marks: 15,
      },
      {
        id: 'r2-trouble',
        format: 'Troubleshooting',
        topic: 'Propulsion Systems',
        prompt: 'An engine exhibits loud bang-pop noises, rapid EGT spikes, and slow N2 spool-up strictly during rapid deceleration/acceleration. What actuator check is prioritized?',
        options: [
          'Inspect Variable Stator Vane (VSV) unison ring rigging and Variable Bleed Valve (VBV) actuation',
          'Replace cockpit EICAS screen brightness knob',
          'Drain fuselage potable water line',
          'Remove front titanium fan acoustic liner',
        ],
        correctAnswer: 'Inspect Variable Stator Vane (VSV) unison ring rigging and Variable Bleed Valve (VBV) actuation',
        explanation: 'Misrigged VSVs or stuck closed VBVs frequently induce transient compressor stalls during throttle movement.',
        marks: 15,
      },
      {
        id: 'r2-fill',
        format: 'Fill in the Blank',
        topic: 'Propulsion Systems',
        prompt: 'Compressor Overall Pressure Ratio (OPR) equals compressor discharge total pressure divided by ______ total pressure.',
        correctAnswer: 'intake',
        acceptableAnswers: ['intake', 'inlet', 'pt2', 'ambient'],
        explanation: 'OPR compares Pt3 (HPC exit) to Pt2 (compressor/engine inlet).',
        marks: 10,
      },
    ],
  },
  'ch-04': {
    id: 'rev-ch-04',
    title: 'Chapter 04 Revision Assessment — Hot Section Metallurgy & Cooling',
    category: 'Propulsion Systems',
    difficulty: 'Advanced',
    timeLimitMin: 10,
    questions: [
      {
        id: 'r4-img',
        format: 'Image Identification',
        topic: 'Propulsion Systems',
        image: VERIFIED_MEDIA.cfm56HptBlade.imageUrl,
        imageAttribution: VERIFIED_MEDIA.cfm56HptBlade.attribution,
        prompt: 'Examine this genuine CFM56 high-pressure turbine blade. What is the serrated multi-lobe base geometry at the bottom called?',
        options: ['Fir-tree root attachment', 'Dovetail fan pin', 'Swirl nozzle diffuser', 'Labyrinth carbon seal'],
        correctAnswer: 'Fir-tree root attachment',
        explanation: 'Fir-tree roots distribute massive high-RPM centrifugal loads across multiple machined lobes inside the turbine disk.',
        marks: 10,
      },
      {
        id: 'r4-tf',
        format: 'True/False',
        topic: 'Propulsion Systems',
        prompt: 'High-pressure turbine blades operate in gas streams cooler than the melting point of their nickel superalloy.',
        options: ['True', 'False'],
        correctAnswer: 'False',
        explanation: 'Modern HPT inlet gas temperatures exceed the superalloy melting point, requiring internal film-cooling passages and thermal barrier coatings.',
        marks: 10,
      },
      {
        id: 'r4-short',
        format: 'Short Answer',
        topic: 'Propulsion Systems',
        prompt: 'What metallurgical deformation causes turbine blades to permanently elongate over thousands of high-temperature, high-RPM hours?',
        correctAnswer: 'Creep',
        acceptableAnswers: ['creep'],
        explanation: 'Thermal creep is slow time-dependent plastic elongation under sustained centrifugal tension and extreme heat.',
        marks: 10,
      },
      {
        id: 'r4-trouble',
        format: 'Troubleshooting',
        topic: 'Propulsion Systems',
        prompt: 'Borescope check shows blocked laser-drilled cooling holes and flaking ceramic thermal barrier coating (TBC) on two HPT blades. What risk escalates if left unaddressed?',
        options: [
          'Rapid localized thermal oxidation, creep cracking, and possible airfoil tip liberation',
          'Excessive cold bypass airflow efficiency',
          'Over-charging of cockpit 28V DC battery',
          'Improved starter air valve response',
        ],
        correctAnswer: 'Rapid localized thermal oxidation, creep cracking, and possible airfoil tip liberation',
        explanation: 'Blocked cooling holes deprive the blade airfoil of protective cool boundary air, accelerating overheating and fatigue.',
        marks: 15,
      },
    ],
  },
  'ch-08': {
    id: 'rev-ch-08',
    title: 'Chapter 08 Revision Assessment — Human Factors, NDT & FOD Safety',
    category: 'Human Factors',
    difficulty: 'Beginner',
    timeLimitMin: 10,
    questions: [
      {
        id: 'r8-img',
        format: 'Image Identification',
        topic: 'Aircraft Inspection',
        image: VERIFIED_MEDIA.birdStrikeFanFod.imageUrl,
        imageAttribution: VERIFIED_MEDIA.birdStrikeFanFod.attribution,
        prompt: 'Examine the titanium fan blade leading edges shown above. Which operational hazard caused this impact damage?',
        options: [
          'Foreign Object Damage (FOD) / Bird strike ingestion',
          'Turbine sulfidation corrosion',
          'Excessive magneto timing advance',
          'Pneumatic starter over-speed',
        ],
        correctAnswer: 'Foreign Object Damage (FOD) / Bird strike ingestion',
        explanation: 'Bent, nicked, and twisted front fan leading edges are classic signatures of runway FOD or bird ingestion.',
        marks: 10,
      },
      {
        id: 'r8-match',
        format: 'Matching',
        topic: 'Human Factors',
        prompt: 'Match each NDT technique to its physical inspection principle.',
        matchingPairs: [
          { left: 'Eddy Current', right: 'Detects surface cracks in conductive non-ferrous aluminum' },
          { left: 'Magnetic Particle', right: 'Finds flaws strictly in ferromagnetic steel/iron parts' },
          { left: 'Dye Penetrant', right: 'Reveals surface-breaking cracks via capillary action' },
          { left: 'Ultrasonic', right: 'Uses high-frequency sound waves for internal delamination' },
        ],
        correctAnswer: 'Eddy->Conductive aluminum, MPI->Ferromagnetic, Dye->Capillary, Ultrasonic->Sound waves',
        explanation: 'Selecting the right NDT method depends on material magnetism, conductivity, and whether flaws are surface or subsurface.',
        marks: 20,
      },
      {
        id: 'r8-seq',
        format: 'Sequence & Ordering',
        topic: 'Human Factors',
        prompt: 'Order the proper maintenance human-factors tool control & task closure sequence.',
        sequenceItems: [
          'Sign out calibrated tools against shadow-board inventory before work',
          'Perform task using current approved Aircraft Maintenance Manual steps',
          'Verify independent duplicate inspection if flight-control critical',
          'Account for 100% of tools in shadow box before closing cowls',
        ],
        correctAnswer: 'Sign out -> Follow AMM -> Duplicate inspection -> 100% tool count',
        explanation: 'Strict shadow-board accounting before panel closure prevents catastrophic left-behind FOD tools.',
        marks: 15,
      },
      {
        id: 'r8-short',
        format: 'Short Answer',
        topic: 'Human Factors',
        prompt: 'What 3-letter aviation acronym describes loose hardware, tools, or runway stones capable of damaging aircraft engines?',
        correctAnswer: 'FOD',
        acceptableAnswers: ['fod', 'foreign object debris', 'foreign object damage'],
        explanation: 'FOD stands for Foreign Object Debris (or Foreign Object Damage).',
        marks: 10,
      },
    ],
  },
};

export function getInstitutionTrackForProfile(institutionIdOrName?: string): InstitutionalCurriculumTrack {
  const norm = (institutionIdOrName || '').toLowerCase();
  for (const track of INSTITUTION_CURRICULUM_TRACKS) {
    if (track.institutionIds.some((id) => norm === id || norm.includes(id))) {
      return track;
    }
  }
  return INSTITUTION_CURRICULUM_TRACKS[2]; // Default IPTA Aerospace track
}
