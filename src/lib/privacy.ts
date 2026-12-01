import { LeaderboardEntry } from '../types/aerolearn';

/**
 * Deterministically derives a non-sensitive internal AeroLearn Student ID
 * (`AL-XXXXXX`) from a Firebase UID or peer identifier so peers can search
 * and connect across Malaysia without exposing raw matriculation numbers.
 */
export function deriveAeroLearnId(uid: string): string {
  const clean = (uid || 'USER').replace(/[^a-zA-Z0-9]/g, '');
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = (hash >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(0, 6);
  return `AL-${code}`;
}

/**
 * Masks sensitive portions of an institutional matriculation number
 * so full matric IDs are never exposed on public directory cards or leaderboards.
 * Example: "CD240108" -> "CD24••08"
 */
export function maskStudentId(studentId?: string | null): string {
  const raw = (studentId || '').trim();
  if (!raw) return '••••';
  if (raw.length <= 4) return `${raw.slice(0, 1)}•••`;
  const head = raw.slice(0, Math.min(4, Math.floor(raw.length / 2)));
  const tail = raw.slice(-2);
  return `${head}••••${tail}`;
}

/**
 * Matches a peer cleanly using either:
 * - Full name / programme text
 * - Unique internal AeroLearn ID (AL-XXXXXX)
 * - Scoped Matric ID when paired with a verified institution filter (preventing cross-campus matric collisions)
 */
export function matchPeerSearch(
  peer: LeaderboardEntry,
  rawQuery: string,
  scopedInstitutionCode?: string
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;

  const internalId = deriveAeroLearnId(peer.uid).toLowerCase();
  if (internalId.includes(q)) return true;

  if (peer.fullName.toLowerCase().includes(q)) return true;
  if ((peer.university || '').toLowerCase().includes(q)) return true;
  if (peer.course.toLowerCase().includes(q)) return true;

  // Matric search is scoped by institution code when browsing All Campuses
  const peerInstCode = (peer.university || '').split('—')[0].trim().toLowerCase();
  const hasScopedInstitution =
    scopedInstitutionCode && scopedInstitutionCode !== 'ALL'
      ? peerInstCode === scopedInstitutionCode.toLowerCase()
      : true;

  if (hasScopedInstitution && peer.studentId.toLowerCase().includes(q)) {
    return true;
  }

  return false;
}
