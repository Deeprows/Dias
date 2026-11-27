import React, { useState } from 'react';
import { 
  Briefcase, 
  ShieldCheck, 
  Star, 
  MapPin, 
  Phone, 
  MessageCircle, 
  Plus, 
  CheckCircle2, 
  Award,
  Sparkles,
  X
} from 'lucide-react';
import { ProfessionalSkill } from '../types';
import { MOCK_PROFESSIONAL_SKILLS } from '../data/mockData';

interface SkillsPortfolioSectionProps {
  selectedCategoryId: string;
  categoryName: string;
}

export const SkillsPortfolioSection: React.FC<SkillsPortfolioSectionProps> = ({
  selectedCategoryId,
  categoryName,
}) => {
  const [skillsList, setSkillsList] = useState<ProfessionalSkill[]>(MOCK_PROFESSIONAL_SKILLS);
  const [showAddModal, setShowAddModal] = useState(false);

  // New skill form state
  const [newName, setNewName] = useState('');
  const [newProfession, setNewProfession] = useState('');
  const [newBio, setNewBio] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAvatar, setNewAvatar] = useState('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150');
  const [newPortfolioImg, setNewPortfolioImg] = useState('https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=600');
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Filter skills by selected category if any, or show all if trending/none
  const filteredSkills = selectedCategoryId && selectedCategoryId !== 'trending' && selectedCategoryId !== 'post-ad'
    ? skillsList.filter(s => s.categoryId === selectedCategoryId)
    : skillsList;

  const handleAddSkillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newProfession.trim()) return;

    const newSkillEntry: ProfessionalSkill = {
      id: 'skill-' + Date.now(),
      name: newName.trim(),
      profession: newProfession.trim(),
      categoryId: selectedCategoryId && selectedCategoryId !== 'trending' ? selectedCategoryId : 'fashion',
      location: { country: 'Nigeria', countryCode: 'NG', city: 'Lagos Hub', flag: '🇳🇬' },
      bio: newBio.trim() || 'Skilled diaspora artisan and professional service provider.',
      rating: 5.0,
      completedJobs: 1,
      avatar: newAvatar,
      portfolioImages: [newPortfolioImg],
      phone: newPhone.trim() || '+234 803 000 0000',
      whatsapp: '2348030000000',
      isVerified: true,
      yearsExperience: '5+ Years Experience',
    };

    setSkillsList(prev => [newSkillEntry, ...prev]);
    setShowAddModal(false);
    setNewName('');
    setNewProfession('');
    setNewBio('');
    setNewPhone('');
    setSuccessToast('✓ Your skill & portfolio have been successfully published to the Diaspora Directory!');
    setTimeout(() => setSuccessToast(null), 4000);
  };

  return (
    <div className="my-6 px-3">
      {successToast && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Section Header */}
      <div className="bg-gradient-to-r from-[#0A3D2E] to-emerald-900 text-white p-4 sm:p-5 rounded-2xl shadow-lg relative overflow-hidden mb-4">
        <div className="absolute top-0 right-0 w-40 h-40 bg-[#D4AF37]/15 rounded-full blur-2xl pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37] text-slate-950 flex items-center justify-center font-bold shadow-md">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-extrabold tracking-tight">
                  Diaspora Professional Skills & Portfolios
                </h3>
                <span className="bg-emerald-500/20 text-emerald-300 text-[9px] font-extrabold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  {categoryName ? `${categoryName} Experts` : 'Verified Talents'}
                </span>
              </div>
              <p className="text-[11px] text-emerald-100/90 leading-tight mt-0.5">
                Hire vetted tailors, mechanics, artisans, and tech experts across Africa & the Diaspora.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 bg-[#D4AF37] hover:bg-[#c4a132] active:scale-98 text-slate-950 font-extrabold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Showcase Your Skill</span>
          </button>
        </div>
      </div>

      {/* Skills & Portfolio Cards Grid */}
      {filteredSkills.length === 0 ? (
        <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 space-y-2">
          <Briefcase className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-xs font-bold text-slate-800">No professional portfolios in this category yet.</p>
          <p className="text-[11px] text-slate-500">Be the first skilled professional to showcase your work here!</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-2 px-4 py-2 bg-[#FF6600] text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm"
          >
            + Add Your Skill Portfolio
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredSkills.map((skill) => (
            <div 
              key={skill.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                {/* Header Profile */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <img
                      src={skill.avatar}
                      alt={skill.name}
                      className="w-12 h-12 rounded-full object-cover border-2 border-[#FF6600] shadow-xs shrink-0"
                    />
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1">
                        <span>{skill.name}</span>
                        {skill.isVerified && (
                          <ShieldCheck className="w-4 h-4 text-[#FF6600]" title="Verified Diaspora Professional" />
                        )}
                      </h4>
                      <p className="text-[11px] font-extrabold text-[#0A3D2E]">{skill.profession}</p>
                      <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{skill.location.city}, {skill.location.country} ({skill.location.flag})</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="flex items-center gap-1 text-xs font-bold text-amber-500 justify-end">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{skill.rating}</span>
                    </div>
                    <span className="text-[9px] text-slate-400 block">{skill.completedJobs} jobs done</span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {skill.bio}
                </p>

                {/* Portfolio Images Grid */}
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#FF6600]" />
                    <span>Portfolio Showcase ({skill.portfolioImages.length} items)</span>
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {skill.portfolioImages.map((imgUrl, idx) => (
                      <div key={idx} className="aspect-4/3 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                        <img 
                          src={imgUrl} 
                          alt="Portfolio work" 
                          className="w-full h-full object-cover hover:scale-105 transition-transform" 
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <a
                  href={`https://wa.me/${skill.whatsapp}?text=Hello%20${encodeURIComponent(skill.name)},%20I%20saw%20your%20portfolio%20on%20Diaspora%20Mall%20and%20would%20like%20to%20hire%20your%20services.`}
                  target="_blank"
                  rel="noreferrer"
                  className="py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-emerald-200"
                >
                  <MessageCircle className="w-4 h-4 fill-emerald-600 text-white" />
                  <span>WhatsApp Hire</span>
                </a>

                <a
                  href={`tel:${skill.phone}`}
                  className="py-2 px-3 bg-[#FF6600] hover:bg-[#E05A00] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call {skill.phone}</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Skill / Portfolio Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div 
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-orange-100 text-[#FF6600] flex items-center justify-center font-bold">
                  <Briefcase className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Showcase Your Skill & Portfolio</h3>
                  <p className="text-[10px] text-slate-500">Reach millions of Africans in the diaspora</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSkillSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Your Full Name / Business Name *</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Master Tailor Adebayo"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Profession / Skill Title *</label>
                <input
                  type="text"
                  value={newProfession}
                  onChange={(e) => setNewProfession(e.target.value)}
                  placeholder="e.g. Haute Couture Tailor & Suit Maker"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Portfolio Bio & Experience Description *</label>
                <textarea
                  rows={3}
                  value={newBio}
                  onChange={(e) => setNewBio(e.target.value)}
                  placeholder="Describe your craftsmanship, years of experience, types of clothes you sew or services you render..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone / WhatsApp Contact *</label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+234 803 ..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Profile Avatar URL</label>
                  <input
                    type="url"
                    value={newAvatar}
                    onChange={(e) => setNewAvatar(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Sample Work / Portfolio Image URL (Clothing you sewed, car you fixed, etc.) *</label>
                <input
                  type="url"
                  value={newPortfolioImg}
                  onChange={(e) => setNewPortfolioImg(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer mt-2"
              >
                Publish Skill Portfolio Now
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
