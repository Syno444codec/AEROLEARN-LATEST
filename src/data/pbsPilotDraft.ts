import {
  CourseLearningOutcome,
  CurriculumMapping,
  GlobalKnowledgeAssetType,
  LearningActivityReference,
  Programme,
  ProgrammeLearningOutcome,
  SemesterPlan,
  SubjectBlueprint,
  SyllabusUnit,
} from '../types/curriculum';
import {
  GLOBAL_KNOWLEDGE_ASSET_MAP,
  SIMULATION_TRAINING_DISCLAIMER,
} from './globalKnowledgeLibrary';

export const PBS_PILOT_INSTITUTION_ID = 'pbs' as const;

export const PBS_PROPOSED_VERIFICATION_LABEL =
  'PROPOSED – PENDING OFFICIAL PBS VERIFICATION' as const;

export const PBS_PROPOSED_PROGRAMME_ID = 'pbs-prog-dam-draft' as const;

/**
 * Placeholder Programme Learning Outcome slots ONLY.
 * No official PBS / JPPKK PLO statements are invented or claimed here.
 */
export const PBS_PROPOSED_PLOS_DRAFT: readonly ProgrammeLearningOutcome[] = [
  {
    id: 'pbs-plo-slot-1-draft',
    type: 'PLO',
    code: 'PLO Slot 1 (Draft)',
    statement: `${PBS_PROPOSED_VERIFICATION_LABEL}: Structural placeholder for institutional Programme Learning Outcome 1 awaiting official PBS curriculum submission.`,
    domain: 'cognitive',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    isPlaceholder: true,
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-plo-slot-2-draft',
    type: 'PLO',
    code: 'PLO Slot 2 (Draft)',
    statement: `${PBS_PROPOSED_VERIFICATION_LABEL}: Structural placeholder for institutional Programme Learning Outcome 2 awaiting official PBS curriculum submission.`,
    domain: 'psychomotor',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    isPlaceholder: true,
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
];

export const PBS_PROPOSED_SEMESTERS_DRAFT: readonly SemesterPlan[] = [
  {
    id: 'pbs-sem-1-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterNumber: 1,
    semesterCode: 'SEM-1 (DRAFT)',
    title: 'Proposed Semester 1 Outline — Engineering Foundations & Electrical Basics',
    legacySemesterLabels: ['Semester 1', 'Semester I'],
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. Optional draft placeholder grouping basic engineering math, unit conversion, and DC/AC electrical concepts.`,
    subjectIds: ['pbs-subj-sem1-foundations-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    isOfficialStructure: false,
  },
  {
    id: 'pbs-sem-2-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterNumber: 2,
    semesterCode: 'SEM-2 (DRAFT)',
    title: 'Proposed Semester 2 Outline — Thermofluids, Structures & Weight/Balance',
    legacySemesterLabels: ['Semester 2', 'Semester II'],
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. Optional draft placeholder grouping aircraft structures, weight & balance, and thermodynamic fundamentals.`,
    subjectIds: ['pbs-subj-sem2-thermo-structures-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    isOfficialStructure: false,
  },
  {
    id: 'pbs-sem-3-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterNumber: 3,
    semesterCode: 'SEM-3 (DRAFT)',
    title: 'Proposed Semester 3 Outline — Reciprocating Powerplants & Maintenance Practices',
    legacySemesterLabels: ['Semester 3', 'Semester III'],
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. Optional draft placeholder grouping piston engine fundamentals, torque tool discipline, and human factors.`,
    subjectIds: ['pbs-subj-sem3-piston-practices-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    isOfficialStructure: false,
  },
  {
    id: 'pbs-sem-4-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterNumber: 4,
    semesterCode: 'SEM-4 (DRAFT)',
    title: 'Proposed Semester 4 Outline — Gas Turbine Principles & Compressor Systems',
    legacySemesterLabels: ['Semester 4', 'Semester IV'],
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. Optional draft placeholder grouping Brayton cycle propulsion principles and axial/centrifugal compression.`,
    subjectIds: ['pbs-subj-sem4-gas-turbine-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    isOfficialStructure: false,
  },
  {
    id: 'pbs-sem-5-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterNumber: 5,
    semesterCode: 'SEM-5 (DRAFT)',
    title: 'Proposed Semester 5 Outline — Hot-Section Systems & Simulated Borescope Checks',
    legacySemesterLabels: ['Semester 5', 'Semester V'],
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. Optional draft placeholder grouping combustor/turbine concepts, multi-engine architecture models, and simulated inspection drills.`,
    subjectIds: ['pbs-subj-sem5-hot-section-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    isOfficialStructure: false,
  },
  {
    id: 'pbs-sem-6-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterNumber: 6,
    semesterCode: 'SEM-6 (DRAFT)',
    title: 'Proposed Semester 6 Outline — Integrated Hangar Simulation & Capstone Review',
    legacySemesterLabels: ['Semester 6', 'Semester VI'],
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. Optional draft placeholder grouping simulated inspection audits, 3D repair bay exercises, and comprehensive revision.`,
    subjectIds: ['pbs-subj-sem6-capstone-sim-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    isOfficialStructure: false,
  },
];

export const PBS_PROPOSED_SUBJECTS_DRAFT: readonly SubjectBlueprint[] = [
  {
    id: 'pbs-subj-sem1-foundations-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterPlanId: 'pbs-sem-1-draft',
    semesterNumber: 1,
    codeStatus: 'proposed_placeholder',
    title: 'Proposed Topic Group 1: Basic Engineering Maths & Aircraft Electrical Fundamentals',
    creditHours: null,
    pathway: 'aircraft_maintenance',
    cloIds: ['pbs-clo-sem1-slot-1-draft'],
    syllabusUnitIds: ['pbs-unit-sem1-1-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. No official subject code or credit hours assigned.`,
    compliance: {
      contentClassification: 'general_theory',
      verificationStatus: 'proposed',
      isAmmVerified: false,
      regulatoryFrameworkNote:
        'General engineering theory placeholder only; does not represent verified institutional or CAAM syllabus scope.',
    },
  },
  {
    id: 'pbs-subj-sem2-thermo-structures-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterPlanId: 'pbs-sem-2-draft',
    semesterNumber: 2,
    codeStatus: 'proposed_placeholder',
    title: 'Proposed Topic Group 2: Aircraft Weight, Balance, Structures & Thermofluids',
    creditHours: null,
    pathway: 'aircraft_maintenance',
    cloIds: ['pbs-clo-sem2-slot-1-draft'],
    syllabusUnitIds: ['pbs-unit-sem2-1-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. No official subject code or credit hours assigned.`,
    compliance: {
      contentClassification: 'general_theory',
      verificationStatus: 'proposed',
      isAmmVerified: false,
      regulatoryFrameworkNote:
        'General engineering theory placeholder only; does not represent verified institutional or CAAM syllabus scope.',
    },
  },
  {
    id: 'pbs-subj-sem3-piston-practices-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterPlanId: 'pbs-sem-3-draft',
    semesterNumber: 3,
    codeStatus: 'proposed_placeholder',
    title: 'Proposed Topic Group 3: Piston Powerplants, Human Factors & Maintenance Practices',
    creditHours: null,
    pathway: 'aircraft_maintenance',
    cloIds: ['pbs-clo-sem3-slot-1-draft'],
    syllabusUnitIds: ['pbs-unit-sem3-1-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. No official subject code or credit hours assigned.`,
    compliance: {
      contentClassification: 'simulated_training',
      verificationStatus: 'proposed',
      trainingDisclaimer: SIMULATION_TRAINING_DISCLAIMER,
      isAmmVerified: false,
      regulatoryFrameworkNote:
        'Includes simulated piston maintenance exercises; training simulation only.',
    },
  },
  {
    id: 'pbs-subj-sem4-gas-turbine-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterPlanId: 'pbs-sem-4-draft',
    semesterNumber: 4,
    codeStatus: 'proposed_placeholder',
    title: 'Proposed Topic Group 4: Gas Turbine Principles & Axial/Centrifugal Compressors',
    creditHours: null,
    pathway: 'aircraft_maintenance',
    cloIds: ['pbs-clo-sem4-slot-1-draft'],
    syllabusUnitIds: ['pbs-unit-sem4-1-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. No official subject code or credit hours assigned.`,
    compliance: {
      contentClassification: 'simulated_training',
      verificationStatus: 'proposed',
      trainingDisclaimer: SIMULATION_TRAINING_DISCLAIMER,
      isAmmVerified: false,
      regulatoryFrameworkNote:
        'Combines general Brayton cycle theory with interactive 3D simulated engine models.',
    },
  },
  {
    id: 'pbs-subj-sem5-hot-section-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterPlanId: 'pbs-sem-5-draft',
    semesterNumber: 5,
    codeStatus: 'proposed_placeholder',
    title: 'Proposed Topic Group 5: Combustion, Turbines & Simulated Engine Inspection',
    creditHours: null,
    pathway: 'aircraft_maintenance',
    cloIds: ['pbs-clo-sem5-slot-1-draft'],
    syllabusUnitIds: ['pbs-unit-sem5-1-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. No official subject code or credit hours assigned.`,
    compliance: {
      contentClassification: 'simulated_training',
      verificationStatus: 'proposed',
      trainingDisclaimer: SIMULATION_TRAINING_DISCLAIMER,
      isAmmVerified: false,
      regulatoryFrameworkNote:
        'Combines general turbine metallurgy theory with simulated borescope inspection exercises.',
    },
  },
  {
    id: 'pbs-subj-sem6-capstone-sim-draft',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    semesterPlanId: 'pbs-sem-6-draft',
    semesterNumber: 6,
    codeStatus: 'proposed_placeholder',
    title: 'Proposed Topic Group 6: Simulated Hangar Rectification & Integrated Revision',
    creditHours: null,
    pathway: 'aircraft_maintenance',
    cloIds: ['pbs-clo-sem6-slot-1-draft'],
    syllabusUnitIds: ['pbs-unit-sem6-1-draft'],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
    description: `${PBS_PROPOSED_VERIFICATION_LABEL}. No official subject code or credit hours assigned.`,
    compliance: {
      contentClassification: 'simulated_training',
      verificationStatus: 'proposed',
      trainingDisclaimer: SIMULATION_TRAINING_DISCLAIMER,
      isAmmVerified: false,
      regulatoryFrameworkNote:
        'Simulated training scenarios and mock practice quiz only; not an approved maintenance or examination standard.',
    },
  },
];

/**
 * Placeholder Course Learning Outcome slots ONLY.
 * No official PBS / JPPKK CLO statements are invented or claimed here.
 */
export const PBS_PROPOSED_CLOS_DRAFT: readonly CourseLearningOutcome[] = [
  {
    id: 'pbs-clo-sem1-slot-1-draft',
    type: 'CLO',
    code: 'CLO Draft Slot S1.1',
    statement: `${PBS_PROPOSED_VERIFICATION_LABEL}: Placeholder CLO slot for Semester 1 Topic Group awaiting official PBS syllabus definition.`,
    domain: 'cognitive',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    subjectId: 'pbs-subj-sem1-foundations-draft',
    mappedPloIds: ['pbs-plo-slot-1-draft'],
    isPlaceholder: true,
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-clo-sem2-slot-1-draft',
    type: 'CLO',
    code: 'CLO Draft Slot S2.1',
    statement: `${PBS_PROPOSED_VERIFICATION_LABEL}: Placeholder CLO slot for Semester 2 Topic Group awaiting official PBS syllabus definition.`,
    domain: 'cognitive',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    subjectId: 'pbs-subj-sem2-thermo-structures-draft',
    mappedPloIds: ['pbs-plo-slot-1-draft'],
    isPlaceholder: true,
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-clo-sem3-slot-1-draft',
    type: 'CLO',
    code: 'CLO Draft Slot S3.1',
    statement: `${PBS_PROPOSED_VERIFICATION_LABEL}: Placeholder CLO slot for Semester 3 Topic Group awaiting official PBS syllabus definition.`,
    domain: 'psychomotor',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    subjectId: 'pbs-subj-sem3-piston-practices-draft',
    mappedPloIds: ['pbs-plo-slot-2-draft'],
    isPlaceholder: true,
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-clo-sem4-slot-1-draft',
    type: 'CLO',
    code: 'CLO Draft Slot S4.1',
    statement: `${PBS_PROPOSED_VERIFICATION_LABEL}: Placeholder CLO slot for Semester 4 Topic Group awaiting official PBS syllabus definition.`,
    domain: 'cognitive',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    subjectId: 'pbs-subj-sem4-gas-turbine-draft',
    mappedPloIds: ['pbs-plo-slot-1-draft'],
    isPlaceholder: true,
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-clo-sem5-slot-1-draft',
    type: 'CLO',
    code: 'CLO Draft Slot S5.1',
    statement: `${PBS_PROPOSED_VERIFICATION_LABEL}: Placeholder CLO slot for Semester 5 Topic Group awaiting official PBS syllabus definition.`,
    domain: 'psychomotor',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    subjectId: 'pbs-subj-sem5-hot-section-draft',
    mappedPloIds: ['pbs-plo-slot-2-draft'],
    isPlaceholder: true,
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-clo-sem6-slot-1-draft',
    type: 'CLO',
    code: 'CLO Draft Slot S6.1',
    statement: `${PBS_PROPOSED_VERIFICATION_LABEL}: Placeholder CLO slot for Semester 6 Topic Group awaiting official PBS syllabus definition.`,
    domain: 'psychomotor',
    institutionId: PBS_PILOT_INSTITUTION_ID,
    programmeId: PBS_PROPOSED_PROGRAMME_ID,
    subjectId: 'pbs-subj-sem6-capstone-sim-draft',
    mappedPloIds: ['pbs-plo-slot-1-draft', 'pbs-plo-slot-2-draft'],
    isPlaceholder: true,
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
];

export const PBS_PROPOSED_SYLLABUS_UNITS_DRAFT: readonly SyllabusUnit[] = [
  {
    id: 'pbs-unit-sem1-1-draft',
    subjectId: 'pbs-subj-sem1-foundations-draft',
    unitNumber: 'Draft Unit 1.1',
    title: 'Electrical Bus Fundamentals & Engineering Calculation Basics',
    summary: `${PBS_PROPOSED_VERIFICATION_LABEL}: Conceptual notes and numerical drills mapped from Global Knowledge Library.`,
    cloIds: ['pbs-clo-sem1-slot-1-draft'],
    knowledgeAssetIds: [
      'gkl-chapter-ch-06',
      'gkl-problem-prob-04',
      'gkl-problem-prob-08',
      'gkl-problem-prob-09',
      'gkl-quiz-quiz-electrical-wb',
      'gkl-flashcard-fl-4',
      'gkl-glossary-transformer-rectifier-unit',
    ],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-unit-sem2-1-draft',
    subjectId: 'pbs-subj-sem2-thermo-structures-draft',
    unitNumber: 'Draft Unit 2.1',
    title: 'Structural Loads, CG Balance & Thermodynamic Gas Principles',
    summary: `${PBS_PROPOSED_VERIFICATION_LABEL}: Conceptual notes and numerical drills mapped from Global Knowledge Library.`,
    cloIds: ['pbs-clo-sem2-slot-1-draft'],
    knowledgeAssetIds: [
      'gkl-chapter-ch-07',
      'gkl-problem-prob-02',
      'gkl-problem-prob-03',
      'gkl-problem-prob-05',
      'gkl-problem-prob-06',
      'gkl-flashcard-fl-5',
      'gkl-flashcard-fl-8',
      'gkl-glossary-center-of-gravity',
      'gkl-glossary-overall-pressure-ratio',
    ],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-unit-sem3-1-draft',
    subjectId: 'pbs-subj-sem3-piston-practices-draft',
    unitNumber: 'Draft Unit 3.1',
    title: 'Reciprocating Engine Theory, Human Factors & Tool Discipline',
    summary: `${PBS_PROPOSED_VERIFICATION_LABEL}: Conceptual notes and simulated piston bay drills mapped from Global Knowledge Library.`,
    cloIds: ['pbs-clo-sem3-slot-1-draft'],
    knowledgeAssetIds: [
      'gkl-chapter-ch-05',
      'gkl-chapter-ch-08',
      'gkl-problem-prob-07',
      'gkl-engine-lycoming-o360',
      'gkl-repair-piston',
      'gkl-flashcard-fl-6',
      'gkl-flashcard-fl-7',
      'gkl-glossary-foreign-object-damage',
      'gkl-glossary-aircraft-maintenance-manual',
    ],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-unit-sem4-1-draft',
    subjectId: 'pbs-subj-sem4-gas-turbine-draft',
    unitNumber: 'Draft Unit 4.1',
    title: 'Brayton Cycle Thrust & Axial/Centrifugal Compressor Systems',
    summary: `${PBS_PROPOSED_VERIFICATION_LABEL}: Gas turbine principles, compressor dynamics, and simulated 3D models.`,
    cloIds: ['pbs-clo-sem4-slot-1-draft'],
    knowledgeAssetIds: [
      'gkl-chapter-ch-01',
      'gkl-chapter-ch-02',
      'gkl-problem-prob-01',
      'gkl-quiz-quiz-gas-turbine',
      'gkl-engine-cfm56-7b',
      'gkl-engine-olympus-593',
      'gkl-flashcard-fl-1',
      'gkl-flashcard-fl-2',
      'gkl-glossary-variable-stator-vanes',
      'gkl-glossary-full-authority-digital-engine-control',
    ],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-unit-sem5-1-draft',
    subjectId: 'pbs-subj-sem5-hot-section-draft',
    unitNumber: 'Draft Unit 5.1',
    title: 'Combustion, Turbine Metallurgy & Simulated Borescope Inspection',
    summary: `${PBS_PROPOSED_VERIFICATION_LABEL}: Hot-section conceptual theory paired with simulated borescope training scenarios.`,
    cloIds: ['pbs-clo-sem5-slot-1-draft'],
    knowledgeAssetIds: [
      'gkl-chapter-ch-03',
      'gkl-chapter-ch-04',
      'gkl-problem-prob-10',
      'gkl-engine-ge90-115b',
      'gkl-engine-trent-700',
      'gkl-engine-pw1000g',
      'gkl-engine-pt6a',
      'gkl-engine-t700',
      'gkl-inspection-insp-fan-b',
      'gkl-inspection-insp-turbine-e',
      'gkl-flashcard-fl-3',
      'gkl-glossary-exhaust-gas-temperature',
      'gkl-glossary-active-clearance-control',
    ],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
  {
    id: 'pbs-unit-sem6-1-draft',
    subjectId: 'pbs-subj-sem6-capstone-sim-draft',
    unitNumber: 'Draft Unit 6.1',
    title: 'Integrated Simulated Inspection, Repair Bay & Mock Revision',
    summary: `${PBS_PROPOSED_VERIFICATION_LABEL}: Capstone training simulations and formative mock assessment.`,
    cloIds: ['pbs-clo-sem6-slot-1-draft'],
    knowledgeAssetIds: [
      'gkl-inspection-insp-visual-a',
      'gkl-inspection-insp-compressor-cd',
      'gkl-quiz-quiz-inspection-fod',
      'gkl-quiz-exam-ame-final',
      'gkl-repair-turbofan',
      'gkl-repair-turbojet',
      'gkl-repair-turboprop',
      'gkl-repair-turboshaft',
      'gkl-glossary-non-destructive-testing',
    ],
    verificationStatus: 'proposed',
    verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  },
];

const ASSET_TYPE_VIEW_MAP: Record<
  GlobalKnowledgeAssetType,
  {
    targetViewId: LearningActivityReference['targetViewId'];
    role: LearningActivityReference['role'];
  }
> = {
  chapter: { targetViewId: 'chapter-notes', role: 'primary_study' },
  quiz_set: { targetViewId: 'quiz-centre', role: 'formative_assessment' },
  engineering_problem: { targetViewId: 'problem-solving', role: 'practice' },
  inspection_scenario: { targetViewId: 'engine-inspection', role: 'simulation_lab' },
  engine_model: { targetViewId: 'engine-lab', role: 'simulation_lab' },
  repair_engine_profile: { targetViewId: 'repair-bay', role: 'simulation_lab' },
  flashcard: { targetViewId: 'flashcards-glossary', role: 'revision_aid' },
  glossary_term: { targetViewId: 'flashcards-glossary', role: 'revision_aid' },
};

function buildActivityReference(params: {
  unitId: string;
  assetId: string;
}): LearningActivityReference {
  const { unitId, assetId } = params;
  const asset = GLOBAL_KNOWLEDGE_ASSET_MAP[assetId];
  if (!asset) {
    throw new Error(`PBS pilot draft references unknown Global Knowledge Asset: ${assetId}`);
  }
  const route = ASSET_TYPE_VIEW_MAP[asset.assetType];

  return {
    id: `act-${unitId}-${assetId}`,
    knowledgeAssetId: asset.id,
    sourceId: asset.sourceId,
    assetType: asset.assetType,
    targetViewId: route.targetViewId,
    role: route.role,
    isRequired: false,
  };
}

export const PBS_PROPOSED_CURRICULUM_MAPPINGS_DRAFT: readonly CurriculumMapping[] =
  PBS_PROPOSED_SYLLABUS_UNITS_DRAFT.flatMap((unit) => {
    const subject = PBS_PROPOSED_SUBJECTS_DRAFT.find((s) => s.id === unit.subjectId);
    const semesterPlanId = subject?.semesterPlanId || 'pbs-sem-1-draft';
    const mappedPloIds = Array.from(
      new Set(
        unit.cloIds.flatMap(
          (cloId) =>
            PBS_PROPOSED_CLOS_DRAFT.find((clo) => clo.id === cloId)?.mappedPloIds || []
        )
      )
    );
    return unit.knowledgeAssetIds.map((assetId) => ({
      id: `map-${unit.id}-${assetId}`,
      institutionId: PBS_PILOT_INSTITUTION_ID,
      programmeId: PBS_PROPOSED_PROGRAMME_ID,
      semesterPlanId,
      subjectId: unit.subjectId,
      syllabusUnitId: unit.id,
      cloIds: [...unit.cloIds],
      ploIds: mappedPloIds,
      knowledgeAssetId: assetId,
      activityRef: buildActivityReference({ unitId: unit.id, assetId }),
      mappingScope: 'institution_curriculum',
      verificationStatus: 'proposed',
      verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
      notes: `${PBS_PROPOSED_VERIFICATION_LABEL}. Draft asset link only; not assigned to students.`,
    }));
  });

/**
 * Top-level PROPOSED PBS Pilot Programme Draft.
 *
 * IMPORTANT:
 * - Kept strictly inactive and NOT assigned to any student profile.
 * - Legacy display strings are listed solely for reference compatibility and do NOT
 *   constitute verified CAAM Part-147 / Part-66 or JPPKK programme approval.
 * - totalSemesters is null so PBS is NOT represented as having a verified 6-semester structure.
 */
export const PBS_PROPOSED_PROGRAMME_DRAFT: Programme = {
  id: PBS_PROPOSED_PROGRAMME_ID,
  institutionId: PBS_PILOT_INSTITUTION_ID,
  title: 'PBS Aircraft Maintenance Programme (Proposed Pilot Placeholder)',
  displayNames: [
    'Diploma in Aircraft Maintenance Engineering (DAM)',
    'Diploma Kejuruteraan Penyenggaraan Pesawat (CAAM ATO)',
  ],
  awardLevel: 'diploma',
  pathway: 'aircraft_maintenance',
  pathwayLabel: 'Aircraft Maintenance (Proposed Pilot Draft)',
  totalSemesters: null,
  verificationStatus: 'proposed',
  verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  officialSourceNote:
    'PROPOSED – PENDING OFFICIAL PBS VERIFICATION. Legacy course display names are retained for UI compatibility only; official PBS / JPPKK programme structure, semester count, course codes, credit hours, PLO/CLO definitions, and any CAAM training approval status have not yet been officially supplied or verified.',
  ploIds: PBS_PROPOSED_PLOS_DRAFT.map((plo) => plo.id),
  semesterPlanIds: PBS_PROPOSED_SEMESTERS_DRAFT.map((sem) => sem.id),
  compliance: {
    contentClassification: 'general_theory',
    verificationStatus: 'proposed',
    trainingDisclaimer: SIMULATION_TRAINING_DISCLAIMER,
    isAmmVerified: false,
    regulatoryFrameworkNote:
      'No CAAM Part-66 or Part-147 approval is claimed by this draft data structure.',
  },
  metadata: {
    autoEnrollStudents: false,
    proposedOutlineSemesterSlotsCount: PBS_PROPOSED_SEMESTERS_DRAFT.length,
    isVerifiedStructure: false,
  },
};

export const PBS_PILOT_DRAFT_BUNDLE = {
  institutionId: PBS_PILOT_INSTITUTION_ID,
  verificationStatus: 'proposed' as const,
  verificationLabel: PBS_PROPOSED_VERIFICATION_LABEL,
  programme: PBS_PROPOSED_PROGRAMME_DRAFT,
  plos: PBS_PROPOSED_PLOS_DRAFT,
  semesters: PBS_PROPOSED_SEMESTERS_DRAFT,
  subjects: PBS_PROPOSED_SUBJECTS_DRAFT,
  clos: PBS_PROPOSED_CLOS_DRAFT,
  syllabusUnits: PBS_PROPOSED_SYLLABUS_UNITS_DRAFT,
  curriculumMappings: PBS_PROPOSED_CURRICULUM_MAPPINGS_DRAFT,
} as const;
