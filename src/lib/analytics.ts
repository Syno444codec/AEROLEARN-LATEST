import {
  InspectionReport,
  LeaderboardEntry,
  ProblemAttempt,
  QuizAttempt,
  TopicMetric,
} from '../types/aerolearn';

export interface StreakMilestone {
  days: number;
  title: string;
  reward: string;
}

export const STREAK_MILESTONES: StreakMilestone[] = [
  { days: 3, title: '3-Day Hangar Rhythm', reward: '+75 total streak XP earned' },
  { days: 5, title: '5-Day Consistent Learner', reward: 'Consistent Learner badge unlocked' },
  { days: 7, title: '7-Day Flight Line Focus', reward: '+175 total streak XP earned' },
  { days: 14, title: '14-Day Fortnight Readiness', reward: '+350 total streak XP earned' },
  { days: 30, title: '30-Day Chief Engineer', reward: '+750 total streak XP earned' },
  { days: 60, title: '60-Day Airworthiness Pro', reward: '+1,500 total streak XP earned' },
  { days: 100, title: '100-Day Master Technician', reward: '+2,500 total streak XP earned' },
];

export function getReachedStreakMilestone(streakDays: number): StreakMilestone | null {
  let latest: StreakMilestone | null = null;
  for (const milestone of STREAK_MILESTONES) {
    if (streakDays >= milestone.days) {
      latest = milestone;
    }
  }
  return latest;
}

export function getNextStreakMilestone(streakDays: number): StreakMilestone | null {
  return STREAK_MILESTONES.find((m) => m.days > streakDays) || null;
}

export function computeBadges(params: {
  totalXp: number;
  quizzesCompleted: number;
  avgQuizScore: number;
  hasPerfectScore: boolean;
  problemsSolved: number;
  inspectionsCompleted: number;
  streakDays: number;
}): string[] {
  const badges: string[] = [];
  if (params.totalXp >= 1500) badges.push('Top Engineer');
  if (params.quizzesCompleted >= 3) badges.push('Quiz Master');
  if (params.hasPerfectScore) badges.push('Perfect Score');
  if (params.problemsSolved >= 3) badges.push('Problem Solver');
  if (params.inspectionsCompleted >= 2) badges.push('Inspection Specialist');
  if (params.streakDays >= 5) badges.push('Consistent Learner');
  if (params.avgQuizScore >= 85 && params.quizzesCompleted >= 2) badges.push('Engine Expert');
  return badges;
}

export function computeTopicMetrics(
  quizAttempts: QuizAttempt[],
  problemAttempts: ProblemAttempt[]
): TopicMetric[] {
  const map = new Map<
    string,
    {
      quizSum: number;
      quizCount: number;
      probCorrect: number;
      probCount: number;
    }
  >();

  const ensure = (topic: string) => {
    if (!map.has(topic)) {
      map.set(topic, { quizSum: 0, quizCount: 0, probCorrect: 0, probCount: 0 });
    }
    return map.get(topic)!;
  };

  for (const qa of quizAttempts) {
    const entry = ensure(qa.category);
    entry.quizSum += qa.percentage;
    entry.quizCount += 1;

    for (const wt of qa.weakTopics || []) {
      if (wt && wt !== qa.category) {
        const wEntry = ensure(wt);
        wEntry.quizSum += Math.max(40, qa.percentage - 15);
        wEntry.quizCount += 1;
      }
    }
  }

  for (const pa of problemAttempts) {
    const entry = ensure(pa.category);
    entry.probCount += 1;
    if (pa.isCorrect) entry.probCorrect += 1;
  }

  const metrics: TopicMetric[] = [];
  for (const [topic, val] of map.entries()) {
    const quizAccuracy = val.quizCount > 0 ? Math.round(val.quizSum / val.quizCount) : 0;
    const problemAccuracy = val.probCount > 0 ? Math.round((val.probCorrect / val.probCount) * 100) : 0;
    const totalAttempts = val.quizCount + val.probCount;

    let combinedAccuracy = 0;
    if (val.quizCount > 0 && val.probCount > 0) {
      combinedAccuracy = Math.round((quizAccuracy + problemAccuracy) / 2);
    } else if (val.quizCount > 0) {
      combinedAccuracy = quizAccuracy;
    } else if (val.probCount > 0) {
      combinedAccuracy = problemAccuracy;
    }

    metrics.push({
      topic,
      quizAccuracy,
      quizAttempts: val.quizCount,
      problemAccuracy,
      problemAttempts: val.probCount,
      combinedAccuracy,
      totalAttempts,
    });
  }

  return metrics.sort((a, b) => a.combinedAccuracy - b.combinedAccuracy);
}

export interface AntiAbuseXpBreakdown {
  uniqueChaptersCompleted: number;
  uniqueQuizzesCount: number;
  bestQuizMarksTotal: number;
  practiceBonusXp: number;
  uniqueProblemsSolved: number;
  uniqueInspectionsCount: number;
  bestInspectionMarksTotal: number;
  cappedStreakDays: number;
}

export function computeAntiAbuseBreakdown(
  quizAttempts: QuizAttempt[],
  problemAttempts: ProblemAttempt[],
  inspectionReports: InspectionReport[],
  completedChapters: string[],
  streakDays: number
): AntiAbuseXpBreakdown {
  const uniqueChaptersCompleted = new Set(completedChapters).size;

  // Group quizzes by quizId so repeating the same quiz cannot farm unlimited XP.
  const bestQuizById = new Map<string, { score: number; eligibleRepeats: number }>();
  for (const qa of quizAttempts) {
    const key = qa.quizId || qa.quizTitle;
    const prev = bestQuizById.get(key);
    if (!prev) {
      bestQuizById.set(key, { score: Math.max(0, qa.score), eligibleRepeats: 0 });
    } else {
      const nextBest = Math.max(prev.score, Math.max(0, qa.score));
      const extraCredit = qa.percentage >= 50 ? 1 : 0;
      bestQuizById.set(key, {
        score: nextBest,
        eligibleRepeats: Math.min(3, prev.eligibleRepeats + extraCredit),
      });
    }
  }

  let bestQuizMarksTotal = 0;
  let practiceBonusXp = 0;
  for (const entry of bestQuizById.values()) {
    bestQuizMarksTotal += entry.score;
    practiceBonusXp += entry.eligibleRepeats * 5;
  }

  // Group correctly solved problems by unique problemId.
  const uniqueSolvedProblemIds = new Set(
    problemAttempts.filter((p) => p.isCorrect).map((p) => p.problemId)
  );

  // Group inspection reports by engineModel + category using best marks.
  const bestInspectionByTarget = new Map<string, number>();
  for (const rep of inspectionReports) {
    const key = `${rep.engineModel}::${rep.category}`;
    const prev = bestInspectionByTarget.get(key) ?? 0;
    if (rep.marksAwarded > prev) {
      bestInspectionByTarget.set(key, Math.min(100, Math.max(0, rep.marksAwarded)));
    }
  }
  let bestInspectionMarksTotal = 0;
  for (const m of bestInspectionByTarget.values()) {
    bestInspectionMarksTotal += m;
  }

  const cappedStreakDays = Math.min(365, Math.max(0, streakDays));

  return {
    uniqueChaptersCompleted,
    uniqueQuizzesCount: bestQuizById.size,
    bestQuizMarksTotal,
    practiceBonusXp,
    uniqueProblemsSolved: uniqueSolvedProblemIds.size,
    uniqueInspectionsCount: bestInspectionByTarget.size,
    bestInspectionMarksTotal,
    cappedStreakDays,
  };
}

export function computeUserStats(
  quizAttempts: QuizAttempt[],
  problemAttempts: ProblemAttempt[],
  inspectionReports: InspectionReport[],
  completedChapters: string[],
  streakDays: number
) {
  const breakdown = computeAntiAbuseBreakdown(
    quizAttempts,
    problemAttempts,
    inspectionReports,
    completedChapters,
    streakDays
  );

  const quizzesCompleted = quizAttempts.length;
  const totalQuizMarks = breakdown.bestQuizMarksTotal;
  const avgQuizScore =
    quizzesCompleted > 0
      ? Math.round(quizAttempts.reduce((acc, q) => acc + q.percentage, 0) / quizzesCompleted)
      : 0;
  const hasPerfectScore = quizAttempts.some((q) => q.percentage === 100);

  const problemsSolved = breakdown.uniqueProblemsSolved;
  const rawCorrectProblems = problemAttempts.filter((p) => p.isCorrect).length;
  const problemAccuracy =
    problemAttempts.length > 0
      ? Math.round((rawCorrectProblems / problemAttempts.length) * 100)
      : 0;

  const inspectionsCompleted = inspectionReports.length;
  const inspectionMarks = breakdown.bestInspectionMarksTotal;

  const totalMarks = totalQuizMarks + problemsSolved * 20 + inspectionMarks;
  const xp =
    breakdown.uniqueChaptersCompleted * 120 +
    totalQuizMarks * 3 +
    breakdown.practiceBonusXp +
    problemsSolved * 45 +
    inspectionMarks * 2 +
    breakdown.cappedStreakDays * 25;

  const badges = computeBadges({
    totalXp: xp,
    quizzesCompleted: breakdown.uniqueQuizzesCount,
    avgQuizScore,
    hasPerfectScore,
    problemsSolved,
    inspectionsCompleted: breakdown.uniqueInspectionsCount,
    streakDays: breakdown.cappedStreakDays,
  });

  return {
    quizzesCompleted,
    uniqueQuizzesCompleted: breakdown.uniqueQuizzesCount,
    avgQuizScore,
    problemsSolved,
    problemAccuracy,
    inspectionsCompleted,
    totalMarks,
    xp,
    badges,
    breakdown,
  };
}

export function buildRankedLeaderboard(
  entries: LeaderboardEntry[],
  currentEntry: LeaderboardEntry,
  timeframe: 'global' | 'weekly' | 'monthly'
): LeaderboardEntry[] {
  const merged = new Map<string, LeaderboardEntry>();
  for (const item of entries) {
    merged.set(item.uid, item);
  }
  merged.set(currentEntry.uid, currentEntry);

  const list = Array.from(merged.values());
  return list.sort((a, b) => {
    if (timeframe === 'weekly') return b.weeklyXp - a.weeklyXp;
    if (timeframe === 'monthly') return b.monthlyXp - a.monthlyXp;
    return b.xp - a.xp;
  });
}
