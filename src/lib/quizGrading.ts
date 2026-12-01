import { QuestionFormat, QuizQuestion } from '../types/aerolearn';

export const ALL_QUIZ_FORMATS: readonly QuestionFormat[] = [
  'MCQ',
  'True/False',
  'Image Identification',
  'Component Identification',
  'Matching',
  'Fill in the Blank',
  'Sequence & Ordering',
  'Technical Scenario',
  'Troubleshooting',
  'Short Answer',
] as const;

export function normalizeAnswerText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[.,;:!?'"()]/g, '')
    .replace(/\s+/g, ' ');
}

export function deterministicRotate<T>(items: readonly T[], seedOffset = 1): T[] {
  if (items.length <= 1) return [...items];
  const copy = [...items];
  // Rotate and reverse adjacent pairs if needed so initial state never matches the solution order
  const shift = Math.max(1, seedOffset % copy.length);
  const rotated = [...copy.slice(shift), ...copy.slice(0, shift)];
  const identical = rotated.every((item, idx) => item === items[idx]);
  if (identical && rotated.length >= 2) {
    const tmp = rotated[0];
    rotated[0] = rotated[1];
    rotated[1] = tmp;
  }
  return rotated;
}

export function parseMatchingAnswer(raw: string | undefined): Record<string, string> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
  } catch {
    // Ignore malformed JSON
  }
  return {};
}

export function parseSequenceAnswer(
  raw: string | undefined,
  fallbackItems: readonly string[] = []
): string[] {
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((v): v is string => typeof v === 'string');
      }
    } catch {
      // Ignore malformed JSON
    }
  }
  return deterministicRotate(fallbackItems, 1);
}

export interface QuestionGradeResult {
  isCorrect: boolean;
  earnedMarks: number;
  maxMarks: number;
  expectedSummary: string;
}

export function gradeQuizQuestion(
  question: QuizQuestion,
  rawAnswer: string | undefined
): QuestionGradeResult {
  const maxMarks = Math.max(1, question.marks || 10);

  if (question.format === 'Matching' && question.matchingPairs && question.matchingPairs.length > 0) {
    const userMap = parseMatchingAnswer(rawAnswer);
    let matchedCount = 0;
    for (const pair of question.matchingPairs) {
      const chosen = normalizeAnswerText(userMap[pair.left] || '');
      const expected = normalizeAnswerText(pair.right);
      if (chosen && chosen === expected) {
        matchedCount += 1;
      }
    }
    const allCorrect = matchedCount === question.matchingPairs.length;
    const partialMarks = allCorrect
      ? maxMarks
      : Math.round((matchedCount / question.matchingPairs.length) * maxMarks);

    return {
      isCorrect: allCorrect,
      earnedMarks: partialMarks,
      maxMarks,
      expectedSummary: question.matchingPairs
        .map((p) => `${p.left} → ${p.right}`)
        .join(' | '),
    };
  }

  if (
    question.format === 'Sequence & Ordering' &&
    question.sequenceItems &&
    question.sequenceItems.length > 0
  ) {
    const userSeq = parseSequenceAnswer(rawAnswer, []);
    const allCorrect =
      userSeq.length === question.sequenceItems.length &&
      question.sequenceItems.every(
        (step, idx) => normalizeAnswerText(userSeq[idx] || '') === normalizeAnswerText(step)
      );

    return {
      isCorrect: allCorrect,
      earnedMarks: allCorrect ? maxMarks : 0,
      maxMarks,
      expectedSummary: question.sequenceItems.map((s, idx) => `${idx + 1}. ${s}`).join(' → '),
    };
  }

  const normalizedUser = normalizeAnswerText(rawAnswer || '');
  const acceptedPool = [question.correctAnswer, ...(question.acceptableAnswers || [])].map(
    normalizeAnswerText
  );

  if (question.format === 'Short Answer' && question.acceptableAnswers && question.acceptableAnswers.length > 0) {
    // Allow exact normalized match OR covering all required key phrases if comma-free keywords provided
    const exactMatch = acceptedPool.some((ans) => ans.length > 0 && normalizedUser === ans);
    const keywordList = question.acceptableAnswers.map(normalizeAnswerText).filter(Boolean);
    const containsAllKeywords =
      keywordList.length > 0 &&
      keywordList.every((kw) => normalizedUser.includes(kw));
    const passed = exactMatch || containsAllKeywords;

    return {
      isCorrect: passed,
      earnedMarks: passed ? maxMarks : 0,
      maxMarks,
      expectedSummary: question.correctAnswer,
    };
  }

  const passed = normalizedUser.length > 0 && acceptedPool.includes(normalizedUser);
  return {
    isCorrect: passed,
    earnedMarks: passed ? maxMarks : 0,
    maxMarks,
    expectedSummary: question.correctAnswer,
  };
}
