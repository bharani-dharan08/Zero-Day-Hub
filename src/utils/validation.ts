import type { ContentStatus, EventType } from '../types/models';

// Synchronized verbatim with firebase-blueprint.json
export const SCHEMA_LIMITS = {
  idMax: 128,
  displayNameMin: 1,
  displayNameMax: 80,
  emailMax: 160,
  phoneMax: 24,
  photoUrlMax: 500,
  bioMax: 400,
  skillsMaxCount: 10,
  titleMin: 3,
  titleMax: 140,
  slugMin: 3,
  slugMax: 140,
  descriptionMin: 10,
  descriptionMax: 1200,
  announcementDescriptionMax: 1000,
  durationMax: 40,
  prerequisitesMax: 300,
  outcomesMaxCount: 8,
  lessonsMaxCount: 24,
  toolsMaxCount: 10,
  componentsMaxCount: 12,
  instructorNameMax: 80,
  instructorIdsMaxCount: 10,
  imageUrlMax: 500,
  repoUrlMax: 300,
  contactNameMin: 2,
  contactNameMax: 80,
  contactMessageMin: 10,
  contactMessageMax: 1500,
  taskTitleMin: 3,
  taskTitleMax: 140,
  taskDescriptionMin: 5,
  taskDescriptionMax: 800,
  auditSummaryMax: 300,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const E164_PHONE_PATTERN = /^\+[1-9]\d{6,14}$/;

export function isValidId(value: string): boolean {
  return value.length >= 1 && value.length <= SCHEMA_LIMITS.idMax && ID_PATTERN.test(value);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SCHEMA_LIMITS.slugMax);
}

export function isValidSlug(value: string): boolean {
  return (
    value.length >= SCHEMA_LIMITS.slugMin &&
    value.length <= SCHEMA_LIMITS.slugMax &&
    SLUG_PATTERN.test(value)
  );
}

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length >= 5 && trimmed.length <= SCHEMA_LIMITS.emailMax && EMAIL_PATTERN.test(trimmed);
}

export function isValidE164Phone(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length <= SCHEMA_LIMITS.phoneMax && E164_PHONE_PATTERN.test(trimmed);
}

/**
 * Validates URLs used in href or img src attributes.
 * Blocks javascript:, data:, vbscript:, and protocol-relative attacks.
 * Allows relative /src/assets/... paths and explicit https:// URLs.
 */
export function isSafeMediaOrLinkUrl(value: string, maxLength = SCHEMA_LIMITS.imageUrlMax): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > maxLength) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeStringList(input: string, maxItems: number, itemMaxLength = 80): string[] {
  return input
    .split(',')
    .map((item) => item.trim().slice(0, itemMaxLength))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateContactForm(input: {
  name: string;
  email: string;
  topic: string;
  message: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();

  if (name.length < SCHEMA_LIMITS.contactNameMin || name.length > SCHEMA_LIMITS.contactNameMax) {
    errors.name = `Enter your full name (${SCHEMA_LIMITS.contactNameMin}–${SCHEMA_LIMITS.contactNameMax} characters).`;
  }
  if (!isValidEmail(email)) {
    errors.email = 'Enter a valid email address so our team can respond.';
  }
  if (!input.topic.trim()) {
    errors.topic = 'Select a topic for your inquiry.';
  }
  if (
    message.length < SCHEMA_LIMITS.contactMessageMin ||
    message.length > SCHEMA_LIMITS.contactMessageMax
  ) {
    errors.message = `Message must be between ${SCHEMA_LIMITS.contactMessageMin} and ${SCHEMA_LIMITS.contactMessageMax} characters.`;
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateContentBase(input: {
  title: string;
  slug: string;
  description: string;
  imageUrl?: string;
  status: ContentStatus;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const slug = input.slug.trim();
  const description = input.description.trim();

  if (title.length < SCHEMA_LIMITS.titleMin || title.length > SCHEMA_LIMITS.titleMax) {
    errors.title = `Title must be ${SCHEMA_LIMITS.titleMin}–${SCHEMA_LIMITS.titleMax} characters.`;
  }
  if (!isValidSlug(slug)) {
    errors.slug = 'Slug must use lowercase letters, numbers, and hyphens only (min 3 characters).';
  }
  if (
    description.length < SCHEMA_LIMITS.descriptionMin ||
    description.length > SCHEMA_LIMITS.descriptionMax
  ) {
    errors.description = `Description must be ${SCHEMA_LIMITS.descriptionMin}–${SCHEMA_LIMITS.descriptionMax} characters.`;
  }
  if (input.imageUrl && !isSafeMediaOrLinkUrl(input.imageUrl, SCHEMA_LIMITS.imageUrlMax)) {
    errors.imageUrl = 'Image URL must be an https:// URL or a verified local asset path.';
  }
  if (!['draft', 'published', 'archived'].includes(input.status)) {
    errors.status = 'Invalid publication status.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateEventSchedule(input: {
  startTime: string;
  endTime: string;
  timeZone: string;
  eventType: EventType;
  capacity?: number;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const startMs = Date.parse(input.startTime);
  const endMs = Date.parse(input.endTime);

  if (Number.isNaN(startMs)) {
    errors.startTime = 'Provide a valid start date and time.';
  }
  if (Number.isNaN(endMs)) {
    errors.endTime = 'Provide a valid end date and time.';
  }
  if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs <= startMs) {
    errors.endTime = 'End time must be after the start time.';
  }
  if (input.timeZone.trim().length < 2) {
    errors.timeZone = 'Specify a valid time zone (e.g., Asia/Kolkata or UTC).';
  }
  if (input.capacity !== undefined && (Number.isNaN(input.capacity) || input.capacity < 1 || input.capacity > 10000)) {
    errors.capacity = 'Capacity must be between 1 and 10,000 seats.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function mapAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: string }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Check your credentials or use password recovery.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Sign in with your existing method instead.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with the same email using a different sign-in provider. Sign in with your original provider first, then link methods in your Dashboard Profile.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in Firebase Authentication console. Enable it under Authentication -> Sign-in method.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the sign-in popup. Allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase Authentication. Add the current hostname under Authentication -> Settings -> Authorized domains.';
    case 'auth/weak-password':
      return 'Password must be at least 8 characters long and include letters and numbers.';
    case 'auth/invalid-phone-number':
      return 'Enter a valid phone number in international E.164 format (for example, +919876543210).';
    case 'auth/invalid-verification-code':
      return 'The verification code is incorrect. Double-check the 6-digit SMS code and try again.';
    case 'auth/code-expired':
      return 'This verification code has expired. Request a new code to continue.';
    case 'auth/too-many-requests':
      return 'Too many attempts detected. Wait a few minutes before retrying.';
    case 'auth/billing-not-enabled':
    case 'auth/quota-exceeded':
      return 'Firebase Phone SMS verification requires billing/SMS quota configuration in your Firebase project. See the setup note below.';
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA verification could not be completed. Refresh and try again.';
    case 'auth/provider-already-linked':
      return 'This sign-in method is already linked to your account.';
    case 'auth/credential-already-in-use':
      return 'This sign-in credential is already attached to another account and cannot be silently merged.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign in again before linking or changing credentials.';
    default:
      if (error instanceof Error && error.message.includes('Firebase is not configured')) {
        return error.message;
      }
      return 'Authentication could not be completed. Verify your credentials and Firebase provider configuration.';
  }
}
