import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { NextFunction, Request, Response } from 'express';
import { type App, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { type Firestore, getFirestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SUPER_ADMIN_EMAIL = 'aliffgamerr@gmail.com';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

export class AuthServiceUnavailableError extends Error {
  readonly statusCode = 503;
  readonly iamUnavailable: boolean;

  constructor(message: string, iamUnavailable = false) {
    super(message);
    this.name = 'AuthServiceUnavailableError';
    this.iamUnavailable = iamUnavailable;
  }
}

export class AuthorizationDeniedError extends Error {
  readonly statusCode = 403;

  constructor(message: string) {
    super(message);
    this.name = 'AuthorizationDeniedError';
  }
}

function readFirebaseAppletConfig(): FirebaseAppletConfig {
  const configPath = path.resolve(__dirname, '../firebase-applet-config.json');
  if (!fs.existsSync(configPath)) {
    return {};
  }
  const raw = fs.readFileSync(configPath, 'utf-8');
  return JSON.parse(raw) as FirebaseAppletConfig;
}

function loadFirebaseProjectId(): string {
  const envProjectId = process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;
  if (envProjectId && envProjectId.trim()) {
    return envProjectId.trim();
  }

  const parsed = readFirebaseAppletConfig();
  if (!parsed.projectId || parsed.projectId === 'remixed-project-id') {
    throw new Error('Firebase projectId is not configured in firebase-applet-config.json.');
  }
  return parsed.projectId;
}

export function loadFirestoreDatabaseId(): string | undefined {
  const envDb = process.env.FIREBASE_DATABASE_ID || process.env.FIRESTORE_DATABASE_ID;
  if (envDb && envDb.trim()) {
    return envDb.trim();
  }
  const parsed = readFirebaseAppletConfig();
  return parsed.firestoreDatabaseId?.trim() || undefined;
}

let cachedAdminApp: App | null = null;
let cachedAdminDb: Firestore | null = null;

export function getFirebaseAdminApp(): App {
  if (cachedAdminApp) return cachedAdminApp;
  const projectId = loadFirebaseProjectId();
  cachedAdminApp = getApps().length > 0 ? getApp() : initializeApp({ projectId });
  return cachedAdminApp;
}

export function getAdminFirestore(): Firestore {
  if (cachedAdminDb) return cachedAdminDb;
  const adminApp = getFirebaseAdminApp();
  const databaseId = loadFirestoreDatabaseId();
  cachedAdminDb =
    databaseId && databaseId !== '(default)'
      ? getFirestore(adminApp, databaseId)
      : getFirestore(adminApp);
  return cachedAdminDb;
}

export function isVerifiedSuperAdminEmail(email?: string, emailVerified?: boolean): boolean {
  return (
    emailVerified === true &&
    typeof email === 'string' &&
    email.trim().toLowerCase() === SUPER_ADMIN_EMAIL
  );
}

function isFirestoreIamPermissionError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  const message = (err as { message?: unknown }).message;
  if (code === 7 || code === 'PERMISSION_DENIED') return true;
  return (
    typeof message === 'string' &&
    (message.includes('PERMISSION_DENIED') || message.includes('Missing or insufficient permissions'))
  );
}

export type TokenVerifier = (idToken: string) => Promise<AuthenticatedUser>;

export const verifyFirebaseIdToken: TokenVerifier = async (idToken: string) => {
  const adminApp = getFirebaseAdminApp();
  const decoded = await getAuth(adminApp).verifyIdToken(idToken);
  if (!decoded.uid || decoded.uid.startsWith('demo-')) {
    throw new Error('Invalid or non-production user identity.');
  }
  return {
    uid: decoded.uid,
    email: typeof decoded.email === 'string' ? decoded.email : '',
    emailVerified: Boolean(decoded.email_verified),
  };
};

export function createRequireFirebaseAuth(verifier: TokenVerifier = verifyFirebaseIdToken) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;
    if (!authHeader || typeof authHeader !== 'string') {
      res.status(401).json({
        error: 'Authentication required. Please sign in with your Google account.',
      });
      return;
    }

    const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
    if (!match || !match[1]) {
      res.status(401).json({
        error: 'Invalid Authorization header format. Expected Bearer token.',
      });
      return;
    }

    const idToken = match[1];
    try {
      const authUser = await verifier(idToken);
      if (!authUser.uid || authUser.uid.startsWith('demo-')) {
        res.status(401).json({ error: 'Demo accounts cannot access protected APIs.' });
        return;
      }
      req.authUser = authUser;
      next();
    } catch (err) {
      const message =
        process.env.NODE_ENV === 'production'
          ? 'Invalid or expired authentication token.'
          : err instanceof Error
            ? `Authentication failed: ${err.message}`
            : 'Invalid or expired authentication token.';
      res.status(401).json({ error: message });
    }
  };
}

export async function verifyUserMembership(
  uid: string,
  requiredInstitutionId?: string,
  allowedRoles?: string[],
  email?: string,
  emailVerified?: boolean,
  dbOverride?: Firestore
): Promise<{ institutionId: string; role: string }> {
  if (!uid || uid.startsWith('demo-')) {
    throw new AuthorizationDeniedError('Access denied: Invalid authenticated user.');
  }

  if (isVerifiedSuperAdminEmail(email, emailVerified)) {
    return { institutionId: requiredInstitutionId || 'global', role: 'super_admin' };
  }

  const db = dbOverride ?? getAdminFirestore();

  let userDoc;
  let membershipsSnap;
  let superAdminSnap;
  let adminSnap;
  let lecturerSnap;

  try {
    [userDoc, membershipsSnap, superAdminSnap, adminSnap, lecturerSnap] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('institutionMemberships').where('uid', '==', uid).get(),
      db.collection('superAdmins').doc(uid).get(),
      db.collection('admins').doc(uid).get(),
      db.collection('lecturers').doc(uid).get(),
    ]);
  } catch (err) {
    if (isFirestoreIamPermissionError(err)) {
      throw new AuthServiceUnavailableError(
        'Server-side Firestore authorization is unavailable (missing Admin SDK IAM permissions).',
        true
      );
    }
    throw new AuthServiceUnavailableError(
      err instanceof Error ? `Membership lookup unavailable: ${err.message}` : 'Membership lookup unavailable.',
      false
    );
  }

  if (superAdminSnap.exists) {
    return { institutionId: requiredInstitutionId || 'global', role: 'super_admin' };
  }

  const userData = userDoc.data();
  const userInstId = String(userData?.institutionId || 'unclassified');
  const allMembershipDocs = membershipsSnap.docs.map((d) => d.data());
  const hasInstMembershipRecord = (instId: string) =>
    allMembershipDocs.some((d) => String(d.institutionId || '') === instId);

  const approvedList: Array<{ institutionId: string; role: string }> = allMembershipDocs
    .filter((data) => data.status === 'approved')
    .map((data) => ({
      institutionId: String(data.institutionId || ''),
      role: String(data.role || 'student'),
    }));

  if (
    adminSnap.exists &&
    !hasInstMembershipRecord(userInstId) &&
    !approvedList.some((m) => m.role === 'institution_admin' || m.role === 'admin')
  ) {
    approvedList.push({
      institutionId: userInstId,
      role: 'institution_admin',
    });
  }

  if (
    lecturerSnap.exists &&
    !hasInstMembershipRecord(userInstId) &&
    !approvedList.some((m) => m.role === 'lecturer')
  ) {
    approvedList.push({
      institutionId: userInstId,
      role: 'lecturer',
    });
  }

  if (approvedList.length === 0) {
    throw new AuthorizationDeniedError('Access denied: No approved institutional membership found.');
  }

  const matched = approvedList.find((m) => {
    const instOk =
      !requiredInstitutionId ||
      requiredInstitutionId === 'global' ||
      m.institutionId === requiredInstitutionId ||
      m.role === 'super_admin';
    const roleOk = !allowedRoles || allowedRoles.includes(m.role) || m.role === 'super_admin';
    return instOk && roleOk;
  });

  if (!matched) {
    throw new AuthorizationDeniedError('Access denied: Required institution or role authorization not met.');
  }

  return matched;
}

export function requireRole(allowedRoles: string[]) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    try {
      await verifyUserMembership(
        req.authUser.uid,
        undefined,
        allowedRoles,
        req.authUser.email,
        req.authUser.emailVerified
      );
      next();
    } catch (err) {
      if (err instanceof AuthServiceUnavailableError) {
        res.status(503).json({ error: err.message, iamUnavailable: err.iamUnavailable });
        return;
      }
      res.status(403).json({
        error: err instanceof Error ? err.message : 'Access denied by authorization policy.',
      });
    }
  };
}

export interface ServerMembershipItem {
  id: string;
  uid: string;
  institutionId: string;
  role: string;
  departmentId?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  approvedBy?: string;
}

export interface UserMembershipResult {
  verified: boolean;
  uid: string;
  email: string;
  primaryRole: string;
  primaryInstitutionId: string;
  approvedMemberships: ServerMembershipItem[];
  pendingMemberships: ServerMembershipItem[];
  hasApprovedMembership: boolean;
  status: 'approved' | 'pending' | 'none';
}

export async function getUserFullMembershipDetails(
  uid: string,
  email: string,
  emailVerified = false,
  dbOverride?: Firestore
): Promise<UserMembershipResult> {
  if (!uid || uid.startsWith('demo-')) {
    throw new AuthorizationDeniedError('Invalid or non-production user identity.');
  }

  if (isVerifiedSuperAdminEmail(email, emailVerified)) {
    const superAdminMembership: ServerMembershipItem = {
      id: 'super_admin_global',
      uid,
      institutionId: 'global',
      role: 'super_admin',
      status: 'approved',
      createdAt: new Date().toISOString(),
    };
    return {
      verified: true,
      uid,
      email,
      primaryRole: 'super_admin',
      primaryInstitutionId: 'global',
      approvedMemberships: [superAdminMembership],
      pendingMemberships: [],
      hasApprovedMembership: true,
      status: 'approved',
    };
  }

  const db = dbOverride ?? getAdminFirestore();

  let userDoc;
  let membershipsSnap;
  let superAdminSnap;
  let adminSnap;
  let lecturerSnap;
  let reqSnap;

  try {
    [userDoc, membershipsSnap, superAdminSnap, adminSnap, lecturerSnap, reqSnap] = await Promise.all([
      db.collection('users').doc(uid).get(),
      db.collection('institutionMemberships').where('uid', '==', uid).get(),
      db.collection('superAdmins').doc(uid).get(),
      db.collection('admins').doc(uid).get(),
      db.collection('lecturers').doc(uid).get(),
      db.collection('registrationRequests').where('userId', '==', uid).where('status', '==', 'pending').get(),
    ]);
  } catch (err) {
    if (isFirestoreIamPermissionError(err)) {
      throw new AuthServiceUnavailableError(
        'Server-side Firestore authorization is unavailable on this tier (missing Admin SDK IAM permissions).',
        true
      );
    }
    throw new AuthServiceUnavailableError(
      err instanceof Error ? `Membership verification failed: ${err.message}` : 'Membership verification failed.',
      false
    );
  }

  const userData = userDoc.data();

  if (superAdminSnap.exists) {
    const superAdminMembership: ServerMembershipItem = {
      id: `super_admin_${uid}`,
      uid,
      institutionId: 'global',
      role: 'super_admin',
      status: 'approved',
      createdAt: new Date().toISOString(),
    };
    return {
      verified: true,
      uid,
      email,
      primaryRole: 'super_admin',
      primaryInstitutionId: 'global',
      approvedMemberships: [superAdminMembership],
      pendingMemberships: [],
      hasApprovedMembership: true,
      status: 'approved',
    };
  }

  const approvedMemberships: ServerMembershipItem[] = [];
  const pendingMemberships: ServerMembershipItem[] = [];

  for (const d of membershipsSnap.docs) {
    const data = d.data();
    const item: ServerMembershipItem = {
      id: d.id,
      uid: String(data.uid || uid),
      institutionId: String(data.institutionId || 'unclassified'),
      role: String(data.role || 'student'),
      departmentId: typeof data.departmentId === 'string' ? data.departmentId : undefined,
      status: (data.status as ServerMembershipItem['status']) || 'pending',
      createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      approvedBy: typeof data.approvedBy === 'string' ? data.approvedBy : undefined,
    };
    if (item.status === 'approved') {
      approvedMemberships.push(item);
    } else if (item.status === 'pending') {
      pendingMemberships.push(item);
    }
  }

  const legacyInstId = String(userData?.institutionId || 'unclassified');
  const hasInstMembershipRecord = membershipsSnap.docs.some(
    (d) => String(d.data().institutionId || '') === legacyInstId
  );

  if (
    adminSnap.exists &&
    !hasInstMembershipRecord &&
    !approvedMemberships.some((m) => m.role === 'institution_admin' || m.role === 'admin')
  ) {
    approvedMemberships.push({
      id: `admin_${uid}`,
      uid,
      institutionId: legacyInstId,
      role: 'institution_admin',
      status: 'approved',
      createdAt: new Date().toISOString(),
    });
  }

  if (
    lecturerSnap.exists &&
    !hasInstMembershipRecord &&
    !approvedMemberships.some((m) => m.role === 'lecturer')
  ) {
    approvedMemberships.push({
      id: `lecturer_${uid}`,
      uid,
      institutionId: legacyInstId,
      role: 'lecturer',
      status: 'approved',
      createdAt: new Date().toISOString(),
    });
  }

  for (const d of reqSnap.docs) {
    const data = d.data();
    if (
      !pendingMemberships.some(
        (m) => m.institutionId === data.institutionId && m.role === data.role
      )
    ) {
      pendingMemberships.push({
        id: d.id,
        uid,
        institutionId: String(data.institutionId || 'unclassified'),
        role: String(data.role || 'lecturer'),
        status: 'pending',
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
      });
    }
  }

  if (approvedMemberships.length > 0) {
    const rolePriority = ['super_admin', 'institution_admin', 'admin', 'lecturer', 'student'];
    const sorted = [...approvedMemberships].sort(
      (a, b) => rolePriority.indexOf(a.role) - rolePriority.indexOf(b.role)
    );
    const primary = sorted[0];

    return {
      verified: true,
      uid,
      email,
      primaryRole: primary.role,
      primaryInstitutionId: primary.institutionId,
      approvedMemberships: sorted,
      pendingMemberships,
      hasApprovedMembership: true,
      status: 'approved',
    };
  }

  if (pendingMemberships.length > 0) {
    const primary = pendingMemberships[0];
    return {
      verified: true,
      uid,
      email,
      primaryRole: primary.role,
      primaryInstitutionId: primary.institutionId,
      approvedMemberships: [],
      pendingMemberships,
      hasApprovedMembership: false,
      status: 'pending',
    };
  }

  return {
    verified: true,
    uid,
    email,
    primaryRole: 'student',
    primaryInstitutionId: String(userData?.institutionId || 'unclassified'),
    approvedMemberships: [],
    pendingMemberships: [],
    hasApprovedMembership: false,
    status: 'none',
  };
}
