import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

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

export interface FirebaseRuntimeStatus {
  configured: boolean;
  projectId: string;
  databaseId: string;
  authDomain: string;
  connectionError: string | null;
}

const isConfigValid =
  Boolean(firebaseConfig?.apiKey) &&
  Boolean(firebaseConfig?.projectId) &&
  firebaseConfig.projectId !== 'remixed-project-id';

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isConfigValid) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  authInstance = getAuth(app);
  dbInstance = firebaseConfig.firestoreDatabaseId
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);
}

export const firebaseApp = app;
export const auth = authInstance;
export const db = dbInstance;

export const firebaseStatus: FirebaseRuntimeStatus = {
  configured: isConfigValid && Boolean(authInstance) && Boolean(dbInstance),
  projectId: firebaseConfig?.projectId || '',
  databaseId: firebaseConfig?.firestoreDatabaseId || '(default)',
  authDomain: firebaseConfig?.authDomain || '',
  connectionError: isConfigValid
    ? null
    : 'Firebase configuration is missing or incomplete. Provision Firebase before using live authentication or Firestore.',
};

/**
 * Startup connectivity check against Firestore server to surface
 * offline or misconfigured database ID issues immediately.
 */
async function testConnection(): Promise<void> {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      firebaseStatus.connectionError =
        'Unable to reach Firestore server. Verify your Firebase project configuration and network connection.';
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function requireFirebase(): { auth: Auth; db: Firestore } {
  if (!authInstance || !dbInstance) {
    throw new Error(
      'Firebase is not configured in this environment. Complete Firebase setup before performing live account or database operations.'
    );
  }
  return { auth: authInstance, db: dbInstance };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = authInstance?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
