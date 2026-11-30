// Pan-African language support (English, Français, Kiswahili, العربية)
// Mirrors the web app's utils/i18n.ts for the native Android build.

class AppLang {
  final String code;
  final String label;
  final String flag;
  const AppLang(this.code, this.label, this.flag);
}

const List<AppLang> kSupportedLanguages = [
  AppLang('en', 'English', '🇬🇧'),
  AppLang('fr', 'Français', '🇫🇷'),
  AppLang('sw', 'Kiswahili', '🇰🇪'),
  AppLang('ar', 'العربية', '🇸🇦'),
];

String detectDeviceLanguage(String deviceCode) {
  final c = deviceCode.toLowerCase();
  if (c.startsWith('fr')) return 'fr';
  if (c.startsWith('sw')) return 'sw';
  if (c.startsWith('ar')) return 'ar';
  return 'en';
}

class AppStrings {
  static const Map<String, Map<String, String>> _data = {
    'en': {
      'home': 'Home',
      'saved': 'Saved',
      'sell': 'SELL',
      'messages': 'Messages',
      'profile': 'Profile',
      'search': 'I am looking for...',
      'niche': 'Niche Intelligence',
      'howToSell': 'How to sell',
      'applyJob': 'Apply',
      'howToBuy': 'How to buy',
      'skills': 'Skills & Portfolios',
      'escrow': 'Hub Escrow',
      'plans': 'Seller Plans',
      'frontPage': 'Front Page Showcase',
      'paidOnly': 'Paid Only',
      'adsSuffix': 'Ads',
      'noAds': 'No ads found in this category.',
      'showAll': 'Show all ads',
      'changeRegion': 'Change Region / City',
      'postNewAd': 'Post New Ad with Photos',
      'savedAds': 'Saved Ads',
      'trustPolicy': 'Trust & Inspection Hub Policy',
      'langTitle': 'Pan-African Language Settings',
      'langSub': 'Choose your preferred locale to serve the diaspora community:',
      'sort': 'Sort',
      'recommended': 'Recommended',
      'priceLow': 'Price: Low to High',
      'priceHigh': 'Price: High to Low',
      'price': 'Price',
    },
    'fr': {
      'home': 'Accueil',
      'saved': 'Favoris',
      'sell': 'VENDRE',
      'messages': 'Messages',
      'profile': 'Profil',
      'search': 'Je recherche...',
      'niche': 'Intelligence de niche',
      'howToSell': 'Comment vendre',
      'applyJob': 'Postuler',
      'howToBuy': 'Comment acheter',
      'skills': 'Talents & Portfolios',
      'escrow': 'Séquestre Hub',
      'plans': 'Offres vendeur',
      'frontPage': 'Vitrine de la page d\'accueil',
      'paidOnly': 'Payant',
      'adsSuffix': 'Annonces',
      'noAds': 'Aucune annonce trouvée dans cette catégorie.',
      'showAll': 'Afficher toutes les annonces',
      'changeRegion': 'Changer de région / ville',
      'postNewAd': 'Publier avec photos',
      'savedAds': 'Annonces enregistrées',
      'trustPolicy': 'Politique de confiance & Hub',
      'langTitle': 'Langues panafricaines',
      'langSub': 'Choisissez votre langue pour servir la diaspora :',
      'sort': 'Trier',
      'recommended': 'Recommandé',
      'priceLow': 'Prix : croissant',
      'priceHigh': 'Prix : décroissant',
      'price': 'Prix',
    },
    'sw': {
      'home': 'Nyumbani',
      'saved': 'Zilizohifadhiwa',
      'sell': 'UZA',
      'messages': 'Ujumbe',
      'profile': 'Wasifu',
      'search': 'Ninatafuta...',
      'niche': 'Ujuzi wa Soko',
      'howToSell': 'Jinsi ya kuuza',
      'applyJob': 'Omba kazi',
      'howToBuy': 'Jinsi ya kununua',
      'skills': 'Ujuzi & Portfolio',
      'escrow': 'Escrow ya Hub',
      'plans': 'Mipango ya Muuzaji',
      'frontPage': 'Maonyesho ya Ukurasa wa Mbele',
      'paidOnly': 'Yanayolipiwa',
      'adsSuffix': 'Matangazo',
      'noAds': 'Hakuna matangazo yaliyopatikana katika kategoria hii.',
      'showAll': 'Onyesha matangazo yote',
      'changeRegion': 'Badilisha Eneo / Jiji',
      'postNewAd': 'Weka Tangazo Jipya na Picha',
      'savedAds': 'Matangazo yaliyohifadhiwa',
      'trustPolicy': 'Sera ya Ukaguzi na Usalama',
      'langTitle': 'Mipangilio ya Lugha za Afrika',
      'langSub': 'Chagua lugha unayopendelea kuhudumia diaspora:',
      'sort': 'Panga',
      'recommended': 'Yanayopendekezwa',
      'priceLow': 'Bei: Chini hadi Juu',
      'priceHigh': 'Bei: Juu hadi Chini',
      'price': 'Bei',
    },
    'ar': {
      'home': 'الرئيسية',
      'saved': 'المحفوظات',
      'sell': 'بيع',
      'messages': 'الرسائل',
      'profile': 'الملف',
      'search': 'أبحث عن...',
      'niche': 'ذكاء السوق',
      'howToSell': 'كيف تبيع',
      'applyJob': 'قدّم',
      'howToBuy': 'كيف تشتري',
      'skills': 'المهارات والأعمال',
      'escrow': 'ضمان المركز',
      'plans': 'خطط البائع',
      'frontPage': 'واجهة الصفحة الرئيسية',
      'paidOnly': 'مدفوع فقط',
      'adsSuffix': 'إعلانات',
      'noAds': 'لا توجد إعلانات في هذا القسم.',
      'showAll': 'عرض كل الإعلانات',
      'changeRegion': 'تغيير المنطقة / المدينة',
      'postNewAd': 'نشر إعلان جديد بالصور',
      'savedAds': 'الإعلانات المحفوظة',
      'trustPolicy': 'سياسة الثقة والفحص في المركز',
      'langTitle': 'إعدادات اللغات الأفريقية',
      'langSub': 'اختر لغتك المفضلة لخدمة الجالية:',
      'sort': 'ترتيب',
      'recommended': 'موصى به',
      'priceLow': 'السعر: من الأقل',
      'priceHigh': 'السعر: من الأعلى',
      'price': 'السعر',
    },
  };

  static String of(String lang, String key) {
    return _data[lang]?[key] ?? _data['en']![key] ?? key;
  }
}
