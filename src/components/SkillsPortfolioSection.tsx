import React, { useEffect, useState } from 'react';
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
  X,
  ExternalLink,
  Trash2,
  ChevronRight,
  Filter,
  Crown,
  Zap
} from 'lucide-react';
import { ProfessionalSkill } from '../types';
import { diasApi, jsonBody } from '../lib/api';

export interface SkillLevelInfo {
  badgeTitle: string;
  levelName: string;
  levelNumber: number;
  colorClass: string;
  bgClass: string;
  borderClass: string;
  tagColor: string;
  reviewSummary: string;
}

export function getSkillLevelBadge(skill: ProfessionalSkill): SkillLevelInfo {
  if (!skill.isVerified) {
    return {
      badgeTitle: 'Profile Submitted', levelName: 'Verification pending', levelNumber: 0,
      colorClass: 'text-slate-700', bgClass: 'bg-slate-100', borderClass: 'border-slate-300',
      tagColor: 'bg-slate-500', reviewSummary: 'This profile has not yet been verified by Dias.',
    };
  }

  if (skill.skillBadge && skill.skillLevel) {
    return {
      badgeTitle: skill.skillBadge,
      levelName: skill.skillLevel,
      levelNumber: 5,
      colorClass: 'text-amber-900',
      bgClass: 'bg-amber-50',
      borderClass: 'border-amber-300',
      tagColor: 'bg-amber-500',
      reviewSummary: `Rated ${skill.rating}★ with ${skill.completedJobs} verified client jobs`,
    };
  }

  const profession = (skill.profession + ' ' + skill.bio).toLowerCase();
  const cat = skill.categoryId;
  const rating = skill.rating;
  const jobs = skill.completedJobs;

  // Tailors & Fashion Artisans
  if (cat === 'fashion' || profession.includes('tailor') || profession.includes('couture') || profession.includes('sew') || profession.includes('cloth') || profession.includes('agbada') || profession.includes('kente')) {
    if (rating >= 4.9 && jobs >= 40) {
      return {
        badgeTitle: 'Top Rated Tailor',
        levelName: 'Master Bespoke Artisan (Level 5)',
        levelNumber: 5,
        colorClass: 'text-amber-900',
        bgClass: 'bg-gradient-to-r from-amber-50 via-orange-50 to-amber-100',
        borderClass: 'border-amber-300',
        tagColor: 'bg-amber-600',
        reviewSummary: `Top 1% Tailor · Rated ${rating}★ based on ${jobs} bespoke diaspora client orders`,
      };
    } else if (rating >= 4.7) {
      return {
        badgeTitle: 'Expert Tailor',
        levelName: 'Senior Fashion Artisan (Level 4)',
        levelNumber: 4,
        colorClass: 'text-purple-900',
        bgClass: 'bg-gradient-to-r from-purple-50 to-pink-50',
        borderClass: 'border-purple-300',
        tagColor: 'bg-purple-600',
        reviewSummary: `High Customer Satisfaction · Rated ${rating}★ across ${jobs} completed projects`,
      };
    } else {
      return {
        badgeTitle: 'Verified Tailor',
        levelName: 'Skilled Artisan (Level 3)',
        levelNumber: 3,
        colorClass: 'text-emerald-900',
        bgClass: 'bg-emerald-50',
        borderClass: 'border-emerald-300',
        tagColor: 'bg-emerald-600',
        reviewSummary: `Verified Quality · Rated ${rating}★ across ${jobs} completed orders`,
      };
    }
  }

  // Auto Mechanics & Automotive Technicians
  if (cat === 'vehicles' || profession.includes('auto') || profession.includes('diagnostics') || profession.includes('mechanic') || profession.includes('car') || profession.includes('spares') || profession.includes('motor')) {
    if (rating >= 4.9 && jobs >= 40) {
      return {
        badgeTitle: 'Verified Auto Tech',
        levelName: 'Master Diagnostic Tech (Level 5)',
        levelNumber: 5,
        colorClass: 'text-blue-900',
        bgClass: 'bg-gradient-to-r from-blue-50 via-cyan-50 to-blue-100',
        borderClass: 'border-blue-300',
        tagColor: 'bg-blue-600',
        reviewSummary: `Hub Certified · Rated ${rating}★ across ${jobs} tested and verified vehicles`,
      };
    } else if (rating >= 4.7) {
      return {
        badgeTitle: 'Certified Auto Specialist',
        levelName: 'Senior Automotive Specialist (Level 4)',
        levelNumber: 4,
        colorClass: 'text-indigo-900',
        bgClass: 'bg-gradient-to-r from-indigo-50 to-blue-50',
        borderClass: 'border-indigo-300',
        tagColor: 'bg-indigo-600',
        reviewSummary: `Expert Rating · Rated ${rating}★ across ${jobs} diagnostic repairs`,
      };
    } else {
      return {
        badgeTitle: 'Auto Technician',
        levelName: 'Skilled Automotive Tech (Level 3)',
        levelNumber: 3,
        colorClass: 'text-slate-900',
        bgClass: 'bg-slate-100',
        borderClass: 'border-slate-300',
        tagColor: 'bg-slate-700',
        reviewSummary: `Verified Specialist · Rated ${rating}★ with ${jobs} completed jobs`,
      };
    }
  }

  // Tech & Software
  if (cat === 'electronics' || profession.includes('software') || profession.includes('developer') || profession.includes('tech') || profession.includes('app') || profession.includes('engineer')) {
    if (rating >= 4.9) {
      return {
        badgeTitle: 'Top Rated Tech Pro',
        levelName: 'Lead Software Architect (Level 5)',
        levelNumber: 5,
        colorClass: 'text-indigo-900',
        bgClass: 'bg-gradient-to-r from-indigo-50 via-violet-50 to-purple-100',
        borderClass: 'border-indigo-300',
        tagColor: 'bg-indigo-600',
        reviewSummary: `Top Engineering Reviews · Rated ${rating}★ across ${jobs} digital deployments`,
      };
    } else {
      return {
        badgeTitle: 'Verified Tech Specialist',
        levelName: 'Senior Tech Specialist (Level 4)',
        levelNumber: 4,
        colorClass: 'text-violet-900',
        bgClass: 'bg-violet-50',
        borderClass: 'border-violet-300',
        tagColor: 'bg-violet-600',
        reviewSummary: `Certified Tech Review · Rated ${rating}★ across ${jobs} projects`,
      };
    }
  }

  // Legal & Consulting Services
  if (cat === 'services' || profession.includes('legal') || profession.includes('consultant') || profession.includes('immigration') || profession.includes('logistics')) {
    if (rating >= 4.9) {
      return {
        badgeTitle: 'Top Rated Consultant',
        levelName: 'Senior Legal & Trade Consultant (Level 5)',
        levelNumber: 5,
        colorClass: 'text-emerald-950',
        bgClass: 'bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100',
        borderClass: 'border-emerald-300',
        tagColor: 'bg-emerald-700',
        reviewSummary: `Premier Diaspora Counsel · Rated ${rating}★ across ${jobs} verified caseworks`,
      };
    } else {
      return {
        badgeTitle: 'Verified Consultant',
        levelName: 'Accredited Specialist (Level 4)',
        levelNumber: 4,
        colorClass: 'text-teal-900',
        bgClass: 'bg-teal-50',
        borderClass: 'border-teal-300',
        tagColor: 'bg-teal-600',
        reviewSummary: `Verified Review · Rated ${rating}★ across ${jobs} consultations`,
      };
    }
  }

  // Interior & Home
  if (cat === 'home' || profession.includes('interior') || profession.includes('furniture') || profession.includes('decor')) {
    if (rating >= 4.8) {
      return {
        badgeTitle: 'Top Rated Interior Decorator',
        levelName: 'Master Interior Artisan (Level 5)',
        levelNumber: 5,
        colorClass: 'text-amber-900',
        bgClass: 'bg-gradient-to-r from-amber-50 to-orange-50',
        borderClass: 'border-amber-300',
        tagColor: 'bg-amber-600',
        reviewSummary: `High Praise Decorator · Rated ${rating}★ across ${jobs} bespoke home designs`,
      };
    } else {
      return {
        badgeTitle: 'Verified Decorator',
        levelName: 'Senior Decorator (Level 4)',
        levelNumber: 4,
        colorClass: 'text-slate-800',
        bgClass: 'bg-slate-100',
        borderClass: 'border-slate-300',
        tagColor: 'bg-slate-700',
        reviewSummary: `Verified Review · Rated ${rating}★ across ${jobs} spaces`,
      };
    }
  }

  // General Fallback
  if (rating >= 4.9 && jobs >= 30) {
    return {
      badgeTitle: 'Top Rated Specialist',
      levelName: 'Master Specialist (Level 5)',
      levelNumber: 5,
      colorClass: 'text-amber-900',
      bgClass: 'bg-gradient-to-r from-amber-50 to-orange-50',
      borderClass: 'border-amber-300',
      tagColor: 'bg-amber-600',
      reviewSummary: `Top Rated · Rated ${rating}★ across ${jobs} verified orders`,
    };
  } else if (rating >= 4.6) {
    return {
      badgeTitle: 'Verified Professional',
      levelName: 'Senior Specialist (Level 4)',
      levelNumber: 4,
      colorClass: 'text-blue-900',
      bgClass: 'bg-blue-50',
      borderClass: 'border-blue-300',
      tagColor: 'bg-blue-600',
      reviewSummary: `Verified Rating · Rated ${rating}★ across ${jobs} completed jobs`,
    };
  }

  return {
    badgeTitle: 'Certified Practitioner',
    levelName: 'Skilled Professional (Level 3)',
    levelNumber: 3,
    colorClass: 'text-slate-800',
    bgClass: 'bg-slate-100',
    borderClass: 'border-slate-200',
    tagColor: 'bg-slate-600',
    reviewSummary: `Verified Account · Rated ${rating}★ across ${jobs} jobs`,
  };
}

interface SkillsPortfolioSectionProps {
  selectedCategoryId: string;
  categoryName: string;
  isAdmin: boolean;
  userId?: string | null;
}

export const SkillsPortfolioSection: React.FC<SkillsPortfolioSectionProps> = ({
  selectedCategoryId,
  categoryName,
  isAdmin,
  userId,
}) => {
  const [skillsList, setSkillsList] = useState<ProfessionalSkill[]>([]);
  const [isLoadingSkills, setIsLoadingSkills] = useState(true);

  const refreshSkills = async () => {
    const result = await diasApi<{ profiles: any[] }>('/api/professionals');
    setSkillsList(result.profiles.map((row): ProfessionalSkill => {
      const countryCode = String(row.countryCode || 'NG').toUpperCase();
      const country = countryCode === 'NG' ? 'Nigeria' : countryCode === 'GB' ? 'United Kingdom' : countryCode === 'US' ? 'United States' : countryCode;
      const projects = Array.isArray(row.projects) ? row.projects : [];
      return {
        id: String(row.id), userId: row.userId, name: String(row.name || ''),
        profession: String(row.profession || ''), categoryId: String(row.categoryId || 'services'),
        location: { country, countryCode, city: String(row.city || ''), flag: countryCode === 'NG' ? '🇳🇬' : '🌍' },
        bio: String(row.bio || ''), rating: Number(row.rating || 0), completedJobs: Number(row.completedJobs || 0),
        avatar: String(row.avatar || ''), portfolioImages: Array.isArray(row.portfolioImages) ? row.portfolioImages : [],
        phone: String(row.phone || ''), whatsapp: String(row.whatsapp || ''),
        isVerified: !!row.isVerified, status: row.status, adminNote: row.adminNote,
        yearsExperience: String(row.yearsExperience || ''), linkedinUrl: row.linkedinUrl || undefined,
        projects,
        skillLevel: undefined, skillBadge: undefined,
      };
    }));
  };

  useEffect(() => {
    let active = true;
    setIsLoadingSkills(true);
    diasApi<{ profiles: any[] }>('/api/professionals')
      .then(result => {
        if (!active) return;
        const countryName = (code: string) => code === 'NG' ? 'Nigeria' : code === 'GB' ? 'United Kingdom' : code === 'US' ? 'United States' : code;
        setSkillsList(result.profiles.map((row): ProfessionalSkill => {
          const countryCode = String(row.countryCode || 'NG').toUpperCase();
          return {
            id: String(row.id), userId: row.userId, name: String(row.name || ''),
            profession: String(row.profession || ''), categoryId: String(row.categoryId || 'services'),
            location: { country: countryName(countryCode), countryCode, city: String(row.city || ''), flag: countryCode === 'NG' ? '🇳🇬' : '🌍' },
            bio: String(row.bio || ''), rating: Number(row.rating || 0), completedJobs: Number(row.completedJobs || 0),
            avatar: String(row.avatar || ''), portfolioImages: Array.isArray(row.portfolioImages) ? row.portfolioImages : [],
            phone: String(row.phone || ''), whatsapp: String(row.whatsapp || ''), isVerified: !!row.isVerified,
            status: row.status, adminNote: row.adminNote, yearsExperience: String(row.yearsExperience || ''),
            linkedinUrl: row.linkedinUrl || undefined, projects: Array.isArray(row.projects) ? row.projects : [],
          };
        }));
      })
      .catch(error => console.error('Dias professional directory could not load:', error))
      .finally(() => { if (active) setIsLoadingSkills(false); });
    return () => { active = false; };
  }, [userId, isAdmin]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [isFullPageOpen, setIsFullPageOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<ProfessionalSkill | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [directorySearch, setDirectorySearch] = useState('');
  const [directorySort, setDirectorySort] = useState<'recommended' | 'rating' | 'jobs' | 'name'>('recommended');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const ITEMS_PER_PAGE = 10;

  // New skill form state
  const [newName, setNewName] = useState('');
  const [newProfession, setNewProfession] = useState('');
  const [newCategory, setNewCategory] = useState('fashion');
  const [newBio, setNewBio] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLinkedin, setNewLinkedin] = useState('');
  const [newAvatar, setNewAvatar] = useState('https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150');
  const [newPortfolioImg, setNewPortfolioImg] = useState('https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=600');
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // If user clicked on 'skills-portfolios' category in grid or clicked View More
  const isSkillsCategoryActive = selectedCategoryId === 'skills-portfolios' || isFullPageOpen;

  // Filter skills by category or button filter
  const getFilteredSkills = () => {
    let list = skillsList;
    if (isFullPageOpen && activeFilter !== 'all') {
      list = list.filter(s => s.categoryId === activeFilter);
    } else if (selectedCategoryId && selectedCategoryId !== 'trending' && selectedCategoryId !== 'skills-portfolios' && selectedCategoryId !== 'post-ad') {
      list = list.filter(s => s.categoryId === selectedCategoryId);
    }
    if ((isFullPageOpen || selectedCategoryId === 'skills-portfolios') && directorySearch.trim()) {
      const query = directorySearch.trim().toLowerCase();
      list = list.filter(skill => [skill.name, skill.profession, skill.bio, skill.location.city, skill.location.country]
        .some(value => value.toLowerCase().includes(query)));
    }
    return [...list].sort((a, b) => {
      if (directorySort === 'rating') return b.rating - a.rating;
      if (directorySort === 'jobs') return b.completedJobs - a.completedJobs;
      if (directorySort === 'name') return a.name.localeCompare(b.name);
      return Number(b.isVerified) - Number(a.isVerified) || b.completedJobs - a.completedJobs;
    });
  };

  const filteredSkills = getFilteredSkills();
  const paginatedSkills = filteredSkills.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);
  const totalPages = Math.ceil(filteredSkills.length / ITEMS_PER_PAGE) || 1;

  const handleAddSkillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      setSuccessToast('Please sign in to create your professional profile.');
      return;
    }
    if (!newName.trim() || !newProfession.trim() || !newBio.trim() || !newPhone.trim()) return;
    try {
      await diasApi('/api/professionals', {
        method: 'POST',
        body: jsonBody({
          name: newName.trim(),
          profession: newProfession.trim(),
          categoryId: newCategory,
          bio: newBio.trim(),
          phone: newPhone.trim(),
          linkedinUrl: newLinkedin.trim() || undefined,
          avatar: newAvatar,
          projects: [{
            title: 'Portfolio sample',
            description: newBio.trim(),
            images: [newPortfolioImg],
          }],
        }),
      });
      await refreshSkills();
      setShowAddModal(false);
      setNewName('');
      setNewProfession('');
      setNewBio('');
      setNewPhone('');
      setNewLinkedin('');
      setSuccessToast('Your profile and portfolio have been submitted for Dias review. They will appear publicly after approval.');
      window.setTimeout(() => setSuccessToast(null), 6000);
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Your professional profile could not be saved.');
    }
  };

  const handleModerateSkill = async (skill: ProfessionalSkill, status: 'approved' | 'rejected', e: React.MouseEvent) => {
    e.stopPropagation();
    const adminNote = status === 'rejected' ? (window.prompt('Tell the professional what needs to be changed:') || '') : '';
    if (status === 'rejected' && !adminNote.trim()) return;
    try {
      await diasApi('/api/admin/professionals/' + skill.id, {
        method: 'PATCH',
        body: jsonBody({ status, adminNote }),
      });
      await refreshSkills();
      setSuccessToast(status === 'approved' ? 'Professional profile approved and published.' : 'Profile returned to the professional for changes.');
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Unable to update professional review status.');
    }
  };

  const handleDeletePost = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Dias admin: permanently remove this professional profile and its portfolio?')) return;
    try {
      await diasApi('/api/professionals/' + id, { method: 'DELETE' });
      setSkillsList(prev => prev.filter(skill => skill.id !== id));
      setSuccessToast('Professional profile removed.');
    } catch (error) {
      setSuccessToast(error instanceof Error ? error.message : 'Unable to remove this profile.');
    }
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
                  Skills & Portfolios Directory
                </h3>
                <span className="bg-emerald-500/20 text-emerald-300 text-[9px] font-extrabold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  {categoryName ? `${categoryName} Experts` : 'Verified Talents'}
                </span>
              </div>
              <p className="text-[11px] text-emerald-100/90 leading-tight mt-0.5">
                Tailors, car engineers, tech experts & artisans showcasing their craft for the diaspora.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsFullPageOpen(true)}
              className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold text-xs rounded-xl border border-white/20 transition-all cursor-pointer flex items-center gap-1"
            >
              <span>Explore All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setShowAddModal(true)}
              className="px-4 py-2.5 bg-[#D4AF37] hover:bg-[#c4a132] active:scale-98 text-slate-950 font-extrabold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Showcase Skill</span>
            </button>
          </div>
        </div>
      </div>

      {/* Homepage Preview (Top 3 Posts with View More footer on 3rd post) */}
      {!isSkillsCategoryActive ? (
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {filteredSkills.slice(0, 3).map((skill, index) => {
              const skillBadgeInfo = getSkillLevelBadge(skill);
              return (
                <div 
                  key={skill.id}
                  onClick={() => setSelectedProfile(skill)}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all p-4 space-y-3 flex flex-col justify-between cursor-pointer relative"
                >
                  {isAdmin && skill.status === 'pending_review' && (
                    <div className="absolute top-3 right-3 z-20 flex gap-1">
                      <button onClick={(e) => handleModerateSkill(skill, 'approved', e)} className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">Approve</button>
                      <button onClick={(e) => handleModerateSkill(skill, 'rejected', e)} className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold">Request changes</button>
                    </div>
                  )}
                  {isAdmin && skill.status !== 'pending_review' && (
                    <button
                      onClick={(e) => handleDeletePost(skill.id, e)}
                      className="absolute top-3 right-3 p-1.5 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg cursor-pointer transition-colors z-20"
                      title="Admin: Remove Post"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={skill.avatar}
                        alt={skill.name}
                        className="w-12 h-12 rounded-full object-cover border-2 border-[#FF6600] shadow-xs shrink-0"
                      />
                      <div className="min-w-0 pr-6 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-xs font-bold text-slate-900 truncate hover:text-[#FF6600] transition-colors">
                            {skill.name}
                          </h4>
                          {skill.isVerified && (
                            <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-800 text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-emerald-300 shadow-2xs shrink-0">
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>

                        {/* Dynamic Skill Level Indicator Badge */}
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className={`inline-flex items-center gap-1 text-[9px] font-extrabold px-2 py-0.5 rounded-full border shadow-2xs ${skillBadgeInfo.bgClass} ${skillBadgeInfo.colorClass} ${skillBadgeInfo.borderClass}`}>
                            <Award className="w-2.5 h-2.5 shrink-0" />
                            <span>{skillBadgeInfo.badgeTitle}</span>
                          </span>
                          <span className="text-[9px] font-semibold text-slate-500">
                            {skillBadgeInfo.levelName.split('(')[0].trim()}
                          </span>
                        </div>

                        <p className="text-[11px] font-bold text-[#0A3D2E] truncate mt-0.5">{skill.profession}</p>
                        <span className="text-[10px] text-slate-500">{skill.location.city} ({skill.location.flag})</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {skill.bio}
                    </p>

                    <div className="aspect-video rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                      <img src={skill.portfolioImages[0]} alt="Portfolio" className="w-full h-full object-cover" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-1">
                      <span className="text-amber-500 font-bold flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {skill.rating}
                      </span>
                      <span className="text-slate-400 text-[11px]">({skill.completedJobs} reviews)</span>
                    </div>
                    <span className="text-[#FF6600] font-bold">View Profile →</span>
                  </div>

                  {/* Footer on 3rd post or section footer: View More */}
                  {index === 2 && (
                    <div 
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsFullPageOpen(true);
                      }}
                      className="col-span-full mt-2 p-3 bg-orange-50 hover:bg-orange-100 text-[#FF6600] font-extrabold rounded-xl border border-orange-200 text-center cursor-pointer transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <span>View More Skills & Portfolios Directory</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {filteredSkills.length < 3 && (
            <div 
              onClick={() => setIsFullPageOpen(true)}
              className="p-3.5 bg-orange-50 hover:bg-orange-100 text-[#FF6600] font-extrabold rounded-xl border border-orange-200 text-center cursor-pointer transition-colors flex items-center justify-center gap-1.5 shadow-xs"
            >
              <span>View More Skills & Portfolios Directory</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          )}
        </div>
      ) : (
        /* FULL SPECIAL CATEGORY PAGE */
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 shadow-sm animate-in fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Skills & Portfolios Special Category Page</h2>
              <p className="text-xs text-slate-500">Explore and hire verified diaspora professionals across all trades</p>
            </div>
            <button
              onClick={() => setIsFullPageOpen(false)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
            >
              Back to Home
            </button>
          </div>

          {/* Button Filters at Top */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'all', label: 'All Skills' },
              { id: 'fashion', label: 'Tailors & Fashion' },
              { id: 'vehicles', label: 'Auto Mechanics' },
              { id: 'electronics', label: 'Tech & Software' },
              { id: 'home', label: 'Interior & Decor' },
              { id: 'services', label: 'Legal & Services' },
            ].map(filter => (
              <button
                key={filter.id}
                onClick={() => {
                  setActiveFilter(filter.id);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                  activeFilter === filter.id
                    ? 'bg-[#FF6600] text-white border-[#FF6600] shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_190px] gap-2">
            <div className="relative">
              <Filter className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input type="search" value={directorySearch}
                onChange={(e) => { setDirectorySearch(e.target.value); setCurrentPage(1); }}
                placeholder="Search professionals, skills or locations"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-orange-200 focus:border-orange-400" />
            </div>
            <select value={directorySort}
              onChange={(e) => { setDirectorySort(e.target.value as typeof directorySort); setCurrentPage(1); }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
              aria-label="Sort professionals">
              <option value="recommended">Recommended</option>
              <option value="rating">Highest rated</option>
              <option value="jobs">Most completed jobs</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>{filteredSkills.length} professional{filteredSkills.length === 1 ? '' : 's'} found</span>
            {directorySearch && <button onClick={() => { setDirectorySearch(''); setCurrentPage(1); }} className="font-bold text-[#FF6600]">Clear search</button>}
          </div>

          {isLoadingSkills && <div className="py-8 text-center text-xs font-semibold text-slate-500">Loading Dias professionals…</div>}
          {!isLoadingSkills && filteredSkills.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
              <Briefcase className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <h3 className="text-sm font-extrabold text-slate-800">No approved professionals yet</h3>
              <p className="text-xs text-slate-500 mt-1">Be among the first to create a profile. Dias reviews every submission before it appears publicly.</p>
            </div>
          )}

          {/* Grid of 10 items per page */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
            {paginatedSkills.map((skill) => {
              const skillBadgeInfo = getSkillLevelBadge(skill);
              return (
                <div 
                  key={skill.id}
                  onClick={() => setSelectedProfile(skill)}
                  className="bg-slate-50/80 rounded-2xl border border-slate-200 p-4 space-y-3 flex flex-col justify-between hover:border-orange-300 transition-all cursor-pointer relative"
                >
                  {isAdmin && skill.status === 'pending_review' && (
                    <div className="absolute top-3 right-3 z-20 flex gap-1">
                      <button onClick={(e) => handleModerateSkill(skill, 'approved', e)} className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold">Approve</button>
                      <button onClick={(e) => handleModerateSkill(skill, 'rejected', e)} className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold">Request changes</button>
                    </div>
                  )}
                  {isAdmin && skill.status !== 'pending_review' && (
                    <button onClick={(e) => handleDeletePost(skill.id, e)}
                      className="absolute top-3 right-3 p-1.5 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg cursor-pointer transition-colors z-20"
                      title="Admin: Remove Post">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <div className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={skill.avatar}
                        alt={skill.name}
                        className="w-12 h-12 rounded-full object-cover border-2 border-[#FF6600] shadow-xs shrink-0"
                      />
                      <div className="min-w-0 pr-6 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-xs font-bold text-slate-900 truncate hover:text-[#FF6600] transition-colors">
                            {skill.name}
                          </h4>
                          {skill.isVerified && (
                            <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-800 text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-emerald-300 shadow-2xs shrink-0">
                              <ShieldCheck className="w-3 h-3 text-emerald-600" />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>

                        {/* Dynamic Skill Level Indicator Badge */}
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className={`inline-flex items-center gap-1 text-[9px] font-extrabold px-2 py-0.5 rounded-full border shadow-2xs ${skillBadgeInfo.bgClass} ${skillBadgeInfo.colorClass} ${skillBadgeInfo.borderClass}`}>
                            <Award className="w-2.5 h-2.5 shrink-0" />
                            <span>{skillBadgeInfo.badgeTitle}</span>
                          </span>
                          <span className="text-[9px] font-semibold text-slate-500">
                            {skillBadgeInfo.levelName}
                          </span>
                        </div>

                        <p className="text-[11px] font-bold text-[#0A3D2E] truncate mt-0.5">{skill.profession}</p>
                        <span className="text-[10px] text-slate-500">{skill.location.city}, {skill.location.country} ({skill.location.flag})</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {skill.bio}
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      {skill.portfolioImages.map((imgUrl, i) => (
                        <div key={i} className="aspect-4/3 rounded-xl overflow-hidden bg-white border border-slate-200">
                          <img src={imgUrl} alt="Portfolio work" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 text-xs">
                    <div className="flex items-center gap-1">
                      <span className="text-amber-500 font-bold flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {skill.rating}
                      </span>
                      <span className="text-slate-400 text-[11px]">({skill.completedJobs} client reviews)</span>
                    </div>
                    <span className="text-[#FF6600] font-bold">View Full Profile →</span>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredSkills.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center">
              <Briefcase className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <h3 className="text-sm font-extrabold text-slate-800">No professionals found</h3>
              <p className="text-xs text-slate-500 mt-1">Try another search term or choose a different skill category.</p>
            </div>
          )}

          {/* Pagination Controls (10 posts per page) */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4 border-t border-slate-100 text-xs">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1.5 bg-slate-100 disabled:opacity-50 text-slate-700 font-bold rounded-lg cursor-pointer"
              >
                Previous
              </button>
              <span className="font-semibold text-slate-600">
                Page {currentPage} of {totalPages} ({filteredSkills.length} total)
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1.5 bg-slate-100 disabled:opacity-50 text-slate-700 font-bold rounded-lg cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </div>
      )}

      {/* CLICKABLE USER PROFILE DETAIL MODAL */}
      {selectedProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div 
            className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 bg-[#0A3D2E] text-white">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="text-sm font-bold">Professional Profile & Portfolio</h3>
              </div>
              <button
                onClick={() => setSelectedProfile(null)}
                className="p-1.5 text-slate-300 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(() => {
              const modalBadge = getSkillLevelBadge(selectedProfile);
              return (
                <div className="p-5 overflow-y-auto space-y-4 text-xs">
                  <div className="flex items-center gap-4">
                    <img
                      src={selectedProfile.avatar}
                      alt={selectedProfile.name}
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#FF6600] shadow-sm shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-slate-900">
                          {selectedProfile.name}
                        </h3>
                        {selectedProfile.isVerified && (
                          <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-300 shadow-2xs">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                            <span>Verified Professional</span>
                          </span>
                        )}
                      </div>

                      {/* Prominent Dynamic Skill Level Badge */}
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <span className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border shadow-2xs ${modalBadge.bgClass} ${modalBadge.colorClass} ${modalBadge.borderClass}`}>
                          <Award className="w-3.5 h-3.5 shrink-0" />
                          <span>{modalBadge.badgeTitle}</span>
                        </span>
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          {modalBadge.levelName}
                        </span>
                      </div>

                      <p className="text-xs font-extrabold text-[#0A3D2E] mt-1">{selectedProfile.profession}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {selectedProfile.location.city}, {selectedProfile.location.country} ({selectedProfile.location.flag}) · {selectedProfile.yearsExperience}
                      </p>
                    </div>
                  </div>

                  {/* Dedicated Skill Level & Review Accreditation Card */}
                  <div className={`p-3.5 rounded-xl border ${modalBadge.borderClass} ${modalBadge.bgClass} space-y-2.5 shadow-2xs`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Crown className="w-4 h-4 text-amber-600 shrink-0" />
                        <span className="font-extrabold text-slate-900 text-xs">Skill Level Accreditation: {modalBadge.badgeTitle}</span>
                      </div>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 bg-white/90 rounded-full border border-slate-200 text-slate-700 shadow-2xs">
                        {selectedProfile.isVerified ? `Level ${modalBadge.levelNumber} · Verified` : 'Awaiting Dias review'}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-700 leading-snug font-medium">
                      {modalBadge.reviewSummary}
                    </p>

                    {/* Review stats breakdown */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div className="bg-white/90 p-2 rounded-lg border border-slate-200/90 text-center shadow-2xs">
                        <div className="text-[10px] text-slate-500 font-bold">Completed Jobs</div>
                        <div className="text-xs font-black text-amber-600 flex items-center justify-center gap-0.5 mt-0.5">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          <span>{selectedProfile.rating} / 5.0</span>
                        </div>
                      </div>
                      <div className="bg-white/90 p-2 rounded-lg border border-slate-200/90 text-center shadow-2xs">
                        <div className="text-[10px] text-slate-500 font-bold">Completed Jobs</div>
                        <div className="text-xs font-black text-slate-900 mt-0.5">
                          {selectedProfile.completedJobs}+ orders
                        </div>
                      </div>
                      <div className="bg-white/90 p-2 rounded-lg border border-slate-200/90 text-center shadow-2xs">
                        <div className="text-[10px] text-slate-500 font-bold">Trust Rating</div>
                        <div className="text-xs font-black text-emerald-700 mt-0.5 flex items-center justify-center gap-0.5">
                          <Zap className="w-3 h-3 fill-emerald-600 text-emerald-600" />
                          <span>{selectedProfile.isVerified ? 'Verified' : 'Pending'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                <h4 className="font-bold text-slate-900">About the Professional</h4>
                <p className="text-slate-700 leading-relaxed text-xs">{selectedProfile.bio}</p>
                
                {selectedProfile.linkedinUrl && (
                  <div className="pt-2">
                    <a
                      href={selectedProfile.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View LinkedIn Professional Profile</span>
                    </a>
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-2">Portfolio Showcase</h4>
                <div className="grid grid-cols-2 gap-2.5">
                  {selectedProfile.portfolioImages.map((img, i) => (
                    <div key={i} className="aspect-4/3 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                      <img src={img} alt="Portfolio" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <a
                  href={`https://wa.me/${selectedProfile.whatsapp}?text=Hello%20${encodeURIComponent(selectedProfile.name)},%20I%20found%20your%20profile%20on%20Diaspora%20Mall.`}
                  target="_blank"
                  rel="noreferrer"
                  className="py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 fill-white" />
                  <span>WhatsApp Chat</span>
                </a>

                <a
                  href={`tel:${selectedProfile.phone}`}
                  className="py-3 px-4 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call {selectedProfile.phone}</span>
                </a>
              </div>
            </div>
          );
        })()}
          </div>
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
                  <p className="text-[10px] text-slate-500">Reach diaspora clients & add LinkedIn profile</p>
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

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Profession / Skill Title *</label>
                  <input
                    type="text"
                    value={newProfession}
                    onChange={(e) => setNewProfession(e.target.value)}
                    placeholder="e.g. Tailor & Suit Maker"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  >
                    <option value="fashion">Fashion & Tailoring</option>
                    <option value="vehicles">Vehicles & Mechanics</option>
                    <option value="electronics">Tech & Software</option>
                    <option value="home">Home & Interior</option>
                    <option value="services">Legal & Services</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Portfolio Bio Description *</label>
                <textarea
                  rows={2}
                  value={newBio}
                  onChange={(e) => setNewBio(e.target.value)}
                  placeholder="Describe your craftsmanship and services..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">LinkedIn Page URL (Optional)</label>
                <input
                  type="url"
                  value={newLinkedin}
                  onChange={(e) => setNewLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/yourprofile"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone / WhatsApp *</label>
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
                  <label className="block font-bold text-slate-700 mb-1">Sample Work Image URL *</label>
                  <input
                    type="url"
                    value={newPortfolioImg}
                    onChange={(e) => setNewPortfolioImg(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                    required
                  />
                </div>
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
