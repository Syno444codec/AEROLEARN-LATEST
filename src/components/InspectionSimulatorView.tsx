import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  FileText,
  Search,
  ShieldCheck,
  Sparkles,
  Wrench,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { INSPECTION_SCENARIOS } from '../data/curriculum';
import { EXTRA_INSPECTION_SCENARIOS } from '../data/troubleshootingGallery';
import { findVerifiedMediaByUrl } from '../data/verifiedMedia';
import { useFeedback } from '../lib/feedbackSystem';
import {
  InspectionChecklistStatus,
  InspectionReport,
  InspectionScenario,
} from '../types/aerolearn';

interface InspectionSimulatorViewProps {
  studentName: string;
  reports: InspectionReport[];
  onSubmitReport: (report: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'>) => void;
  onOpenRepairBay?: () => void;
}

const ALL_INSPECTION_SCENARIOS: InspectionScenario[] = [
  ...INSPECTION_SCENARIOS,
  ...EXTRA_INSPECTION_SCENARIOS,
];

const AREA_FILTERS = [
  'All Areas',
  'Fan Inspection',
  'Compressor Inspection',
  'Turbine Section',
  'Visual Inspection',
  'Oil & Fuel / Bearings & Seals',
  'Borescope Learning',
] as const;

const STATUS_OPTIONS: InspectionChecklistStatus[] = [
  'Satisfactory',
  'Unsatisfactory',
  'Requires Further Inspection',
  'Not Applicable',
];

export const InspectionSimulatorView: React.FC<InspectionSimulatorViewProps> = ({
  studentName,
  reports,
  onSubmitReport,
  onOpenRepairBay,
}) => {
  const { playSound } = useFeedback();

  const [areaFilter, setAreaFilter] = useState<string>('All Areas');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(ALL_INSPECTION_SCENARIOS[0].id);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [activeHotspotIdx, setActiveHotspotIdx] = useState<number | null>(0);
  const [visitedHotspots, setVisitedHotspots] = useState<number[]>([0]);

  const [readinessCompleted, setReadinessCompleted] = useState<boolean>(false);
  const [readinessChecks, setReadinessChecks] = useState<Record<string, boolean>>({
    ppe: false,
    cleanliness: false,
    fodCheck: false,
    toolInventory: false,
    equipmentReady: false,
  });

  const [checklistState, setChecklistState] = useState<
    Record<string, InspectionChecklistStatus>
  >({});
  const [selectedDefects, setSelectedDefects] = useState<string[]>([]);
  const [observations, setObservations] = useState<string>('');
  const [generatedReport, setGeneratedReport] = useState<Omit<
    InspectionReport,
    'id' | 'userId' | 'createdAt'
  > | null>(null);

  const filteredScenarios = useMemo(() => {
    if (areaFilter === 'All Areas') return ALL_INSPECTION_SCENARIOS;
    return ALL_INSPECTION_SCENARIOS.filter((sc) => sc.category === areaFilter);
  }, [areaFilter]);

  const activeScenario: InspectionScenario = useMemo(
    () =>
      filteredScenarios.find((s) => s.id === selectedScenarioId) ||
      filteredScenarios[0] ||
      ALL_INSPECTION_SCENARIOS[0],
    [filteredScenarios, selectedScenarioId]
  );

  const mediaMeta = useMemo(
    () => findVerifiedMediaByUrl(activeScenario.image),
    [activeScenario.image]
  );

  const allReadinessChecked = useMemo(
    () => Object.values(readinessChecks).every(Boolean),
    [readinessChecks]
  );

  const handleSelectScenario = (sc: InspectionScenario) => {
    playSound('click');
    setSelectedScenarioId(sc.id);
    setZoomLevel(1);
    setActiveHotspotIdx(0);
    setVisitedHotspots([0]);
    setReadinessCompleted(false);
    setReadinessChecks({
      ppe: false,
      cleanliness: false,
      fodCheck: false,
      toolInventory: false,
      equipmentReady: false,
    });
    setChecklistState({});
    setSelectedDefects([]);
    setObservations('');
    setGeneratedReport(null);
  };

  const handleSelectHotspot = (idx: number) => {
    playSound('inspectScan');
    setActiveHotspotIdx(idx);
    if (!visitedHotspots.includes(idx)) {
      setVisitedHotspots((prev) => [...prev, idx]);
    }
  };

  const toggleDefect = (defect: string) => {
    playSound('click');
    setSelectedDefects((prev) =>
      prev.includes(defect) ? prev.filter((d) => d !== defect) : [...prev, defect]
    );
  };

  const handleSubmitInspection = (e: React.FormEvent) => {
    e.preventDefault();
    let correctChecks = 0;
    activeScenario.checklist.forEach((item) => {
      if (checklistState[item.id] === item.expectedStatus) {
        correctChecks += 1;
      }
    });

    const checklistScore =
      (correctChecks / Math.max(activeScenario.checklist.length, 1)) * 70;
    const defectMatches = activeScenario.expectedDefects.filter((d) =>
      selectedDefects.includes(d)
    ).length;
    const defectScore =
      (defectMatches / Math.max(activeScenario.expectedDefects.length, 1)) * 30;

    const marksAwarded = Math.round(checklistScore + defectScore);
    const overallAssessment =
      marksAwarded >= 85
        ? 'Thorough Simulated Finding Accuracy'
        : marksAwarded >= 60
          ? 'Acceptable Training Inspection'
          : 'Needs Additional Borescope & Visual Practice';

    const reportPayload: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'> = {
      studentName,
      engineModel: activeScenario.engineModel,
      category: activeScenario.category,
      marksAwarded,
      defectsIdentified: selectedDefects.length,
      totalItems: activeScenario.checklist.length,
      observations:
        observations.trim() ||
        'Simulated checklist completed without supplemental text remarks.',
      overallAssessment,
    };

    playSound(marksAwarded >= 60 ? 'xp' : 'incorrect');
    setGeneratedReport(reportPayload);
    onSubmitReport(reportPayload);
  };

  return (
    <div className="space-y-6">
      {/* Mandatory Aviation Safety Disclaimer */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <span className="font-semibold">Training Simulation – Not an approved maintenance instruction:</span>{' '}
          This aircraft engine inspection simulator is strictly for academic training. Never treat a simulated checklist or report as an approved maintenance release, airworthiness certification, or actual maintenance sign-off. Actual aircraft maintenance must always follow the current approved Aircraft Maintenance Manual (AMM) and authorised personnel procedures.
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
            Aircraft Engine Inspection Simulator
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Visual, borescope, oil/bearing seal, and core gas-path inspection training with pre-inspection safety gating and structured debriefing.
          </p>
        </div>
        {onOpenRepairBay && (
          <button
            type="button"
            onClick={() => {
              playSound('nav');
              onOpenRepairBay();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#071529] hover:bg-slate-800 text-white text-xs font-semibold border border-cyan-500/25 transition-colors cursor-pointer shrink-0"
          >
            <Wrench className="w-4 h-4 text-cyan-300" />
            Launch Playable 3D Repair Bay
          </button>
        )}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {AREA_FILTERS.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              playSound('click');
              setAreaFilter(cat);
              const firstMatch =
                cat === 'All Areas'
                  ? ALL_INSPECTION_SCENARIOS[0]
                  : ALL_INSPECTION_SCENARIOS.find((s) => s.category === cat);
              if (firstMatch) handleSelectScenario(firstMatch);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              areaFilter === cat
                ? 'bg-[#071529] text-cyan-200 border-cyan-400'
                : 'bg-white text-slate-700 border-slate-200 hover:border-cyan-400'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Scenario Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {filteredScenarios.map((sc) => {
          const isActive = sc.id === activeScenario.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectScenario(sc)}
              className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#071529] text-white border-cyan-500/40 shadow-md shadow-cyan-950/15'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-cyan-400'
              }`}
            >
              <div className={`text-[11px] font-medium ${isActive ? 'text-cyan-300' : 'text-sky-700'}`}>
                {sc.code}
              </div>
              <div className="text-sm font-semibold mt-0.5 truncate">{sc.engineModel}</div>
              <div className={`text-xs mt-1 truncate ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                {sc.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* STAGE 1: PRE-INSPECTION SAFETY & FOD ACCOUNTABILITY GATE */}
      {!readinessCompleted ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center text-sky-700">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Pre-Inspection Safety Briefing &amp; Tool Accountability
              </h2>
              <p className="text-xs text-slate-500">
                Complete the mandatory ramp preparation checklist before unlocking the inspection workspace for {activeScenario.engineModel}.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[
              { id: 'ppe', label: 'Personal Protective Equipment (PPE) Confirmed', desc: 'Safety footwear, anti-static clothing, safety glasses, and hearing protection verified.' },
              { id: 'cleanliness', label: 'Work Area Cleanliness & Stand Security', desc: 'Engine cowl area free of standing fuel, grease pooling, and loose debris.' },
              { id: 'fodCheck', label: 'FOD Prevention & Hazard Awareness', desc: 'Ramp sweep verified; engine intake and exhaust danger areas secured.' },
              { id: 'toolInventory', label: 'Shadow-Board Tool Accountability Check', desc: 'Borescope kit, mirror, flashlight, and gauges checked against inventory list (0 missing).' },
              { id: 'equipmentReady', label: 'Inspection Equipment Calibration', desc: 'Borescope light source and articulation probe verified operational.' },
            ].map((chk) => {
              const checked = !!readinessChecks[chk.id];
              return (
                <button
                  key={chk.id}
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setReadinessChecks((prev) => ({ ...prev, [chk.id]: !prev[chk.id] }));
                  }}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                    checked
                      ? 'bg-emerald-50/70 border-emerald-300 text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-cyan-300'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-md border flex items-center justify-center mt-0.5 shrink-0 ${
                    checked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300 bg-white'
                  }`}>
                    {checked && <CheckSquare className="w-3.5 h-3.5" />}
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold">{chk.label}</div>
                    <div className="text-[11px] text-slate-500">{chk.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs font-medium text-slate-600">
              {Object.values(readinessChecks).filter(Boolean).length} of 5 safety items confirmed
            </span>
            <button
              type="button"
              disabled={!allReadinessChecked}
              onClick={() => {
                playSound('toolLatch');
                setReadinessCompleted(true);
              }}
              className={`px-5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                allReadinessChecked
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white hover:opacity-95 cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              Unlock Inspection Workspace
            </button>
          </div>
        </div>
      ) : (
        /* STAGE 2: INTERACTIVE INSPECTION WORKSPACE */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Zoomable Image Stage with Pulse Hotspots */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-sky-700">{activeScenario.code}</div>
                <h2 className="text-base font-semibold text-slate-900">{activeScenario.title}</h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playSound('inspectScan');
                    setZoomLevel((z) => Math.max(1, Number((z - 0.5).toFixed(1))));
                  }}
                  className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono-num px-2 text-slate-700">{zoomLevel}x</span>
                <button
                  type="button"
                  onClick={() => {
                    playSound('inspectScan');
                    setZoomLevel((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))));
                  }}
                  className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 h-80">
              <div
                className="w-full h-full transition-transform duration-200 ease-out origin-center relative"
                style={{ transform: `scale(${zoomLevel})` }}
              >
                <img
                  src={activeScenario.image}
                  alt={activeScenario.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {activeScenario.focusAreas.map((fa, idx) => {
                  const isActive = activeHotspotIdx === idx;
                  const isVisited = visitedHotspots.includes(idx);
                  return (
                    <button
                      key={fa.label}
                      type="button"
                      onClick={() => handleSelectHotspot(idx)}
                      style={{ left: `${fa.xPct}%`, top: `${fa.yPct}%` }}
                      title={`Zone ${idx + 1}: ${fa.label}`}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 flex items-center justify-center text-[11px] font-bold cursor-pointer transition-transform hover:scale-110 ${
                        isActive
                          ? 'bg-cyan-400 border-white text-slate-950 scale-110 shadow-lg'
                          : isVisited
                            ? 'bg-sky-600 border-white text-white'
                            : 'bg-rose-600 border-white text-white animate-pulse'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {mediaMeta && (
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 px-1">
                <span className="truncate">{mediaMeta.attribution}</span>
                <a
                  href={mediaMeta.sourcePageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sky-700 hover:underline font-medium shrink-0"
                >
                  Source <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            {activeHotspotIdx !== null && activeScenario.focusAreas[activeHotspotIdx] && (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <div className="font-semibold text-slate-900 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5 text-sky-600" />
                    Zone {activeHotspotIdx + 1}: {activeScenario.focusAreas[activeHotspotIdx].label}
                  </span>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">
                    Visited &amp; Inspected
                  </span>
                </div>
                <p className="text-slate-600 mt-1">
                  {activeScenario.focusAreas[activeHotspotIdx].note}
                </p>
              </div>
            )}

            <p className="text-xs text-slate-600">{activeScenario.summary}</p>
          </div>

          {/* Right: Inspection Checklist & Findings Form */}
          <form
            onSubmit={handleSubmitInspection}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 space-y-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                Simulated Inspection Checklist
              </h3>
              <button
                type="button"
                onClick={() => setReadinessCompleted(false)}
                className="text-[11px] text-sky-700 hover:underline cursor-pointer"
              >
                Review Safety Briefing
              </button>
            </div>

            <div className="space-y-3">
              {activeScenario.checklist.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900">{item.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{item.guidance}</div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {STATUS_OPTIONS.map((st) => {
                      const selected = checklistState[item.id] === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => {
                            playSound('click');
                            setChecklistState((prev) => ({ ...prev, [item.id]: st }));
                          }}
                          className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#071529] text-white border-cyan-500'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-cyan-300'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Defect Selection */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                Identify Potential Defects Observed
              </div>
              <div className="space-y-1.5">
                {[
                  ...activeScenario.expectedDefects,
                  'No defect detected — full assembly serviceable',
                ].map((defect) => (
                  <label
                    key={defect}
                    className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedDefects.includes(defect)}
                      onChange={() => toggleDefect(defect)}
                      className="accent-cyan-600"
                    />
                    <span>{defect}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-900 mb-1.5">
                Inspection Observations
              </label>
              <textarea
                rows={3}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Document simulated findings, locations, and recommended next study/AMM reference step..."
                className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-cyan-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white text-sm font-semibold rounded-xl hover:opacity-95 transition-opacity cursor-pointer"
            >
              Generate Simulated Inspection Report &amp; Debrief
            </button>
          </form>
        </div>
      )}

      {/* STAGE 3: TECHNICAL DEBRIEF & LEARNING ANALYSIS */}
      {generatedReport && (
        <div className="bg-white border border-emerald-300 rounded-2xl p-6 space-y-5 shadow-lg bg-emerald-50/20">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg">
                {generatedReport.marksAwarded}%
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Inspection Debrief &amp; Learning Analysis
                </h3>
                <p className="text-xs text-slate-600">
                  Trainee: {generatedReport.studentName} · Engine Model: {generatedReport.engineModel} · Assessment: {generatedReport.overallAssessment}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setGeneratedReport(null);
                setReadinessCompleted(false);
              }}
              className="px-4 py-2 text-xs font-medium border border-slate-200 bg-white rounded-xl hover:bg-slate-50 cursor-pointer"
            >
              Start New Inspection Scenario
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Performance Summary
              </div>
              <p className="text-slate-600 leading-relaxed">
                Checklist completed with {generatedReport.defectsIdentified} defect classifications recorded against {generatedReport.totalItems} inspection items.
              </p>
              <div className="text-[11px] text-sky-700 font-medium">
                Training Simulation Score: {generatedReport.marksAwarded} / 100
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-sky-600" />
                Engineering Explanations
              </div>
              <p className="text-slate-600 leading-relaxed">
                Observed surface scoring or thermal oxidation indicates local material distress. Trainees must distinguish between superficial coating wear and structural cracking.
              </p>
              <div className="space-y-1 pt-1">
                <span className="inline-block px-2 py-0.5 rounded bg-sky-50 text-sky-800 text-[10px] font-semibold mr-1">
                  GENERAL ENGINEERING THEORY
                </span>
                <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-semibold">
                  EDUCATIONAL SIMULATION
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Study Recommendations
              </div>
              <p className="text-slate-600 leading-relaxed">
                Review Chapter Notes on Gas Turbine Hot Section Materials and NDT Inspection Standards. Practise identifying blade root platform stress concentrations.
              </p>
              <div className="text-[11px] text-slate-500">
                Status: Pending Source Verification against specific OEM task cards.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Logged Reports History */}
      {reports.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <FileText className="w-4 h-4 text-sky-600" />
            Simulated Inspection Logbook ({reports.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="p-3.5 rounded-xl border border-slate-200 text-xs space-y-1"
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>{rep.engineModel}</span>
                  <span className="font-mono-num text-sky-700">{rep.marksAwarded}%</span>
                </div>
                <div className="text-slate-500">
                  {rep.category} · {rep.overallAssessment}
                </div>
                <p className="text-slate-700 pt-1">{rep.observations}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

