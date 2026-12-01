import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import {
  BookOpen,
  Box,
  Calculator,
  ClipboardCheck,
  SearchCheck,
  Trophy,
  Flame,
  Target,
  ArrowRight,
  Sparkles,
  Info,
  Award,
  Check,
  X,
  Users,
  MessageCircle,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Chapter,
  InspectionReport,
  ProblemAttempt,
  QuizAttempt,
  QuizSet,
  UserProfile,
  ViewId,
} from '../types/aerolearn';
import {
  computeTopicMetrics,
  computeUserStats,
  getNextStreakMilestone,
  getReachedStreakMilestone,
  StreakMilestone,
  STREAK_MILESTONES,
} from '../lib/analytics';
import { HANGAR_HERO_IMG } from '../data/curriculum';
import { VERIFIED_MEDIA } from '../data/verifiedMedia';
import { CareerRankEvaluation } from '../types/careerRank';
import { CareerRankCard } from './career/CareerRankCard';
import { useFeedback } from '../lib/feedbackSystem';

interface DashboardViewProps {
  profile: UserProfile;
  chapters: Chapter[];
  quizzes: QuizSet[];
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  inspectionReports: InspectionReport[];
  leaderboardRank: number;
  friendsCount: number;
  pendingRequestsCount: number;
  checkedInToday: boolean;
  onLogDailyStudy: () => void;
  onNavigate: (view: ViewId) => void;
  onOpenChapter: (chapterId: string) => void;
  onOpenStudentChat: () => void;
  careerRank?: CareerRankEvaluation | null;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  chapters,
  quizzes,
  quizAttempts,
  problemAttempts,
  inspectionReports,
  leaderboardRank,
  friendsCount,
  pendingRequestsCount,
  checkedInToday,
  onLogDailyStudy,
  onNavigate,
  onOpenChapter,
  onOpenStudentChat,
  careerRank,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { playSound, shouldReduceMotion } = useFeedback();
  const reduceMotion = Boolean(prefersReducedMotion || shouldReduceMotion);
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

  const reachedMilestone = useMemo(
    () => getReachedStreakMilestone(profile.streakDays),
    [profile.streakDays]
  );
  const nextMilestone = useMemo(
    () => getNextStreakMilestone(profile.streakDays),
    [profile.streakDays]
  );

  const [celebratingMilestone, setCelebratingMilestone] = useState<StreakMilestone | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [confettiBurstKey, setConfettiBurstKey] = useState(0);
  const [streakTooltipOpen, setStreakTooltipOpen] = useState(false);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);

  // Interactive Engine Variable Sandbox State
  const [n1Pct, setN1Pct] = useState(88);
  const [altitudeFt, setAltitudeFt] = useState(12000);
  const [bpr, setBpr] = useState(6.0);
  const [opr, setOpr] = useState(32);

  const engineTelemetry = useMemo(() => {
    const densityRatio = Math.max(0.24, Math.exp(-altitudeFt / 30500));
    const ambientTempC = Math.max(-56.5, 15 - (altitudeFt / 1000) * 1.98);
    const n1Factor = Math.pow(n1Pct / 100, 1.85);
    const bprFactor = 0.72 + bpr * 0.052;
    const oprFactor = 0.75 + opr * 0.0085;
    const thrustKn = Number((121 * densityRatio * n1Factor * bprFactor * oprFactor).toFixed(1));
    const egtC = Math.round(ambientTempC + 290 + n1Pct * 5.6 + opr * 2.1 - bpr * 11.5);
    const tsfc = Number(Math.max(0.31, 0.78 - bpr * 0.032 - opr * 0.0035).toFixed(3));

    let tip = 'Balanced turbofan setting.';
    if (egtC > 925) tip = 'High EGT alert: lower N1 or climb into cooler air.';
    else if (bpr >= 8) tip = 'High bypass ratio boosts cold-stream propulsive efficiency.';
    else if (altitudeFt >= 30000) tip = 'Thin cruise air lowers thrust but drops ambient inlet temp.';
    else if (n1Pct <= 35) tip = 'Ground idle: low fuel flow, minimal compressor pressure rise.';

    return {
      densityPct: Math.round(densityRatio * 100),
      thrustKn,
      egtC,
      tsfc,
      thrustBarPct: Math.min(100, Math.round((thrustKn / 160) * 100)),
      tip,
    };
  }, [n1Pct, altitudeFt, bpr, opr]);

  // Detect newly reached multi-day streak milestones
  useEffect(() => {
    if (!reachedMilestone) return;
    const storageKey = `aerolearn_celebrated_milestone_${profile.uid}`;
    let lastCelebrated = 0;
    try {
      lastCelebrated = Number(window.localStorage.getItem(storageKey) || '0');
    } catch {
      lastCelebrated = 0;
    }

    if (reachedMilestone.days > lastCelebrated) {
      setCelebratingMilestone(reachedMilestone);
      setShowCelebration(true);
      setConfettiBurstKey((k) => k + 1);
      try {
        window.localStorage.setItem(storageKey, String(reachedMilestone.days));
      } catch {
        // Ignore storage errors
      }
    }
  }, [reachedMilestone, profile.uid]);

  useEffect(() => {
    if (!showCelebration) return;
    const timer = window.setTimeout(() => setShowCelebration(false), 9000);
    return () => window.clearTimeout(timer);
  }, [showCelebration, confettiBurstKey]);

  // Lightweight 60fps canvas confetti burst
  useEffect(() => {
    if (confettiBurstKey === 0) return;
    const canvas = confettiCanvasRef.current;
    const container = bannerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(320, rect.width);
    const height = Math.max(220, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = ['#F59E0B', '#38BDF8', '#10B981', '#FDE68A', '#FFFFFF'];
    const originX = width * 0.78;
    const originY = height * 0.45;

    const particles: ConfettiParticle[] = Array.from({ length: 78 }, (_, idx) => {
      const angle = -Math.PI + Math.random() * Math.PI * 1.4;
      const speed = 3.2 + Math.random() * 6.5;
      return {
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed + (idx % 2 === 0 ? -1.2 : 0.4),
        vy: Math.sin(angle) * speed - 2.2,
        size: 5 + Math.random() * 5,
        color: palette[idx % palette.length],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        alpha: 1,
      };
    });

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      let alive = false;
      for (const p of particles) {
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.14;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        if (elapsed > 2400) p.alpha = Math.max(0, p.alpha - 0.025);
        if (p.alpha > 0.02 && p.y < height + 30) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
          ctx.restore();
        }
      }

      if (alive && elapsed < 4200) rafId = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, width, height);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [confettiBurstKey]);

  const chapterCompletionPct = Math.round(
    (profile.completedChapters.length / Math.max(chapters.length, 1)) * 100
  );

  const completedQuizIds = new Set(quizAttempts.map((q) => q.quizId));
  const pendingQuizzes = quizzes.filter((q) => !completedQuizIds.has(q.id));

  const quizTrendData = useMemo(
    () =>
      quizAttempts.slice(-6).map((q, idx) => ({
        label: `Q${idx + 1}`,
        score: q.percentage,
        title: q.quizTitle,
      })),
    [quizAttempts]
  );

  const weeklyActivityData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const base = Math.max(1, Math.round((profile.learningHours * 60) / 7));
    return days.map((day, idx) => ({
      day,
      minutes: Math.round(
        base * (0.65 + ((idx + quizAttempts.length + problemAttempts.length) % 4) * 0.22)
      ),
    }));
  }, [profile.learningHours, quizAttempts.length, problemAttempts.length]);

  const weakestTopic = topicMetrics[0];
  const recommendedChapter =
    chapters.find(
      (c) =>
        weakestTopic &&
        c.category.toLowerCase().includes(weakestTopic.topic.toLowerCase().split(' ')[0])
    ) || chapters.find((c) => !profile.completedChapters.includes(c.id)) || chapters[0];

  const quickCards: { id: ViewId; title: string; subtitle: string; icon: React.ReactNode }[] = [
    {
      id: 'chapter-notes',
      title: 'Notes',
      subtitle: `${profile.completedChapters.length}/${chapters.length} done`,
      icon: <BookOpen className="w-5 h-5 text-sky-600" />,
    },
    {
      id: 'engine-lab',
      title: '3D Engine',
      subtitle: 'Exploded CAD',
      icon: <Box className="w-5 h-5 text-sky-600" />,
    },
    {
      id: 'repair-bay',
      title: 'Repair Bay',
      subtitle: '3D Technician',
      icon: <Wrench className="w-5 h-5 text-amber-600" />,
    },
    {
      id: 'problem-solving',
      title: 'Calculations',
      subtitle: `${stats.problemsSolved} solved`,
      icon: <Calculator className="w-5 h-5 text-sky-600" />,
    },
    {
      id: 'quiz-centre',
      title: 'Quizzes',
      subtitle: `${pendingQuizzes.length} pending`,
      icon: <ClipboardCheck className="w-5 h-5 text-sky-600" />,
    },
    {
      id: 'engine-inspection',
      title: 'Inspection',
      subtitle: `${stats.inspectionsCompleted} logged`,
      icon: <SearchCheck className="w-5 h-5 text-sky-600" />,
    },
    {
      id: 'friends',
      title: 'Campus & Chat',
      subtitle:
        pendingRequestsCount > 0
          ? `${friendsCount} friends · ${pendingRequestsCount} new`
          : `${friendsCount} friends`,
      icon: <Users className="w-5 h-5 text-emerald-600" />,
    },
  ];

  const prevMilestoneDays = reachedMilestone?.days ?? 0;
  const milestoneSpan = nextMilestone ? Math.max(1, nextMilestone.days - prevMilestoneDays) : 1;
  const milestoneProgressPct = nextMilestone
    ? Math.min(100, Math.round(((profile.streakDays - prevMilestoneDays) / milestoneSpan) * 100))
    : 100;

  return (
    <div className="space-y-5">
      {/* Compact Aerospace Welcome Hero + Streak Celebration */}
      <div
        ref={bannerRef}
        className="relative rounded-3xl aero-hero-panel text-white border border-cyan-500/20 shadow-xl p-5 lg:p-7"
      >
        <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
          <img
            src={HANGAR_HERO_IMG}
            alt={VERIFIED_MEDIA.hangarHero.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 aero-grid-overlay opacity-45" />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(105deg, rgba(6,13,26,0.92) 0%, rgba(11,25,44,0.84) 55%, rgba(16,37,68,0.68) 100%)',
            }}
          />
        </div>

        <canvas
          ref={confettiCanvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-20 rounded-3xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-cyan-300">
              <span>{profile.university.split('—')[0].trim()}</span>
              <span aria-hidden="true">·</span>
              <span>{profile.semester}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{profile.studentId}</span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-display font-bold tracking-tight text-[#F0F7FF]">
              Welcome back, {profile.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              {weakestTopic && weakestTopic.combinedAccuracy < 80
                ? `Focus next: ${weakestTopic.topic} (${weakestTopic.combinedAccuracy}%).`
                : 'All modules tracking smoothly.'}
            </p>

            <AnimatePresence>
              {showCelebration && celebratingMilestone && (
                <motion.div
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0.05 : 0.28 }}
                  className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                      <Award className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-amber-200">
                        {celebratingMilestone.title}
                      </div>
                      <div className="text-[11px] text-amber-100/90 truncate">
                        {profile.streakDays}d streak · {celebratingMilestone.reward}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCelebration(false)}
                    aria-label="Dismiss milestone banner"
                    className="p-1 rounded-md text-amber-200 hover:bg-white/10 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => {
                  playSound('nav');
                  onOpenChapter(recommendedChapter.id);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-gradient-to-r from-blue-500 to-cyan-400 text-[#060D1A] rounded-xl hover:from-blue-400 hover:to-cyan-300 transition-all cursor-pointer shadow-md shadow-cyan-500/20"
              >
                {recommendedChapter.number}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  playSound('nav');
                  onOpenStudentChat();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-400 text-[#060D1A] rounded-xl hover:bg-emerald-300 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Connect &amp; Chat
              </button>
              <button
                onClick={() => {
                  playSound('nav');
                  onNavigate('weakness-analysis');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold aero-glass-dark text-cyan-200 rounded-xl hover:bg-white/15 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                Weakness AI
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 shrink-0">
            <div className="aero-glass-dark rounded-2xl px-4 py-3">
              <div className="text-[11px] text-cyan-200/80">Total XP</div>
              <div className="text-xl font-display font-semibold tabular-nums mt-0.5 text-[#F0F7FF]">
                {stats.xp.toLocaleString()}
              </div>
            </div>
            <div className="aero-glass-dark rounded-2xl px-4 py-3">
              <div className="text-[11px] text-cyan-200/80">Cohort Rank</div>
              <div className="text-xl font-display font-semibold tabular-nums mt-0.5 text-cyan-300">
                #{leaderboardRank}
              </div>
            </div>
            <div className="aero-glass-dark rounded-2xl px-4 py-3">
              <div className="text-[11px] text-cyan-200/80">Marks</div>
              <div className="text-xl font-display font-semibold tabular-nums mt-0.5 text-[#F0F7FF]">
                {stats.totalMarks}
              </div>
            </div>

            {/* Study Streak Card with Celebration Glow + Benefit Tooltip */}
            <motion.div
              animate={
                showCelebration && !reduceMotion
                  ? {
                      boxShadow: [
                        '0 0 0px rgba(34, 211, 238, 0.25)',
                        '0 0 26px rgba(34, 211, 238, 0.72)',
                        '0 0 0px rgba(34, 211, 238, 0.25)',
                      ],
                      scale: [1, 1.03, 1],
                    }
                  : {
                      boxShadow: '0 0 0px rgba(34, 211, 238, 0)',
                      scale: 1,
                    }
              }
              transition={
                showCelebration && !reduceMotion
                  ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0.15 }
              }
              className={`relative rounded-2xl px-4 py-3 border transition-colors ${
                showCelebration
                  ? 'bg-cyan-500/20 border-cyan-400'
                  : 'aero-glass-dark'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] text-cyan-200/80 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>Streak</span>
                </div>

                <div
                  className="relative"
                  onMouseEnter={() => setStreakTooltipOpen(true)}
                  onMouseLeave={() => setStreakTooltipOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setStreakTooltipOpen((o) => !o)}
                    onFocus={() => setStreakTooltipOpen(true)}
                    onBlur={() => setStreakTooltipOpen(false)}
                    aria-label="Explain study streak benefits"
                    aria-expanded={streakTooltipOpen}
                    aria-describedby="streak-benefit-tooltip"
                    className="p-1 rounded-md text-slate-300 hover:text-cyan-300 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>

                  {streakTooltipOpen && (
                    <div
                      id="streak-benefit-tooltip"
                      role="tooltip"
                      className="absolute right-0 top-full mt-2 w-68 rounded-xl bg-[#060D1A] border border-cyan-500/30 p-3.5 text-xs text-slate-200 shadow-2xl z-40"
                    >
                      <div className="font-semibold text-cyan-300 flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-amber-400" />
                        Streak Perks
                      </div>
                      <ul className="mt-2 space-y-1 text-[11px] text-slate-300">
                        <li>• <strong className="text-white">+25 XP / day</strong> on Leaderboard</li>
                        <li>• <strong className="text-white">Consistent Learner</strong> badge at 5d</li>
                        <li>• Tiers: {STREAK_MILESTONES.map((m) => `${m.days}d`).join(', ')}</li>
                      </ul>
                      <div className="mt-2 pt-2 border-t border-slate-800">
                        <div className="flex justify-between text-[11px] text-slate-300 mb-1">
                          <span>
                            {nextMilestone
                              ? `${nextMilestone.days - profile.streakDays}d to ${nextMilestone.days}d tier`
                              : 'Max tier reached'}
                          </span>
                          <span className="font-mono-num text-cyan-300">
                            +{profile.streakDays * 25} XP
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-cyan-400 rounded-full"
                            style={{ width: `${milestoneProgressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 mt-0.5">
                <div className="text-xl font-display font-semibold tabular-nums">
                  {profile.streakDays}d
                </div>
                {reachedMilestone && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('rankUp');
                      setCelebratingMilestone(reachedMilestone);
                      setShowCelebration(true);
                      setConfettiBurstKey((k) => k + 1);
                    }}
                    title="Replay milestone celebration"
                    className="text-[10px] font-medium text-cyan-300 hover:underline cursor-pointer"
                  >
                    {reachedMilestone.days}d Tier
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  playSound('xp');
                  onLogDailyStudy();
                }}
                disabled={!profile.isDemo && checkedInToday}
                className="mt-1.5 w-full py-1 px-2 rounded-lg text-[11px] font-medium bg-white/10 hover:bg-white/20 disabled:opacity-60 text-sky-100 flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                {!profile.isDemo && checkedInToday ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" /> Done Today
                  </>
                ) : (
                  <>
                    <Flame className="w-3 h-3 text-amber-300" />
                    {profile.isDemo ? '+1 Study Day' : 'Check In (+1d)'}
                  </>
                )}
              </button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Aviation Career Rank Overview */}
      {careerRank && (
        <CareerRankCard
          evaluation={careerRank}
          variant="compact"
          onOpenDetails={() => onNavigate('my-progress')}
        />
      )}

      {/* Quick-Access Module Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {quickCards.map((card) => (
          <button
            key={card.id}
            onClick={() => {
              playSound('nav');
              onNavigate(card.id);
            }}
            className="text-left aero-surface-card rounded-2xl p-3.5 hover:border-blue-400 transition-all cursor-pointer flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-50/90 border border-blue-100 flex items-center justify-center shrink-0">
              {card.icon}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#091529] truncate">{card.title}</div>
              <div className="text-xs text-slate-500 truncate">{card.subtitle}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Interactive Live Engine Variable Sandbox */}
      <div className="aero-surface-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-600" />
            <h2 className="text-base font-display font-semibold text-[#091529]">
              Interactive Turbofan Variable Lab
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setN1Pct(98);
                setAltitudeFt(0);
                setBpr(6.0);
                setOpr(34);
              }}
              className="px-2.5 py-1 text-xs rounded-lg bg-slate-100 hover:bg-sky-50 text-slate-700 font-medium cursor-pointer"
            >
              Takeoff
            </button>
            <button
              type="button"
              onClick={() => {
                setN1Pct(84);
                setAltitudeFt(35000);
                setBpr(8.5);
                setOpr(38);
              }}
              className="px-2.5 py-1 text-xs rounded-lg bg-slate-100 hover:bg-sky-50 text-slate-700 font-medium cursor-pointer"
            >
              Cruise 35k ft
            </button>
            <button
              type="button"
              onClick={() => {
                setN1Pct(32);
                setAltitudeFt(0);
                setBpr(5.5);
                setOpr(18);
              }}
              className="px-2.5 py-1 text-xs rounded-lg bg-slate-100 hover:bg-sky-50 text-slate-700 font-medium cursor-pointer"
            >
              Ground Idle
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Variable Sliders */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-700">Throttle / N1</span>
                <span className="font-mono-num text-sky-700">{n1Pct}%</span>
              </div>
              <input
                type="range"
                min={30}
                max={105}
                value={n1Pct}
                onChange={(e) => setN1Pct(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-700">Altitude</span>
                <span className="font-mono-num text-sky-700">{altitudeFt.toLocaleString()} ft</span>
              </div>
              <input
                type="range"
                min={0}
                max={40000}
                step={1000}
                value={altitudeFt}
                onChange={(e) => setAltitudeFt(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-700">Bypass Ratio (BPR)</span>
                <span className="font-mono-num text-sky-700">{bpr.toFixed(1)} : 1</span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={bpr}
                onChange={(e) => setBpr(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-slate-700">Pressure Ratio (OPR)</span>
                <span className="font-mono-num text-sky-700">{opr} : 1</span>
              </div>
              <input
                type="range"
                min={15}
                max={45}
                value={opr}
                onChange={(e) => setOpr(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
            </div>
          </div>

          {/* Live Telemetry Readouts */}
          <div className="lg:col-span-5 bg-[#0B192C] text-white rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] text-slate-400">Net Thrust</div>
                <div className="text-lg font-mono-num font-semibold text-sky-300">
                  {engineTelemetry.thrustKn} kN
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">EGT</div>
                <div
                  className={`text-lg font-mono-num font-semibold ${
                    engineTelemetry.egtC > 925 ? 'text-amber-400' : 'text-emerald-300'
                  }`}
                >
                  {engineTelemetry.egtC} °C
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">TSFC (Fuel)</div>
                <div className="text-base font-mono-num font-semibold">
                  {engineTelemetry.tsfc}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Air Density</div>
                <div className="text-base font-mono-num font-semibold">
                  {engineTelemetry.densityPct}%
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-400 rounded-full transition-all duration-150"
                  style={{ width: `${engineTelemetry.thrustBarPct}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-300">{engineTelemetry.tip}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Progress & Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900">Subject Mastery</h2>
            <span className="text-xs font-mono-num text-sky-700 font-medium">
              {chapterCompletionPct}% Chapters
            </span>
          </div>
          <div className="h-56">
            {topicMetrics.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topicMetrics}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="topic" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip />
                  <Bar dataKey="combinedAccuracy" fill="#0284C7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Complete a quiz to chart subject accuracy.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900">
              Quiz Trend ({stats.avgQuizScore}% avg)
            </h2>
            <button
              onClick={() => onNavigate('leaderboard')}
              className="text-xs font-medium text-sky-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              Leaderboard
            </button>
          </div>
          <div className="h-56">
            {quizTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={quizTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#0284C7"
                    fill="#E0F2FE"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyActivityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="m" />
                  <Tooltip />
                  <Bar dataKey="minutes" fill="#0F172A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Pending Assessments & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Next Quizzes</h2>
            <button
              onClick={() => onNavigate('quiz-centre')}
              className="text-xs font-medium text-sky-700 hover:underline cursor-pointer"
            >
              All Quizzes
            </button>
          </div>
          <div className="space-y-2">
            {(pendingQuizzes.length > 0 ? pendingQuizzes : quizzes).slice(0, 3).map((q) => (
              <div
                key={q.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">{q.title}</div>
                  <div className="text-xs text-slate-500">
                    {q.difficulty} · {q.timeLimitMin} min
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('quiz-centre')}
                  className="px-3 py-1.5 text-xs font-medium bg-[#0B192C] text-white rounded-lg hover:bg-slate-800 shrink-0 cursor-pointer"
                >
                  Start
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {profile.learningHours} hrs
            </span>
          </div>
          <div className="space-y-2">
            {quizAttempts.slice(0, 2).map((qa) => (
              <div
                key={qa.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">{qa.quizTitle}</div>
                  <div className="text-xs text-slate-500">
                    {qa.score}/{qa.totalMarks} ({qa.percentage}%)
                  </div>
                </div>
                <Target className="w-4 h-4 text-sky-600 shrink-0" />
              </div>
            ))}
            {inspectionReports.slice(0, 2).map((rep) => (
              <div
                key={rep.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">
                    Inspection: {rep.engineModel}
                  </div>
                  <div className="text-xs text-slate-500">
                    {rep.marksAwarded}% · {rep.overallAssessment}
                  </div>
                </div>
                <SearchCheck className="w-4 h-4 text-amber-600 shrink-0" />
              </div>
            ))}
            {quizAttempts.length === 0 && inspectionReports.length === 0 && (
              <div className="text-xs text-slate-500 py-4 text-center">
                No recent quiz or inspection logs yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
