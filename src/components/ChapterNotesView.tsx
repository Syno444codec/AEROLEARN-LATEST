import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Bookmark,
  Building2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  GraduationCap,
  Highlighter,
  Layers,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import {
  Chapter,
  QuizAttempt,
  QuizQuestion,
  QuizSet,
  UserProfile,
} from '../types/aerolearn';
import { LEARNING_CATEGORIES } from '../data/curriculum';
import {
  CHAPTER_REVISION_QUIZZES,
  INSTITUTION_CURRICULUM_TRACKS,
  getInstitutionTrackForProfile,
} from '../data/institutionCurricula';
import { gradeQuizQuestion } from '../lib/quizGrading';
import { InteractiveQuestionCard } from './quizzes/InteractiveQuestionCard';
import { useFeedback } from '../lib/feedbackSystem';

interface ChapterNotesViewProps {
  chapters: Chapter[];
  activeChapterId: string;
  onSelectChapter: (id: string) => void;
  completedChapters: string[];
  bookmarkedNotes: string[];
  onToggleComplete: (chapterId: string) => void;
  onToggleBookmark: (chapterId: string) => void;
  profile?: UserProfile;
  onRecordQuizAttempt?: (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>) => void;
}

function buildFallbackRevisionQuiz(chapter: Chapter): QuizSet {
  const questions: QuizQuestion[] = [];

  if (chapter.definitions.length >= 2) {
    questions.push({
      id: `${chapter.id}-fb-match`,
      format: 'Matching',
      topic: chapter.category,
      prompt: `Match the key terminology from ${chapter.number} (${chapter.title}) to its technical definition.`,
      matchingPairs: chapter.definitions.slice(0, 4).map((d) => ({
        left: d.term,
        right: d.definition,
      })),
      correctAnswer: 'Matched terminology',
      explanation: `These core definitions underpin ${chapter.title}.`,
      marks: 15,
    });
  }

  if (chapter.subchapters.length > 0) {
    const firstSub = chapter.subchapters[0];
    questions.push({
      id: `${chapter.id}-fb-tf`,
      format: 'True/False',
      topic: chapter.category,
      prompt: `Based on ${chapter.number}, "${firstSub.workingPrinciple}" accurately reflects the subsystem operating principle.`,
      options: ['True', 'False'],
      correctAnswer: 'True',
      explanation: firstSub.workingPrinciple,
      marks: 10,
    });

    if (firstSub.keyComponents.length >= 3) {
      questions.push({
        id: `${chapter.id}-fb-mcq`,
        format: 'Component Identification',
        topic: chapter.category,
        image: chapter.diagramImage,
        imageAttribution: chapter.diagramAttribution,
        prompt: `Which component group belongs directly to ${firstSub.title}?`,
        options: [
          firstSub.keyComponents.slice(0, 3).join(' · '),
          'Cabin Potable Water Pressurization Manifold',
          'Galley Induction Oven Thermostat',
          'Cargo Roller Ball Mat Actuator',
        ],
        correctAnswer: firstSub.keyComponents.slice(0, 3).join(' · '),
        explanation: firstSub.explanation,
        marks: 10,
      });
    }
  }

  if (chapter.definitions[0]) {
    questions.push({
      id: `${chapter.id}-fb-short`,
      format: 'Short Answer',
      topic: chapter.category,
      prompt: `Which engineering term is defined as: "${chapter.definitions[0].definition}"`,
      correctAnswer: chapter.definitions[0].term,
      acceptableAnswers: [
        chapter.definitions[0].term,
        chapter.definitions[0].term.split('(')[0].trim(),
      ],
      explanation: `${chapter.definitions[0].term}: ${chapter.definitions[0].definition}`,
      marks: 10,
    });
  }

  return {
    id: `rev-${chapter.id}`,
    title: `${chapter.number} Chapter Revision Check`,
    category: chapter.category,
    difficulty: 'Intermediate',
    timeLimitMin: 10,
    questions,
  };
}

export const ChapterNotesView: React.FC<ChapterNotesViewProps> = ({
  chapters,
  activeChapterId,
  onSelectChapter,
  completedChapters,
  bookmarkedNotes,
  onToggleComplete,
  onToggleBookmark,
  profile,
  onRecordQuizAttempt,
}) => {
  const { playSound } = useFeedback();
  const defaultTrack = useMemo(
    () => getInstitutionTrackForProfile(profile?.institutionId || profile?.university),
    [profile?.institutionId, profile?.university]
  );

  const [selectedTrackId, setSelectedTrackId] = useState<string>(defaultTrack.trackId);
  const [selectedCampus, setSelectedCampus] = useState<string>('ALL');
  const [selectedSemester, setSelectedSemester] = useState<string>('ALL');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('ALL');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [highlightMode, setHighlightMode] = useState(false);
  const [noteTab, setNoteTab] = useState<
    'subchapters' | 'overview' | 'summary' | 'revision-quiz'
  >('subchapters');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({
    [activeChapterId]: true,
  });

  // Chapter Revision Quiz Engine State
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizStartEpoch, setQuizStartEpoch] = useState<number>(Date.now());
  const [quizResult, setQuizResult] = useState<{
    score: number;
    totalMarks: number;
    correctCount: number;
    percentage: number;
    weakTopics: string[];
  } | null>(null);

  useEffect(() => {
    setSelectedTrackId(defaultTrack.trackId);
    setSelectedCampus('ALL');
    setSelectedSemester('ALL');
    setSelectedSubjectId('ALL');
  }, [defaultTrack.trackId]);

  const activeTrack = useMemo(
    () =>
      INSTITUTION_CURRICULUM_TRACKS.find((t) => t.trackId === selectedTrackId) ||
      INSTITUTION_CURRICULUM_TRACKS[0],
    [selectedTrackId]
  );

  const scopedSubjects = useMemo(() => {
    return activeTrack.subjects.filter((subj) => {
      if (selectedSemester !== 'ALL' && String(subj.semesterNumber) !== selectedSemester) {
        return false;
      }
      if (selectedCampus !== 'ALL' && !subj.campusScope.toLowerCase().includes(selectedCampus.toLowerCase().split(',')[0])) {
        // Campus filter shows All-campus subjects + matching campus subjects cleanly
        return subj.campusScope.toLowerCase().includes('all') || subj.campusScope.includes('/');
      }
      return true;
    });
  }, [activeTrack, selectedSemester, selectedCampus]);

  const activeSubjectFilterObj = useMemo(
    () => scopedSubjects.find((s) => s.subjectId === selectedSubjectId) || null,
    [scopedSubjects, selectedSubjectId]
  );

  const allowedTrackChapterIds = useMemo(() => {
    if (activeSubjectFilterObj) {
      return new Set(activeSubjectFilterObj.chapterIds);
    }
    if (selectedSemester !== 'ALL') {
      return new Set(scopedSubjects.flatMap((s) => s.chapterIds));
    }
    return null;
  }, [activeSubjectFilterObj, selectedSemester, scopedSubjects]);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chapters.filter((ch) => {
      if (allowedTrackChapterIds && !allowedTrackChapterIds.has(ch.id) && !ch.isCustom) {
        return false;
      }
      const catMatch = categoryFilter === 'All' || ch.category === categoryFilter;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.category.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        (ch.subjectLabel || '').toLowerCase().includes(q) ||
        ch.subchapters.some(
          (s) =>
            s.title.toLowerCase().includes(q) || s.explanation.toLowerCase().includes(q)
        )
      );
    });
  }, [chapters, allowedTrackChapterIds, searchQuery, categoryFilter]);

  const activeChapter = useMemo(
    () =>
      filteredChapters.find((c) => c.id === activeChapterId) ||
      chapters.find((c) => c.id === activeChapterId) ||
      filteredChapters[0] ||
      chapters[0],
    [chapters, activeChapterId, filteredChapters]
  );

  // Reset revision quiz cleanly when switching chapters
  useEffect(() => {
    setQuizStarted(false);
    setQuizAnswers({});
    setQuizResult(null);
  }, [activeChapter.id]);

  const activeRevisionQuiz = useMemo(
    () =>
      CHAPTER_REVISION_QUIZZES[activeChapter.id] ||
      buildFallbackRevisionQuiz(activeChapter),
    [activeChapter]
  );

  const matchingSubjectContext = useMemo(() => {
    return (
      activeTrack.subjects.find((s) => s.chapterIds.includes(activeChapter.id)) ||
      null
    );
  }, [activeTrack, activeChapter.id]);

  const isCompleted = completedChapters.includes(activeChapter.id);
  const isBookmarked = bookmarkedNotes.includes(activeChapter.id);

  const toggleExpand = (id: string) => {
    playSound('click');
    setExpandedChapters((prev) => ({ ...prev, [id]: !prev[id] }));
    onSelectChapter(id);
  };

  const handleStartChapterQuiz = () => {
    playSound('nav');
    setQuizStarted(true);
    setQuizAnswers({});
    setQuizResult(null);
    setQuizStartEpoch(Date.now());
  };

  const handleSubmitChapterQuiz = () => {
    let score = 0;
    let totalMarks = 0;
    let correctCount = 0;
    const weakSet = new Set<string>();

    activeRevisionQuiz.questions.forEach((q) => {
      const res = gradeQuizQuestion(q, quizAnswers[q.id]);
      totalMarks += res.maxMarks;
      score += res.earnedMarks;
      if (res.isCorrect) {
        correctCount += 1;
      } else {
        weakSet.add(q.topic);
      }
    });

    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const timeTakenSec = Math.max(
      15,
      Math.round((Date.now() - quizStartEpoch) / 1000)
    );
    const weakTopics = Array.from(weakSet);

    if (percentage >= 70) {
      playSound('xp');
    } else if (percentage >= 50) {
      playSound('correct');
    } else {
      playSound('incorrect');
    }

    setQuizResult({
      score,
      totalMarks,
      correctCount,
      percentage,
      weakTopics,
    });

    onRecordQuizAttempt?.({
      quizId: activeRevisionQuiz.id,
      quizTitle: activeRevisionQuiz.title,
      category: activeRevisionQuiz.category,
      difficulty: activeRevisionQuiz.difficulty,
      score,
      totalMarks,
      percentage,
      timeTakenSec,
      weakTopics,
    });
  };

  const handleDownloadStudyPack = () => {
    playSound('click');
    const lines = [
      `AEROLEARN — Aircraft Engineering Academy`,
      `Track: ${activeTrack.institutionLabel}`,
      matchingSubjectContext
        ? `Semester ${matchingSubjectContext.semesterNumber} · ${matchingSubjectContext.subjectLabel}`
        : `Category: ${activeChapter.category}`,
      `${activeChapter.number}: ${activeChapter.title}`,
      `Basis Note: ${activeChapter.syllabusBasisNote || activeTrack.syllabusBasisNote}`,
      `--------------------------------------------------`,
      `LEARNING OBJECTIVES:`,
      ...activeChapter.objectives.map((o, i) => `${i + 1}. ${o}`),
      ``,
      `KEY DEFINITIONS:`,
      ...activeChapter.definitions.map((d) => `- ${d.term}: ${d.definition}`),
      ``,
      ...activeChapter.subchapters.flatMap((s) => [
        `## ${s.title}`,
        s.explanation,
        `Working Principle: ${s.workingPrinciple}`,
        s.formula ? `Formula: ${s.formula}` : '',
        `Maintenance Note: ${s.maintenanceNotes}`,
        ``,
      ]),
      `SUMMARY:`,
      activeChapter.summary,
      ``,
      `REVISION QUESTIONS:`,
      ...activeChapter.revisionQuestions.map((q, i) => `${i + 1}. ${q}`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeChapter.id}-${activeTrack.trackId}-notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-700">
            <GraduationCap className="w-3.5 h-3.5 text-cyan-600" />
            Institution-Scoped Curriculum &amp; Study Guides
          </div>
          <h1 className="text-2xl font-display font-semibold text-slate-900 tracking-tight mt-0.5">
            Chapter Notes
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Structured notes organized by Institution, Campus, Semester, Subject &amp; Chapter with integrated 10-format revision quizzes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            onClick={() => {
              playSound('click');
              setHighlightMode((h) => !h);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              highlightMode
                ? 'bg-amber-100 border-amber-400 text-amber-950'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Highlighter className="w-3.5 h-3.5" />
            {highlightMode ? 'Highlighted' : 'Highlight'}
          </button>
          <button
            onClick={handleDownloadStudyPack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Notes
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#0B192C] text-white hover:bg-[#13294B] cursor-pointer"
          >
            Print PDF
          </button>
        </div>
      </div>

      {/* Institution / Campus / Semester / Subject Hierarchy Bar */}
      <div className="aero-navy-shell text-white rounded-2xl p-4 sm:p-5 space-y-3 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-cyan-300 font-semibold mb-1">
              Institution Track
            </label>
            <select
              value={selectedTrackId}
              onChange={(e) => {
                playSound('click');
                setSelectedTrackId(e.target.value);
                setSelectedCampus('ALL');
                setSelectedSemester('ALL');
                setSelectedSubjectId('ALL');
              }}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-900/90 border border-white/15 text-white focus:outline-none focus:border-cyan-400"
            >
              {INSTITUTION_CURRICULUM_TRACKS.map((t) => (
                <option key={t.trackId} value={t.trackId}>
                  {t.institutionLabel}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-cyan-300 font-semibold mb-1">
              Campus
            </label>
            <select
              value={selectedCampus}
              onChange={(e) => {
                playSound('click');
                setSelectedCampus(e.target.value);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-900/90 border border-white/15 text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="ALL">All Campuses ({activeTrack.campuses.length})</option>
              {activeTrack.campuses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-cyan-300 font-semibold mb-1">
              Semester
            </label>
            <select
              value={selectedSemester}
              onChange={(e) => {
                playSound('click');
                setSelectedSemester(e.target.value);
                setSelectedSubjectId('ALL');
              }}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-900/90 border border-white/15 text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="ALL">All Semesters (1–{activeTrack.totalSemesters})</option>
              {Array.from(new Set(activeTrack.subjects.map((s) => s.semesterNumber)))
                .sort((a, b) => a - b)
                .map((sem) => (
                  <option key={sem} value={String(sem)}>
                    Semester {sem}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-cyan-300 font-semibold mb-1">
              Subject Module
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => {
                playSound('click');
                setSelectedSubjectId(e.target.value);
              }}
              className="w-full px-3 py-2 text-xs rounded-lg bg-slate-900/90 border border-white/15 text-white focus:outline-none focus:border-cyan-400"
            >
              <option value="ALL">All Subjects in Track ({scopedSubjects.length})</option>
              {scopedSubjects.map((s) => (
                <option key={s.subjectId} value={s.subjectId}>
                  Sem {s.semesterNumber}: {s.subjectLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10 text-[11px] text-slate-300">
          <span className="flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <strong className="text-white">{activeTrack.programmeTitle}</strong>
          </span>
          <span className="text-cyan-200/90">{activeTrack.syllabusBasisNote}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Navigation Sidebar */}
        <div className="lg:col-span-4 aero-surface-card rounded-2xl p-4 space-y-3 no-print">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics, chapters, formulas..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
          >
            <option value="All">All Engineering Categories</option>
            {LEARNING_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="space-y-1.5 max-h-[560px] overflow-y-auto pr-1">
            {filteredChapters.length === 0 ? (
              <div className="text-xs text-slate-500 py-6 text-center">
                No chapters matched this semester/subject filter. Reset filters above to view all track modules.
              </div>
            ) : (
              filteredChapters.map((ch) => {
                const expanded = !!expandedChapters[ch.id];
                const isActive = ch.id === activeChapter.id;
                const done = completedChapters.includes(ch.id);
                const subjMeta = activeTrack.subjects.find((s) =>
                  s.chapterIds.includes(ch.id)
                );
                return (
                  <div
                    key={ch.id}
                    className={`rounded-xl border transition-colors ${
                      isActive
                        ? 'border-sky-500 bg-sky-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      onClick={() => toggleExpand(ch.id)}
                      className="w-full text-left px-3 py-2.5 flex items-start justify-between gap-2 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-sky-700">
                          {ch.number}
                          {subjMeta ? ` · Sem ${subjMeta.semesterNumber}` : ''} ·{' '}
                          <span className="text-slate-500">{ch.category}</span>
                        </div>
                        <div className="text-xs font-semibold text-slate-900 mt-0.5 leading-snug">
                          {ch.title}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 pt-0.5">
                        {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        {expanded ? (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Tabbed Reading & Revision Quiz Surface */}
        <article className="lg:col-span-8 aero-surface-card rounded-2xl p-5 lg:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                <span className="text-sky-700 font-semibold">{activeChapter.number}</span>
                {matchingSubjectContext && (
                  <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-800 text-[11px]">
                    Sem {matchingSubjectContext.semesterNumber} ·{' '}
                    {matchingSubjectContext.subjectLabel}
                  </span>
                )}
                <span>
                  {activeChapter.category} · {activeChapter.estimatedMinutes} min
                </span>
              </div>
              <h2 className="text-xl lg:text-2xl font-display font-semibold text-slate-900 mt-1.5">
                {activeChapter.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0 no-print">
              <button
                onClick={() => {
                  playSound('click');
                  onToggleBookmark(activeChapter.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                  isBookmarked
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                {isBookmarked ? 'Saved' : 'Save'}
              </button>

              <button
                onClick={() => {
                  playSound(isCompleted ? 'click' : 'xp');
                  onToggleComplete(activeChapter.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  isCompleted
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'aero-btn-primary text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isCompleted ? 'Completed' : 'Complete (+120 XP)'}
              </button>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-sky-700 shrink-0" />
            <span>
              {activeChapter.syllabusBasisNote
                ? `${activeChapter.syllabusBasisNote} · Always verify real aircraft work against approved AMM.`
                : activeChapter.verifiedAgainstSyllabus
                ? 'Educational theory & institutional study guide · Verify physical aircraft work with approved AMM and CAAM requirements.'
                : 'Course draft · Verify tolerances against approved AMM.'}
            </span>
          </div>

          {/* Section Tabs */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit no-print">
            <button
              type="button"
              onClick={() => setNoteTab('subchapters')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                noteTab === 'subchapters'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Core Notes ({activeChapter.subchapters.length})
            </button>
            <button
              type="button"
              onClick={() => setNoteTab('overview')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                noteTab === 'overview'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Goals &amp; Photos ({activeChapter.definitions.length})
            </button>
            <button
              type="button"
              onClick={() => setNoteTab('summary')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                noteTab === 'summary'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Summary
            </button>
            <button
              type="button"
              onClick={() => setNoteTab('revision-quiz')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${
                noteTab === 'revision-quiz'
                  ? 'bg-[#0B192C] text-cyan-300 shadow-xs'
                  : 'text-sky-700 hover:bg-sky-50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Revision Quiz ({activeRevisionQuiz.questions.length})
            </button>
          </div>

          {noteTab === 'overview' && (
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">Learning Objectives</h3>
                <ul className="space-y-1.5">
                  {activeChapter.objectives.map((obj, idx) => (
                    <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                      <span className="font-mono-num text-sky-700 font-semibold">
                        0{idx + 1}.
                      </span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {activeChapter.diagramImage && (
                <figure className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <img
                    src={activeChapter.diagramImage}
                    alt={activeChapter.diagramCaption || activeChapter.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-80 object-cover"
                  />
                  {(activeChapter.diagramCaption || activeChapter.diagramAttribution) && (
                    <figcaption className="px-4 py-2 text-[11px] text-slate-600 border-t border-slate-200 space-y-0.5">
                      {activeChapter.diagramCaption && (
                        <div className="font-medium text-slate-800">
                          {activeChapter.diagramCaption}
                        </div>
                      )}
                      {activeChapter.diagramAttribution && (
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <Camera className="w-3 h-3 shrink-0" />
                          <span>{activeChapter.diagramAttribution}</span>
                        </div>
                      )}
                    </figcaption>
                  )}
                </figure>
              )}

              {activeChapter.definitions.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeChapter.definitions.map((def) => (
                    <div
                      key={def.term}
                      className={`p-3 rounded-xl border border-slate-200 ${
                        highlightMode
                          ? 'bg-amber-50/70 border-amber-200'
                          : 'bg-slate-50/60'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900">{def.term}</div>
                      <p className="text-xs text-slate-600 mt-1">{def.definition}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {noteTab === 'subchapters' && (
            <div className="space-y-4">
              {activeChapter.diagramImage && (
                <figure className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <img
                    src={activeChapter.diagramImage}
                    alt={activeChapter.diagramCaption || activeChapter.title}
                    referrerPolicy="no-referrer"
                    className="w-full max-h-60 object-cover"
                  />
                  {activeChapter.diagramAttribution && (
                    <figcaption className="px-3.5 py-1.5 text-[11px] text-slate-500 border-t border-slate-200 flex items-center gap-1.5">
                      <Camera className="w-3 h-3 shrink-0" />
                      <span>{activeChapter.diagramAttribution}</span>
                    </figcaption>
                  )}
                </figure>
              )}

              {activeChapter.subchapters.map((sub) => (
                <section
                  id={sub.id}
                  key={sub.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2.5"
                >
                  <h3 className="text-base font-display font-semibold text-slate-900">
                    {sub.title}
                  </h3>
                  <p
                    className={`text-xs leading-relaxed ${
                      highlightMode
                        ? 'bg-amber-50 p-2.5 rounded-lg border border-amber-200 text-slate-900'
                        : 'text-slate-700'
                    }`}
                  >
                    {sub.explanation}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-white border border-slate-200">
                      <div className="font-semibold text-slate-900 mb-1">
                        Working Principle
                      </div>
                      <p className="text-slate-600">{sub.workingPrinciple}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-white border border-slate-200">
                      <div className="font-semibold text-slate-900 mb-1">
                        Key Components
                      </div>
                      <p className="text-slate-600">{sub.keyComponents.join(' · ')}</p>
                    </div>
                  </div>

                  {sub.formula && (
                    <div className="p-3 rounded-lg bg-[#0B192C] text-cyan-200 font-mono-num text-xs">
                      {sub.formula}
                    </div>
                  )}

                  <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-amber-950">
                    <span className="font-semibold">Maintenance Check Note:</span>{' '}
                    {sub.maintenanceNotes}
                  </div>
                </section>
              ))}
            </div>
          )}

          {noteTab === 'summary' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-200">
                <h3 className="text-xs font-semibold text-sky-900 mb-1">Chapter Takeaway</h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {activeChapter.summary}
                </p>
              </div>

              {activeChapter.revisionQuestions.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-sky-600" />
                    Self-Check Discussion Prompts
                  </div>
                  <ul className="space-y-1.5">
                    {activeChapter.revisionQuestions.map((rq, i) => (
                      <li key={i} className="text-xs text-slate-700">
                        {i + 1}. {rq}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-4 rounded-xl bg-[#0B192C] text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-cyan-300">
                    Ready to test retention?
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Launch the interactive end-of-chapter revision quiz directly below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNoteTab('revision-quiz');
                    handleStartChapterQuiz();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 cursor-pointer shrink-0"
                >
                  <Play className="w-3.5 h-3.5" />
                  Launch Chapter Quiz
                </button>
              </div>
            </div>
          )}

          {noteTab === 'revision-quiz' && (
            <div className="space-y-4">
              {!quizStarted ? (
                <div className="p-6 rounded-2xl bg-[#0B192C] text-white space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[11px] uppercase tracking-wider font-semibold text-cyan-300">
                        Interactive Chapter Revision Quiz
                      </div>
                      <h3 className="text-lg font-display font-semibold mt-1">
                        {activeRevisionQuiz.title}
                      </h3>
                      <p className="text-xs text-slate-300 mt-1">
                        Includes multi-format engineering assessments (MCQ, Matching, Sequence &amp; Ordering, Image/Component ID, Troubleshooting, Short Answer). Results sync directly to My Progress &amp; XP.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartChapterQuiz}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    Start Revision Quiz ({activeRevisionQuiz.questions.length} Questions)
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {quizResult && (
                    <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Award className="w-7 h-7 text-amber-500 shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-slate-900">
                            Chapter Revision Score: {quizResult.percentage}% ({quizResult.score}/
                            {quizResult.totalMarks} marks)
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {quizResult.correctCount}/{activeRevisionQuiz.questions.length}{' '}
                            questions verified · Synced with Progress Analytics.
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleStartChapterQuiz}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Retake Revision Quiz
                      </button>
                    </div>
                  )}

                  {activeRevisionQuiz.questions.map((q, idx) => (
                    <InteractiveQuestionCard
                      key={q.id}
                      question={q}
                      index={idx}
                      answerValue={quizAnswers[q.id]}
                      onChangeAnswer={(qId, nextVal) =>
                        setQuizAnswers((prev) => ({ ...prev, [qId]: nextVal }))
                      }
                      isSubmitted={!!quizResult}
                    />
                  ))}

                  {!quizResult && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleSubmitChapterQuiz}
                        className="aero-btn-primary px-5 py-2.5 text-xs font-semibold text-white rounded-xl cursor-pointer"
                      >
                        Grade Chapter Revision Quiz
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </article>
      </div>
    </div>
  );
};
