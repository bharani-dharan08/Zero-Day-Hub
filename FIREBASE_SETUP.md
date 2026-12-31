# Zero Day Hub — Phase 1 Firebase Setup, Security & Operations Guide

## 1. Provisioned Firebase Resources

- **Firebase Project ID**: `strange-sentry-rt3g1`
- **Firestore Database ID**: `ai-studio-fe656d0c-4008-4578-89c3-4c087d16f62c`
- **Client Configuration**: Loaded from `/firebase-applet-config.json` (contains only public web SDK identifiers; no service-account keys or private secrets).

## 2. Firebase Console Setup Required for Full Auth Methods

The AI Studio Firebase provisioning automatically enables **Google Sign-In**. To activate the remaining Phase 1 authentication methods:

1. **Email/Password Authentication**
   - Open Firebase Console -> **Authentication** -> **Sign-in method** -> **Email/Password** -> Enable **Email/Password** -> Save.
2. **Mobile Phone OTP Authentication**
   - Open Firebase Console -> **Authentication** -> **Sign-in method** -> **Phone** -> Enable -> Save.
   - Under **Authentication** -> **Settings** -> **Authorized domains**, confirm your development and production hostnames are listed.
   - **Cost Note**: Firebase Phone Authentication (SMS) requires enabling Identity Platform / Blaze billing once free daily test SMS limits are exceeded, or using Firebase Console **Phone numbers for testing** during development at zero cost.
3. **Password Reset & Verification Email Templates**
   - Customize sender name and action URLs under **Authentication** -> **Templates**.

## 3. Role Bootstrap & Governance

- Every new public registration creates `/users/{uid}` with `role: "student"` only.
- The verified project owner account (`ashwinsivasamy08@gmail.com`, verified via Google Sign-In) is authorized in `firestore.rules` to bootstrap the initial `admin` role.
- Once signed in as Admin, open **Dashboard -> Users & Roles** to assign `instructor`, `staff`, `founder`, or additional `admin` roles to other registered users.
- Users cannot escalate their own role via the UI or direct Firestore SDK calls.

## 4. Backups, Recovery & Production Checklist

- **Scheduled Firestore Backups**: Before launching to production students, enable automated daily Firestore backups in Google Cloud Console (Firestore -> Backups -> Create Schedule).
- **App Check (Abuse Protection)**: Enable Firebase App Check with reCAPTCHA Enterprise before broad public release to protect public `contact_inquiries` writes and authentication endpoints from automated abuse.
- **Rules Review**: Audit `firestore.rules` after every schema update and re-run `npx eslint firestore.rules` before deploying.
- **Free Tier Quotas**: Monitor daily Firestore read/write/realtime usage under the Spark/Enterprise free tier limits and keep all collection queries bounded with `limit(...)`.
