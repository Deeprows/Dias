export type LanguageCode = 'en' | 'fr' | 'sw' | 'ar';

export interface Translations {
  searchPlaceholder: string;
  trendingAds: string;
  savedAds: string;
  messages: string;
  profile: string;
  postAd: string;
  chatWhatsApp: string;
  showContact: string;
  safetyTips: string;
  verifiedId: string;
  hubInspected: string;
  youMayAlsoLike: string;
  negotiable: string;
  marketPrice: string;
  nicheIntelligence: string;
  howToSell: string;
  applyForJob: string;
  howToBuy: string;
  refresh: string;
  pullToRefresh: string;
  releaseToRefresh: string;
  updating: string;
  reportSeller: string;
  reportSellerTitle: string;
  reportReasons: string[];
  submitReport: string;
  reportSuccess: string;
  cancel: string;
  chatWithSeller: string;
  typeMessage: string;
  startChat: string;
  specifications: string;
  description: string;
  shareAd: string;
  copyLink: string;
  copiedLink: string;
  mobileShareSheet: string;
  shareWhatsApp: string;
  noAdsFound: string;
  showAllAds: string;
  activeAccount: string;
  changeRegion: string;
  postNewAd: string;
  trustInspectionPolicy: string;
  upgradeProfile: string;
  profileImage: string;
  validIdSubmission: string;
  verifiedPhone: string;
  addressHiddenNotice: string;
  mapTrackerAuth: string;
  saveProfile: string;
  profileUpdated: string;
}

const translations: Record<LanguageCode, Translations> = {
  en: {
    searchPlaceholder: 'I am looking for...',
    trendingAds: 'Trending ads',
    savedAds: 'Saved Ads',
    messages: 'Messages',
    profile: 'Profile',
    postAd: 'Post ad',
    chatWhatsApp: 'Chat on WhatsApp',
    showContact: 'Show contact',
    safetyTips: 'Safety Tips',
    verifiedId: 'Verified ID',
    hubInspected: 'Hub Inspected',
    youMayAlsoLike: 'You may also like',
    negotiable: 'Negotiable',
    marketPrice: 'Market price',
    nicheIntelligence: 'Niche Intelligence',
    howToSell: 'How to sell',
    applyForJob: 'Apply for job',
    howToBuy: 'How to buy',
    refresh: 'Refresh',
    pullToRefresh: 'Pull down to refresh',
    releaseToRefresh: 'Release to refresh',
    updating: 'Updating...',
    reportSeller: 'Report seller / ad',
    reportSellerTitle: 'Report Ad or Seller',
    reportReasons: [
      'Scam or fraudulent payment request',
      'Fake photos or misleading description',
      'Item already sold or unavailable',
      'Inappropriate content or harassment',
      'Incorrect price / Bait and switch'
    ],
    submitReport: 'Submit Report',
    reportSuccess: 'Report submitted. Trust & Safety team is reviewing.',
    cancel: 'Cancel',
    chatWithSeller: 'Chat with the seller',
    typeMessage: 'Type a message',
    startChat: 'Start chat',
    specifications: 'Specifications',
    description: 'Description',
    shareAd: 'Share this Ad',
    copyLink: 'Copy Link',
    copiedLink: 'Copied Link!',
    mobileShareSheet: 'Mobile Share Sheet',
    shareWhatsApp: 'Share via WhatsApp',
    noAdsFound: 'No ads found in this category.',
    showAllAds: 'Show all ads',
    activeAccount: 'Active Verified Account',
    changeRegion: 'Change Region / City',
    postNewAd: 'Post New Ad with Photos',
    trustInspectionPolicy: 'Trust & Inspection Hub Policy',
    upgradeProfile: 'Upgrade Profile & Verify Identity',
    profileImage: 'Profile Photo URL',
    validIdSubmission: 'Valid Means of ID (National ID / Passport)',
    verifiedPhone: 'Verified Phone Number (+234 / +254 / +33)',
    addressHiddenNotice: 'Physical Address (Hidden to General Public - Secured by Diaspora Mall)',
    mapTrackerAuth: 'Live GPS Map Tracker Authentication',
    saveProfile: 'Save & Verify Profile',
    profileUpdated: 'Profile successfully updated and identity verified!',
  },
  fr: {
    searchPlaceholder: 'Je recherche...',
    trendingAds: 'Annonces tendances',
    savedAds: 'Annonces enregistrées',
    messages: 'Messages',
    profile: 'Profil',
    postAd: 'Publier',
    chatWhatsApp: 'Discuter sur WhatsApp',
    showContact: 'Afficher le contact',
    safetyTips: 'Conseils de sécurité',
    verifiedId: 'ID Vérifié',
    hubInspected: 'Inspecté au Hub',
    youMayAlsoLike: 'Vous aimerez aussi',
    negotiable: 'Négociable',
    marketPrice: 'Prix du marché',
    nicheIntelligence: 'Intelligence de niche',
    howToSell: 'Comment vendre',
    applyForJob: 'Postuler à un emploi',
    howToBuy: 'Comment acheter',
    refresh: 'Actualiser',
    pullToRefresh: 'Tirer pour actualiser',
    releaseToRefresh: 'Relâcher pour actualiser',
    updating: 'Mise à jour...',
    reportSeller: 'Signaler le vendeur / annonce',
    reportSellerTitle: 'Signaler l\'annonce ou le vendeur',
    reportReasons: [
      'Arnaque ou demande de paiement frauduleuse',
      'Faux photos ou description trompeuse',
      'Article déjà vendu ou indisponible',
      'Contenu inapproprié ou harcèlement',
      'Prix incorrect'
    ],
    submitReport: 'Soumettre le rapport',
    reportSuccess: 'Rapport soumis. L\'équipe de sécurité examine.',
    cancel: 'Annuler',
    chatWithSeller: 'Discuter avec le vendeur',
    typeMessage: 'Écrire un message',
    startChat: 'Commencer la discussion',
    specifications: 'Spécifications',
    description: 'Description',
    shareAd: 'Partager cette annonce',
    copyLink: 'Copier le lien',
    copiedLink: 'Lien copié !',
    mobileShareSheet: 'Feuille de partage mobile',
    shareWhatsApp: 'Partager via WhatsApp',
    noAdsFound: 'Aucune annonce trouvée dans cette catégorie.',
    showAllAds: 'Afficher toutes les annonces',
    activeAccount: 'Compte vérifié actif',
    changeRegion: 'Changer de région / ville',
    postNewAd: 'Publier avec photos',
    trustInspectionPolicy: 'Politique de confiance & Hub',
    upgradeProfile: 'Mettre à niveau le profil & Vérifier l\'identité',
    profileImage: 'URL de la photo de profil',
    validIdSubmission: 'Pièce d\'identité valide (CNI / Passeport)',
    verifiedPhone: 'Numéro de téléphone vérifié',
    addressHiddenNotice: 'Adresse physique (Masquée au public - Sécurisée)',
    mapTrackerAuth: 'Authentification GPS Live Map',
    saveProfile: 'Enregistrer & Vérifier le profil',
    profileUpdated: 'Profil mis à jour et identité vérifiée !',
  },
  sw: {
    searchPlaceholder: 'Ninatafuta...',
    trendingAds: 'Matangazo maarufu',
    savedAds: 'Matangazo yaliyohifadhiwa',
    messages: 'Ujumbe',
    profile: 'Wasifu',
    postAd: 'Weka tangazo',
    chatWhatsApp: 'Ongea kupitia WhatsApp',
    showContact: 'Onyesha nambari',
    safetyTips: 'Vidokezo vya Usalama',
    verifiedId: 'Kitambulisho Kilichothibitishwa',
    hubInspected: 'Imekaguliwa Hub',
    youMayAlsoLike: 'Unaweza pia kupenda',
    negotiable: 'Inajadiliwa',
    marketPrice: 'Bei ya soko',
    nicheIntelligence: 'Ujuzi wa Soko',
    howToSell: 'Jinsi ya kuuza',
    applyForJob: 'Omba kazi',
    howToBuy: 'Jinsi ya kununua',
    refresh: 'Sasisha',
    pullToRefresh: 'Vuta chini kusasisha',
    releaseToRefresh: 'Achilia kusasisha',
    updating: 'Inasasisha...',
    reportSeller: 'Ripoti muuzaji / tangazo',
    reportSellerTitle: 'Ripoti Tangazo au Muuzaji',
    reportReasons: [
      'Utapeli au ombi la malipo ya udanganyifu',
      'Picha za uongo au maelezo ya kupotosha',
      'Bidhaa imeshauzwa au haipatikani',
      'Maudhui yasiyofaa au unyanyasaji',
      'Bei isiyo sahihi'
    ],
    submitReport: 'Wasilisha Ripoti',
    reportSuccess: 'Ripoti imewasilishwa. Timu ya usalama inakagua.',
    cancel: 'Ghairi',
    chatWithSeller: 'Ongea na muuzaji',
    typeMessage: 'Andika ujumbe',
    startChat: 'Anza mazungumzo',
    specifications: 'Vipimo',
    description: 'Maelezo',
    shareAd: 'Shiriki tangazo hili',
    copyLink: 'Nakili Kiungo',
    copiedLink: 'Kiunganishi kimenakiliwa!',
    mobileShareSheet: 'Karatasi ya Kushiriki ya Simu',
    shareWhatsApp: 'Shiriki kupitia WhatsApp',
    noAdsFound: 'Hakuna matangazo yaliyopatikana katika kategoria hii.',
    showAllAds: 'Onyesha matangazo yote',
    activeAccount: 'Akaunti Iliyothibitishwa',
    changeRegion: 'Badilisha Eneo / Jiji',
    postNewAd: 'Weka Tangazo Jipya na Picha',
    trustInspectionPolicy: 'Sera ya Ukaguzi na Usalama',
    upgradeProfile: 'Boresha Wasifu & Thibitisha Kitambulisho',
    profileImage: 'URL ya Picha ya Wasifu',
    validIdSubmission: 'Kitambulisho Halali (NIDA / Pasipoti)',
    verifiedPhone: 'Namba ya Simu Iliyothibitishwa',
    addressHiddenNotice: 'Anwani ya Kimwili (Imefichwa kwa Umma - Imelindwa)',
    mapTrackerAuth: 'Uthibitishaji wa GPS Map Tracker',
    saveProfile: 'Hifadhi & Thibitisha Wasifu',
    profileUpdated: 'Wasifu umesasishwa na kitambulisho kimethibitishwa!',
  },
  ar: {
    searchPlaceholder: 'أبحث عن...',
    trendingAds: 'الإعلانات الرائجة',
    savedAds: 'الإعلانات المحفوظة',
    messages: 'الرسائل',
    profile: 'الملف الشخصي',
    postAd: 'أضف إعلان',
    chatWhatsApp: 'تواصل عبر واتساب',
    showContact: 'إظهار الرقم',
    safetyTips: 'نصائح الأمان',
    verifiedId: 'هوية موثقة',
    hubInspected: 'مفحوص في المركز',
    youMayAlsoLike: 'قد يعجبك أيضاً',
    negotiable: 'قابل للتفاوض',
    marketPrice: 'سعر السوق',
    nicheIntelligence: 'ذكاء السوق',
    howToSell: 'كيف تبيع',
    applyForJob: 'قدم على وظيفة',
    howToBuy: 'كيف تشتري',
    refresh: 'تحديث',
    pullToRefresh: 'اسحب للأسفل للتحديث',
    releaseToRefresh: 'اترك للتحديث',
    updating: 'جاري التحديث...',
    reportSeller: 'إبلاغ عن البائع / الإعلان',
    reportSellerTitle: 'إبلاغ عن الإعلان أو البائع',
    reportReasons: [
      'عملية نصب أو طلب دفع احتيالي',
      'صور مزيفة أو وصف مضلل',
      'السلعة تم بيعها أو غير متوفرة',
      'محتوى غير لائق أو إزعاج',
      'سعر غير صحيح'
    ],
    submitReport: 'إرسال البلاغ',
    reportSuccess: 'تم إرسال البلاغ. فريق الأمان يقوم بالمراجعة.',
    cancel: 'إلغاء',
    chatWithSeller: 'تواصل مع البائع',
    typeMessage: 'اكتب رسالة',
    startChat: 'ابدأ المحادثة',
    specifications: 'المواصفات',
    description: 'الوصف',
    shareAd: 'مشاركة هذا الإعلان',
    copyLink: 'نسخ الرابط',
    copiedLink: 'تم نسخ الرابط!',
    mobileShareSheet: 'ورقة المشاركة المحمولة',
    shareWhatsApp: 'مشاركة عبر واتساب',
    noAdsFound: 'لا توجد إعلانات في هذا القسم.',
    showAllAds: 'عرض كل الإعلانات',
    activeAccount: 'حساب موثق نشط',
    changeRegion: 'تغيير المنطقة / المدينة',
    postNewAd: 'نشر إعلان جديد بالصور',
    trustInspectionPolicy: 'سياسة الثقة والفحص في المركز',
    upgradeProfile: 'ترقية الملف الشخصي والتحقق من الهوية',
    profileImage: 'رابط صورة الملف الشخصي',
    validIdSubmission: 'إثبات هوية ساري (هوية وطنية / جواز سفر)',
    verifiedPhone: 'رقم هاتف موثق',
    addressHiddenNotice: 'العنوان الفعلي (مخفي عن العامة - محمي بواسطة داياسبورا مول)',
    mapTrackerAuth: 'مصادقة تعقب خريطة الموقع GPS',
    saveProfile: 'حفظ والتحقق من الملف الشخصي',
    profileUpdated: 'تم تحديث الملف الشخصي والتحقق من الهوية بنجاح!',
  },
};

export function detectBrowserLanguage(): LanguageCode {
  if (typeof navigator === 'undefined') return 'en';
  const browserLang = (navigator.language || (navigator as any).userLanguage || 'en').toLowerCase();
  if (browserLang.startsWith('fr')) return 'fr';
  if (browserLang.startsWith('sw')) return 'sw';
  if (browserLang.startsWith('ar')) return 'ar';
  return 'en';
}

export function getTranslations(lang: LanguageCode): Translations {
  return translations[lang] || translations.en;
}
