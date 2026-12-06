import React, { useState } from 'react';
import { loginWithEmail, loginWithGoogle, registerWithEmail, sendPasswordReset, resendDiasVerification } from '../lib/auth';
import {
  X, ShieldCheck, Mail, Lock, UserRound, ArrowRight, CheckCircle2,
  Eye, EyeOff, ShoppingBag, Sparkles, Globe2,
} from 'lucide-react';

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
  const [successMessage, setSuccessMessage] = useState('');
  const [resendMessage, setResendMessage] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = isRegister
        ? await registerWithEmail(fullName, email, password)
        : await loginWithEmail(email, password);
      setSuccessMessage(isRegister ? 'Your Dias account has been created. Check your inbox to verify your email before posting listings.' : 'You are signed in to Dias.');
      setSuccessMsg(true);
      onLoginSuccess(result.profile.displayName || result.user.email?.split('@')[0] || 'Dias Member', result.user.email || email);
      if (!isRegister) {
        window.setTimeout(() => {
          setSuccessMsg(false);
          onClose();
        }, 700);
      }
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to authenticate. Please try again.');
    }
  };

  const handleResendVerification = async () => {
    try {
      const result = await resendDiasVerification();
      setResendMessage(result.message);
    } catch (error) {
      setResendMessage(error instanceof Error ? error.message : 'Verification email could not be sent.');
    }
  };

  const handlePasswordReset = async () => {
    const resetEmail = email.trim() || window.prompt('Enter the email address for your account:')?.trim() || '';
    if (!resetEmail) return;
    try {
      await sendPasswordReset(resetEmail);
      window.alert('Password reset email sent. Check your inbox and spam folder.');
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Could not send a password reset email.');
    }
  };

  const handleGmailLogin = async () => {
    try {
      const result = await loginWithGoogle();
      onLoginSuccess(result.profile.displayName || result.user.email?.split('@')[0] || 'Dias Member', result.user.email || '');
      onClose();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Google sign-in failed. Please try again.');
    }
  };

  const switchMode = () => {
    setIsRegister((current) => !current);
    setSuccessMsg(false);
    setSuccessMessage('');
    setResendMessage('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-3 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative my-auto flex max-h-[94dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-[30px] border border-white/70 bg-white shadow-[0_32px_100px_rgba(2,6,23,0.38)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#FF790A] via-[#FF6600] to-[#E94D00] px-6 pb-7 pt-6 text-white sm:px-7">
          <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border-[28px] border-white/10" />
          <div className="pointer-events-none absolute -bottom-20 right-20 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/30 bg-white/15 shadow-inner backdrop-blur-sm">
                <ShoppingBag className="h-6 w-6" strokeWidth={2.2} />
              </div>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.19em] text-orange-100">Diaspora Mall</p>
                <h3 id="auth-modal-title" className="mt-1 text-lg font-extrabold tracking-tight sm:text-xl">
                  {isRegister ? 'Create your account' : 'Welcome back'}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in"
              className="rounded-full border border-white/20 bg-white/10 p-2 text-white/90 transition hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative mt-6 flex items-center gap-2 text-sm font-medium text-orange-50">
            <Globe2 className="h-4 w-4 shrink-0" />
            <p>{isRegister ? 'One account. A world of opportunities.' : 'Your global marketplace, all in one place.'}</p>
          </div>
        </div>

        <div className="min-h-0 overflow-y-auto px-5 py-6 sm:px-7 sm:py-7">
          {successMsg ? (
            <div className="flex min-h-[330px] flex-col items-center justify-center space-y-3 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/70">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h4 className="text-xl font-extrabold text-slate-900">
                {isRegister ? 'Welcome to Diaspora Mall' : 'Welcome back'}
              </h4>
              <p className="max-w-xs text-sm leading-6 text-slate-500">
                {successMessage || 'Your account details have been received.'}
              </p>
              {isRegister && (
                <div className="space-y-2">
                  <button type="button" onClick={handleResendVerification} className="text-sm font-bold text-[#E85A00] hover:underline">
                    Resend verification email
                  </button>
                  {resendMessage && <p role="status" className="text-xs text-slate-500">{resendMessage}</p>}
                  <button type="button" onClick={onClose} className="block w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white">
                    Continue to Dias
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-2xl bg-slate-100 p-1">
                <div className="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setIsRegister(false)}
                    className={`rounded-xl px-3 py-2.5 text-sm font-bold transition-all ${!isRegister ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsRegister(true)}
                    className={`rounded-xl px-3 py-2.5 text-sm font-bold transition-all ${isRegister ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                  >
                    Create account
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <h4 className="text-[22px] font-extrabold tracking-tight text-slate-950">
                  {isRegister ? 'Join the community' : 'Sign in to your account'}
                </h4>
                <p className="text-sm leading-5 text-slate-500">
                  {isRegister
                    ? 'Discover products, connect with sellers and grow your business.'
                    : 'Continue shopping, managing your listings and connecting globally.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleGmailLogin}
                className="group flex min-h-[54px] w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition hover:border-orange-200 hover:bg-orange-50/40 active:scale-[0.99]"
              >
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.15v3.14C3.19 21.35 7.27 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.62H1.15C.42 8.12 0 9.8 0 12s.42 3.88 1.15 5.38l4.12-3.14z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.27 0 3.19 2.65 1.15 6.62l4.12 3.14c.95-2.85 3.6-4.96 6.73-4.96z"/>
                </svg>
                <span>Continue with Google</span>
                <ArrowRight className="ml-auto h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-[#FF6600]" />
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">Or use email</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {isRegister && (
                  <div>
                    <label htmlFor="auth-full-name" className="mb-1.5 block text-xs font-bold text-slate-700">Full name</label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                      <input
                        id="auth-full-name"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="h-[54px] w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#FF790A] focus:bg-white focus:ring-4 focus:ring-orange-100/80"
                        required
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="mb-1.5 block text-xs font-bold text-slate-700">Email address</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="h-[54px] w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#FF790A] focus:bg-white focus:ring-4 focus:ring-orange-100/80"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="auth-password" className="block text-xs font-bold text-slate-700">Password</label>
                    {!isRegister && <span className="text-[11px] font-semibold text-slate-400">Keep it private</span>}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={isRegister ? 10 : 1}
                      placeholder={isRegister ? 'At least 10 characters' : 'Enter your password'}
                      className="h-[54px] w-full rounded-2xl border border-slate-200 bg-slate-50/80 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#FF790A] focus:bg-white focus:ring-4 focus:ring-orange-100/80"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FF790A] to-[#F45B00] px-5 text-sm font-extrabold text-white shadow-[0_9px_20px_rgba(255,102,0,0.23)] transition hover:brightness-[0.97] active:scale-[0.99]"
                >
                  <span>{isRegister ? 'Create my account' : 'Sign in'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {!isRegister && (
                <div className="text-right">
                  <button type="button" onClick={handlePasswordReset} className="text-xs font-bold text-[#E85A00] hover:underline">
                    Forgot password?
                  </button>
                </div>
              )}

              <div className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/70 px-3 py-3 text-center text-[11px] font-semibold text-slate-600">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Your account details are handled securely</span>
              </div>

              <div className="flex items-center justify-center gap-1.5 border-t border-slate-100 pt-4 text-sm">
                <span className="text-slate-500">
                  {isRegister ? 'Already have an account?' : 'New to Diaspora Mall?'}
                </span>
                <button
                  type="button"
                  onClick={switchMode}
                  className="font-extrabold text-[#E85A00] transition hover:text-[#C94B00] hover:underline"
                >
                  {isRegister ? 'Sign in' : 'Create account'}
                </button>
              </div>
              <p className="flex items-center justify-center gap-1 text-center text-[10px] text-slate-400">
                <Sparkles className="h-3 w-3" /> Shop, sell and connect across borders
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
