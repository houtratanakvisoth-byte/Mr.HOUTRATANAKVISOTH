import React, { useEffect } from 'react';
import { ShieldAlert, ArrowLeft, Loader2 } from 'lucide-react';
import { AuthUser } from '../types';

interface ProtectedAdminRouteProps {
  authUser: AuthUser | null;
  authToken: string | null;
  authChecking: boolean;
  onRedirectLogin: () => void;
  onReturnHome: () => void;
  children: React.ReactNode;
}

export const ProtectedAdminRoute: React.FC<ProtectedAdminRouteProps> = ({
  authUser,
  authToken,
  authChecking,
  onRedirectLogin,
  onReturnHome,
  children,
}) => {
  const isAuthenticated = Boolean(authToken && authUser);
  const isAdmin = Boolean(isAuthenticated && authUser?.role === 'admin');

  useEffect(() => {
    if (!authChecking && !isAuthenticated) {
      onRedirectLogin();
    }
  }, [authChecking, isAuthenticated, onRedirectLogin]);

  if (authChecking) {
    return (
      <div className="max-w-md mx-auto py-16">
        <div className="comic-box rounded-2xl bg-white p-8 text-center dark:bg-[#161720]">
          <Loader2 className="h-7 w-7 animate-spin text-[#A51C30] mx-auto" />
          <p className="mt-3 text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Verifying Session Authorization...
          </p>
        </div>
      </div>
    );
  }

  // Never render protected children for unauthenticated guests
  if (!isAuthenticated) {
    return null;
  }

  // Authenticated non-admin users receive strict 403 Forbidden view
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto py-12">
        <div className="comic-box rounded-3xl bg-white p-8 text-center dark:bg-[#161720] space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-slate-900 bg-[#A51C30] text-amber-200 shadow-[3px_3px_0px_0px_#000]">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <div className="inline-block rounded-md border border-slate-900 bg-rose-100 px-2.5 py-0.5 text-[10px] font-black text-[#A51C30] uppercase tracking-widest">
            403 FORBIDDEN
          </div>
          <h1 className="font-serif-academic text-2xl font-extrabold text-slate-950 dark:text-amber-50">
            Administrator Permissions Required
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
            Your current account does not carry administrator privileges to view this console.
          </p>
          <button
            onClick={onReturnHome}
            className="comic-btn inline-flex items-center gap-2 rounded-xl bg-amber-300 px-5 py-2.5 text-xs font-black text-slate-950 hover:bg-amber-400"
          >
            <ArrowLeft className="h-4 w-4 text-[#A51C30]" />
            <span>RETURN TO PUBLIC FRONTEND</span>
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
