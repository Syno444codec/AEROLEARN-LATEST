import { MALAYSIAN_IPTA_UNIVERSITIES } from '../data/curriculum';
import { MalaysianIptaOption, UserProfile } from '../types/aerolearn';
import {
  Institution,
  InstitutionNormalizationResult,
  NormalizedInstitutionId,
  StableInstitutionId,
} from '../types/curriculum';

export const STABLE_INSTITUTION_IDS: readonly StableInstitutionId[] = [
  'uthm',
  'utm',
  'upm',
  'usm',
  'iium',
  'uitm',
  'unimap',
  'unikl-miat',
  'pbs',
  'puo',
  'psa',
  'psas',
  'pis',
] as const;

interface InstitutionAliasEntry {
  stableId: StableInstitutionId;
  code: string;
  exactAliases: string[];
}

const INSTITUTION_ALIAS_ENTRIES: readonly InstitutionAliasEntry[] = [
  {
    stableId: 'uthm',
    code: 'UTHM',
    exactAliases: [
      'uthm',
      'uthm - universiti tun hussein onn malaysia',
      'universiti tun hussein onn malaysia',
    ],
  },
  {
    stableId: 'utm',
    code: 'UTM',
    exactAliases: [
      'utm',
      'utm - universiti teknologi malaysia',
      'universiti teknologi malaysia',
    ],
  },
  {
    stableId: 'upm',
    code: 'UPM',
    exactAliases: [
      'upm',
      'upm - universiti putra malaysia',
      'universiti putra malaysia',
    ],
  },
  {
    stableId: 'usm',
    code: 'USM',
    exactAliases: [
      'usm',
      'usm - universiti sains malaysia',
      'universiti sains malaysia',
    ],
  },
  {
    stableId: 'iium',
    code: 'IIUM',
    exactAliases: [
      'iium',
      'uiam',
      'iium - international islamic university malaysia (uiam)',
      'iium - international islamic university malaysia',
      'international islamic university malaysia',
      'international islamic university malaysia (uiam)',
      'universiti islam antarabangsa malaysia',
    ],
  },
  {
    stableId: 'uitm',
    code: 'UiTM',
    exactAliases: [
      'uitm',
      'uitm - universiti teknologi mara',
      'universiti teknologi mara',
    ],
  },
  {
    stableId: 'unimap',
    code: 'UniMAP',
    exactAliases: [
      'unimap',
      'unimap - universiti malaysia perlis',
      'universiti malaysia perlis',
    ],
  },
  {
    stableId: 'unikl-miat',
    code: 'UniKL MIAT',
    exactAliases: [
      'unikl miat',
      'unikl-miat',
      'unikl',
      'miat',
      'unikl miat - universiti kuala lumpur malaysian institute of aviation technology',
      'universiti kuala lumpur malaysian institute of aviation technology',
      'malaysian institute of aviation technology',
    ],
  },
  {
    stableId: 'pbs',
    code: 'PBS',
    exactAliases: [
      'pbs',
      'pbs - politeknik banting selangor',
      'politeknik banting selangor',
      'politeknik banting',
    ],
  },
  {
    stableId: 'puo',
    code: 'PUO',
    exactAliases: [
      'puo',
      'puo - politeknik ungku omar',
      'politeknik ungku omar',
    ],
  },
  {
    stableId: 'psa',
    code: 'PSA',
    exactAliases: [
      'psa',
      'psa - politeknik sultan salahuddin abdul aziz shah',
      'politeknik sultan salahuddin abdul aziz shah',
    ],
  },
  {
    stableId: 'psas',
    code: 'PSAS',
    exactAliases: [
      'psas',
      'psas - politeknik sultan azlan shah',
      'politeknik sultan azlan shah',
    ],
  },
  {
    stableId: 'pis',
    code: 'PIS',
    exactAliases: [
      'pis',
      'pis - politeknik ibrahim sultan',
      'politeknik ibrahim sultan',
    ],
  },
];

function canonicalizeInstitutionText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[—–]/g, '-')
    .replace(/\s*-\s*/g, ' - ')
    .replace(/\s+/g, ' ');
}

export const INSTITUTION_DIRECTORY: readonly Institution[] = MALAYSIAN_IPTA_UNIVERSITIES.map(
  (item) => {
    const stableId = (item.institutionId as StableInstitutionId | undefined) ||
      (item.code.toLowerCase() as StableInstitutionId);
    return {
      id: stableId,
      stableId,
      code: item.code,
      name: item.name,
      shortName: item.code,
      campus: item.campus,
      institutionType: item.institutionType,
      status: 'active',
      verificationStatus: 'pending_verification',
      legacyDisplayNames: [item.name, item.code],
      compliance: {
        contentClassification: 'general_theory',
        verificationStatus: 'pending_verification',
        isAmmVerified: false,
        regulatoryFrameworkNote:
          'Campus directory metadata preserved from AeroLearn registry; official institutional syllabus/curriculum mappings remain pending verification.',
      },
      metadata: {
        legacyCourses: [...item.courses],
      },
    };
  }
);

/**
 * Pure read-only helper that normalizes legacy university display strings,
 * short codes, or stable IDs into a stable AeroLearn institution ID.
 *
 * Safety guarantees:
 * - Returns 'unclassified' for null, undefined, empty, whitespace, or unknown values.
 * - Never silently assigns an unknown or generic institution string to 'pbs'.
 * - Never modifies Firestore records or verified institution memberships.
 */
export function normalizeInstitutionDetails(
  input?: string | null
): InstitutionNormalizationResult {
  const rawInput = typeof input === 'string' ? input : '';
  const cleaned = canonicalizeInstitutionText(rawInput);

  if (!cleaned) {
    return {
      institutionId: 'unclassified',
      matchedCode: null,
      displayName: null,
      institutionType: 'unknown',
      matchedBy: 'unclassified',
      isVerifiedInstitution: false,
      rawInput,
    };
  }

  // 1. Exact stableId match (e.g. "pbs", "uthm")
  for (const option of MALAYSIAN_IPTA_UNIVERSITIES) {
    const stableId = (option.institutionId || option.code.toLowerCase()) as StableInstitutionId;
    if (cleaned === stableId) {
      return {
        institutionId: stableId,
        matchedCode: option.code,
        displayName: option.name,
        institutionType: option.institutionType,
        matchedBy: 'stable_id',
        isVerifiedInstitution: true,
        rawInput,
      };
    }
  }

  // 2. Exact display name match (preserving legacy strings like "PBS — Politeknik Banting Selangor")
  for (const option of MALAYSIAN_IPTA_UNIVERSITIES) {
    const stableId = (option.institutionId || option.code.toLowerCase()) as StableInstitutionId;
    if (canonicalizeInstitutionText(option.name) === cleaned) {
      return {
        institutionId: stableId,
        matchedCode: option.code,
        displayName: option.name,
        institutionType: option.institutionType,
        matchedBy: 'exact_name',
        isVerifiedInstitution: true,
        rawInput,
      };
    }
  }

  // 3. Exact code or unambiguous known alias match
  for (const entry of INSTITUTION_ALIAS_ENTRIES) {
    const option = MALAYSIAN_IPTA_UNIVERSITIES.find(
      (item) => (item.institutionId || item.code.toLowerCase()) === entry.stableId
    );
    if (!option) continue;

    if (cleaned === entry.code.toLowerCase()) {
      return {
        institutionId: entry.stableId,
        matchedCode: option.code,
        displayName: option.name,
        institutionType: option.institutionType,
        matchedBy: 'code',
        isVerifiedInstitution: true,
        rawInput,
      };
    }

    if (entry.exactAliases.includes(cleaned)) {
      return {
        institutionId: entry.stableId,
        matchedCode: option.code,
        displayName: option.name,
        institutionType: option.institutionType,
        matchedBy: 'alias',
        isVerifiedInstitution: true,
        rawInput,
      };
    }
  }

  // 4. Strict prefix match for formatted legacy labels like "PBS - Custom Campus Note"
  // Uses separator boundary so "PSA" never matches "PSAS".
  for (const entry of INSTITUTION_ALIAS_ENTRIES) {
    const option = MALAYSIAN_IPTA_UNIVERSITIES.find(
      (item) => (item.institutionId || item.code.toLowerCase()) === entry.stableId
    );
    if (!option) continue;

    const codePrefixPattern = new RegExp(`^${entry.stableId}\\s*-\\s*.+$`);
    if (codePrefixPattern.test(cleaned)) {
      return {
        institutionId: entry.stableId,
        matchedCode: option.code,
        displayName: option.name,
        institutionType: option.institutionType,
        matchedBy: 'alias',
        isVerifiedInstitution: true,
        rawInput,
      };
    }
  }

  return {
    institutionId: 'unclassified',
    matchedCode: null,
    displayName: null,
    institutionType: 'unknown',
    matchedBy: 'unclassified',
    isVerifiedInstitution: false,
    rawInput,
  };
}

export function normalizeInstitutionId(input?: string | null): NormalizedInstitutionId {
  return normalizeInstitutionDetails(input).institutionId;
}

export function resolveInstitutionOption(
  input?: string | null
): MalaysianIptaOption | undefined {
  const { institutionId } = normalizeInstitutionDetails(input);
  if (institutionId === 'unclassified') return undefined;
  return MALAYSIAN_IPTA_UNIVERSITIES.find(
    (item) => (item.institutionId || item.code.toLowerCase()) === institutionId
  );
}

export function getInstitutionDisplayName(input?: string | null): string | null {
  return normalizeInstitutionDetails(input).displayName;
}

/**
 * Resolves the normalized institution ID from a legacy UserProfile without
 * mutating the profile or overriding any externally verified membership.
 */
export function resolveProfileInstitutionId(
  profile?: Pick<UserProfile, 'institutionId' | 'university'> | null
): NormalizedInstitutionId {
  if (!profile) return 'unclassified';
  if (profile.institutionId) {
    const explicit = normalizeInstitutionId(profile.institutionId);
    if (explicit !== 'unclassified') return explicit;
  }
  return normalizeInstitutionId(profile.university);
}
