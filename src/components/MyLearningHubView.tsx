import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Layers,
  Sparkles,
  Target,
  ArrowRight,
  Compass,
} from 'lucide-react';
import {
  Chapter,
  ForumPost,
  PlannerTask,
  ProblemAttempt,
  QuizAttempt,
  QuizSet,
  UserProfile,
} from '../types/aerolearn';
import { computeTopicMetrics, computeUserStats } from '../lib/analytics';
import { QuizCentreView } from './QuizCentreView';
import { WeaknessAnalysisView } from './WeaknessAnalysisView';
import { StudyToolsView } from './StudyToolsView';
import { useFeedback } from '../lib/feedbackSystem';

export type MyLearningTabId =
  | 'overview'
  | 'quiz-centre'
  | 'weakness-analysis'
  | 'study-planner'
  | 'flashcards-glossary';

interface MyLearningHubViewProps {
  initialTab?: MyLearningTabId;
  profile: UserProfile;
  chapters: Chapter[];
  quizzes: QuizSet[];
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  plannerTasks: PlannerTask[];
  forumPosts: ForumPost[];
  isDemoMode: boolean;
  onGetAuthToken: () => Promise<string | null>;
  onOpenChapter: (chapterId: string) => void;
  onOpenProblems: (category?: string) => void;
  onRecordQuizAttempt: (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>) => void;
  onAwardRemedialXp: (exerciseTitle: string) => void;
  onAddTask: (task: Omit<PlannerTask, 'id' | 'userId' | 'createdAt'>) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddForumPost: (post: Omit<ForumPost, 'id' | 'authorId' | 'authorName' | 'authorRole' | 'createdAt'>) => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
}

export const MyLearningHubView: React.FC<MyLearningHubViewProps> = ({
  initialTab = 'overview',
  profile,
  chapters,
  quizzes,
  quizAttempts,
  problemAttempts,
  plannerTasks,
  forumPosts,
  isDemoMode,
  onGetAuthToken,
  onOpenChapter,
  onOpenProblems,
  onRecordQuizAttempt,
  onAwardRemedialXp,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddForumPost,
  onUpdateProfile,
}) => {
  const { playSound } = useFeedback();
  const [activeTab, setActiveTab] = useState<MyLearningTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const stats = useMemo(
    () =>
      computeUserStats(
        quizAttempts,
        problemAttempts,
        [],
        profile.completedChapters,
        profile.streakDays
      ),
    [quizAttempts, problemAttempts, profile.completedChapters, profile.streakDays]
  );

  const topicMetrics = useMemo(
    () => computeTopicMetrics(quizAttempts, problemAttempts),
    [quizAttempts, problemAttempts]
  );

  const completedQuizIds = new Set(quizAttempts.map((q) => q.quizId));
  const pendingQuizzes = quizzes.filter((q) => !completedQuizIds.has(q.id));
  const pendingTasks = plannerTasks.filter((t) => !t.completed);
  const nextChapter =
    chapters.find((c) => !profile.completedChapters.includes(c.id)) || chapters[0];
  const chapterCompletionPct = Math.round(
    (profile.completedChapters.length / Math.max(chapters.length, 1)) * 100
  );

  const tabs: { id: MyLearningTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Learning Pathway', icon: <Target className="w-3.5 h-3.5" /> },
    {
      id: 'quiz-centre',
      label: `Quiz Centre (${quizzes.length})`,
      icon: <ClipboardCheck className="w-3.5 h-3.5" />,
    },
    { id: 'weakness-analysis', label: 'Weakness AI', icon: <Sparkles className="w-3.5 h-3.5" /> },
    {
      id: 'study-planner',
      label: `Study Planner (${pendingTasks.length})`,
      icon: <Calendar className="w-3.5 h-3.5" />,
    },
    {
      id: 'flashcards-glossary',
      label: 'Flashcards & Glossary',
      icon: <Layers className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Aerospace Sub-Navigation Banner */}
      <div className="aero-hero-panel text-white rounded-2xl p-5 border border-cyan-500/20 shadow-lg relative overflow-hidden">
        <div className="absolute inset-0 aero-grid-overlay pointer-events-none opacity-45" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
              <Compass className="w-3.5 h-3.5" />
              My Learning Hub · {profile.university.split('—')[0].trim()}
            </div>
            <h1 className="text-xl sm:text-2xl font-display font-bold text-[#F0F7FF] mt-1">
              {profile.course} ({profile.semester})
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              Structured coursework assessments, AI weakness diagnostics, active-recall flashcards, and personal study scheduling.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 bg-[#060D1A]/65 p-1.5 rounded-2xl border border-white/10">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playSound('nav');
                    setActiveTab(tab.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-cyan-500/20'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Roadmap KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="aero-surface-card rounded-2xl p-4">
              <div className="text-xs font-medium text-slate-500">Syllabus Modules</div>
              <div className="text-2xl font-display font-bold text-[#091529] mt-1 font-mono-num">
                {profile.completedChapters.length}/{chapters.length}
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full"
                  style={{ width: `${chapterCompletionPct}%` }}
                />
              </div>
            </div>

            <div className="aero-surface-card rounded-2xl p-4">
              <div className="text-xs font-medium text-slate-500">Quizzes Completed</div>
              <div className="text-2xl font-display font-bold text-blue-700 mt-1 font-mono-num">
                {stats.quizzesCompleted}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {pendingQuizzes.length} assessments remaining
              </div>
            </div>

            <div className="aero-surface-card rounded-2xl p-4">
              <div className="text-xs font-medium text-slate-500">Average Quiz Score</div>
              <div className="text-2xl font-display font-bold text-cyan-700 mt-1 font-mono-num">
                {stats.avgQuizScore}%
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Target benchmark: ≥ 75%
              </div>
            </div>

            <div className="aero-surface-card rounded-2xl p-4">
              <div className="text-xs font-medium text-slate-500">Open Study Tasks</div>
              <div className="text-2xl font-display font-bold text-[#091529] mt-1 font-mono-num">
                {pendingTasks.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Scheduled revision blocks
              </div>
            </div>
          </div>

          {/* Recommended Next Action Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 aero-surface-card rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-display font-semibold text-[#091529]">
                  Recommended Study Sequence
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenChapter(nextChapter.id)}
                  className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Open Chapter Notes <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2.5">
                {chapters.slice(0, 5).map((ch) => {
                  const done = profile.completedChapters.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        playSound('click');
                        onOpenChapter(ch.id);
                      }}
                      className="w-full text-left p-3.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                            done
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <BookOpen className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {ch.number}: {ch.title}
                          </div>
                          <div className="text-xs text-slate-500">
                            {ch.category} · {ch.estimatedMinutes} min
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg shrink-0 ${
                          done
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-sky-50 text-sky-700 border border-sky-200'
                        }`}
                      >
                        {done ? 'Completed' : 'Study'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="aero-surface-card rounded-2xl p-5 space-y-3">
                <h2 className="text-base font-display font-semibold text-[#091529]">
                  Quick Assessment Launch
                </h2>
                <p className="text-xs text-slate-600">
                  Launch a module quiz or inspect AI weakness diagnostics based on your attempt history.
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSound('nav');
                      setActiveTab('quiz-centre');
                    }}
                    className="w-full py-2.5 px-4 aero-btn-primary rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <ClipboardCheck className="w-4 h-4" />
                      Open Quiz &amp; Exam Centre
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('nav');
                      setActiveTab('weakness-analysis');
                    }}
                    className="w-full py-2.5 px-4 bg-[#0B192C] hover:bg-[#112542] text-cyan-200 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      Run AI Weakness Diagnostic
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSound('nav');
                      setActiveTab('flashcards-glossary');
                    }}
                    className="w-full py-2.5 px-4 bg-white border border-slate-200 hover:border-blue-400 text-slate-800 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-600" />
                      Practice Flashcards &amp; Glossary
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {topicMetrics.length > 0 && (
                <div className="aero-surface-card rounded-2xl p-5 space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                    Priority Focus Areas
                  </div>
                  {topicMetrics.slice(0, 3).map((tm) => (
                    <div
                      key={tm.topic}
                      className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-white border border-slate-200"
                    >
                      <span className="font-medium text-slate-800 truncate">{tm.topic}</span>
                      <span
                        className={`font-mono-num font-semibold ${
                          tm.combinedAccuracy >= 75
                            ? 'text-emerald-700'
                            : tm.combinedAccuracy >= 55
                              ? 'text-amber-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {tm.combinedAccuracy}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'quiz-centre' && (
        <QuizCentreView
          quizzes={quizzes}
          quizAttempts={quizAttempts}
          onRecordQuizAttempt={onRecordQuizAttempt}
          onOpenWeaknessAnalysis={() => setActiveTab('weakness-analysis')}
        />
      )}

      {activeTab === 'weakness-analysis' && (
        <WeaknessAnalysisView
          studentName={profile.fullName}
          quizAttempts={quizAttempts}
          problemAttempts={problemAttempts}
          chapters={chapters}
          isDemoMode={isDemoMode}
          onGetAuthToken={onGetAuthToken}
          onOpenChapter={onOpenChapter}
          onOpenProblems={onOpenProblems}
          onOpenQuizzes={() => setActiveTab('quiz-centre')}
          onAwardRemedialXp={onAwardRemedialXp}
        />
      )}

      {(activeTab === 'study-planner' || activeTab === 'flashcards-glossary') && (
        <StudyToolsView
          mode={activeTab}
          profile={profile}
          plannerTasks={plannerTasks}
          forumPosts={forumPosts}
          onAddTask={onAddTask}
          onToggleTask={onToggleTask}
          onDeleteTask={onDeleteTask}
          onAddForumPost={onAddForumPost}
          onUpdateProfile={onUpdateProfile}
        />
      )}
    </div>
  );
};
