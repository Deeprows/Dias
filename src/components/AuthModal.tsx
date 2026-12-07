import React, { useState, useEffect } from 'react';
import { loginWithEmail, loginWithGoogle, registerWithEmail, sendPasswordReset, resendDiasVerification } from '../lib/auth';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, ShoppingBag, UserRound, Globe2, CheckCircle2 } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (userName: string, email: string) => void;
  onStartCompleteRegistration: (email: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [isRegister, setIsRegister] = useState(() => window.location.pathname === '/sign-up' || new URLSearchParams(window.location.search).get('auth') === 'signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resendMessage, setResendMessage] = useState('');

  useEffect(() => {
    const syncMode = () => setIsRegister(window.location.pathname === '/sign-up');
    window.addEventListener('popstate', syncMode);
    return () => window.removeEventListener('popstate', syncMode);
  }, []);

  useEffect(() => {
    if (isOpen) setIsRegister(window.location.pathname === '/sign-up');
  }, [isOpen]);

  if (!isOpen) return null;

  const navigate = (register: boolean) => {
    setIsRegister(register);
    setError('');
    setMessage('');
    setSuccess(false);
    window.history.pushState({}, '', register ? '/sign-up' : '/sign-in');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = isRegister
        ? await registerWithEmail(fullName, email, password)
        : await loginWithEmail(email, password);
      setMessage(isRegister
        ? 'Your Dias account is ready. Check your inbox to verify your email before publishing your first listing.'
        : 'You are now signed in. Welcome back to your marketplace.');
      setSuccess(true);
      onLoginSuccess(result.profile.displayName || result.user.email?.split('@')[0] || 'Dias Member', result.user.email || email);
      if (!isRegister) window.setTimeout(onClose, 900);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not complete your request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await loginWithGoogle();
      onLoginSuccess(result.profile.displayName || result.user.email?.split('@')[0] || 'Dias Member', result.user.email || '');
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Google sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async () => {
    const target = email.trim() || window.prompt('Enter your account email address:')?.trim() || '';
    if (!target) return;
    setLoading(true);
    setError('');
    try {
      const result = await sendPasswordReset(target);
      setMessage(result.message || 'Password reset instructions have been sent.');
      setSuccess(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'We could not send a reset email.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = 'dias-auth-input';
  return (
    <main className="dias-auth-page" role="dialog" aria-modal="true" aria-labelledby="dias-auth-title">
      <div className="dias-auth-topbar">
        <button type="button" onClick={onClose} className="dias-auth-back"><ArrowLeft size={18}/> Back to marketplace</button>
        <a href="/" className="dias-auth-brand" onClick={(event) => { event.preventDefault(); onClose(); }}>
          <span className="dias-auth-brand-icon"><ShoppingBag size={21}/></span><span>dias<span className="dias-brand-dot">.</span></span>
        </a>
        <span className="dias-auth-topnote"><ShieldCheck size={15}/> Secure marketplace</span>
      </div>

      <div className="dias-auth-layout">
        <section className="dias-auth-story">
          <div className="dias-auth-story-kicker"><Globe2 size={15}/> AFRICA TO THE WORLD</div>
          <h1>Good finds.<br/><em>Great connections.</em></h1>
          <p>Discover trusted local sellers, unique African finds and everyday essentials — wherever life takes you.</p>
          <div className="dias-auth-story-stats">
            <div><strong>01</strong><span>Discover local gems</span></div>
            <div><strong>02</strong><span>Connect with sellers</span></div>
            <div><strong>03</strong><span>Trade with confidence</span></div>
          </div>
          <div className="dias-auth-story-note"><span className="dias-auth-note-mark">✳</span><span>One vibrant marketplace. Communities without borders.</span></div>
        </section>

        <section className="dias-auth-panel">
          <div className="dias-auth-panel-head">
            <span className="dias-auth-eyebrow">{isRegister ? 'START SOMETHING GOOD' : 'YOUR MARKETPLACE AWAITS'}</span>
            <h2 id="dias-auth-title">{success ? (isRegister ? 'You’re on your way!' : 'Welcome back!') : (isRegister ? 'Create your account' : 'Sign in to Dias')}</h2>
            <p>{success ? message : (isRegister ? 'Join the community and make your next great find.' : 'Pick up where you left off — your next great find is waiting.')}</p>
          </div>

          {success ? (
            <div className="dias-auth-success">
              <span className="dias-auth-success-icon"><CheckCircle2 size={30}/></span>
              <strong>{isRegister ? 'Check your inbox' : 'You’re signed in'}</strong>
              {isRegister && <button type="button" className="dias-auth-text-button" onClick={async () => { try { const result = await resendDiasVerification(); setResendMessage(result.message); } catch (reason) { setResendMessage(reason instanceof Error ? reason.message : 'Could not resend verification email.'); } }}>Resend verification email</button>}
              {resendMessage && <small role="status">{resendMessage}</small>}
              <button type="button" className="dias-auth-primary" onClick={onClose}>Continue to Dias <ArrowRight size={17}/></button>
            </div>
          ) : (
            <>
              <button type="button" onClick={handleGoogle} disabled={loading} className="dias-auth-google">
                <span className="dias-google-g">G</span> Continue with Google
              </button>
              <div className="dias-auth-divider"><span>or continue with email</span></div>
              <form onSubmit={handleSubmit} className="dias-auth-form">
                {isRegister && <label>Full name<div className="dias-auth-field"><UserRound size={18}/><input className={inputClass} value={fullName} onChange={event => setFullName(event.target.value)} autoComplete="name" placeholder="Your full name" required/></div></label>}
                <label>Email address<div className="dias-auth-field"><Mail size={18}/><input className={inputClass} type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required/></div></label>
                <label>Password<div className="dias-auth-field"><LockKeyhole size={18}/><input className={inputClass} type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 10 : 1} placeholder={isRegister ? 'At least 10 characters' : 'Your password'} required/><button type="button" className="dias-auth-eye" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>
                {!isRegister && <div className="dias-auth-forgot"><button type="button" onClick={resetPassword}>Forgot password?</button></div>}
                {error && <p className="dias-auth-error" role="alert">{error}</p>}
                <button type="submit" disabled={loading} className="dias-auth-primary">{loading ? 'Please wait…' : (isRegister ? 'Create my account' : 'Sign in')} {!loading && <ArrowRight size={17}/>}</button>
              </form>
              <p className="dias-auth-switch">{isRegister ? 'Already have an account?' : 'New to Dias?'} <button type="button" onClick={() => navigate(!isRegister)}>{isRegister ? 'Sign in' : 'Create an account'}</button></p>
              <p className="dias-auth-legal"><ShieldCheck size={14}/> Your information is encrypted and handled securely.</p>
            </>
          )}
        </section>
      </div>
      <footer className="dias-auth-footer">© {new Date().getFullYear()} Dias Marketplace <span>•</span> Shop local. Connect globally.</footer>
    </main>
  );
};
