import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldCheck,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { CAREER_PATHWAYS } from '../../data/careerRanks';
import { CareerPathwayId, CareerRankEvaluation } from '../../types/careerRank';
import { CareerRankBadge } from './CareerRankBadge';

interface CareerRankCardProps {
  evaluation: CareerRankEvaluation;
  variant?: 'compact' | 'detailed';
  onOpenDetails?: () => void;
}

export const CareerRankCard: React.FC<CareerRankCardProps> = ({
  evaluation,
  variant = 'compact',
  onOpenDetails,
}) => {
  const [inspectPathway, setInspectPathway] = useState<CareerPathwayId>(evaluation.pathway);
  const [showLadder, setShowLadder] = useState(variant === 'detailed');

  const isVerified = evaluation.status === 'verified';
  const pathwayRanks = CAREER_PATHWAYS[inspectPathway].ranks;

  if (variant === 'compact') {
    return (
      <section
        aria-label="Career Rank Overview"
        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="p-2 rounded-xl bg-[#0B192C] border border-slate-800 shrink-0">
            <CareerRankBadge
              rank={evaluation.currentRank}
              size="md"
              provisional={!isVerified}
            />
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
              <span className="font-medium text-sky-700">{evaluation.pathwayLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                Level {evaluation.currentRank.level} of 10 ({evaluation.currentRank.code})
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  isVerified ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {isVerified ? (
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                )}
                {evaluation.statusLabel}
              </span>
            </div>

            <h2 className="text-lg font-display font-semibold text-slate-900 truncate">
              {evaluation.currentRank.title}
            </h2>

            <p className="text-xs text-slate-600 line-clamp-2">
              {evaluation.statusExplanation}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row sm:items-center gap-4 lg:items-end xl:items-center shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
          <div className="min-w-[220px] max-w-xs space-y-1.5">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="text-slate-500 truncate">
                {evaluation.nextRank
                  ? `Next: ${evaluation.nextRank.shortTitle}`
                  : 'Highest Framework Rank'}
              </span>
              <span className="font-mono-num font-semibold text-slate-900 shrink-0">
                {evaluation.progressPct !== null ? `${evaluation.progressPct}%` : 'Provisional'}
              </span>
            </div>

            {evaluation.progressPct !== null ? (
              <div
                className="h-2 rounded-full bg-slate-100 overflow-hidden"
                role="progressbar"
                aria-valuenow={evaluation.progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Progress toward ${evaluation.nextRank?.title || 'rank mastery'}`}
              >
                <div
                  className="h-full bg-[#0B192C] rounded-full transition-all duration-300 motion-reduce:transition-none"
                  style={{ width: `${evaluation.progressPct}%` }}
                />
              </div>
            ) : (
              <div className="text-[11px] text-slate-500">
                Complete a quiz, calculation, or inspection to track verified progress.
              </div>
            )}
          </div>

          {onOpenDetails && (
            <button
              type="button"
              onClick={onOpenDetails}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-medium transition-colors motion-reduce:transition-none whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View Pathway</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Aviation Career Rank Progression"
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
    >
      {/* Top Hero Banner */}
      <div className="bg-[#0B192C] text-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-5 min-w-0">
          <div className="p-2.5 rounded-2xl bg-slate-900/80 border border-slate-700/80 shrink-0">
            <CareerRankBadge
              rank={evaluation.currentRank}
              size="lg"
              provisional={!isVerified}
            />
          </div>

          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-sky-300">
              <span className="font-medium">{evaluation.pathwayLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">
                Rank {evaluation.currentRank.level}/10 ({evaluation.currentRank.code})
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  isVerified ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {isVerified ? (
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                )}
                {evaluation.statusLabel}
              </span>
            </div>

            <h2 className="text-2xl font-display font-semibold tracking-tight">
              {evaluation.currentRank.title}
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {evaluation.currentRank.description}
            </p>
            <p className="text-xs text-slate-400">
              {evaluation.statusExplanation}
            </p>
          </div>
        </div>

        {/* Next Rank & Reliable Progress Card */}
        <div className="bg-white/10 border border-white/15 rounded-xl p-4 lg:w-80 shrink-0 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">Next Progression Rank</span>
            <span className="font-mono-num text-sky-300 font-medium">
              {evaluation.nextRank ? evaluation.nextRank.code : 'MAX TIER'}
            </span>
          </div>

          {evaluation.nextRank ? (
            <div className="flex items-center gap-3">
              <CareerRankBadge rank={evaluation.nextRank} size="sm" provisional />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  {evaluation.nextRank.title}
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {evaluation.nextRank.frameworkStageLabel}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-sm font-semibold text-amber-300">
              Apex Pathway Rank Reached
            </div>
          )}

          {evaluation.progressPct !== null ? (
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">Framework Mastery Progress</span>
                <span className="font-mono-num font-semibold text-white">
                  {evaluation.progressPct}%
                </span>
              </div>
              <div
                className="h-2 rounded-full bg-slate-900/70 overflow-hidden"
                role="progressbar"
                aria-valuenow={evaluation.progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progress toward next career rank"
              >
                <div
                  className="h-full bg-amber-400 rounded-full transition-all duration-300 motion-reduce:transition-none"
                  style={{ width: `${evaluation.progressPct}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-300">{evaluation.progressSummary}</div>
            </div>
          ) : (
            <div className="text-[11px] text-amber-200 leading-relaxed pt-1 border-t border-white/10">
              {evaluation.progressSummary}
            </div>
          )}
        </div>
      </div>

      {/* Mastery Evidence & Achievements */}
      <div className="p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Demonstrated Mastery Evidence Categories
                </h3>
                <p className="text-xs text-slate-500">
                  Rank progression evaluates multi-module competence rather than XP alone.
                </p>
              </div>
              <span className="text-xs font-mono-num text-slate-600">
                {evaluation.verifiedCategoriesCount} core pillars recorded
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {evaluation.evidenceCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900">{cat.label}</span>
                    <span
                      className={`text-[11px] font-medium font-mono-num shrink-0 ${
                        cat.reliability === 'verified'
                          ? 'text-emerald-700'
                          : cat.reliability === 'partial'
                            ? 'text-amber-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {cat.scorePct !== null
                        ? `${cat.scorePct}%`
                        : cat.reliability === 'partial'
                          ? 'Partial'
                          : 'Not Recorded'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">{cat.summaryText}</div>
                  <div className="text-[11px] text-slate-400">{cat.frameworkRole}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-600 shrink-0" />
                Relevant Learning Achievements
              </h3>
              {evaluation.relevantAchievements.length > 0 ? (
                <ul className="space-y-2 text-xs text-slate-700">
                  {evaluation.relevantAchievements.map((ach) => (
                    <li key={ach} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{ach}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 leading-relaxed">
                  No verified learning milestones recorded yet. Complete syllabus chapters, quizzes, calculations, or inspections to populate achievements.
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2 text-xs">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-sky-600 shrink-0" />
                Pathway Assignment
              </div>
              <p className="text-slate-600 leading-relaxed">{evaluation.pathwayInferenceNote}</p>
              <p className="text-[11px] text-slate-500">
                Note: Stage A1 establishes the provisional &amp; verified rank progression structure without altering existing XP formulas or regulatory licensing rules.
              </p>
            </div>
          </div>
        </div>

        {/* Full 10-Rank Pathway Explorer */}
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowLadder((prev) => !prev)}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 hover:text-sky-700 transition-colors motion-reduce:transition-none cursor-pointer"
            >
              <span>Complete Aviation Career Rank Pathway (Levels 1–10)</span>
              {showLadder ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(Object.keys(CAREER_PATHWAYS) as CareerPathwayId[]).map((pid) => {
                const pDef = CAREER_PATHWAYS[pid];
                const isActive = inspectPathway === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      setInspectPathway(pid);
                      setShowLadder(true);
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors motion-reduce:transition-none whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {pDef.shortLabel}
                    {pid === evaluation.pathway ? ' (Yours)' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {showLadder && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {pathwayRanks.map((rank) => {
                const isSamePathway = inspectPathway === evaluation.pathway;
                const isCurrent = isSamePathway && rank.id === evaluation.currentRank.id;
                const isUnlocked =
                  isSamePathway &&
                  evaluation.hasReliableAssessmentData &&
                  rank.level <= evaluation.currentRank.level;

                return (
                  <div
                    key={rank.id}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 ${
                      isCurrent
                        ? 'bg-sky-50/70 border-sky-400'
                        : isUnlocked
                          ? 'bg-white border-slate-200'
                          : 'bg-slate-50/60 border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="p-1.5 rounded-lg bg-[#0B192C] shrink-0">
                        <CareerRankBadge
                          rank={rank}
                          size="sm"
                          provisional={!isUnlocked || !isVerified}
                        />
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] font-mono-num text-slate-500">{rank.code}</div>
                        {isCurrent && (
                          <div className="text-[11px] font-semibold text-sky-700">
                            {isVerified ? 'Current' : 'Current (Provisional)'}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-slate-900 leading-snug">
                        {rank.level}. {rank.title}
                      </div>
                      <div className="text-[11px] text-slate-500 leading-relaxed">
                        {rank.frameworkCriteriaSummary}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
