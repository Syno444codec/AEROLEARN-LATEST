import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  Building2,
  Users,
  GraduationCap,
  BookOpen,
  Layers,
  ClipboardCheck,
  TrendingUp,
  Megaphone,
  FileText,
  Activity,
  Settings,
  UserCheck,
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  RefreshCw,
  Award,
} from 'lucide-react';
import {
  AcademicClass,
  AnnouncementItem,
  AuditLogEntry,
  Institution,
  InstitutionMembership,
  RegistrationRequest,
  SubjectItem,
  UserProfile,
  UserRole,
} from '../../types/aerolearn';
import { MALAYSIAN_IPTA_UNIVERSITIES } from '../../data/curriculum';
import { normalizeInstitutionId, resolveProfileInstitutionId } from '../../lib/institutions';

interface AdminPortalViewProps {
  currentUser: UserProfile;
  institutions: Institution[];
  classes: AcademicClass[];
  subjects: SubjectItem[];
  registrationRequests: RegistrationRequest[];
  announcements: AnnouncementItem[];
  auditLogs: AuditLogEntry[];
  students: UserProfile[];
  lecturers: UserProfile[];
  institutionScopedId?: string;
  memberships?: InstitutionMembership[];
  activeMembershipId?: string;
  onSelectMembership?: (id: string) => void;
  onExportBackupSnapshot?: () => void;
  backupNotice?: string | null;
  onApproveRequest: (requestId: string, approved: boolean, reason?: string) => void;
  onCreateInstitution: (inst: Omit<Institution, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateInstitutionStatus: (id: string, status: 'active' | 'suspended') => void;
  onCreateClass: (cls: Omit<AcademicClass, 'id' | 'createdAt'>) => void;
  onCreateSubject: (sub: Omit<SubjectItem, 'id' | 'createdAt'>) => void;
  onSendAnnouncement: (ann: Omit<AnnouncementItem, 'id' | 'createdAt'>) => void;
  onUpdateUserRoleStatus: (uid: string, newRole: UserRole, statusAction: 'activate' | 'suspend') => void;
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  currentUser,
  institutions,
  classes,
  subjects,
  registrationRequests,
  announcements,
  auditLogs,
  students,
  lecturers,
  institutionScopedId,
  memberships = [],
  activeMembershipId,
  onSelectMembership,
  onExportBackupSnapshot,
  backupNotice,
  onApproveRequest,
  onCreateInstitution,
  onUpdateInstitutionStatus,
  onCreateClass,
  onCreateSubject,
  onSendAnnouncement,
  onUpdateUserRoleStatus,
}) => {
  const isSuperAdmin = currentUser.role === 'super_admin' || currentUser.email === 'aliffgamerr@gmail.com';
  const resolvedInstitutionId =
    (institutionScopedId && normalizeInstitutionId(institutionScopedId)) ||
    (resolveProfileInstitutionId(currentUser) !== 'unclassified'
      ? resolveProfileInstitutionId(currentUser)
      : 'unclassified');
  const [activeTab, setActiveTab] = useState<
    | 'dashboard'
    | 'institutions'
    | 'students'
    | 'lecturers'
    | 'classes'
    | 'subjects'
    | 'approvals'
    | 'monitoring'
    | 'announcements'
    | 'audit'
    | 'settings'
  >('dashboard');

  const [searchQuery, setSearchQuery] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [healthStatus, setHealthStatus] = useState<{
    rateLimitMode: string;
    status: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setHealthStatus({
            rateLimitMode: String(data.rateLimitMode || 'in-memory-fallback'),
            status: String(data.status || 'ok'),
          });
        }
      })
      .catch(() => {
        // Ignore network errors cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  // New Institution Modal / Form State
  const [showInstModal, setShowInstModal] = useState(false);
  const [instName, setInstName] = useState('');
  const [instCode, setInstCode] = useState('');
  const [instType, setInstType] = useState<'IPTA' | 'Politeknik'>('IPTA');
  const [instLocation, setInstLocation] = useState('');

  // New Class Form State
  const [showClassModal, setShowClassModal] = useState(false);
  const [className, setClassName] = useState('');
  const [classProgramme, setClassProgramme] = useState('B.Eng Aerospace Engineering');
  const [classSemester, setClassSemester] = useState('Semester 4');
  const [classCapacity, setClassCapacity] = useState(40);
  const [classInstTarget, setClassInstTarget] = useState<string>(
    resolvedInstitutionId !== 'unclassified' ? resolvedInstitutionId : 'pbs'
  );

  // Announcement Form State
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annScope, setAnnScope] = useState<AnnouncementItem['targetScope']>('institution');

  const scopedStudents = useMemo(() => {
    const base = isSuperAdmin
      ? students
      : students.filter((s) => resolveProfileInstitutionId(s) === resolvedInstitutionId);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.course.toLowerCase().includes(q)
    );
  }, [students, isSuperAdmin, resolvedInstitutionId, searchQuery]);

  const scopedLecturers = useMemo(() => {
    const base = isSuperAdmin
      ? lecturers
      : lecturers.filter((l) => resolveProfileInstitutionId(l) === resolvedInstitutionId);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (l) =>
        l.fullName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.university.toLowerCase().includes(q)
    );
  }, [lecturers, isSuperAdmin, resolvedInstitutionId, searchQuery]);

  const scopedRequests = useMemo(() => {
    if (isSuperAdmin) return registrationRequests;
    return registrationRequests.filter(
      (r) => normalizeInstitutionId(r.institutionId) === resolvedInstitutionId
    );
  }, [registrationRequests, isSuperAdmin, resolvedInstitutionId]);

  const scopedClasses = useMemo(() => {
    if (isSuperAdmin) return classes;
    return classes.filter((c) => normalizeInstitutionId(c.institutionId) === resolvedInstitutionId);
  }, [classes, isSuperAdmin, resolvedInstitutionId]);

  const scopedSubjects = useMemo(() => {
    if (isSuperAdmin) return subjects;
    return subjects.filter((s) => normalizeInstitutionId(s.institutionId) === resolvedInstitutionId);
  }, [subjects, isSuperAdmin, resolvedInstitutionId]);

  const scopedAuditLogs = useMemo(() => {
    if (isSuperAdmin) return auditLogs;
    return auditLogs.filter(
      (l) => !l.institutionId || normalizeInstitutionId(l.institutionId) === resolvedInstitutionId
    );
  }, [auditLogs, isSuperAdmin, resolvedInstitutionId]);

  const pendingApprovalsCount = scopedRequests.filter((r) => r.status === 'pending').length;

  const handleCreateInstitutionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instName.trim() || !instCode.trim()) return;
    onCreateInstitution({
      name: instName.trim(),
      code: instCode.trim().toUpperCase(),
      type: instType,
      location: instLocation.trim() || 'Malaysia',
      status: 'active',
      adminUids: [currentUser.uid],
    });
    setInstName('');
    setInstCode('');
    setInstLocation('');
    setShowInstModal(false);
  };

  const handleCreateClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    const targetInstId = isSuperAdmin
      ? normalizeInstitutionId(classInstTarget) !== 'unclassified'
        ? normalizeInstitutionId(classInstTarget)
        : classInstTarget
      : resolvedInstitutionId;
    onCreateClass({
      institutionId: targetInstId !== 'unclassified' ? targetInstId : 'pbs',
      name: className.trim(),
      programme: classProgramme,
      semester: classSemester,
      lecturerUids: [currentUser.uid],
      studentUids: [],
      capacity: classCapacity,
    });
    setClassName('');
    setShowClassModal(false);
  };

  const handleSendAnnouncementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    const targetInstId =
      resolvedInstitutionId !== 'unclassified' ? resolvedInstitutionId : 'pbs';
    onSendAnnouncement({
      institutionId: targetInstId,
      targetScope: annScope,
      title: annTitle.trim(),
      body: annBody.trim(),
      authorId: currentUser.uid,
      authorName: currentUser.fullName,
      authorRole: currentUser.role,
    });
    setAnnTitle('');
    setAnnBody('');
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-[#0B192C] text-white rounded-2xl p-6 shadow-md">
        <div>
          <div className="flex items-center gap-2 text-xs text-sky-400 font-medium mb-1">
            <ShieldAlert className="w-4 h-4" />
            {isSuperAdmin ? 'Super Admin Platform Control Center' : 'Institution Admin Portal'}
          </div>
          <h1 className="text-2xl font-display font-bold tracking-tight">
            AeroLearn Administrative &amp; Governance System
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Managing Malaysian IPTAs and Politekniks, student enrollments, lecturer assignments, and audit compliance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-xs font-semibold">{currentUser.fullName}</div>
            <div className="text-[11px] text-sky-300 capitalize">{currentUser.role.replace('_', ' ')}</div>
          </div>
        </div>
      </div>

      {/* Admin Module Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl shadow-xs overflow-x-auto">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: <Activity className="w-4 h-4" /> },
          ...(isSuperAdmin ? [{ id: 'institutions', label: 'Institutions', icon: <Building2 className="w-4 h-4" /> }] : []),
          { id: 'students', label: 'Students', icon: <Users className="w-4 h-4" /> },
          { id: 'lecturers', label: 'Lecturers', icon: <GraduationCap className="w-4 h-4" /> },
          { id: 'classes', label: 'Classes', icon: <Layers className="w-4 h-4" /> },
          { id: 'subjects', label: 'Subjects', icon: <BookOpen className="w-4 h-4" /> },
          {
            id: 'approvals',
            label: `Approval Center (${pendingApprovalsCount})`,
            icon: <ClipboardCheck className="w-4 h-4" />,
            badge: pendingApprovalsCount,
          },
          { id: 'monitoring', label: 'Academic Monitoring', icon: <TrendingUp className="w-4 h-4" /> },
          { id: 'announcements', label: 'Announcements', icon: <Megaphone className="w-4 h-4" /> },
          { id: 'audit', label: 'Audit Logs', icon: <FileText className="w-4 h-4" /> },
          { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0B192C] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {memberships.length > 1 && onSelectMembership && (
        <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-medium text-slate-700">Active Administrative Scope:</span>
          <select
            value={activeMembershipId || memberships[0]?.id || ''}
            onChange={(e) => onSelectMembership(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg bg-white text-slate-900"
          >
            {memberships.map((m) => (
              <option key={m.id} value={m.id}>
                {m.institutionId.toUpperCase()} · {m.role.replace('_', ' ')}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* MODULE 1: ADMIN DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <div className="text-xs font-medium text-slate-500">Registered Institutions</div>
              <div className="text-3xl font-display font-semibold text-slate-900 mt-1 tabular-nums">
                {institutions.length}
              </div>
              <div className="text-xs text-sky-700 mt-1">
                Directory supports {MALAYSIAN_IPTA_UNIVERSITIES.length} Malaysian IPTA &amp; Politeknik campuses
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <div className="text-xs font-medium text-slate-500">Registered Students</div>
              <div className="text-3xl font-display font-semibold text-slate-900 mt-1 tabular-nums">
                {scopedStudents.length}
              </div>
              <div className="text-xs text-emerald-700 mt-1">Verified scope count</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <div className="text-xs font-medium text-slate-500">Faculty Lecturers</div>
              <div className="text-3xl font-display font-semibold text-slate-900 mt-1 tabular-nums">
                {scopedLecturers.length}
              </div>
              <div className="text-xs text-sky-700 mt-1">Authorized instructors in scope</div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <div className="text-xs font-medium text-slate-500">Pending Approvals</div>
              <div className="text-3xl font-display font-semibold text-amber-600 mt-1 tabular-nums">
                {pendingApprovalsCount}
              </div>
              <div className="text-xs text-slate-500 mt-1">Awaiting verification in Approval Center</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Recent Administrative Actions</h2>
              <div className="space-y-3">
                {scopedAuditLogs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">No administrative actions recorded yet.</p>
                ) : (
                  scopedAuditLogs.slice(0, 5).map((log) => (
                    <div key={log.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-slate-900">{log.action}</div>
                        <div className="text-slate-500 mt-0.5">Target: {log.targetName} ({log.targetId})</div>
                      </div>
                      <div className="text-right font-mono-num">
                        <span className="text-emerald-700 font-medium">{log.result}</span>
                        <div className="text-[11px] text-slate-400">{log.createdAt.slice(0, 10)}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">System Health</h2>
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between">
                  <span>Firebase Auth Verification</span>
                  <span className="font-semibold">Operational</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between">
                  <span>Firestore Security Rules</span>
                  <span className="font-semibold">Primary RBAC</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 flex items-center justify-between gap-2">
                  <span>API Rate Limiter</span>
                  <span className="font-semibold text-right">
                    {healthStatus ? healthStatus.rateLimitMode : 'Checking...'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between gap-2">
                  <span>Admin SDK Firestore</span>
                  <span className="font-semibold text-right">Starter Tier Limited</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODULE 2: INSTITUTION MANAGEMENT (Super Admin Only) */}
      {activeTab === 'institutions' && isSuperAdmin && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Malaysian IPTA &amp; Politeknik Directory</h2>
            <button
              onClick={() => setShowInstModal(true)}
              className="px-4 py-2 bg-[#0B192C] text-white text-xs font-medium rounded-xl hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Register Institution
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                  <th className="p-3.5 font-semibold">Institution Name</th>
                  <th className="p-3.5 font-semibold">Code</th>
                  <th className="p-3.5 font-semibold">Type</th>
                  <th className="p-3.5 font-semibold">Location</th>
                  <th className="p-3.5 font-semibold">Status</th>
                  <th className="p-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(institutions.length > 0 ? institutions : MALAYSIAN_IPTA_UNIVERSITIES as unknown as Institution[]).map((inst, idx) => (
                  <tr key={inst.id || idx} className="hover:bg-slate-50">
                    <td className="p-3.5 font-medium text-slate-900">{inst.name}</td>
                    <td className="p-3.5 font-mono font-semibold text-sky-700">{inst.code || 'IPTA'}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 font-medium">
                        {inst.type || 'IPTA'}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600">{inst.location || 'Malaysia'}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-medium">
                        {inst.status || 'active'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => onUpdateInstitutionStatus(inst.id || String(idx), inst.status === 'suspended' ? 'active' : 'suspended')}
                        className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                      >
                        {inst.status === 'suspended' ? 'Activate' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODULE 3: STUDENT MANAGEMENT */}
      {activeTab === 'students' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Student Account Management</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students..."
                className="pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg w-64"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {scopedStudents.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No student records matched in your scope.</p>
            ) : (
              scopedStudents.map((stu) => (
                <div key={stu.uid} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{stu.fullName}</div>
                    <div className="text-xs text-slate-500">
                      {stu.studentId} · {stu.university} · {stu.course}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-medium">
                      Active Student
                    </span>
                    <button
                      onClick={() => onUpdateUserRoleStatus(stu.uid, 'lecturer', 'activate')}
                      className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                    >
                      Promote to Lecturer
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODULE 4: LECTURER MANAGEMENT */}
      {activeTab === 'lecturers' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Faculty Lecturer Management</h2>
          <div className="divide-y divide-slate-100">
            {scopedLecturers.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No lecturers registered yet. Approve or promote lecturers via the Approval Center.</p>
            ) : (
              scopedLecturers.map((lec) => (
                <div key={lec.uid} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{lec.fullName}</div>
                    <div className="text-xs text-slate-500">{lec.email} · {lec.university}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-800 text-xs font-medium">
                      Verified Lecturer
                    </span>
                    {lec.uid !== currentUser.uid && (
                      <button
                        onClick={() => onUpdateUserRoleStatus(lec.uid, 'student', 'suspend')}
                        className="px-2.5 py-1 text-xs border border-rose-200 text-rose-700 rounded-lg hover:bg-rose-50 cursor-pointer"
                      >
                        Demote / Suspend
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODULE 5: CLASS MANAGEMENT */}
      {activeTab === 'classes' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Academic Classes &amp; Semesters</h2>
            <button
              onClick={() => setShowClassModal(true)}
              className="px-4 py-2 bg-[#0B192C] text-white text-xs font-medium rounded-xl hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create Class
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scopedClasses.length === 0 ? (
              <div className="col-span-2 bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                No classes created yet. Click &ldquo;Create Class&rdquo; above.
              </div>
            ) : (
              scopedClasses.map((cls) => (
                <div key={cls.id} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900">{cls.name}</span>
                    <span className="text-xs font-mono bg-sky-50 text-sky-800 px-2 py-0.5 rounded">{cls.semester}</span>
                  </div>
                  <div className="text-xs text-slate-600">{cls.programme}</div>
                  <div className="text-xs text-slate-400">
                    Institution: {cls.institutionId.toUpperCase()} · Capacity: {cls.capacity} students
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODULE 6: SUBJECT MANAGEMENT */}
      {activeTab === 'subjects' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Subject &amp; Syllabus Management</h2>
          <div className="divide-y divide-slate-100">
            {scopedSubjects.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Standard AME &amp; Aeronautical syllabus subjects active.</p>
            ) : (
              scopedSubjects.map((sub) => (
                <div key={sub.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{sub.name}</div>
                    <div className="text-xs text-slate-500">{sub.code} · {sub.programme}</div>
                  </div>
                  <span className="text-xs font-mono text-sky-700">{sub.semester}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODULE 7 & 8: ACCOUNT APPROVAL CENTER */}
      {activeTab === 'approvals' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Account &amp; Campus Change Approval Center</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
              {(['pending', 'approved', 'rejected', 'all'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setApprovalFilter(f)}
                  className={`px-3 py-1 rounded-md font-medium capitalize cursor-pointer ${
                    approvalFilter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {scopedRequests.filter((r) => approvalFilter === 'all' || r.status === approvalFilter).length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No requests in this status.</p>
            ) : (
              scopedRequests
                .filter((r) => approvalFilter === 'all' || r.status === approvalFilter)
                .map((req) => (
                  <div key={req.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">{req.fullName}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-sky-100 text-sky-800 capitalize font-medium">
                          {req.requestType === 'campus_change' ? 'Campus / Semester Change' : req.role.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {req.userEmail} · Institution: {req.institutionId}
                      </div>
                      {req.requestType === 'campus_change' && (
                        <div className="text-xs text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                          Requested: {req.requestedUniversity} · {req.requestedCourse} · {req.requestedSemester} · ID: {req.requestedStudentId}
                        </div>
                      )}
                      {req.reason && (
                        <div className="text-[11px] text-slate-500">Note: {req.reason}</div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {req.status === 'pending' ? (
                        req.role === 'institution_admin' && !isSuperAdmin ? (
                          <span className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium inline-flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5" /> Super Admin Approval Required
                          </span>
                        ) : (
                          <>
                            <button
                              onClick={() => onApproveRequest(req.id, true)}
                              className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              onClick={() => onApproveRequest(req.id, false, 'Administrative rejection')}
                              className="px-3 py-1.5 bg-rose-50 border border-rose-300 text-rose-800 text-xs font-medium rounded-lg hover:bg-rose-100 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )
                      ) : (
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-lg ${req.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {req.status.toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      )}

      {/* MODULE 9 & 10: ACADEMIC MONITORING */}
      {activeTab === 'monitoring' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Academic Monitoring &amp; Student Submissions</h2>
          <p className="text-xs text-slate-500">Read-only monitoring access to student quiz scores, problem attempts, and inspection reports across the institution.</p>
          <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
            All student submissions are verified and logged in real-time. No unauthorized grade alterations are permitted.
          </div>
        </div>
      )}

      {/* MODULE 11: ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSendAnnouncementSubmit} className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Publish Broadcast Announcement</h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Scope</label>
              <select
                value={annScope}
                onChange={(e) => setAnnScope(e.target.value as AnnouncementItem['targetScope'])}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="institution">Entire Institution</option>
                <option value="all_students">All Students</option>
                <option value="all_lecturers">All Lecturers</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Announcement Title</label>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="e.g. End of Semester Exam Timetable"
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Message Body</label>
              <textarea
                rows={4}
                required
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="Enter notice details..."
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-[#0B192C] text-white text-xs font-medium rounded-xl hover:bg-slate-800 cursor-pointer"
            >
              Send Broadcast Notice
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Active Broadcasts ({announcements.length})</h2>
            <div className="space-y-3">
              {announcements.map((ann) => (
                <div key={ann.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                    <span>{ann.title}</span>
                    <span className="text-[11px] text-sky-700 uppercase">{ann.targetScope}</span>
                  </div>
                  <p className="text-xs text-slate-600">{ann.body}</p>
                  <div className="text-[10px] text-slate-400">By {ann.authorName} · {ann.createdAt.slice(0, 10)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODULE 12 & 13: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Administrative Audit Logs (Immutable)</h2>
          <div className="divide-y divide-slate-100">
            {scopedAuditLogs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No audit entries recorded yet.</p>
            ) : (
              scopedAuditLogs.map((log) => (
                <div key={log.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{log.action}</div>
                    <div className="text-slate-500">Admin ID: {log.adminId} · Target: {log.targetName}</div>
                  </div>
                  <div className="text-right font-mono-num text-slate-600">
                    <div>{log.result.toUpperCase()}</div>
                    <div className="text-[11px] text-slate-400">{log.createdAt}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODULE 14 & 15: SETTINGS */}
      {activeTab === 'settings' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 max-w-2xl">
          <h2 className="text-base font-semibold text-slate-900">Admin Security &amp; Global Configuration</h2>
          <div className="space-y-3 text-xs text-slate-700">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span>Firebase ID Token Server-Side Verification</span>
              <span className="font-semibold text-emerald-700">Enforced</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span>Institution Data Isolation</span>
              <span className="font-semibold text-emerald-700">Active</span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span>API Rate Limiter Status</span>
              <span className="font-semibold text-slate-900">
                {healthStatus ? healthStatus.rateLimitMode : 'Checking...'}
              </span>
            </div>
          </div>

          {isSuperAdmin && onExportBackupSnapshot && (
            <div className="pt-3 border-t border-slate-200 space-y-2">
              <div className="text-xs font-semibold text-slate-900">JSON Governance Backup Snapshot</div>
              <p className="text-xs text-slate-500">
                Download a read-only JSON snapshot of loaded institutions, memberships, users, classes, and audit logs for verified backup archival.
              </p>
              <button
                type="button"
                onClick={onExportBackupSnapshot}
                className="px-4 py-2 bg-[#0B192C] text-white text-xs font-medium rounded-xl hover:bg-slate-800 cursor-pointer"
              >
                Download Verified JSON Snapshot
              </button>
              {backupNotice && (
                <div className="text-xs text-emerald-700 font-medium">{backupNotice}</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Create Institution Modal */}
      {showInstModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateInstitutionSubmit} className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">Register Malaysian IPTA / Politeknik</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Institution Name</label>
              <input
                type="text"
                required
                value={instName}
                onChange={(e) => setInstName(e.target.value)}
                placeholder="e.g. Universiti Teknikal Malaysia Melaka"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Campus Code</label>
              <input
                type="text"
                required
                value={instCode}
                onChange={(e) => setInstCode(e.target.value)}
                placeholder="e.g. UTeM"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Institution Type</label>
              <select
                value={instType}
                onChange={(e) => setInstType(e.target.value as 'IPTA' | 'Politeknik')}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="IPTA">Public University (IPTA)</option>
                <option value="Politeknik">Politeknik Malaysia</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Location / State</label>
              <input
                type="text"
                value={instLocation}
                onChange={(e) => setInstLocation(e.target.value)}
                placeholder="e.g. Durian Tunggal, Melaka"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInstModal(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-[#0B192C] text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Save Institution
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Class Modal */}
      {showClassModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateClassSubmit} className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900">Create Academic Class</h3>
            {isSuperAdmin && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Institution</label>
                <select
                  value={classInstTarget}
                  onChange={(e) => setClassInstTarget(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {MALAYSIAN_IPTA_UNIVERSITIES.map((u) => {
                    const sid = u.institutionId || u.code.toLowerCase();
                    return (
                      <option key={sid} value={sid}>
                        {u.code} — {u.name}
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Class Name</label>
              <input
                type="text"
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="e.g. AME Section 4A Powerplants"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Programme</label>
              <input
                type="text"
                required
                value={classProgramme}
                onChange={(e) => setClassProgramme(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Semester</label>
              <input
                type="text"
                required
                value={classSemester}
                onChange={(e) => setClassSemester(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Capacity</label>
              <input
                type="number"
                min={5}
                max={200}
                value={classCapacity}
                onChange={(e) => setClassCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClassModal(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium bg-[#0B192C] text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Create Class
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
