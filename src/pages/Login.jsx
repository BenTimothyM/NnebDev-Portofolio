import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { isSupabaseConfigured } from '../lib/supabase';
import { ThemeToggle } from '../components/ThemeToggle';
import { FooterCredit } from '../components/FooterCredit';

export function Login() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/admin';

  useEffect(() => {
    if (session) {
      navigate(redirectTo, { replace: true });
    }
  }, [session, navigate, redirectTo]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      toast.success('Signed in successfully.');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err.message || 'Invalid login credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <header className="header-glass sticky top-0 z-40 border-b border-hairline">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link to="/" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" />
            back to portfolio
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="card w-full max-w-sm space-y-6 p-6">
          <div className="space-y-1">
            <p className="type-mono-sm text-muted">nneb.dev / login</p>
            <h1 className="type-h1 text-ink">Login</h1>
          </div>

          {!isSupabaseConfigured && (
            <div className="rounded-xs border border-warning bg-surface-raised p-3 text-[12px] text-ink">
              Supabase environment variables are missing. Configure <code className="font-mono">.env</code> before signing in.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="type-label text-ink">email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@nneb.is-a.dev"
                className="input"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="type-label text-ink">password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input"
              />
            </label>

            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured}
              className="btn-primary w-full"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? 'signing in...' : 'sign in'}
            </button>
          </form>
        </div>
      </main>

      <FooterCredit />
    </div>
  );
}
