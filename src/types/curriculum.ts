export type CurriculumVerificationStatus =
  | 'proposed'
  | 'pending_verification'
  | 'institution_verified'
  | 'superseded'
  | 'draft';

export type ProgrammePathway =
  | 'aircraft_maintenance'
  | 'aerospace_engineering'
  | 'other_engineering'
  | 'unclassified';

export type StableInstitutionId =
  | 'pbs'
  | 'unikl-miat'
  | 'uthm'
  | 'utm'
  | 'upm'
  | 'usm'
  | 'iium'
  | 'uitm'
  | 'unimap'
  | 'puo'
  | 'psa'
  | 'psas'
  | 'pis';

export type NormalizedInstitutionId = StableInstitutionId | 'unclassified';

export type KnowledgeContentClassification =
  | 'general_theory'
  | 'part66_reference_map'
  | 'simulated_training';

export type GlobalKnowledgeAssetType =
  | 'chapter'
  | 'quiz_set'
  | 'engineering_problem'
  | 'inspection_scenario'
  | 'engine_model'
  | 'repair_engine_profile'
  | 'flashcard'
  | 'glossary_term';

export type KnowledgeSourceCollection =
  | 'CHAPTERS'
  | 'QUIZ_SETS'
  | 'ENGINEERING_PROBLEMS'
  | 'INSPECTION_SCENARIOS'
  | 'ENGINE_MODELS'
  | 'REPAIR_ENGINES'
  | 'FLASHCARDS'
  | 'GLOSSARY_TERMS';

export interface ComplianceMetadata {
  contentClassification: KnowledgeContentClassification;
  verificationStatus: CurriculumVerificationStatus;
  trainingDisclaimer?: string;
  isAmmVerified: boolean;
  regulatoryFrameworkNote?: string;
  authorizedReferenceSource?: string;
  lastReviewedAt?: string;
  reviewedBy?: string;
}

export interface Institution {
  id: string;
  stableId: NormalizedInstitutionId;
  code: string;
  name: string;
  shortName?: string;
  campus: string;
  institutionType: 'IPTA' | 'Politeknik' | 'Other';
  status: 'active' | 'suspended' | 'pending';
  verificationStatus: CurriculumVerificationStatus;
  legacyDisplayNames: string[];
  programmeIds?: string[];
  compliance?: ComplianceMetadata;
  metadata?: Record<string, unknown>;
}

export interface Programme {
  id: string;
  institutionId: string;
  code?: string;
  title: string;
  displayNames: string[];
  awardLevel: 'certificate' | 'diploma' | 'bachelor' | 'postgraduate' | 'other' | 'unclassified';
  pathway: ProgrammePathway;
  pathwayLabel?: string;
  totalSemesters?: number | null;
  verificationStatus: CurriculumVerificationStatus;
  verificationLabel: string;
  officialSourceNote?: string;
  ploIds: string[];
  semesterPlanIds: string[];
  compliance?: ComplianceMetadata;
  metadata?: Record<string, unknown>;
}

export interface AcademicCohort {
  id: string;
  institutionId: string;
  programmeId: string;
  intakeCode: string;
  intakeLabel: string;
  academicYear?: string;
  startDate?: string;
  expectedEndDate?: string;
  currentSemesterNumber?: number;
  status: 'planned' | 'active' | 'graduated' | 'archived';
  verificationStatus: CurriculumVerificationStatus;
  metadata?: Record<string, unknown>;
}

export interface SemesterPlan {
  id: string;
  institutionId: string;
  programmeId: string;
  cohortId?: string;
  semesterNumber: number;
  semesterCode: string;
  title: string;
  legacySemesterLabels: string[];
  description?: string;
  subjectIds: string[];
  verificationStatus: CurriculumVerificationStatus;
  verificationLabel: string;
  isOfficialStructure: boolean;
  metadata?: Record<string, unknown>;
}

export type OutcomeType = 'PLO' | 'CLO' | 'TOPIC_OBJECTIVE';

export interface OutcomeDefinition {
  id: string;
  type: OutcomeType;
  code: string;
  statement: string;
  domain?: 'cognitive' | 'psychomotor' | 'affective' | 'unclassified';
  taxonomyLevel?: string;
  institutionId?: string;
  programmeId?: string;
  subjectId?: string;
  mappedPloIds?: string[];
  isPlaceholder?: boolean;
  verificationStatus: CurriculumVerificationStatus;
  verificationLabel?: string;
  metadata?: Record<string, unknown>;
}

export interface ProgrammeLearningOutcome extends OutcomeDefinition {
  type: 'PLO';
  programmeId: string;
}

export interface CourseLearningOutcome extends OutcomeDefinition {
  type: 'CLO';
  subjectId: string;
  mappedPloIds: string[];
}

export interface SubjectBlueprint {
  id: string;
  institutionId: string;
  programmeId: string;
  semesterPlanId: string;
  semesterNumber: number;
  code?: string;
  codeStatus: 'official_verified' | 'proposed_placeholder' | 'unassigned';
  title: string;
  creditHours?: number | null;
  pathway: ProgrammePathway;
  cloIds: string[];
  syllabusUnitIds: string[];
  verificationStatus: CurriculumVerificationStatus;
  verificationLabel: string;
  description?: string;
  compliance?: ComplianceMetadata;
  metadata?: Record<string, unknown>;
}

export interface SyllabusUnit {
  id: string;
  subjectId: string;
  unitNumber: string;
  title: string;
  summary: string;
  cloIds: string[];
  knowledgeAssetIds: string[];
  estimatedMinutes?: number;
  verificationStatus: CurriculumVerificationStatus;
  verificationLabel?: string;
  metadata?: Record<string, unknown>;
}

export interface TechnicalReferenceMetadata {
  systemArea?: string;
  engineFamily?: string;
  partCategory?: string;
  isAmmVerified: boolean;
  sourceItemCount?: number;
  summaryNote?: string;
  tags?: string[];
}

export interface GlobalKnowledgeAsset {
  id: string;
  sourceId: string;
  sourceCollection: KnowledgeSourceCollection;
  assetType: GlobalKnowledgeAssetType;
  title: string;
  knowledgeDomain: string;
  generalCategory: string;
  applicablePathways: ProgrammePathway[];
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  contentClassification: KnowledgeContentClassification;
  trainingDisclaimer?: string;
  technicalReferenceMetadata?: TechnicalReferenceMetadata;
  verificationStatus: CurriculumVerificationStatus;
  institutionNeutral: true;
}

export interface LearningActivityReference {
  id: string;
  knowledgeAssetId: string;
  sourceId: string;
  assetType: GlobalKnowledgeAssetType;
  targetViewId:
    | 'chapter-notes'
    | 'quiz-centre'
    | 'problem-solving'
    | 'engine-inspection'
    | 'engine-lab'
    | 'repair-bay'
    | 'flashcards-glossary';
  role:
    | 'primary_study'
    | 'practice'
    | 'formative_assessment'
    | 'simulation_lab'
    | 'revision_aid';
  isRequired: boolean;
  estimatedMinutes?: number;
  metadata?: Record<string, unknown>;
}

export interface CurriculumMapping {
  id: string;
  institutionId: string;
  programmeId: string;
  semesterPlanId: string;
  subjectId: string;
  syllabusUnitId?: string;
  cloIds: string[];
  ploIds: string[];
  knowledgeAssetId: string;
  activityRef: LearningActivityReference;
  mappingScope: 'institution_curriculum';
  verificationStatus: CurriculumVerificationStatus;
  verificationLabel: string;
  notes?: string;
  metadata?: Record<string, unknown>;
}

export interface InstitutionNormalizationResult {
  institutionId: NormalizedInstitutionId;
  matchedCode: string | null;
  displayName: string | null;
  institutionType: 'IPTA' | 'Politeknik' | 'unknown';
  matchedBy: 'stable_id' | 'code' | 'exact_name' | 'alias' | 'unclassified';
  isVerifiedInstitution: boolean;
  rawInput: string;
}
