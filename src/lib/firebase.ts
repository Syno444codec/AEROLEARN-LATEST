import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  UserCredential,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  code?: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
  options?: { shouldThrow?: boolean }
): FirestoreErrorInfo {
  const code = (error as { code?: string })?.code;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    code,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  if (options?.shouldThrow) {
    const thrownErr = new Error(JSON.stringify(errInfo));
    if (code) {
      Object.assign(thrownErr, { code });
    }
    throw thrownErr;
  }
  return errInfo;
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

export function isMobileUserAgent(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}

export function shouldPreferRedirectAuth(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true;
  const isRestrictedWebView = /FBAN|FBAV|Instagram|Line|MicroMessenger|; wv\)/i.test(
    navigator.userAgent
  );
  return Boolean(isStandalone || isRestrictedWebView);
}

export async function signInWithGoogle(options?: {
  preferRedirect?: boolean;
}): Promise<{ method: 'popup' | 'redirect'; credential?: UserCredential }> {
  const useRedirect = Boolean(options?.preferRedirect || shouldPreferRedirectAuth());
  if (useRedirect) {
    await signInWithRedirect(auth, googleProvider);
    return { method: 'redirect' };
  }

  try {
    const credential = await signInWithPopup(auth, googleProvider);
    return { method: 'popup', credential };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const shouldFallbackToRedirect =
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment' ||
      (isMobileUserAgent() && code === 'auth/cancelled-popup-request');

    if (shouldFallbackToRedirect) {
      await signInWithRedirect(auth, googleProvider);
      return { method: 'redirect' };
    }
    throw err;
  }
}

export async function consumeGoogleRedirectResult(): Promise<{
  credential: UserCredential | null;
  error: string | null;
}> {
  try {
    const credential = await getRedirectResult(auth);
    return { credential, error: null };
  } catch (err) {
    return {
      credential: null,
      error:
        err instanceof Error
          ? err.message
          : 'Mobile redirect sign-in could not be completed.',
    };
  }
}

export async function getCurrentIdToken(): Promise<string | null> {
  if (!auth.currentUser) return null;
  return auth.currentUser.getIdToken();
}

export async function signOutUser() {
  return signOut(auth);
}

testConnection();
