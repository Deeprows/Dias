import React, { useState } from 'react';
import { X, ShieldCheck, Mail, Lock, UserRound, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (userName: string, email: string) => void;
  onStartCompleteRegistration: (email: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  onStartCompleteRegistration,
}) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(true);
    setTimeout(() => {
      setSuccessMsg(false);
      onLoginSuccess(fullName || email.split('@')[0] || 'Diaspora Member', email || 'user@gmail.com');
      onClose();
    }, 1200);
  };

  const handleGmailLogin = () => {
    const gmailEmail = 'user.gmail@gmail.com';
    onClose();
    onStartCompleteRegistration(gmailEmail);
  };

  const switchMode = () => {
    setIsRegister((current) => !current);
    setSuccessMsg(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-sm overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative my-auto flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_28px_90px_rgba(15,23,42,0.30)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between bg-[#FF6600] px-5 py-5 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/35 bg-white/15 shadow-inner">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h3 id="auth-modal-title" className="text-base font-extrabold tracking-tight sm:text-lg">
                {isRegister ? 'Create your Diaspora Mall account' : 'Sign in to Diaspora Mall'}
              </h3>
              <p className="mt-0.5 text-xs font-medium text-orange-100 sm:text-sm">
                {isRegister ? 'Join a trusted global marketplace' : 'Access your account and storefront'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in"
            className="ml-3 rounded-full p-2 text-white/85 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="min-h-0 overflow-y-auto px-5 py-6 sm:px-7 sm:py-7">
          {successMsg ? (
            <div className="flex min-h-[320px] flex-col items-center justify-center space-y-3 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-orange-50 text-[#FF6600]">
                <CheckCircle2 className="h-10 w-10" />
              </div>
              <h4 className="text-xl font-extrabold text-slate-900">
                {isRegister ? 'Welcome to Diaspora Mall' : 'Welcome back'}
              </h4>
              <p className="max-w-xs text-sm leading-6 text-slate-500">
                Your account details have been received. You can continue to Diaspora Mall.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="space-y-1 text-center">
                <h4 className="text-xl font-extrabold tracking-tight text-slate-900">
                  {isRegister ? 'Start your journey' : 'Welcome back'}
                </h4>
                <p className="text-sm leading-5 text-slate-500">
                  {isRegister
                    ? 'Create an account to discover, connect and trade globally.'
                    : 'Sign in to continue shopping and connecting globally.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleGmailLogin}
                className="flex min-h-[54px] w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50 active:scale-[0.99]"
              >
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.15v3.14C3.19 21.35 7.27 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.62H1.15C.42 8.12 0 9.8 0 12s.42 3.88 1.15 5.38l4.12-3.14z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.27 0 3.19 2.65 1.15 6.62l4.12 3.14c.95-2.85 3.6-4.96 6.73-4.96z"/>
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Or continue with email</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {isRegister && (
                  <div>
                    <label htmlFor="auth-full-name" className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Full Name
                    </label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-full-name"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="h-[54px] w-full rounded-xl border border-slate-300 bg-slate-50 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#FF6600] focus:bg-white focus:ring-4 focus:ring-orange-100"
                        required
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="h-[54px] w-full rounded-xl border border-slate-300 bg-slate-50 pl-12 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#FF6600] focus:bg-white focus:ring-4 focus:ring-orange-100"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-password" className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isRegister ? 'Create a secure password' : 'Enter your password'}
                      className="h-[54px] w-full rounded-xl border border-slate-300 bg-slate-50 pl-12 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#FF6600] focus:bg-white focus:ring-4 focus:ring-orange-100"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl bg-[#FF6600] px-5 text-sm font-extrabold text-white shadow-lg shadow-orange-200/70 transition hover:bg-[#E85A00] active:scale-[0.99]"
                >
                  <span>{isRegister ? 'Create Account' : 'Sign In'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-center text-xs font-medium text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600" />
                <span>Protected with secure sign-in and SSL encryption</span>
              </div>

              <div className="border-t border-slate-100 pt-4 text-center">
                <p className="text-sm text-slate-500">
                  {isRegister ? 'Already have an account?' : "Don't have an account?"}
                  <button
                    type="button"
                    onClick={switchMode}
                    className="ml-1.5 font-bold text-[#E85A00] transition hover:text-[#C94B00] hover:underline"
                  >
                    {isRegister ? 'Sign in' : 'Create an account'}
                  </button>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
