import { UserProfile, UserRole } from '../types/aerolearn';
import { normalizeInstitutionId } from './institutions';

export interface OnboardingInput {
  university: string;
  course: string;
  studentId: string;
  fullName: string;
  semester?: string;
}

export interface OnboardingValidationResult {
  valid: boolean;
  errors: {
    fullName?: string;
    studentId?: string;
    university?: string;
    course?: string;
    semester?: string;
  };
  sanitized: {
    university: string;
    course: string;
    studentId: string;
    fullName: string;
    semester: string;
  };
}

export function validateOnboardingInput(input: OnboardingInput): OnboardingValidationResult {
  const fullName = input.fullName.trim().slice(0, 120);
  const studentId = input.studentId.trim().toUpperCase().slice(0, 40);
  const university = input.university.trim().slice(0, 160);
  const course = input.course.trim().slice(0, 120);
  const semester = (input.semester || 'Semester 1').trim().slice(0, 40);

  const errors: OnboardingValidationResult['errors'] = {};

  if (fullName.length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (studentId.length < 3) {
    errors.studentId = 'Please enter a valid Matric / Student ID (at least 3 characters).';
  } else if (!/^[A-Z0-9\-/ ]+$/.test(studentId)) {
    errors.studentId = 'Matric / Student ID may only contain letters, numbers, hyphens, or slashes.';
  }
  if (university.length < 2) {
    errors.university = 'Please select your Malaysian IPTA or Politeknik.';
  }
  if (course.length < 2) {
    errors.course = 'Please select your enrolled programme.';
  }
  if (semester.length < 1) {
    errors.semester = 'Please enter your current semester.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      university,
      course,
      studentId,
      fullName,
      semester,
    },
  };
}

export function buildFirestoreUserProfilePayload<TStamp>(params: {
  uid: string;
  email: string;
  fullName: string;
  studentId: string;
  university: string;
  institutionId?: string;
  course: string;
  semester: string;
  role: UserRole;
  photoUrl: string;
  leaderboardOptIn?: boolean;
  onlineStatusOptIn?: boolean;
  createdAt: TStamp;
  updatedAt: TStamp;
}) {
  const resolvedInstitutionId =
    params.institutionId || normalizeInstitutionId(params.university);
  return {
    uid: params.uid.slice(0, 128),
    email: (params.email || 'student@aerolearn.edu').slice(0, 200),
    fullName: params.fullName.trim().slice(0, 120),
    studentId: params.studentId.trim().slice(0, 40),
    university: params.university.trim().slice(0, 160),
    institutionId: resolvedInstitutionId,
    course: params.course.trim().slice(0, 120),
    semester: params.semester.trim().slice(0, 40),
    role: params.role,
    photoUrl: (params.photoUrl || '').slice(0, 500),
    streakDays: 1,
    learningHours: 1,
    completedChapters: [] as string[],
    bookmarkedNotes: [] as string[],
    bookmarkedComponents: [] as string[],
    leaderboardOptIn: params.leaderboardOptIn ?? false,
    onlineStatusOptIn: params.onlineStatusOptIn ?? false,
    createdAt: params.createdAt,
    updatedAt: params.updatedAt,
  };
}

export function buildFirestoreLeaderboardPayload<TStamp>(params: {
  uid: string;
  fullName: string;
  studentId: string;
  university: string;
  institutionId?: string;
  isPublicOptIn?: boolean;
  course: string;
  streakDays: number;
  createdAt: TStamp;
  updatedAt: TStamp;
}) {
  const resolvedInstitutionId =
    params.institutionId || normalizeInstitutionId(params.university);
  return {
    uid: params.uid.slice(0, 128),
    fullName: params.fullName.trim().slice(0, 120),
    studentId: params.studentId.trim().slice(0, 40),
    university: params.university.trim().slice(0, 160),
    institutionId: resolvedInstitutionId,
    isPublicOptIn: params.isPublicOptIn ?? false,
    course: params.course.trim().slice(0, 120),
    xp: 25,
    totalMarks: 0,
    quizzesCompleted: 0,
    avgQuizScore: 0,
    problemsSolved: 0,
    inspectionsCompleted: 0,
    streakDays: params.streakDays,
    badges: [] as string[],
    weeklyXp: 25,
    monthlyXp: 25,
    createdAt: params.createdAt,
    updatedAt: params.updatedAt,
  };
}

export function isProductionAuthenticatedUser(
  firebaseUser: { uid: string } | null,
  profile: UserProfile | null
): boolean {
  if (!firebaseUser || !profile) return false;
  if (profile.isDemo === true) return false;
  if (profile.uid.startsWith('demo-') || firebaseUser.uid.startsWith('demo-')) return false;
  return profile.uid === firebaseUser.uid;
}
