import React, { useState } from 'react';
import {
  ShieldCheck,
  GraduationCap,
  ArrowRight,
  KeyRound,
  AlertCircle,
  Building2,
  Smartphone,
  Compass,
  Layers,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { MALAYSIAN_IPTA_UNIVERSITIES } from '../data/curriculum';
import { VERIFIED_MEDIA } from '../data/verifiedMedia';
import { UserRole } from '../types/aerolearn';
import { PWAInstallButton } from './PWAControls';
import { validateOnboardingInput } from '../lib/onboarding';
import { useFeedback } from '../lib/feedbackSystem';

export interface LoginOnboardingSelection {
  university: string;
  course: string;
  studentId: string;
  fullName: string;
}

interface LoginViewProps {
  onGoogleLogin: (
    onboarding: LoginOnboardingSelection,
    options?: { preferRedirect?: boolean }
  ) => Promise<void>;
  onDemoLogin: (
    role: UserRole,
    customName?: string,
    studentId?: string,
    course?: string,
    university?: string
  ) => void;
  authLoading: boolean;
  authError: string | null;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onGoogleLogin,
  onDemoLogin,
  authLoading,
  authError,
}) => {
  const { playSound } = useFeedback();
  const [activeTab, setActiveTab] = useState<'login' | 'register' | 'reset' | 'admin'>('login');
  const [institutionFilter, setInstitutionFilter] = useState<'ALL' | 'IPTA' | 'Politeknik'>('ALL');
  const [selectedIptaCode, setSelectedIptaCode] = useState(MALAYSIAN_IPTA_UNIVERSITIES[0].code);
  const [course, setCourse] = useState(MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0]);
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [formValidationError, setFormValidationError] = useState<string | null>(null);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const filteredInstitutions =
    institutionFilter === 'ALL'
      ? MALAYSIAN_IPTA_UNIVERSITIES
      : MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === institutionFilter);

  const activeIpta =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.code === selectedIptaCode) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  const handleSelectFilter = (nextFilter: 'ALL' | 'IPTA' | 'Politeknik') => {
    playSound('click');
    setInstitutionFilter(nextFilter);
    const list =
      nextFilter === 'ALL'
        ? MALAYSIAN_IPTA_UNIVERSITIES
        : MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === nextFilter);
    if (!list.some((u) => u.code === selectedIptaCode) && list.length > 0) {
      setSelectedIptaCode(list[0].code);
      setCourse(list[0].courses[0]);
    }
  };

  const handleSelectIpta = (code: string) => {
    playSound('click');
    setSelectedIptaCode(code);
    const uni = MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.code === code);
    if (uni && uni.courses.length > 0) {
      setCourse(uni.courses[0]);
    }
  };

  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    playSound('notification');
    setResetMessage(
      'Google Sign-In manages account credentials directly. Use Google account recovery if you need to recover access to your institutional or personal Google email.'
    );
  };

  const handleTriggerGoogleAuth = async (preferRedirect = false) => {
    playSound('click');
    if (activeTab === 'register' || studentId.trim().length > 0) {
      const check = validateOnboardingInput({
        university: activeIpta.name,
        course,
        studentId,
        fullName: fullName.trim() || 'Google Account Name',
      });
      if (activeTab === 'register' && (!fullName.trim() || !check.valid)) {
        playSound('incorrect');
        setFormValidationError(
          !fullName.trim()
            ? 'Please enter your full name or switch to Student Sign In to use your Google profile name.'
            : check.errors.studentId ||
                check.errors.fullName ||
                check.errors.university ||
                check.errors.course ||
                'Please verify your onboarding details.'
        );
        return;
      }
      if (studentId.trim().length > 0 && check.errors.studentId) {
        playSound('incorrect');
        setFormValidationError(check.errors.studentId);
        return;
      }
    }

    setFormValidationError(null);
    await onGoogleLogin(
      {
        university: activeIpta.name,
        course,
        studentId: studentId.trim(),
        fullName: fullName.trim(),
      },
      { preferRedirect }
    );
  };

  const displayedError = formValidationError || authError;

  return (
    <div className="min-h-screen aero-hero-panel text-white grid grid-cols-1 lg:grid-cols-12 relative overflow-hidden">
      {/* Subtle atmospheric blueprint grid */}
      <div className="absolute inset-0 aero-grid-overlay pointer-events-none opacity-65" />

      {/* Left Aerospace Showcase Column */}
      <div className="lg:col-span-7 relative flex flex-col justify-between p-6 sm:p-10 lg:p-14 overflow-hidden">
        <img
          src={VERIFIED_MEDIA.hangarHero.imageUrl}
          alt={VERIFIED_MEDIA.hangarHero.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-25 scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(155deg, rgba(6,13,26,0.92) 10%, rgba(11,25,44,0.82) 55%, rgba(15,35,63,0.92) 100%)',
          }}
        />
        {/* Electric cyan orbital glow */}
        <div className="hidden lg:block absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
        <div className="hidden lg:block absolute -top-24 left-1/3 w-80 h-80 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />

        {/* Brand Lockup */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 via-sky-400 to-cyan-300 flex items-center justify-center font-display font-bold text-[#060D1A] text-lg shadow-lg shadow-cyan-500/25">
              AE
            </div>
            <div>
              <div className="font-display font-bold text-xl tracking-tight text-[#F0F7FF]">
                AEROLEARN
              </div>
              <div className="text-xs text-cyan-300 tracking-wide">
                Aircraft Engineering Academy
              </div>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl aero-glass-dark text-[11px] font-mono-num text-cyan-200">
            <Compass className="w-3.5 h-3.5 text-cyan-400" />
            <span>PROPULSION · DIAGNOSTICS · 3D LAB</span>
          </div>
        </div>

        {/* Hero Copy */}
        <div className="relative z-10 max-w-2xl my-10 lg:my-14 space-y-6">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-cyan-300 tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            Learn · Explore · Inspect · Engineer
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.9rem] font-bold leading-[1.12] text-[#F0F7FF] text-balance">
            Next-Generation Aircraft Powerplant &amp; Maintenance Academy
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl">
            Engineered for Malaysian IPTA, UniKL MIAT, and Politeknik aerospace &amp; aircraft maintenance cohorts—uniting real-time 3D propulsion cutaways, virtual repair hangars, borescope inspection drills, and adaptive diagnostic mastery.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
            <div className="p-4 rounded-2xl aero-glass-dark">
              <div className="text-2xl font-display font-bold text-cyan-300 font-mono-num">
                15+ Engines
              </div>
              <div className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                3D Exploded &amp; System Views
              </div>
            </div>
            <div className="p-4 rounded-2xl aero-glass-dark">
              <div className="text-2xl font-display font-bold text-[#F0F7FF] font-mono-num">
                13 Campuses
              </div>
              <div className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                IPTA, UniKL MIAT &amp; Politeknik
              </div>
            </div>
            <div className="p-4 rounded-2xl aero-glass-dark">
              <div className="text-2xl font-display font-bold text-sky-300 font-mono-num">
                10 Formats
              </div>
              <div className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                Interactive Chapter Quizzes
              </div>
            </div>
          </div>
        </div>

        {/* Footer & Media Credit */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400 border-t border-white/10 pt-4">
          <span>
            Educational Simulation Platform · Not a substitute for approved Aircraft Maintenance Manuals (AMM)
          </span>
          <a
            href={VERIFIED_MEDIA.hangarHero.sourcePageUrl}
            target="_blank"
            rel="noreferrer"
            className="text-cyan-300/80 hover:text-cyan-200 underline underline-offset-2 shrink-0"
          >
            {VERIFIED_MEDIA.hangarHero.attribution}
          </a>
        </div>
      </div>

      {/* Right Glassmorphic Authentication Column */}
      <div className="lg:col-span-5 flex items-center justify-center p-4 sm:p-8 lg:p-10 relative z-10">
        <div className="w-full max-w-md rounded-3xl aero-glass-light text-slate-900 shadow-2xl shadow-slate-950/50 p-6 sm:p-8 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                Academy Portal
              </div>
              <h2 className="text-2xl font-display font-bold text-[#091529] mt-0.5">
                Campus Sign In &amp; Access
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Select your Malaysian campus &amp; programme to sign in with Google or explore local Preview Mode.
              </p>
            </div>
            <div className="shrink-0 pt-0.5">
              <PWAInstallButton variant="header" />
            </div>
          </div>

          {/* Auth Mode Switcher */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-200/75 rounded-xl border border-slate-200/80">
            {(
              [
                { id: 'login', label: 'Sign In' },
                { id: 'register', label: 'Register' },
                { id: 'admin', label: 'Admin' },
                { id: 'reset', label: 'Recovery' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playSound('click');
                  setActiveTab(tab.id);
                  setFormValidationError(null);
                }}
                className={`py-2 px-1 text-[11px] font-semibold rounded-lg transition-all cursor-pointer truncate ${
                  activeTab === tab.id
                    ? tab.id === 'admin'
                      ? 'bg-[#0B192C] text-cyan-300 shadow-sm'
                      : 'bg-white text-[#091529] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {displayedError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayedError}</span>
            </div>
          )}

          {activeTab === 'reset' ? (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  University / Academy Email Address
                </label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="student@siswa.uthm.edu.my"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 aero-btn-primary text-sm font-semibold rounded-xl transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <KeyRound className="w-4 h-4" />
                Check Account Recovery Guidance
              </button>
              {resetMessage && (
                <p className="text-xs text-slate-700 bg-sky-50 p-3.5 rounded-xl border border-sky-200 leading-relaxed">
                  {resetMessage}
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-4">
              {/* Campus Selector */}
              <div className="p-3.5 rounded-2xl bg-[#F0F7FF] border border-blue-200/70 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B192C]">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    Campus &amp; Programme
                  </div>
                  <div className="flex items-center gap-1 bg-white/80 p-0.5 rounded-lg border border-blue-100">
                    {(['ALL', 'IPTA', 'Politeknik'] as const).map((grp) => (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => handleSelectFilter(grp)}
                        className={`px-2 py-0.5 text-[11px] font-semibold rounded-md cursor-pointer transition-colors ${
                          institutionFilter === grp
                            ? 'bg-[#0B192C] text-cyan-300 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {grp === 'ALL' ? 'All' : grp}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Institution (IPTA / UniKL MIAT / Politeknik)
                  </label>
                  <select
                    value={selectedIptaCode}
                    onChange={(e) => handleSelectIpta(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    {filteredInstitutions.map((uni) => (
                      <option key={uni.code} value={uni.code}>
                        [{uni.code}] {uni.name.split('—')[1]?.trim() || uni.name} ({uni.campus})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Aerospace / Maintenance Programme
                  </label>
                  <select
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    {activeIpta.courses.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {activeTab === 'register' && (
                <div className="space-y-2.5">
                  <div className="px-3 py-2 rounded-xl bg-cyan-50 border border-cyan-200 text-[11px] text-cyan-950 font-medium">
                    New self-service registrations create verified Student profiles only.
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Matric / Student ID <span className="text-rose-600">*</span>
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="e.g. CD240108"
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-mono-num focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'admin' ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#0B192C] text-white space-y-2 border border-blue-500/25">
                    <div className="flex items-center gap-2 font-semibold text-sky-300 text-sm">
                      <ShieldCheck className="w-4 h-4" />
                      Institutional Admin Portal Access
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Authorized Super Admin and Institution Admin accounts sign in with verified Google credentials enforced by server-side RBAC rules.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleTriggerGoogleAuth(false)}
                    disabled={authLoading}
                    className="w-full py-3 px-4 aero-btn-primary disabled:opacity-60 text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {authLoading ? 'Verifying Admin Access...' : 'Sign In with Authorized Google'}
                  </button>
                </div>
              ) : (
                <>
                  {/* Primary Firebase Google Auth */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => void handleTriggerGoogleAuth(false)}
                      disabled={authLoading}
                      className="w-full py-3 px-4 aero-btn-primary disabled:opacity-60 text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      {authLoading
                        ? 'Connecting to Firebase Auth...'
                        : activeTab === 'register'
                          ? `Register Student Account (${activeIpta.code})`
                          : `Continue with Google (${activeIpta.code})`}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleTriggerGoogleAuth(true)}
                      disabled={authLoading}
                      className="w-full py-1.5 px-3 text-[11px] font-medium text-slate-600 hover:text-blue-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      Popup blocked or mobile browser? Sign in via Redirect
                    </button>
                  </div>

                  <div className="relative flex items-center py-0.5">
                    <div className="flex-grow border-t border-slate-200" />
                    <span className="px-3 text-[11px] font-medium text-slate-400">
                      or offline Sandbox Preview
                    </span>
                    <div className="flex-grow border-t border-slate-200" />
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                      <span>Sample Student Demo (Local Only)</span>
                      <span className="text-[10px] font-mono-num text-blue-700">No DB writes</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playSound('nav');
                        onDemoLogin('student', fullName, studentId, course, activeIpta.name);
                      }}
                      className="w-full py-2.5 px-4 bg-[#0B192C] hover:bg-[#112542] text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <GraduationCap className="w-4 h-4 text-cyan-300" />
                      Launch Student Sandbox ({activeIpta.code})
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
