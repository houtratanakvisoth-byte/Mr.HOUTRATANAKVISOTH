import { blogApi } from '../cloud';
import React, { useState, useEffect } from 'react';
import { Lock, ShieldCheck, ArrowLeft, KeyRound, Loader2 } from 'lucide-react';
import { AuthUser } from '../types';

interface AdminLoginViewProps {
  authUser: AuthUser | null;
  authToken: string | null;
  onAuthenticated: (token: string, user: AuthUser) => void;
  onNavigateAdmin: () => void;
  onReturnHome: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  authUser,
  authToken,
  onAuthenticated,
  onNavigateAdmin,
  onReturnHome,
}) => {
  const statusLoading = false;
  const [notice, setNotice] = useState('');
  const owner = 'houtratanakvisoth@gmail.com';
  const [setupRequired, setSetupRequired] = useState(false);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authToken && authUser?.role === 'admin') {
      onNavigateAdmin();
      return;
    }

  }, [authToken, authUser, onNavigateAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (setupRequired && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      if (setupRequired) {
        const redirect = location.origin + location.pathname;
        const response = await fetch('https://jsljwqizrfkavewcuzcx.supabase.co/auth/v1/signup?redirect_to=' + encodeURIComponent(redirect), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_qfs_bNZtFo90aJ6BSS4VxA_sqav5W_s' },
          body: JSON.stringify({ email: owner, password }),
        });
        setSubmitting(false);
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          setError(error.msg || 'Unable to send confirmation. Please try again later.');
          return;
        }
        setNotice('Check your inbox and spam folder. Confirm your email, then return here and sign in with your password.');
        setSetupRequired(false);
        setPassword('');
        setConfirmPassword('');
        return;
      }
      const endpoint = '/api/auth/login';
      const res = await blogApi(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const payload = await res.json();
      if (!res.ok) {
        if (payload?.setupRequired) {
          setSetupRequired(true);
        }
        setError(payload?.error || 'Authentication failed.');
        setSubmitting(false);
        return;
      }

      if (payload?.token && payload?.user) {
        onAuthenticated(payload.token, payload.user);
      } else {
        setError('Invalid authentication response from server.');
      }
    } catch {
      setError('Network error while verifying credentials.');
    } finally {
      setSubmitting(false);
    }
  };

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
              {setupRequired ? 'FIRST-RUN INITIALIZATION' : 'RESTRICTED GATE'}
            </span>
            <h1 className="mt-2 font-serif-academic text-2xl font-extrabold text-amber-50">
              {setupRequired ? 'Set up owner account' : 'Administrator Sign-In'}
            </h1>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-slate-900 bg-amber-300 text-[#A51C30] shadow-[2.5px_2.5px_0px_0px_#000]">
            {setupRequired ? <KeyRound className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {statusLoading ? (
            <div className="py-10 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#A51C30] mx-auto" />
              <p className="mt-2 text-xs font-bold text-slate-500">Checking gate status...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {setupRequired && (
                <div className="rounded-xl border-2 border-slate-900 bg-amber-50 p-3 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-100">
                  Choose a unique password. You must verify the owner email before signing in.
                </div>
              )}

              {notice && <p role="status" className="text-sm font-semibold">{notice}</p>}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border-2 border-slate-900 bg-rose-100 p-3 text-xs font-bold text-[#A51C30]"
                >
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-black text-slate-900 dark:text-slate-200 mb-1 uppercase tracking-wide">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  readOnly={setupRequired}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3.5 py-2.5 text-xs font-semibold text-slate-900 shadow-[2px_2px_0px_0px_#18181b] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-900 dark:text-slate-200 mb-1 uppercase tracking-wide">
                  {setupRequired ? 'Choose Password (Min 12 Characters)' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={setupRequired ? 12 : 1}
                  autoComplete={setupRequired ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3.5 py-2.5 text-xs font-semibold text-slate-900 shadow-[2px_2px_0px_0px_#18181b] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>

              {setupRequired && (
                <div>
                  <label className="block text-xs font-black text-slate-900 dark:text-slate-200 mb-1 uppercase tracking-wide">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border-2 border-slate-900 bg-amber-50/40 px-3.5 py-2.5 text-xs font-semibold text-slate-900 shadow-[2px_2px_0px_0px_#18181b] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="comic-btn w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#A51C30] px-5 py-2.5 text-xs font-black text-amber-50 tracking-wider hover:bg-[#8A1526] disabled:opacity-60"
              >
                <ShieldCheck className="h-4 w-4 text-amber-300" />
                <span>
                  {submitting
                    ? 'AUTHENTICATING...'
                    : setupRequired
                      ? 'SEND CONFIRMATION EMAIL'
                      : 'AUTHENTICATE SESSION'}
                </span>
              </button>
              <button type="button" disabled={submitting} className="w-full text-sm underline py-2" onClick={() => {
                setUsername(owner);
                setPassword('');
                setConfirmPassword('');
                setError('');
                setNotice('');
                setSetupRequired(!setupRequired);
              }}>{setupRequired ? 'Back to sign in' : 'First time? Set up owner account'}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
