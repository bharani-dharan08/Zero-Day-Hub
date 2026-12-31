import {
  EmailAuthProvider,
  GoogleAuthProvider,
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  linkWithCredential,
  linkWithPhoneNumber,
  linkWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  OperationType,
  handleFirestoreError,
  requireFirebase,
} from '../firebase';
import type { UserProfile, UserRole } from '../types/models';
import { BOOTSTRAP_ADMIN_EMAIL } from '../utils/rbac';
import { SCHEMA_LIMITS, isValidE164Phone, isValidEmail } from '../utils/validation';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function initializeUserProfile(user: User, preferredName?: string): Promise<UserProfile> {
  const { db } = requireFirebase();
  const userRef = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    return existingSnap.data() as UserProfile;
  }

  // New registrations strictly receive 'student' role.
  // Only the verified project owner email is authorized by Firestore rules to bootstrap as 'admin'.
  const isBootstrappedAdmin =
    Boolean(user.email) &&
    user.emailVerified === true &&
    user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

  const assignedRole: UserRole = isBootstrappedAdmin ? 'admin' : 'student';
  const rawName =
    preferredName?.trim() ||
    user.displayName?.trim() ||
    user.email?.split('@')[0] ||
    (user.phoneNumber ? `Learner ${user.phoneNumber.slice(-4)}` : 'Zero Day Learner');

  const safeDisplayName = rawName.slice(0, SCHEMA_LIMITS.displayNameMax) || 'Zero Day Learner';

  const payload: Record<string, unknown> = {
    uid: user.uid,
    displayName: safeDisplayName,
    role: assignedRole,
    skills: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (user.email) {
    payload.email = user.email.slice(0, SCHEMA_LIMITS.emailMax);
  }
  if (user.phoneNumber) {
    payload.phoneNumber = user.phoneNumber.slice(0, SCHEMA_LIMITS.phoneMax);
  }
  if (user.photoURL && user.photoURL.startsWith('https://')) {
    payload.photoURL = user.photoURL.slice(0, SCHEMA_LIMITS.photoUrlMax);
  }

  try {
    await setDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid: user.uid,
    displayName: safeDisplayName,
    email: user.email || undefined,
    phoneNumber: user.phoneNumber || undefined,
    photoURL: user.photoURL || undefined,
    role: assignedRole,
    skills: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function signInWithGoogle(): Promise<User> {
  const { auth } = requireFirebase();
  const credential = await signInWithPopup(auth, googleProvider);
  await initializeUserProfile(credential.user);
  return credential.user;
}

export async function registerWithEmail(input: {
  displayName: string;
  email: string;
  password: string;
}): Promise<{ user: User; verificationSent: boolean }> {
  const { auth } = requireFirebase();
  const name = input.displayName.trim();
  const email = input.email.trim();

  if (name.length < 2 || name.length > SCHEMA_LIMITS.displayNameMax) {
    throw new Error('Display name must be between 2 and 80 characters.');
  }
  if (!isValidEmail(email)) {
    throw new Error('Enter a valid email address.');
  }
  if (input.password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }

  const credential = await createUserWithEmailAndPassword(auth, email, input.password);
  await updateProfile(credential.user, { displayName: name });

  let verificationSent = false;
  try {
    await sendEmailVerification(credential.user);
    verificationSent = true;
  } catch {
    verificationSent = false;
  }

  await initializeUserProfile(credential.user, name);
  return { user: credential.user, verificationSent };
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const { auth } = requireFirebase();
  if (!isValidEmail(email)) {
    throw new Error('Enter a valid email address.');
  }
  if (!password) {
    throw new Error('Enter your password to continue.');
  }
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  await initializeUserProfile(credential.user);
  return credential.user;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { auth } = requireFirebase();
  if (!isValidEmail(email)) {
    throw new Error('Enter a valid email address to receive a password reset link.');
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export function createPhoneRecaptcha(containerId: string): RecaptchaVerifier {
  const { auth } = requireFirebase();
  return new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
}

export async function sendPhoneOtp(
  phoneNumber: string,
  recaptchaVerifier: RecaptchaVerifier
): Promise<ConfirmationResult> {
  const { auth } = requireFirebase();
  const normalized = phoneNumber.trim();
  if (!isValidE164Phone(normalized)) {
    throw new Error('Use international E.164 format, such as +919876543210 or +14155550199.');
  }
  return signInWithPhoneNumber(auth, normalized, recaptchaVerifier);
}

export async function confirmPhoneOtp(
  confirmationResult: ConfirmationResult,
  code: string
): Promise<User> {
  const cleanCode = code.trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    throw new Error('Enter the 6-digit numeric verification code sent by SMS.');
  }
  // Never log the OTP code.
  const credential = await confirmationResult.confirm(cleanCode);
  await initializeUserProfile(credential.user);
  return credential.user;
}

export async function linkGoogleProvider(): Promise<User> {
  const { auth } = requireFirebase();
  if (!auth.currentUser) {
    throw new Error('Sign in before linking another authentication method.');
  }
  const result = await linkWithPopup(auth.currentUser, googleProvider);
  return result.user;
}

export async function linkEmailPasswordProvider(email: string, password: string): Promise<User> {
  const { auth } = requireFirebase();
  if (!auth.currentUser) {
    throw new Error('Sign in before linking email and password.');
  }
  if (!isValidEmail(email)) {
    throw new Error('Enter a valid email address.');
  }
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  const cred = EmailAuthProvider.credential(email.trim(), password);
  const result = await linkWithCredential(auth.currentUser, cred);
  return result.user;
}

export async function startPhoneLinking(
  phoneNumber: string,
  recaptchaVerifier: RecaptchaVerifier
): Promise<ConfirmationResult> {
  const { auth } = requireFirebase();
  if (!auth.currentUser) {
    throw new Error('Sign in before linking a phone number.');
  }
  const normalized = phoneNumber.trim();
  if (!isValidE164Phone(normalized)) {
    throw new Error('Use international E.164 format, such as +919876543210.');
  }
  return linkWithPhoneNumber(auth.currentUser, normalized, recaptchaVerifier);
}

export async function resendVerificationEmail(): Promise<void> {
  const { auth } = requireFirebase();
  if (!auth.currentUser) {
    throw new Error('No active user session found.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function signOutUser(): Promise<void> {
  const { auth } = requireFirebase();
  await signOut(auth);
}
