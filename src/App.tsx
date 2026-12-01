import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Bell,
  BookOpen,
  Box,
  Calculator,
  Calendar,
  ClipboardCheck,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  SearchCheck,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  auth,
  consumeGoogleRedirectResult,
  db,
  getCurrentIdToken,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  buildFirestoreLeaderboardPayload,
  buildFirestoreUserProfilePayload,
  isProductionAuthenticatedUser,
  validateOnboardingInput,
} from './lib/onboarding';
import {
  CHAPTERS,
  INITIAL_DEMO_CONNECTIONS,
  INITIAL_DEMO_MESSAGES,
  INITIAL_FORUM_POSTS,
  MALAYSIAN_IPTA_UNIVERSITIES,
  QUIZ_SETS,
  SAMPLE_DEMO_PROBLEM_ATTEMPTS,
  SAMPLE_DEMO_QUIZ_ATTEMPTS,
  SAMPLE_LEADERBOARD,
} from './data/curriculum';
import { buildRankedLeaderboard, computeUserStats, STREAK_MILESTONES } from './lib/analytics';
import { evaluateCareerRank } from './lib/careerRank';
import { normalizeInstitutionId, resolveProfileInstitutionId } from './lib/institutions';
import {
  Chapter,
  DirectMessage,
  ForumPost,
  ForumReply,
  FriendConnection,
  InspectionReport,
  InstitutionMembership,
  LeaderboardEntry,
  NotificationItem,
  PlannerTask,
  ProblemAttempt,
  QuizAttempt,
  QuizQuestion,
  QuizSet,
  UserProfile,
  UserRole,
  ViewId,
  Institution,
  AcademicClass,
  SubjectItem,
  RegistrationRequest,
  AnnouncementItem,
  AuditLogEntry,
} from './types/aerolearn';
import { LoginOnboardingSelection, LoginView } from './components/LoginView';
import {
  CampusOnboardingInitialValues,
  CampusOnboardingView,
} from './components/CampusOnboardingView';
import { DashboardView } from './components/DashboardView';
import { ChapterNotesView } from './components/ChapterNotesView';
import { EngineLabView } from './components/EngineLabView';
import { ProblemSolvingView } from './components/ProblemSolvingView';
import { QuizCentreView } from './components/QuizCentreView';
import { InspectionSimulatorView } from './components/InspectionSimulatorView';
import { RepairBayView } from './components/RepairBayView';
import { LeaderboardView } from './components/LeaderboardView';
import { WeaknessAnalysisView } from './components/WeaknessAnalysisView';
import { AiAssistantView } from './components/AiAssistantView';
import { ProgressAnalyticsView } from './components/ProgressAnalyticsView';
import { StudyToolsView } from './components/StudyToolsView';
import { FriendsIptaView, SafetyReportInput } from './components/FriendsIptaView';
import { AdminPortalView } from './components/admin/AdminPortalView';
import { MyLearningHubView } from './components/MyLearningHubView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { useFeedback } from './lib/feedbackSystem';

const PENDING_ONBOARDING_STORAGE_KEY = 'aerolearn_pending_onboarding';

function readStoredPendingOnboarding(): LoginOnboardingSelection | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_ONBOARDING_STORAGE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PENDING_ONBOARDING_STORAGE_KEY);
    return JSON.parse(raw) as LoginOnboardingSelection;
  } catch {
    return null;
  }
}

function savePendingOnboarding(onboarding: LoginOnboardingSelection) {
  try {
    window.sessionStorage.setItem(PENDING_ONBOARDING_STORAGE_KEY, JSON.stringify(onboarding));
  } catch {
    // Ignore storage restrictions
  }
}

function clearPendingOnboarding() {
  try {
    window.sessionStorage.removeItem(PENDING_ONBOARDING_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export default function App() {
  const { soundEnabled, toggleSound, playSound } = useFeedback();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pendingRegistration, setPendingRegistration] = useState<{
    user: User;
    resolvedRole: UserRole;
    initialValues: CampusOnboardingInitialValues;
  } | null>(null);
  const [onboardingSubmitting, setOnboardingSubmitting] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [activeChapterId, setActiveChapterId] = useState<string>(CHAPTERS[0].id);
  const [problemInitCat, setProblemInitCat] = useState<string>('All');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [leaderboardTimeframe, setLeaderboardTimeframe] = useState<
    'global' | 'weekly' | 'monthly'
  >('global');

  // Academic & Platform State
  const [customChapters, setCustomChapters] = useState<Chapter[]>([]);
  const [customQuizzes, setCustomQuizzes] = useState<QuizSet[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [problemAttempts, setProblemAttempts] = useState<ProblemAttempt[]>([]);
  const [inspectionReports, setInspectionReports] = useState<InspectionReport[]>([]);
  const [remoteLeaderboard, setRemoteLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [friendConnections, setFriendConnections] = useState<FriendConnection[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [friendsInitialTab, setFriendsInitialTab] = useState<
    'same-ipta' | 'all-ipta' | 'friends' | 'requests' | 'chat'
  >('same-ipta');
  const pendingOnboardingRef = useRef<LoginOnboardingSelection | null>(null);
  const [forumPosts, setForumPosts] = useState<ForumPost[]>(INITIAL_FORUM_POSTS);
  const [forumRepliesByPost, setForumRepliesByPost] = useState<Record<string, ForumReply[]>>({});
  const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [classes, setClasses] = useState<AcademicClass[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [registrationRequests, setRegistrationRequests] = useState<RegistrationRequest[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [memberships, setMemberships] = useState<InstitutionMembership[]>([]);
  const [activeMembershipId, setActiveMembershipId] = useState<string>('');
  const [usersDirectory, setUsersDirectory] = useState<UserProfile[]>([]);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [blockedUids, setBlockedUids] = useState<string[]>([]);
  const [safetyReportQueue, setSafetyReportQueue] = useState<
    Array<SafetyReportInput & { id: string; reporterUid: string; createdAt: string }>
  >([]);

  const activeInstitutionScopedId = useMemo(() => {
    const activeMembership =
      memberships.find((m) => m.id === activeMembershipId && m.status === 'approved') ||
      memberships.find((m) => m.status === 'approved');
    if (activeMembership) return normalizeInstitutionId(activeMembership.institutionId);
    if (profile?.isDemo || profile?.role === 'super_admin') return resolveProfileInstitutionId(profile);
    return 'unclassified';
  }, [memberships, activeMembershipId, profile]);

  const writeAuditLog = async (params: {
    action: string;
    targetId: string;
    targetName: string;
    institutionId?: string;
    previousValue?: string;
    updatedValue?: string;
    result?: 'success' | 'denied';
  }) => {
    const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const instId =
      params.institutionId ||
      (activeInstitutionScopedId !== 'unclassified' ? activeInstitutionScopedId : undefined);
    const localEntry: AuditLogEntry = {
      id: logId,
      adminId: profile?.uid || 'system',
      institutionId: instId,
      action: params.action,
      targetId: params.targetId,
      targetName: params.targetName,
      previousValue: params.previousValue,
      updatedValue: params.updatedValue,
      result: params.result || 'success',
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [localEntry, ...prev]);
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'auditLogs', logId), {
          adminId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          action: params.action.slice(0, 120),
          targetId: params.targetId.slice(0, 128),
          targetName: params.targetName.slice(0, 200),
          ...(params.previousValue ? { previousValue: params.previousValue.slice(0, 300) } : {}),
          ...(params.updatedValue ? { updatedValue: params.updatedValue.slice(0, 300) } : {}),
          result: params.result || 'success',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `auditLogs/${logId}`);
      }
    }
  };

  const handlePostAnnouncement = async (ann: Omit<AnnouncementItem, 'id' | 'createdAt'>) => {
    const id = `ann_${Date.now()}`;
    const resolvedInst =
      normalizeInstitutionId(ann.institutionId) !== 'unclassified'
        ? normalizeInstitutionId(ann.institutionId)
        : activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : 'pbs';
    const newAnn: AnnouncementItem = {
      ...ann,
      institutionId: resolvedInst,
      id,
      createdAt: new Date().toISOString(),
    };
    setAnnouncements((prev) => [newAnn, ...prev]);
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'announcements', id), {
          institutionId: resolvedInst,
          targetScope: newAnn.targetScope,
          ...(newAnn.targetId ? { targetId: newAnn.targetId } : {}),
          title: newAnn.title,
          body: newAnn.body,
          authorId: profile.uid,
          authorName: profile.fullName,
          authorRole: profile.role,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`);
      }
    }
  };
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'n-1',
      title: 'Weakness Analysis Ready',
      detail: 'AI diagnostic tracking is linked to your quiz and problem-solving attempts.',
      timeLabel: 'Today',
      unread: true,
      targetView: 'weakness-analysis',
    },
    {
      id: 'n-2',
      title: 'New Lab Notice: CFM56-7B Cutaway',
      detail: 'Test Exploded View & Section Cut inside the 3D Engine Lab.',
      timeLabel: 'Today',
      unread: true,
      targetView: 'engine-lab',
    },
  ]);

  // Auto-hide bottom navigation bar on scroll
  const [isBottomNavVisible, setIsBottomNavVisible] = useState(true);
  const lastScrollYRef = useRef(0);

  // Reset bottom navigation bar to visible whenever the active view or chapter changes
  useEffect(() => {
    setIsBottomNavVisible(true);
    lastScrollYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
  }, [activeView, activeChapterId]);

  // Intelligent scroll direction detection with threshold to avoid flickering
  useEffect(() => {
    let ticking = false;
    const scrollThreshold = 10; // Minimum scroll delta (px) to trigger visibility change

    const handleScroll = (event?: Event) => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          ticking = false;

          let currentY = window.scrollY || document.documentElement.scrollTop || 0;

          // If a specific scrollable container is being scrolled (e.g. within long reading panes)
          if (event && event.target && event.target !== document && event.target !== window) {
            const targetEl = event.target as HTMLElement;
            if (
              targetEl &&
              typeof targetEl.scrollTop === 'number' &&
              targetEl.scrollHeight > targetEl.clientHeight + 40
            ) {
              currentY = targetEl.scrollTop;
            }
          }

          // Always restore bottom navigation when reaching near the top of the page
          if (currentY <= 25) {
            setIsBottomNavVisible(true);
            lastScrollYRef.current = Math.max(0, currentY);
            return;
          }

          const scrollDiff = currentY - lastScrollYRef.current;

          // Only update state if movement exceeds the threshold
          if (Math.abs(scrollDiff) >= scrollThreshold) {
            if (scrollDiff > 0) {
              // Scrolling DOWN: smoothly hide navigation bar to maximize reading area
              setIsBottomNavVisible(false);
            } else {
              // Scrolling UP: smoothly restore navigation bar
              setIsBottomNavVisible(true);
            }
            lastScrollYRef.current = Math.max(0, currentY);
          }
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, []);

  // Consume mobile redirect auth results & listen to Firebase Auth State
  useEffect(() => {
    void consumeGoogleRedirectResult().then(({ error }) => {
      if (error) {
        setAuthError(error);
      }
    });

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (!user) {
        setPendingRegistration(null);
        setProfile(null);
        setMemberships([]);
        setActiveMembershipId('');
        setAuthReady(true);
        return;
      }

      const currentUser = user;
      const currentUid = currentUser.uid;

      try {
        const userRef = doc(db, 'users', currentUid);
        let snap;
        try {
          snap = await getDoc(userRef);
        } catch (err: unknown) {
          const code = (err as { code?: string })?.code || '';
          const msg = err instanceof Error ? err.message : String(err);
          handleFirestoreError(err, OperationType.GET, `users/${currentUid}`);
          if (
            code === 'permission-denied' ||
            msg.toLowerCase().includes('permission') ||
            msg.toLowerCase().includes('insufficient')
          ) {
            setAuthError(
              'Access permission denied for this account. Please verify your institution authorization.'
            );
          } else {
            setAuthError(`Failed to load user profile: ${msg}`);
          }
          setProfile(null);
          setPendingRegistration(null);
          return;
        }

        const onboarding = pendingOnboardingRef.current || readStoredPendingOnboarding();
        pendingOnboardingRef.current = null;
        clearPendingOnboarding();

        // 1. Missing profile in Firestore -> route cleanly to Campus Onboarding UI
        if (!snap.exists()) {
          const candidateFullName =
            onboarding?.fullName?.trim() || user.displayName?.trim() || '';
          const candidateStudentId = onboarding?.studentId?.trim() || '';
          const candidateUniversity =
            onboarding?.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name;
          const candidateCourse =
            onboarding?.course || MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0];

          setProfile(null);
          setPendingRegistration({
            user,
            resolvedRole: 'student',
            initialValues: {
              email: user.email || '',
              fullName: candidateFullName,
              studentId: candidateStudentId,
              university: candidateUniversity,
              course: candidateCourse,
              semester: 'Semester 1',
              photoUrl: user.photoURL || '',
            },
          });
          return;
        }

        // 2. Existing profile found - hydrate and resolve roles/memberships safely
        const data = snap.data();
        let resolvedRole: UserRole = (data.role as UserRole) || 'student';
        const verifiedSuperEmail = user.email === 'aliffgamerr@gmail.com' && user.emailVerified;
        let userMemberships: InstitutionMembership[] = [];

        const profileDocInstId = data.institutionId
          ? normalizeInstitutionId(String(data.institutionId))
          : normalizeInstitutionId(data.university || '');

        // Safely fetch user memberships with deterministic fallback
        try {
          const memSnap = await getDocs(
            query(collection(db, 'institutionMemberships'), where('uid', '==', user.uid))
          );
          userMemberships = memSnap.docs.map((d) => {
            const md = d.data();
            return {
              id: d.id,
              uid: md.uid,
              institutionId: md.institutionId,
              role: md.role as UserRole,
              departmentId: md.departmentId,
              status: md.status,
              approvedBy: md.approvedBy,
              createdAt: md.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
        } catch (memErr) {
          handleFirestoreError(memErr, OperationType.LIST, 'institutionMemberships');
          if (profileDocInstId && profileDocInstId !== 'unclassified') {
            try {
              const singleMemRef = doc(db, 'institutionMemberships', `${currentUid}_${profileDocInstId}`);
              const singleMemSnap = await getDoc(singleMemRef);
              if (singleMemSnap.exists()) {
                const md = singleMemSnap.data();
                if (md) {
                  userMemberships = [
                    {
                      id: singleMemSnap.id,
                      uid: md.uid,
                      institutionId: md.institutionId,
                      role: md.role as UserRole,
                      departmentId: md.departmentId,
                      status: md.status,
                      approvedBy: md.approvedBy,
                      createdAt: md.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                    },
                  ];
                }
              }
            } catch (singleErr) {
              handleFirestoreError(
                singleErr,
                OperationType.GET,
                `institutionMemberships/${currentUid}_${profileDocInstId}`
              );
            }
          }
        }

        // 3. Resolve role using authoritative hierarchy
        if (verifiedSuperEmail) {
          resolvedRole = 'super_admin';
        } else {
          try {
            const superSnap = await getDoc(doc(db, 'superAdmins', currentUid));
            if (superSnap.exists()) {
              resolvedRole = 'super_admin';
            }
          } catch (superErr) {
            handleFirestoreError(superErr, OperationType.GET, `superAdmins/${currentUid}`);
          }

          if (resolvedRole !== 'super_admin') {
            const approved = userMemberships.filter((m) => m.status === 'approved');
            if (approved.some((m) => m.role === 'super_admin')) resolvedRole = 'super_admin';
            else if (approved.some((m) => m.role === 'institution_admin')) resolvedRole = 'institution_admin';
            else if (approved.some((m) => m.role === 'admin')) resolvedRole = 'admin';
            else {
              resolvedRole = 'student';
              const hasAuthoritativeMembership =
                userMemberships.length > 0 &&
                (profileDocInstId === 'unclassified' ||
                  userMemberships.some((m) => m.institutionId === profileDocInstId));

              if (!hasAuthoritativeMembership) {
                try {
                  const adminSnap = await getDoc(doc(db, 'admins', currentUid));
                  if (adminSnap.exists()) {
                    resolvedRole = 'admin';
                  }
                } catch (legacyErr) {
                  handleFirestoreError(legacyErr, OperationType.GET, `roles/${currentUid}`);
                }
              }
            }
          }
        }

        setMemberships(userMemberships);
        const firstApproved = userMemberships.find((m) => m.status === 'approved');
        if (firstApproved) setActiveMembershipId(firstApproved.id);

        const hydratedUniversity =
          data.university || onboarding?.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name;
        const hydratedCourse =
          data.course || onboarding?.course || MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0];
        const resolvedInstId =
          (data.institutionId && normalizeInstitutionId(data.institutionId) !== 'unclassified'
            ? normalizeInstitutionId(data.institutionId)
            : normalizeInstitutionId(hydratedUniversity));

        if (!data.institutionId && resolvedInstId !== 'unclassified') {
          try {
            await updateDoc(userRef, {
              institutionId: resolvedInstId,
              leaderboardOptIn: data.leaderboardOptIn ?? false,
              onlineStatusOptIn: data.onlineStatusOptIn ?? false,
              updatedAt: serverTimestamp(),
            });
          } catch (upErr) {
            handleFirestoreError(upErr, OperationType.UPDATE, `users/${user.uid}`);
          }
        }

        if (resolvedInstId !== 'unclassified') {
          try {
            const lbRef = doc(db, 'leaderboard', user.uid);
            const lbSnap = await getDoc(lbRef);
            if (lbSnap.exists()) {
              const lbData = lbSnap.data();
              if (!lbData.institutionId) {
                await updateDoc(lbRef, {
                  institutionId: resolvedInstId,
                  isPublicOptIn: Boolean(lbData.isPublicOptIn ?? data.leaderboardOptIn ?? false),
                  updatedAt: serverTimestamp(),
                });
              }
            } else if (resolvedRole === 'super_admin' || resolvedRole === 'student') {
              await setDoc(lbRef, {
                uid: user.uid,
                fullName: data.fullName || user.displayName || 'AME Trainee',
                studentId: data.studentId || `AME-${user.uid.slice(0, 6).toUpperCase()}`,
                university: hydratedUniversity,
                institutionId: resolvedInstId,
                course: hydratedCourse,
                isPublicOptIn: Boolean(data.leaderboardOptIn ?? false),
                xp: 0,
                totalMarks: 0,
                quizzesCompleted: 0,
                avgQuizScore: 0,
                problemsSolved: 0,
                inspectionsCompleted: 0,
                streakDays: typeof data.streakDays === 'number' ? data.streakDays : 1,
                badges: [],
                weeklyXp: 0,
                monthlyXp: 0,
                updatedAt: serverTimestamp(),
              });
            }
          } catch (lbErr) {
            handleFirestoreError(lbErr, OperationType.UPDATE, `leaderboard/${user.uid}`);
          }

          const expectedMembershipId = `${user.uid}_${resolvedInstId}`;
          const hasMembership = userMemberships.some((m) => m.id === expectedMembershipId);
          if (!hasMembership && (resolvedRole === 'student' || resolvedRole === 'super_admin')) {
            const bootstrapMemRole: UserRole =
              resolvedRole === 'super_admin' ? 'super_admin' : 'student';
            try {
              const memRef = doc(db, 'institutionMemberships', expectedMembershipId);
              const existingMemSnap = await getDoc(memRef);
              if (!existingMemSnap.exists()) {
                await setDoc(memRef, {
                  uid: user.uid,
                  institutionId: resolvedInstId,
                  role: bootstrapMemRole,
                  status: 'approved',
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              }
            } catch (memCreateErr) {
              handleFirestoreError(
                memCreateErr,
                OperationType.CREATE,
                `institutionMemberships/${expectedMembershipId}`
              );
            }
          }
        }

        setPendingRegistration(null);
        setProfile({
          uid: user.uid,
          email: data.email || user.email || '',
          fullName: data.fullName || user.displayName || 'AME Trainee',
          studentId: data.studentId || `AME-${user.uid.slice(0, 6).toUpperCase()}`,
          university: hydratedUniversity,
          institutionId: resolvedInstId,
          course: hydratedCourse,
          semester: data.semester || 'Semester 4',
          role: resolvedRole,
          photoUrl: data.photoUrl || user.photoURL || '',
          streakDays: typeof data.streakDays === 'number' ? data.streakDays : 1,
          learningHours: typeof data.learningHours === 'number' ? data.learningHours : 1,
          completedChapters: Array.isArray(data.completedChapters) ? data.completedChapters : [],
          bookmarkedNotes: Array.isArray(data.bookmarkedNotes) ? data.bookmarkedNotes : [],
          bookmarkedComponents: Array.isArray(data.bookmarkedComponents)
            ? data.bookmarkedComponents
            : [],
          leaderboardOptIn: Boolean(data.leaderboardOptIn),
          onlineStatusOptIn: Boolean(data.onlineStatusOptIn),
          isDemo: false,
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        setAuthError(`Authentication initialization error: ${msg}`);
        setProfile(null);
        setPendingRegistration(null);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Firestore real-time listeners ONLY when authenticated with real Firebase Auth (never in Demo Mode)
  useEffect(() => {
    if (!authReady || !isProductionAuthenticatedUser(firebaseUser, profile) || !firebaseUser || !profile) {
      return;
    }

    const uid = firebaseUser.uid;
    const unsubs: (() => void)[] = [];
    const activeInstId = activeInstitutionScopedId;
    const isSuperAdminRole = profile.role === 'super_admin';
    const isInstAdminRole =
      profile.role === 'institution_admin' || profile.role === 'admin' || isSuperAdminRole;
    const hasApprovedInstMembership =
      isSuperAdminRole ||
      (activeInstId !== 'unclassified' &&
        memberships.some((m) => m.institutionId === activeInstId && m.status === 'approved'));

    unsubs.push(
      onSnapshot(
        query(collection(db, 'quizAttempts'), where('userId', '==', uid)),
        (snap) => {
          const list: QuizAttempt[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              institutionId: data.institutionId,
              classId: data.classId,
              quizId: data.quizId,
              quizTitle: data.quizTitle,
              category: data.category,
              difficulty: data.difficulty,
              score: data.score,
              totalMarks: data.totalMarks,
              percentage: data.percentage,
              timeTakenSec: data.timeTakenSec,
              weakTopics: data.weakTopics || [],
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setQuizAttempts(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'quizAttempts')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'problemAttempts'), where('userId', '==', uid)),
        (snap) => {
          const list: ProblemAttempt[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              institutionId: data.institutionId,
              classId: data.classId,
              problemId: data.problemId,
              category: data.category,
              difficulty: data.difficulty,
              isCorrect: data.isCorrect,
              submittedAnswer: data.submittedAnswer,
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setProblemAttempts(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'problemAttempts')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'inspectionReports'), where('userId', '==', uid)),
        (snap) => {
          const list: InspectionReport[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              institutionId: data.institutionId,
              classId: data.classId,
              studentName: data.studentName,
              engineModel: data.engineModel,
              category: data.category,
              marksAwarded: data.marksAwarded,
              defectsIdentified: data.defectsIdentified,
              totalItems: data.totalItems,
              observations: data.observations,
              overallAssessment: data.overallAssessment,
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setInspectionReports(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'inspectionReports')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'plannerTasks'), where('userId', '==', uid)),
        (snap) => {
          const list: PlannerTask[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              title: data.title,
              subject: data.subject,
              dueDate: data.dueDate,
              targetMinutes: data.targetMinutes,
              completed: data.completed,
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setPlannerTasks(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'plannerTasks')
      )
    );

    const mapLeaderboardDoc = (id: string, data: Record<string, any>): LeaderboardEntry => ({
      uid: data.uid || id,
      fullName: data.fullName,
      studentId: data.studentId,
      university: data.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name,
      institutionId: data.institutionId,
      isPublicOptIn: Boolean(data.isPublicOptIn),
      course: data.course,
      xp: data.xp,
      totalMarks: data.totalMarks,
      quizzesCompleted: data.quizzesCompleted,
      avgQuizScore: data.avgQuizScore,
      problemsSolved: data.problemsSolved,
      inspectionsCompleted: data.inspectionsCompleted,
      streakDays: typeof data.streakDays === 'number' ? data.streakDays : 1,
      badges: data.badges || [],
      weeklyXp: data.weeklyXp || 0,
      monthlyXp: data.monthlyXp || 0,
    });

    if (isSuperAdminRole) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'leaderboard'), orderBy('xp', 'desc')),
          (snap) => {
            setRemoteLeaderboard(snap.docs.map((d) => mapLeaderboardDoc(d.id, d.data())));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
        )
      );
    } else {
      const mergedLeaderboard = new Map<string, LeaderboardEntry>();
      const flushLeaderboard = () => {
        setRemoteLeaderboard(
          Array.from(mergedLeaderboard.values()).sort((a, b) => b.xp - a.xp)
        );
      };

      unsubs.push(
        onSnapshot(
          query(collection(db, 'leaderboard'), where('isPublicOptIn', '==', true)),
          (snap) => {
            for (const d of snap.docs) {
              mergedLeaderboard.set(d.id, mapLeaderboardDoc(d.id, d.data()));
            }
            flushLeaderboard();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
        )
      );

      if (activeInstId !== 'unclassified' && hasApprovedInstMembership) {
        unsubs.push(
          onSnapshot(
            query(collection(db, 'leaderboard'), where('institutionId', '==', activeInstId)),
            (snap) => {
              for (const d of snap.docs) {
                mergedLeaderboard.set(d.id, mapLeaderboardDoc(d.id, d.data()));
              }
              flushLeaderboard();
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
          )
        );
      }

      unsubs.push(
        onSnapshot(
          doc(db, 'leaderboard', uid),
          (d) => {
            if (d.exists()) {
              mergedLeaderboard.set(d.id, mapLeaderboardDoc(d.id, d.data()));
              flushLeaderboard();
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `leaderboard/${uid}`)
        )
      );
    }

    unsubs.push(
      onSnapshot(
        query(collection(db, 'friendConnections'), where('users', 'array-contains', uid)),
        (snap) => {
          const list: FriendConnection[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              users: Array.isArray(data.users) ? data.users : [],
              requesterId: data.requesterId,
              recipientId: data.recipientId,
              requesterName: data.requesterName,
              recipientName: data.recipientName,
              requesterUniversity: data.requesterUniversity,
              recipientUniversity: data.recipientUniversity,
              requesterCourse: data.requesterCourse,
              recipientCourse: data.recipientCourse,
              status: data.status,
              studyNote: data.studyNote || '',
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setFriendConnections(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'friendConnections')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'directMessages'), where('participants', 'array-contains', uid)),
        (snap) => {
          const list: DirectMessage[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              threadId: data.threadId,
              participants: Array.isArray(data.participants) ? data.participants : [],
              senderId: data.senderId,
              senderName: data.senderName,
              senderRole: data.senderRole,
              recipientId: data.recipientId,
              recipientName: data.recipientName,
              institutionId: data.institutionId,
              body: data.body,
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setDirectMessages(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'directMessages')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'customChapters'), orderBy('title', 'asc')),
        (snap) => {
          const list: Chapter[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              number: 'Custom Module',
              title: data.title,
              category: data.category,
              estimatedMinutes: 30,
              objectives: data.objectives || [],
              definitions: [],
              subchapters: [
                {
                  id: `sub-${d.id}`,
                  title: 'Academy Notes',
                  explanation: data.summary,
                  workingPrinciple: 'Published via Academy Library',
                  keyComponents: [data.category],
                  maintenanceNotes: 'Verify tolerances against current AMM.',
                },
              ],
              summary: data.summary,
              revisionQuestions: [],
              verifiedAgainstSyllabus: Boolean(data.verifiedAgainstSyllabus),
              isCustom: true,
              institutionId: data.institutionId,
              classId: data.classId,
            };
          });
          setCustomChapters(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'customChapters')
      )
    );

    const forumReplyUnsubs = new Map<string, () => void>();
    const parentForumUnsub = onSnapshot(
      query(collection(db, 'forumPosts'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list: ForumPost[] = snap.docs.map((d) => {
          const data = d.data();
          const voters = Array.isArray(data.helpfulVoterIds)
            ? data.helpfulVoterIds.filter((v): v is string => typeof v === 'string')
            : [];
          return {
            id: d.id,
            authorId: data.authorId,
            institutionId: data.institutionId,
            authorName: data.authorName,
            authorRole: data.authorRole,
            title: data.title,
            body: data.body,
            category: data.category,
            isAnnouncement: Boolean(data.isAnnouncement),
            helpfulCount: typeof data.helpfulCount === 'number' ? data.helpfulCount : voters.length,
            helpfulVoterIds: voters,
            repliesCount: typeof data.repliesCount === 'number' ? data.repliesCount : 0,
            createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
          };
        });
        setForumPosts([...list, ...INITIAL_FORUM_POSTS]);

        const activePostIds = new Set(list.map((p) => p.id));
        for (const [existingPostId, unsubReply] of forumReplyUnsubs.entries()) {
          if (!activePostIds.has(existingPostId)) {
            unsubReply();
            forumReplyUnsubs.delete(existingPostId);
          }
        }

        for (const p of list) {
          if (!forumReplyUnsubs.has(p.id)) {
            const replyUnsub = onSnapshot(
              query(collection(db, 'forumPosts', p.id, 'replies'), orderBy('createdAt', 'asc')),
              (rSnap) => {
                const replies: ForumReply[] = rSnap.docs.map((rd) => {
                  const rData = rd.data();
                  return {
                    id: rd.id,
                    postId: String(rData.postId || p.id),
                    authorId: String(rData.authorId || ''),
                    authorName: String(rData.authorName || 'Student'),
                    authorRole: (rData.authorRole || 'student') as UserRole,
                    body: String(rData.body || ''),
                    createdAt: rData.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                  };
                });
                setForumRepliesByPost((prev) => ({
                  ...prev,
                  [p.id]: replies,
                }));
              },
              (err) => handleFirestoreError(err, OperationType.LIST, `forumPosts/${p.id}/replies`)
            );
            forumReplyUnsubs.set(p.id, replyUnsub);
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'forumPosts')
    );

    unsubs.push(() => {
      parentForumUnsub();
      for (const unsubReply of forumReplyUnsubs.values()) {
        unsubReply();
      }
      forumReplyUnsubs.clear();
    });

    const quizSubUnsubs = new Map<string, () => void>();
    const quizSubQuestions = new Map<string, QuizQuestion[]>();
    let latestQuizDocs: Array<{ id: string; data: Record<string, any> }> = [];

    const rebuildCustomQuizzes = () => {
      const list: QuizSet[] = latestQuizDocs.map(({ id, data }) => {
        const cat = String(data.category || 'Turbine Theory');
        const subQs = quizSubQuestions.get(id);
        const legacyQuestions = Array.isArray(data.questions) ? data.questions : [];
        const hydratedQuestions = subQs && subQs.length > 0 ? subQs : legacyQuestions;
        return {
          id,
          title: data.title,
          category: cat,
          difficulty: data.difficulty || 'Intermediate',
          timeLimitMin: typeof data.timeLimitMin === 'number' ? data.timeLimitMin : 10,
          questions: hydratedQuestions,
          isCustom: true,
          institutionId: data.institutionId,
          classId: data.classId,
        };
      });
      setCustomQuizzes(list);
    };

    const parentQuizUnsub = onSnapshot(
      collection(db, 'customQuizzes'),
      (snap) => {
        latestQuizDocs = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
        const activeIds = new Set(latestQuizDocs.map((q) => q.id));

        for (const [existingQuizId, unsubSub] of quizSubUnsubs.entries()) {
          if (!activeIds.has(existingQuizId)) {
            unsubSub();
            quizSubUnsubs.delete(existingQuizId);
            quizSubQuestions.delete(existingQuizId);
          }
        }

        for (const qDoc of latestQuizDocs) {
          if (!quizSubUnsubs.has(qDoc.id)) {
            const subUnsub = onSnapshot(
              query(collection(db, 'customQuizzes', qDoc.id, 'questions'), orderBy('orderIndex', 'asc')),
              (qSnap) => {
                const subList: QuizQuestion[] = qSnap.docs.map((qd) => {
                  const qdData = qd.data();
                  return {
                    id: String(qdData.id || qd.id),
                    format: qdData.format,
                    topic: String(qdData.topic || 'Turbine Theory'),
                    prompt: String(qdData.prompt || ''),
                    options: Array.isArray(qdData.options) ? qdData.options : undefined,
                    matchingPairs: Array.isArray(qdData.matchingPairs) ? qdData.matchingPairs : undefined,
                    sequenceItems: Array.isArray(qdData.sequenceItems) ? qdData.sequenceItems : undefined,
                    acceptableAnswers: Array.isArray(qdData.acceptableAnswers)
                      ? qdData.acceptableAnswers
                      : undefined,
                    image: typeof qdData.image === 'string' ? qdData.image : undefined,
                    imageAttribution:
                      typeof qdData.imageAttribution === 'string' ? qdData.imageAttribution : undefined,
                    correctAnswer: String(qdData.correctAnswer || ''),
                    explanation: String(qdData.explanation || ''),
                    marks: typeof qdData.marks === 'number' ? qdData.marks : 10,
                  };
                });
                quizSubQuestions.set(qDoc.id, subList);
                rebuildCustomQuizzes();
              },
              (err) => handleFirestoreError(err, OperationType.LIST, `customQuizzes/${qDoc.id}/questions`)
            );
            quizSubUnsubs.set(qDoc.id, subUnsub);
          }
        }

        rebuildCustomQuizzes();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'customQuizzes')
    );

    unsubs.push(() => {
      parentQuizUnsub();
      for (const unsubSub of quizSubUnsubs.values()) {
        unsubSub();
      }
      quizSubUnsubs.clear();
    });

    unsubs.push(
      onSnapshot(
        query(collection(db, 'userBlocks'), where('userId', '==', uid)),
        (snap) => {
          const remoteBlocked = snap.docs
            .map((d) => String(d.data().blockedUid || ''))
            .filter(Boolean);
          setBlockedUids(remoteBlocked);
          try {
            window.localStorage.setItem(`aerolearn_blocked_${uid}`, JSON.stringify(remoteBlocked));
          } catch {
            // Ignore storage error
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'userBlocks')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'safetyReports'), where('reporterUid', '==', uid)),
        (snap) => {
          setSafetyReportQueue(
            snap.docs.map((d) => {
              const rd = d.data();
              return {
                id: d.id,
                reporterUid: String(rd.reporterUid || uid),
                targetUid: String(rd.targetUid || ''),
                targetName: String(rd.targetName || ''),
                contextType: rd.contextType,
                reasonCategory: rd.reasonCategory,
                details: String(rd.details || ''),
                messageSnippet: typeof rd.messageSnippet === 'string' ? rd.messageSnippet : undefined,
                createdAt: rd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'safetyReports')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'institutionMemberships'), where('uid', '==', uid)),
        (snap) => {
          setMemberships(
            snap.docs.map((d) => {
              const md = d.data();
              return {
                id: d.id,
                uid: md.uid,
                institutionId: md.institutionId,
                role: md.role as UserRole,
                departmentId: md.departmentId,
                status: md.status,
                approvedBy: md.approvedBy,
                createdAt: md.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'institutionMemberships')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'institutions'),
        (snap) => {
          setInstitutions(
            snap.docs.map((d) => {
              const idata = d.data();
              return {
                id: d.id,
                name: idata.name,
                code: idata.code,
                type: idata.type,
                location: idata.location,
                status: idata.status,
                adminUids: idata.adminUids || [],
                createdAt: idata.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                updatedAt: idata.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'institutions')
      )
    );

    // Scoped Registration Requests
    if (isSuperAdminRole) {
      unsubs.push(
        onSnapshot(
          collection(db, 'registrationRequests'),
          (snap) => {
            setRegistrationRequests(
              snap.docs.map((d) => {
                const rd = d.data();
                return {
                  id: d.id,
                  userId: rd.userId,
                  userEmail: rd.userEmail,
                  fullName: rd.fullName,
                  role: rd.role,
                  institutionId: rd.institutionId,
                  requestType: rd.requestType,
                  requestedUniversity: rd.requestedUniversity,
                  requestedCourse: rd.requestedCourse,
                  requestedSemester: rd.requestedSemester,
                  requestedStudentId: rd.requestedStudentId,
                  status: rd.status,
                  reason: rd.reason,
                  reviewedBy: rd.reviewedBy,
                  reviewedAt: rd.reviewedAt?.toDate?.()?.toISOString(),
                  createdAt: rd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'registrationRequests')
        )
      );
    } else if ((isInstAdminRole || isSuperAdminRole) && activeInstId !== 'unclassified') {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'registrationRequests'), where('institutionId', '==', activeInstId)),
          (snap) => {
            setRegistrationRequests(
              snap.docs.map((d) => {
                const rd = d.data();
                return {
                  id: d.id,
                  userId: rd.userId,
                  userEmail: rd.userEmail,
                  fullName: rd.fullName,
                  role: rd.role,
                  institutionId: rd.institutionId,
                  requestType: rd.requestType,
                  requestedUniversity: rd.requestedUniversity,
                  requestedCourse: rd.requestedCourse,
                  requestedSemester: rd.requestedSemester,
                  requestedStudentId: rd.requestedStudentId,
                  status: rd.status,
                  reason: rd.reason,
                  reviewedBy: rd.reviewedBy,
                  reviewedAt: rd.reviewedAt?.toDate?.()?.toISOString(),
                  createdAt: rd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'registrationRequests')
        )
      );
    } else {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'registrationRequests'), where('userId', '==', uid)),
          (snap) => {
            setRegistrationRequests(
              snap.docs.map((d) => {
                const rd = d.data();
                return {
                  id: d.id,
                  userId: rd.userId,
                  userEmail: rd.userEmail,
                  fullName: rd.fullName,
                  role: rd.role,
                  institutionId: rd.institutionId,
                  requestType: rd.requestType,
                  requestedUniversity: rd.requestedUniversity,
                  requestedCourse: rd.requestedCourse,
                  requestedSemester: rd.requestedSemester,
                  requestedStudentId: rd.requestedStudentId,
                  status: rd.status,
                  reason: rd.reason,
                  reviewedBy: rd.reviewedBy,
                  reviewedAt: rd.reviewedAt?.toDate?.()?.toISOString(),
                  createdAt: rd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'registrationRequests')
        )
      );
    }

    // Scoped Classes, Subjects, and Announcements (Admin Portal)
    const classesQuery =
      isSuperAdminRole && activeInstId === 'unclassified'
        ? collection(db, 'academicClasses')
        : (isInstAdminRole || isSuperAdminRole) && activeInstId !== 'unclassified'
          ? query(collection(db, 'academicClasses'), where('institutionId', '==', activeInstId))
          : query(collection(db, 'academicClasses'), where('studentUids', 'array-contains', uid));

    unsubs.push(
      onSnapshot(
        classesQuery,
        (snap) => {
          setClasses(
            snap.docs.map((d) => {
              const cd = d.data();
              return {
                id: d.id,
                institutionId: cd.institutionId,
                name: cd.name,
                programme: cd.programme,
                semester: cd.semester,
                lecturerUids: cd.lecturerUids || [],
                studentUids: cd.studentUids || [],
                capacity: cd.capacity || 40,
                createdAt: cd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'academicClasses')
      )
    );

    if (isSuperAdminRole || activeInstId !== 'unclassified') {
      const subjectsQuery =
        isSuperAdminRole && activeInstId === 'unclassified'
          ? collection(db, 'subjects')
          : query(collection(db, 'subjects'), where('institutionId', '==', activeInstId));
      unsubs.push(
        onSnapshot(
          subjectsQuery,
          (snap) => {
            setSubjects(
              snap.docs.map((d) => {
                const sd = d.data();
                return {
                  id: d.id,
                  institutionId: sd.institutionId,
                  code: sd.code,
                  name: sd.name,
                  programme: sd.programme,
                  semester: sd.semester,
                  lecturerUid: sd.lecturerUid,
                  createdAt: sd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'subjects')
        )
      );

      const announcementsQuery =
        isSuperAdminRole && activeInstId === 'unclassified'
          ? collection(db, 'announcements')
          : query(collection(db, 'announcements'), where('institutionId', '==', activeInstId));
      unsubs.push(
        onSnapshot(
          announcementsQuery,
          (snap) => {
            setAnnouncements(
              snap.docs.map((d) => {
                const and = d.data();
                return {
                  id: d.id,
                  institutionId: and.institutionId,
                  targetScope: and.targetScope,
                  targetId: and.targetId,
                  title: and.title,
                  body: and.body,
                  authorId: and.authorId,
                  authorName: and.authorName,
                  authorRole: and.authorRole,
                  createdAt: and.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'announcements')
        )
      );
    }

    if (isInstAdminRole) {
      const usersQuery = isSuperAdminRole
        ? collection(db, 'users')
        : activeInstId !== 'unclassified'
          ? query(collection(db, 'users'), where('institutionId', '==', activeInstId))
          : query(collection(db, 'users'), where('uid', '==', uid));
      unsubs.push(
        onSnapshot(
          usersQuery,
          (snap) => {
            setUsersDirectory(
              snap.docs.map((d) => {
                const u = d.data();
                return {
                  uid: u.uid || d.id,
                  email: u.email || '',
                  fullName: u.fullName || '',
                  studentId: u.studentId || '',
                  university: u.university || '',
                  institutionId: u.institutionId,
                  course: u.course || '',
                  semester: u.semester || '',
                  role: (u.role || 'student') as UserRole,
                  photoUrl: u.photoUrl || '',
                  streakDays: u.streakDays || 1,
                  learningHours: u.learningHours || 1,
                  completedChapters: u.completedChapters || [],
                  bookmarkedNotes: u.bookmarkedNotes || [],
                  bookmarkedComponents: u.bookmarkedComponents || [],
                  leaderboardOptIn: Boolean(u.leaderboardOptIn),
                  onlineStatusOptIn: Boolean(u.onlineStatusOptIn),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );

      const auditQuery = isSuperAdminRole
        ? query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'))
        : activeInstId !== 'unclassified'
          ? query(collection(db, 'auditLogs'), where('institutionId', '==', activeInstId))
          : null;
      if (auditQuery) {
        unsubs.push(
          onSnapshot(
            auditQuery,
            (snap) => {
              const logs = snap.docs.map((d) => {
                const ld = d.data();
                return {
                  id: d.id,
                  adminId: ld.adminId,
                  institutionId: ld.institutionId,
                  action: ld.action,
                  targetId: ld.targetId,
                  targetName: ld.targetName,
                  previousValue: ld.previousValue,
                  updatedValue: ld.updatedValue,
                  result: ld.result,
                  createdAt: ld.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              });
              setAuditLogs(logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'auditLogs')
          )
        );
      }
    }

    return () => unsubs.forEach((u) => u());
  }, [authReady, firebaseUser, profile?.uid, profile?.role, profile?.isDemo, activeInstitutionScopedId]);

  const allChapters = useMemo(() => [...CHAPTERS, ...customChapters], [customChapters]);
  const allQuizzes = useMemo(() => [...QUIZ_SETS, ...customQuizzes], [customQuizzes]);

  const currentUserStats = useMemo(() => {
    if (!profile) {
      return {
        quizzesCompleted: 0,
        avgQuizScore: 0,
        problemsSolved: 0,
        problemAccuracy: 0,
        inspectionsCompleted: 0,
        totalMarks: 0,
        xp: 0,
        badges: [] as string[],
      };
    }
    return computeUserStats(
      quizAttempts,
      problemAttempts,
      inspectionReports,
      profile.completedChapters,
      profile.streakDays
    );
  }, [profile, quizAttempts, problemAttempts, inspectionReports]);

  const careerRankEvaluation = useMemo(() => {
    if (!profile) return null;
    return evaluateCareerRank({
      profile,
      chapters: allChapters,
      quizAttempts,
      problemAttempts,
      inspectionReports,
    });
  }, [profile, allChapters, quizAttempts, problemAttempts, inspectionReports]);

  const currentLeaderboardEntry: LeaderboardEntry | null = useMemo(() => {
    if (!profile) return null;
    return {
      uid: profile.uid,
      fullName: profile.fullName,
      studentId: profile.studentId,
      university: profile.university,
      course: profile.course,
      xp: currentUserStats.xp,
      totalMarks: currentUserStats.totalMarks,
      quizzesCompleted: currentUserStats.quizzesCompleted,
      avgQuizScore: currentUserStats.avgQuizScore,
      problemsSolved: currentUserStats.problemsSolved,
      inspectionsCompleted: currentUserStats.inspectionsCompleted,
      streakDays: profile.streakDays,
      badges: currentUserStats.badges,
      weeklyXp: Math.round(currentUserStats.xp * 0.45),
      monthlyXp: currentUserStats.xp,
      isDemo: profile.isDemo,
    };
  }, [profile, currentUserStats]);

  const rankedLeaderboard = useMemo(() => {
    if (!currentLeaderboardEntry) return [];
    const baseEntries = profile?.isDemo ? SAMPLE_LEADERBOARD : remoteLeaderboard;
    return buildRankedLeaderboard(baseEntries, currentLeaderboardEntry, leaderboardTimeframe);
  }, [profile?.isDemo, remoteLeaderboard, currentLeaderboardEntry, leaderboardTimeframe]);

  const myRank = useMemo(() => {
    if (!profile) return 1;
    const idx = rankedLeaderboard.findIndex((e) => e.uid === profile.uid);
    return idx >= 0 ? idx + 1 : 1;
  }, [rankedLeaderboard, profile]);

  const syncLeaderboardToFirestore = async (
    nextCompletedChapters: string[],
    nextQuizAttempts: QuizAttempt[],
    nextProblemAttempts: ProblemAttempt[],
    nextInspections: InspectionReport[],
    nextStreakDays?: number
  ) => {
    if (!profile || profile.isDemo || !firebaseUser) return;
    const streakVal = typeof nextStreakDays === 'number' ? nextStreakDays : profile.streakDays;
    const computed = computeUserStats(
      nextQuizAttempts,
      nextProblemAttempts,
      nextInspections,
      nextCompletedChapters,
      streakVal
    );
    try {
      await updateDoc(doc(db, 'leaderboard', profile.uid), {
        fullName: profile.fullName,
        xp: computed.xp,
        totalMarks: computed.totalMarks,
        quizzesCompleted: computed.quizzesCompleted,
        avgQuizScore: computed.avgQuizScore,
        problemsSolved: computed.problemsSolved,
        inspectionsCompleted: computed.inspectionsCompleted,
        streakDays: streakVal,
        badges: computed.badges,
        weeklyXp: Math.round(computed.xp * 0.45),
        monthlyXp: computed.xp,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leaderboard/${profile.uid}`);
    }
  };

  const handleGoogleLogin = async (
    onboarding: LoginOnboardingSelection,
    options?: { preferRedirect?: boolean }
  ) => {
    setAuthLoading(true);
    setAuthError(null);
    // Clear any leftover local demo session state before real Google authentication
    setProfile(null);
    setQuizAttempts([]);
    setProblemAttempts([]);
    setInspectionReports([]);
    setFriendConnections([]);
    setDirectMessages([]);
    setPlannerTasks([]);
    setRegistrationRequests([]);
    setAuditLogs([]);
    setUsersDirectory([]);
    setMemberships([]);
    setActiveMembershipId('');

    pendingOnboardingRef.current = onboarding;
    savePendingOnboarding(onboarding);
    try {
      await signInWithGoogle(options);
    } catch (err) {
      pendingOnboardingRef.current = null;
      clearPendingOnboarding();
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in popup was cancelled or blocked.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCompleteOnboarding = async (values: {
    fullName: string;
    studentId: string;
    university: string;
    course: string;
    semester: string;
  }) => {
    if (!pendingRegistration) return;
    setOnboardingSubmitting(true);
    setOnboardingError(null);
    const { user, resolvedRole } = pendingRegistration;
    const instId = normalizeInstitutionId(values.university);

    try {
      const firestoreProfilePayload = buildFirestoreUserProfilePayload({
        uid: user.uid,
        email: user.email || 'student@aerolearn.edu',
        fullName: values.fullName,
        studentId: values.studentId,
        university: values.university,
        institutionId: instId,
        course: values.course,
        semester: values.semester,
        role: resolvedRole === 'super_admin' ? 'super_admin' : 'student',
        photoUrl: user.photoURL || '',
        leaderboardOptIn: false,
        onlineStatusOptIn: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'users', user.uid), firestoreProfilePayload);

      await setDoc(
        doc(db, 'leaderboard', user.uid),
        buildFirestoreLeaderboardPayload({
          uid: user.uid,
          fullName: values.fullName,
          studentId: values.studentId,
          university: values.university,
          institutionId: instId,
          isPublicOptIn: false,
          course: values.course,
          streakDays: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      if (instId !== 'unclassified') {
        try {
          await setDoc(doc(db, 'institutionMemberships', `${user.uid}_${instId}`), {
            uid: user.uid,
            institutionId: instId,
            role: resolvedRole === 'super_admin' ? 'super_admin' : 'student',
            status: 'approved',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Ignore non-critical membership bootstrap failure
        }
      }

      setPendingRegistration(null);
      setProfile({
        uid: firestoreProfilePayload.uid,
        email: firestoreProfilePayload.email,
        fullName: firestoreProfilePayload.fullName,
        studentId: firestoreProfilePayload.studentId,
        university: firestoreProfilePayload.university,
        institutionId: firestoreProfilePayload.institutionId,
        course: firestoreProfilePayload.course,
        semester: firestoreProfilePayload.semester,
        role: firestoreProfilePayload.role,
        photoUrl: firestoreProfilePayload.photoUrl,
        streakDays: firestoreProfilePayload.streakDays,
        learningHours: firestoreProfilePayload.learningHours,
        completedChapters: [],
        bookmarkedNotes: [],
        bookmarkedComponents: [],
        leaderboardOptIn: false,
        onlineStatusOptIn: false,
        isDemo: false,
      });
    } catch (err) {
      setOnboardingError(
        err instanceof Error ? err.message : 'Could not save campus registration.'
      );
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
    } finally {
      setOnboardingSubmitting(false);
    }
  };

  const handleDemoLogin = async (
    role: UserRole,
    customName?: string,
    customId?: string,
    customCourse?: string,
    customUniversity?: string
  ) => {
    // Isolate Demo Mode: sign out of any real Firebase Auth session first
    if (auth.currentUser) {
      await signOutUser();
    }
    setPendingRegistration(null);
    setRemoteLeaderboard([]);

    const safeDemoRole: UserRole = role === 'admin' ? 'admin' : 'student';
    const resolvedUid = `demo-${safeDemoRole}`;
    const resolvedUniversity = customUniversity || MALAYSIAN_IPTA_UNIVERSITIES[0].name;
    const resolvedInstId = normalizeInstitutionId(resolvedUniversity);
    const resolvedCourse = customCourse || MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0];
    const resolvedName =
      customName?.trim() ||
      (safeDemoRole === 'admin' ? 'Demo Admin Preview' : 'Demo Student Preview');

    const demoProfile: UserProfile = {
      uid: resolvedUid,
      email: `${safeDemoRole}@demo-sandbox.local`,
      fullName: resolvedName,
      studentId:
        customId?.trim() || (safeDemoRole === 'student' ? 'DEMO-STU-01' : `DEMO-${safeDemoRole.toUpperCase()}`),
      university: resolvedUniversity,
      institutionId: resolvedInstId,
      course: resolvedCourse,
      semester: 'Semester 4',
      role: safeDemoRole,
      photoUrl: '',
      streakDays: 6,
      learningHours: 14.5,
      completedChapters: ['ch-01', 'ch-05'],
      bookmarkedNotes: ['ch-01'],
      bookmarkedComponents: ['cfm-fan'],
      leaderboardOptIn: false,
      onlineStatusOptIn: false,
      isDemo: true,
    };
    setProfile(demoProfile);
    setQuizAttempts(SAMPLE_DEMO_QUIZ_ATTEMPTS);
    setProblemAttempts(SAMPLE_DEMO_PROBLEM_ATTEMPTS);
    setInspectionReports([]);
    setFriendConnections(
      INITIAL_DEMO_CONNECTIONS.map((conn) => ({
        ...conn,
        users: conn.users.map((u) => (u === 'demo-student' ? resolvedUid : u)),
        requesterId: conn.requesterId === 'demo-student' ? resolvedUid : conn.requesterId,
        recipientId: conn.recipientId === 'demo-student' ? resolvedUid : conn.recipientId,
        requesterName:
          conn.requesterId === 'demo-student' ? resolvedName : conn.requesterName,
        recipientName:
          conn.recipientId === 'demo-student' ? resolvedName : conn.recipientName,
        requesterUniversity:
          conn.requesterId === 'demo-student' ? resolvedUniversity : conn.requesterUniversity,
        recipientUniversity:
          conn.recipientId === 'demo-student' ? resolvedUniversity : conn.recipientUniversity,
      }))
    );
    setDirectMessages(
      INITIAL_DEMO_MESSAGES.map((msg) => ({
        ...msg,
        participants: msg.participants.map((u) => (u === 'demo-student' ? resolvedUid : u)),
        recipientId: msg.recipientId === 'demo-student' ? resolvedUid : msg.recipientId,
        recipientName: msg.recipientId === 'demo-student' ? resolvedName : msg.recipientName,
      }))
    );
    setPlannerTasks([
      {
        id: 'demo-pt-1',
        userId: demoProfile.uid,
        title: 'Review Chapter 06: 400 Hz Aircraft Electrical Systems',
        subject: 'Electrical Fundamentals',
        dueDate: '2026-12-01',
        targetMinutes: 45,
        completed: false,
        createdAt: new Date().toISOString(),
      },
    ]);
    setRegistrationRequests([]);
    setAuditLogs([
      {
        id: 'demo-log-1',
        adminId: 'demo-admin',
        institutionId: resolvedInstId !== 'unclassified' ? resolvedInstId : 'uthm',
        action: 'DEMO_SANDBOX_INITIALIZED',
        targetId: 'demo',
        targetName: 'AeroLearn Sandbox Preview',
        result: 'success',
        createdAt: new Date().toISOString(),
      },
    ]);
    setActiveView('dashboard');
  };

  const handleLogout = async () => {
    if (firebaseUser || auth.currentUser) {
      await signOutUser();
    }
    clearPendingOnboarding();
    setPendingRegistration(null);
    setProfile(null);
    setAuthError(null);
    setQuizAttempts([]);
    setProblemAttempts([]);
    setInspectionReports([]);
    setFriendConnections([]);
    setDirectMessages([]);
    setRemoteLeaderboard([]);
    setPlannerTasks([]);
    setRegistrationRequests([]);
    setAuditLogs([]);
    setUsersDirectory([]);
    setMemberships([]);
    setActiveMembershipId('');
  };

  const pushNotification = (title: string, detail: string, targetView?: ViewId) => {
    setNotifications((prev) => [
      { id: `notif-${Date.now()}`, title, detail, timeLabel: 'Just now', unread: true, targetView },
      ...prev.slice(0, 8),
    ]);
  };

  const todayKey = new Date().toISOString().slice(0, 10);
  const checkedInToday = useMemo(() => {
    if (!profile || profile.isDemo) return false;
    try {
      return window.localStorage.getItem(`aerolearn_checkin_${profile.uid}`) === todayKey;
    } catch {
      return false;
    }
  }, [profile, todayKey]);

  const handleLogDailyStudy = async () => {
    if (!profile) return;
    if (!profile.isDemo && checkedInToday) return;

    const nextStreak = Math.min(profile.streakDays + 1, 10000);
    const nextHours = Number((profile.learningHours + 0.5).toFixed(1));
    setProfile({ ...profile, streakDays: nextStreak, learningHours: nextHours });

    if (!profile.isDemo) {
      try {
        window.localStorage.setItem(`aerolearn_checkin_${profile.uid}`, todayKey);
      } catch {
        // Ignore storage restrictions
      }
    }

    const hitMilestone = STREAK_MILESTONES.find((m) => m.days === nextStreak);
    if (hitMilestone) {
      pushNotification(
        `Streak Milestone: ${hitMilestone.title}`,
        hitMilestone.reward,
        'dashboard'
      );
    } else {
      pushNotification(
        'Daily Study Check-In Logged (+25 XP)',
        `Study streak extended to ${nextStreak} consecutive days.`,
        'dashboard'
      );
    }

    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          streakDays: nextStreak,
          learningHours: nextHours,
          updatedAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(
          profile.completedChapters,
          quizAttempts,
          problemAttempts,
          inspectionReports,
          nextStreak
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    }
  };

  const handleToggleChapterComplete = async (chapterId: string) => {
    if (!profile) return;
    const exists = profile.completedChapters.includes(chapterId);
    const nextCompleted = exists
      ? profile.completedChapters.filter((id) => id !== chapterId)
      : [...profile.completedChapters, chapterId];

    setProfile({ ...profile, completedChapters: nextCompleted });
    if (!exists) {
      let alreadyRewarded = false;
      try {
        const raw = window.localStorage.getItem(`aerolearn_rewarded_ch_${profile.uid}`);
        const list = raw ? (JSON.parse(raw) as string[]) : [];
        alreadyRewarded = Array.isArray(list) && list.includes(chapterId);
        if (!alreadyRewarded) {
          window.localStorage.setItem(
            `aerolearn_rewarded_ch_${profile.uid}`,
            JSON.stringify([...list, chapterId])
          );
        }
      } catch {
        // Ignore storage errors
      }
      if (!alreadyRewarded) {
        playSound('xp');
        pushNotification('Chapter Completed (+120 XP)', `Completed ${chapterId} in Chapter Notes.`, 'my-progress');
      }
    }

    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          completedChapters: nextCompleted,
          updatedAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(nextCompleted, quizAttempts, problemAttempts, inspectionReports);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    }
  };

  const handleToggleBookmarkNote = async (chapterId: string) => {
    if (!profile) return;
    const next = profile.bookmarkedNotes.includes(chapterId)
      ? profile.bookmarkedNotes.filter((id) => id !== chapterId)
      : [...profile.bookmarkedNotes, chapterId];
    setProfile({ ...profile, bookmarkedNotes: next });
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          bookmarkedNotes: next,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    }
  };

  const handleToggleBookmarkComp = async (compId: string) => {
    if (!profile) return;
    const next = profile.bookmarkedComponents.includes(compId)
      ? profile.bookmarkedComponents.filter((id) => id !== compId)
      : [...profile.bookmarkedComponents, compId];
    setProfile({ ...profile, bookmarkedComponents: next });
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          bookmarkedComponents: next,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    }
  };

  const handleRecordQuizAttempt = async (
    attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>
  ) => {
    if (!profile) return;
    const id = `qa_${Date.now()}`;
    const newAttempt: QuizAttempt = {
      ...attempt,
      id,
      userId: profile.uid,
      createdAt: new Date().toISOString(),
    };
    const nextList = [...quizAttempts, newAttempt];
    setQuizAttempts(nextList);
    pushNotification(
      `Quiz Graded: ${attempt.percentage}%`,
      `${attempt.quizTitle} recorded to Weakness Analysis & Leaderboard.`,
      'weakness-analysis'
    );

    if (!profile.isDemo && firebaseUser) {
      const instId = activeInstitutionScopedId !== 'unclassified' ? activeInstitutionScopedId : undefined;
      try {
        await setDoc(doc(db, 'quizAttempts', id), {
          userId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          quizId: attempt.quizId,
          quizTitle: attempt.quizTitle,
          category: attempt.category,
          difficulty: attempt.difficulty,
          score: attempt.score,
          totalMarks: attempt.totalMarks,
          percentage: attempt.percentage,
          timeTakenSec: attempt.timeTakenSec,
          weakTopics: attempt.weakTopics,
          createdAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(
          profile.completedChapters,
          nextList,
          problemAttempts,
          inspectionReports
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `quizAttempts/${id}`);
      }
    }
  };

  const handleRecordProblemAttempt = async (
    attempt: Omit<ProblemAttempt, 'id' | 'userId' | 'createdAt'>
  ) => {
    if (!profile) return;
    const id = `pa_${Date.now()}`;
    const newAttempt: ProblemAttempt = {
      ...attempt,
      id,
      userId: profile.uid,
      createdAt: new Date().toISOString(),
    };
    const nextList = [...problemAttempts, newAttempt];
    setProblemAttempts(nextList);

    if (!profile.isDemo && firebaseUser) {
      const instId = activeInstitutionScopedId !== 'unclassified' ? activeInstitutionScopedId : undefined;
      try {
        await setDoc(doc(db, 'problemAttempts', id), {
          userId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          problemId: attempt.problemId,
          category: attempt.category,
          difficulty: attempt.difficulty,
          isCorrect: attempt.isCorrect,
          submittedAnswer: attempt.submittedAnswer,
          createdAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(
          profile.completedChapters,
          quizAttempts,
          nextList,
          inspectionReports
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `problemAttempts/${id}`);
      }
    }
  };

  const handleSubmitInspectionReport = async (
    report: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'>
  ) => {
    if (!profile) return;
    const id = `ir_${Date.now()}`;
    const newRep: InspectionReport = {
      ...report,
      id,
      userId: profile.uid,
      createdAt: new Date().toISOString(),
    };
    const nextList = [newRep, ...inspectionReports];
    setInspectionReports(nextList);
    pushNotification(
      'Simulated Inspection Logged',
      `${report.engineModel} · Score ${report.marksAwarded}%`,
      'engine-inspection'
    );

    if (!profile.isDemo && firebaseUser) {
      const instId = activeInstitutionScopedId !== 'unclassified' ? activeInstitutionScopedId : undefined;
      try {
        await setDoc(doc(db, 'inspectionReports', id), {
          userId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          studentName: report.studentName,
          engineModel: report.engineModel,
          category: report.category,
          marksAwarded: report.marksAwarded,
          defectsIdentified: report.defectsIdentified,
          totalItems: report.totalItems,
          observations: report.observations,
          overallAssessment: report.overallAssessment,
          createdAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(
          profile.completedChapters,
          quizAttempts,
          problemAttempts,
          nextList
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `inspectionReports/${id}`);
      }
    }
  };

  const handleAddPlannerTask = async (
    task: Omit<PlannerTask, 'id' | 'userId' | 'createdAt'>
  ) => {
    if (!profile) return;
    const id = `pt_${Date.now()}`;
    const newTask: PlannerTask = {
      ...task,
      id,
      userId: profile.uid,
      createdAt: new Date().toISOString(),
    };
    setPlannerTasks((prev) => [newTask, ...prev]);

    if (!profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'plannerTasks', id), {
          userId: profile.uid,
          title: task.title,
          subject: task.subject,
          dueDate: task.dueDate,
          targetMinutes: task.targetMinutes,
          completed: task.completed,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `plannerTasks/${id}`);
      }
    }
  };

  const handleTogglePlannerTask = async (taskId: string) => {
    const target = plannerTasks.find((t) => t.id === taskId);
    if (!target || !profile) return;
    const nextCompleted = !target.completed;
    setPlannerTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, completed: nextCompleted } : t))
    );
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'plannerTasks', taskId), {
          completed: nextCompleted,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `plannerTasks/${taskId}`);
      }
    }
  };

  const handleDeletePlannerTask = async (taskId: string) => {
    if (!profile) return;
    setPlannerTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (!profile.isDemo && firebaseUser) {
      try {
        await deleteDoc(doc(db, 'plannerTasks', taskId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `plannerTasks/${taskId}`);
      }
    }
  };

  const handleAddForumPost = async (
    post: Omit<ForumPost, 'id' | 'authorId' | 'authorName' | 'authorRole' | 'createdAt'>
  ) => {
    if (!profile) return;
    const id = `fp_${Date.now()}`;
    const newPost: ForumPost = {
      ...post,
      id,
      authorId: profile.uid,
      authorName: profile.fullName,
      authorRole: profile.role,
      helpfulCount: 0,
      helpfulVoterIds: [],
      repliesCount: 0,
      createdAt: new Date().toISOString(),
    };
    setForumPosts((prev) => [newPost, ...prev]);

    if (!profile.isDemo && firebaseUser) {
      const resolvedInst =
        activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : resolveProfileInstitutionId(profile);
      const instId = resolvedInst !== 'unclassified' ? resolvedInst : undefined;
      try {
        await setDoc(doc(db, 'forumPosts', id), {
          authorId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          authorName: profile.fullName,
          authorRole: profile.role,
          title: post.title,
          body: post.body,
          category: post.category,
          isAnnouncement: post.isAnnouncement,
          helpfulCount: 0,
          helpfulVoterIds: [],
          repliesCount: 0,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `forumPosts/${id}`);
      }
    }
  };

  const handleAddForumReply = async (postId: string, body: string) => {
    if (!profile || !body.trim()) return;
    const replyId = `fr_${Date.now()}`;
    const newReply: ForumReply = {
      id: replyId,
      postId,
      authorId: profile.uid,
      authorName: profile.fullName,
      authorRole: profile.role,
      body: body.trim().slice(0, 600),
      createdAt: new Date().toISOString(),
    };
    setForumRepliesByPost((prev) => ({
      ...prev,
      [postId]: [...(prev[postId] || []), newReply],
    }));
    setForumPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, repliesCount: (p.repliesCount || 0) + 1 } : p))
    );

    if (!profile.isDemo && firebaseUser && !postId.startsWith('init-')) {
      try {
        const nextCount = (forumRepliesByPost[postId]?.length || 0) + 1;
        const batch = writeBatch(db);
        batch.set(doc(db, 'forumPosts', postId, 'replies', replyId), {
          postId,
          authorId: profile.uid,
          authorName: profile.fullName,
          authorRole: profile.role,
          body: newReply.body,
          createdAt: serverTimestamp(),
        });
        batch.update(doc(db, 'forumPosts', postId), {
          repliesCount: nextCount,
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `forumPosts/${postId}/replies/${replyId}`);
      }
    }
  };

  const handleToggleForumHelpful = async (postId: string) => {
    if (!profile) return;
    const target = forumPosts.find((p) => p.id === postId);
    if (!target) return;
    const prevVoters = target.helpfulVoterIds || [];
    const hasVoted = prevVoters.includes(profile.uid);
    const nextVoters = hasVoted
      ? prevVoters.filter((id) => id !== profile.uid)
      : [...prevVoters, profile.uid];

    setForumPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, helpfulVoterIds: nextVoters, helpfulCount: nextVoters.length }
          : p
      )
    );

    if (!profile.isDemo && firebaseUser && !postId.startsWith('init-')) {
      try {
        await updateDoc(doc(db, 'forumPosts', postId), {
          helpfulVoterIds: nextVoters,
          helpfulCount: nextVoters.length,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `forumPosts/${postId}`);
      }
    }
  };

  const handleDeleteForumPost = async (postId: string) => {
    if (!profile || postId.startsWith('init-')) return;
    setForumPosts((prev) => prev.filter((p) => p.id !== postId));
    if (!profile.isDemo && firebaseUser) {
      try {
        await deleteDoc(doc(db, 'forumPosts', postId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `forumPosts/${postId}`);
      }
    }
  };

  const handleReportForumPost = (
    post: ForumPost,
    reasonCategory: 'harassment' | 'spam' | 'impersonation' | 'misconduct',
    details: string
  ) => {
    void handleSubmitSafetyReport({
      targetUid: post.authorId,
      targetName: `${post.authorName} (Forum: ${post.title.slice(0, 40)})`,
      contextType: 'forum_post',
      reasonCategory,
      details: details || `Reported forum thread "${post.title}"`,
    });
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!profile) return;
    if (!profile.isDemo && firebaseUser) {
      const updated = {
        ...profile,
        fullName: updates.fullName !== undefined ? updates.fullName : profile.fullName,
        leaderboardOptIn:
          updates.leaderboardOptIn !== undefined ? updates.leaderboardOptIn : profile.leaderboardOptIn,
        onlineStatusOptIn:
          updates.onlineStatusOptIn !== undefined ? updates.onlineStatusOptIn : profile.onlineStatusOptIn,
      };
      setProfile(updated);
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          fullName: updated.fullName,
          leaderboardOptIn: Boolean(updated.leaderboardOptIn),
          onlineStatusOptIn: Boolean(updated.onlineStatusOptIn),
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'leaderboard', profile.uid), {
          fullName: updated.fullName,
          isPublicOptIn: Boolean(updated.leaderboardOptIn),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    } else {
      setProfile({ ...profile, ...updates });
    }
  };

  const handleRequestProfileChange = async (req: {
    requestedUniversity: string;
    requestedCourse: string;
    requestedSemester: string;
    requestedStudentId: string;
    reason: string;
  }) => {
    if (!profile || profile.isDemo || !firebaseUser) return;
    const reqId = `req_${Date.now()}`;
    const instId =
      activeInstitutionScopedId !== 'unclassified'
        ? activeInstitutionScopedId
        : normalizeInstitutionId(req.requestedUniversity);
    const resolvedInstId = instId !== 'unclassified' ? instId : 'pbs';
    const localReq: RegistrationRequest = {
      id: reqId,
      userId: profile.uid,
      userEmail: profile.email,
      fullName: profile.fullName,
      role: 'student',
      institutionId: resolvedInstId,
      requestType: 'campus_change',
      requestedUniversity: req.requestedUniversity.slice(0, 160),
      requestedCourse: req.requestedCourse.slice(0, 120),
      requestedSemester: req.requestedSemester.slice(0, 40),
      requestedStudentId: req.requestedStudentId.slice(0, 40),
      status: 'pending',
      reason: req.reason.slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    setRegistrationRequests((prev) => [localReq, ...prev]);
    try {
      await setDoc(doc(db, 'registrationRequests', reqId), {
        userId: profile.uid,
        userEmail: profile.email,
        fullName: profile.fullName,
        role: 'student',
        institutionId: resolvedInstId,
        requestType: 'campus_change',
        requestedUniversity: localReq.requestedUniversity,
        requestedCourse: localReq.requestedCourse,
        requestedSemester: localReq.requestedSemester,
        requestedStudentId: localReq.requestedStudentId,
        status: 'pending',
        reason: localReq.reason,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `registrationRequests/${reqId}`);
    }
  };

  useEffect(() => {
    if (!profile) {
      setBlockedUids([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(`aerolearn_blocked_${profile.uid}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setBlockedUids(parsed.filter((item): item is string => typeof item === 'string'));
          return;
        }
      }
      setBlockedUids([]);
    } catch {
      setBlockedUids([]);
    }
  }, [profile?.uid]);

  const handleBlockUser = async (targetUid: string, fullName: string) => {
    if (!profile || targetUid === profile.uid) return;
    setBlockedUids((prev) => {
      if (prev.includes(targetUid)) return prev;
      const next = [...prev, targetUid];
      try {
        window.localStorage.setItem(`aerolearn_blocked_${profile.uid}`, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    playSound('click');
    pushNotification('Student Blocked', `${fullName} can no longer message you in this view.`, 'friends');
    if (!profile.isDemo && firebaseUser) {
      const blockId = `${profile.uid}_${targetUid}`;
      try {
        await setDoc(doc(db, 'userBlocks', blockId), {
          userId: profile.uid,
          blockedUid: targetUid,
          blockedName: fullName.slice(0, 120) || 'Student',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `userBlocks/${blockId}`);
      }
    }
  };

  const handleUnblockUser = async (targetUid: string) => {
    if (!profile) return;
    setBlockedUids((prev) => {
      const next = prev.filter((id) => id !== targetUid);
      try {
        window.localStorage.setItem(`aerolearn_blocked_${profile.uid}`, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    playSound('click');
    pushNotification('Student Unblocked', 'You can reconnect or chat with this peer again.', 'friends');
    if (!profile.isDemo && firebaseUser) {
      const blockId = `${profile.uid}_${targetUid}`;
      try {
        await deleteDoc(doc(db, 'userBlocks', blockId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `userBlocks/${blockId}`);
      }
    }
  };

  const handleSubmitSafetyReport = async (report: SafetyReportInput) => {
    if (!profile) return;
    const entry = {
      ...report,
      id: `rep_${Date.now()}`,
      reporterUid: profile.uid,
      createdAt: new Date().toISOString(),
    };
    setSafetyReportQueue((prev) => {
      const next = [entry, ...prev].slice(0, 50);
      try {
        window.localStorage.setItem(`aerolearn_safety_reports_${profile.uid}`, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    playSound('notification');
    pushNotification(
      'Safety Report Logged',
      `Your ${report.reasonCategory} report regarding ${report.targetName} has been recorded for review.`,
      'friends'
    );
    if (!profile.isDemo && firebaseUser && report.targetUid !== profile.uid) {
      try {
        await setDoc(doc(db, 'safetyReports', entry.id), {
          reporterUid: profile.uid,
          targetUid: report.targetUid,
          targetName: report.targetName.slice(0, 180),
          contextType: report.contextType,
          reasonCategory: report.reasonCategory,
          details: (report.details || 'Reported via AeroLearn safety form').slice(0, 1000),
          ...(report.messageSnippet ? { messageSnippet: report.messageSnippet.slice(0, 300) } : {}),
          status: 'pending',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `safetyReports/${entry.id}`);
      }
    }
  };

  const handleSendFriendRequest = async (peer: LeaderboardEntry, studyNote: string) => {
    if (!profile || peer.uid === profile.uid) return;
    if (blockedUids.includes(peer.uid)) {
      pushNotification('Student Blocked', `Unblock ${peer.fullName} before connecting.`, 'friends');
      return;
    }
    const pair = [profile.uid, peer.uid].sort();
    const connId = `${pair[0]}_${pair[1]}`;
    if (friendConnections.some((c) => c.id === connId)) {
      pushNotification('Already Connected or Pending', peer.fullName, 'friends');
      return;
    }

    const nowIso = new Date().toISOString();
    const myUni = (profile.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name).slice(0, 160);
    const peerUni = (peer.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name).slice(0, 160);
    const cleanNote = studyNote.trim().slice(0, 300);

    const newConn: FriendConnection = {
      id: connId,
      users: pair,
      requesterId: profile.uid,
      recipientId: peer.uid,
      requesterName: profile.fullName.slice(0, 120),
      recipientName: peer.fullName.slice(0, 120),
      requesterUniversity: myUni,
      recipientUniversity: peerUni,
      requesterCourse: profile.course.slice(0, 120),
      recipientCourse: peer.course.slice(0, 120),
      status: 'pending',
      studyNote: cleanNote,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setFriendConnections((prev) => [newConn, ...prev]);
    pushNotification('Friend Invite Sent', `Invited ${peer.fullName}`, 'friends');

    if (!profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'friendConnections', connId), {
          users: newConn.users,
          requesterId: newConn.requesterId,
          recipientId: newConn.recipientId,
          requesterName: newConn.requesterName,
          recipientName: newConn.recipientName,
          requesterUniversity: newConn.requesterUniversity,
          recipientUniversity: newConn.recipientUniversity,
          requesterCourse: newConn.requesterCourse,
          recipientCourse: newConn.recipientCourse,
          status: 'pending',
          studyNote: newConn.studyNote,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `friendConnections/${connId}`);
      }
    }
  };

  const handleRespondFriendRequest = async (
    connectionId: string,
    decision: 'accepted' | 'declined'
  ) => {
    if (!profile) return;
    setFriendConnections((prev) =>
      prev.map((c) =>
        c.id === connectionId
          ? { ...c, status: decision, updatedAt: new Date().toISOString() }
          : c
      )
    );
    if (decision === 'accepted') {
      pushNotification('Coursemate Connected', 'You can now text and share study notes.', 'friends');
    }
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'friendConnections', connectionId), {
          status: decision,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `friendConnections/${connectionId}`);
      }
    }
  };

  const handleUpdateFriendNote = async (connectionId: string, note: string) => {
    if (!profile) return;
    const clean = note.trim().slice(0, 300);
    setFriendConnections((prev) =>
      prev.map((c) =>
        c.id === connectionId
          ? { ...c, studyNote: clean, updatedAt: new Date().toISOString() }
          : c
      )
    );
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'friendConnections', connectionId), {
          studyNote: clean,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `friendConnections/${connectionId}`);
      }
    }
  };

  const handleRemoveFriendConnection = async (connectionId: string) => {
    if (!profile) return;
    setFriendConnections((prev) => prev.filter((c) => c.id !== connectionId));
    if (!profile.isDemo && firebaseUser) {
      try {
        await deleteDoc(doc(db, 'friendConnections', connectionId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `friendConnections/${connectionId}`);
      }
    }
  };

  const handleSendDirectMessage = async (
    recipient: { uid: string; fullName: string },
    body: string
  ) => {
    if (!profile || recipient.uid === profile.uid) return;
    if (blockedUids.includes(recipient.uid)) {
      pushNotification('Message Blocked', `Unblock ${recipient.fullName} to resume chat.`, 'friends');
      return;
    }
    const isConnectedStudentPeer = friendConnections.some(
      (c) =>
        c.status === 'accepted' &&
        c.users.includes(profile.uid) &&
        c.users.includes(recipient.uid)
    );
    if (!isConnectedStudentPeer) {
      pushNotification(
        'Student Connection Required',
        'Connect with a student peer in Student Connect before messaging.',
        'friends'
      );
      return;
    }
    const cleanBody = body.trim().slice(0, 600);
    if (!cleanBody) return;

    const participants = [profile.uid, recipient.uid].sort();
    const threadId = `${participants[0]}_${participants[1]}`;
    const msgId = `dm_${Date.now()}`;
    const newMessage: DirectMessage = {
      id: msgId,
      threadId,
      participants,
      senderId: profile.uid,
      senderName: profile.fullName.slice(0, 120),
      senderRole: profile.role,
      recipientId: recipient.uid,
      recipientName: recipient.fullName.slice(0, 120),
      body: cleanBody,
      createdAt: new Date().toISOString(),
    };

    setDirectMessages((prev) => [...prev, newMessage]);
    playSound('click');

    if (!profile.isDemo && firebaseUser) {
      const resolvedInst =
        activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : resolveProfileInstitutionId(profile);
      const instId = resolvedInst !== 'unclassified' ? resolvedInst : undefined;
      try {
        await setDoc(doc(db, 'directMessages', msgId), {
          threadId: newMessage.threadId,
          participants: newMessage.participants,
          senderId: newMessage.senderId,
          senderName: newMessage.senderName,
          senderRole: newMessage.senderRole,
          recipientId: newMessage.recipientId,
          recipientName: newMessage.recipientName,
          ...(instId ? { institutionId: instId } : {}),
          body: newMessage.body,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `directMessages/${msgId}`);
      }
    }
  };

  const handleApproveRequest = async (requestId: string, approved: boolean, reason?: string) => {
    const targetReq = registrationRequests.find((r) => r.id === requestId);
    const nextStatus = approved ? 'approved' : 'rejected';
    setRegistrationRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: nextStatus,
              reason,
              reviewedBy: profile?.uid,
              reviewedAt: new Date().toISOString(),
            }
          : r
      )
    );

    if (profile && !profile.isDemo && firebaseUser && targetReq) {
      try {
        await updateDoc(doc(db, 'registrationRequests', requestId), {
          status: nextStatus,
          ...(reason ? { reason: reason.slice(0, 400) } : {}),
          reviewedBy: profile.uid,
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (approved) {
          if (targetReq.requestType === 'campus_change') {
            const nextUni = targetReq.requestedUniversity || targetReq.institutionId;
            const nextInstId =
              normalizeInstitutionId(nextUni) !== 'unclassified'
                ? normalizeInstitutionId(nextUni)
                : normalizeInstitutionId(targetReq.institutionId);
            await updateDoc(doc(db, 'users', targetReq.userId), {
              ...(targetReq.requestedUniversity ? { university: targetReq.requestedUniversity } : {}),
              ...(nextInstId !== 'unclassified' ? { institutionId: nextInstId } : {}),
              ...(targetReq.requestedCourse ? { course: targetReq.requestedCourse } : {}),
              ...(targetReq.requestedSemester ? { semester: targetReq.requestedSemester } : {}),
              ...(targetReq.requestedStudentId ? { studentId: targetReq.requestedStudentId } : {}),
              updatedAt: serverTimestamp(),
            });
            try {
              await updateDoc(doc(db, 'leaderboard', targetReq.userId), {
                ...(targetReq.requestedUniversity ? { university: targetReq.requestedUniversity } : {}),
                ...(nextInstId !== 'unclassified' ? { institutionId: nextInstId } : {}),
                ...(targetReq.requestedCourse ? { course: targetReq.requestedCourse } : {}),
                ...(targetReq.requestedStudentId ? { studentId: targetReq.requestedStudentId } : {}),
                updatedAt: serverTimestamp(),
              });
            } catch {
              // Ignore if leaderboard entry does not exist yet
            }
          } else {
            const memId = `${targetReq.userId}_${targetReq.institutionId}`;
            const memRef = doc(db, 'institutionMemberships', memId);
            const existingMem = await getDoc(memRef);
            if (existingMem.exists()) {
              await updateDoc(memRef, {
                role: targetReq.role,
                status: 'approved',
                approvedBy: profile.uid,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(memRef, {
                uid: targetReq.userId,
                institutionId: targetReq.institutionId,
                role: targetReq.role,
                status: 'approved',
                approvedBy: profile.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await updateDoc(doc(db, 'users', targetReq.userId), {
              role: targetReq.role,
              updatedAt: serverTimestamp(),
            });
            if (targetReq.role === 'lecturer') {
              await setDoc(doc(db, 'lecturers', targetReq.userId), {
                uid: targetReq.userId,
                institutionId: targetReq.institutionId,
                grantedBy: profile.uid,
                createdAt: serverTimestamp(),
              });
            }
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `registrationRequests/${requestId}`);
      }
    }

    await writeAuditLog({
      action: approved ? 'APPROVE_REGISTRATION_REQUEST' : 'REJECT_REGISTRATION_REQUEST',
      targetId: requestId,
      targetName: targetReq?.fullName || 'Registration Request',
      institutionId: targetReq?.institutionId,
      previousValue: targetReq?.status || 'pending',
      updatedValue: nextStatus,
      result: 'success',
    });
  };

  const handleCreateInstitution = async (
    inst: Omit<Institution, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    const cleanCodeId = inst.code.toLowerCase().replace(/[^a-z0-9_-]/g, '') || `inst_${Date.now()}`;
    const newInst: Institution = {
      ...inst,
      id: cleanCodeId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setInstitutions((prev) => [...prev, newInst]);
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'institutions', newInst.id), {
          name: newInst.name,
          code: newInst.code,
          type: newInst.type,
          location: newInst.location,
          status: newInst.status,
          adminUids: newInst.adminUids,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `institutions/${newInst.id}`);
      }
    }
    await writeAuditLog({
      action: 'CREATE_INSTITUTION',
      targetId: newInst.id,
      targetName: newInst.name,
      institutionId: newInst.id,
      updatedValue: newInst.status,
    });
  };

  const handleUpdateInstitutionStatus = async (id: string, status: 'active' | 'suspended') => {
    setInstitutions((prev) =>
      prev.map((i) => (i.id === id || String(i.code) === id ? { ...i, status, updatedAt: new Date().toISOString() } : i))
    );
    const targetInst = institutions.find((i) => i.id === id || String(i.code) === id);
    if (profile && !profile.isDemo && firebaseUser && targetInst) {
      try {
        await updateDoc(doc(db, 'institutions', targetInst.id), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `institutions/${targetInst.id}`);
      }
    }
    await writeAuditLog({
      action: 'UPDATE_INSTITUTION_STATUS',
      targetId: id,
      targetName: targetInst?.name || id,
      institutionId: targetInst?.id,
      previousValue: targetInst?.status,
      updatedValue: status,
    });
  };

  const handleCreateClass = async (cls: Omit<AcademicClass, 'id' | 'createdAt'>) => {
    const id = `class_${Date.now()}`;
    const resolvedInst =
      normalizeInstitutionId(cls.institutionId) !== 'unclassified'
        ? normalizeInstitutionId(cls.institutionId)
        : activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : 'pbs';
    const newClass: AcademicClass = {
      ...cls,
      institutionId: resolvedInst,
      id,
      createdAt: new Date().toISOString(),
    };
    setClasses((prev) => [...prev, newClass]);
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'academicClasses', id), {
          institutionId: resolvedInst,
          name: newClass.name,
          programme: newClass.programme,
          semester: newClass.semester,
          lecturerUids: newClass.lecturerUids,
          studentUids: newClass.studentUids,
          capacity: newClass.capacity,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `academicClasses/${id}`);
      }
    }
    await writeAuditLog({
      action: 'CREATE_ACADEMIC_CLASS',
      targetId: id,
      targetName: newClass.name,
      institutionId: resolvedInst,
    });
  };

  const handleCreateSubject = async (sub: Omit<SubjectItem, 'id' | 'createdAt'>) => {
    const id = `sub_${Date.now()}`;
    const resolvedInst =
      normalizeInstitutionId(sub.institutionId) !== 'unclassified'
        ? normalizeInstitutionId(sub.institutionId)
        : activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : 'pbs';
    const newSub: SubjectItem = {
      ...sub,
      institutionId: resolvedInst,
      id,
      createdAt: new Date().toISOString(),
    };
    setSubjects((prev) => [...prev, newSub]);
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'subjects', id), {
          institutionId: resolvedInst,
          code: newSub.code,
          name: newSub.name,
          programme: newSub.programme,
          semester: newSub.semester,
          lecturerUid: newSub.lecturerUid,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `subjects/${id}`);
      }
    }
    await writeAuditLog({
      action: 'CREATE_SUBJECT',
      targetId: id,
      targetName: newSub.name,
      institutionId: resolvedInst,
    });
  };

  const handleSendAnnouncement = async (ann: Omit<AnnouncementItem, 'id' | 'createdAt'>) => {
    await handlePostAnnouncement(ann);
    await writeAuditLog({
      action: 'SEND_ANNOUNCEMENT',
      targetId: ann.targetScope,
      targetName: ann.title,
      institutionId: normalizeInstitutionId(ann.institutionId),
    });
  };

  const handleUpdateUserRoleStatus = async (
    uid: string,
    newRole: UserRole,
    statusAction: 'activate' | 'suspend'
  ) => {
    const targetUser = usersDirectory.find((u) => u.uid === uid);
    const targetInstId =
      (targetUser && resolveProfileInstitutionId(targetUser) !== 'unclassified'
        ? resolveProfileInstitutionId(targetUser)
        : activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : 'pbs');
    const effectiveRole: UserRole = statusAction === 'suspend' ? 'student' : newRole;
    const memStatus = statusAction === 'suspend' ? 'rejected' : 'approved';

    if (profile && profile.uid === uid) {
      setProfile({ ...profile, role: effectiveRole });
    }
    setUsersDirectory((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, role: effectiveRole } : u))
    );
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        const memRef = doc(db, 'institutionMemberships', `${uid}_${targetInstId}`);
        const existingMem = await getDoc(memRef);
        if (existingMem.exists()) {
          await updateDoc(memRef, {
            role: effectiveRole,
            status: memStatus,
            approvedBy: profile.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(memRef, {
            uid,
            institutionId: targetInstId,
            role: effectiveRole,
            status: memStatus,
            approvedBy: profile.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await updateDoc(doc(db, 'users', uid), {
          role: effectiveRole,
          updatedAt: serverTimestamp(),
        });
        if (effectiveRole === 'lecturer' && statusAction === 'activate') {
          await setDoc(doc(db, 'lecturers', uid), {
            uid,
            institutionId: targetInstId,
            grantedBy: profile.uid,
            createdAt: serverTimestamp(),
          });
        } else {
          try {
            await deleteDoc(doc(db, 'lecturers', uid));
          } catch {
            // Ignore if legacy lecturers/{uid} grant does not exist
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }
    await writeAuditLog({
      action: 'UPDATE_USER_ROLE',
      targetId: uid,
      targetName: targetUser?.fullName || uid,
      institutionId: targetInstId,
      previousValue: targetUser?.role,
      updatedValue: `${effectiveRole}:${statusAction}`,
    });
  };

  const handleExportBackupSnapshot = () => {
    try {
      const snapshot = {
        exportedAt: new Date().toISOString(),
        schemaVersion: 'A2.3.2',
        exportedBy: profile?.uid || 'unknown',
        counts: {
          institutions: institutions.length,
          users: usersDirectory.length,
          classes: classes.length,
          subjects: subjects.length,
          registrationRequests: registrationRequests.length,
          auditLogs: auditLogs.length,
        },
        institutions,
        users: usersDirectory,
        classes,
        subjects,
        registrationRequests,
        auditLogs,
      };
      const serialized = JSON.stringify(snapshot, null, 2);
      const parsedCheck = JSON.parse(serialized);
      if (!parsedCheck || !parsedCheck.exportedAt) {
        setBackupNotice('Backup integrity check failed.');
        return;
      }
      const blob = new Blob([serialized], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aerolearn-governance-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupNotice(
        `Verified JSON snapshot exported (${usersDirectory.length} users, ${auditLogs.length} audit logs).`
      );
      window.setTimeout(() => setBackupNotice(null), 5000);
    } catch {
      setBackupNotice('Failed to export JSON snapshot.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B192C] text-white flex items-center justify-center">
        <div className="text-sm font-medium text-sky-200">Loading AEROLEARN Academy...</div>
      </div>
    );
  }

  if (pendingRegistration) {
    return (
      <>
        <CampusOnboardingView
          initialValues={pendingRegistration.initialValues}
          submitting={onboardingSubmitting}
          submitError={onboardingError}
          onComplete={handleCompleteOnboarding}
          onSignOut={handleLogout}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (!profile) {
    return (
      <>
        <LoginView
          onGoogleLogin={handleGoogleLogin}
          onDemoLogin={handleDemoLogin}
          authLoading={authLoading}
          authError={authError}
        />
        <OfflineIndicator />
      </>
    );
  }

  const isRealAuthenticated = isProductionAuthenticatedUser(firebaseUser, profile);
  const isDemoMode = !isRealAuthenticated;

  const friendsCount = friendConnections.filter((c) => c.status === 'accepted').length;
  const pendingRequestsCount = friendConnections.filter(
    (c) => c.status === 'pending' && c.recipientId === profile.uid
  ).length;

  const isAdminUser =
    profile.role === 'super_admin' ||
    profile.role === 'institution_admin' ||
    profile.role === 'admin';

  const navItems: {
    id: ViewId;
    label: string;
    icon: React.ReactNode;
    adminOnly?: boolean;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'my-learning', label: 'My Learning', icon: <Target className="w-4 h-4" /> },
    { id: 'chapter-notes', label: 'Chapter Notes', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'engine-lab', label: '3D Engine Lab', icon: <Box className="w-4 h-4" /> },
    { id: 'repair-bay', label: '3D Repair Bay', icon: <Wrench className="w-4 h-4" /> },
    { id: 'problem-solving', label: 'Problem Solving', icon: <Calculator className="w-4 h-4" /> },
    { id: 'engine-inspection', label: 'Engine Inspection', icon: <SearchCheck className="w-4 h-4" /> },
    { id: 'leaderboard', label: 'Leaderboard', icon: <Trophy className="w-4 h-4" /> },
    { id: 'friends', label: 'Student Connect & Student Chat', icon: <Users className="w-4 h-4" /> },
    { id: 'ai-assistant', label: 'AI Study Assistant', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'my-progress', label: 'My Progress', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'forum', label: 'Discussion Forum', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
    {
      id: 'admin-portal',
      label: 'Admin Portal',
      icon: <ShieldCheck className="w-4 h-4" />,
      adminOnly: true,
    },
  ];

  const visibleNavItems = navItems.filter((item) => {
    if (!item.adminOnly) return true;
    return isAdminUser;
  });

  const isMyLearningGroup =
    activeView === 'my-learning' ||
    activeView === 'quiz-centre' ||
    activeView === 'weakness-analysis' ||
    activeView === 'study-planner' ||
    activeView === 'flashcards-glossary';

  const activeBreadcrumbLabel = (() => {
    const matched = navItems.find((n) => n.id === activeView);
    if (matched) return matched.label;
    if (isMyLearningGroup) return `My Learning / ${activeView.replace('-', ' ')}`;
    return activeView.replace('-', ' ');
  })();

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 aero-navy-shell text-slate-300 flex-col justify-between shrink-0 border-r border-cyan-500/15 shadow-xl">
        <div>
          <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 via-sky-400 to-cyan-300 text-[#060D1A] font-display font-bold flex items-center justify-center text-base shadow-md shadow-cyan-500/20">
              AE
            </div>
            <div>
              <div className="font-display font-bold text-[#F0F7FF] text-base tracking-tight">
                AEROLEARN
              </div>
              <div className="text-[11px] text-cyan-300">Engineering Academy</div>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {visibleNavItems.map((item) => {
              const active =
                item.id === 'my-learning' ? isMyLearningGroup : activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    playSound('nav');
                    setActiveView(item.id);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-cyan-500/20'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                  {item.id === 'friends' && pendingRequestsCount > 0 && (
                    <span className="ml-auto px-1.5 py-0.5 rounded-md bg-cyan-400 text-[#060D1A] text-[10px] font-bold font-mono-num">
                      {pendingRequestsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs">
            <div className="font-semibold text-[#F0F7FF] truncate">{profile.fullName}</div>
            <div className="text-[11px] text-cyan-200/75 truncate font-mono-num">
              {profile.studentId} · {profile.role.replace('_', ' ')}
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-white/10 hover:bg-white/15 text-slate-200 rounded-xl transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#060D1A]/75"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-76 aero-navy-shell text-white h-full flex flex-col justify-between p-4 overflow-y-auto border-r border-cyan-500/20">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-400 text-[#060D1A] font-display font-bold flex items-center justify-center text-sm">
                    AE
                  </div>
                  <span className="font-display font-bold text-lg text-[#F0F7FF]">AEROLEARN</span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white"
                  aria-label="Close navigation"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {visibleNavItems.map((item) => {
                  const active =
                    item.id === 'my-learning' ? isMyLearningGroup : activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        playSound('nav');
                        setActiveView(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium ${
                        active
                          ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <button
              onClick={handleLogout}
              className="mt-6 w-full py-2.5 bg-white/10 rounded-xl text-xs font-medium flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="aero-glass-light border-b border-blue-200/60 px-3 sm:px-4 lg:px-8 py-3 sm:py-3.5 safe-top mobile-landscape-header flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-blue-200 bg-white text-[#0B192C]"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-slate-500 truncate">
              <span className="font-display font-bold text-[#091529]">AEROLEARN</span>
              <span className="mx-1.5 sm:mx-2" aria-hidden="true">/</span>
              <span className="capitalize font-medium text-blue-800">{activeBreadcrumbLabel}</span>
              {profile.isDemo && (
                <>
                  <span className="hidden sm:inline mx-2" aria-hidden="true">·</span>
                  <span className="hidden sm:inline text-amber-700 font-medium">Sample Demo Mode</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0 relative">
            <PWAInstallButton variant="header" />

            <div className="hidden sm:block text-xs text-[#0B192C] font-semibold font-mono-num bg-blue-50/90 border border-blue-200/80 px-2.5 py-1 rounded-lg">
              {currentUserStats.xp.toLocaleString()} XP · #{myRank}
            </div>

            <button
              type="button"
              onClick={toggleSound}
              title={soundEnabled ? 'Mute UI sound effects' : 'Enable UI sound effects'}
              aria-label={soundEnabled ? 'Mute UI sound effects' : 'Enable UI sound effects'}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                soundEnabled
                  ? 'border-blue-200 bg-white text-blue-700 hover:bg-blue-50'
                  : 'border-slate-200 bg-slate-100 text-slate-400 hover:text-slate-600'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              onClick={() => {
                playSound('click');
                setNotificationsOpen((o) => !o);
                setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
              }}
              className="relative p-2 rounded-xl border border-blue-200 bg-white text-[#0B192C] hover:bg-blue-50 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-cyan-400 text-[#060D1A] text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] bg-white border border-blue-200 rounded-2xl shadow-xl p-4 space-y-3 z-40">
                <div className="flex items-center justify-between text-xs font-semibold text-[#091529]">
                  <span>Notification Centre</span>
                  <button
                    onClick={() => setNotificationsOpen(false)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        if (n.targetView) setActiveView(n.targetView);
                        setNotificationsOpen(false);
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-[#F0F7FF] hover:bg-sky-100/70 border border-blue-100 text-xs cursor-pointer"
                    >
                      <div className="font-semibold text-[#091529]">{n.title}</div>
                      <div className="text-slate-600 mt-0.5">{n.detail}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 lg:p-8 pb-24 lg:pb-8 mobile-landscape-main max-w-[1440px] w-full mx-auto">
          {activeView === 'dashboard' && (
            <DashboardView
              profile={profile}
              chapters={allChapters}
              quizzes={allQuizzes}
              quizAttempts={quizAttempts}
              problemAttempts={problemAttempts}
              inspectionReports={inspectionReports}
              leaderboardRank={myRank}
              friendsCount={friendsCount}
              pendingRequestsCount={pendingRequestsCount}
              checkedInToday={checkedInToday}
              onLogDailyStudy={handleLogDailyStudy}
              onNavigate={(view) => {
                if (view === 'friends') setFriendsInitialTab('same-ipta');
                setActiveView(view);
              }}
              onOpenChapter={(id) => {
                setActiveChapterId(id);
                setActiveView('chapter-notes');
              }}
              onOpenStudentChat={() => {
                setFriendsInitialTab('chat');
                setActiveView('friends');
              }}
              careerRank={careerRankEvaluation}
            />
          )}

          {activeView === 'chapter-notes' && (
            <ChapterNotesView
              chapters={allChapters}
              activeChapterId={activeChapterId}
              onSelectChapter={setActiveChapterId}
              completedChapters={profile.completedChapters}
              bookmarkedNotes={profile.bookmarkedNotes}
              onToggleComplete={handleToggleChapterComplete}
              onToggleBookmark={handleToggleBookmarkNote}
              profile={profile}
              onRecordQuizAttempt={handleRecordQuizAttempt}
            />
          )}

          {activeView === 'engine-lab' && (
            <EngineLabView
              bookmarkedComponents={profile.bookmarkedComponents}
              onToggleBookmarkComponent={handleToggleBookmarkComp}
              onAwardLabXp={(label) => pushNotification('3D Engine Lab Mastery', label, 'engine-lab')}
            />
          )}

          {isMyLearningGroup && (
            <MyLearningHubView
              initialTab={
                activeView === 'quiz-centre' ||
                activeView === 'weakness-analysis' ||
                activeView === 'study-planner' ||
                activeView === 'flashcards-glossary'
                  ? activeView
                  : 'overview'
              }
              profile={profile}
              chapters={allChapters}
              quizzes={allQuizzes}
              quizAttempts={quizAttempts}
              problemAttempts={problemAttempts}
              plannerTasks={plannerTasks}
              forumPosts={forumPosts}
              isDemoMode={isDemoMode}
              onGetAuthToken={getCurrentIdToken}
              onOpenChapter={(id) => {
                setActiveChapterId(id);
                setActiveView('chapter-notes');
              }}
              onOpenProblems={(cat) => {
                setProblemInitCat(cat || 'All');
                setActiveView('problem-solving');
              }}
              onRecordQuizAttempt={handleRecordQuizAttempt}
              onAwardRemedialXp={(title) =>
                pushNotification('Remedial Exercise Completed', title, 'my-learning')
              }
              onAddTask={handleAddPlannerTask}
              onToggleTask={handleTogglePlannerTask}
              onDeleteTask={handleDeletePlannerTask}
              onAddForumPost={handleAddForumPost}
              onUpdateProfile={handleUpdateProfile}
            />
          )}

          {activeView === 'problem-solving' && (
            <ProblemSolvingView
              problemAttempts={problemAttempts}
              initialCategory={problemInitCat}
              onRecordAttempt={handleRecordProblemAttempt}
            />
          )}

          {activeView === 'engine-inspection' && (
            <InspectionSimulatorView
              studentName={profile.fullName}
              reports={inspectionReports}
              onSubmitReport={handleSubmitInspectionReport}
              onOpenRepairBay={() => setActiveView('repair-bay')}
            />
          )}

          {activeView === 'repair-bay' && (
            <RepairBayView
              studentName={profile.fullName}
              userId={profile.uid}
              isDemoMode={isDemoMode}
              onSubmitReport={handleSubmitInspectionReport}
            />
          )}

          {activeView === 'leaderboard' && (
            <LeaderboardView
              rankedEntries={rankedLeaderboard}
              currentUserId={profile.uid}
              currentUniversity={profile.university}
              currentCourse={profile.course}
              connections={friendConnections}
              timeframe={leaderboardTimeframe}
              onChangeTimeframe={setLeaderboardTimeframe}
              onQuickConnect={(peer) =>
                handleSendFriendRequest(peer, 'Hi from the AEROLEARN Leaderboard!')
              }
              isDemoMode={isDemoMode}
              currentUserCareerRank={careerRankEvaluation}
            />
          )}

          {activeView === 'friends' && (
            <FriendsIptaView
              profile={profile}
              peers={rankedLeaderboard}
              connections={friendConnections}
              messages={directMessages}
              blockedUids={blockedUids}
              initialTab={friendsInitialTab}
              onSendRequest={handleSendFriendRequest}
              onRespondRequest={handleRespondFriendRequest}
              onUpdateStudyNote={handleUpdateFriendNote}
              onRemoveConnection={handleRemoveFriendConnection}
              onSendDirectMessage={handleSendDirectMessage}
              onBlockUser={handleBlockUser}
              onUnblockUser={handleUnblockUser}
              onSubmitSafetyReport={handleSubmitSafetyReport}
              onOpenSettings={() => setActiveView('settings')}
            />
          )}

          {activeView === 'ai-assistant' && (
            <AiAssistantView
              chapters={allChapters}
              isDemoMode={isDemoMode}
              onGetAuthToken={getCurrentIdToken}
            />
          )}

          {activeView === 'my-progress' && (
            <ProgressAnalyticsView
              profile={profile}
              chapters={allChapters}
              quizAttempts={quizAttempts}
              problemAttempts={problemAttempts}
              inspectionReports={inspectionReports}
              onOpenChapter={(id) => {
                setActiveChapterId(id);
                setActiveView('chapter-notes');
              }}
              onOpenWeaknessAnalysis={() => setActiveView('weakness-analysis')}
              careerRank={careerRankEvaluation}
            />
          )}

          {(activeView === 'forum' || activeView === 'settings') && (
            <StudyToolsView
              mode={activeView}
              profile={profile}
              plannerTasks={plannerTasks}
              forumPosts={forumPosts}
              onAddTask={handleAddPlannerTask}
              onToggleTask={handleTogglePlannerTask}
              onDeleteTask={handleDeletePlannerTask}
              onAddForumPost={handleAddForumPost}
              forumRepliesByPost={forumRepliesByPost}
              onAddForumReply={handleAddForumReply}
              onToggleForumHelpful={handleToggleForumHelpful}
              onDeleteForumPost={handleDeleteForumPost}
              onReportForumPost={handleReportForumPost}
              onUpdateProfile={handleUpdateProfile}
              onRequestProfileChange={handleRequestProfileChange}
              pendingChangeRequests={registrationRequests.filter((r) => r.userId === profile.uid)}
              careerRank={careerRankEvaluation}
            />
          )}

          {activeView === 'admin-portal' &&
            (profile.role === 'super_admin' ||
              profile.role === 'institution_admin' ||
              profile.role === 'admin') && (
              <AdminPortalView
                currentUser={profile}
                institutions={institutions}
                classes={classes}
                subjects={subjects}
                registrationRequests={registrationRequests}
                announcements={announcements}
                auditLogs={auditLogs}
                students={usersDirectory.filter((u) => u.role === 'student')}
                lecturers={usersDirectory.filter((u) => u.role === 'lecturer')}
                institutionScopedId={activeInstitutionScopedId}
                memberships={memberships}
                activeMembershipId={activeMembershipId}
                onSelectMembership={setActiveMembershipId}
                onExportBackupSnapshot={handleExportBackupSnapshot}
                backupNotice={backupNotice}
                onApproveRequest={handleApproveRequest}
                onCreateInstitution={handleCreateInstitution}
                onUpdateInstitutionStatus={handleUpdateInstitutionStatus}
                onCreateClass={handleCreateClass}
                onCreateSubject={handleCreateSubject}
                onSendAnnouncement={handleSendAnnouncement}
                onUpdateUserRoleStatus={handleUpdateUserRoleStatus}
              />
            )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar / Horizontal Left Rail (iPhone & Android One-Thumb Navigation) */}
      <nav
        aria-label="Mobile navigation"
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 aero-navy-shell border-t border-cyan-500/20 safe-bottom mobile-landscape-rail mobile-nav-transition ${
          isBottomNavVisible ? 'mobile-nav-visible' : 'mobile-nav-hidden'
        }`}
      >
        <div className="grid grid-cols-5 h-16 mobile-landscape-rail-grid">
          {(
            [
              { id: 'dashboard', label: 'Home', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'my-learning', label: 'Learn', icon: <Target className="w-4 h-4" /> },
              { id: 'engine-lab', label: '3D Lab', icon: <Box className="w-4 h-4" /> },
              { id: 'repair-bay', label: 'Repair', icon: <Wrench className="w-4 h-4" /> },
              { id: 'friends', label: 'Connect', icon: <Users className="w-4 h-4" /> },
            ] as const
          ).map((tab) => {
            const isActive =
              tab.id === 'my-learning' ? isMyLearningGroup : activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playSound('nav');
                  if (tab.id === 'friends') setFriendsInitialTab('same-ipta');
                  setActiveView(tab.id);
                }}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
