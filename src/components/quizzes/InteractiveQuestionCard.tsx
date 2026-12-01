import React, { useMemo } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  CheckCircle2,
  HelpCircle,
  Wrench,
  XCircle,
} from 'lucide-react';
import { QuizQuestion } from '../../types/aerolearn';
import {
  gradeQuizQuestion,
  normalizeAnswerText,
  parseMatchingAnswer,
  parseSequenceAnswer,
} from '../../lib/quizGrading';
import { useFeedback } from '../../lib/feedbackSystem';

interface InteractiveQuestionCardProps {
  question: QuizQuestion;
  index: number;
  answerValue: string | undefined;
  onChangeAnswer: (questionId: string, nextValue: string) => void;
  isSubmitted: boolean;
}

export const InteractiveQuestionCard: React.FC<InteractiveQuestionCardProps> = ({
  question,
  index,
  answerValue,
  onChangeAnswer,
  isSubmitted,
}) => {
  const { playSound } = useFeedback();

  const gradeResult = useMemo(
    () => (isSubmitted ? gradeQuizQuestion(question, answerValue) : null),
    [isSubmitted, question, answerValue]
  );

  const matchingRightOptions = useMemo(() => {
    if (!question.matchingPairs) return [];
    const rights = question.matchingPairs.map((p) => p.right);
    // Deterministic reorder so dropdown isn't aligned 1:1 with left column
    return rights.length > 1 ? [...rights.slice(1), rights[0]] : rights;
  }, [question.matchingPairs]);

  const currentMatchingMap = useMemo(
    () => parseMatchingAnswer(answerValue),
    [answerValue]
  );

  const currentSequenceList = useMemo(
    () => parseSequenceAnswer(answerValue, question.sequenceItems || []),
    [answerValue, question.sequenceItems]
  );

  const moveSequenceItem = (fromIdx: number, delta: -1 | 1) => {
    if (isSubmitted) return;
    const toIdx = fromIdx + delta;
    if (toIdx < 0 || toIdx >= currentSequenceList.length) return;
    const next = [...currentSequenceList];
    const tmp = next[fromIdx];
    next[fromIdx] = next[toIdx];
    next[toIdx] = tmp;
    playSound('click');
    onChangeAnswer(question.id, JSON.stringify(next));
  };

  const updateMatchingChoice = (leftKey: string, rightVal: string) => {
    if (isSubmitted) return;
    const nextMap = { ...currentMatchingMap, [leftKey]: rightVal };
    playSound('click');
    onChangeAnswer(question.id, JSON.stringify(nextMap));
  };

  const isTroubleshooting = question.format === 'Troubleshooting';
  const isScenario = question.format === 'Technical Scenario';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-[#0B192C]">Question {index + 1}</span>
          <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-800 font-medium">
            {question.format}
          </span>
          <span>{question.topic}</span>
        </div>
        <span className="font-mono-num font-semibold text-slate-700">
          {gradeResult ? `${gradeResult.earnedMarks}/${gradeResult.maxMarks}` : `${question.marks}`} Marks
        </span>
      </div>

      {question.image && (
        <figure className="rounded-xl overflow-hidden border border-slate-200 max-w-xl bg-slate-50">
          <img
            src={question.image}
            alt={question.prompt}
            referrerPolicy="no-referrer"
            className="w-full max-h-64 object-cover"
          />
          {question.imageAttribution && (
            <figcaption className="px-3 py-1.5 text-[11px] text-slate-500 border-t border-slate-200 flex items-center gap-1.5">
              <Camera className="w-3 h-3 text-slate-400 shrink-0" />
              <span>{question.imageAttribution}</span>
            </figcaption>
          )}
        </figure>
      )}

      {(isTroubleshooting || isScenario) && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            isTroubleshooting
              ? 'bg-amber-50/70 border-amber-200 text-amber-950'
              : 'bg-sky-50/70 border-sky-200 text-sky-950'
          }`}
        >
          {isTroubleshooting ? (
            <Wrench className="w-4 h-4 text-amber-700 shrink-0" />
          ) : (
            <HelpCircle className="w-4 h-4 text-sky-700 shrink-0" />
          )}
          <span className="font-medium">
            {isTroubleshooting
              ? 'Fault-Isolation & Troubleshooting Case'
              : 'Operational Engineering Scenario'}
          </span>
        </div>
      )}

      <p className="text-sm font-medium text-slate-900 leading-relaxed">{question.prompt}</p>

      {/* Format 5: Matching */}
      {question.format === 'Matching' && question.matchingPairs ? (
        <div className="space-y-2.5">
          {question.matchingPairs.map((pair) => {
            const chosen = currentMatchingMap[pair.left] || '';
            const pairRight =
              isSubmitted &&
              normalizeAnswerText(chosen) === normalizeAnswerText(pair.right);
            const pairWrong = isSubmitted && !pairRight;

            return (
              <div
                key={pair.left}
                className={`p-3 rounded-xl border grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center ${
                  pairRight
                    ? 'bg-emerald-50/70 border-emerald-300'
                    : pairWrong
                    ? 'bg-rose-50/70 border-rose-300'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="md:col-span-5 text-xs font-semibold text-slate-900">
                  {pair.left}
                </div>
                <div className="md:col-span-7">
                  <select
                    disabled={isSubmitted}
                    value={chosen}
                    onChange={(e) => updateMatchingChoice(pair.left, e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 text-slate-800"
                  >
                    <option value="">Select matching principle...</option>
                    {matchingRightOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      ) : question.format === 'Sequence & Ordering' && question.sequenceItems ? (
        /* Format 7: Sequence & Ordering */
        <div className="space-y-2">
          <div className="text-[11px] text-slate-500">
            Use the arrow controls to order steps from first (1) to last ({currentSequenceList.length}).
          </div>
          {currentSequenceList.map((step, sIdx) => {
            const expectedIdx = question.sequenceItems?.indexOf(step) ?? -1;
            const slotMatched = isSubmitted && expectedIdx === sIdx;
            return (
              <div
                key={step}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  isSubmitted
                    ? slotMatched
                      ? 'bg-emerald-50 border-emerald-300'
                      : 'bg-rose-50 border-rose-300'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-md bg-[#0B192C] text-white text-xs font-mono-num font-semibold flex items-center justify-center shrink-0">
                    {sIdx + 1}
                  </span>
                  <span className="text-xs font-medium text-slate-900">{step}</span>
                </div>
                {!isSubmitted && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={sIdx === 0}
                      onClick={() => moveSequenceItem(sIdx, -1)}
                      aria-label={`Move step ${sIdx + 1} up`}
                      className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={sIdx === currentSequenceList.length - 1}
                      onClick={() => moveSequenceItem(sIdx, 1)}
                      aria-label={`Move step ${sIdx + 1} down`}
                      className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : question.options && question.options.length > 0 ? (
        /* Formats 1, 2, 3, 4, 8, 9: Option Cards */
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {question.options.map((opt) => {
            const selected = (answerValue || '') === opt;
            const isRightOpt =
              normalizeAnswerText(opt) === normalizeAnswerText(question.correctAnswer);
            let style = 'bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-400';
            if (!isSubmitted && selected) {
              style = 'bg-sky-50 border-sky-600 text-slate-900 font-medium shadow-xs';
            } else if (isSubmitted) {
              if (isRightOpt) {
                style = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-medium';
              } else if (selected) {
                style = 'bg-rose-50 border-rose-400 text-rose-950';
              }
            }

            return (
              <button
                type="button"
                key={opt}
                disabled={isSubmitted}
                onClick={() => {
                  playSound('click');
                  onChangeAnswer(question.id, opt);
                }}
                className={`text-left px-4 py-3 text-xs rounded-xl border transition-colors cursor-pointer ${style}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      ) : (
        /* Formats 6 & 10: Fill in the Blank & Short Answer */
        <div className="space-y-1.5">
          <input
            type="text"
            disabled={isSubmitted}
            value={answerValue || ''}
            onChange={(e) => onChangeAnswer(question.id, e.target.value)}
            placeholder={
              question.format === 'Short Answer'
                ? 'Type concise technical answer...'
                : 'Fill in the missing technical term...'
            }
            className="w-full max-w-lg px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600 bg-white text-slate-900"
          />
          {question.format === 'Short Answer' && !isSubmitted && (
            <p className="text-[11px] text-slate-500">
              Keep your answer concise and use standard aviation terminology.
            </p>
          )}
        </div>
      )}

      {isSubmitted && gradeResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
            gradeResult.isCorrect
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {gradeResult.isCorrect ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div>
              <span className="font-semibold">
                {gradeResult.isCorrect
                  ? 'Verified Answer:'
                  : `Expected Answer: ${gradeResult.expectedSummary}.`}
              </span>{' '}
              {question.explanation}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
