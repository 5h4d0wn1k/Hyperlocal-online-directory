import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  KeyRound,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mail,
  Receipt,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { UserProfile } from '../types/directory';

interface AuthModalProps {
  isAuthenticated: boolean;
  authProviderLabel: string;
  userProfile: UserProfile;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onEmailLogin: (payload: {
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onEmailRegister: (payload: {
    displayName: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSignOut: () => Promise<void>;
  onOpenMyHub: (tab: 'bookings' | 'quotes' | 'billing') => void;
  onOpenWorkspace: () => void;
}

export function AuthModal({
  isAuthenticated,
  authProviderLabel,
  userProfile,
  onClose,
  onGoogleSignIn,
  onEmailLogin,
  onEmailRegister,
  onSignOut,
  onOpenMyHub,
  onOpenWorkspace,
}: AuthModalProps) {
  const [tab, setTab] = useState<'signin' | 'register'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res =
        tab === 'signin'
          ? await onEmailLogin({ email, password })
          : await onEmailRegister({ displayName, email, phone, password });
      if (!res.ok) {
        setError(res.error || 'Authentication failed.');
      } else {
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleClick = async () => {
    setError('');
    setBusy(true);
    try {
      await onGoogleSignIn();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in could not complete.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Account Sign In and Registration"
      data-testid="auth-modal"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-700" />
            <h2 className="font-display text-base font-bold text-slate-900">
              {isAuthenticated ? 'Your BazaarGrid Account' : 'Sign In or Create Account'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {isAuthenticated ? (
            <div className="space-y-5" data-testid="auth-signed-in-overview">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-base font-bold text-slate-900">
                    {userProfile.displayName}
                  </p>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
                    {userProfile.role.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{userProfile.email}</p>
                <p className="text-[11px] text-slate-500 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                  Signed in via {authProviderLabel}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl border border-slate-200">
                  <p className="text-[11px] text-slate-500">Active Plan</p>
                  <p className="text-xs font-bold text-slate-900 capitalize mt-0.5">
                    {userProfile.planTier.replace('_', ' ')}
                  </p>
                </div>
                <div className="p-3 rounded-xl border border-slate-200">
                  <p className="text-[11px] text-slate-500">WA Credits</p>
                  <p className="text-xs font-mono font-bold text-slate-900 tabular-nums mt-0.5">
                    {userProfile.whatsappBalance.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="p-3 rounded-xl border border-slate-200">
                  <p className="text-[11px] text-slate-500">KYC Status</p>
                  <p className="text-xs font-bold text-emerald-700 capitalize mt-0.5 flex items-center justify-center gap-0.5">
                    {userProfile.kycStatus === 'verified' && <BadgeCheck className="w-3.5 h-3.5" />}
                    {userProfile.kycStatus}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMyHub('billing');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
                >
                  <Receipt className="w-4 h-4 text-blue-700" />
                  My Bookings, Quotes & GST Invoices
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWorkspace();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Open SaaS Control Panel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await onSignOut();
                    onClose();
                  }}
                  data-testid="auth-signout-btn"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl hover:bg-red-100"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Primary Google Sign-In (Firebase Auth) */}
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleClick}
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors disabled:opacity-60"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                Continue with Google
              </button>

              <div className="relative flex items-center">
                <div className="flex-1 border-t border-slate-200" />
                <span className="px-3 text-[11px] font-medium text-slate-400">
                  or use email &amp; password
                </span>
                <div className="flex-1 border-t border-slate-200" />
              </div>

              {/* Segmented Tabs */}
              <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setTab('signin');
                    setError('');
                  }}
                  data-testid="auth-tab-signin"
                  className={`py-2 rounded-lg transition-colors ${
                    tab === 'signin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register');
                    setError('');
                  }}
                  data-testid="auth-tab-register"
                  className={`py-2 rounded-lg transition-colors ${
                    tab === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                {tab === 'register' && (
                  <>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Vikram Kulkarni"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Mobile Number (Optional)
                      </label>
                      <input
                        type="tel"
                        placeholder="+91 98230 00000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Email Address *</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Password *</label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      placeholder={
                        tab === 'register' ? 'Min 8 chars with letters & numbers' : 'Your password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-medium text-red-700" data-testid="auth-error-msg">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  data-testid="auth-submit-btn"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors disabled:opacity-60"
                >
                  {tab === 'signin' ? (
                    <>
                      <LogIn className="w-4 h-4" />
                      {busy ? 'Signing In...' : 'Sign In to Account'}
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      {busy ? 'Creating Account...' : 'Create Free Account'}
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
