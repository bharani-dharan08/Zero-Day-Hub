import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { ConfirmationResult, RecaptchaVerifier } from 'firebase/auth';
import { Layout } from '../components/Layout';
import { SurfaceCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/FormField';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { StatusAlert } from '../components/ui/FeedbackStates';
import { AmbientGridBackdrop } from '../components/visuals/AmbientGridBackdrop';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import {
  confirmPhoneOtp,
  createPhoneRecaptcha,
  sendPhoneOtp,
  signInWithEmail,
  signInWithGoogle,
} from '../services/authService';
import { isValidE164Phone, isValidEmail, mapAuthErrorMessage } from '../utils/validation';

type AuthMethodTab = 'email' | 'phone';

export function LoginPage() {
  useDocumentMeta(
    'Sign In – Zero Day Hub',
    'Sign in to Zero Day Hub with Google, email and password, or mobile phone OTP.'
  );

  const { user, firebaseConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget =
    (location.state as { from?: string } | null)?.from || '/dashboard';

  const [methodTab, setMethodTab] = useState<AuthMethodTab>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (user) {
      navigate(redirectTarget, { replace: true });
    }
  }, [user, navigate, redirectTarget]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    return () => {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
    };
  }, []);

  async function handleGoogleLogin() {
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleEmailLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your account password.');
      return;
    }

    setLoading(true);
    try {
      await signInWithEmail(email, password);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!isValidE164Phone(phoneNumber)) {
      setError('Enter your mobile number in international E.164 format (e.g., +919876543210).');
      return;
    }

    setLoading(true);
    try {
      if (recaptchaRef.current) {
        recaptchaRef.current.clear();
        recaptchaRef.current = null;
      }
      const verifier = createPhoneRecaptcha('login-recaptcha-container');
      recaptchaRef.current = verifier;
      const result = await sendPhoneOtp(phoneNumber, verifier);
      setConfirmationResult(result);
      setResendCooldown(60);
      setInfo('A 6-digit verification code has been dispatched via Firebase Phone Authentication.');
    } catch (err) {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault();
    if (!confirmationResult) return;
    setError(null);

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Enter the exact 6-digit code sent to your phone.');
      return;
    }

    setLoading(true);
    try {
      await confirmPhoneOtp(confirmationResult, otpCode);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Layout>
      <section className="relative overflow-hidden py-14 sm:py-20">
        <AmbientGridBackdrop intensity="subtle" />
        <div className="relative max-w-md mx-auto px-4 sm:px-6">
          <SurfaceCard className="p-6 sm:p-8 space-y-6 border-white/[0.11]">
            <header className="space-y-2">
              <p className="text-xs font-medium text-cyan-400">Account Access</p>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                Sign in to Zero Day Hub
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                Access your student, instructor, staff, founder, or admin portal. Role permissions
                are enforced strictly by backend Firestore rules.
              </p>
            </header>

            {!firebaseConfigured && (
              <StatusAlert tone="warning">
                Firebase client configuration is missing. Complete Firebase provisioning before
                signing in.
              </StatusAlert>
            )}

            <Button
              type="button"
              variant="google"
              fullWidth
              disabled={loading || !firebaseConfigured}
              onClick={handleGoogleLogin}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continue with Google
            </Button>

            <div className="relative flex items-center py-0.5">
              <div className="flex-grow border-t border-white/[0.08]" />
              <span className="px-3 text-xs text-slate-500">or use credentials</span>
              <div className="flex-grow border-t border-white/[0.08]" />
            </div>

            <SegmentedControl<AuthMethodTab>
              ariaLabel="Sign in method"
              layoutGroupId="login-auth-method"
              fullWidth
              value={methodTab}
              onChange={(next) => {
                setMethodTab(next);
                setError(null);
              }}
              options={[
                { value: 'email', label: 'Email & Password' },
                { value: 'phone', label: 'Mobile Phone OTP' },
              ]}
            />

            {error && <StatusAlert tone="error">{error}</StatusAlert>}
            {info && <StatusAlert tone="success">{info}</StatusAlert>}

            {methodTab === 'email' ? (
              <form onSubmit={handleEmailLogin} noValidate className="space-y-4">
                <TextInput
                  id="login-email"
                  label="Email Address"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />

                <TextInput
                  id="login-password"
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  rightSlot={
                    <Link
                      to="/forgot-password"
                      className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
                    >
                      Forgot password?
                    </Link>
                  }
                />

                <Button
                  type="submit"
                  fullWidth
                  loading={loading}
                  disabled={!firebaseConfigured}
                >
                  {loading ? 'Signing In...' : 'Sign In with Email'}
                </Button>
              </form>
            ) : (
              <div className="space-y-4">
                {!confirmationResult ? (
                  <form onSubmit={handleSendOtp} noValidate className="space-y-4">
                    <TextInput
                      id="login-phone"
                      label="Mobile Number (E.164 format)"
                      type="tel"
                      autoComplete="tel"
                      required
                      mono
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+919876543210"
                      hint="Uses real Firebase Phone Authentication with invisible reCAPTCHA abuse protection. Requires Phone provider enabled in Firebase Console."
                    />

                    <Button
                      type="submit"
                      fullWidth
                      loading={loading}
                      disabled={!firebaseConfigured}
                    >
                      {loading ? 'Sending Verification SMS...' : 'Send 6-Digit OTP'}
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
                    <TextInput
                      id="login-otp"
                      label="6-Digit SMS Verification Code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      mono
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="tracking-widest"
                    />

                    <Button type="submit" fullWidth loading={loading}>
                      {loading ? 'Verifying Code...' : 'Verify & Sign In'}
                    </Button>

                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmationResult(null);
                          setOtpCode('');
                        }}
                        className="hover:text-white transition-colors cursor-pointer"
                      >
                        Change phone number
                      </button>
                      <span className="font-mono tabular-nums">
                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Ready to resend'}
                      </span>
                    </div>
                  </form>
                )}
                <div id="login-recaptcha-container" />
              </div>
            )}

            <p className="text-xs text-center text-slate-400 pt-3 border-t border-white/[0.06]">
              New to Zero Day Hub?{' '}
              <Link to="/register" className="text-cyan-400 hover:text-cyan-300 font-medium">
                Create a student account
              </Link>
            </p>
          </SurfaceCard>
        </div>
      </section>
    </Layout>
  );
}
