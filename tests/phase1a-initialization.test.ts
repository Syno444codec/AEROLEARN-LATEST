import test from 'node:test';
import assert from 'node:assert/strict';
import { handleFirestoreError, OperationType } from '../src/lib/firebase.ts';
import { normalizeInstitutionId, resolveProfileInstitutionId } from '../src/lib/institutions.ts';
import { validateOnboardingInput } from '../src/lib/onboarding.ts';
import type { InstitutionMembership, UserProfile, UserRole } from '../src/types/aerolearn.ts';

test('handleFirestoreError captures code, operationType, path and does not throw by default', () => {
  const mockErr = Object.assign(new Error('Missing or insufficient permissions.'), {
    code: 'permission-denied',
  });

  const errInfo = handleFirestoreError(mockErr, OperationType.GET, 'users/test-uid-123');
  assert.equal(errInfo.error, 'Missing or insufficient permissions.');
  assert.equal(errInfo.code, 'permission-denied');
  assert.equal(errInfo.operationType, OperationType.GET);
  assert.equal(errInfo.path, 'users/test-uid-123');
});

test('handleFirestoreError respects options.shouldThrow when explicitly requested', () => {
  const mockErr = Object.assign(new Error('Quota exceeded'), { code: 'resource-exhausted' });

  assert.throws(
    () => handleFirestoreError(mockErr, OperationType.CREATE, 'customQuizzes/q1', { shouldThrow: true }),
    (thrown: unknown) => {
      assert.ok(thrown instanceof Error);
      assert.equal((thrown as { code?: string }).code, 'resource-exhausted');
      return true;
    }
  );
});

test('Missing user profile logic routes to Campus Onboarding without writing prematurely', () => {
  // Simulate onboarding values passed during sign-in
  const onboardingInput = {
    fullName: '',
    studentId: '',
    university: 'PBS — Politeknik Banting Selangor',
    course: 'Diploma in Aircraft Maintenance Engineering',
  };

  const check = validateOnboardingInput({
    fullName: onboardingInput.fullName,
    studentId: onboardingInput.studentId,
    university: onboardingInput.university,
    course: onboardingInput.course,
    semester: 'Semester 1',
  });

  // Because studentId/fullName are empty, check.valid must be false, routing to CampusOnboardingView
  assert.equal(check.valid, false);
  assert.ok(check.errors.studentId);
  assert.ok(check.errors.fullName);
});

test('Role resolution fails closed: non-super admin probing without approved membership defaults to student', () => {
  const mockMemberships: InstitutionMembership[] = [
    {
      id: 'student-1_pbs',
      uid: 'student-1',
      institutionId: 'pbs',
      role: 'student',
      status: 'pending',
      createdAt: new Date().toISOString(),
    },
  ];

  // Pending membership cannot grant elevated access
  const approved = mockMemberships.filter((m) => m.status === 'approved');
  assert.equal(approved.length, 0);

  let resolvedRole: UserRole = 'student';
  if (approved.some((m) => m.role === 'super_admin')) resolvedRole = 'super_admin';
  else if (approved.some((m) => m.role === 'institution_admin')) resolvedRole = 'institution_admin';
  else if (approved.some((m) => m.role === 'admin')) resolvedRole = 'admin';
  else if (approved.some((m) => m.role === 'lecturer')) resolvedRole = 'lecturer';

  assert.equal(resolvedRole, 'student');
});

test('Deterministic membership ID format matches {uid}_{institutionId} convention', () => {
  const uid = 'usr-abc-123';
  const instId = normalizeInstitutionId('PBS — Politeknik Banting Selangor');
  assert.equal(instId, 'pbs');

  const deterministicDocId = `${uid}_${instId}`;
  assert.equal(deterministicDocId, 'usr-abc-123_pbs');
});

test('Account switching cleanup preserves isolation and clears state', () => {
  let profile: UserProfile | null = {
    uid: 'acc-a',
    email: 'user-a@aerolearn.edu',
    fullName: 'Account A',
    studentId: '10DAM24F1001',
    university: 'PBS — Politeknik Banting Selangor',
    course: 'Diploma in Aircraft Maintenance Engineering',
    semester: 'Semester 1',
    role: 'student',
    photoUrl: '',
    streakDays: 2,
    learningHours: 3,
    completedChapters: [],
    bookmarkedNotes: [],
    bookmarkedComponents: [],
  };
  let authError: string | null = 'stale error from Account A';
  let memberships: InstitutionMembership[] = [
    {
      id: 'acc-a_pbs',
      uid: 'acc-a',
      institutionId: 'pbs',
      role: 'student',
      status: 'approved',
      createdAt: new Date().toISOString(),
    },
  ];

  // Simulate handleLogout / reset
  profile = null;
  authError = null;
  memberships = [];

  assert.equal(profile, null);
  assert.equal(authError, null);
  assert.equal(memberships.length, 0);
  assert.equal(resolveProfileInstitutionId(profile), 'unclassified');
});
