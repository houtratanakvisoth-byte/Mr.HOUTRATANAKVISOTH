import { auth, googleAvailable } from '../cloud';
import React, { useState, useEffect } from 'react';
import { Lock, ShieldCheck, ArrowLeft,  } from 'lucide-react';
import { AuthUser } from '../types';

interface AdminLoginViewProps {
  authUser: AuthUser | null;
  authToken: string | null;
  loginError: string;
  checking: boolean;
  onNavigateAdmin: () => void;
  onReturnHome: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  authUser,
  authToken,
  loginError, checking,
  onNavigateAdmin,
  onReturnHome,
}) => {
  const [google, setGoogle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { googleAvailable().then(setGoogle).catch(() => setGoogle(false)); }, []);
  useEffect(() => {
    if (authToken && authUser?.role === 'admin') onNavigateAdmin();
  }, [authUser, authToken, onNavigateAdmin]);

  async function signIn(form?: FormData) {
    setError('');
    setBusy(true);
    try {
      if (form) {
        const result = await auth.signInWithPassword({
          email: String(form.get('email')).trim(), password: String(form.get('password')),
        });
        if (result.error) setError('Check your email and password and try again.');
      } else {
        sessionStorage.setItem('cv-google-login', '1');
        const result = await auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: location.origin + import.meta.env.BASE_URL,
            queryParams: { prompt: 'select_account' } },
        });
        if (result.error) throw result.error;
      }
    } catch {
      sessionStorage.removeItem('cv-google-login');
      setError('Unable to sign in. Please try again.');
    } finally { setBusy(false); }
  }
  const input = 'mt-1 w-full rounded-xl border-2 border-slate-900 bg-white px-3 py-2 dark:bg-slate-900 dark:border-slate-600';
  return (
    <div className="max-w-md mx-auto py-8">
      <div className="mb-4">
        <button
          onClick={onReturnHome}
          className="comic-btn inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-black text-slate-900 hover:bg-amber-100 dark:bg-slate-800 dark:text-amber-100"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#A51C30]" />
          <span>RETURN TO SITE</span>
        </button>
      </div>

      <div className="comic-box overflow-hidden rounded-3xl bg-white dark:bg-[#161720]">
        <div className="bg-[#A51C30] px-6 py-5 border-b-2 border-slate-900 dark:border-slate-700 flex items-center justify-between">
          <div>
            <span className="inline-block rounded border border-slate-900 bg-amber-300 px-2 py-0.5 text-[10px] font-black text-slate-950 uppercase tracking-widest">
              OWNER ACCESS
            </span>
            <h1 className="mt-2 font-serif-academic text-2xl font-extrabold text-amber-50">
              Administrator Sign-In
            </h1>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-slate-900 bg-amber-300 text-[#A51C30] shadow-[2.5px_2.5px_0px_0px_#000]">
            <Lock className="h-6 w-6" />
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <form className="space-y-4" onSubmit={e => { e.preventDefault(); void signIn(new FormData(e.currentTarget)); }}>
            {google && <button type="button" disabled={busy || checking} onClick={() => signIn()}
              className="w-full rounded-xl border-2 border-slate-800 py-3 bg-white text-slate-900 font-semibold">
              Sign in with Google
            </button>}
            {(error || loginError) && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error || loginError}</p>}
            <label className="block text-sm font-bold">Administrator email
              <input className={input} name="email" type="email" required autoComplete="username" />
            </label>
            <label className="block text-sm font-bold">Password
              <input className={input} name="password" type="password" required autoComplete="current-password" />
            </label>
            <p className="text-xs">You’ll stay signed in on this browser. Sign out on shared devices.</p>
            <button disabled={busy || checking} className="comic-btn flex items-center justify-center gap-2 w-full bg-[#A51C30] text-white py-3 rounded-xl font-bold">
              <ShieldCheck className="h-4 w-4" />{busy || checking ? 'Checking access…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
