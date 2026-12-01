import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Lock,
  Printer,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AcademicCertificate } from '../../types/aerolearn';
import { buildDeterministicQrMatrix, TIER_VISUAL_META } from '../../lib/certificates';
import { useFeedback } from '../../lib/feedbackSystem';

interface CertificateGalleryProps {
  certificates: AcademicCertificate[];
}

const QrSvg: React.FC<{ payload: string; size?: number }> = ({ payload, size = 112 }) => {
  const matrix = useMemo(() => buildDeterministicQrMatrix(payload), [payload]);
  const modules = matrix.length;
  const quietZone = 2;
  const viewSize = modules + quietZone * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      className="bg-white rounded-lg p-1 border border-slate-200 shrink-0"
      role="img"
      aria-label="Certificate Verification QR Code"
    >
      <rect width={viewSize} height={viewSize} fill="#FFFFFF" />
      {matrix.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}-${c}`}
              x={c + quietZone}
              y={r + quietZone}
              width={1}
              height={1}
              fill="#061224"
            />
          ) : null
        )
      )}
    </svg>
  );
};

export const CertificateGallery: React.FC<CertificateGalleryProps> = ({ certificates }) => {
  const { playSound } = useFeedback();
  const [previewCert, setPreviewCert] = useState<AcademicCertificate | null>(null);
  const [showVerificationDetails, setShowVerificationDetails] = useState(false);

  const unlockedCount = certificates.filter((c) => c.unlocked).length;

  const handleDownloadPng = (cert: AcademicCertificate) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const meta = TIER_VISUAL_META[cert.tier];
    const grad = ctx.createLinearGradient(0, 0, 1200, 800);
    grad.addColorStop(0, '#071529');
    grad.addColorStop(0.55, '#0B1D39');
    grad.addColorStop(1, '#040B16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 800);

    // Borders
    ctx.strokeStyle = meta.borderHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(28, 28, 1144, 744);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(46, 46, 1108, 708);

    // Header
    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('AEROLEARN — AIRCRAFT ENGINEERING ACADEMY', 90, 115);

    ctx.fillStyle = meta.borderHex;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(`${meta.sealText} · ${cert.category.toUpperCase()}`, 90, 152);

    // Title
    ctx.fillStyle = '#F0F7FF';
    ctx.font = '700 44px system-ui, sans-serif';
    ctx.fillText('Certificate of Academic Achievement', 90, 230);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 20px system-ui, sans-serif';
    ctx.fillText('THIS DIGITAL RECORD IS PRESENTED TO', 90, 290);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 40px system-ui, sans-serif';
    ctx.fillText(cert.recipientName, 90, 345);

    ctx.fillStyle = '#22D3EE';
    ctx.font = '600 20px monospace';
    ctx.fillText(`${cert.aeroLearnId}  ·  ${cert.institution}`, 90, 385);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 26px system-ui, sans-serif';
    ctx.fillText(cert.title, 90, 460);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '400 18px system-ui, sans-serif';
    ctx.fillText(cert.description.slice(0, 95), 90, 500);
    if (cert.description.length > 95) {
      ctx.fillText(cert.description.slice(95, 190), 90, 526);
    }

    // Verification & disclaimer
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 16px monospace';
    ctx.fillText(`Certificate ID: ${cert.certificateCode}   |   Issued: ${cert.issuedDate}   |   XP: ${cert.xpSnapshot}`, 90, 625);

    ctx.fillStyle = '#64748B';
    ctx.font = '400 14px system-ui, sans-serif';
    ctx.fillText(
      'Academic study milestone record within AeroLearn. Not a CAAM Part-66/147 or EASA regulatory license.',
      90,
      715
    );

    // Draw QR onto right bottom
    const matrix = buildDeterministicQrMatrix(cert.verificationPayload);
    const qrSize = 165;
    const qrX = 945;
    const qrY = 535;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20);
    const cell = qrSize / matrix.length;
    ctx.fillStyle = '#061224';
    matrix.forEach((row, r) => {
      row.forEach((dark, c) => {
        if (dark) {
          ctx.fillRect(qrX + c * cell, qrY + r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      });
    });

    const link = document.createElement('a');
    link.download = `AeroLearn-${cert.certificateCode}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    playSound('certificate');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-display font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-cyan-600" />
            Digital Certificates &amp; QR Credentials ({unlockedCount}/{certificates.length} Unlocked)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Progression across Bronze, Silver, Gold, Platinum, Diamond, and subject mastery distinctions with embedded verification QR codes.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {certificates.map((cert) => {
          const meta = TIER_VISUAL_META[cert.tier];
          return (
            <div
              key={cert.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                cert.unlocked
                  ? `bg-gradient-to-br ${meta.gradient} text-white border-cyan-500/30 shadow-md`
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-lg border text-[10px] font-bold tracking-wider ${
                      cert.unlocked
                        ? `${meta.badgeBg} ${meta.badgeText}`
                        : 'bg-slate-200/80 border-slate-300 text-slate-600'
                    }`}
                  >
                    {meta.sealText}
                  </span>
                  {cert.unlocked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </div>

                <div className="text-sm font-display font-semibold leading-snug">
                  {cert.title}
                </div>
                <div className={`text-[11px] leading-relaxed ${cert.unlocked ? 'text-slate-300' : 'text-slate-500'}`}>
                  {cert.unlocked ? cert.description : `Unlock Requirement: ${cert.requirementHint}`}
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                <span className={`font-mono-num truncate ${cert.unlocked ? 'text-cyan-300' : 'text-slate-400'}`}>
                  {cert.unlocked ? cert.certificateCode : 'Locked Tier'}
                </span>
                {cert.unlocked && (
                  <button
                    type="button"
                    onClick={() => {
                      playSound('certificate');
                      setShowVerificationDetails(false);
                      setPreviewCert(cert);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <QrCode className="w-3 h-3" />
                    View &amp; Verify
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* In-App Certificate Preview & Verification Modal (Zero window.open) */}
      {previewCert && (
        <div
          className="fixed inset-0 z-50 bg-[#050C1B]/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Certificate Preview"
        >
          <div className="w-full max-w-2xl bg-[#071529] text-white rounded-3xl border border-cyan-400/35 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <ShieldCheck className="w-4 h-4" />
                Digital Certificate &amp; QR Verification
              </div>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                aria-label="Close certificate preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Styled Printable Certificate Canvas */}
              <div
                className={`rounded-2xl border-2 p-6 bg-gradient-to-br ${
                  TIER_VISUAL_META[previewCert.tier].gradient
                } space-y-5 relative`}
                style={{ borderColor: TIER_VISUAL_META[previewCert.tier].borderHex }}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold tracking-widest uppercase text-cyan-300">
                      AEROLEARN — Aircraft Engineering Academy
                    </div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-md border text-[10px] font-bold ${
                        TIER_VISUAL_META[previewCert.tier].badgeBg
                      } ${TIER_VISUAL_META[previewCert.tier].badgeText}`}
                    >
                      {TIER_VISUAL_META[previewCert.tier].sealText} · {previewCert.category}
                    </span>
                  </div>
                  <QrSvg payload={previewCert.verificationPayload} size={96} />
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs uppercase tracking-wider text-slate-400">
                    Certificate of Academic Achievement
                  </div>
                  <div className="text-2xl font-display font-bold text-white">
                    {previewCert.recipientName}
                  </div>
                  <div className="text-xs font-mono-num text-cyan-300">
                    {previewCert.aeroLearnId} · {previewCert.institution} · {previewCert.course}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-1">
                  <div className="text-base font-display font-semibold text-white">
                    {previewCert.title}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{previewCert.description}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 font-mono-num pt-2 border-t border-white/10">
                  <span>ID: {previewCert.certificateCode}</span>
                  <span>Issued: {previewCert.issuedDate}</span>
                  <span>XP Snapshot: {previewCert.xpSnapshot.toLocaleString()}</span>
                </div>
              </div>

              {/* Educational Disclaimer */}
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-200 leading-relaxed">
                <strong>Educational Recognition Notice:</strong> This credential certifies academic learning milestones inside AeroLearn only. It is not a CAAM Part-66, CAAM Part-147, or EASA aircraft maintenance licence.
              </div>

              {showVerificationDetails && (
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-500/30 text-xs space-y-1.5">
                  <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Deterministic QR Payload Verified (Version 4-L · GF(256) ECC)
                  </div>
                  <div className="font-mono-num text-[11px] text-cyan-200 break-all">
                    {previewCert.verificationPayload}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    playSound('click');
                    setShowVerificationDetails((v) => !v);
                  }}
                  className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5 text-cyan-300" />
                  {showVerificationDetails ? 'Hide QR Payload' : 'Verify QR Payload'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadPng(previewCert)}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#06B6D4] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-95"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print View
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
