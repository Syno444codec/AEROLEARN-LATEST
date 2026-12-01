import React, { useState } from 'react';
import { AlertCircle, ArrowRight, Building2, LogOut, ShieldCheck, UserCheck } from 'lucide-react';
import { MALAYSIAN_IPTA_UNIVERSITIES } from '../data/curriculum';
import { validateOnboardingInput } from '../lib/onboarding';
import { useFeedback } from '../lib/feedbackSystem';

export interface CampusOnboardingInitialValues {
  email: string;
  fullName: string;
  studentId: string;
  university: string;
  course: string;
  semester: string;
  photoUrl: string;
}

interface CampusOnboardingViewProps {
  initialValues: CampusOnboardingInitialValues;
  submitting: boolean;
  submitError: string | null;
  onComplete: (values: {
    fullName: string;
    studentId: string;
    university: string;
    course: string;
    semester: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export const CampusOnboardingView: React.FC<CampusOnboardingViewProps> = ({
  initialValues,
  submitting,
  submitError,
  onComplete,
  onSignOut,
}) => {
  const { playSound } = useFeedback();
  const matchedUni =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === initialValues.university) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  const [university, setUniversity] = useState(matchedUni.name);
  const [course, setCourse] = useState(
    matchedUni.courses.includes(initialValues.course)
      ? initialValues.course
      : matchedUni.courses[0]
  );
  const [fullName, setFullName] = useState(initialValues.fullName);
  const [studentId, setStudentId] = useState(initialValues.studentId);
  const [semester, setSemester] = useState(initialValues.semester || 'Semester 1');
  const [validationError, setValidationError] = useState<string | null>(null);

  const selectedUniObj =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === university) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateOnboardingInput({
      fullName,
      studentId,
      university,
      course,
      semester,
    });
    if (!check.valid) {
      playSound('incorrect');
      const firstErr =
        check.errors.fullName ||
        check.errors.studentId ||
        check.errors.university ||
        check.errors.course ||
        check.errors.semester ||
        'Please complete all required campus details.';
      setValidationError(firstErr);
      return;
    }
    playSound('xp');
    setValidationError(null);
    await onComplete(check.sanitized);
  };

  return (
    <div className="min-h-screen aero-hero-panel relative flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      <div className="absolute inset-0 aero-grid-overlay pointer-events-none opacity-65" />

      <div className="relative z-10 w-full max-w-lg aero-glass-light text-slate-900 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 via-sky-400 to-cyan-300 flex items-center justify-center font-display font-bold text-[#060D1A] text-base shrink-0 shadow-md">
              AE
            </div>
            <div>
              <h1 className="text-lg font-display font-bold text-[#091529]">
                Complete Student Campus Profile
              </h1>
              <p className="text-xs text-slate-600 mt-0.5">
                Signed in as <span className="font-semibold text-blue-800">{initialValues.email}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onSignOut()}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Switch
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#F0F7FF] border border-blue-200 text-xs text-[#0B192C] flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <span>
            Confirm your Malaysian IPTA, UniKL MIAT, or Politeknik campus, programme, and official Matric / Student ID. Self-registration creates a Student-role account isolated to your institution.
          </span>
        </div>

        {(validationError || submitError) && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{validationError || submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Matric / Student ID <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g. CD240108 / 18DAM24F1001"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-mono-num focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              <span className="inline-flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                Institution (IPTA / UniKL MIAT / Politeknik)
              </span>
            </label>
            <select
              value={university}
              onChange={(e) => {
                const nextUni = e.target.value;
                setUniversity(nextUni);
                const found = MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === nextUni);
                if (found && found.courses.length > 0) {
                  setCourse(found.courses[0]);
                }
              }}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <optgroup label="Public Universities & Aviation Technology (IPTA / UniKL MIAT)">
                {MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === 'IPTA').map(
                  (uni) => (
                    <option key={uni.code} value={uni.name}>
                      [{uni.code}] {uni.name} ({uni.campus})
                    </option>
                  )
                )}
              </optgroup>
              <optgroup label="Politeknik Malaysia">
                {MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === 'Politeknik').map(
                  (uni) => (
                    <option key={uni.code} value={uni.name}>
                      [{uni.code}] {uni.name} ({uni.campus})
                    </option>
                  )
                )}
              </optgroup>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Enrolled Aerospace / Maintenance Programme
              </label>
              <select
                value={
                  selectedUniObj.courses.includes(course) ? course : selectedUniObj.courses[0]
                }
                onChange={(e) => setCourse(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {selectedUniObj.courses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Semester</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white text-slate-900 focus:outline-none focus:border-blue-600"
              >
                {[
                  'Semester 1',
                  'Semester 2',
                  'Semester 3',
                  'Semester 4',
                  'Semester 5',
                  'Semester 6',
                  'Semester 7',
                  'Semester 8',
                ].map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 aero-btn-primary disabled:opacity-60 text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            {submitting ? 'Saving Profile...' : 'Save Student Profile & Enter Academy'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
