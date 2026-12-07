import React, { useState } from 'react';
import { X, ShieldCheck, Upload, CheckCircle2, AlertCircle, FileText, User, MapPin, Phone } from 'lucide-react';
import { SUPPORTED_COUNTRIES } from '../data/mockData';
import { uploadDiasFile } from '../lib/api';

interface CompleteRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  onCompleteSubmission: (profileData: {
    fullName: string;
    phone: string;
    address: string;
    profileImage: string;
    idType: string;
    idNumber: string;
    country: string;
    profession: string;
    bio: string;
    documentKey: string;
  }) => Promise<void> | void;
}

export const CompleteRegistrationModal: React.FC<CompleteRegistrationModalProps> = ({
  isOpen,
  onClose,
  userEmail,
  onCompleteSubmission,
}) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [countryCode, setCountryCode] = useState('NG');
  const [profession, setProfession] = useState('Tailor & Fashion Designer');
  const [portfolioBio, setPortfolioBio] = useState('');
  const [idType, setIdType] = useState('National Identification Number (NIN)');
  const [idNumber, setIdNumber] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [documentKey, setDocumentKey] = useState('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isUploadingDocument, setIsUploadingDocument] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [agreedCommission, setAgreedCommission] = useState(false);

  const [submittedForReview, setSubmittedForReview] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreedTerms || !agreedPrivacy || !agreedCommission) {
      alert('Please agree to the Terms of Use, Privacy Policy, and 5% Seller Commission policy.');
      return;
    }
    if (!profileImage) {
      setUploadError('Upload your profile photo before submitting.');
      return;
    }
    if (!documentKey) {
      setUploadError('Upload your identity document before submitting.');
      return;
    }
    if (isUploadingPhoto || isUploadingDocument) {
      setUploadError('Wait for your uploads to finish.');
      return;
    }
    setUploadError(null);
    try {
      await onCompleteSubmission({
        fullName, phone, address, profileImage, idType, idNumber,
        country: countryCode, profession, bio: portfolioBio, documentKey,
      });
      setSubmittedForReview(true);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Your verification could not be submitted.');
    }
  };

  const handlePhotoUpload = async (file?: File) => {
    if (!file) return;
    setIsUploadingPhoto(true);
    setUploadError(null);
    try {
      const uploaded = await uploadDiasFile(file, 'profile');
      if (!uploaded.url) throw new Error('Profile photo upload returned no URL.');
      setProfileImage(uploaded.url);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Profile photo upload failed.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleDocumentUpload = async (file?: File) => {
    if (!file) return;
    setIsUploadingDocument(true);
    setUploadError(null);
    try {
      const uploaded = await uploadDiasFile(file, 'verification');
      setDocumentKey(uploaded.key);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Identity document upload failed.');
    } finally {
      setIsUploadingDocument(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[95vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#FF6600] text-white">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/20 border border-white/30 flex items-center justify-center text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold">Complete Your Verified Profile</h3>
              <p className="text-[11px] text-orange-100">Required for selling on Diaspora Mall</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-orange-100 hover:text-white rounded-lg hover:bg-orange-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {submittedForReview ? (
            <div className="text-center py-10 space-y-3">
              <div className="w-16 h-16 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto shadow-md">
                <AlertCircle className="w-9 h-9 text-amber-600 animate-pulse" />
              </div>
              <h4 className="font-bold text-slate-900 text-base">Account Under Review</h4>
              <p className="text-slate-600 text-xs max-w-sm mx-auto leading-relaxed">
                Thank you, <strong>{fullName}</strong>. Your identification documents and profile details have been submitted securely to the Diaspora Mall moderation team. 
              </p>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-700 text-left space-y-1 mt-2">
                <p className="font-bold text-slate-900">What happens next?</p>
                <p className="text-[11px] text-slate-600">• Our compliance team verifies your NIN / Passport & address.</p>
                <p className="text-[11px] text-slate-600">• Once approved, you will receive push notification access to post products and sell globally.</p>
              </div>
              <button
                onClick={onClose}
                className="mt-4 px-6 py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold rounded-xl shadow-md cursor-pointer transition-colors"
              >
                Return to Dashboard
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3 bg-orange-50 border border-orange-200 rounded-xl text-orange-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#FF6600] shrink-0" />
                <span className="text-[11px] font-medium leading-tight">
                  Logged in via Gmail ({userEmail}). Please provide your full verification details to unlock selling privileges.
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name (Legal Name) *</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Oluwaseun Adeleke"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Your Profession / Skill & Portfolio Specialty *</label>
                  <select
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900 mb-1.5"
                  >
                    <option value="Tailor & Fashion Designer">Tailor & Fashion Designer (Fashion)</option>
                    <option value="Auto Mechanic & Engineer">Auto Mechanic & Engineer (Vehicles)</option>
                    <option value="Software & Tech Expert">Software & Tech Expert (Electronics)</option>
                    <option value="Interior Designer & Decorator">Interior Designer & Decorator (Home)</option>
                    <option value="Carpenter & Woodworker">Carpenter & Woodworker (Repair & Construction)</option>
                    <option value="Chef & Catering Specialist">Chef & Catering Specialist (Food & Groceries)</option>
                    <option value="General Artisan & Trades">General Artisan & Trades (Services)</option>
                  </select>
                  <input
                    type="text"
                    value={portfolioBio}
                    onChange={(e) => setPortfolioBio(e.target.value)}
                    placeholder="Short description of your skills for diaspora clients..."
                    className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone Number *</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+234 803 ..."
                        className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Country of Residence *</label>
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                    >
                      {SUPPORTED_COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Physical Address (Secured & Hidden to Public) *</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. 14 Admiralty Way, Lekki Phase 1"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Profile Photo *</label>
                  <label className="flex items-center gap-2 rounded-xl border border-dashed border-orange-300 bg-orange-50 p-3 text-xs font-semibold text-[#D94F00] cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>{isUploadingPhoto ? 'Uploading profile photo…' : profileImage ? 'Profile photo uploaded' : 'Choose a profile photo'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={isUploadingPhoto} onChange={(e) => { void handlePhotoUpload(e.target.files?.[0]); e.currentTarget.value = ''; }} />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Means of Identification *</label>
                    <select
                      value={idType}
                      onChange={(e) => setIdType(e.target.value)}
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                    >
                      <option>National Identification Number (NIN)</option>
                      <option>International Passport</option>
                      <option>Driver's License</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">ID Number / Code *</label>
                    <input
                      type="text"
                      value={idNumber}
                      onChange={(e) => setIdNumber(e.target.value)}
                      placeholder="e.g. NIN-89482910"
                      className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-slate-900"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Upload ID Document (NIN / International Passport Scan) *</label>
                  <label className="p-3 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 text-center cursor-pointer hover:bg-slate-100 flex items-center justify-center gap-2">
                    <Upload className="w-4 h-4 text-[#FF6600]" />
                    <span className="text-[11px] text-slate-600 font-semibold">{isUploadingDocument ? 'Uploading securely…' : documentKey ? 'Identity document uploaded securely' : 'Choose ID document or scan (PDF, JPG, PNG, WebP)'}</span>
                    <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="sr-only" disabled={isUploadingDocument} onChange={(e) => { void handleDocumentUpload(e.target.files?.[0]); e.currentTarget.value = ''; }} />
                  </label>
                </div>
                {uploadError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-[11px] font-semibold text-red-700">{uploadError}</p>}

                {/* Terms, Privacy & Commission Agreements */}
                <div className="space-y-2.5 pt-2 border-t border-slate-200">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedCommission}
                      onChange={(e) => setAgreedCommission(e.target.checked)}
                      className="mt-0.5 accent-[#FF6600]"
                      required
                    />
                    <span className="text-[11px] text-slate-700 leading-tight">
                      <strong>5% Seller Commission Agreement:</strong> I agree that Diaspora Mall management charges a 5% platform service fee on each successful sale made on the platform.
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedPrivacy}
                      onChange={(e) => setAgreedPrivacy(e.target.checked)}
                      className="mt-0.5 accent-[#FF6600]"
                      required
                    />
                    <span className="text-[11px] text-slate-700 leading-tight">
                      <strong>Privacy Policy & Data Security:</strong> I understand my personal data and documents are encrypted with SSL and stored securely for transparent transactions only.
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={agreedTerms}
                      onChange={(e) => setAgreedTerms(e.target.checked)}
                      className="mt-0.5 accent-[#FF6600]"
                      required
                    />
                    <span className="text-[11px] text-slate-700 leading-tight">
                      <strong>Terms of Use:</strong> I agree to abide by Diaspora Mall community guidelines, hub inspection policies, and authenticity standards.
                    </span>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold rounded-xl shadow-md transition-colors cursor-pointer text-xs mt-2"
                >
                  Submit Profile & Request Verification
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
