import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { SurfaceCard } from '../components/ui/Card';
import { Button, ButtonLink } from '../components/ui/Button';
import { TextInput } from '../components/ui/FormField';
import { StatusAlert } from '../components/ui/FeedbackStates';
import { AmbientGridBackdrop } from '../components/visuals/AmbientGridBackdrop';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { requestPasswordReset } from '../services/authService';
import { isValidEmail, mapAuthErrorMessage } from '../utils/validation';

export function ForgotPasswordPage() {
  useDocumentMeta(
    'Password Recovery – Zero Day Hub',
    'Request a Firebase password reset link for your Zero Day Hub email and password account.'
  );

  const { firebaseConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError('Enter the email address associated with your Zero Day Hub account.');
      return;
    }

    setLoading(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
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
              <p className="text-xs font-medium text-cyan-400">Account Recovery</p>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                Reset your password
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                Enter your email address and Firebase Authentication will send a password reset link
                if an email/password account exists.
              </p>
            </header>

            {sent ? (
              <div className="space-y-4">
                <StatusAlert tone="success">
                  If an email/password account exists for <span className="font-mono">{email}</span>
                  , a password reset link has been sent. Check your inbox and spam folder.
                </StatusAlert>
                <ButtonLink to="/login" fullWidth>
                  Return to Sign In
                </ButtonLink>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {error && <StatusAlert tone="error">{error}</StatusAlert>}

                <TextInput
                  id="reset-email"
                  label="Email Address"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />

                <Button
                  type="submit"
                  fullWidth
                  loading={loading}
                  disabled={!firebaseConfigured}
                >
                  {loading ? 'Sending Reset Link...' : 'Send Password Reset Email'}
                </Button>
              </form>
            )}

            <p className="text-xs text-center text-slate-400 pt-3 border-t border-white/[0.06]">
              Remembered your password?{' '}
              <Link to="/login" className="text-cyan-400 hover:text-cyan-300 font-medium">
                Back to Sign In
              </Link>
            </p>
          </SurfaceCard>
        </div>
      </section>
    </Layout>
  );
}
