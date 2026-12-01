import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { ArrowRight, BookOpen, ShieldCheck, Sparkles } from 'lucide-react';
import {
  Chapter,
  InspectionReport,
  ProblemAttempt,
  QuizAttempt,
  UserProfile,
} from '../types/aerolearn';
import { computeTopicMetrics, computeUserStats } from '../lib/analytics';
import { evaluateAcademicCertificates } from '../lib/certificates';
import { CareerRankEvaluation } from '../types/careerRank';
import { CareerRankCard } from './career/CareerRankCard';
import { CertificateGallery } from './certificates/CertificateGallery';
import { useFeedback } from '../lib/feedbackSystem';

interface ProgressAnalyticsViewProps {
  profile: UserProfile;
  chapters: Chapter[];
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  inspectionReports: InspectionReport[];
  onOpenChapter: (id: string) => void;
  onOpenWeaknessAnalysis: () => void;
  careerRank?: CareerRankEvaluation | null;
}

export const ProgressAnalyticsView: React.FC<ProgressAnalyticsViewProps> = ({
  profile,
  chapters,
  quizAttempts,
  problemAttempts,
  inspectionReports,
  onOpenChapter,
  onOpenWeaknessAnalysis,
  careerRank,
}) => {
  const { playSound } = useFeedback();

  const stats = useMemo(
    () =>
      computeUserStats(
        quizAttempts,
        problemAttempts,
        inspectionReports,
        profile.completedChapters,
        profile.streakDays
      ),
    [quizAttempts, problemAttempts, inspectionReports, profile.completedChapters, profile.streakDays]
  );

  const topicMetrics = useMemo(
    () => computeTopicMetrics(quizAttempts, problemAttempts),
    [quizAttempts, problemAttempts]
  );

  const certificates = useMemo(
    () =>
      evaluateAcademicCertificates({
        profile,
        xp: stats.xp,
        avgQuizScore: stats.avgQuizScore,
        uniqueQuizzesCount: stats.uniqueQuizzesCompleted,
        uniqueProblemsSolved: stats.problemsSolved,
        uniqueInspectionsCount: stats.breakdown.uniqueInspectionsCount,
        topicMetrics,
      }),
    [profile, stats, topicMetrics]
  );

  const weakest = topicMetrics[0];
  const strongest = [...topicMetrics].sort((a, b) => b.combinedAccuracy - a.combinedAccuracy)[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
            Personal Progress, XP &amp; Digital Credentials
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Verified mastery tracking, anti-duplicate XP audit, weakness trends, and QR-verified digital certificates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            playSound('nav');
            onOpenWeaknessAnalysis();
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#071529] text-cyan-200 border border-cyan-500/30 rounded-xl hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <Sparkles className="w-4 h-4 text-cyan-400" />
          Open AI Weakness Analysis
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total XP', value: stats.xp.toLocaleString() },
          { label: 'Average Quiz', value: `${stats.avgQuizScore}%` },
          { label: 'Chapters Done', value: `${stats.breakdown.uniqueChaptersCompleted}/${chapters.length}` },
          { label: 'Unique Problems', value: stats.problemsSolved },
          { label: 'Inspections', value: stats.inspectionsCompleted },
          { label: 'Learning Hours', value: `${profile.learningHours}h` },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="text-xs text-slate-500">{kpi.label}</div>
            <div className="text-xl font-display font-bold text-slate-900 mt-1 tabular-nums">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Fair XP Anti-Abuse Integrity Strip */}
      <div className="p-3.5 rounded-xl bg-[#071529] text-slate-200 border border-cyan-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong className="text-white">Fair Mastery XP Ledger:</strong> XP counts unique chapters ({stats.breakdown.uniqueChaptersCompleted}), best attempt per unique quiz ({stats.breakdown.uniqueQuizzesCount}), unique solved problems ({stats.breakdown.uniqueProblemsSolved}), and capped revision practice.
          </span>
        </div>
        <span className="font-mono-num text-cyan-300 font-semibold">
          {stats.xp.toLocaleString()} XP Verified
        </span>
      </div>

      {/* Aviation Career Rank Progression & Evidence Breakdown */}
      {careerRank && <CareerRankCard evaluation={careerRank} variant="detailed" />}

      {/* Digital Certificates Gallery (5-tier + Track Mastery + QR Verification) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <CertificateGallery certificates={certificates} />
      </div>

      {/* Automated Recommendation Strip */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-sky-800 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            Automated Performance Recommendation
          </div>
          <p className="text-sm text-slate-800">
            {strongest && weakest && strongest.topic !== weakest.topic
              ? `You are performing well in ${strongest.topic} (${strongest.combinedAccuracy}%) but need more practice in ${weakest.topic} (${weakest.combinedAccuracy}%).`
              : 'Keep completing quizzes and engineering calculations across subjects to build your diagnostic profile.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenWeaknessAnalysis}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white rounded-xl hover:opacity-95 shrink-0 cursor-pointer"
        >
          View Remedial Plan
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Charts + Bookmarks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Subject Mastery Comparison
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="topic" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <Tooltip />
                <Bar dataKey="quizAccuracy" name="Quiz %" fill="#0284C7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="problemAccuracy" name="Problem %" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bookmarked Notes */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">
            Bookmarked Study Chapters ({profile.bookmarkedNotes.length})
          </h2>
          {profile.bookmarkedNotes.length === 0 ? (
            <p className="text-xs text-slate-500">
              Bookmark any chapter in Chapter Notes for quick revision access here.
            </p>
          ) : (
            <div className="space-y-2">
              {profile.bookmarkedNotes.map((id) => {
                const ch = chapters.find((c) => c.id === id);
                if (!ch) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onOpenChapter(id)}
                    className="w-full text-left px-3 py-2.5 rounded-xl border border-slate-200 hover:border-cyan-400 text-xs flex items-center justify-between cursor-pointer"
                  >
                    <span className="font-medium text-slate-900 truncate">
                      {ch.number}: {ch.title}
                    </span>
                    <BookOpen className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

