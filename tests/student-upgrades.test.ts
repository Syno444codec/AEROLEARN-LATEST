import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_QUIZ_FORMATS,
  deterministicRotate,
  gradeQuizQuestion,
} from '../src/lib/quizGrading.ts';
import { computeAntiAbuseBreakdown, computeUserStats } from '../src/lib/analytics.ts';
import {
  buildDeterministicQrMatrix,
  evaluateAcademicCertificates,
  generateCertificateCode,
} from '../src/lib/certificates.ts';
import { deriveAeroLearnId, maskStudentId, matchPeerSearch } from '../src/lib/privacy.ts';
import type {
  InspectionReport,
  LeaderboardEntry,
  ProblemAttempt,
  QuizAttempt,
  QuizQuestion,
  UserProfile,
} from '../src/types/aerolearn.ts';

test('ALL_QUIZ_FORMATS includes all 10 required question formats and grades Matching, Sequence, and Short Answer cleanly', () => {
  assert.equal(ALL_QUIZ_FORMATS.length, 10);

  const matchingQ: QuizQuestion = {
    id: 'q-match',
    format: 'Matching',
    topic: 'Turbine Theory',
    prompt: 'Match each section to its thermodynamic role.',
    matchingPairs: [
      { left: 'Compressor', right: 'Increases total pressure' },
      { left: 'Combustor', right: 'Adds heat at near-constant pressure' },
    ],
    correctAnswer: 'Compressor -> Increases total pressure',
    explanation: 'Brayton cycle stages.',
    marks: 10,
  };

  const fullMatch = gradeQuizQuestion(
    matchingQ,
    JSON.stringify({
      Compressor: 'Increases total pressure',
      Combustor: 'Adds heat at near-constant pressure',
    })
  );
  assert.equal(fullMatch.isCorrect, true);
  assert.equal(fullMatch.earnedMarks, 10);

  const partialMatch = gradeQuizQuestion(
    matchingQ,
    JSON.stringify({
      Compressor: 'Increases total pressure',
      Combustor: 'Wrong choice',
    })
  );
  assert.equal(partialMatch.isCorrect, false);
  assert.equal(partialMatch.earnedMarks, 5);

  const seqItems = ['Intake', 'Compression', 'Combustion', 'Expansion'];
  const rotated = deterministicRotate(seqItems, 1);
  assert.equal(rotated.length, 4);
  assert.notDeepEqual(rotated, seqItems);

  const seqQ: QuizQuestion = {
    id: 'q-seq',
    format: 'Sequence & Ordering',
    topic: 'Propulsion Cycle',
    prompt: 'Arrange the Brayton cycle stations from inlet to exhaust.',
    sequenceItems: seqItems,
    correctAnswer: seqItems.join(' -> '),
    explanation: 'Airflow passes intake -> compressor -> combustor -> turbine.',
    marks: 12,
  };
  assert.equal(gradeQuizQuestion(seqQ, JSON.stringify(seqItems)).isCorrect, true);
  assert.equal(gradeQuizQuestion(seqQ, JSON.stringify(rotated)).isCorrect, false);

  const shortQ: QuizQuestion = {
    id: 'q-short',
    format: 'Short Answer',
    topic: 'Compressor Stall',
    prompt: 'State two primary causes of axial compressor stall.',
    acceptableAnswers: ['excessive angle of attack', 'airfoil airflow separation'],
    correctAnswer: 'Excessive angle of attack causing airflow separation across rotor blades.',
    explanation: 'Compressor blades stall when incidence exceeds aerodynamic limits.',
    marks: 10,
  };
  assert.equal(
    gradeQuizQuestion(
      shortQ,
      'Caused by excessive angle of attack leading to airfoil airflow separation.'
    ).isCorrect,
    true
  );
  assert.equal(gradeQuizQuestion(shortQ, 'High oil pressure').isCorrect, false);
});

test('Anti-abuse XP calculation deduplicates repeated quizzes, duplicate chapters, and repeated solved problems', () => {
  const repeatedQuizAttempts: QuizAttempt[] = Array.from({ length: 10 }, (_, idx) => ({
    id: `qa-${idx}`,
    userId: 'stu-1',
    quizId: 'quiz-turb-1',
    quizTitle: 'Turbine Basics',
    category: 'Turbine Theory',
    difficulty: 'Beginner',
    score: 80,
    totalMarks: 100,
    percentage: 80,
    timeTakenSec: 90,
    weakTopics: [],
    createdAt: new Date().toISOString(),
  }));

  const duplicateProblems: ProblemAttempt[] = Array.from({ length: 6 }, (_, idx) => ({
    id: `pa-${idx}`,
    userId: 'stu-1',
    problemId: 'prob-thrust-1',
    category: 'Thermodynamics',
    difficulty: 'Beginner',
    isCorrect: true,
    submittedAnswer: '45.2',
    createdAt: new Date().toISOString(),
  }));

  const duplicateInspections: InspectionReport[] = Array.from({ length: 4 }, (_, idx) => ({
    id: `ir-${idx}`,
    userId: 'stu-1',
    studentName: 'Aiman',
    engineModel: 'CFM56-7B',
    category: 'Fan Blade FOD',
    marksAwarded: 90,
    defectsIdentified: 3,
    totalItems: 4,
    observations: 'Checked leading edge',
    overallAssessment: 'Satisfactory',
    createdAt: new Date().toISOString(),
  }));

  const breakdown = computeAntiAbuseBreakdown(
    repeatedQuizAttempts,
    duplicateProblems,
    duplicateInspections,
    ['ch-1', 'ch-1', 'ch-1'],
    2
  );

  assert.equal(breakdown.uniqueChaptersCompleted, 1);
  assert.equal(breakdown.uniqueQuizzesCount, 1);
  assert.equal(breakdown.bestQuizMarksTotal, 80);
  // Capped at max 3 eligible practice repeats * 5 XP = 15 XP
  assert.equal(breakdown.practiceBonusXp, 15);
  assert.equal(breakdown.uniqueProblemsSolved, 1);
  assert.equal(breakdown.uniqueInspectionsCount, 1);
  assert.equal(breakdown.bestInspectionMarksTotal, 90);

  const stats = computeUserStats(
    repeatedQuizAttempts,
    duplicateProblems,
    duplicateInspections,
    ['ch-1', 'ch-1'],
    2
  );
  // 1*120 + 80*3 + 15 + 1*45 + 90*2 + 2*25 = 120 + 240 + 15 + 45 + 180 + 50 = 650 XP
  assert.equal(stats.xp, 650);
});

test('Certificates generate deterministic verification codes, unlock 5 tiers accurately, and build 33x33 Version 4-L QR matrices', () => {
  const codeA = generateCertificateCode('uid-123', 'tier-gold');
  const codeB = generateCertificateCode('uid-123', 'tier-gold');
  const codeC = generateCertificateCode('uid-456', 'tier-gold');
  assert.equal(codeA, codeB);
  assert.notEqual(codeA, codeC);
  assert.match(codeA, /^AL-CERT-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);

  const profile: UserProfile = {
    uid: 'uid-123',
    email: 'aiman@pbs.edu.my',
    fullName: 'Aiman Hakim',
    studentId: '10DAM24F1001',
    university: 'PBS — Politeknik Banting Selangor',
    institutionId: 'pbs',
    course: 'Diploma in Aircraft Maintenance Engineering',
    semester: 'Semester 3',
    role: 'student',
    photoUrl: '',
    streakDays: 7,
    learningHours: 20,
    completedChapters: ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'],
    bookmarkedNotes: [],
    bookmarkedComponents: [],
  };

  const certs = evaluateAcademicCertificates({
    profile,
    xp: 2200,
    avgQuizScore: 86,
    uniqueQuizzesCount: 5,
    uniqueProblemsSolved: 3,
    uniqueInspectionsCount: 1,
    topicMetrics: [
      {
        topic: 'Turbine Theory',
        quizAccuracy: 94,
        quizAttempts: 3,
        problemAccuracy: 90,
        problemAttempts: 2,
        combinedAccuracy: 92,
        totalAttempts: 5,
      },
    ],
  });

  const unlockedTiers = certs.filter((c) => c.unlocked).map((c) => c.tier);
  assert.ok(unlockedTiers.includes('Bronze'));
  assert.ok(unlockedTiers.includes('Silver'));
  assert.ok(unlockedTiers.includes('Gold'));
  assert.ok(unlockedTiers.includes('Platinum'));
  assert.equal(
    certs.find((c) => c.tier === 'Diamond')?.unlocked,
    false
  );

  const matrix = buildDeterministicQrMatrix(certs[0].verificationPayload);
  assert.equal(matrix.length, 33);
  assert.equal(matrix[0].length, 33);
  // Top-left finder pattern center (2,2) must be dark (true)
  assert.equal(matrix[2][2], true);
});

test('Privacy helpers derive consistent AeroLearn IDs, mask matriculation numbers, and scope peer search', () => {
  const id1 = deriveAeroLearnId('firebase-uid-alpha');
  const id2 = deriveAeroLearnId('firebase-uid-alpha');
  assert.equal(id1, id2);
  assert.match(id1, /^AL-[A-Z0-9]{6}$/);

  const masked = maskStudentId('10DAM24F1001');
  assert.ok(masked.includes('••••'));
  assert.equal(masked.includes('24F10'), false);

  const peer: LeaderboardEntry = {
    uid: 'firebase-uid-alpha',
    fullName: 'Nurul Izzah',
    studentId: 'CD240108',
    university: 'UTHM — Universiti Tun Hussein Onn Malaysia',
    institutionId: 'uthm',
    isPublicOptIn: true,
    course: 'Bachelor of Aeronautical Engineering',
    xp: 900,
    totalMarks: 100,
    quizzesCompleted: 3,
    avgQuizScore: 85,
    problemsSolved: 2,
    inspectionsCompleted: 1,
    badges: [],
    weeklyXp: 200,
    monthlyXp: 500,
  };

  assert.equal(matchPeerSearch(peer, id1, 'ALL'), true);
  assert.equal(matchPeerSearch(peer, 'CD240108', 'UTHM'), true);
  assert.equal(matchPeerSearch(peer, 'CD240108', 'PBS'), false);
});

test('Stage 7 blueprint and Firestore rules lock down forum replies, helpful toggles, userBlocks, safetyReports, and certificates', () => {
  const bpRaw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf-8');
  const bp = JSON.parse(bpRaw) as {
    entities: Record<string, any>;
    firestore: Record<string, any>;
  };

  assert.ok(bp.entities.ForumReply);
  assert.ok(bp.entities.UserBlock);
  assert.ok(bp.entities.SafetyReport);
  assert.ok(bp.entities.AcademicCertificateRecord);
  assert.ok(bp.firestore['/forumPosts/{postId}/replies/{replyId}']);
  assert.ok(bp.firestore['/userBlocks/{blockId}']);
  assert.ok(bp.firestore['/safetyReports/{reportId}']);
  assert.ok(bp.firestore['/certificates/{certId}']);

  const qFormats: string[] = bp.entities.CustomQuizQuestion.properties.format.enum;
  for (const fmt of ALL_QUIZ_FORMATS) {
    assert.ok(qFormats.includes(fmt), `Blueprint CustomQuizQuestion must include ${fmt}`);
  }

  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');
  assert.match(rules, /function isValidForumReply\(data\)/);
  assert.match(rules, /function isValidUserBlock\(data\)/);
  assert.match(rules, /function isValidSafetyReport\(data\)/);
  assert.match(rules, /function isValidCertificateRecord\(data\)/);
  assert.match(rules, /match \/replies\/\{replyId\}/);
  assert.match(rules, /match \/userBlocks\/\{blockId\}/);
  assert.match(rules, /match \/safetyReports\/\{reportId\}/);
  assert.match(rules, /match \/certificates\/\{certId\}/);
});

test('Student App removes all Lecturer UI, chat, login, and workflow references while preserving Admin Portal & Super Admin', () => {
  const root = process.cwd();
  assert.equal(fs.existsSync(path.join(root, 'src/components/lecturer/LecturerPortalView.tsx')), false);
  assert.equal(fs.existsSync(path.join(root, 'src/components/AdminLecturerPanel.tsx')), false);
  assert.equal(fs.existsSync(path.join(root, 'src/components/admin/AdminPortalView.tsx')), true);

  const loginSrc = fs.readFileSync(path.join(root, 'src/components/LoginView.tsx'), 'utf-8');
  assert.equal(loginSrc.includes("id: 'lecturer'"), false);
  assert.equal(loginSrc.includes('Lecturer &amp; Faculty Sign In'), false);
  assert.equal(loginSrc.includes("'lecturer'"), false);

  const friendsSrc = fs.readFileSync(path.join(root, 'src/components/FriendsIptaView.tsx'), 'utf-8');
  assert.equal(friendsSrc.includes('LECTURER_CONTACTS'), false);
  assert.equal(friendsSrc.includes('LecturerContact'), false);
  assert.equal(friendsSrc.includes('Student &amp; Faculty Chat'), false);
  assert.equal(friendsSrc.includes('Connected Students &amp; Faculty'), false);

  const curriculumSrc = fs.readFileSync(path.join(root, 'src/data/curriculum.ts'), 'utf-8');
  assert.equal(curriculumSrc.includes('LECTURER_CONTACTS'), false);
  assert.equal(curriculumSrc.includes('lecturer-amirul'), false);
  assert.equal(curriculumSrc.includes("authorRole: 'lecturer'"), false);

  const studyToolsSrc = fs.readFileSync(path.join(root, 'src/components/StudyToolsView.tsx'), 'utf-8');
  assert.equal(studyToolsSrc.includes('onRequestRoleAccess'), false);
  assert.equal(studyToolsSrc.includes('Request Faculty Role'), false);
  assert.equal(studyToolsSrc.includes('Lecturer Announcement'), false);
  assert.equal(studyToolsSrc.includes('Lecturer Notices'), false);

  const appSrc = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf-8');
  assert.equal(appSrc.includes('LecturerPortalView'), false);
  assert.equal(appSrc.includes('AdminLecturerPanel'), false);
  assert.equal(appSrc.includes('LECTURER_CONTACTS'), false);
  assert.equal(appSrc.includes('handleRequestRoleAccess'), false);
  assert.equal(appSrc.includes('handleUploadMaterial'), false);
  assert.equal(appSrc.includes('handleCreateAssignment'), false);
  assert.equal(appSrc.includes('handleGradeSubmission'), false);
  assert.ok(appSrc.includes('aliffgamerr@gmail.com'), 'Sole Super Admin check must remain intact');
  assert.ok(appSrc.includes('<AdminPortalView'), 'Deferred Admin Portal must remain preserved');
});
