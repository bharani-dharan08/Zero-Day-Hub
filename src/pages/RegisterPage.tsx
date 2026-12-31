import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { SurfaceCard } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/FormField';
import { StatusAlert } from '../components/ui/FeedbackStates';
import { AmbientGridBackdrop } from '../components/visuals/AmbientGridBackdrop';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { registerWithEmail, signInWithGoogle } from '../services/authService';
import { SCHEMA_LIMITS, isValidEmail, mapAuthErrorMessage } from '../utils/validation';

export function RegisterPage() {
  useDocumentMeta(
    'Create Student Account – Zero Day Hub',
    'Register for Zero Day Hub with Google or email and password. New public accounts receive the Student role by default.'
  );

  const { user, firebaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (user && !notice) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, notice, navigate]);

  async function handleGoogleRegister() {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (displayName.trim().length < 2) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const { verificationSent } = await registerWithEmail({
        displayName,
        email,
        password,
      });
      if (verificationSent) {
        setNotice(
          'Account created with the Student role. Check your inbox to verify your email address, then continue to your Dashboard.'
        );
      } else {
        navigate('/dashboard', { replace: true });
      }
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
              <p className="text-xs font-medium text-cyan-400">Student Registration</p>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                Create your student account
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                All public registrations receive the <span className="text-slate-200">Student</span>{' '}
                role. Instructor, staff, founder, and admin roles are assigned exclusively by an
                Administrator.
              </p>
            </header>

            {notice ? (
              <div className="space-y-4">
                <StatusAlert tone="success">{notice}</StatusAlert>
                <Button fullWidth onClick={() => navigate('/dashboard', { replace: true })}>
                  Continue to Dashboard
                </Button>
              </div>
            ) : (
              <>
                <Button
                  type="button"
                  variant="google"
                  fullWidth
                  disabled={loading || !firebaseConfigured}
                  onClick={handleGoogleRegister}
                >
                  Continue with Google
                </Button>

                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-white/[0.08]" />
                  <span className="px-3 text-xs text-slate-500">or register with email</span>
                  <div className="flex-grow border-t border-white/[0.08]" />
                </div>

                {error && <StatusAlert tone="error">{error}</StatusAlert>}

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <TextInput
                    id="reg-name"
                    label="Full Name"
                    type="text"
                    required
                    maxLength={SCHEMA_LIMITS.displayNameMax}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Arjun Menon"
                  />

                  <TextInput
                    id="reg-email"
                    label="Email Address"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={SCHEMA_LIMITS.emailMax}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />

                  <TextInput
                    id="reg-password"
                    label="Password (minimum 8 characters)"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                  />

                  <TextInput
                    id="reg-confirm"
                    label="Confirm Password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                  />

                  <Button
                    type="submit"
                    fullWidth
                    loading={loading}
                    disabled={!firebaseConfigured}
                  >
                    {loading ? 'Creating Account...' : 'Create Student Account'}
                  </Button>
                </form>
              </>
            )}

            <p className="text-xs text-center text-slate-400 pt-3 border-t border-white/[0.06]">
              Already registered?{' '}
              <Link to="/login" className="text-cyan-400 hover:text-cyan-300 font-medium">
                Sign in here
              </Link>
            </p>
          </SurfaceCard>
        </div>
      </section>
    </Layout>
  );
}
