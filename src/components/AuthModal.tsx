import React, { useState } from 'react';
import { loginWithGoogle } from '../lib/auth';
import { ArrowLeft, ArrowRight, ShieldCheck, ShoppingBag, Globe2, CheckCircle2 } from 'lucide-react';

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;
  const isSignUp = typeof window !== 'undefined' && window.location.pathname === '/sign-up';

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await loginWithGoogle();
      const email = result.user.email || '';
      const name = result.profile.displayName || email.split('@')[0] || 'Dias Member';
      onLoginSuccess(name, email);
      if (!result.profile.profileCompleted) onStartCompleteRegistration(email);
      else onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Google sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="dias-auth-page fixed inset-0 z-[100] min-h-screen overflow-y-auto" aria-labelledby="dias-auth-title">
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
            <span className="dias-auth-eyebrow">YOUR MARKETPLACE AWAITS</span>
            <h2 id="dias-auth-title">{isSignUp ? 'Create your Dias account' : 'Welcome back to Dias'}</h2>
            <p>{isSignUp ? 'Start with your Gmail address. You will add your profile details inside Dias next.' : 'Sign in securely with the Gmail address linked to your Dias profile.'}</p>
          </div>

          <button type="button" onClick={handleGoogle} disabled={loading} className="dias-auth-google">
            <span className="dias-google-g">G</span> {loading ? 'Connecting to Google…' : 'Continue with Gmail'} {!loading && <ArrowRight size={17}/>}
          </button>
          {error && <p className="dias-auth-error" role="alert">{error}</p>}
          <div className="dias-auth-success mt-5">
            <span className="dias-auth-success-icon"><CheckCircle2 size={26}/></span>
            <strong>{isSignUp ? 'Your marketplace profile comes next' : 'One account for every user'}</strong>
            <p>{isSignUp ? 'After Google sign-up, complete your details and submit your private identity check for admin review.' : 'Continue to your profile, saved items, orders and marketplace dashboard.'}</p>
          </div>
          <p className="dias-auth-legal"><ShieldCheck size={14}/> Only Gmail addresses are accepted. Your identity documents remain private and are reviewed by authorised Dias admins only.</p>
        </section>
      </div>
      <footer className="dias-auth-footer">© {new Date().getFullYear()} Dias Marketplace <span>•</span> Shop local. Connect globally.</footer>
    </main>
  );
};
