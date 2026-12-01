import {
  AcademicCertificate,
  CertificateTier,
  TopicMetric,
  UserProfile,
} from '../types/aerolearn';
import { deriveAeroLearnId } from './privacy';

export const TIER_VISUAL_META: Record<
  CertificateTier,
  {
    gradient: string;
    borderHex: string;
    badgeBg: string;
    badgeText: string;
    accentHex: string;
    sealText: string;
  }
> = {
  Bronze: {
    gradient: 'from-[#3B2618] via-[#1C1410] to-[#071529]',
    borderHex: '#CD7F32',
    badgeBg: 'bg-amber-900/30 border-amber-500/40',
    badgeText: 'text-amber-300',
    accentHex: '#D97706',
    sealText: 'TIER I · BRONZE',
  },
  Silver: {
    gradient: 'from-[#283548] via-[#152236] to-[#071529]',
    borderHex: '#CBD5E1',
    badgeBg: 'bg-slate-400/20 border-slate-300/40',
    badgeText: 'text-slate-200',
    accentHex: '#94A3B8',
    sealText: 'TIER II · SILVER',
  },
  Gold: {
    gradient: 'from-[#3D2E08] via-[#1B180B] to-[#071529]',
    borderHex: '#FACC15',
    badgeBg: 'bg-yellow-500/20 border-yellow-400/50',
    badgeText: 'text-yellow-300',
    accentHex: '#EAB308',
    sealText: 'TIER III · GOLD',
  },
  Platinum: {
    gradient: 'from-[#163449] via-[#0C2138] to-[#060D1A]',
    borderHex: '#38BDF8',
    badgeBg: 'bg-sky-500/20 border-sky-400/50',
    badgeText: 'text-sky-200',
    accentHex: '#38BDF8',
    sealText: 'TIER IV · PLATINUM',
  },
  Diamond: {
    gradient: 'from-[#163A59] via-[#0B1E3D] to-[#050C1B]',
    borderHex: '#22D3EE',
    badgeBg: 'bg-cyan-400/20 border-cyan-300/60',
    badgeText: 'text-cyan-200',
    accentHex: '#22D3EE',
    sealText: 'TIER V · DIAMOND',
  },
};

function fnv1aHashHex(input: string): string {
  let hash1 = 0x811c9dc5;
  let hash2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    hash1 ^= code;
    hash1 = Math.imul(hash1, 0x01000193) >>> 0;
    hash2 ^= code + ((i + 1) * 17);
    hash2 = Math.imul(hash2, 0x85ebca6b) >>> 0;
  }
  return `${hash1.toString(16).toUpperCase().padStart(8, '0')}${hash2
    .toString(16)
    .toUpperCase()
    .padStart(8, '0')}`;
}

export function generateCertificateCode(uid: string, certKey: string): string {
  const digest = fnv1aHashHex(`${uid}::${certKey}::AEROLEARN_CERT_V1`);
  return `AL-CERT-${digest.slice(0, 4)}-${digest.slice(4, 8)}-${digest.slice(8, 12)}`;
}

export function buildCertificateVerificationPayload(params: {
  certificateCode: string;
  aeroLearnId: string;
  tier: CertificateTier;
  category: string;
  xpSnapshot: number;
}): string {
  // Concise URL/text verification payload (<= 78 bytes for crisp Version 4-L QR scanning)
  return `AEROLEARN|${params.certificateCode}|${params.aeroLearnId}|${params.tier.toUpperCase()}|XP:${params.xpSnapshot}`;
}

export function evaluateAcademicCertificates(params: {
  profile: UserProfile;
  xp: number;
  avgQuizScore: number;
  uniqueQuizzesCount: number;
  uniqueProblemsSolved: number;
  uniqueInspectionsCount: number;
  topicMetrics: TopicMetric[];
}): AcademicCertificate[] {
  const {
    profile,
    xp,
    avgQuizScore,
    uniqueQuizzesCount,
    uniqueProblemsSolved,
    uniqueInspectionsCount,
    topicMetrics,
  } = params;
  const aeroLearnId = deriveAeroLearnId(profile.uid);
  const completedCount = new Set(profile.completedChapters).size;
  const todayIso = new Date().toISOString().slice(0, 10);

  const tierSpecs: Array<{
    key: string;
    tier: CertificateTier;
    title: string;
    category: string;
    description: string;
    unlocked: boolean;
    requirementHint: string;
  }> = [
    {
      key: 'tier-bronze',
      tier: 'Bronze',
      title: 'AeroLearn Foundations Cadet',
      category: 'Academy Tier Milestone',
      description:
        'Awarded for initiating structured aircraft engineering study across chapters and foundation assessments.',
      unlocked: xp >= 200 || (completedCount >= 1 && uniqueQuizzesCount >= 1),
      requirementHint: 'Reach 200 XP or complete 1 chapter + 1 unique quiz.',
    },
    {
      key: 'tier-silver',
      tier: 'Silver',
      title: 'Propulsion & Systems Practitioner',
      category: 'Academy Tier Milestone',
      description:
        'Recognises consistent multi-chapter mastery across gas turbine principles and maintenance fundamentals.',
      unlocked: xp >= 600 && completedCount >= 2 && uniqueQuizzesCount >= 2,
      requirementHint: 'Reach 600 XP, 2 chapters, and 2 unique quizzes.',
    },
    {
      key: 'tier-gold',
      tier: 'Gold',
      title: 'Gas Turbine & Diagnostics Specialist',
      category: 'Academy Tier Milestone',
      description:
        'Earned through verified numerical calculations, troubleshooting logic, and propulsion assessment accuracy.',
      unlocked:
        xp >= 1200 && completedCount >= 4 && uniqueQuizzesCount >= 3 && uniqueProblemsSolved >= 2,
      requirementHint: 'Reach 1,200 XP, 4 chapters, 3 quizzes, and 2 solved problems.',
    },
    {
      key: 'tier-platinum',
      tier: 'Platinum',
      title: 'Senior Airframe & Powerplant Scholar',
      category: 'Academy Tier Milestone',
      description:
        'Demonstrates advanced proficiency combining engine inspection simulation, 3D system mastery, and problem solving.',
      unlocked:
        xp >= 2000 &&
        completedCount >= 6 &&
        uniqueQuizzesCount >= 5 &&
        uniqueInspectionsCount >= 1,
      requirementHint: 'Reach 2,000 XP, 6 chapters, 5 quizzes, and 1 engine inspection.',
    },
    {
      key: 'tier-diamond',
      tier: 'Diamond',
      title: 'AeroLearn Academy Distinction Laureate',
      category: 'Academy Tier Milestone',
      description:
        'Highest student distinction within AeroLearn recognising sustained engineering accuracy across all study domains.',
      unlocked:
        xp >= 3000 && completedCount >= 8 && avgQuizScore >= 80 && uniqueInspectionsCount >= 2,
      requirementHint: 'Reach 3,000 XP, 8 chapters, ≥80% quiz average, and 2 inspections.',
    },
  ];

  // Add top subject track achievements (up to 3 distinct categories where combined accuracy >= 75%)
  const masteredTracks = topicMetrics
    .filter((m) => m.combinedAccuracy >= 75 && m.totalAttempts >= 1)
    .sort((a, b) => b.combinedAccuracy - a.combinedAccuracy)
    .slice(0, 3);

  const trackSpecs = masteredTracks.map((m) => {
    const tier: CertificateTier =
      m.combinedAccuracy >= 92 ? 'Gold' : m.combinedAccuracy >= 84 ? 'Silver' : 'Bronze';
    const slug = m.topic.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return {
      key: `track-${slug}`,
      tier,
      title: `${m.topic} Mastery Certificate`,
      category: m.topic,
      description: `Demonstrated ${m.combinedAccuracy}% combined diagnostic mastery across quizzes and calculation drills in ${m.topic}.`,
      unlocked: true,
      requirementHint: 'Achieved ≥75% combined topic mastery.',
    };
  });

  const allSpecs = [...tierSpecs, ...trackSpecs];

  return allSpecs.map((spec) => {
    const code = generateCertificateCode(profile.uid, spec.key);
    const payload = buildCertificateVerificationPayload({
      certificateCode: code,
      aeroLearnId,
      tier: spec.tier,
      category: spec.category,
      xpSnapshot: xp,
    });
    return {
      id: `${profile.uid}_${spec.key}`,
      certificateCode: code,
      userId: profile.uid,
      recipientName: profile.fullName,
      aeroLearnId,
      institution: profile.university,
      course: profile.course,
      tier: spec.tier,
      category: spec.category,
      title: spec.title,
      description: spec.description,
      issuedDate: todayIso,
      xpSnapshot: xp,
      verificationPayload: payload,
      unlocked: spec.unlocked,
      requirementHint: spec.requirementHint,
    };
  });
}

// ---------------------------------------------------------------------------
// Deterministic ISO/IEC 18004 QR Code Version 4-L Encoder (33x33 modules)
// Byte mode capacity: 78 bytes, 100 total codewords (80 data + 20 ECC)
// ---------------------------------------------------------------------------
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function computeRsEcc(data: Uint8Array, eccCount: number): Uint8Array {
  const gen = rsGeneratorPoly(eccCount);
  const res = new Uint8Array(data.length + eccCount);
  res.set(data);
  for (let i = 0; i < data.length; i += 1) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

export function buildDeterministicQrMatrix(payload: string): boolean[][] {
  const size = 33; // Version 4
  const dataCodewords = 80; // Version 4-L
  const eccCodewords = 20;

  const bytes: number[] = [];
  for (let i = 0; i < payload.length && bytes.length < 78; i += 1) {
    const ch = payload.charCodeAt(i);
    bytes.push(ch <= 0x7f ? ch : 0x3f);
  }

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  pushBits(0, Math.min(4, dataCodewords * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = new Uint8Array(dataCodewords);
  let cwIdx = 0;
  for (let i = 0; i < bits.length && cwIdx < dataCodewords; i += 8) {
    let v = 0;
    for (let b = 0; b < 8; b += 1) v = (v << 1) | (bits[i + b] || 0);
    codewords[cwIdx++] = v;
  }
  const pads = [0xec, 0x11];
  let p = 0;
  while (cwIdx < dataCodewords) {
    codewords[cwIdx++] = pads[p % 2];
    p += 1;
  }

  const ecc = computeRsEcc(codewords, eccCodewords);
  const finalBits: number[] = [];
  for (const cw of codewords) {
    for (let i = 7; i >= 0; i -= 1) finalBits.push((cw >> i) & 1);
  }
  for (const ec of ecc) {
    for (let i = 7; i >= 0; i -= 1) finalBits.push((ec >> i) & 1);
  }
  // Version 4 requires 7 remainder bits
  for (let i = 0; i < 7; i += 1) finalBits.push(0);

  const modules: number[][] = Array.from({ length: size }, () => Array(size).fill(-1));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setModule = (r: number, c: number, val: number, isFunc = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    modules[r][c] = val;
    if (isFunc) reserved[r][c] = true;
  };

  const placeFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const inBorder = r === -1 || r === 7 || c === -1 || c === 7;
        const dark =
          !inBorder &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setModule(rr, cc, dark ? 1 : 0, true);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Version 4 alignment pattern at center (26, 26)
  for (let r = -2; r <= 2; r += 1) {
    for (let c = -2; c <= 2; c += 1) {
      const dark = Math.max(Math.abs(r), Math.abs(c)) === 2 || (r === 0 && c === 0);
      setModule(26 + r, 26 + c, dark ? 1 : 0, true);
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    const bit = i % 2 === 0 ? 1 : 0;
    if (!reserved[6][i]) setModule(6, i, bit, true);
    if (!reserved[i][6]) setModule(i, 6, bit, true);
  }

  // Dark module
  setModule(size - 8, 8, 1, true);

  // Reserve format info strips
  for (let i = 0; i < 9; i += 1) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i += 1) {
    reserved[8][size - 1 - i] = true;
    if (i < 7) reserved[size - 1 - i][8] = true;
  }

  // Place data bits zig-zag + Mask pattern 0 ((r + c) % 2 === 0)
  let bitIdx = 0;
  let upward = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (let rowStep = 0; rowStep < size; rowStep += 1) {
      const r = upward ? size - 1 - rowStep : rowStep;
      for (const c of [col, col - 1]) {
        if (!reserved[r][c]) {
          const rawBit = bitIdx < finalBits.length ? finalBits[bitIdx++] : 0;
          const masked = (r + c) % 2 === 0 ? rawBit ^ 1 : rawBit;
          modules[r][c] = masked;
        }
      }
    }
    upward = !upward;
  }

  // Format bits for EC Level L (01) + Mask 0 (000) -> 111011111000100 (MSB first)
  const formatBits = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0];
  const fCoords1: Array<[number, number]> = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  const fCoords2: Array<[number, number]> = [
    [size - 1, 8], [size - 2, 8], [size - 3, 8], [size - 4, 8], [size - 5, 8], [size - 6, 8], [size - 7, 8],
    [8, size - 8], [8, size - 7], [8, size - 6], [8, size - 5], [8, size - 4], [8, size - 3], [8, size - 2], [8, size - 1],
  ];
  for (let i = 0; i < 15; i += 1) {
    modules[fCoords1[i][0]][fCoords1[i][1]] = formatBits[i];
    modules[fCoords2[i][0]][fCoords2[i][1]] = formatBits[i];
  }

  return modules.map((row) => row.map((v) => v === 1));
}
