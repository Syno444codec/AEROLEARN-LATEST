import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Camera,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { ENGINEERING_PROBLEMS } from '../data/curriculum';
import {
  DiagnosticCaseStudy,
  REAL_DAMAGE_GALLERY,
  RealDamageGalleryItem,
  TROUBLESHOOTING_CASES,
} from '../data/troubleshootingGallery';
import { useFeedback } from '../lib/feedbackSystem';
import { DifficultyLevel, EngineeringProblem, ProblemAttempt } from '../types/aerolearn';

interface ProblemSolvingViewProps {
  problemAttempts: ProblemAttempt[];
  initialCategory?: string;
  onRecordAttempt: (attempt: Omit<ProblemAttempt, 'id' | 'userId' | 'createdAt'>) => void;
}

type ProblemLabTab = 'numerical' | 'diagnostics' | 'gallery';

const PROBLEM_CATEGORIES = [
  'All',
  'Basic Mathematics',
  'Engineering Mathematics',
  'Aircraft Weight and Balance',
  'Pressure and Temperature',
  'Fluid Mechanics',
  'Thermodynamics',
  'Electrical Calculations',
  'Gas Turbine Performance',
  'Mechanical Principles',
  'Unit Conversion',
];

const GALLERY_CATEGORIES: Array<'All' | RealDamageGalleryItem['category']> = [
  'All',
  'Fan & FOD',
  'Hot Section & Turbine',
  'Compressor & Core',
  'Turboshaft / Powerplant',
];

export const ProblemSolvingView: React.FC<ProblemSolvingViewProps> = ({
  problemAttempts,
  initialCategory = 'All',
  onRecordAttempt,
}) => {
  const { playSound } = useFeedback();

  const [activeTab, setActiveTab] = useState<ProblemLabTab>('numerical');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategory);
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [selectedProblemId, setSelectedProblemId] = useState<string>(ENGINEERING_PROBLEMS[0].id);
  const [answerInput, setAnswerInput] = useState('');
  const [showSolution, setShowSolution] = useState(false);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; message: string } | null>(null);

  // Interactive Engineering Calculator state
  const [calcExpr, setCalcExpr] = useState('');
  const [calcResult, setCalcResult] = useState<string>('0');

  // Case-Based Diagnostics & RCA state
  const [caseDifficultyFilter, setCaseDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(TROUBLESHOOTING_CASES[0].id);
  const [selectedSystem, setSelectedSystem] = useState<string>('');
  const [selectedRootCause, setSelectedRootCause] = useState<string>('');
  const [caseFeedback, setCaseFeedback] = useState<{
    isCorrect: boolean;
    systemCorrect: boolean;
    causeCorrect: boolean;
    message: string;
  } | null>(null);

  // Real Damage Gallery state
  const [galleryCategory, setGalleryCategory] = useState<'All' | RealDamageGalleryItem['category']>('All');

  const filteredProblems = useMemo(() => {
    return ENGINEERING_PROBLEMS.filter((p) => {
      const catOk =
        categoryFilter === 'All' ||
        p.category.toLowerCase().includes(categoryFilter.toLowerCase()) ||
        categoryFilter.toLowerCase().includes(p.category.toLowerCase().split(' ')[0]);
      const diffOk = difficultyFilter === 'All' || p.difficulty === difficultyFilter;
      return catOk && diffOk;
    });
  }, [categoryFilter, difficultyFilter]);

  const activeProblem: EngineeringProblem = useMemo(
    () =>
      filteredProblems.find((p) => p.id === selectedProblemId) ||
      filteredProblems[0] ||
      ENGINEERING_PROBLEMS[0],
    [filteredProblems, selectedProblemId]
  );

  const filteredCases = useMemo(() => {
    return TROUBLESHOOTING_CASES.filter(
      (c) => caseDifficultyFilter === 'All' || c.difficulty === caseDifficultyFilter
    );
  }, [caseDifficultyFilter]);

  const activeCase: DiagnosticCaseStudy = useMemo(
    () =>
      filteredCases.find((c) => c.id === selectedCaseId) ||
      filteredCases[0] ||
      TROUBLESHOOTING_CASES[0],
    [filteredCases, selectedCaseId]
  );

  const filteredGallery = useMemo(() => {
    if (galleryCategory === 'All') return REAL_DAMAGE_GALLERY;
    return REAL_DAMAGE_GALLERY.filter((item) => item.category === galleryCategory);
  }, [galleryCategory]);

  const solvedCount = useMemo(
    () => problemAttempts.filter((a) => a.isCorrect).length,
    [problemAttempts]
  );
  const accuracyPct =
    problemAttempts.length > 0 ? Math.round((solvedCount / problemAttempts.length) * 100) : 0;

  const handleSelectProblem = (prob: EngineeringProblem) => {
    playSound('click');
    setSelectedProblemId(prob.id);
    setAnswerInput('');
    setShowSolution(false);
    setFeedback(null);
  };

  const handleSelectCase = (c: DiagnosticCaseStudy) => {
    playSound('click');
    setSelectedCaseId(c.id);
    setSelectedSystem('');
    setSelectedRootCause('');
    setCaseFeedback(null);
  };

  const handleSubmitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const numericVal = parseFloat(answerInput.replace(/,/g, '').trim());
    if (Number.isNaN(numericVal)) {
      playSound('incorrect');
      setFeedback({
        isCorrect: false,
        message: 'Please enter a valid numeric value.',
      });
      return;
    }

    const diff = Math.abs(numericVal - activeProblem.numericAnswer);
    const isCorrect = diff <= activeProblem.tolerance;

    playSound(isCorrect ? 'correct' : 'incorrect');
    setFeedback({
      isCorrect,
      message: isCorrect
        ? `Correct! ${numericVal} ${activeProblem.unit} is within tolerance of ${activeProblem.numericAnswer} ${activeProblem.unit}.`
        : `Not quite. Your entry (${numericVal} ${activeProblem.unit}) differs from the expected value. Review the formula or step-by-step solution.`,
    });

    onRecordAttempt({
      problemId: activeProblem.id,
      category: activeProblem.category,
      difficulty: activeProblem.difficulty,
      isCorrect,
      submittedAnswer: String(numericVal),
    });
  };

  const handleSubmitDiagnosticCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSystem || !selectedRootCause) {
      playSound('incorrect');
      setCaseFeedback({
        isCorrect: false,
        systemCorrect: false,
        causeCorrect: false,
        message: 'Select both a Primary System (Step 1) and a Root Cause (Step 2) before evaluating.',
      });
      return;
    }

    const systemCorrect = selectedSystem === activeCase.correctSystem;
    const causeCorrect = selectedRootCause === activeCase.correctRootCause;
    const isCorrect = systemCorrect && causeCorrect;

    playSound(isCorrect ? 'correct' : 'incorrect');
    setCaseFeedback({
      isCorrect,
      systemCorrect,
      causeCorrect,
      message: isCorrect
        ? 'Accurate Fault Isolation & Root Cause Analysis! Diagnostic solution recorded.'
        : systemCorrect
          ? 'Correct system identified, but re-check the physical Root Cause in Step 2.'
          : 'Re-examine the simulated cockpit & telemetry clues to isolate the governing engine system.',
    });

    onRecordAttempt({
      problemId: activeCase.id,
      category: activeCase.systemCategory,
      difficulty: activeCase.difficulty,
      isCorrect,
      submittedAnswer: `${selectedSystem} :: ${selectedRootCause}`,
    });
  };

  const evaluateCalc = (expr: string) => {
    try {
      const sanitized = expr
        .replace(/π/g, 'Math.PI')
        .replace(/pi/gi, 'Math.PI')
        .replace(/sqrt\(/gi, 'Math.sqrt(')
        .replace(/\^/g, '**');
      if (!/^[0-9+\-*/().\sMathPIsqrt*]+$/.test(sanitized)) {
        setCalcResult('Invalid syntax');
        return;
      }
      const val = Function(`"use strict"; return (${sanitized})`)();
      if (typeof val === 'number' && Number.isFinite(val)) {
        setCalcResult(Number(val.toFixed(4)).toString());
        playSound('click');
      } else {
        setCalcResult('Error');
      }
    } catch {
      setCalcResult('Error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
            Engineering Problem Solving &amp; Troubleshooting Lab
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Practise aerospace calculations, structured Root Cause Analysis (RCA), and genuine defect-pattern recognition.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-[#071529] text-white border border-cyan-500/25 rounded-2xl px-4 py-2.5 text-xs shadow-sm">
          <div>
            <span className="text-slate-400">Attempts:</span>{' '}
            <span className="font-mono-num font-semibold text-white">
              {problemAttempts.length}
            </span>
          </div>
          <span aria-hidden="true" className="text-slate-600">|</span>
          <div>
            <span className="text-slate-400">Solved:</span>{' '}
            <span className="font-mono-num font-semibold text-emerald-400">{solvedCount}</span>
          </div>
          <span aria-hidden="true" className="text-slate-600">|</span>
          <div>
            <span className="text-slate-400">Accuracy:</span>{' '}
            <span className="font-mono-num font-semibold text-cyan-300">{accuracyPct}%</span>
          </div>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#071529] border border-cyan-500/20 w-fit">
        {[
          {
            id: 'numerical' as ProblemLabTab,
            label: 'Numerical Engineering Solver',
            icon: Calculator,
          },
          {
            id: 'diagnostics' as ProblemLabTab,
            label: 'Case-Based Diagnostics & RCA',
            icon: Stethoscope,
          },
          {
            id: 'gallery' as ProblemLabTab,
            label: 'Real Damage Gallery',
            icon: Camera,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                playSound('nav');
                setActiveTab(tab.id);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white shadow-md shadow-cyan-500/20'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: NUMERICAL ENGINEERING SOLVER */}
      {activeTab === 'numerical' && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3.5 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-800 font-medium max-w-xs focus:outline-none focus:border-cyan-500"
            >
              {PROBLEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All 10 Engineering Categories' : c}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl w-fit">
              {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficultyFilter(lvl)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    difficultyFilter === lvl
                      ? 'bg-[#071529] text-cyan-200 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left List */}
            <div className="lg:col-span-4 space-y-2.5">
              {filteredProblems.map((prob) => {
                const isSelected = prob.id === activeProblem.id;
                const solved = problemAttempts.some((a) => a.problemId === prob.id && a.isCorrect);
                return (
                  <button
                    key={prob.id}
                    type="button"
                    onClick={() => handleSelectProblem(prob)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#071529] text-white border-cyan-500/40 shadow-md shadow-cyan-950/15'
                        : 'bg-white text-slate-900 border-slate-200 hover:border-cyan-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[11px] font-medium ${isSelected ? 'text-cyan-300' : 'text-sky-700'}`}>
                        {prob.category}
                      </span>
                      <span className={`text-[11px] ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                        {prob.difficulty}
                      </span>
                    </div>
                    <div className="text-sm font-semibold mt-1 flex items-center justify-between gap-2">
                      <span className="truncate">{prob.title}</span>
                      {solved && (
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-emerald-600'}`}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Center/Right Problem Workspace + Calculator */}
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-xs text-sky-700 font-semibold">
                      {activeProblem.category} · {activeProblem.difficulty}
                    </div>
                    <h2 className="text-xl font-display font-semibold text-slate-900 mt-0.5">
                      {activeProblem.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSolution((s) => !s)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                  >
                    {showSolution ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {showSolution ? 'Hide Solution' : 'Show Solution'}
                  </button>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{activeProblem.statement}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="text-xs font-semibold text-slate-900">Given Information</div>
                    {activeProblem.givenInfo.map((g) => (
                      <div key={g} className="text-xs font-mono-num text-slate-700">
                        • {g}
                      </div>
                    ))}
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="text-xs font-semibold text-slate-900">Required Calculation</div>
                    <p className="text-xs text-slate-700">{activeProblem.requiredCalc}</p>
                    <div className="p-2.5 rounded-lg bg-[#071529] text-cyan-300 font-mono-num text-xs border border-cyan-500/20">
                      {activeProblem.formula}
                    </div>
                  </div>
                </div>

                <form onSubmit={handleSubmitAnswer} className="flex flex-col sm:flex-row gap-3 pt-1">
                  <div className="flex-1 flex items-center border border-slate-300 rounded-xl overflow-hidden focus-within:border-cyan-500">
                    <input
                      type="text"
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                      placeholder={`Enter numeric answer (${activeProblem.unit})`}
                      className="flex-1 px-4 py-2.5 text-sm font-mono-num focus:outline-none"
                    />
                    <span className="px-3.5 py-2.5 bg-slate-100 text-xs font-mono-num text-slate-700 border-l border-slate-200">
                      {activeProblem.unit}
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white text-sm font-semibold rounded-xl hover:opacity-95 transition-opacity cursor-pointer shrink-0"
                  >
                    Verify Answer
                  </button>
                </form>

                {feedback && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                      feedback.isCorrect
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    {feedback.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{feedback.message}</span>
                  </div>
                )}

                {showSolution && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="text-xs font-semibold text-slate-900">Step-by-Step Solution</div>
                    <ol className="space-y-1.5 list-decimal list-inside text-xs text-slate-700 font-mono-num">
                      {activeProblem.steps.map((st, idx) => (
                        <li key={idx}>{st}</li>
                      ))}
                    </ol>
                    <div className="pt-2 border-t border-slate-200 text-xs text-slate-700">
                      <span className="font-semibold">Final Answer:</span>{' '}
                      <span className="font-mono-num font-semibold text-sky-800">
                        {activeProblem.numericAnswer} {activeProblem.unit}
                      </span>{' '}
                      — {activeProblem.explanation}
                    </div>
                  </div>
                )}
              </div>

              {/* Interactive Engineering Calculator */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Calculator className="w-4 h-4 text-cyan-600" />
                    Engineering Scientific Calculator
                  </div>
                  <span className="text-xs text-slate-500">
                    Supports +, -, *, /, ^, sqrt(), pi
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={calcExpr}
                    onChange={(e) => setCalcExpr(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') evaluateCalc(calcExpr);
                    }}
                    placeholder="e.g. 288 * (16 ^ 0.2857)"
                    className="flex-1 px-3.5 py-2 text-sm font-mono-num border border-slate-200 rounded-xl focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => evaluateCalc(calcExpr)}
                    className="px-4 py-2 text-xs font-semibold bg-[#071529] text-white rounded-xl hover:bg-slate-800 cursor-pointer"
                  >
                    Compute
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCalcExpr('');
                      setCalcResult('0');
                    }}
                    className="px-3 py-2 text-xs font-medium border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 cursor-pointer"
                    title="Clear"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between px-3.5 py-2 bg-[#071529] text-cyan-300 rounded-xl font-mono-num text-sm">
                  <span className="text-xs text-slate-400">Result</span>
                  <button
                    type="button"
                    onClick={() => setAnswerInput(calcResult)}
                    className="hover:underline cursor-pointer"
                    title="Click to copy result into answer input"
                  >
                    {calcResult} (click to paste)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: CASE-BASED DIAGNOSTICS & RCA */}
      {activeTab === 'diagnostics' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>Educational Fault-Isolation Simulation:</strong> Telemetry trends and fault scenarios below teach systematic reasoning only. Actual aircraft defect isolation must follow the current approved Aircraft Maintenance Manual (AMM) and Fault Isolation Manual (FIM).
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl w-fit">
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setCaseDifficultyFilter(lvl)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  caseDifficultyFilter === lvl
                    ? 'bg-[#071529] text-cyan-200 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-2.5">
              {filteredCases.map((c) => {
                const isSelected = c.id === activeCase.id;
                const solved = problemAttempts.some((a) => a.problemId === c.id && a.isCorrect);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCase(c)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#071529] text-white border-cyan-500/40 shadow-md'
                        : 'bg-white text-slate-900 border-slate-200 hover:border-cyan-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={isSelected ? 'text-cyan-300 font-semibold' : 'text-sky-700 font-semibold'}>
                        {c.code} · {c.systemCategory}
                      </span>
                      <span className={isSelected ? 'text-slate-300' : 'text-slate-500'}>
                        {c.difficulty}
                      </span>
                    </div>
                    <div className="text-sm font-semibold mt-1 flex items-center justify-between gap-2">
                      <span className="line-clamp-2">{c.title}</span>
                      {solved && (
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-emerald-600'}`}
                        />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSubmitDiagnosticCase}
              className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm"
            >
              <div className="pb-4 border-b border-slate-100">
                <div className="text-xs font-semibold text-sky-700">
                  {activeCase.code} · {activeCase.systemCategory} · {activeCase.difficulty}
                </div>
                <h2 className="text-xl font-display font-semibold text-slate-900 mt-0.5">
                  {activeCase.title}
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed mt-2">{activeCase.symptomSummary}</p>
              </div>

              {/* Simulated Telemetry Clues */}
              <div className="p-4 rounded-xl bg-[#071529] text-slate-100 border border-cyan-500/20 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-cyan-300">Simulated Diagnostic Telemetry &amp; Clues</span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider">Training Data</span>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono-num">
                  {activeCase.simulatedTelemetry.map((line) => (
                    <li key={line} className="px-2.5 py-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-200">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Step 1 */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Step 1 · Symptom-to-System Identification
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activeCase.systemOptions.map((opt) => {
                    const checked = selectedSystem === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSelectedSystem(opt);
                        }}
                        className={`text-left p-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#071529] text-white border-cyan-400'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-cyan-300'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2 */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Step 2 · Root Cause Analysis (RCA)
                </div>
                <div className="space-y-2">
                  {activeCase.rootCauseOptions.map((opt) => {
                    const checked = selectedRootCause === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          playSound('click');
                          setSelectedRootCause(opt);
                        }}
                        className={`w-full text-left p-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#071529] text-white border-cyan-400'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-cyan-300'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 px-5 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
              >
                Evaluate Fault Isolation &amp; RCA
              </button>

              {caseFeedback && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-2.5 ${
                    caseFeedback.isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
                  }`}
                >
                  <div className="flex items-start gap-2 font-semibold">
                    {caseFeedback.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <span>{caseFeedback.message}</span>
                  </div>
                  <div className="pt-2 border-t border-black/10 space-y-1.5 text-slate-800">
                    <div>
                      <strong>Engineering Basis:</strong> {activeCase.explanation}
                    </div>
                    <div className="flex items-start gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-sky-700 shrink-0 mt-0.5" />
                      <span>
                        <strong>Recommended Next Verification Step:</strong> {activeCase.educationalNextAction}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: REAL DAMAGE GALLERY */}
      {activeTab === 'gallery' && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#071529] text-slate-100 border border-cyan-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <ShieldAlert className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
              <span>
                <strong>Verified Real-Life Defect &amp; Engine Component Gallery:</strong> Genuine Wikimedia Commons photographs with source attribution. Visual examples are strictly educational; never extrapolate repair or blend limits without the OEM AMM.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {GALLERY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  playSound('click');
                  setGalleryCategory(cat);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  galleryCategory === cat
                    ? 'bg-[#071529] text-cyan-200 border-cyan-400'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-cyan-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredGallery.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col"
              >
                <div className="relative h-60 bg-slate-950">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#071529]/90 border border-cyan-400/30 text-[11px] font-semibold text-cyan-200">
                    {item.category}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <h3 className="text-base font-display font-semibold text-slate-900">
                      {item.title}
                    </h3>

                    <div className="space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                        Observable Defect / Feature Markers
                      </div>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {item.observableMarkers.map((m) => (
                          <li key={m} className="flex items-start gap-1.5">
                            <span className="text-cyan-600 font-bold">•</span>
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      <strong className="text-slate-900">Diagnostic Significance:</strong>{' '}
                      {item.diagnosticSignificance}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2 text-[11px] text-slate-500">
                    <div>{item.trainingCaveat}</div>
                    <div className="flex items-center justify-between gap-2 text-slate-600">
                      <span className="truncate">{item.attribution}</span>
                      <a
                        href={item.sourcePageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sky-700 hover:underline font-medium shrink-0"
                      >
                        Source <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

