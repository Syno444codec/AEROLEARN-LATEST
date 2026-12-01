import {
  CHAPTERS,
  ENGINE_MODELS,
  ENGINEERING_PROBLEMS,
  FLASHCARDS,
  GLOSSARY_TERMS,
  INSPECTION_SCENARIOS,
  QUIZ_SETS,
} from './curriculum';
import { REPAIR_ENGINES } from '../lib/repairBayScene';
import {
  GlobalKnowledgeAsset,
  KnowledgeContentClassification,
  KnowledgeSourceCollection,
  ProgrammePathway,
} from '../types/curriculum';

export const SIMULATION_TRAINING_DISCLAIMER =
  'Training Simulation – Not an approved maintenance instruction.';

function inferApplicablePathways(categoryOrDomain: string): ProgrammePathway[] {
  const lower = categoryOrDomain.toLowerCase();
  if (
    lower.includes('maintenance') ||
    lower.includes('inspection') ||
    lower.includes('human factors') ||
    lower.includes('safety') ||
    lower.includes('repair')
  ) {
    return ['aircraft_maintenance', 'aerospace_engineering'];
  }
  if (
    lower.includes('thermodynamics') ||
    lower.includes('fluid') ||
    lower.includes('mathematics') ||
    lower.includes('structures')
  ) {
    return ['aerospace_engineering', 'aircraft_maintenance'];
  }
  return ['aircraft_maintenance', 'aerospace_engineering'];
}

function slugifyIdPart(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const CHAPTER_ASSETS: GlobalKnowledgeAsset[] = CHAPTERS.map((chapter) => ({
  id: `gkl-chapter-${chapter.id}`,
  sourceId: chapter.id,
  sourceCollection: 'CHAPTERS',
  assetType: 'chapter',
  title: `${chapter.number}: ${chapter.title}`,
  knowledgeDomain: chapter.category,
  generalCategory: chapter.category,
  applicablePathways: inferApplicablePathways(chapter.category),
  contentClassification: 'general_theory',
  technicalReferenceMetadata: {
    systemArea: chapter.category,
    isAmmVerified: false,
    sourceItemCount: chapter.subchapters.length,
    summaryNote:
      'General engineering theory and conceptual study notes; not an institution-approved syllabus or AMM instruction.',
    tags: [chapter.number, chapter.category],
  },
  verificationStatus: 'pending_verification',
  institutionNeutral: true,
}));

const QUIZ_CLASSIFICATION_MAP: Record<string, KnowledgeContentClassification> = {
  'quiz-gas-turbine': 'general_theory',
  'quiz-inspection-fod': 'simulated_training',
  'quiz-electrical-wb': 'general_theory',
  'exam-ame-final': 'simulated_training',
};

const QUIZ_ASSETS: GlobalKnowledgeAsset[] = QUIZ_SETS.map((quiz) => {
  const classification: KnowledgeContentClassification =
    QUIZ_CLASSIFICATION_MAP[quiz.id] || 'general_theory';
  return {
    id: `gkl-quiz-${quiz.id}`,
    sourceId: quiz.id,
    sourceCollection: 'QUIZ_SETS',
    assetType: 'quiz_set',
    title: quiz.title,
    knowledgeDomain: quiz.category,
    generalCategory: quiz.category,
    applicablePathways: inferApplicablePathways(quiz.category),
    difficulty: quiz.difficulty,
    contentClassification: classification,
    trainingDisclaimer:
      classification === 'simulated_training'
        ? SIMULATION_TRAINING_DISCLAIMER
        : undefined,
    technicalReferenceMetadata: {
      systemArea: quiz.category,
      isAmmVerified: false,
      sourceItemCount: quiz.questions.length,
      summaryNote:
        classification === 'simulated_training'
          ? 'Formative practice quiz with simulated inspection and operational scenario questions.'
          : 'Formative conceptual quiz covering general propulsion, electrical, or structures theory.',
      tags: quiz.isExam ? ['mock-exam', quiz.category] : ['quiz', quiz.category],
    },
    verificationStatus: 'pending_verification',
    institutionNeutral: true,
  };
});

const PROBLEM_ASSETS: GlobalKnowledgeAsset[] = ENGINEERING_PROBLEMS.map((problem) => ({
  id: `gkl-problem-${problem.id}`,
  sourceId: problem.id,
  sourceCollection: 'ENGINEERING_PROBLEMS',
  assetType: 'engineering_problem',
  title: problem.title,
  knowledgeDomain: problem.category,
  generalCategory: problem.category,
  applicablePathways: inferApplicablePathways(problem.category),
  difficulty: problem.difficulty,
  contentClassification: 'general_theory',
  technicalReferenceMetadata: {
    systemArea: problem.category,
    isAmmVerified: false,
    summaryNote: `Applied engineering calculation drill (${problem.unit}).`,
    tags: [problem.category, problem.unit],
  },
  verificationStatus: 'pending_verification',
  institutionNeutral: true,
}));

const INSPECTION_ASSETS: GlobalKnowledgeAsset[] = INSPECTION_SCENARIOS.map((scenario) => ({
  id: `gkl-inspection-${scenario.id}`,
  sourceId: scenario.id,
  sourceCollection: 'INSPECTION_SCENARIOS',
  assetType: 'inspection_scenario',
  title: scenario.title,
  knowledgeDomain: 'Aircraft Inspection',
  generalCategory: scenario.category,
  applicablePathways: ['aircraft_maintenance', 'aerospace_engineering'],
  difficulty: 'Intermediate',
  contentClassification: 'simulated_training',
  trainingDisclaimer: SIMULATION_TRAINING_DISCLAIMER,
  technicalReferenceMetadata: {
    systemArea: scenario.category,
    engineFamily: scenario.engineModel,
    isAmmVerified: false,
    sourceItemCount: scenario.checklist.length,
    summaryNote:
      'Simulated educational visual/borescope inspection scenario for training exercises only.',
    tags: [scenario.code, scenario.engineModel, scenario.category],
  },
  verificationStatus: 'pending_verification',
  institutionNeutral: true,
}));

const ENGINE_MODEL_ASSETS: GlobalKnowledgeAsset[] = ENGINE_MODELS.map((engine) => ({
  id: `gkl-engine-${engine.id}`,
  sourceId: engine.id,
  sourceCollection: 'ENGINE_MODELS',
  assetType: 'engine_model',
  title: `${engine.name} (${engine.category})`,
  knowledgeDomain: 'Propulsion Systems',
  generalCategory: engine.category,
  applicablePathways: ['aircraft_maintenance', 'aerospace_engineering'],
  contentClassification: 'simulated_training',
  trainingDisclaimer: SIMULATION_TRAINING_DISCLAIMER,
  technicalReferenceMetadata: {
    systemArea: engine.category,
    engineFamily: engine.name,
    isAmmVerified: false,
    sourceItemCount: engine.components.length,
    summaryNote:
      'Interactive 3D procedural educational engine assembly model; conceptual reference only.',
    tags: [engine.manufacturer, engine.category, engine.application],
  },
  verificationStatus: 'pending_verification',
  institutionNeutral: true,
}));

const REPAIR_ENGINE_ASSETS: GlobalKnowledgeAsset[] = REPAIR_ENGINES.map((profile) => ({
  id: `gkl-repair-${profile.id}`,
  sourceId: profile.id,
  sourceCollection: 'REPAIR_ENGINES',
  assetType: 'repair_engine_profile',
  title: `${profile.name} — 3D Repair Bay (${profile.categoryLabel})`,
  knowledgeDomain: 'Maintenance Practices',
  generalCategory: `${profile.categoryLabel} Maintenance Simulation`,
  applicablePathways: ['aircraft_maintenance', 'aerospace_engineering'],
  difficulty: 'Intermediate',
  contentClassification: 'simulated_training',
  trainingDisclaimer: SIMULATION_TRAINING_DISCLAIMER,
  technicalReferenceMetadata: {
    systemArea: profile.categoryLabel,
    engineFamily: profile.name,
    isAmmVerified: false,
    sourceItemCount: profile.defects.length,
    summaryNote:
      'Simulated 3D hangar defect-rectification exercise; not a substitute for approved maintenance documentation.',
    tags: ['3d-repair-bay', profile.categoryLabel, profile.name],
  },
  verificationStatus: 'pending_verification',
  institutionNeutral: true,
}));

const FLASHCARD_ASSETS: GlobalKnowledgeAsset[] = FLASHCARDS.map((card) => ({
  id: `gkl-flashcard-${card.id}`,
  sourceId: card.id,
  sourceCollection: 'FLASHCARDS',
  assetType: 'flashcard',
  title: card.term,
  knowledgeDomain: card.category,
  generalCategory: card.category,
  applicablePathways: inferApplicablePathways(card.category),
  difficulty: 'Beginner',
  contentClassification: 'general_theory',
  technicalReferenceMetadata: {
    systemArea: card.category,
    isAmmVerified: false,
    summaryNote: 'Active-recall study flashcard for foundational terminology and concepts.',
    tags: ['flashcard', card.category],
  },
  verificationStatus: 'pending_verification',
  institutionNeutral: true,
}));

const GLOSSARY_ASSETS: GlobalKnowledgeAsset[] = GLOSSARY_TERMS.map((entry) => ({
  id: `gkl-glossary-${slugifyIdPart(entry.term)}`,
  sourceId: entry.term,
  sourceCollection: 'GLOSSARY_TERMS',
  assetType: 'glossary_term',
  title: entry.abbr ? `${entry.term} (${entry.abbr})` : entry.term,
  knowledgeDomain: entry.category,
  generalCategory: entry.category,
  applicablePathways: inferApplicablePathways(entry.category),
  difficulty: 'Beginner',
  contentClassification: 'general_theory',
  technicalReferenceMetadata: {
    systemArea: entry.category,
    isAmmVerified: false,
    summaryNote: 'Aviation engineering glossary term definition for foundational study.',
    tags: entry.abbr ? ['glossary', entry.abbr, entry.category] : ['glossary', entry.category],
  },
  verificationStatus: 'pending_verification',
  institutionNeutral: true,
}));

export const GLOBAL_KNOWLEDGE_LIBRARY: readonly GlobalKnowledgeAsset[] = [
  ...CHAPTER_ASSETS,
  ...QUIZ_ASSETS,
  ...PROBLEM_ASSETS,
  ...INSPECTION_ASSETS,
  ...ENGINE_MODEL_ASSETS,
  ...REPAIR_ENGINE_ASSETS,
  ...FLASHCARD_ASSETS,
  ...GLOSSARY_ASSETS,
];

export const GLOBAL_KNOWLEDGE_ASSET_MAP: Readonly<Record<string, GlobalKnowledgeAsset>> =
  Object.fromEntries(GLOBAL_KNOWLEDGE_LIBRARY.map((asset) => [asset.id, asset]));

export const GLOBAL_KNOWLEDGE_LIBRARY_COUNTS = {
  total: GLOBAL_KNOWLEDGE_LIBRARY.length,
  chapters: CHAPTER_ASSETS.length,
  quizSets: QUIZ_ASSETS.length,
  engineeringProblems: PROBLEM_ASSETS.length,
  inspectionScenarios: INSPECTION_ASSETS.length,
  engineModels: ENGINE_MODEL_ASSETS.length,
  repairEngines: REPAIR_ENGINE_ASSETS.length,
  flashcards: FLASHCARD_ASSETS.length,
  glossaryTerms: GLOSSARY_ASSETS.length,
} as const;

export function getKnowledgeAssetById(assetId: string): GlobalKnowledgeAsset | undefined {
  return GLOBAL_KNOWLEDGE_ASSET_MAP[assetId];
}

export function getKnowledgeAssetBySourceId(
  sourceCollection: KnowledgeSourceCollection,
  sourceId: string
): GlobalKnowledgeAsset | undefined {
  return GLOBAL_KNOWLEDGE_LIBRARY.find(
    (asset) => asset.sourceCollection === sourceCollection && asset.sourceId === sourceId
  );
}

/**
 * Verifies that every Global Knowledge Library asset maps to an actual existing
 * source item in AeroLearn's static collections.
 */
export function verifyGlobalKnowledgeLibraryIntegrity(): {
  valid: boolean;
  missingReferences: Array<{ assetId: string; sourceCollection: KnowledgeSourceCollection; sourceId: string }>;
} {
  const chapterIds = new Set<string>(CHAPTERS.map((c) => c.id));
  const quizIds = new Set<string>(QUIZ_SETS.map((q) => q.id));
  const problemIds = new Set<string>(ENGINEERING_PROBLEMS.map((p) => p.id));
  const inspectionIds = new Set<string>(INSPECTION_SCENARIOS.map((s) => s.id));
  const engineModelIds = new Set<string>(ENGINE_MODELS.map((e) => e.id));
  const repairEngineIds = new Set<string>(REPAIR_ENGINES.map((r) => r.id));
  const flashcardIds = new Set<string>(FLASHCARDS.map((f) => f.id));
  const glossaryTerms = new Set<string>(GLOSSARY_TERMS.map((g) => g.term));

  const missingReferences: Array<{
    assetId: string;
    sourceCollection: KnowledgeSourceCollection;
    sourceId: string;
  }> = [];

  for (const asset of GLOBAL_KNOWLEDGE_LIBRARY) {
    let exists = false;
    switch (asset.sourceCollection) {
      case 'CHAPTERS':
        exists = chapterIds.has(asset.sourceId);
        break;
      case 'QUIZ_SETS':
        exists = quizIds.has(asset.sourceId);
        break;
      case 'ENGINEERING_PROBLEMS':
        exists = problemIds.has(asset.sourceId);
        break;
      case 'INSPECTION_SCENARIOS':
        exists = inspectionIds.has(asset.sourceId);
        break;
      case 'ENGINE_MODELS':
        exists = engineModelIds.has(asset.sourceId);
        break;
      case 'REPAIR_ENGINES':
        exists = repairEngineIds.has(asset.sourceId);
        break;
      case 'FLASHCARDS':
        exists = flashcardIds.has(asset.sourceId);
        break;
      case 'GLOSSARY_TERMS':
        exists = glossaryTerms.has(asset.sourceId);
        break;
    }

    if (!exists) {
      missingReferences.push({
        assetId: asset.id,
        sourceCollection: asset.sourceCollection,
        sourceId: asset.sourceId,
      });
    }
  }

  return {
    valid: missingReferences.length === 0,
    missingReferences,
  };
}
