import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { Firestore } from 'firebase-admin/firestore';
import {
  AuthorizationDeniedError,
  AuthServiceUnavailableError,
  createRequireFirebaseAuth,
  getUserFullMembershipDetails,
  isVerifiedSuperAdminEmail,
  loadFirestoreDatabaseId,
  SUPER_ADMIN_EMAIL,
  verifyUserMembership,
} from '../server/auth.ts';
import {
  buildFirestoreLeaderboardPayload,
  buildFirestoreUserProfilePayload,
  isProductionAuthenticatedUser,
  validateOnboardingInput,
} from '../src/lib/onboarding.ts';
import { normalizeInstitutionId, resolveProfileInstitutionId } from '../src/lib/institutions.ts';
import { evaluateCareerRank } from '../src/lib/careerRank.ts';
import { CHAPTERS, QUIZ_SETS } from '../src/data/curriculum.ts';
import { GLOBAL_KNOWLEDGE_LIBRARY } from '../src/data/globalKnowledgeLibrary.ts';
import type { UserProfile, ViewId } from '../src/types/aerolearn.ts';

interface MockDoc {
  id: string;
  data: Record<string, unknown>;
}

function createMockFirestore(collections: Record<string, MockDoc[]>, throwError?: Error): Firestore {
  const buildQuery = (colName: string, filters: Array<{ field: string; val: unknown }> = []) => ({
    where(field: string, _op: string, val: unknown) {
      return buildQuery(colName, [...filters, { field, val }]);
    },
    async get() {
      if (throwError) throw throwError;
      const items = (collections[colName] || []).filter((doc) =>
        filters.every((f) => doc.data[f.field] === f.val)
      );
      return {
        docs: items.map((d) => ({
          id: d.id,
          exists: true,
          data: () => d.data,
        })),
      };
    },
  });

  return {
    collection(colName: string) {
      return {
        doc(docId: string) {
          return {
            async get() {
              if (throwError) throw throwError;
              const found = (collections[colName] || []).find((d) => d.id === docId);
              return {
                id: docId,
                exists: Boolean(found),
                data: () => (found ? found.data : undefined),
              };
            },
          };
        },
        where(field: string, _op: string, val: unknown) {
          return buildQuery(colName, [{ field, val }]);
        },
      };
    },
  } as unknown as Firestore;
}

test('loadFirestoreDatabaseId aligns with named AI Studio Firestore database', () => {
  const cfgRaw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf-8');
  const cfg = JSON.parse(cfgRaw) as { firestoreDatabaseId?: string };
  const dbId = loadFirestoreDatabaseId();
  assert.ok(cfg.firestoreDatabaseId && cfg.firestoreDatabaseId.length > 0);
  assert.equal(dbId, cfg.firestoreDatabaseId);
});

test('isVerifiedSuperAdminEmail enforces emailVerified === true', () => {
  assert.equal(isVerifiedSuperAdminEmail(SUPER_ADMIN_EMAIL, true), true);
  assert.equal(isVerifiedSuperAdminEmail('  ALIFFGAMERR@GMAIL.COM ', true), true);
  assert.equal(isVerifiedSuperAdminEmail(SUPER_ADMIN_EMAIL, false), false);
  assert.equal(isVerifiedSuperAdminEmail(SUPER_ADMIN_EMAIL, undefined), false);
  assert.equal(isVerifiedSuperAdminEmail('other.user@uthm.edu.my', true), false);
});

test('verifyUserMembership fails closed with 503 AuthServiceUnavailableError on IAM PERMISSION_DENIED', async () => {
  const iamErr = Object.assign(new Error('7 PERMISSION_DENIED: Missing or insufficient permissions.'), {
    code: 7,
  });
  const mockDb = createMockFirestore({}, iamErr);

  await assert.rejects(
    () => verifyUserMembership('user-123', 'pbs', ['lecturer'], 'lecturer@pbs.edu.my', true, mockDb),
    (err: unknown) => {
      assert.ok(err instanceof AuthServiceUnavailableError);
      assert.equal(err.statusCode, 503);
      assert.equal(err.iamUnavailable, true);
      return true;
    }
  );
});

test('verifyUserMembership rejects demo identities, pending users, and cross-campus privilege attempts', async () => {
  const mockDb = createMockFirestore({
    users: [{ id: 'u1', data: { uid: 'u1', institutionId: 'uthm', role: 'lecturer' } }],
    institutionMemberships: [
      { id: 'u1_uthm', data: { uid: 'u1', institutionId: 'uthm', role: 'lecturer', status: 'approved' } },
      { id: 'u2_pbs', data: { uid: 'u2', institutionId: 'pbs', role: 'lecturer', status: 'pending' } },
    ],
    superAdmins: [],
    admins: [],
    lecturers: [],
  });

  await assert.rejects(
    () => verifyUserMembership('demo-student', 'uthm', ['student'], 'demo@demo.local', false, mockDb),
    AuthorizationDeniedError
  );

  // Pending membership must not pass
  await assert.rejects(
    () => verifyUserMembership('u2', 'pbs', ['lecturer'], 'pending@pbs.edu.my', true, mockDb),
    AuthorizationDeniedError
  );

  // Approved UTHM lecturer cannot access PBS scope
  await assert.rejects(
    () => verifyUserMembership('u1', 'pbs', ['lecturer'], 'lec@uthm.edu.my', true, mockDb),
    AuthorizationDeniedError
  );

  // Approved UTHM lecturer passes UTHM scope
  const result = await verifyUserMembership('u1', 'uthm', ['lecturer'], 'lec@uthm.edu.my', true, mockDb);
  assert.deepEqual(result, { institutionId: 'uthm', role: 'lecturer' });
});

test('getUserFullMembershipDetails fails closed on IAM errors and computes verified role hierarchy', async () => {
  const iamErr = Object.assign(new Error('PERMISSION_DENIED'), { code: 'PERMISSION_DENIED' });
  const failingDb = createMockFirestore({}, iamErr);

  await assert.rejects(
    () => getUserFullMembershipDetails('u1', 'u1@pbs.edu.my', true, failingDb),
    AuthServiceUnavailableError
  );

  const validDb = createMockFirestore({
    users: [{ id: 'u1', data: { uid: 'u1', institutionId: 'pbs', role: 'student' } }],
    institutionMemberships: [
      { id: 'u1_pbs', data: { uid: 'u1', institutionId: 'pbs', role: 'lecturer', status: 'approved' } },
    ],
    superAdmins: [],
    admins: [],
    lecturers: [],
    registrationRequests: [],
  });

  const membership = await getUserFullMembershipDetails('u1', 'u1@pbs.edu.my', true, validDb);
  assert.equal(membership.verified, true);
  assert.equal(membership.status, 'approved');
  assert.equal(membership.primaryRole, 'lecturer');
  assert.equal(membership.primaryInstitutionId, 'pbs');
});

test('createRequireFirebaseAuth middleware rejects missing headers and demo UIDs', async () => {
  const middleware = createRequireFirebaseAuth(async () => ({
    uid: 'demo-admin',
    email: 'admin@demo.local',
    emailVerified: false,
  }));

  let statusCode = 0;
  let body: unknown = null;
  let nextCalled = false;

  const mockRes = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(payload: unknown) {
      body = payload;
      return this;
    },
  } as unknown as Parameters<typeof middleware>[1];

  await middleware(
    { headers: {} } as Parameters<typeof middleware>[0],
    mockRes,
    () => {
      nextCalled = true;
    }
  );
  assert.equal(statusCode, 401);
  assert.equal(nextCalled, false);

  await middleware(
    { headers: { authorization: 'Bearer fake-demo-token' } } as unknown as Parameters<typeof middleware>[0],
    mockRes,
    () => {
      nextCalled = true;
    }
  );
  assert.equal(statusCode, 401);
  assert.equal(nextCalled, false);
  assert.ok(body);
});

test('Express API server /api/health and /api/auth/membership fail-closed endpoints work', async () => {
  process.env.AEROLEARN_NO_LISTEN = '1';
  const { createBaseApp } = await import('../server.ts');
  const app = createBaseApp({
    tokenVerifier: async (token: string) => {
      if (token === 'valid-super-token') {
        return {
          uid: 'super-uid-1',
          email: SUPER_ADMIN_EMAIL,
          emailVerified: true,
        };
      }
      if (token === 'valid-user-token') {
        return {
          uid: 'student-uid-1',
          email: 'student@pbs.edu.my',
          emailVerified: true,
        };
      }
      throw new Error('Bad token');
    },
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  try {
    const healthRes = await fetch(`http://127.0.0.1:${port}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { ok: boolean; rateLimitMode: string };
    assert.equal(healthJson.ok, true);
    assert.ok(healthJson.rateLimitMode);

    const unauthRes = await fetch(`http://127.0.0.1:${port}/api/auth/membership`);
    assert.equal(unauthRes.status, 401);

    const superRes = await fetch(`http://127.0.0.1:${port}/api/auth/membership`, {
      headers: { Authorization: 'Bearer valid-super-token' },
    });
    assert.equal(superRes.status, 200);
    const superJson = (await superRes.json()) as { primaryRole: string; status: string };
    assert.equal(superJson.primaryRole, 'super_admin');
    assert.equal(superJson.status, 'approved');

    // Without Admin SDK Firestore IAM, a normal user fails closed cleanly (503 iamUnavailable)
    const userRes = await fetch(`http://127.0.0.1:${port}/api/auth/membership`, {
      headers: { Authorization: 'Bearer valid-user-token' },
    });
    assert.equal(userRes.status, 503);
    const userJson = (await userRes.json()) as { iamUnavailable?: boolean };
    assert.equal(userJson.iamUnavailable, true);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Onboarding payloads enforce privacy-by-default flags and canonical institutionId normalization', () => {
  assert.equal(normalizeInstitutionId('PBS — Politeknik Banting Selangor'), 'pbs');
  assert.equal(normalizeInstitutionId('PSA'), 'psa');
  assert.equal(normalizeInstitutionId('PSAS'), 'psas');
  assert.equal(normalizeInstitutionId('Unknown External College'), 'unclassified');

  const profilePayload = buildFirestoreUserProfilePayload({
    uid: 'user-abc',
    email: 'student@pbs.edu.my',
    fullName: 'Aiman Hakim',
    studentId: '10DAM24F1001',
    university: 'PBS — Politeknik Banting Selangor',
    course: 'Diploma in Aircraft Maintenance Engineering',
    semester: 'Semester 3',
    role: 'student',
    photoUrl: '',
    createdAt: 'TS',
    updatedAt: 'TS',
  });
  assert.equal(profilePayload.institutionId, 'pbs');
  assert.equal(profilePayload.leaderboardOptIn, false);
  assert.equal(profilePayload.onlineStatusOptIn, false);

  const lbPayload = buildFirestoreLeaderboardPayload({
    uid: 'user-abc',
    fullName: 'Aiman Hakim',
    studentId: '10DAM24F1001',
    university: 'PBS — Politeknik Banting Selangor',
    course: 'Diploma in Aircraft Maintenance Engineering',
    streakDays: 1,
    createdAt: 'TS',
    updatedAt: 'TS',
  });
  assert.equal(lbPayload.institutionId, 'pbs');
  assert.equal(lbPayload.isPublicOptIn, false);

  assert.equal(
    resolveProfileInstitutionId({ university: 'UTHM — Universiti Tun Hussein Onn Malaysia' }),
    'uthm'
  );
  assert.equal(
    validateOnboardingInput({
      fullName: 'A',
      studentId: '12',
      university: '',
      course: '',
    }).valid,
    false
  );
  assert.equal(
    isProductionAuthenticatedUser(
      { uid: 'demo-student' },
      { uid: 'demo-student', isDemo: true } as Parameters<typeof isProductionAuthenticatedUser>[1]
    ),
    false
  );
});

test('firestore.rules enforces A2.3.2 invariants statically', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf-8');

  // Direct messages must strictly limit reads (get/list) to participants (no admin/superAdmin backdoor)
  const dmSectionMatch = rules.match(/match \/directMessages\/\{messageId\}\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(dmSectionMatch, 'directMessages rule block must exist');
  const dmReadSection = dmSectionMatch[0].split('allow create:')[0];
  assert.equal(dmReadSection.includes('isBootstrappedAdmin'), false);
  assert.equal(dmReadSection.includes('isSuperAdmin'), false);
  assert.equal(dmReadSection.includes('isAdmin'), false);
  assert.match(dmReadSection, /request\.auth\.uid in existing\(\)\.participants/);
  assert.match(dmReadSection, /request\.auth\.uid in resource\.data\.participants/);

  // Audit logs must be immutable
  const auditSectionMatch = rules.match(/match \/auditLogs\/\{logId\}\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(auditSectionMatch, 'auditLogs rule block must exist');
  assert.match(auditSectionMatch[0], /allow update,\s*delete:\s*if false;/);

  // Custom quizzes forbid unvalidated questions array on create, lock legacy questions on update,
  // and validate every question document individually in /customQuizzes/{quizId}/questions/{questionId}
  assert.match(rules, /function isValidCustomQuizCreate\(data\)/);
  assert.match(rules, /function isValidCustomQuizUpdate\(data\)/);
  assert.match(rules, /function isValidCustomQuizQuestion\(data\)/);
  assert.match(rules, /function isValidQuestionOptions\(opts\)/);
  assert.equal(rules.includes('isValidQuizQuestionList'), false);
  const quizSectionMatch = rules.match(/match \/customQuizzes\/\{quizId\}\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(quizSectionMatch);
  assert.match(quizSectionMatch[0], /isValidCustomQuizCreate\(incoming\(\)\)/);
  assert.match(quizSectionMatch[0], /isSameInstitutionLecturer\(existing\(\)\.institutionId\)/);
  assert.match(quizSectionMatch[0], /match \/questions\/\{questionId\}/);
  assert.match(quizSectionMatch[0], /isValidCustomQuizQuestion\(incoming\(\)\)/);
  assert.match(quizSectionMatch[0], /existsAfter\(\/databases\/\$\(database\)\/documents\/customQuizzes\/\$\(quizId\)\)/);

  // Issue 2: Revoked/demoted lecturers immediately lose legacy fallback via !hasMembershipRecord(instId)
  assert.match(rules, /function hasMembershipRecord\(instId\)/);
  assert.match(rules, /!hasMembershipRecord\(instId\)/);
  assert.match(rules, /function hasUserApprovedInstitutionRole\(targetUid, instId, expectedRole\)/);

  // Issue 2: Unconditional || isLecturer() bypass removed from customChapters, customQuizzes, forumPosts, and directMessages
  const chaptersSection = rules.match(/match \/customChapters\/\{chapterId\}\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(chaptersSection);
  assert.equal(chaptersSection[0].includes('isLecturer()'), false);
  assert.equal(quizSectionMatch[0].includes('isLecturer()'), false);

  const forumSection = rules.match(/match \/forumPosts\/\{postId\}\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(forumSection);
  assert.equal(forumSection[0].includes('isLecturer()'), false);
  assert.match(forumSection[0], /isSameInstitutionLecturer\(incoming\(\)\.institutionId\)/);

  assert.equal(dmSectionMatch[0].includes('isLecturer()'), false);
  assert.match(dmSectionMatch[0], /isSameInstitutionLecturer\(incoming\(\)\.institutionId\)/);

  // Issue 2: learningMaterials & assignments author updates require active isSameInstitutionLecturer
  const materialsSection = rules.match(/match \/learningMaterials\/\{materialId\}\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(materialsSection);
  assert.match(
    materialsSection[0],
    /existing\(\)\.uploaderId == request\.auth\.uid && isSameInstitutionLecturer\(existing\(\)\.institutionId\)/
  );
  const assignmentsSection = rules.match(/match \/assignments\/\{assignmentId\}\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(assignmentsSection);
  assert.match(
    assignmentsSection[0],
    /existing\(\)\.authorId == request\.auth\.uid && isSameInstitutionLecturer\(existing\(\)\.institutionId\)/
  );

  // User self-update locks academic identity fields, blocks institution_admin ceiling & unverified role escalation
  assert.match(rules, /incoming\(\)\.role == existing\(\)\.role/);
  assert.match(rules, /incoming\(\)\.studentId == existing\(\)\.studentId/);
  assert.match(rules, /incoming\(\)\.course == existing\(\)\.course/);
  assert.match(rules, /incoming\(\)\.semester == existing\(\)\.semester/);
  assert.match(
    rules,
    /\(incoming\(\)\.role == existing\(\)\.role \|\| incoming\(\)\.institutionId == existing\(\)\.institutionId\)/
  );
  assert.match(rules, /!\(incoming\(\)\.role in \['super_admin', 'admin', 'institution_admin'\]\)/);
  assert.match(rules, /!\(existing\(\)\.role in \['super_admin', 'admin', 'institution_admin'\]\)/);
  assert.match(rules, /hasUserApprovedInstitutionRole\(userId, existing\(\)\.institutionId, incoming\(\)\.role\)/);

  // Lecturers grant collection enforces approved membership for non-super-admins
  const lecturersSection = rules.match(/match \/lecturers\/\{userId\}\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(lecturersSection);
  assert.match(lecturersSection[0], /hasUserApprovedInstitutionRole\(userId, incoming\(\)\.institutionId, 'lecturer'\)/);

  // Self-approved student membership requires caller's locked users/{uid}.institutionId to match;
  // institution_admin ceiling blocks institution_admin grants
  const memSectionMatch = rules.match(
    /match \/institutionMemberships\/\{membershipId\}\s*\{[\s\S]*?\n\s{4}\}/
  );
  assert.ok(memSectionMatch, 'institutionMemberships rule block must exist');
  assert.match(memSectionMatch[0], /callerUserExists\(\)/);
  assert.match(memSectionMatch[0], /callerInstitutionId\(\) == incoming\(\)\.institutionId/);
  assert.match(memSectionMatch[0], /!\(incoming\(\)\.role in \['super_admin', 'admin', 'institution_admin'\]\)/);

  // Registration requests support campus_change + role_access and block non-super-admin approval of institution_admin
  assert.match(rules, /requestType in \['role_access', 'campus_change'\]/);
  const reqSection = rules.match(/match \/registrationRequests\/\{requestId\}\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(reqSection);
  assert.match(reqSection[0], /existing\(\)\.role != 'institution_admin'/);
  assert.match(reqSection[0], /incoming\(\)\.reviewedBy == request\.auth\.uid/);
});

test('Demoted or suspended lecturer loses access even when stale lecturers/{uid} record exists', async () => {
  const mockDb = createMockFirestore({
    users: [{ id: 'lec-demoted', data: { uid: 'lec-demoted', institutionId: 'pbs', role: 'student' } }],
    institutionMemberships: [
      {
        id: 'lec-demoted_pbs',
        data: { uid: 'lec-demoted', institutionId: 'pbs', role: 'student', status: 'rejected' },
      },
    ],
    superAdmins: [],
    admins: [],
    // Simulate stale legacy grant still existing temporarily
    lecturers: [{ id: 'lec-demoted', data: { uid: 'lec-demoted', institutionId: 'pbs', grantedBy: 'admin1' } }],
    registrationRequests: [],
  });

  await assert.rejects(
    () => verifyUserMembership('lec-demoted', 'pbs', ['lecturer'], 'demoted@pbs.edu.my', true, mockDb),
    AuthorizationDeniedError
  );

  const details = await getUserFullMembershipDetails('lec-demoted', 'demoted@pbs.edu.my', true, mockDb);
  assert.equal(details.hasApprovedMembership, false);
  assert.equal(details.primaryRole, 'student');
});

test('firebase-blueprint.json registers CustomQuizQuestion subcollection entity', () => {
  const bpRaw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf-8');
  const bp = JSON.parse(bpRaw) as {
    entities: Record<string, unknown>;
    firestore: Record<string, unknown>;
  };
  assert.ok(bp.entities.CustomQuizQuestion, 'CustomQuizQuestion entity must exist in blueprint');
  assert.ok(
    bp.firestore['/customQuizzes/{quizId}/questions/{questionId}'],
    'Subcollection path must be registered in blueprint'
  );
});

test('App.tsx uses writeBatch question subcollections with legacy fallback and never substitutes QUIZ_SETS', () => {
  const appPath = path.resolve(process.cwd(), 'src/App.tsx');
  const appSource = fs.readFileSync(appPath, 'utf-8');
  assert.equal(appSource.includes('QUIZ_SETS.find((q) => q.category === cat)?.questions'), false);
  assert.match(appSource, /writeBatch\(db\)/);
  assert.match(appSource, /collection\(db, 'customQuizzes', qDoc\.id, 'questions'\)/);
  assert.match(appSource, /const legacyQuestions = Array\.isArray\(data\.questions\) \? data\.questions : \[\];/);
  assert.match(appSource, /deleteDoc\(doc\(db, 'lecturers', uid\)\)/);
});

test('Preservation checks: all 18 active ViewIds, Career Rank formulas, Stage A2.2 assets, and LoginView remain intact', () => {
  const typesSource = fs.readFileSync(path.resolve(process.cwd(), 'src/types/aerolearn.ts'), 'utf-8');
  const expectedViews: ViewId[] = [
    'dashboard',
    'my-learning',
    'chapter-notes',
    'engine-lab',
    'repair-bay',
    'problem-solving',
    'quiz-centre',
    'engine-inspection',
    'leaderboard',
    'weakness-analysis',
    'ai-assistant',
    'my-progress',
    'study-planner',
    'flashcards-glossary',
    'forum',
    'friends',
    'admin-portal',
    'settings',
  ];
  assert.equal(expectedViews.length, 18);
  for (const v of expectedViews) {
    assert.ok(typesSource.includes(`'${v}'`), `ViewId ${v} must remain preserved`);
  }
  assert.equal(typesSource.includes(`'admin-panel'`), false);
  assert.equal(typesSource.includes(`'lecturer-portal'`), false);

  // Career rank computation works cleanly without errors
  const sampleProfile: UserProfile = {
    uid: 'test-stu-1',
    email: 'test@pbs.edu.my',
    fullName: 'Test Trainee',
    studentId: '10DAM24F1001',
    university: 'PBS — Politeknik Banting Selangor',
    institutionId: 'pbs',
    course: 'Diploma in Aircraft Maintenance Engineering',
    semester: 'Semester 3',
    role: 'student',
    photoUrl: '',
    streakDays: 3,
    learningHours: 5,
    completedChapters: [CHAPTERS[0].id],
    bookmarkedNotes: [],
    bookmarkedComponents: [],
  };
  const rankEval = evaluateCareerRank({
    profile: sampleProfile,
    chapters: CHAPTERS,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
  });
  assert.equal(rankEval.pathway, 'aircraft_maintenance');
  assert.ok(rankEval.currentRank.level >= 1);

  // Stage A2.2 Global Knowledge Library preserved
  assert.ok(GLOBAL_KNOWLEDGE_LIBRARY.length >= CHAPTERS.length + QUIZ_SETS.length);

  // LoginView untouched and intact
  const loginSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/LoginView.tsx'), 'utf-8');
  assert.match(loginSource, /export const LoginView/);
  assert.match(loginSource, /onGoogleLogin/);
});
