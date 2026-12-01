export type CareerPathwayId = 'aircraft_maintenance' | 'aerospace_engineering';

export type RankVerificationStatus = 'provisional' | 'verified';

export type EvidenceCategoryId =
  | 'chapters'
  | 'quizzes'
  | 'problems'
  | 'inspections'
  | 'engine_lab'
  | 'repair_bay'
  | 'consistency';

export type EvidenceReliability = 'verified' | 'partial' | 'unavailable';

export type BadgeMetalTier =
  | 'navy_steel'
  | 'titanium'
  | 'brushed_silver'
  | 'aerospace_gold';

export type BadgeMotifId =
  | 'ame_compass_cadet'
  | 'ame_caliper_wire'
  | 'ame_torque_spanner'
  | 'ame_twin_wrench_airframe'
  | 'ame_micrometer_chevron'
  | 'ame_systems_circuit'
  | 'ame_turbofan_rotor'
  | 'ame_core_cross_section'
  | 'ame_airworthiness_seal'
  | 'ame_master_compressor'
  | 'aero_divider_airfoil'
  | 'aero_protractor_lift'
  | 'aero_rib_streamline'
  | 'aero_mach_planform'
  | 'aero_brayton_axis'
  | 'aero_flight_vector'
  | 'aero_wireframe_wing'
  | 'aero_supersonic_delta'
  | 'aero_orbital_ring'
  | 'aero_apex_delta';

export interface CareerRankDefinition {
  id: string;
  pathway: CareerPathwayId;
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  code: string;
  title: string;
  shortTitle: string;
  description: string;
  frameworkStageLabel: string;
  insigniaMotif: BadgeMotifId;
  metalTier: BadgeMetalTier;
  chevronCount: 1 | 2 | 3 | 4;
  evidenceFocus: EvidenceCategoryId[];
  frameworkCriteriaSummary: string;
}

export interface CareerPathwayDefinition {
  id: CareerPathwayId;
  label: string;
  shortLabel: string;
  description: string;
  ranks: CareerRankDefinition[];
}

export interface EvidenceCategorySnapshot {
  id: EvidenceCategoryId;
  label: string;
  reliability: EvidenceReliability;
  hasData: boolean;
  scorePct: number | null;
  summaryText: string;
  frameworkRole: string;
}

export interface CareerRankEvaluation {
  pathway: CareerPathwayId;
  pathwayLabel: string;
  pathwayInferenceNote: string;
  status: RankVerificationStatus;
  statusLabel: string;
  statusExplanation: string;
  currentRank: CareerRankDefinition;
  nextRank: CareerRankDefinition | null;
  hasReliableAssessmentData: boolean;
  progressPct: number | null;
  progressSummary: string;
  frameworkIndexPct: number | null;
  verifiedCategoriesCount: number;
  totalTrackedCategories: number;
  evidenceCategories: EvidenceCategorySnapshot[];
  relevantAchievements: string[];
}
