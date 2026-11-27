import React, { useState } from 'react';
import { X, ShieldCheck, Mail, Lock, User, ArrowRight, CheckCircle2, Upload } from 'lucide-react';
import { SUPPORTED_COUNTRIES } from '../data/mockData';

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
  const [countryCode, setCountryCode] = useState('NG');
  const [idNumber, setIdNumber] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [agreedToCommission, setAgreedToCommission] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister && (!agreedToTerms || !agreedToCommission)) {
      alert('Please agree to the Terms of Use, Privacy Policy, and 5% Seller Commission agreement.');
      return;
    }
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-[#FF6600] text-white">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/20 border border-white/30 flex items-center justify-center text-white">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold">
                {isRegister ? 'Join Diaspora Mall' : 'Sign in to Diaspora Mall'}
              </h3>
              <p className="text-[11px] text-orange-100">
                {isRegister ? 'Secured by CloudFlare & Verified ID' : 'Access your verified storefront'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-orange-100 hover:text-white rounded-lg hover:bg-orange-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {successMsg ? (
            <div className="text-center py-8 space-y-2">
              <CheckCircle2 className="w-12 h-12 text-[#FF6600] mx-auto animate-bounce" />
              <h4 className="font-bold text-slate-900 text-sm">Authenticated & Verified Successfully</h4>
              <p className="text-slate-500 text-xs">Welcome to Diaspora Mall.</p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Gmail SSO Button -> Opens CompleteRegistrationModal */}
              <button
                type="button"
                onClick={handleGmailLogin}
                className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-bold text-xs rounded-xl shadow-2xs flex items-center justify-center gap-2.5 transition-all cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.15v3.14C3.19 21.35 7.27 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.62H1.15C.42 8.12 0 9.8 0 12s.42 3.88 1.15 5.38l4.12-3.14z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.27 0 3.19 2.65 1.15 6.62l4.12 3.14c.95-2.85 3.6-4.96 6.73-4.96z"/>
                </svg>
                <span>Continue with Gmail / Google</span>
              </button>

              <div className="flex items-center my-3">
                <div className="flex-1 border-t border-slate-200"></div>
                <span className="px-3 text-[10px] uppercase text-slate-400 font-bold">Or with Email</span>
                <div className="flex-1 border-t border-slate-200"></div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {isRegister && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Adebayo Ogunlesi"
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                        required
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                      required
                    />
                  </div>
                </div>

                {isRegister && (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Country of Residence *
                      </label>
                      <select
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                      >
                        {SUPPORTED_COUNTRIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {countryCode === 'NG' ? 'NIN (National Identification Number) *' : 'International Passport Number *'}
                      </label>
                      <input
                        type="text"
                        value={idNumber}
                        onChange={(e) => setIdNumber(e.target.value)}
                        placeholder={countryCode === 'NG' ? 'e.g. 10492849102' : 'e.g. A9284910'}
                        className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Upload ID Document (Scan / Photo) *
                      </label>
                      <div className="p-3 border-2 border-dashed border-slate-300 rounded-lg bg-slate-50 text-center cursor-pointer hover:bg-slate-100 flex items-center justify-center gap-2">
                        <Upload className="w-4 h-4 text-[#FF6600]" />
                        <span className="text-[11px] text-slate-600 font-medium">Click to attach ID document image</span>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={agreedToCommission}
                          onChange={(e) => setAgreedToCommission(e.target.checked)}
                          className="mt-0.5 accent-[#FF6600]"
                          required
                        />
                        <span className="text-[11px] text-slate-600 leading-tight">
                          I agree to the <strong>5% Seller Commission</strong> charged by Diaspora Mall management on all sales.
                        </span>
                      </label>

                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={agreedToTerms}
                          onChange={(e) => setAgreedToTerms(e.target.checked)}
                          className="mt-0.5 accent-[#FF6600]"
                          required
                        />
                        <span className="text-[11px] text-slate-600 leading-tight">
                          I agree to the <strong>Terms of Use</strong> and <strong>Privacy Policy</strong> agreement.
                        </span>
                      </label>
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>{isRegister ? 'Register & Verify Identity' : 'Sign In'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <div className="pt-2 pb-1 flex items-center justify-center gap-1.5 text-[10px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Secured by CloudFlare Anti-Bot & SSL Encryption</span>
                </div>

                <div className="pt-2 text-center border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsRegister(!isRegister)}
                    className="text-xs text-[#FF6600] font-semibold hover:underline cursor-pointer"
                  >
                    {isRegister ? 'Already have an account? Sign in' : "Don't have an account? Register now"}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
