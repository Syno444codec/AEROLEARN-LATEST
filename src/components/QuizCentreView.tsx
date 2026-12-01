import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Clock,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { QuizAttempt, QuizQuestion, QuizSet } from '../types/aerolearn';
import { gradeQuizQuestion } from '../lib/quizGrading';
import { InteractiveQuestionCard } from './quizzes/InteractiveQuestionCard';
import { useFeedback } from '../lib/feedbackSystem';

interface QuizCentreViewProps {
  quizzes: QuizSet[];
  quizAttempts: QuizAttempt[];
  onRecordQuizAttempt: (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>) => void;
  onOpenWeaknessAnalysis: () => void;
}

export const QuizCentreView: React.FC<QuizCentreViewProps> = ({
  quizzes,
  quizAttempts,
  onRecordQuizAttempt,
  onOpenWeaknessAnalysis,
}) => {
  const { playSound } = useFeedback();
  const [activeQuiz, setActiveQuiz] = useState<QuizSet | null>(null);
  const [questionsOrder, setQuestionsOrder] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [submittedResult, setSubmittedResult] = useState<{
    score: number;
    totalMarks: number;
    correctCount: number;
    incorrectCount: number;
    percentage: number;
    timeTakenSec: number;
    weakTopics: string[];
  } | null>(null);
  const [randomizeOrder, setRandomizeOrder] = useState(true);

  const startQuiz = (quiz: QuizSet) => {
    const list = [...quiz.questions];
    if (randomizeOrder) {
      list.sort(() => Math.random() - 0.5);
    }
    playSound('nav');
    setActiveQuiz(quiz);
    setQuestionsOrder(list);
    setAnswers({});
    setSubmittedResult(null);
    setSecondsLeft(quiz.timeLimitMin * 60);
  };

  useEffect(() => {
    if (!activeQuiz || submittedResult) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeQuiz, submittedResult]);

  const handleSubmitQuiz = () => {
    if (!activeQuiz) return;
    let score = 0;
    let totalMarks = 0;
    let correctCount = 0;
    const weakSet = new Set<string>();

    questionsOrder.forEach((q) => {
      const result = gradeQuizQuestion(q, answers[q.id]);
      totalMarks += result.maxMarks;
      score += result.earnedMarks;
      if (result.isCorrect) {
        correctCount += 1;
      } else {
        weakSet.add(q.topic);
      }
    });

    const incorrectCount = questionsOrder.length - correctCount;
    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const timeTakenSec = Math.max(10, activeQuiz.timeLimitMin * 60 - secondsLeft);
    const weakTopics = Array.from(weakSet);

    if (percentage >= 70) {
      playSound('xp');
    } else if (percentage >= 50) {
      playSound('correct');
    } else {
      playSound('incorrect');
    }

    setSubmittedResult({
      score,
      totalMarks,
      correctCount,
      incorrectCount,
      percentage,
      timeTakenSec,
      weakTopics,
    });

    onRecordQuizAttempt({
      quizId: activeQuiz.id,
      quizTitle: activeQuiz.title,
      category: activeQuiz.category,
      difficulty: activeQuiz.difficulty,
      score,
      totalMarks,
      percentage,
      timeTakenSec,
      weakTopics,
    });
  };

  useEffect(() => {
    if (activeQuiz && !submittedResult && secondsLeft === 0) {
      handleSubmitQuiz();
    }
  }, [secondsLeft, activeQuiz, submittedResult]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const recentHistory = useMemo(() => [...quizAttempts].reverse(), [quizAttempts]);

  if (activeQuiz) {
    return (
      <div className="space-y-6">
        <div className="aero-navy-shell text-white p-5 sm:p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-xs text-cyan-300 font-medium">
              {activeQuiz.category} · {activeQuiz.difficulty}{' '}
              {activeQuiz.isExam ? '· Timed Exam' : ''}
            </div>
            <h1 className="text-xl font-display font-semibold mt-0.5">{activeQuiz.title}</h1>
          </div>

          <div className="flex items-center gap-3">
            {!submittedResult && (
              <div
                className={`px-3.5 py-2 rounded-lg font-mono-num text-sm font-semibold flex items-center gap-2 ${
                  secondsLeft < 60
                    ? 'bg-rose-600 text-white'
                    : 'bg-white/10 text-amber-300 border border-white/10'
                }`}
              >
                <Clock className="w-4 h-4" />
                {formatTimer(secondsLeft)}
              </div>
            )}
            <button
              onClick={() => {
                playSound('click');
                setActiveQuiz(null);
              }}
              className="px-3.5 py-2 text-xs font-medium bg-white/10 hover:bg-white/20 rounded-lg cursor-pointer transition-colors"
            >
              Back to Quiz Centre
            </button>
          </div>
        </div>

        {/* Result Summary Banner */}
        {submittedResult && (
          <div className="aero-surface-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                  <Award className="w-7 h-7 text-amber-500" />
                </div>
                <div>
                  <h2 className="text-xl font-display font-semibold text-slate-900">
                    Assessment Complete: {submittedResult.percentage}%
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Score {submittedResult.score}/{submittedResult.totalMarks} marks ·{' '}
                    {submittedResult.correctCount} correct, {submittedResult.incorrectCount}{' '}
                    needs review · Time {Math.round(submittedResult.timeTakenSec / 60)}m{' '}
                    {submittedResult.timeTakenSec % 60}s
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => startQuiz(activeQuiz)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retake Quiz
                </button>
                <button
                  onClick={onOpenWeaknessAnalysis}
                  className="aero-btn-primary px-3.5 py-2 text-xs font-medium text-white rounded-lg cursor-pointer"
                >
                  View Weakness Analysis
                </button>
              </div>
            </div>

            {submittedResult.weakTopics.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Areas requiring review: {submittedResult.weakTopics.join(' · ')}. Your
                  progress analytics and Weakness AI view have been updated.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Questions List */}
        <div className="space-y-4">
          {questionsOrder.map((q, idx) => (
            <InteractiveQuestionCard
              key={q.id}
              question={q}
              index={idx}
              answerValue={answers[q.id]}
              onChangeAnswer={(qId, nextVal) =>
                setAnswers((prev) => ({ ...prev, [qId]: nextVal }))
              }
              isSubmitted={!!submittedResult}
            />
          ))}
        </div>

        {!submittedResult && (
          <div className="flex justify-end">
            <button
              onClick={handleSubmitQuiz}
              className="aero-btn-primary px-6 py-3 text-white text-sm font-semibold rounded-xl cursor-pointer"
            >
              Submit Assessment &amp; Grade
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-700">
            <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
            10-Format Propulsion &amp; Airframe Assessment Bank
          </div>
          <h1 className="text-2xl font-display font-semibold text-slate-900 tracking-tight mt-0.5">
            Quiz &amp; Examination Centre
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            MCQ, True/False, Image &amp; Component ID, Matching, Fill-in-Blank, Sequence Ordering, Technical Scenarios, Troubleshooting, and Short Answer.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer bg-white px-3 py-2 rounded-xl border border-slate-200">
          <input
            type="checkbox"
            checked={randomizeOrder}
            onChange={(e) => setRandomizeOrder(e.target.checked)}
            className="accent-sky-600"
          />
          Randomize question order
        </label>
      </div>

      {/* Quiz Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quizzes.map((quiz) => {
          const totalMarks = quiz.questions.reduce((acc, q) => acc + q.marks, 0);
          const formatCount = new Set(quiz.questions.map((q) => q.format)).size;
          return (
            <div
              key={quiz.id}
              className="aero-surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-sky-300 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-sky-700">
                  <span>
                    {quiz.category} · {quiz.difficulty}{' '}
                    {quiz.isExam ? '· Full Mock Exam' : ''}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[10px] text-sky-800">
                    {formatCount} {formatCount === 1 ? 'Format' : 'Formats'}
                  </span>
                </div>
                <h2 className="text-lg font-display font-semibold text-slate-900 mt-1">
                  {quiz.title}
                </h2>
                <div className="text-xs text-slate-500 mt-2 tabular-nums">
                  {quiz.questions.length} questions · {totalMarks} marks · {quiz.timeLimitMin}{' '}
                  min countdown
                </div>
              </div>

              <button
                disabled={quiz.questions.length === 0}
                onClick={() => startQuiz(quiz)}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-xl transition-colors ${
                  quiz.questions.length === 0
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-[#0B192C] text-white hover:bg-[#13294B] cursor-pointer'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                {quiz.questions.length === 0
                  ? 'No Persisted Questions'
                  : `Start ${quiz.isExam ? 'Examination' : 'Quiz'}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Quiz History */}
      <div className="aero-surface-card rounded-2xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Recorded Quiz &amp; Exam History
        </h2>
        {recentHistory.length === 0 ? (
          <div className="text-xs text-slate-500 py-4 text-center">
            No attempts recorded yet. Select any assessment above to begin.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Assessment</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium text-right">Marks</th>
                  <th className="py-2.5 px-4 font-medium text-right">Score %</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Duration</th>
                </tr>
              </thead>
              <tbody>
                {recentHistory.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="py-3 pr-4 font-medium text-slate-900">{item.quizTitle}</td>
                    <td className="py-3 px-4 text-slate-600">{item.category}</td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {item.score}/{item.totalMarks}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-sky-700">
                      {item.percentage}%
                    </td>
                    <td className="py-3 pl-4 text-right font-mono-num text-slate-500">
                      {Math.round(item.timeTakenSec / 60)}m {item.timeTakenSec % 60}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
