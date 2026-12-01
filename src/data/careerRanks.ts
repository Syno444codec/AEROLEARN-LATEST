import {
  CareerPathwayDefinition,
  CareerPathwayId,
  CareerRankDefinition,
} from '../types/careerRank';

export const AIRCRAFT_MAINTENANCE_RANKS: CareerRankDefinition[] = [
  {
    id: 'ame-01',
    pathway: 'aircraft_maintenance',
    level: 1,
    code: 'AME-01',
    title: 'Aviation Trainee',
    shortTitle: 'Aviation Trainee',
    description:
      'Entry flightline stage focused on hangar safety, aircraft fundamentals, and foundational terminology.',
    frameworkStageLabel: 'Stage 1 · Hangar Orientation',
    insigniaMotif: 'ame_compass_cadet',
    metalTier: 'navy_steel',
    chevronCount: 1,
    evidenceFocus: ['chapters', 'consistency'],
    frameworkCriteriaSummary:
      'Framework baseline upon enrolment; awaiting verified module assessments.',
  },
  {
    id: 'ame-02',
    pathway: 'aircraft_maintenance',
    level: 2,
    code: 'AME-02',
    title: 'Aircraft Maintenance Apprentice',
    shortTitle: 'Maintenance Apprentice',
    description:
      'Demonstrates initial comprehension of maintenance practices, safety hardware, and core engine components.',
    frameworkStageLabel: 'Stage 1 · Apprentice Practice',
    insigniaMotif: 'ame_caliper_wire',
    metalTier: 'navy_steel',
    chevronCount: 2,
    evidenceFocus: ['chapters', 'quizzes', 'consistency'],
    frameworkCriteriaSummary:
      'Early chapter completion paired with initial verified quiz or calculation attempts.',
  },
  {
    id: 'ame-03',
    pathway: 'aircraft_maintenance',
    level: 3,
    code: 'AME-03',
    title: 'Junior Aircraft Technician',
    shortTitle: 'Junior Technician',
    description:
      'Applies maintenance fundamentals across quizzes, engineering calculations, and guided engine inspection checks.',
    frameworkStageLabel: 'Stage 2 · Line Foundations',
    insigniaMotif: 'ame_torque_spanner',
    metalTier: 'titanium',
    chevronCount: 1,
    evidenceFocus: ['chapters', 'quizzes', 'problems'],
    frameworkCriteriaSummary:
      'Consistent foundational mastery across syllabus readings and quantitative drills.',
  },
  {
    id: 'ame-04',
    pathway: 'aircraft_maintenance',
    level: 4,
    code: 'AME-04',
    title: 'Aircraft Maintenance Technician',
    shortTitle: 'Maintenance Technician',
    description:
      'Executes accurate aircraft systems assessments and defect identification with dependable technical precision.',
    frameworkStageLabel: 'Stage 2 · Operational Line',
    insigniaMotif: 'ame_twin_wrench_airframe',
    metalTier: 'titanium',
    chevronCount: 2,
    evidenceFocus: ['quizzes', 'problems', 'inspections'],
    frameworkCriteriaSummary:
      'Balanced verified accuracy across quizzes, calculations, and inspection logs.',
  },
  {
    id: 'ame-05',
    pathway: 'aircraft_maintenance',
    level: 5,
    code: 'AME-05',
    title: 'Senior Aircraft Technician',
    shortTitle: 'Senior Technician',
    description:
      'Sustains high diagnostic accuracy across propulsion, airframe structures, and simulated hangar rectifications.',
    frameworkStageLabel: 'Stage 2 · Senior Technician',
    insigniaMotif: 'ame_micrometer_chevron',
    metalTier: 'titanium',
    chevronCount: 3,
    evidenceFocus: ['chapters', 'quizzes', 'inspections', 'repair_bay'],
    frameworkCriteriaSummary:
      'Strong multi-topic mastery supported by repeated assessments and study consistency.',
  },
  {
    id: 'ame-06',
    pathway: 'aircraft_maintenance',
    level: 6,
    code: 'AME-06',
    title: 'Aircraft Systems Specialist',
    shortTitle: 'Systems Specialist',
    description:
      'Commands interconnected electrical, hydraulic, avionics, and airframe maintenance troubleshooting.',
    frameworkStageLabel: 'Stage 3 · Systems Authority',
    insigniaMotif: 'ame_systems_circuit',
    metalTier: 'brushed_silver',
    chevronCount: 2,
    evidenceFocus: ['chapters', 'quizzes', 'problems', 'engine_lab'],
    frameworkCriteriaSummary:
      'Broad curriculum coverage with solid systems accuracy across theory and practice.',
  },
  {
    id: 'ame-07',
    pathway: 'aircraft_maintenance',
    level: 7,
    code: 'AME-07',
    title: 'Aircraft Engine Specialist',
    shortTitle: 'Engine Specialist',
    description:
      'Specialises in gas turbine and piston powerplant diagnostics, FOD evaluation, and hot-section inspection.',
    frameworkStageLabel: 'Stage 3 · Powerplant Specialist',
    insigniaMotif: 'ame_turbofan_rotor',
    metalTier: 'brushed_silver',
    chevronCount: 3,
    evidenceFocus: ['inspections', 'repair_bay', 'engine_lab', 'quizzes'],
    frameworkCriteriaSummary:
      'Demonstrated powerplant proficiency across inspection and technical diagnostic tasks.',
  },
  {
    id: 'ame-08',
    pathway: 'aircraft_maintenance',
    level: 8,
    code: 'AME-08',
    title: 'Lead Maintenance Specialist',
    shortTitle: 'Lead Specialist',
    description:
      'Combines deep maintenance engineering mastery with repeatable zero-defect hangar inspection discipline.',
    frameworkStageLabel: 'Stage 3 · Lead Technical Authority',
    insigniaMotif: 'ame_core_cross_section',
    metalTier: 'brushed_silver',
    chevronCount: 4,
    evidenceFocus: ['chapters', 'quizzes', 'problems', 'inspections', 'repair_bay'],
    frameworkCriteriaSummary:
      'High multi-category verified mastery across core, lab, and diagnostic pillars.',
  },
  {
    id: 'ame-09',
    pathway: 'aircraft_maintenance',
    level: 9,
    code: 'AME-09',
    title: 'Aircraft Maintenance Supervisor',
    shortTitle: 'Maintenance Supervisor',
    description:
      'Demonstrates supervisory airworthiness judgement, cross-system troubleshooting, and sustained excellence.',
    frameworkStageLabel: 'Stage 4 · Supervisory Command',
    insigniaMotif: 'ame_airworthiness_seal',
    metalTier: 'aerospace_gold',
    chevronCount: 3,
    evidenceFocus: ['chapters', 'quizzes', 'problems', 'inspections', 'repair_bay', 'consistency'],
    frameworkCriteriaSummary:
      'Near-complete syllabus mastery with consistently strong verified assessment outcomes.',
  },
  {
    id: 'ame-10',
    pathway: 'aircraft_maintenance',
    level: 10,
    code: 'AME-10',
    title: 'Aircraft Maintenance Expert',
    shortTitle: 'Maintenance Expert',
    description:
      'Apex Aircraft Maintenance Engineering rank representing comprehensive mastery across theory, diagnostics, and hangar practice.',
    frameworkStageLabel: 'Stage 4 · Master Signatory',
    insigniaMotif: 'ame_master_compressor',
    metalTier: 'aerospace_gold',
    chevronCount: 4,
    evidenceFocus: [
      'chapters',
      'quizzes',
      'problems',
      'inspections',
      'engine_lab',
      'repair_bay',
      'consistency',
    ],
    frameworkCriteriaSummary:
      'Sustained apex mastery across all active AeroLearn maintenance engineering pillars.',
  },
];

export const AEROSPACE_ENGINEERING_RANKS: CareerRankDefinition[] = [
  {
    id: 'aero-01',
    pathway: 'aerospace_engineering',
    level: 1,
    code: 'AERO-01',
    title: 'Engineering Trainee',
    shortTitle: 'Engineering Trainee',
    description:
      'Entry aerospace engineering stage building fluency in aerodynamics, propulsion physics, and technical notation.',
    frameworkStageLabel: 'Stage 1 · Engineering Induction',
    insigniaMotif: 'aero_divider_airfoil',
    metalTier: 'navy_steel',
    chevronCount: 1,
    evidenceFocus: ['chapters', 'consistency'],
    frameworkCriteriaSummary:
      'Framework baseline upon enrolment; awaiting verified assessment records.',
  },
  {
    id: 'aero-02',
    pathway: 'aerospace_engineering',
    level: 2,
    code: 'AERO-02',
    title: 'Junior Engineering Apprentice',
    shortTitle: 'Junior Apprentice',
    description:
      'Connects core aeronautical theory with initial analytical calculations and propulsion fundamentals.',
    frameworkStageLabel: 'Stage 1 · Analytical Apprentice',
    insigniaMotif: 'aero_protractor_lift',
    metalTier: 'navy_steel',
    chevronCount: 2,
    evidenceFocus: ['chapters', 'problems', 'consistency'],
    frameworkCriteriaSummary:
      'Early syllabus completion supported by initial quiz or engineering problem checks.',
  },
  {
    id: 'aero-03',
    pathway: 'aerospace_engineering',
    level: 3,
    code: 'AERO-03',
    title: 'Aerospace Engineering Technician',
    shortTitle: 'Aerospace Technician',
    description:
      'Demonstrates reliable command of airflow principles, thermodynamic cycles, and component identification.',
    frameworkStageLabel: 'Stage 2 · Applied Fundamentals',
    insigniaMotif: 'aero_rib_streamline',
    metalTier: 'titanium',
    chevronCount: 1,
    evidenceFocus: ['chapters', 'quizzes', 'problems'],
    frameworkCriteriaSummary:
      'Consistent foundational accuracy across theory readings and quantitative drills.',
  },
  {
    id: 'aero-04',
    pathway: 'aerospace_engineering',
    level: 4,
    code: 'AERO-04',
    title: 'Junior Aerospace Engineer',
    shortTitle: 'Junior Engineer',
    description:
      'Solves propulsion thrust, pressure-ratio, and structural load problems with sound engineering reasoning.',
    frameworkStageLabel: 'Stage 2 · Junior Engineering',
    insigniaMotif: 'aero_mach_planform',
    metalTier: 'titanium',
    chevronCount: 2,
    evidenceFocus: ['problems', 'quizzes', 'inspections'],
    frameworkCriteriaSummary:
      'Balanced verified accuracy across analytical calculations, quizzes, and inspections.',
  },
  {
    id: 'aero-05',
    pathway: 'aerospace_engineering',
    level: 5,
    code: 'AERO-05',
    title: 'Aerospace Engineer',
    shortTitle: 'Aerospace Engineer',
    description:
      'Integrates gas turbine thermodynamics, aircraft structures, and diagnostic evaluation smoothly.',
    frameworkStageLabel: 'Stage 2 · Core Engineer',
    insigniaMotif: 'aero_brayton_axis',
    metalTier: 'titanium',
    chevronCount: 3,
    evidenceFocus: ['chapters', 'quizzes', 'problems', 'inspections'],
    frameworkCriteriaSummary:
      'Strong multi-domain engineering accuracy reinforced by consistent learning activity.',
  },
  {
    id: 'aero-06',
    pathway: 'aerospace_engineering',
    level: 6,
    code: 'AERO-06',
    title: 'Aircraft Systems Engineer',
    shortTitle: 'Systems Engineer',
    description:
      'Evaluates complex electrical, propulsion, and flight-control subsystems across full operational envelopes.',
    frameworkStageLabel: 'Stage 3 · Systems Engineering',
    insigniaMotif: 'aero_flight_vector',
    metalTier: 'brushed_silver',
    chevronCount: 2,
    evidenceFocus: ['chapters', 'quizzes', 'problems', 'engine_lab'],
    frameworkCriteriaSummary:
      'Broad cross-system proficiency connecting analytical calculations with 3D architecture.',
  },
  {
    id: 'aero-07',
    pathway: 'aerospace_engineering',
    level: 7,
    code: 'AERO-07',
    title: 'Aerospace Design Specialist',
    shortTitle: 'Design Specialist',
    description:
      'Applies advanced aerodynamic, materials, and propulsion cycle trade-offs to engineering evaluation.',
    frameworkStageLabel: 'Stage 3 · Design Authority',
    insigniaMotif: 'aero_wireframe_wing',
    metalTier: 'brushed_silver',
    chevronCount: 3,
    evidenceFocus: ['problems', 'quizzes', 'engine_lab', 'inspections'],
    frameworkCriteriaSummary:
      'High analytical rigour across advanced problem-solving and subsystem inspection.',
  },
  {
    id: 'aero-08',
    pathway: 'aerospace_engineering',
    level: 8,
    code: 'AERO-08',
    title: 'Senior Aerospace Engineer',
    shortTitle: 'Senior Engineer',
    description:
      'Maintains authoritative performance across theoretical examinations, numerical design problems, and hardware audits.',
    frameworkStageLabel: 'Stage 3 · Senior Engineering',
    insigniaMotif: 'aero_supersonic_delta',
    metalTier: 'brushed_silver',
    chevronCount: 4,
    evidenceFocus: ['chapters', 'quizzes', 'problems', 'inspections', 'repair_bay'],
    frameworkCriteriaSummary:
      'Sustained high verified accuracy across multiple engineering assessment pillars.',
  },
  {
    id: 'aero-09',
    pathway: 'aerospace_engineering',
    level: 9,
    code: 'AERO-09',
    title: 'Lead Aerospace Engineer',
    shortTitle: 'Lead Engineer',
    description:
      'Demonstrates technical leadership across propulsion, materials, systems integration, and diagnostic precision.',
    frameworkStageLabel: 'Stage 4 · Lead Technical Command',
    insigniaMotif: 'aero_orbital_ring',
    metalTier: 'aerospace_gold',
    chevronCount: 3,
    evidenceFocus: ['chapters', 'quizzes', 'problems', 'inspections', 'repair_bay', 'consistency'],
    frameworkCriteriaSummary:
      'Comprehensive curriculum command backed by high-accuracy verified records.',
  },
  {
    id: 'aero-10',
    pathway: 'aerospace_engineering',
    level: 10,
    code: 'AERO-10',
    title: 'Aerospace Engineering Expert',
    shortTitle: 'Engineering Expert',
    description:
      'Apex Aerospace / Aeronautical Engineering rank recognising mastery across theory, quantitative design, and diagnostics.',
    frameworkStageLabel: 'Stage 4 · Apex Engineering',
    insigniaMotif: 'aero_apex_delta',
    metalTier: 'aerospace_gold',
    chevronCount: 4,
    evidenceFocus: [
      'chapters',
      'quizzes',
      'problems',
      'inspections',
      'engine_lab',
      'repair_bay',
      'consistency',
    ],
    frameworkCriteriaSummary:
      'Sustained apex mastery across all active AeroLearn aerospace engineering pillars.',
  },
];

export const CAREER_PATHWAYS: Record<CareerPathwayId, CareerPathwayDefinition> = {
  aircraft_maintenance: {
    id: 'aircraft_maintenance',
    label: 'Aircraft Maintenance Engineering',
    shortLabel: 'Aircraft Maintenance',
    description:
      'Practical airframe, powerplant, systems troubleshooting, and hangar airworthiness progression.',
    ranks: AIRCRAFT_MAINTENANCE_RANKS,
  },
  aerospace_engineering: {
    id: 'aerospace_engineering',
    label: 'Aerospace / Aeronautical Engineering',
    shortLabel: 'Aerospace Engineering',
    description:
      'Analytical aerodynamics, propulsion thermodynamics, systems design, and diagnostic engineering progression.',
    ranks: AEROSPACE_ENGINEERING_RANKS,
  },
};

export const ALL_CAREER_RANKS: CareerRankDefinition[] = [
  ...AIRCRAFT_MAINTENANCE_RANKS,
  ...AEROSPACE_ENGINEERING_RANKS,
];

export const CAREER_RANK_MAP: Record<string, CareerRankDefinition> = Object.fromEntries(
  ALL_CAREER_RANKS.map((rank) => [rank.id, rank])
);
