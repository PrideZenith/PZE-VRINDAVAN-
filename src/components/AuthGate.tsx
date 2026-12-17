import React, { useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { Lock, Mail, KeyRound, Database, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';

interface AuthGateProps {
  children: (userEmail: string | null, signOut: () => Promise<void>) => React.ReactNode;
}

export const AuthGate: React.FC<AuthGateProps> = ({ children }) => {
  const [checkingSession, setCheckingSession] = useState<boolean>(isSupabaseConfigured);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [allowUnconfiguredPreview, setAllowUnconfiguredPreview] = useState<boolean>(false);

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setCheckingSession(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAuthError(error.message);
      }
      setUserEmail(data.session?.user?.email || null);
      setCheckingSession(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email || null);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUserEmail(null);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setSubmitting(true);
    setAuthError(null);
    setAuthInfo(null);

    try {
      if (authMode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (!data.session) {
          setAuthInfo(
            'Account created. Check your inbox to confirm your email address, or disable email confirmation in Supabase Auth settings for single-PC use.'
          );
          setAuthMode('signin');
        }
      }
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4">
        <div className="text-xs font-semibold text-neutral-600">Connecting to PZE ERP workspace...</div>
      </div>
    );
  }

  // Case 1: Environment variables not yet configured (.env.local missing)
  if (!isSupabaseConfigured && !allowUnconfiguredPreview) {
    return (
      <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white rounded-xl border border-neutral-200 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-bold text-lg">
              P
            </div>
            <div>
              <h1 className="text-lg font-bold text-neutral-900">PZE ERP — Supabase Setup Required</h1>
              <p className="text-xs text-neutral-500">Connect your private Supabase database to start.</p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
            <div className="font-bold flex items-center gap-1.5">
              <Database className="w-4 h-4 text-amber-700" />
              Environment Variables Missing
            </div>
            <p className="leading-relaxed">
              Create a <code className="px-1.5 py-0.5 bg-amber-100 rounded font-mono">.env.local</code> file in the project root by copying{' '}
              <code className="px-1.5 py-0.5 bg-amber-100 rounded font-mono">.env.example</code> and adding:
            </p>
            <pre className="p-2.5 bg-neutral-900 text-neutral-100 rounded font-mono text-[11px] overflow-x-auto">
{`VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key`}
            </pre>
            <p className="text-[11px] text-amber-900">
              Then run <code className="px-1 bg-amber-100 rounded font-mono">supabase/migrations/001_initial_schema.sql</code> in Supabase SQL Editor and restart <code className="px-1 bg-amber-100 rounded font-mono">npm run dev</code> (or rebuild).
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <span className="text-[11px] text-neutral-500">
              See <strong className="text-neutral-800">README.md</strong> for full Windows 10/11 instructions.
            </span>
            <button
              type="button"
              onClick={() => setAllowUnconfiguredPreview(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <span>Open Empty UI Preview</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Case 2: Supabase is configured, require authenticated session for RLS protection
  if (isSupabaseConfigured && !userEmail) {
    return (
      <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl border border-neutral-200 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-bold text-lg">
              P
            </div>
            <div>
              <h1 className="text-lg font-bold text-neutral-900">PZE ERP</h1>
              <p className="text-xs text-neutral-500">
                {authMode === 'signin'
                  ? 'Sign in with your Supabase operator account'
                  : 'Create your Supabase ERP operator account'}
              </p>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {authInfo && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authInfo}</span>
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-neutral-700 font-semibold mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@company.com"
                  className="w-full pl-9 pr-3 py-2 border border-neutral-300 rounded-md focus:outline-hidden focus:ring-1 focus:ring-neutral-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-neutral-700 font-semibold mb-1">Password</label>
              <div className="relative">
                <KeyRound className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2 border border-neutral-300 rounded-md focus:outline-hidden focus:ring-1 focus:ring-neutral-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{submitting ? 'Please wait...' : authMode === 'signin' ? 'Sign In to PZE ERP' : 'Create Account'}</span>
            </button>
          </form>

          <div className="pt-3 border-t border-neutral-200 flex items-center justify-between text-xs text-neutral-500">
            <span>{authMode === 'signin' ? 'First-time setup?' : 'Already have an account?'}</span>
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setAuthInfo(null);
                setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
              }}
              className="font-semibold text-neutral-900 hover:underline cursor-pointer"
            >
              {authMode === 'signin' ? 'Register Admin Account' : 'Back to Sign In'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children(userEmail, handleSignOut)}</>;
};
