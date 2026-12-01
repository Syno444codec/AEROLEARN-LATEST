import { CAREER_PATHWAYS, CAREER_RANK_MAP } from '../data/careerRanks';
import {
  Chapter,
  InspectionReport,
  LeaderboardEntry,
  ProblemAttempt,
  QuizAttempt,
  UserProfile,
} from '../types/aerolearn';
import {
  CareerPathwayId,
  CareerRankDefinition,
  CareerRankEvaluation,
  EvidenceCategorySnapshot,
} from '../types/careerRank';
import { computeUserStats, getReachedStreakMilestone } from './analytics';

export function inferCareerPathway(course?: string, university?: string): {
  pathway: CareerPathwayId;
  reason: string;
} {
  const c = (course || '').toLowerCase();
  const u = (university || '').toLowerCase();

  if (
    c.includes('aircraft maintenance') ||
    c.includes('penyenggaraan pesawat') ||
    c.includes('caam') ||
    c.includes('(dam)') ||
    c.includes('avionics')
  ) {
    return {
      pathway: 'aircraft_maintenance',
      reason: `Matched from enrolled programme (${course || 'Aircraft Maintenance'}).`,
    };
  }

  if (
    c.includes('aerospace') ||
    c.includes('aeronautical') ||
    c.includes('aeronautics')
  ) {
    return {
      pathway: 'aerospace_engineering',
      reason: `Matched from enrolled programme (${course || 'Aerospace / Aeronautical'}).`,
    };
  }

  if (u.includes('politeknik') || u.includes('pbs')) {
    return {
      pathway: 'aircraft_maintenance',
      reason: 'Matched from technical maintenance institution profile.',
    };
  }

  return {
    pathway: 'aerospace_engineering',
    reason: course
      ? `Defaulted to Aerospace / Aeronautical Engineering pathway for ${course}.`
      : 'Defaulted to Aerospace / Aeronautical Engineering pathway.',
  };
}

export function getCareerRankById(rankId: string): CareerRankDefinition | undefined {
  return CAREER_RANK_MAP[rankId];
}

export interface EvaluateCareerRankParams {
  profile: UserProfile;
  chapters: Chapter[];
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  inspectionReports: InspectionReport[];
}

/**
 * Evaluates a student's Career Rank using demonstrated multi-category learning records.
 * Marks ranks as provisional whenever reliable assessment data is missing or incomplete,
 * rather than claiming verified mastery from XP alone.
 */
export function evaluateCareerRank({
  profile,
  chapters,
  quizAttempts,
  problemAttempts,
  inspectionReports,
}: EvaluateCareerRankParams): CareerRankEvaluation {
  const { pathway, reason: pathwayInferenceNote } = inferCareerPathway(
    profile.course,
    profile.university
  );
  const pathwayDef = CAREER_PATHWAYS[pathway];
  const ranks = pathwayDef.ranks;

  const stats = computeUserStats(
    quizAttempts,
    problemAttempts,
    inspectionReports,
    profile.completedChapters,
    profile.streakDays
  );

  // 1. Chapter mastery evidence
  const totalChapters = Math.max(chapters.length, 1);
  const completedCount = profile.completedChapters.length;
  const chapterPct = Math.min(100, Math.round((completedCount / totalChapters) * 100));
  const hasChapters = completedCount > 0;

  // 2. Quiz accuracy & improvement
  const hasQuizzes = quizAttempts.length > 0;
  let quizTrendDelta = 0;
  if (quizAttempts.length >= 2) {
    const mid = Math.floor(quizAttempts.length / 2);
    const earlyAvg =
      quizAttempts.slice(0, mid).reduce((acc, q) => acc + q.percentage, 0) / Math.max(mid, 1);
    const recentAvg =
      quizAttempts.slice(mid).reduce((acc, q) => acc + q.percentage, 0) /
      Math.max(quizAttempts.length - mid, 1);
    quizTrendDelta = Math.round(recentAvg - earlyAvg);
  }
  const quizSummary = !hasQuizzes
    ? 'No quiz attempts recorded yet'
    : quizAttempts.length >= 2 && quizTrendDelta !== 0
      ? `${stats.avgQuizScore}% avg across ${quizAttempts.length} quizzes (${quizTrendDelta > 0 ? `+${quizTrendDelta}%` : `${quizTrendDelta}%`} trend)`
      : `${stats.avgQuizScore}% avg across ${quizAttempts.length} ${quizAttempts.length === 1 ? 'quiz' : 'quizzes'}`;

  // 3. Problem-solving performance
  const hasProblems = problemAttempts.length > 0;
  const problemSummary = !hasProblems
    ? 'No engineering calculations logged yet'
    : `${stats.problemAccuracy}% accuracy (${stats.problemsSolved}/${problemAttempts.length} solved)`;

  // 4. Engine Inspection assessment results (standard inspection simulator)
  const repairReports = inspectionReports.filter((r) =>
    r.category.toLowerCase().includes('hangar') || r.category.toLowerCase().includes('repair')
  );
  const standardInspections = inspectionReports.filter(
    (r) => !(r.category.toLowerCase().includes('hangar') || r.category.toLowerCase().includes('repair'))
  );
  const inspectionSource =
    standardInspections.length > 0 ? standardInspections : inspectionReports;
  const hasInspections = inspectionSource.length > 0;
  const inspectionAvgPct = hasInspections
    ? Math.round(
        inspectionSource.reduce((acc, r) => acc + r.marksAwarded, 0) / inspectionSource.length
      )
    : null;
  const inspectionSummary = !hasInspections
    ? 'No engine inspection assessments recorded yet'
    : `${inspectionAvgPct}% avg across ${inspectionSource.length} ${inspectionSource.length === 1 ? 'report' : 'reports'}`;

  // 5. 3D Engine Lab learning achievements (currently only component bookmarks persist, not mastery tests)
  const bookmarkedCount = profile.bookmarkedComponents.length;
  const engineLabSummary =
    bookmarkedCount > 0
      ? `${bookmarkedCount} component${bookmarkedCount === 1 ? '' : 's'} bookmarked; dedicated 3D lab assessments pending framework wiring`
      : '3D Engine Lab mastery telemetry not yet recorded separately';

  // 6. 3D Repair Bay learning achievements (tracked when 3D Hangar Defect Rectification reports are submitted)
  const hasRepairBay = repairReports.length > 0;
  const repairAvgPct = hasRepairBay
    ? Math.round(repairReports.reduce((acc, r) => acc + r.marksAwarded, 0) / repairReports.length)
    : null;
  const repairSummary = hasRepairBay
    ? `${repairAvgPct}% avg across ${repairReports.length} 3D Repair Bay ${repairReports.length === 1 ? 'session' : 'sessions'}`
    : 'No 3D Repair Bay rectification reports recorded yet';

  // 7. Consistency and meaningful learning activity
  const reachedStreak = getReachedStreakMilestone(profile.streakDays);
  const hasMeaningfulActivity =
    hasChapters || hasQuizzes || hasProblems || inspectionReports.length > 0;
  const consistencyScorePct = hasMeaningfulActivity
    ? Math.min(100, Math.round(Math.min(profile.streakDays, 14) * 5 + Math.min(profile.learningHours, 30)))
    : null;
  const consistencySummary = hasMeaningfulActivity
    ? `${profile.streakDays}d study streak · ${profile.learningHours}h logged${reachedStreak ? ` · ${reachedStreak.title}` : ''}`
    : 'Consistency tracking awaits initial verified study records';

  const evidenceCategories: EvidenceCategorySnapshot[] = [
    {
      id: 'chapters',
      label: 'Chapter Completion & Mastery',
      reliability: hasChapters ? 'verified' : 'unavailable',
      hasData: hasChapters,
      scorePct: hasChapters ? chapterPct : null,
      summaryText: hasChapters
        ? `${completedCount}/${chapters.length} syllabus chapters completed (${chapterPct}%)`
        : 'No chapters marked complete yet',
      frameworkRole: 'Syllabus breadth & core principles',
    },
    {
      id: 'quizzes',
      label: 'Quiz Accuracy & Improvement',
      reliability: hasQuizzes ? 'verified' : 'unavailable',
      hasData: hasQuizzes,
      scorePct: hasQuizzes ? stats.avgQuizScore : null,
      summaryText: quizSummary,
      frameworkRole: 'Timed technical retention & diagnostic trend',
    },
    {
      id: 'problems',
      label: 'Problem-Solving Performance',
      reliability: hasProblems ? 'verified' : 'unavailable',
      hasData: hasProblems,
      scorePct: hasProblems ? stats.problemAccuracy : null,
      summaryText: problemSummary,
      frameworkRole: 'Quantitative engineering calculation precision',
    },
    {
      id: 'inspections',
      label: 'Engine Inspection Assessments',
      reliability: hasInspections ? 'verified' : 'unavailable',
      hasData: hasInspections,
      scorePct: inspectionAvgPct,
      summaryText: inspectionSummary,
      frameworkRole: 'Defect detection & airworthiness judgement',
    },
    {
      id: 'engine_lab',
      label: '3D Engine Lab Achievements',
      reliability: bookmarkedCount > 0 ? 'partial' : 'unavailable',
      hasData: false,
      scorePct: null,
      summaryText: engineLabSummary,
      frameworkRole: '3D cutaway & component architecture familiarity',
    },
    {
      id: 'repair_bay',
      label: '3D Repair Bay Achievements',
      reliability: hasRepairBay ? 'verified' : 'unavailable',
      hasData: hasRepairBay,
      scorePct: repairAvgPct,
      summaryText: repairSummary,
      frameworkRole: 'Simulated FOD & tool rectification execution',
    },
    {
      id: 'consistency',
      label: 'Consistency & Learning Activity',
      reliability: hasMeaningfulActivity ? 'partial' : 'unavailable',
      hasData: hasMeaningfulActivity,
      scorePct: consistencyScorePct,
      summaryText: consistencySummary,
      frameworkRole: 'Sustained multi-day revision habits',
    },
  ];

  // Count strictly reliable assessment categories (excludes partial-only consistency or unpersisted lab telemetry)
  const verifiedAssessmentPillars = [
    hasChapters,
    hasQuizzes,
    hasProblems,
    hasInspections || hasRepairBay,
  ].filter(Boolean).length;

  const hasReliableAssessmentData =
    hasQuizzes || hasProblems || inspectionReports.length > 0 || hasChapters;

  // Calculate a transparent framework mastery composite ONLY from reliable recorded evidence
  let frameworkIndexPct: number | null = null;
  if (hasReliableAssessmentData) {
    const weightedParts: { weight: number; value: number }[] = [];
    if (hasChapters) weightedParts.push({ weight: 0.25, value: chapterPct });
    if (hasQuizzes) weightedParts.push({ weight: 0.35, value: stats.avgQuizScore });
    if (hasProblems) weightedParts.push({ weight: 0.25, value: stats.problemAccuracy });
    if (inspectionAvgPct !== null) weightedParts.push({ weight: 0.15, value: inspectionAvgPct });

    const totalWeight = weightedParts.reduce((sum, p) => sum + p.weight, 0);
    const weightedSum = weightedParts.reduce((sum, p) => sum + p.weight * p.value, 0);
    // Modest breadth scaling prevents 1 single quiz from placing a trainee at Senior/Expert tiers
    const breadthFactor = 0.35 + (verifiedAssessmentPillars / 4) * 0.65;
    frameworkIndexPct = Math.min(
      100,
      Math.round((weightedSum / Math.max(totalWeight, 0.01)) * breadthFactor)
    );
  }

  // Determine rank index inside the 10-rank framework
  let rankIndex = 0;
  let progressPct: number | null = null;
  if (frameworkIndexPct !== null) {
    // 10-band progression across the framework composite (0-100)
    rankIndex = Math.min(ranks.length - 1, Math.floor(frameworkIndexPct / 10));
    if (rankIndex < ranks.length - 1) {
      const bandFloor = rankIndex * 10;
      const bandSpan = 10;
      progressPct = Math.min(
        99,
        Math.max(4, Math.round(((frameworkIndexPct - bandFloor) / bandSpan) * 100))
      );
    } else {
      progressPct = 100;
    }
  }

  const currentRank = ranks[rankIndex];
  const nextRank = rankIndex < ranks.length - 1 ? ranks[rankIndex + 1] : null;

  // Distinguish clearly between Provisional and Verified status:
  // Demo profiles, zero assessment data, or fewer than 2 distinct verified pillars stay Provisional.
  const isVerified =
    !profile.isDemo &&
    verifiedAssessmentPillars >= 2 &&
    (hasQuizzes || hasProblems || inspectionReports.length > 0);

  const status = isVerified ? 'verified' : 'provisional';
  const statusLabel = isVerified ? 'Verified Rank' : 'Provisional Rank';
  const statusExplanation = !hasReliableAssessmentData
    ? 'Provisional baseline: complete at least one quiz, calculation, or engine inspection to begin verified mastery progression.'
    : profile.isDemo
      ? 'Provisional preview: Sample Demo Mode uses local preview data; sign in with Google to record verified mastery.'
      : isVerified
        ? `Verified across ${verifiedAssessmentPillars} recorded assessment ${verifiedAssessmentPillars === 1 ? 'pillar' : 'pillars'}. 3D Engine Lab mastery scoring remains framework-ready pending persisted lab assessments.`
        : 'Provisional placement: recorded evidence comes from a single module so far. Complete assessments across additional pillars to verify mastery.';

  const progressSummary = !hasReliableAssessmentData
    ? 'Progress unavailable until recorded quiz, calculation, or inspection data exists.'
    : nextRank
      ? `${progressPct}% toward ${nextRank.title} (${currentRank.code} framework tier)`
      : `Apex ${pathwayDef.shortLabel} tier reached within current framework.`;

  // Gather strictly authentic achievements from real recorded data
  const relevantAchievements: string[] = [...stats.badges];
  if (hasChapters) {
    relevantAchievements.push(`${completedCount} Syllabus Chapter${completedCount === 1 ? '' : 's'} Completed`);
  }
  if (reachedStreak && hasMeaningfulActivity) {
    relevantAchievements.push(reachedStreak.title);
  }
  if (hasRepairBay) {
    relevantAchievements.push(
      `${repairReports.length} 3D Repair Bay Session${repairReports.length === 1 ? '' : 's'} Logged`
    );
  }

  return {
    pathway,
    pathwayLabel: pathwayDef.label,
    pathwayInferenceNote,
    status,
    statusLabel,
    statusExplanation,
    currentRank,
    nextRank,
    hasReliableAssessmentData,
    progressPct,
    progressSummary,
    frameworkIndexPct,
    verifiedCategoriesCount: verifiedAssessmentPillars,
    totalTrackedCategories: evidenceCategories.length,
    evidenceCategories,
    relevantAchievements: Array.from(new Set(relevantAchievements)).slice(0, 6),
  };
}

/**
 * Evaluates a summary-only LeaderboardEntry for display on the Leaderboard table/podium.
 * Because peer entries do not carry detailed chapter or 3D lab logs, peer ranks are
 * always labelled Provisional rather than claiming verified mastery.
 */
export function evaluateLeaderboardPeerRank(entry: LeaderboardEntry): {
  pathway: CareerPathwayId;
  rank: CareerRankDefinition;
  statusLabel: 'Provisional';
} {
  const { pathway } = inferCareerPathway(entry.course, entry.university);
  const ranks = CAREER_PATHWAYS[pathway].ranks;

  const hasActivity =
    entry.quizzesCompleted > 0 ||
    entry.problemsSolved > 0 ||
    entry.inspectionsCompleted > 0;

  if (!hasActivity) {
    return {
      pathway,
      rank: ranks[0],
      statusLabel: 'Provisional',
    };
  }

  // Conservative summary estimate capped below apex since full chapter/lab telemetry is absent
  const quizSignal = entry.quizzesCompleted > 0 ? entry.avgQuizScore : 0;
  const breadthPillars = [
    entry.quizzesCompleted > 0,
    entry.problemsSolved > 0,
    entry.inspectionsCompleted > 0,
  ].filter(Boolean).length;
  const estimatedScore = Math.min(
    85,
    Math.round((quizSignal * 0.65 + Math.min(entry.problemsSolved * 12, 35)) * (0.4 + breadthPillars * 0.2))
  );
  const idx = Math.min(ranks.length - 1, Math.floor(estimatedScore / 10));

  return {
    pathway,
    rank: ranks[idx],
    statusLabel: 'Provisional',
  };
}
