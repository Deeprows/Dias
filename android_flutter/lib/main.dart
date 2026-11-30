import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'home_widgets.dart';
import 'i18n.dart';
import 'profile_widgets.dart';

const Color kBrandOrange = Color(0xFFFF6600);
const Color kBrandOrangeDark = Color(0xFFE85A00);
const Color kPageBackground = Color(0xFFF6F3EF);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Portrait-only keeps the layout stable (no re-flow / shifting on rotate).
  await SystemChrome.setPreferredOrientations(const [
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: kBrandOrange,
      statusBarIconBrightness: Brightness.light,
      statusBarBrightness: Brightness.dark,
      systemNavigationBarColor: Colors.white,
      systemNavigationBarIconBrightness: Brightness.dark,
      systemNavigationBarDividerColor: Colors.transparent,
    ),
  );

  // A rendering error should never paint a red/grey crash screen over the app.
  ErrorWidget.builder = (FlutterErrorDetails details) => const SizedBox.shrink();

  runApp(const DiasporaMallApp());
}

/// Native Android scroll feel: clamped edges, no stretchy/glow overscroll.
class _AppScrollBehavior extends MaterialScrollBehavior {
  const _AppScrollBehavior();

  @override
  ScrollPhysics getScrollPhysics(BuildContext context) => const ClampingScrollPhysics();

  @override
  Widget buildOverscrollIndicator(BuildContext context, Widget child, ScrollableDetails details) => child;
}

class DiasporaMallApp extends StatelessWidget {
  const DiasporaMallApp({super.key});

  @override
  Widget build(BuildContext context) {
    final scheme = ColorScheme.fromSeed(
      seedColor: kBrandOrange,
      primary: kBrandOrange,
      surface: Colors.white,
    );
    return MaterialApp(
      title: 'Diaspora Mall',
      debugShowCheckedModeBanner: false,
      scrollBehavior: const _AppScrollBehavior(),
      // Clamp system font scaling so big accessibility fonts never break the layout.
      builder: (context, child) {
        final mq = MediaQuery.of(context);
        return MediaQuery(
          data: mq.copyWith(
            textScaler: mq.textScaler.clamp(minScaleFactor: 0.9, maxScaleFactor: 1.15),
          ),
          child: child ?? const SizedBox.shrink(),
        );
      },
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: scheme,
        scaffoldBackgroundColor: kPageBackground,
        splashFactory: InkRipple.splashFactory,
        visualDensity: VisualDensity.standard,
        pageTransitionsTheme: const PageTransitionsTheme(
          builders: {
            TargetPlatform.android: ZoomPageTransitionsBuilder(),
          },
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: kBrandOrange,
          foregroundColor: Colors.white,
          elevation: 0,
          scrolledUnderElevation: 0,
          centerTitle: false,
        ),
        navigationBarTheme: NavigationBarThemeData(
          backgroundColor: Colors.white,
          surfaceTintColor: Colors.transparent,
          shadowColor: Colors.black,
          elevation: 12,
          height: 66,
          indicatorColor: kBrandOrange.withOpacity(0.12),
          labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
          iconTheme: WidgetStateProperty.resolveWith((states) => IconThemeData(
                size: 24,
                color: states.contains(WidgetState.selected) ? kBrandOrange : const Color(0xFF6B7280),
              )),
          labelTextStyle: WidgetStateProperty.resolveWith((states) => TextStyle(
                fontSize: 11,
                fontWeight: states.contains(WidgetState.selected) ? FontWeight.w800 : FontWeight.w600,
                color: states.contains(WidgetState.selected) ? kBrandOrange : const Color(0xFF6B7280),
              )),
        ),
        snackBarTheme: SnackBarThemeData(
          behavior: SnackBarBehavior.floating,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
        dialogTheme: DialogTheme(
          backgroundColor: Colors.white,
          surfaceTintColor: Colors.transparent,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        ),
        bottomSheetTheme: const BottomSheetThemeData(
          backgroundColor: Colors.white,
          surfaceTintColor: Colors.transparent,
          showDragHandle: true,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
          ),
        ),
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            backgroundColor: kBrandOrange,
            foregroundColor: Colors.white,
            elevation: 0,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
          ),
        ),
      ),
      home: const MainHomeScreen(),
    );
  }
}

class MainHomeScreen extends StatefulWidget {
  const MainHomeScreen({super.key});

  @override
  State<MainHomeScreen> createState() => _MainHomeScreenState();
}

class _MainHomeScreenState extends State<MainHomeScreen> {
  int _currentIndex = 0;
  String _selectedCity = 'Lagos 🇳🇬';
  String _searchQuery = '';
  String _selectedCategory = 'All';
  RangeValues _priceRange = const RangeValues(0, 70000000);
  bool _showPriceFilter = false;
  final Set<String> _savedProductIds = {'1', '3'};
  bool _isAdmin = true;

  // Authentication State
  bool _isLoggedIn = false;
  Map<String, dynamic> _currentUser = {
    'name': 'Guest User',
    'email': 'guest@diasporamall.com',
    'phone': '+234 803 456 7890',
    'isVerified': false,
    'role': 'buyer',
  };

  // Skills & Portfolios state
  bool _isFullSkillsPageOpen = false;
  String _skillsCategoryFilter = 'all';
  int _skillsCurrentPage = 1;

  // Seller Subscription Plan state
  String _currentPlanName = 'Starter Seller';
  int _listingLimit = 20;
  int _boostsRemaining = 2;

  // Language, toasts, notifications & profile state
  String _lang = 'en';
  bool _notifyInteractedSellers = true;
  bool _isListView = false;
  bool _freshAdded = false;
  String _sortBy = 'recommended';
  Map<String, dynamic>? _pushToast;
  Timer? _toastTimer;
  Timer? _autoToastTimer;

  final List<AppNotification> _notifications = [
    AppNotification(
      id: 'notif-1',
      title: 'Diaspora Hub Escrow Secured',
      message: 'Your payment for Mercedes-Benz G-Class is held in escrow until physical hub inspection.',
      time: '2 hours ago',
      type: 'order',
      productId: '1',
    ),
    AppNotification(
      id: 'notif-2',
      title: 'Seller ID Verified',
      message: 'Ikeja Certified Wheels has successfully passed NIN and physical storefront verification.',
      time: '1 day ago',
      type: 'verification',
      read: true,
    ),
  ];

  Map<String, String> _profile = {
    'name': 'Diaspora Trader',
    'phone': '+234 803 456 7890',
    'idType': 'National Identity Card (NIN)',
    'idNumber': 'NIN-89482910248',
    'address': '14 Admiralty Way, Lekki Phase 1, Lagos (Hidden to public)',
    'gps': '6.4474° N, 3.4723° E (Hub Verified)',
  };

  String _tr(String key) => AppStrings.of(_lang, key);
  int get _unreadCount => _notifications.where((n) => !n.read).length;
  bool get _isFrontPage => _selectedCategory == 'All' || _selectedCategory == 'trending';

  @override
  void initState() {
    super.initState();
    _loadPrefs();
    // Live price-drop push toast shortly after launch (as in the web build)
    _autoToastTimer = Timer(const Duration(seconds: 5), () {
      if (!mounted) return;
      _showToast(
        title: '📉 Price Drop Alert!',
        body: 'Mercedes-Benz G-Class price dropped by ₦2,000,000 in your Saved Ads!',
        isPriceDrop: true,
        productId: '1',
      );
      _addNotification(
        title: 'Price Drop Alert',
        message: 'Mercedes-Benz G-Class price dropped by ₦2,000,000 in your Saved Ads!',
        type: 'price',
        productId: '1',
      );
    });
  }

  @override
  void dispose() {
    _toastTimer?.cancel();
    _autoToastTimer?.cancel();
    super.dispose();
  }

  Future<void> _loadPrefs() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final saved = prefs.getString('dm_lang');
      final notify = prefs.getBool('dm_notify_sellers');
      final device = WidgetsBinding.instance.platformDispatcher.locale.languageCode;
      if (!mounted) return;
      setState(() {
        _lang = saved ?? detectDeviceLanguage(device);
        _notifyInteractedSellers = notify ?? true;
      });
    } catch (_) {
      // Preferences are optional; keep defaults.
    }
  }

  Future<void> _setLanguage(String code) async {
    setState(() => _lang = code);
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('dm_lang', code);
    } catch (_) {}
  }

  Future<void> _setNotifySellers(bool v) async {
    setState(() => _notifyInteractedSellers = v);
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setBool('dm_notify_sellers', v);
    } catch (_) {}
  }

  void _showToast({
    required String title,
    required String body,
    bool isPriceDrop = false,
    String? productId,
  }) {
    _toastTimer?.cancel();
    setState(() {
      _pushToast = {
        'title': title,
        'body': body,
        'isPriceDrop': isPriceDrop,
        'productId': productId,
      };
    });
    _toastTimer = Timer(const Duration(seconds: 7), () {
      if (mounted) setState(() => _pushToast = null);
    });
  }

  void _dismissToast() {
    _toastTimer?.cancel();
    setState(() => _pushToast = null);
  }

  void _addNotification({
    required String title,
    required String message,
    required String type,
    String? productId,
  }) {
    setState(() {
      _notifications.insert(
        0,
        AppNotification(
          id: 'n-${DateTime.now().microsecondsSinceEpoch}',
          title: title,
          message: message,
          time: 'Just now',
          type: type,
          productId: productId,
        ),
      );
    });
  }

  Map<String, dynamic>? _findProduct(String? id) {
    if (id == null) return null;
    for (final p in _products) {
      if (p['id'] == id) return p;
    }
    return null;
  }

  void _openProduct(Map<String, dynamic> item) {
    final id = item['id'] as String;
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => ProductDetailView(
          item: item,
          isSaved: _savedProductIds.contains(id),
          onToggleSave: () => _toggleBookmark(id),
        ),
      ),
    );
  }

  void _openNotifications() {
    showNotificationsSheet(
      context,
      notifications: List<AppNotification>.from(_notifications),
      onMarkAllRead: () => setState(() {
        for (final n in _notifications) {
          n.read = true;
        }
      }),
      onOpen: (n) {
        setState(() => n.read = true);
        final product = _findProduct(n.productId);
        if (product != null) _openProduct(product);
      },
    );
  }

  Future<void> _refreshListings() async {
    await Future.delayed(const Duration(milliseconds: 1000));
    if (!mounted) return;
    setState(() {
      if (!_freshAdded) {
        _freshAdded = true;
        _products.insert(0, {
          'id': 'fresh-${DateTime.now().millisecondsSinceEpoch}',
          'title': 'Toyota Corolla 2020 LE Silver (Just Added)',
          'price': '₦ 11,500,000',
          'priceValue': 11500000,
          'negotiable': true,
          'marketPrice': '₦ 12.0 M ~ 13.5 M',
          'condition': 'Foreign Used',
          'location': 'Lagos, Ikeja 🇳🇬',
          'category': 'vehicles',
          'sellerTenure': '4+ YEARS ON DIASPORA MALL',
          'seller': 'Ikeja Certified Wheels',
          'phone': '+234 802 918 3340',
          'whatsapp': '2348029183340',
          'badge': 'crown',
          'isPromoted': true,
          'promoType': 'Homepage Showcase',
          'status': 'approved',
          'isInspected': true,
          'imageUrl': 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop&q=80',
          'images': [
            'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop&q=80',
            'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800&auto=format&fit=crop&q=80',
          ],
          'description': 'Direct Foreign Used 2020 Toyota Corolla LE. Keyless entry, reverse camera, chilling AC, sound engine and transmission. 100% customs duty certified in Ikeja.',
          'specs': {
            'Make': 'Toyota',
            'Model': 'Corolla LE',
            'Year': '2020',
            'Transmission': 'Automatic',
            'Color': 'Silver',
          },
        });
      }
    });
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('✓ Database refreshed: Fresh listings updated!'),
          backgroundColor: Color(0xFFFF6600),
          duration: Duration(seconds: 2),
        ),
      );
    }
  }

  void _boostListing(Map<String, dynamic> item) {
    if (_boostsRemaining <= 0) {
      _showInfo('No boost credits left', 'Upgrade your seller plan to get more free monthly boosts.');
      return;
    }
    setState(() {
      item['isPromoted'] = true;
      item['promoType'] = 'Boosted Listing';
      _boostsRemaining -= 1;
    });
    _addNotification(
      title: '🚀 Listing Promotion Live!',
      message: '"${item['title']}" is now boosted on the Front Page Showcase.',
      type: 'promo',
      productId: item['id'] as String?,
    );
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('🚀 Listing boosted to the Front Page!')),
    );
  }

  List<Map<String, dynamic>> _applySort(List<Map<String, dynamic>> list) {
    final result = List<Map<String, dynamic>>.from(list);
    if (_sortBy == 'price_asc') {
      result.sort((a, b) => (a['priceValue'] as num).compareTo(b['priceValue'] as num));
    } else if (_sortBy == 'price_desc') {
      result.sort((a, b) => (b['priceValue'] as num).compareTo(a['priceValue'] as num));
    } else {
      final promoted = result.where((p) => p['isPromoted'] == true).toList();
      final others = result.where((p) => p['isPromoted'] != true).toList();
      return [...promoted, ...others];
    }
    return result;
  }

  final List<Map<String, dynamic>> _categories = [
    {'id': 'post-ad', 'name': 'Post ad', 'icon': Icons.add_circle, 'color': Color(0xFFFF6600)},
    {'id': 'trending', 'name': 'Trending', 'icon': Icons.local_fire_department, 'color': Colors.orange},
    {'id': 'skills-portfolios', 'name': 'Skills & Portfolios', 'icon': Icons.stars, 'color': Color(0xFFD4AF37)},
    {'id': 'vehicles', 'name': 'Vehicles', 'icon': Icons.directions_car, 'color': Colors.blue},
    {'id': 'fashion', 'name': 'Fashion', 'icon': Icons.checkroom, 'color': Colors.pink},
    {'id': 'phones', 'name': 'Phones & Tablets', 'icon': Icons.smartphone, 'color': Colors.indigo},
    {'id': 'electronics', 'name': 'Electronics', 'icon': Icons.laptop, 'color': Colors.lightBlue},
    {'id': 'home', 'name': 'Home & Furniture', 'icon': Icons.chair, 'color': Colors.teal},
    {'id': 'property', 'name': 'Property', 'icon': Icons.home, 'color': Colors.amber},
    {'id': 'services', 'name': 'Legal & Services', 'icon': Icons.business_center, 'color': Colors.blueGrey},
    {'id': 'repair', 'name': 'Repair & Construction', 'icon': Icons.construction, 'color': Colors.deepOrange},
    {'id': 'agriculture', 'name': 'Food & Agriculture', 'icon': Icons.shopping_basket, 'color': Colors.lightGreen},
  ];

  final List<Map<String, dynamic>> _products = [
    {
      'id': '1',
      'title': 'Mercedes-Benz G-Class 2014 Gray (Inspection Verified)',
      'price': '₦ 60,000,000',
      'priceValue': 60000000,
      'negotiable': true,
      'marketPrice': '₦ 75.69 M ~ 85.6 M',
      'condition': 'Foreign Used',
      'location': 'Lagos Mainland Hub 🇳🇬',
      'category': 'vehicles',
      'sellerTenure': '5+ YEARS ON DIASPORA MALL',
      'seller': 'Solam Energy & Auto',
      'phone': '+234 802 334 5590',
      'whatsapp': '2348023345590',
      'badge': 'crown',
      'isPromoted': true,
      'promoType': 'Homepage Showcase',
      'status': 'approved',
      'isInspected': true,
      'imageUrl': 'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800',
      'images': [
        'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800',
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800',
        'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800',
        'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800',
      ],
      'description': 'Verified Mercedes-Benz G-Class 2014 in pristine condition. Custom cleared in Lagos Mainland Hub with complete paperwork.',
      'specs': {
        'Make': 'Mercedes-Benz',
        'Model': 'G-Class',
        'Year': '2014',
        'Transmission': 'Automatic',
        'Color': 'Matte Gray',
      },
    },
    {
      'id': '2',
      'title': 'Peugeot 508 2016 Silver (Hub Tested)',
      'price': '₦ 6,500,000',
      'priceValue': 6500000,
      'negotiable': true,
      'marketPrice': '₦ 6.8 M ~ 7.4 M',
      'condition': 'Local Used',
      'location': 'Abuja Hub 🇳🇬',
      'category': 'vehicles',
      'sellerTenure': '3+ YEARS ON DIASPORA MALL',
      'seller': 'Master G Autos',
      'phone': '+234 813 892 4011',
      'whatsapp': '2348138924011',
      'badge': 'diamond',
      'isPromoted': true,
      'promoType': 'Top Placement',
      'status': 'approved',
      'isInspected': true,
      'imageUrl': 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800',
      'images': [
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800',
        'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800',
        'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800',
      ],
      'description': 'Direct first-body Peugeot 508 2016 sedan. AC chilling, accident-free, tested engine and transmission.',
      'specs': {
        'Make': 'Peugeot',
        'Model': '508',
        'Year': '2016',
        'Transmission': 'Automatic',
        'Color': 'Silver',
      },
    },
    {
      'id': '3',
      'title': 'iPhone 15 Pro Max 256GB Natural Titanium (Apple Warranty)',
      'price': '₦ 1,850,000',
      'priceValue': 1850000,
      'negotiable': false,
      'condition': 'Brand New',
      'location': 'Lagos, Computer Village 🇳🇬',
      'category': 'phones',
      'sellerTenure': '4+ YEARS ON DIASPORA MALL',
      'seller': 'Apex Gadgets Global',
      'phone': '+234 809 111 2234',
      'whatsapp': '2348091112234',
      'badge': 'crown',
      'isPromoted': true,
      'promoType': 'Featured',
      'status': 'approved',
      'isInspected': true,
      'imageUrl': 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800',
      'images': [
        'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=800',
        'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=800',
        'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=800',
        'https://images.unsplash.com/photo-1580910051074-3eb694886505?w=800',
      ],
      'description': 'Factory unlocked Apple iPhone 15 Pro Max 256GB. Sealed box with 1-year official Apple warranty.',
      'specs': {
        'Storage': '256GB',
        'RAM': '8GB',
        'Battery Health': '100%',
        'Color': 'Natural Titanium',
      },
    },
    {
      'id': '4',
      'title': 'Hand-Woven Royal Kente Ceremonial Agbada & Stole',
      'price': '₦ 280,000',
      'priceValue': 280000,
      'negotiable': true,
      'condition': 'Brand New',
      'location': 'Accra & Lagos Hubs 🇬🇭🇳🇬',
      'category': 'fashion',
      'sellerTenure': '6+ YEARS ON DIASPORA MALL',
      'seller': 'Bonwire Master Weavers',
      'phone': '+233 24 555 9182',
      'whatsapp': '233245559182',
      'badge': 'verified',
      'isPromoted': false,
      'status': 'approved',
      'isInspected': true,
      'imageUrl': 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800',
      'images': [
        'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800',
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800',
        'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800',
      ],
      'description': 'Authentic traditional West African handloom ceremonial attire. Ships worldwide with escrow protection.',
      'specs': {
        'Fabric': '100% Cotton & Silk Thread',
        'Origin': 'Bonwire, Ashanti',
        'Size': 'Custom tailored on order',
      },
    },
    {
      'id': '5',
      'title': 'Toyota Land Cruiser Prado 2008 Black V6 4WD',
      'price': '₦ 8,925,000',
      'priceValue': 8925000,
      'originalPrice': '₦ 12,000,000',
      'discount': '-29%',
      'negotiable': true,
      'condition': 'Local Used',
      'location': 'Lagos, Amuwo Odofin 🇳🇬',
      'category': 'vehicles',
      'sellerTenure': '5+ YEARS ON DIASPORA MALL',
      'seller': 'Amuwo Direct Motors',
      'phone': '+234 805 210 9942',
      'whatsapp': '2348052109942',
      'badge': 'crown',
      'isPromoted': false,
      'status': 'approved',
      'isInspected': true,
      'imageUrl': 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800',
      'images': [
        'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800',
        'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800',
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800',
      ],
      'description': 'Strong 4WD Toyota Prado 2008. Sound V6 engine, leather interior, inspected at physical hub.',
      'specs': {
        'Make': 'Toyota',
        'Model': 'Land Cruiser Prado',
        'Year': '2008',
        'Color': 'Black',
      },
    },
    {
      'id': '6',
      'title': 'Hyundai Sonata 2021 Black Leather Edition',
      'price': '₦ 16,800,000',
      'priceValue': 16800000,
      'negotiable': true,
      'condition': 'Foreign Used',
      'location': 'Lagos, Lekki Hub 🇳🇬',
      'category': 'vehicles',
      'sellerTenure': '5+ YEARS ON DIASPORA MALL',
      'seller': 'Lekki Auto Vault',
      'phone': '+234 809 111 2234',
      'whatsapp': '2348091112234',
      'badge': 'verified',
      'isPromoted': true,
      'promoType': 'Trending Special',
      'status': 'approved',
      'isInspected': true,
      'imageUrl': 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800',
      'images': [
        'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800',
        'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=800',
        'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800',
      ],
      'description': 'Clean Hyundai Sonata 2021 with panoramic sunroof, reverse camera, and certified engine diagnostics.',
      'specs': {
        'Make': 'Hyundai',
        'Model': 'Sonata',
        'Year': '2021',
        'Color': 'Black',
      },
    },
  ];

  final List<Map<String, dynamic>> _skills = [
    {
      'id': 'skill-01',
      'name': 'Master Tailor Ibrahim',
      'profession': 'Traditional & Haute Couture Tailor',
      'category': 'fashion',
      'experience': '15 Years Experience',
      'rating': 4.95,
      'jobs': 184,
      'skillBadge': 'Top Rated Tailor',
      'skillLevel': 'Master Bespoke Artisan (Level 5)',
      'location': 'Lagos Mainland 🇳🇬',
      'bio': 'Specialist in Senegalese caftans, bespoke Agbada, Senator wears, and diaspora custom measurement fittings.',
      'phone': '+234 803 555 1290',
      'whatsapp': '2348035551290',
      'linkedin': 'https://linkedin.com/in/master-tailor-ibrahim',
      'avatar': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      'portfolio': [
        'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=600',
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600',
      ],
      'isVerified': true,
    },
    {
      'id': 'skill-02',
      'name': 'Engr. Chidi Okafor',
      'profession': 'Master Automobile & Diagnostics Specialist',
      'category': 'vehicles',
      'experience': '12 Years Experience',
      'rating': 4.92,
      'jobs': 240,
      'skillBadge': 'Verified Auto Tech',
      'skillLevel': 'Master Diagnostic Tech (Level 5)',
      'location': 'Ikeja Hub, Lagos 🇳🇬',
      'bio': 'Certified Mercedes-Benz, BMW, and Toyota computerized engine diagnostics & gearbox rebuilding.',
      'phone': '+234 802 918 3340',
      'whatsapp': '2348029183340',
      'linkedin': 'https://linkedin.com/in/engr-chidi-okafor',
      'avatar': 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      'portfolio': [
        'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=600',
        'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=600',
      ],
      'isVerified': true,
    },
    {
      'id': 'skill-03',
      'name': 'Amina & Sarah Interiors',
      'profession': 'Interior Designer & Custom Furniture Maker',
      'category': 'home',
      'experience': '8 Years Experience',
      'rating': 4.88,
      'jobs': 95,
      'skillBadge': 'Top Rated Interior Decorator',
      'skillLevel': 'Master Interior Artisan (Level 5)',
      'location': 'Nairobi & Mombasa 🇰🇪',
      'bio': 'Transforming diaspora homes and apartments with custom velvet sofas, mahogany dining sets, and modern African aesthetics.',
      'phone': '+254 712 345 678',
      'whatsapp': '254712345678',
      'linkedin': 'https://linkedin.com/in/amina-sarah-interiors',
      'avatar': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      'portfolio': [
        'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600',
        'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=600',
      ],
      'isVerified': true,
    },
    {
      'id': 'skill-04',
      'name': 'Kofi Mensah Software Pro',
      'profession': 'Full-Stack Software Engineer & App Developer',
      'category': 'electronics',
      'experience': '9 Years Experience',
      'rating': 4.96,
      'jobs': 112,
      'skillBadge': 'Top Rated Tech Pro',
      'skillLevel': 'Lead Software Architect (Level 5)',
      'location': 'Accra Hub 🇬🇭',
      'bio': 'Building robust mobile apps, fintech platforms, and e-commerce stores for diaspora businesses expanding into Africa.',
      'phone': '+233 24 111 2233',
      'whatsapp': '233241112233',
      'linkedin': 'https://linkedin.com/in/kofi-mensah-tech',
      'avatar': 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150',
      'portfolio': [
        'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600',
        'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600',
      ],
      'isVerified': true,
    },
    {
      'id': 'skill-05',
      'name': 'Dr. Folashade Adeleke',
      'profession': 'Legal & Immigration Consultant',
      'category': 'services',
      'experience': '14 Years Experience',
      'rating': 4.98,
      'jobs': 160,
      'skillBadge': 'Top Rated Consultant',
      'skillLevel': 'Senior Legal & Trade Consultant (Level 5)',
      'location': 'London Hub 🇬🇧',
      'bio': 'Assisting diaspora families with UK visa applications, property acquisition back home, and business incorporation.',
      'phone': '+44 20 7946 0912',
      'whatsapp': '442079460912',
      'linkedin': 'https://linkedin.com/in/folashade-adeleke-legal',
      'avatar': 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
      'portfolio': [
        'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600',
      ],
      'isVerified': true,
    },
    {
      'id': 'skill-06',
      'name': 'Tunde Bakare Motors & Spares',
      'profession': 'Heavy Duty Truck & Transmission Specialist',
      'category': 'vehicles',
      'experience': '11 Years Experience',
      'rating': 4.9,
      'jobs': 88,
      'skillBadge': 'Verified Auto Tech',
      'skillLevel': 'Master Diagnostic Tech (Level 5)',
      'location': 'Apapa Port, Lagos 🇳🇬',
      'bio': 'Direct importation and installation of Mack & Mercedes Actros transmission gearboxes and diesel engines.',
      'phone': '+234 803 992 1100',
      'whatsapp': '2348039921100',
      'linkedin': 'https://linkedin.com/in/tunde-bakare-motors',
      'avatar': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      'portfolio': [
        'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=600',
      ],
      'isVerified': true,
    },
  ];

  final List<Map<String, dynamic>> _chatThreads = [
    {
      'id': 'thread-1',
      'seller': 'Solam Energy & Auto',
      'itemTitle': 'Mercedes-Benz G-Class 2014',
      'lastMessage': 'Yes, you can inspect it tomorrow at Lagos Mainland Hub at 10 AM.',
      'time': '10:45 AM',
      'unread': 1,
      'messages': [
        {'from': 'me', 'text': 'Hello, is this car still available for Hub inspection?'},
        {'from': 'seller', 'text': 'Yes, you can inspect it tomorrow at Lagos Mainland Hub at 10 AM.'},
      ],
    },
    {
      'id': 'thread-2',
      'seller': 'Apex Gadgets Global',
      'itemTitle': 'iPhone 15 Pro Max 256GB',
      'lastMessage': 'Payment is held safely in Hub Escrow until you inspect the box seal.',
      'time': 'Yesterday',
      'unread': 0,
      'messages': [
        {'from': 'me', 'text': 'Is this brand new sealed with official warranty?'},
        {'from': 'seller', 'text': 'Payment is held safely in Hub Escrow until you inspect the box seal.'},
      ],
    },
  ];

  List<Map<String, dynamic>> get _filteredProducts {
    final list = _products.where((item) {
      if (item['status'] != 'approved') return false;

      if (_searchQuery.trim().isNotEmpty) {
        final q = _searchQuery.toLowerCase();
        final title = (item['title'] as String).toLowerCase();
        final desc = (item['description'] as String).toLowerCase();
        final seller = (item['seller'] as String).toLowerCase();
        if (!title.contains(q) && !desc.contains(q) && !seller.contains(q)) return false;
      }

      if (_selectedCategory != 'All' && _selectedCategory != 'trending') {
        if (item['category'] != _selectedCategory) return false;
      } else if (_searchQuery.trim().isEmpty && item['isPromoted'] != true) {
        // Front page showcase is reserved for paid promotions;
        // free listings live in their categories (or appear in search).
        return false;
      }

      final priceVal = item['priceValue'] as num;
      if (priceVal < _priceRange.start || priceVal > _priceRange.end) {
        return false;
      }

      return true;
    }).toList();
    return _applySort(list);
  }

  void _toggleBookmark(String productId) {
    setState(() {
      if (_savedProductIds.contains(productId)) {
        _savedProductIds.remove(productId);
      } else {
        _savedProductIds.add(productId);
      }
    });
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(_savedProductIds.contains(productId) ? 'Ad saved to wishlist' : 'Ad removed from wishlist'),
        duration: const Duration(seconds: 1),
        backgroundColor: const Color(0xFFFF6600),
      ),
    );
  }

  void _showInfo(String title, String message) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
        content: Text(message),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Close', style: TextStyle(color: Color(0xFFFF6600)))),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Directionality(
      textDirection: _lang == 'ar' ? TextDirection.rtl : TextDirection.ltr,
      child: _buildScaffold(context),
    );
  }

  Widget _buildScaffold(BuildContext context) {
    final toast = _pushToast;
    return Scaffold(
      resizeToAvoidBottomInset: true,
      body: ColoredBox(
        color: kBrandOrange,
        child: SafeArea(
          bottom: false,
          child: ColoredBox(
            color: kPageBackground,
            child: Stack(
              children: [
                Column(
                  children: [
                    // Top Diaspora Mall Branded Header Bar
                    _buildTopBar(),

                    // Screen Body (Switches by BottomNav index)
                    Expanded(
                      child: ClipRect(child: _buildCurrentTab()),
                    ),
                  ],
                ),
            if (toast != null)
              Positioned(
                top: 8,
                left: 10,
                right: 10,
                child: PushToastCard(
                  title: toast['title'] as String,
                  body: toast['body'] as String,
                  isPriceDrop: toast['isPriceDrop'] == true,
                  canViewAd: _findProduct(toast['productId'] as String?) != null,
                  onView: () {
                    final target = _findProduct(toast['productId'] as String?);
                    _dismissToast();
                    if (target != null) _openProduct(target);
                  },
                  onDismiss: _dismissToast,
                ),
              ),
              ],
            ),
          ),
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (idx) {
          if (idx == 2) {
            _showPostAdModal();
          } else {
            setState(() {
              _currentIndex = idx;
              _isFullSkillsPageOpen = false;
            });
          }
        },
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.home_outlined),
            selectedIcon: const Icon(Icons.home, color: Color(0xFFFF6600)),
            label: _tr('home'),
          ),
          NavigationDestination(
            icon: Badge(
              label: Text('${_savedProductIds.length}'),
              isLabelVisible: _savedProductIds.isNotEmpty,
              backgroundColor: const Color(0xFFFF6600),
              child: const Icon(Icons.bookmark_outline),
            ),
            selectedIcon: const Icon(Icons.bookmark, color: Color(0xFFFF6600)),
            label: _tr('saved'),
          ),
          NavigationDestination(
            icon: Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [Color(0xFFFF8A33), kBrandOrangeDark],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: kBrandOrange.withOpacity(0.45),
                    blurRadius: 10,
                    offset: const Offset(0, 3),
                  ),
                ],
              ),
              child: const Icon(Icons.add_rounded, color: Colors.white, size: 28),
            ),
            label: _tr('sell'),
          ),
          NavigationDestination(
            icon: Badge(
              label: const Text('2'),
              backgroundColor: const Color(0xFFFF6600),
              child: const Icon(Icons.chat_outlined),
            ),
            selectedIcon: const Icon(Icons.chat, color: Color(0xFFFF6600)),
            label: _tr('messages'),
          ),
          NavigationDestination(
            icon: const Icon(Icons.person_outline),
            selectedIcon: const Icon(Icons.person, color: Color(0xFFFF6600)),
            label: _tr('profile'),
          ),
        ],
      ),
    );
  }

  Widget _buildTopBar() {
    final isHome = _currentIndex == 0;
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFFFF7A1A), kBrandOrange],
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
        ),
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(20)),
        boxShadow: [
          BoxShadow(color: Color(0x33000000), blurRadius: 8, offset: Offset(0, 3)),
        ],
      ),
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 10),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Logo, tagline, Sign In, notification bell
          Row(
            children: [
              Container(
                width: 34,
                height: 34,
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(Icons.lightbulb, color: Color(0xFFFF6600), size: 22),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Flexible(
                          child: Text.rich(
                            TextSpan(
                              children: [
                                TextSpan(text: 'DIASPORA ', style: TextStyle(color: Colors.white)),
                                TextSpan(text: 'MALL', style: TextStyle(color: Color(0xFFFFD27A))),
                              ],
                            ),
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13.5, letterSpacing: 0.3),
                          ),
                        ),
                        const SizedBox(width: 5),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                          decoration: BoxDecoration(
                            color: Colors.black.withOpacity(0.28),
                            borderRadius: BorderRadius.circular(3),
                          ),
                          child: const Text('OFFICIAL',
                              style: TextStyle(color: Colors.white, fontSize: 7.5, fontWeight: FontWeight.bold)),
                        ),
                      ],
                    ),
                    const Text(
                      'Shop African. Sell globally. Trade with trust.',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(color: Color(0xFFFFE0CC), fontSize: 9.5, fontWeight: FontWeight.w500),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              GestureDetector(
                onTap: () => _showAuthModal(),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        _isLoggedIn ? Icons.verified : Icons.person_outline,
                        color: const Color(0xFFFF6600),
                        size: 15,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        _isLoggedIn ? (_currentUser['name'] as String).split(' ').first : 'Sign In',
                        style: const TextStyle(color: Color(0xFFFF6600), fontSize: 11.5, fontWeight: FontWeight.bold),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(width: 6),
              GestureDetector(
                onTap: _openNotifications,
                child: Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: Colors.black.withOpacity(0.22),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Badge(
                    isLabelVisible: _unreadCount > 0,
                    label: Text('$_unreadCount'),
                    backgroundColor: Colors.red,
                    child: const Icon(Icons.notifications_none, color: Colors.white, size: 21),
                  ),
                ),
              ),
              if (_isAdmin) ...[
                const SizedBox(width: 6),
                GestureDetector(
                  onTap: _showAdminModal,
                  child: Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: Colors.black.withOpacity(0.22),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.admin_panel_settings, color: Colors.amber, size: 20),
                  ),
                ),
              ],
            ],
          ),

          if (isHome) ...[
          const SizedBox(height: 8),

          // Location & Search row
          Row(
            children: [
              GestureDetector(
                onTap: _showLocationPicker,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 104),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Flexible(
                          child: Text(
                            _selectedCity,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.black87),
                          ),
                        ),
                        const Icon(Icons.arrow_drop_down, size: 18),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Container(
                  height: 38,
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: TextField(
                          onChanged: (v) => setState(() => _searchQuery = v),
                          decoration: InputDecoration(
                            hintText: _tr('search'),
                            hintStyle: const TextStyle(fontSize: 12, color: Colors.grey),
                            border: InputBorder.none,
                            isDense: true,
                            contentPadding: EdgeInsets.zero,
                          ),
                        ),
                      ),
                      if (_searchQuery.isNotEmpty)
                        GestureDetector(
                          onTap: () => setState(() => _searchQuery = ''),
                          child: const Icon(Icons.close, color: Colors.grey, size: 18),
                        )
                      else ...[
                        const Icon(Icons.mic_none, color: Colors.black87, size: 19),
                        const SizedBox(width: 6),
                        const Icon(Icons.search, color: Colors.grey, size: 20),
                      ],
                    ],
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 8),

          // Quick action chips
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            physics: const ClampingScrollPhysics(),
            child: Row(
              children: [
                _buildQuickChip('🔍 ${_tr('niche')}', () => setState(() { _selectedCategory = 'trending'; _isFullSkillsPageOpen = false; _currentIndex = 0; })),
                const SizedBox(width: 6),
                _buildQuickChip('💸 ${_tr('howToSell')}', _showPostAdModal),
                const SizedBox(width: 6),
                _buildQuickChip('💻 ${_tr('applyJob')}', () => setState(() { _selectedCategory = 'services'; _isFullSkillsPageOpen = false; _currentIndex = 0; })),
                const SizedBox(width: 6),
                _buildQuickChip('🛒 ${_tr('howToBuy')}', () => _showInfo('How to buy', 'Search items, chat on WhatsApp or call the seller directly, and inspect items at Hubs before paying!')),
                const SizedBox(width: 6),
                _buildQuickChip('🌟 ${_tr('skills')}', () => setState(() { _isFullSkillsPageOpen = true; _currentIndex = 0; })),
                const SizedBox(width: 6),
                _buildQuickChip('🛡️ ${_tr('escrow')}', _showEscrowInfo),
                const SizedBox(width: 6),
                _buildQuickChip('💼 ${_tr('plans')}', _showUpgradePlansModal),
              ],
            ),
          ),
          ],
        ],
      ),
    );
  }

  Widget _buildQuickChip(String label, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(
          color: Colors.white.withOpacity(0.9),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(
          label,
          style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Color(0xFFC04800)),
        ),
      ),
    );
  }

  Widget _buildCurrentTab() {
    switch (_currentIndex) {
      case 0:
        return _buildHomeTab();
      case 1:
        return _buildSavedTab();
      case 3:
        return _buildMessagesTab();
      case 4:
        return _buildProfileTab();
      default:
        return _buildHomeTab();
    }
  }

  Widget _buildHomeTab() {
    if (_isFullSkillsPageOpen) {
      return _buildFullSkillsDirectoryPage();
    }

    final filtered = _filteredProducts;

    return RefreshIndicator(
      color: const Color(0xFFFF6600),
      onRefresh: () async {
        await _refreshListings();
      },
      child: ListView(
        children: [
          // Promoted advertisers spotlight + paid-only policy notice (front page)
          if (_isFrontPage && _searchQuery.trim().isEmpty) ...[
            PromotedAdvertisersSection(
              products: _products,
              onOpenProduct: _openProduct,
            ),
            const FrontPageNotice(),
          ],
          if (!_isFrontPage)
            CategoryViewNotice(
              categoryName: (_categories.firstWhere(
                (c) => c['id'] == _selectedCategory,
                orElse: () => {'name': 'Category'},
              )['name']) as String,
              onShowFrontPage: () => setState(() => _selectedCategory = 'All'),
            ),

          // 4-Column Category Grid
          Container(
            color: Colors.white,
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Explore Categories', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
                    if (_selectedCategory != 'All')
                      GestureDetector(
                        onTap: () => setState(() => _selectedCategory = 'All'),
                        child: const Text('Show All', style: TextStyle(color: Color(0xFFFF6600), fontSize: 11, fontWeight: FontWeight.bold)),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 4,
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                    childAspectRatio: 0.82,
                  ),
                  itemCount: _categories.length,
                  itemBuilder: (context, index) {
                    final cat = _categories[index];
                    final isSelected = _selectedCategory == cat['id'];

                    return InkWell(
                      onTap: () {
                        if (cat['id'] == 'post-ad') {
                          _showPostAdModal();
                        } else if (cat['id'] == 'skills-portfolios') {
                          setState(() => _isFullSkillsPageOpen = true);
                        } else {
                          setState(() {
                            _selectedCategory = isSelected ? 'All' : cat['id'] as String;
                          });
                        }
                      },
                      borderRadius: BorderRadius.circular(16),
                      child: Column(
                        children: [
                          Container(
                            height: 50,
                            width: 50,
                            decoration: BoxDecoration(
                              color: isSelected ? const Color(0xFFFF6600) : const Color(0xFFF3F4F6),
                              borderRadius: BorderRadius.circular(16),
                              border: isSelected ? Border.all(color: const Color(0xFFE05A00), width: 2) : null,
                            ),
                            child: Icon(
                              cat['icon'] as IconData,
                              color: isSelected ? Colors.white : cat['color'] as Color,
                              size: 26,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            cat['name'] as String,
                            textAlign: TextAlign.center,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: isSelected ? FontWeight.bold : FontWeight.w600,
                              color: isSelected ? const Color(0xFFFF6600) : Colors.black87,
                            ),
                          ),
                        ],
                      ),
                    );
                  },
                ),
              ],
            ),
          ),

          // SPONSORED PARTNER BANNER (AfriCargo Logistics)
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [Color(0xFF0F172A), Color(0xFF1E293B)]),
              borderRadius: BorderRadius.circular(16),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: Colors.amber.withOpacity(0.2),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Text('SPONSORED PARTNER', style: TextStyle(color: Colors.amber, fontSize: 8.5, fontWeight: FontWeight.bold)),
                      ),
                      const SizedBox(height: 4),
                      const Text('AfriCargo Direct — Express Cargo to UK, US & Canada', style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 4),
                      const Text('Verified diaspora partner · Real-time container tracking', style: TextStyle(color: Colors.white70, fontSize: 10)),
                    ],
                  ),
                ),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFFFF6600),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    textStyle: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                  ),
                  onPressed: () {
                    _showInfo('AfriCargo Logistics', 'AfriCargo Direct provides verified weekly air cargo and ocean shipping for Diaspora Mall buyers across London, Atlanta, Lagos, and Accra.');
                  },
                  child: const Text('Learn More'),
                ),
              ],
            ),
          ),

          // SKILLS & PORTFOLIOS SECTION (HOMEPAGE PREVIEW: TOP 3 POSTS)
          _buildSkillsPortfolioHomeSection(),

          // Section title, sort, price filter & grid/list toggle
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 8, 14, 6),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Flexible(
                      child: Text(
                        (_isFrontPage && _searchQuery.trim().isEmpty)
                            ? _tr('frontPage')
                            : (_searchQuery.trim().isNotEmpty
                                ? 'Results (${filtered.length})'
                                : '${(_categories.firstWhere((c) => c['id'] == _selectedCategory, orElse: () => {'name': 'Category'})['name']) as String} ${_tr('adsSuffix')} (${filtered.length})'),
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                      ),
                    ),
                    if (_isFrontPage && _searchQuery.trim().isEmpty) ...[
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: Colors.amber.shade100,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: Colors.amber.shade300),
                        ),
                        child: Text(_tr('paidOnly'),
                            style: TextStyle(color: Colors.amber.shade800, fontSize: 10, fontWeight: FontWeight.w900)),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    PopupMenuButton<String>(
                      initialValue: _sortBy,
                      onSelected: (v) => setState(() => _sortBy = v),
                      itemBuilder: (_) => [
                        PopupMenuItem(value: 'recommended', child: Text(_tr('recommended'))),
                        PopupMenuItem(value: 'price_asc', child: Text(_tr('priceLow'))),
                        PopupMenuItem(value: 'price_desc', child: Text(_tr('priceHigh'))),
                      ],
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: Colors.grey.shade300),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(Icons.swap_vert, size: 15, color: Colors.black87),
                            const SizedBox(width: 4),
                            Text(_tr('sort'), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        minimumSize: const Size(0, 32),
                        foregroundColor: const Color(0xFFFF6600),
                        side: const BorderSide(color: Color(0xFFFF6600)),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      onPressed: () {
                        setState(() => _showPriceFilter = !_showPriceFilter);
                      },
                      icon: const Icon(Icons.tune, size: 14),
                      label: Text(
                        _priceRange.start > 0 || _priceRange.end < 70000000
                            ? '₦${(_priceRange.start / 1000000).toStringAsFixed(0)}M-₦${(_priceRange.end / 1000000).toStringAsFixed(0)}M'
                            : _tr('price'),
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                      ),
                    ),
                    const Spacer(),
                    GestureDetector(
                      onTap: () => setState(() => _isListView = !_isListView),
                      child: Container(
                        padding: const EdgeInsets.all(7),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(color: Colors.grey.shade300),
                        ),
                        child: Icon(_isListView ? Icons.grid_view : Icons.view_list, size: 18, color: Colors.black87),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Price Slider Filter Panel
          if (_showPriceFilter)
            Container(
              margin: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey.shade300),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Budget: ₦${(_priceRange.start / 1000000).toStringAsFixed(1)}M - ₦${(_priceRange.end / 1000000).toStringAsFixed(1)}M',
                        style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFFFF6600)),
                      ),
                      TextButton(
                        onPressed: () {
                          setState(() => _priceRange = const RangeValues(0, 70000000));
                        },
                        child: const Text('Reset', style: TextStyle(fontSize: 11, color: Colors.red)),
                      ),
                    ],
                  ),
                  RangeSlider(
                    values: _priceRange,
                    min: 0,
                    max: 70000000,
                    divisions: 70,
                    activeColor: const Color(0xFFFF6600),
                    inactiveColor: Colors.grey.shade200,
                    onChanged: (RangeValues values) {
                      setState(() => _priceRange = values);
                    },
                  ),
                ],
              ),
            ),

          // Products Grid
          if (filtered.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 40),
              child: Column(
                children: [
                  const Icon(Icons.search_off, size: 48, color: Colors.grey),
                  const SizedBox(height: 8),
                  Text(_tr('noAds'), style: const TextStyle(fontWeight: FontWeight.bold)),
                  const SizedBox(height: 8),
                  ElevatedButton(
                    onPressed: () {
                      setState(() {
                        _searchQuery = '';
                        _selectedCategory = 'All';
                        _priceRange = const RangeValues(0, 70000000);
                      });
                    },
                    style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFF6600)),
                    child: const Text('Reset All Filters', style: TextStyle(color: Colors.white)),
                  ),
                ],
              ),
            )
          else if (_isListView)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10),
              child: ListView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: filtered.length,
                itemBuilder: (context, index) => _buildProductListTile(filtered[index]),
              ),
            )
          else
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10),
              child: GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  crossAxisSpacing: 8,
                  mainAxisSpacing: 8,
                  childAspectRatio: 0.6,
                ),
                itemCount: filtered.length,
                itemBuilder: (context, index) {
                  final item = filtered[index];
                  return _buildProductCard(item);
                },
              ),
            ),

          const SizedBox(height: 24),
        ],
      ),
    );
  }

  // SKILLS & PORTFOLIOS HOME SECTION (3 posts + View More button on 3rd post)
  Widget _buildSkillsPortfolioHomeSection() {
    final previewSkills = _skills.take(3).toList();

    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFF0A3D2E),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: const [
                  Icon(Icons.workspace_premium, color: Color(0xFFD4AF37), size: 22),
                  SizedBox(width: 8),
                  Text(
                    'Skills & Portfolios Directory',
                    style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 14),
                  ),
                ],
              ),
              InkWell(
                onTap: () => setState(() => _isFullSkillsPageOpen = true),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Text('Explore All', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 4),
          const Text(
            'Master tailors, car diagnostic engineers & tech experts with verified diaspora reviews.',
            style: TextStyle(color: Colors.white70, fontSize: 11),
          ),
          const SizedBox(height: 12),

          // 3 Profile Cards
          ...previewSkills.asMap().entries.map((entry) {
            final idx = entry.key;
            final skill = entry.value;

            return Column(
              children: [
                _buildSkillCard(skill),
                // "View More" banner at the footer of 3rd post
                if (idx == 2)
                  InkWell(
                    onTap: () => setState(() => _isFullSkillsPageOpen = true),
                    child: Container(
                      width: double.infinity,
                      margin: const EdgeInsets.only(top: 8, bottom: 4),
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFD4AF37),
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: [
                          BoxShadow(color: Colors.black.withOpacity(0.2), blurRadius: 4, offset: const Offset(0, 2)),
                        ],
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: const [
                          Text(
                            'View More Skills & Portfolios Directory',
                            style: TextStyle(color: Color(0xFF0A3D2E), fontWeight: FontWeight.w900, fontSize: 13),
                          ),
                          SizedBox(width: 6),
                          Icon(Icons.arrow_forward, color: Color(0xFF0A3D2E), size: 16),
                        ],
                      ),
                    ),
                  ),
              ],
            );
          }),
        ],
      ),
    );
  }

  // FULL SKILLS & PORTFOLIOS DIRECTORY PAGE (with top filter buttons & pagination)
  Widget _buildFullSkillsDirectoryPage() {
    List<Map<String, dynamic>> list = _skills;
    if (_skillsCategoryFilter != 'all') {
      list = list.where((s) => s['category'] == _skillsCategoryFilter).toList();
    }

    const itemsPerPage = 10;
    final totalPages = (list.length / itemsPerPage).ceil().clamp(1, 99);
    final paginated = list.skip((_skillsCurrentPage - 1) * itemsPerPage).take(itemsPerPage).toList();

    return ListView(
      padding: const EdgeInsets.all(12),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: const [
                Text('Skills & Portfolios', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Color(0xFF0A3D2E))),
                Text('Verified diaspora craftsmen & licensed specialists', style: TextStyle(color: Colors.grey, fontSize: 11)),
              ],
            ),
            ElevatedButton.icon(
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFF6600)),
              onPressed: _showAddSkillModal,
              icon: const Icon(Icons.add, size: 16, color: Colors.white),
              label: const Text('Showcase Skill', style: TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
            ),
          ],
        ),

        const SizedBox(height: 10),

        // Button Filters at top of page
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              _buildSkillFilterButton('all', 'All Skills'),
              _buildSkillFilterButton('fashion', 'Tailors & Fashion'),
              _buildSkillFilterButton('vehicles', 'Auto Mechanics'),
              _buildSkillFilterButton('electronics', 'Tech & Software'),
              _buildSkillFilterButton('home', 'Interior & Decor'),
              _buildSkillFilterButton('services', 'Legal & Services'),
            ],
          ),
        ),

        const SizedBox(height: 12),

        ...paginated.map((skill) => _buildSkillCard(skill, isFullDirectory: true)),

        // Pagination Controls
        if (totalPages > 1)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                OutlinedButton(
                  onPressed: _skillsCurrentPage > 1 ? () => setState(() => _skillsCurrentPage--) : null,
                  child: const Text('Previous'),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Text('Page $_skillsCurrentPage of $totalPages', style: const TextStyle(fontWeight: FontWeight.bold)),
                ),
                OutlinedButton(
                  onPressed: _skillsCurrentPage < totalPages ? () => setState(() => _skillsCurrentPage++) : null,
                  child: const Text('Next'),
                ),
              ],
            ),
          ),

        const SizedBox(height: 12),
        Center(
          child: TextButton.icon(
            onPressed: () => setState(() => _isFullSkillsPageOpen = false),
            icon: const Icon(Icons.arrow_back, color: Color(0xFFFF6600)),
            label: const Text('Back to Marketplace Home', style: TextStyle(color: Color(0xFFFF6600), fontWeight: FontWeight.bold)),
          ),
        ),
      ],
    );
  }

  Widget _buildSkillFilterButton(String id, String label) {
    final isSelected = _skillsCategoryFilter == id;
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: FilterChip(
        selected: isSelected,
        label: Text(label),
        selectedColor: const Color(0xFFFF6600),
        labelStyle: TextStyle(
          color: isSelected ? Colors.white : Colors.black87,
          fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
          fontSize: 11,
        ),
        onSelected: (val) {
          setState(() {
            _skillsCategoryFilter = id;
            _skillsCurrentPage = 1;
          });
        },
      ),
    );
  }

  Widget _buildSkillCard(Map<String, dynamic> skill, {bool isFullDirectory = false}) {
    return GestureDetector(
      onTap: () => _showSkillProfileModal(skill),
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 6),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: Colors.grey.shade200),
          boxShadow: [
            BoxShadow(color: Colors.black.withOpacity(0.04), blurRadius: 4, offset: const Offset(0, 2)),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                CircleAvatar(
                  radius: 26,
                  backgroundImage: NetworkImage(skill['avatar'] as String),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Flexible(
                            child: Text(
                              skill['name'] as String,
                              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          if (skill['isVerified'] == true)
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: Colors.green.shade50,
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(color: Colors.green.shade300),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: const [
                                  Icon(Icons.verified, size: 11, color: Colors.green),
                                  SizedBox(width: 3),
                                  Text('Verified Pro', style: TextStyle(color: Colors.green, fontSize: 9.5, fontWeight: FontWeight.bold)),
                                ],
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 3),

                      // DYNAMIC SKILL LEVEL INDICATOR BADGE
                      Wrap(
                        spacing: 6,
                        runSpacing: 4,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2.5),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFFF7ED),
                              border: Border.all(color: const Color(0xFFFDBA74)),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.stars, size: 12, color: Color(0xFFEA580C)),
                                const SizedBox(width: 3),
                                Text(
                                  skill['skillBadge'] as String,
                                  style: const TextStyle(color: Color(0xFF9A3412), fontSize: 9.5, fontWeight: FontWeight.bold),
                                ),
                              ],
                            ),
                          ),
                          Text(
                            skill['skillLevel'] as String,
                            style: const TextStyle(color: Colors.grey, fontSize: 10, fontWeight: FontWeight.w500),
                          ),
                        ],
                      ),

                      const SizedBox(height: 3),
                      Text(
                        '${skill['profession']} · ${skill['experience']}',
                        style: const TextStyle(color: Color(0xFF0A3D2E), fontSize: 11, fontWeight: FontWeight.bold),
                      ),
                      Text(
                        skill['location'] as String,
                        style: const TextStyle(color: Colors.grey, fontSize: 10),
                      ),
                    ],
                  ),
                ),
                if (_isAdmin)
                  IconButton(
                    icon: const Icon(Icons.delete_outline, color: Colors.red, size: 18),
                    onPressed: () {
                      showDialog(
                        context: context,
                        builder: (c) => AlertDialog(
                          title: const Text('Admin: Remove Post?'),
                          content: Text('Are you sure you want to delete ${skill['name']} from the Skills directory?'),
                          actions: [
                            TextButton(onPressed: () => Navigator.pop(c), child: const Text('Cancel')),
                            ElevatedButton(
                              style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
                              onPressed: () {
                                setState(() {
                                  _skills.removeWhere((s) => s['id'] == skill['id']);
                                });
                                Navigator.pop(c);
                                ScaffoldMessenger.of(context).showSnackBar(
                                  const SnackBar(content: Text('✓ Skill post removed by Admin.')),
                                );
                              },
                              child: const Text('Delete Post', style: TextStyle(color: Colors.white)),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
              ],
            ),
            const SizedBox(height: 8),
            Text(skill['bio'] as String, style: const TextStyle(fontSize: 11.5, color: Colors.black87)),
            const SizedBox(height: 8),
            Row(
              children: [
                const Icon(Icons.star, color: Colors.amber, size: 14),
                const SizedBox(width: 3),
                Text('${skill['rating']} (${skill['jobs']} verified client reviews)', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.amber)),
                const Spacer(),
                const Text('View Full Profile →', style: TextStyle(color: Color(0xFFFF6600), fontSize: 11, fontWeight: FontWeight.bold)),
              ],
            ),
          ],
        ),
      ),
    );
  }

  // CLICKABLE USER PROFILE DETAIL MODAL (Accreditation Card, WhatsApp, Call, LinkedIn)
  void _showSkillProfileModal(Map<String, dynamic> skill) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        height: 600,
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        padding: const EdgeInsets.all(16),
        child: ListView(
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: const [
                    Icon(Icons.workspace_premium, color: Color(0xFF0A3D2E)),
                    SizedBox(width: 6),
                    Text('Professional Profile & Portfolio', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
                  ],
                ),
                IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(ctx)),
              ],
            ),
            const Divider(),
            Row(
              children: [
                CircleAvatar(
                  radius: 32,
                  backgroundImage: NetworkImage(skill['avatar'] as String),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(skill['name'] as String, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 2),
                      Text(skill['profession'] as String, style: const TextStyle(color: Color(0xFF0A3D2E), fontWeight: FontWeight.bold, fontSize: 12)),
                      Text('${skill['location']} · ${skill['experience']}', style: const TextStyle(color: Colors.grey, fontSize: 11)),
                    ],
                  ),
                ),
              ],
            ),

            const SizedBox(height: 12),

            // DEDICATED SKILL LEVEL ACCREDITATION CARD
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: const Color(0xFFFFFBEB),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFFDE68A)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Row(
                        children: [
                          const Icon(Icons.military_tech, color: Color(0xFFB45309), size: 20),
                          const SizedBox(width: 6),
                          Text('Accreditation: ${skill['skillBadge']}', style: const TextStyle(color: Color(0xFF92400E), fontWeight: FontWeight.bold, fontSize: 12.5)),
                        ],
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8)),
                        child: const Text('Verified Reviews', style: TextStyle(color: Color(0xFFB45309), fontSize: 9.5, fontWeight: FontWeight.bold)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Rated ${skill['rating']}★ based on ${skill['jobs']} completed diaspora client orders with 100% verified craftsmanship.',
                    style: const TextStyle(fontSize: 11, color: Color(0xFF78350F)),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(6),
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8)),
                          child: Column(
                            children: [
                              const Text('Rating', style: TextStyle(fontSize: 9.5, color: Colors.grey)),
                              Text('★ ${skill['rating']}', style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.amber, fontSize: 12)),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(6),
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8)),
                          child: Column(
                            children: [
                              const Text('Completed', style: TextStyle(fontSize: 9.5, color: Colors.grey)),
                              Text('${skill['jobs']}+ jobs', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Container(
                          padding: const EdgeInsets.all(6),
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(8)),
                          child: Column(
                            children: [
                              const Text('Trust Tier', style: TextStyle(fontSize: 9.5, color: Colors.grey)),
                              const Text('Top 1%', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.green, fontSize: 12)),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            const SizedBox(height: 12),

            // Bio
            const Text('About the Professional', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
            const SizedBox(height: 4),
            Text(skill['bio'] as String, style: const TextStyle(fontSize: 12, color: Colors.black87, height: 1.4)),

            const SizedBox(height: 10),

            // Clickable LinkedIn Profile Button
            if (skill['linkedin'] != null)
              Container(
                margin: const EdgeInsets.only(bottom: 12),
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF0A66C2),
                    foregroundColor: Colors.white,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                  ),
                  onPressed: () {
                    Clipboard.setData(ClipboardData(text: skill['linkedin'] as String));
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('LinkedIn link copied: ${skill['linkedin']}')),
                    );
                  },
                  icon: const Icon(Icons.link, size: 18),
                  label: const Text('View LinkedIn Page (Clickable)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                ),
              ),

            // Portfolio Images
            const Text('Portfolio Showcase', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            SizedBox(
              height: 120,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                itemCount: (skill['portfolio'] as List).length,
                itemBuilder: (c, i) => Container(
                  width: 150,
                  margin: const EdgeInsets.only(right: 8),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(12),
                    image: DecorationImage(
                      image: NetworkImage((skill['portfolio'] as List)[i] as String),
                      fit: BoxFit.cover,
                    ),
                  ),
                ),
              ),
            ),

            const SizedBox(height: 16),

            // Direct WhatsApp & Call Buttons
            Row(
              children: [
                Expanded(
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF25D366),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    onPressed: () {
                      final name = skill['name'] as String;
                      final phone = skill['whatsapp'] as String;
                      final message = 'Hello $name, I found your verified profile on Diaspora Mall Skills Directory and would like to hire your services.';
                      Clipboard.setData(ClipboardData(text: message));

                      showDialog(
                        context: context,
                        builder: (c) => AlertDialog(
                          title: Row(
                            children: const [
                              Icon(Icons.chat, color: Color(0xFF25D366)),
                              SizedBox(width: 8),
                              Text('WhatsApp Chat'),
                            ],
                          ),
                          content: Text('Pre-filled WhatsApp message copied to clipboard for $phone:\n\n"$message"'),
                          actions: [
                            TextButton(onPressed: () => Navigator.pop(c), child: const Text('Close')),
                            ElevatedButton(
                              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF25D366)),
                              onPressed: () {
                                Navigator.pop(c);
                                ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Opening WhatsApp with $name ($phone)...')));
                              },
                              child: const Text('Launch WhatsApp', style: TextStyle(color: Colors.white)),
                            ),
                          ],
                        ),
                      );
                    },
                    icon: const Icon(Icons.chat, size: 18),
                    label: const Text('WhatsApp Chat', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: ElevatedButton.icon(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFFFF6600),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 12),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                    onPressed: () {
                      Clipboard.setData(ClipboardData(text: skill['phone'] as String));
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text('Phone copied: ${skill['phone']}')),
                      );
                    },
                    icon: const Icon(Icons.phone, size: 18),
                    label: Text('Call ${skill['phone']}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 11)),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  // ADD NEW SKILL FORM MODAL
  void _showAddSkillModal() {
    final nameCtrl = TextEditingController();
    final profCtrl = TextEditingController();
    final bioCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final linkedinCtrl = TextEditingController();
    String cat = 'fashion';

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) => Padding(
          padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom),
          child: Container(
            height: 520,
            padding: const EdgeInsets.all(16),
            child: ListView(
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Showcase Your Skill & Portfolio', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(ctx)),
                  ],
                ),
                const SizedBox(height: 10),
                TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Full Name / Studio Name *', border: OutlineInputBorder())),
                const SizedBox(height: 8),
                TextField(controller: profCtrl, decoration: const InputDecoration(labelText: 'Profession / Craft *', border: OutlineInputBorder())),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  value: cat,
                  decoration: const InputDecoration(labelText: 'Category *', border: OutlineInputBorder()),
                  items: const [
                    DropdownMenuItem(value: 'fashion', child: Text('Fashion & Tailoring')),
                    DropdownMenuItem(value: 'vehicles', child: Text('Auto Mechanics & Diagnostics')),
                    DropdownMenuItem(value: 'electronics', child: Text('Tech & Software')),
                    DropdownMenuItem(value: 'home', child: Text('Home & Interior')),
                    DropdownMenuItem(value: 'services', child: Text('Legal & Consulting')),
                  ],
                  onChanged: (v) => setSheetState(() => cat = v!),
                ),
                const SizedBox(height: 8),
                TextField(controller: bioCtrl, maxLines: 2, decoration: const InputDecoration(labelText: 'Bio & Experience *', border: OutlineInputBorder())),
                const SizedBox(height: 8),
                TextField(controller: linkedinCtrl, decoration: const InputDecoration(labelText: 'LinkedIn Profile URL (Clickable)', border: OutlineInputBorder())),
                const SizedBox(height: 8),
                TextField(controller: phoneCtrl, decoration: const InputDecoration(labelText: 'WhatsApp / Phone *', border: OutlineInputBorder())),
                const SizedBox(height: 14),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFFFF6600),
                    padding: const EdgeInsets.symmetric(vertical: 12),
                  ),
                  onPressed: () {
                    if (nameCtrl.text.trim().isEmpty || profCtrl.text.trim().isEmpty) return;

                    final badgeMap = {
                      'fashion': {'badge': 'Top Rated Tailor', 'level': 'Master Bespoke Artisan (Level 5)'},
                      'vehicles': {'badge': 'Verified Auto Tech', 'level': 'Master Diagnostic Tech (Level 5)'},
                      'electronics': {'badge': 'Top Rated Tech Pro', 'level': 'Lead Software Architect (Level 5)'},
                      'home': {'badge': 'Top Rated Interior Decorator', 'level': 'Master Interior Artisan (Level 5)'},
                      'services': {'badge': 'Top Rated Consultant', 'level': 'Senior Legal & Trade Consultant (Level 5)'},
                    };
                    final assigned = badgeMap[cat] ?? {'badge': 'Verified Professional', 'level': 'Senior Specialist (Level 4)'};

                    setState(() {
                      _skills.insert(0, {
                        'id': 'skill-${DateTime.now().millisecondsSinceEpoch}',
                        'name': nameCtrl.text.trim(),
                        'profession': profCtrl.text.trim(),
                        'category': cat,
                        'experience': '5+ Years Experience',
                        'rating': 5.0,
                        'jobs': 1,
                        'skillBadge': assigned['badge']!,
                        'skillLevel': assigned['level']!,
                        'location': _selectedCity,
                        'bio': bioCtrl.text.trim().isEmpty ? 'Diaspora artisan providing verified professional services.' : bioCtrl.text.trim(),
                        'phone': phoneCtrl.text.trim().isEmpty ? '+234 803 000 0000' : phoneCtrl.text.trim(),
                        'whatsapp': phoneCtrl.text.trim().replaceAll(RegExp(r'\D'), ''),
                        'linkedin': linkedinCtrl.text.trim().isNotEmpty ? linkedinCtrl.text.trim() : null,
                        'avatar': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
                        'portfolio': ['https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=600'],
                        'isVerified': true,
                      });
                    });

                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('✓ Your professional skill & portfolio have been published!')),
                    );
                  },
                  child: const Text('Publish Skill Portfolio Now', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildProductCard(Map<String, dynamic> item) {
    final isSaved = _savedProductIds.contains(item['id']);
    final isPromoted = item['isPromoted'] == true;

    return GestureDetector(
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (_) => ProductDetailView(
              item: item,
              isSaved: isSaved,
              onToggleSave: () => _toggleBookmark(item['id'] as String),
            ),
          ),
        );
      },
      child: Card(
        elevation: 1,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                Image.network(
                  item['imageUrl'] as String,
                  height: 120,
                  width: double.infinity,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                    height: 120,
                    color: Colors.grey.shade200,
                    child: const Icon(Icons.image, color: Colors.grey),
                  ),
                ),
                Positioned(
                  top: 6,
                  left: 6,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.9),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      item['sellerTenure'] as String? ?? 'VERIFIED',
                      style: const TextStyle(fontSize: 8.5, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
                Positioned(
                  top: 6,
                  right: 6,
                  child: Row(
                    children: [
                      if (isPromoted)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                          margin: const EdgeInsets.only(right: 4),
                          decoration: BoxDecoration(
                            color: const Color(0xFFFF6600),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: const Text('🔥 PROMOTED', style: TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.bold)),
                        ),
                      GestureDetector(
                        onTap: () => _toggleBookmark(item['id'] as String),
                        child: Container(
                          padding: const EdgeInsets.all(4),
                          decoration: const BoxDecoration(
                            color: Colors.white,
                            shape: BoxShape.circle,
                          ),
                          child: Icon(
                            isSaved ? Icons.bookmark : Icons.bookmark_outline,
                            color: isSaved ? const Color(0xFFFF6600) : Colors.grey,
                            size: 16,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.all(8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item['title'] as String,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    item['price'] as String,
                    style: const TextStyle(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w900,
                      color: Color(0xFFFF6600),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      const Icon(Icons.location_on, size: 11, color: Colors.grey),
                      const SizedBox(width: 2),
                      Expanded(
                        child: Text(
                          item['location'] as String,
                          style: const TextStyle(fontSize: 9.5, color: Colors.grey),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  _buildCardChips(item),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCardChips(Map<String, dynamic> item) {
    Widget chip(String text, Color bg, Color fg, {IconData? icon}) {
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1.5),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(4)),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[Icon(icon, size: 9, color: fg), const SizedBox(width: 2)],
            Text(text, style: TextStyle(fontSize: 9, color: fg, fontWeight: FontWeight.bold)),
          ],
        ),
      );
    }

    return Wrap(
      spacing: 4,
      runSpacing: 3,
      children: [
        chip(item['condition'] as String? ?? 'Verified', Colors.grey.shade100, Colors.black54),
        if (item['negotiable'] == true) chip('Negotiable', Colors.green.shade50, Colors.green.shade700),
        if (item['isInspected'] == true)
          chip('Hub Inspected', Colors.orange.shade50, const Color(0xFFE05A00), icon: Icons.verified),
      ],
    );
  }

  Widget _buildProductListTile(Map<String, dynamic> item) {
    final isSaved = _savedProductIds.contains(item['id']);
    final isPromoted = item['isPromoted'] == true;

    return GestureDetector(
      onTap: () => _openProduct(item),
      child: Card(
        elevation: 1,
        margin: const EdgeInsets.only(bottom: 8),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        clipBehavior: Clip.antiAlias,
        child: SizedBox(
          height: 118,
          child: Row(
            children: [
              Stack(
                children: [
                  Image.network(
                    item['imageUrl'] as String,
                    width: 118,
                    height: 118,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => Container(
                      width: 118,
                      height: 118,
                      color: Colors.grey.shade200,
                      child: const Icon(Icons.image, color: Colors.grey),
                    ),
                  ),
                  if (isPromoted)
                    Positioned(
                      top: 6,
                      left: 6,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                        decoration: BoxDecoration(color: const Color(0xFFFF6600), borderRadius: BorderRadius.circular(8)),
                        child: const Text('🔥 PROMOTED', style: TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.bold)),
                      ),
                    ),
                ],
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(item['title'] as String,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.bold)),
                      const SizedBox(height: 3),
                      Text(item['price'] as String,
                          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: Color(0xFFFF6600))),
                      const SizedBox(height: 2),
                      Row(
                        children: [
                          const Icon(Icons.location_on, size: 11, color: Colors.grey),
                          const SizedBox(width: 2),
                          Expanded(
                            child: Text(item['location'] as String,
                                style: const TextStyle(fontSize: 10, color: Colors.grey),
                                overflow: TextOverflow.ellipsis),
                          ),
                        ],
                      ),
                      const Spacer(),
                      _buildCardChips(item),
                    ],
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(6),
                child: Align(
                  alignment: Alignment.topCenter,
                  child: GestureDetector(
                    onTap: () => _toggleBookmark(item['id'] as String),
                    child: Icon(
                      isSaved ? Icons.bookmark : Icons.bookmark_outline,
                      color: isSaved ? const Color(0xFFFF6600) : Colors.grey,
                      size: 22,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // TAB 1: SAVED ADS
  Widget _buildSavedTab() {
    final savedList = _products.where((p) => _savedProductIds.contains(p['id'])).toList();

    return Padding(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('Saved Wishlist (${savedList.length})', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              if (savedList.isNotEmpty)
                TextButton(
                  onPressed: () {
                    setState(() => _savedProductIds.clear());
                  },
                  child: const Text('Clear all', style: TextStyle(color: Colors.red, fontSize: 12)),
                ),
            ],
          ),
          const SizedBox(height: 8),
          if (savedList.isEmpty)
            Expanded(
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.bookmark_outline, size: 64, color: Colors.grey),
                    const SizedBox(height: 12),
                    const Text('No saved ads yet', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 6),
                    const Text('Tap the bookmark icon on any item to save it here for quick access.', textAlign: TextAlign.center, style: TextStyle(color: Colors.grey, fontSize: 12)),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFF6600)),
                      onPressed: () => setState(() => _currentIndex = 0),
                      child: const Text('Browse Marketplace', style: TextStyle(color: Colors.white)),
                    ),
                  ],
                ),
              ),
            )
          else
            Expanded(
              child: GridView.builder(
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  crossAxisSpacing: 8,
                  mainAxisSpacing: 8,
                  childAspectRatio: 0.68,
                ),
                itemCount: savedList.length,
                itemBuilder: (context, index) => _buildProductCard(savedList[index]),
              ),
            ),
        ],
      ),
    );
  }

  // TAB 3: MESSAGES
  Widget _buildMessagesTab() {
    return ListView.builder(
      itemCount: _chatThreads.length,
      itemBuilder: (context, index) {
        final thread = _chatThreads[index];
        return ListTile(
          leading: CircleAvatar(
            backgroundColor: const Color(0xFFFF6600),
            child: Text((thread['seller'] as String)[0], style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
          ),
          title: Text(thread['seller'] as String, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
          subtitle: Text('${thread['itemTitle']} · ${thread['lastMessage']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11)),
          trailing: Text(thread['time'] as String, style: const TextStyle(fontSize: 10, color: Colors.grey)),
          onTap: () => _openChatDialog(thread),
        );
      },
    );
  }

  void _openChatDialog(Map<String, dynamic> thread) {
    final textController = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) {
          final messages = thread['messages'] as List;

          return Padding(
            padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom),
            child: Container(
              height: 450,
              padding: const EdgeInsets.all(12),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(thread['seller'] as String, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                          Text(thread['itemTitle'] as String, style: const TextStyle(color: Colors.grey, fontSize: 11)),
                        ],
                      ),
                      IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(ctx)),
                    ],
                  ),
                  const Divider(),
                  Expanded(
                    child: ListView.builder(
                      itemCount: messages.length,
                      itemBuilder: (c, i) {
                        final msg = messages[i];
                        final isMe = msg['from'] == 'me';
                        return Align(
                          alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
                          child: Container(
                            margin: const EdgeInsets.symmetric(vertical: 4),
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            decoration: BoxDecoration(
                              color: isMe ? const Color(0xFFFF6600) : Colors.grey.shade200,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              msg['text'] as String,
                              style: TextStyle(color: isMe ? Colors.white : Colors.black87, fontSize: 12),
                            ),
                          ),
                        );
                      },
                    ),
                  ),
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: textController,
                          decoration: const InputDecoration(
                            hintText: 'Type your message...',
                            hintStyle: TextStyle(fontSize: 12),
                            border: OutlineInputBorder(),
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton(
                        icon: const Icon(Icons.send, color: Color(0xFFFF6600)),
                        onPressed: () {
                          if (textController.text.trim().isNotEmpty) {
                            setSheetState(() {
                              messages.add({'from': 'me', 'text': textController.text.trim()});
                            });
                            textController.clear();
                          }
                        },
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  // TAB 4: PROFILE & SELLER MONETIZATION
  Widget _buildProfileTab() {
    return ListView(
      padding: const EdgeInsets.all(12),
      children: [
        // My Sales & Escrow Analytics dashboard
        SalesAnalyticsCard(traderName: _profile['name'] ?? 'Diaspora Trader'),
        const SizedBox(height: 12),

        if (_isAdmin) ...[
          AdminEntryCard(
            pendingCount: _products.where((p) => p['status'] == 'pending').length,
            onTap: _showAdminModal,
          ),
          const SizedBox(height: 12),
        ],

        // Seller Profile Card or Auth Prompt Card
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.grey.shade200),
          ),
          child: _isLoggedIn
              ? Row(
                  children: [
                    CircleAvatar(
                      radius: 28,
                      backgroundColor: const Color(0xFFFF6600),
                      child: Text(
                        (_currentUser['name'] as String).substring(0, 1).toUpperCase(),
                        style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 24),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(_currentUser['name'] as String, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                              const SizedBox(width: 4),
                              const Icon(Icons.verified, color: Color(0xFFFF6600), size: 16),
                            ],
                          ),
                          Text('${_currentUser['phone']} · ${_currentUser['email']}', style: const TextStyle(color: Colors.grey, fontSize: 11)),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: Colors.orange.shade50,
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(color: Colors.orange.shade200),
                                ),
                                child: Text(
                                  _currentUser['role'] == 'seller' ? 'Verified Hub Seller · NIN Linked' : 'Verified Diaspora Buyer',
                                  style: const TextStyle(color: Color(0xFFFF6600), fontSize: 9.5, fontWeight: FontWeight.bold),
                                ),
                              ),
                              const Spacer(),
                              TextButton(
                                style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(50, 24)),
                                onPressed: () {
                                  setState(() {
                                    _isLoggedIn = false;
                                    _currentUser = {
                                      'name': 'Guest User',
                                      'email': 'guest@diasporamall.com',
                                      'phone': '+234 803 456 7890',
                                      'isVerified': false,
                                      'role': 'buyer',
                                    };
                                  });
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(content: Text('You have signed out.')),
                                  );
                                },
                                child: const Text('Sign Out', style: TextStyle(color: Colors.red, fontSize: 11, fontWeight: FontWeight.bold)),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                )
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: const [
                        CircleAvatar(
                          radius: 24,
                          backgroundColor: Color(0xFFFFE0CC),
                          child: Icon(Icons.person, color: Color(0xFFFF6600), size: 28),
                        ),
                        SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('Welcome to Diaspora Mall', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                              SizedBox(height: 2),
                              Text('Sign in or register to post ads with photos, negotiate with sellers, and use Hub Escrow.', style: TextStyle(color: Colors.black54, fontSize: 11)),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: ElevatedButton(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFFFF6600),
                              padding: const EdgeInsets.symmetric(vertical: 10),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            ),
                            onPressed: () => _showAuthModal(initialRegister: false),
                            child: const Text('Sign In', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 12)),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: OutlinedButton(
                            style: OutlinedButton.styleFrom(
                              foregroundColor: const Color(0xFFFF6600),
                              side: const BorderSide(color: Color(0xFFFF6600)),
                              padding: const EdgeInsets.symmetric(vertical: 10),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                            ),
                            onPressed: () => _showAuthModal(initialRegister: true),
                            child: const Text('Register', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
        ),

        const SizedBox(height: 12),

        // Share Storefront Deep Link
        Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: [Colors.orange.shade50, Colors.amber.shade50]),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.orange.shade200),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Share Storefront & Skills Portfolio', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              const SizedBox(height: 2),
              const Text('Share your unique deep link on WhatsApp, Instagram & X', style: TextStyle(color: Colors.black54, fontSize: 11)),
              const SizedBox(height: 10),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFF6600)),
                  onPressed: () {
                    Clipboard.setData(const ClipboardData(text: 'https://diasporamall.com/?seller=diaspora-trader'));
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(content: Text('🔗 Storefront deep link copied to clipboard!')),
                    );
                  },
                  icon: const Icon(Icons.share, size: 16, color: Colors.white),
                  label: const Text('Copy Storefront Deep Link', style: TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold)),
                ),
              ),
            ],
          ),
        ),

        const SizedBox(height: 12),

        // Seller Monetization Dashboard & Plan Tiers
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: const Color(0xFF0F172A),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.workspace_premium, color: Colors.amber, size: 20),
                      const SizedBox(width: 6),
                      Text('Plan: $_currentPlanName', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
                    ],
                  ),
                  OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFFFF6600),
                      side: const BorderSide(color: Color(0xFFFF6600)),
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    ),
                    onPressed: _showUpgradePlansModal,
                    child: const Text('Upgrade Plan', style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(color: const Color(0xFF1E293B), borderRadius: BorderRadius.circular(8)),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Capacity', style: TextStyle(color: Colors.grey, fontSize: 10)),
                          Text('${_products.where((p) => p['mine'] == true && p['status'] != 'sold').length} / $_listingLimit Ads', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 12)),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(color: const Color(0xFF1E293B), borderRadius: BorderRadius.circular(8)),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Free Boosts', style: TextStyle(color: Colors.grey, fontSize: 10)),
                          Text('$_boostsRemaining Credits', style: const TextStyle(color: Colors.amber, fontWeight: FontWeight.bold, fontSize: 12)),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),

        const SizedBox(height: 12),

        // My listings manager
        MyListingsCard(
          listings: _products.where((p) => p['mine'] == true).toList(),
          boostsRemaining: _boostsRemaining,
          onPostAd: _showPostAdModal,
          onBoost: _boostListing,
          onTogglePause: (item) => setState(() {
            item['status'] = item['status'] == 'paused' ? 'approved' : 'paused';
          }),
          onMarkSold: (item) => setState(() => item['status'] = 'sold'),
          onDelete: (item) => setState(() => _products.remove(item)),
        ),
        const SizedBox(height: 12),

        // Pan-African language settings
        LanguageSettingsCard(currentLang: _lang, onChanged: _setLanguage),
        const SizedBox(height: 12),

        // Seller retention alerts
        RetentionAlertsCard(enabled: _notifyInteractedSellers, onChanged: _setNotifySellers),
        const SizedBox(height: 12),

        // CloudFlare secured account
        SecureAccountCard(
          isLoggedIn: _isLoggedIn,
          userName: _currentUser['name'] as String?,
          onTap: () => _showAuthModal(),
        ),
        const SizedBox(height: 12),

        // Simulated push notification system
        PushSimulatorCard(
          onPriceDrop: () {
            _showToast(
              title: '📉 Price Drop Alert!',
              body: 'Mercedes-Benz G-Class price dropped by ₦2,000,000!',
              isPriceDrop: true,
              productId: '1',
            );
            _addNotification(
              title: 'Price Drop Alert',
              message: 'Mercedes-Benz G-Class price dropped by ₦2,000,000!',
              type: 'price',
              productId: '1',
            );
          },
          onNewMessage: () {
            _showToast(
              title: '💬 New Message from Seller',
              body: 'Master G Autos sent you a message about Peugeot 508 2016.',
              isPriceDrop: false,
              productId: '2',
            );
            _addNotification(
              title: 'New Message from Seller',
              message: 'Master G Autos sent you a message about Peugeot 508 2016.',
              type: 'message',
              productId: '2',
            );
          },
        ),
        const SizedBox(height: 12),

        // Valid ID, secured address & GPS tracker
        IdentityCard(
          profile: _profile,
          onSave: (updated) {
            setState(() => _profile = updated);
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Profile successfully updated and identity verified!')),
            );
          },
        ),
        const SizedBox(height: 12),

        // Region / post / saved shortcuts
        Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.grey.shade200),
          ),
          child: Column(
            children: [
              ListTile(
                title: Text(_tr('changeRegion'), style: const TextStyle(fontSize: 13)),
                trailing: Text(_selectedCity, style: const TextStyle(color: Colors.grey, fontWeight: FontWeight.w600, fontSize: 12)),
                onTap: _showLocationPicker,
              ),
              const Divider(height: 1),
              ListTile(
                title: Text(_tr('postNewAd'), style: const TextStyle(fontSize: 13)),
                trailing: const Text('+ SELL', style: TextStyle(color: Color(0xFFFF6600), fontWeight: FontWeight.bold, fontSize: 12)),
                onTap: _showPostAdModal,
              ),
              const Divider(height: 1),
              ListTile(
                title: Text(_tr('savedAds'), style: const TextStyle(fontSize: 13)),
                trailing: Text('${_savedProductIds.length}', style: const TextStyle(color: Colors.grey)),
                onTap: () => setState(() => _currentIndex = 1),
              ),
              const Divider(height: 1),
              ListTile(
                title: Text(_tr('trustPolicy'), style: const TextStyle(fontSize: 13, color: Color(0xFFC2410C), fontWeight: FontWeight.bold)),
                trailing: const Text('🛡️'),
                onTap: () => _showInfo('Diaspora Mall Trust & Hub Verification', 'All items are physically inspected before payments are captured.'),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        ListTile(
          tileColor: Colors.white,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          leading: const Icon(Icons.policy, color: Color(0xFFFF6600)),
          title: const Text('Terms of Service & Privacy Policy', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
          trailing: const Icon(Icons.chevron_right),
          onTap: _showLegalSheet,
        ),
      ],
    );
  }

  // SIGN IN AND REGISTRATION MODAL
  void _showAuthModal({bool initialRegister = false}) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setAuthModalState) {
          bool isRegister = initialRegister;
          final emailCtrl = TextEditingController();
          final passwordCtrl = TextEditingController();
          final nameCtrl = TextEditingController();
          final phoneCtrl = TextEditingController();
          String role = 'seller';

          return StatefulBuilder(
            builder: (ctx, setInnerState) {
              return Container(
                decoration: const BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
                ),
                padding: EdgeInsets.only(
                  bottom: MediaQuery.of(ctx).viewInsets.bottom + 16,
                  left: 16,
                  right: 16,
                  top: 16,
                ),
                child: SingleChildScrollView(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(6),
                                decoration: BoxDecoration(
                                  color: const Color(0xFFFF6600).withOpacity(0.15),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: const Icon(Icons.shield, color: Color(0xFFFF6600), size: 20),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                isRegister ? 'Create Diaspora Account' : 'Sign In to Diaspora Mall',
                                style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                              ),
                            ],
                          ),
                          IconButton(
                            icon: const Icon(Icons.close),
                            onPressed: () => Navigator.pop(ctx),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        isRegister
                            ? 'Register to post ads, sell across Africa, and chat securely.'
                            : 'Access your saved ads, active listings, and escrow inspection deals.',
                        style: const TextStyle(fontSize: 12, color: Colors.grey),
                      ),
                      const SizedBox(height: 14),

                      // Tabs for Sign In / Register
                      Container(
                        decoration: BoxDecoration(
                          color: Colors.grey.shade100,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: InkWell(
                                onTap: () => setInnerState(() => isRegister = false),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(vertical: 8),
                                  decoration: BoxDecoration(
                                    color: !isRegister ? const Color(0xFFFF6600) : Colors.transparent,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Text(
                                    'Sign In',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 12,
                                      color: !isRegister ? Colors.white : Colors.black87,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                            Expanded(
                              child: InkWell(
                                onTap: () => setInnerState(() => isRegister = true),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(vertical: 8),
                                  decoration: BoxDecoration(
                                    color: isRegister ? const Color(0xFFFF6600) : Colors.transparent,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Text(
                                    'Register',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      fontWeight: FontWeight.bold,
                                      fontSize: 12,
                                      color: isRegister ? Colors.white : Colors.black87,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),

                      const SizedBox(height: 16),

                      if (isRegister) ...[
                        TextField(
                          controller: nameCtrl,
                          decoration: const InputDecoration(
                            labelText: 'Full Name / Business Store Name *',
                            prefixIcon: Icon(Icons.person),
                            border: OutlineInputBorder(),
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                          ),
                        ),
                        const SizedBox(height: 10),
                        TextField(
                          controller: phoneCtrl,
                          keyboardType: TextInputType.phone,
                          decoration: const InputDecoration(
                            labelText: 'Phone / WhatsApp (+234 / Diaspora) *',
                            prefixIcon: Icon(Icons.phone),
                            border: OutlineInputBorder(),
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                          ),
                        ),
                        const SizedBox(height: 10),
                        DropdownButtonFormField<String>(
                          value: role,
                          decoration: const InputDecoration(
                            labelText: 'Account Type *',
                            prefixIcon: Icon(Icons.badge),
                            border: OutlineInputBorder(),
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                          ),
                          items: const [
                            DropdownMenuItem(value: 'seller', child: Text('Seller / Artisan (Post Ads & Portfolio)')),
                            DropdownMenuItem(value: 'buyer', child: Text('Buyer (Shop & Escrow Inspect)')),
                          ],
                          onChanged: (v) => setInnerState(() => role = v!),
                        ),
                        const SizedBox(height: 10),
                      ],

                      TextField(
                        controller: emailCtrl,
                        keyboardType: TextInputType.emailAddress,
                        decoration: const InputDecoration(
                          labelText: 'Email Address *',
                          prefixIcon: Icon(Icons.email),
                          border: OutlineInputBorder(),
                          contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        ),
                      ),
                      const SizedBox(height: 10),

                      TextField(
                        controller: passwordCtrl,
                        obscureText: true,
                        decoration: const InputDecoration(
                          labelText: 'Password *',
                          prefixIcon: Icon(Icons.lock),
                          border: OutlineInputBorder(),
                          contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                        ),
                      ),
                      const SizedBox(height: 16),

                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFFFF6600),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          onPressed: () {
                            final email = emailCtrl.text.trim();
                            if (email.isEmpty) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(content: Text('Please enter your email address.')),
                              );
                              return;
                            }

                            final name = isRegister && nameCtrl.text.trim().isNotEmpty
                                ? nameCtrl.text.trim()
                                : (email.split('@').first);
                            final phone = isRegister && phoneCtrl.text.trim().isNotEmpty
                                ? phoneCtrl.text.trim()
                                : '+234 803 456 7890';

                            setState(() {
                              _isLoggedIn = true;
                              _currentUser = {
                                'name': name.isNotEmpty ? name : 'Verified Member',
                                'email': email,
                                'phone': phone,
                                'isVerified': true,
                                'role': role,
                              };
                            });

                            Navigator.pop(ctx);
                            ScaffoldMessenger.of(context).showSnackBar(
                              SnackBar(
                                backgroundColor: const Color(0xFF0A3D2E),
                                content: Text(isRegister
                                    ? '🎉 Account created! Welcome, ${_currentUser['name']}.'
                                    : '✓ Welcome back, ${_currentUser['name']}!'),
                              ),
                            );
                          },
                          child: Text(
                            isRegister ? 'Create Free Account' : 'Sign In Now',
                            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13),
                          ),
                        ),
                      ),

                      const SizedBox(height: 10),

                      // Fast Demo Login Button
                      SizedBox(
                        width: double.infinity,
                        child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(
                            foregroundColor: const Color(0xFF0A3D2E),
                            side: const BorderSide(color: Color(0xFF0A3D2E)),
                            padding: const EdgeInsets.symmetric(vertical: 10),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                          ),
                          onPressed: () {
                            setState(() {
                              _isLoggedIn = true;
                              _currentUser = {
                                'name': 'Adebayo Ogunlesi',
                                'email': 'adebayo.trader@diasporamall.com',
                                'phone': '+234 802 334 5590',
                                'isVerified': true,
                                'role': 'seller',
                              };
                            });
                            Navigator.pop(ctx);
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                backgroundColor: Color(0xFF0A3D2E),
                                content: Text('✓ Signed in as Verified Hub Seller: Adebayo Ogunlesi'),
                              ),
                            );
                          },
                          icon: const Icon(Icons.flash_on, color: Colors.amber, size: 18),
                          label: const Text('Instant Demo Login (Verified Trader)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 11)),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          );
        },
      ),
    );
  }

  // Guided three-step seller listing flow based on the Diaspora Mall web prototype.
  void _showPostAdModal() {
    final titleCtrl = TextEditingController();
    final priceCtrl = TextEditingController();
    final descriptionCtrl = TextEditingController();
    final cityCtrl = TextEditingController(text: _selectedCity.replaceAll(RegExp(r'\s*🇳🇬|\s*🇬🇭|\s*🇰🇪'), '').trim());
    int step = 1;
    String category = 'vehicles', condition = 'Brand New', country = 'Nigeria';
    String flag = '🇳🇬', verification = 'physical_hub', placement = 'free';
    bool submitting = false;
    final photos = <String>[];
    const orange = Color(0xFFFF6600), ink = Color(0xFF172033);
    const muted = Color(0xFF778294), line = Color(0xFFE3E8EF);
    final categories = _categories.where((c) =>
      !['post-ad', 'trending', 'skills-portfolios'].contains(c['id'])).toList();

    InputDecoration field(String hint, {Widget? prefix}) => InputDecoration(
      hintText: hint, prefixIcon: prefix, filled: true, fillColor: const Color(0xFFF8FAFC),
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 15),
      hintStyle: const TextStyle(color: Color(0xFF9AA3AF), fontSize: 13),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(13), borderSide: const BorderSide(color: line)),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(13), borderSide: const BorderSide(color: line)),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(13), borderSide: const BorderSide(color: orange, width: 1.5)),
    );
    Widget label(String value) => Padding(
      padding: const EdgeInsets.only(bottom: 7),
      child: Text(value, style: const TextStyle(color: ink, fontSize: 13, fontWeight: FontWeight.w800)),
    );

    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, refresh) {
          final used = _products.where((p) => p['mine'] == true &&
            (p['status'] == 'pending' || p['status'] == 'approved')).length;

          Future<void> addPhoto() async {
            final controller = TextEditingController();
            final url = await showDialog<String>(
              context: dialogContext,
              builder: (ctx) => AlertDialog(
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                title: const Text('Add product photo', style: TextStyle(fontWeight: FontWeight.w800)),
                content: TextField(controller: controller, keyboardType: TextInputType.url, autofocus: true,
                  decoration: field('Paste image URL (https://...)', prefix: const Icon(Icons.link_rounded))),
                actions: [
                  TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
                  FilledButton(style: FilledButton.styleFrom(backgroundColor: orange),
                    onPressed: () => Navigator.pop(ctx, controller.text.trim()), child: const Text('Add photo')),
                ],
              ),
            );
            controller.dispose();
            if (url == null || url.isEmpty) return;
            final parsed = Uri.tryParse(url);
            if (parsed == null || !['http', 'https'].contains(parsed.scheme) || parsed.host.isEmpty) {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Enter a valid image URL.')));
              return;
            }
            if (photos.length >= 10) {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('You can add up to 10 photos.')));
              return;
            }
            refresh(() => photos.add(url));
          }

          void advance() {
            if (step == 1) {
              final amount = num.tryParse(priceCtrl.text.replaceAll(',', '').trim()) ?? 0;
              if (titleCtrl.text.trim().isEmpty || amount <= 0) {
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Enter a product title and valid price.')));
                return;
              }
            }
            if (step == 2 && cityCtrl.text.trim().isEmpty) {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Enter the city or region.')));
              return;
            }
            refresh(() => step++);
          }

          Widget progress() => Row(children: List.generate(3, (i) => Expanded(child: Container(
            height: 4, margin: EdgeInsets.only(right: i == 2 ? 0 : 6),
            decoration: BoxDecoration(color: step > i ? orange : const Color(0xFFE7EBF0),
              borderRadius: BorderRadius.circular(9)),
          ))));

          Widget planBanner() => Container(
            padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 13),
            decoration: BoxDecoration(color: const Color(0xFFFFF9EF),
              border: Border.all(color: const Color(0xFFF3DDB7)), borderRadius: BorderRadius.circular(14)),
            child: Row(children: [
              const Icon(Icons.workspace_premium_rounded, color: Color(0xFFD58A22), size: 19),
              const SizedBox(width: 9),
              Expanded(child: Text.rich(TextSpan(children: [
                TextSpan(text: '$_currentPlanName: ', style: const TextStyle(fontWeight: FontWeight.w800, color: ink)),
                TextSpan(text: used.toString() + ' of $_listingLimit free listings used', style: const TextStyle(color: muted)),
              ]), style: const TextStyle(fontSize: 12))),
              if (used >= _listingLimit) TextButton(onPressed: () {
                Navigator.pop(dialogContext); _showUpgradePlansModal();
              }, child: const Text('Upgrade', style: TextStyle(color: orange, fontWeight: FontWeight.w800))),
            ]),
          );

          Widget stepOne() => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            label('Product title *'),
            TextField(controller: titleCtrl, textCapitalization: TextCapitalization.sentences,
              decoration: field('e.g. Toyota Corolla 2021 or Kente ceremonial cloth')),
            const SizedBox(height: 18),
            label('Category *'),
            DropdownButtonFormField<String>(
              value: category, isExpanded: true, decoration: field('Choose a category'),
              items: categories.map((c) => DropdownMenuItem<String>(
                value: c['id'] as String, child: Text(c['name'] as String, overflow: TextOverflow.ellipsis))).toList(),
              onChanged: (v) => refresh(() => category = v ?? category)),
            const SizedBox(height: 18),
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                label('Price (₦ NGN) *'),
                TextField(controller: priceCtrl, keyboardType: TextInputType.number,
                  decoration: field('e.g. 5500000', prefix: const Padding(
                    padding: EdgeInsets.all(13), child: Text('₦', style: TextStyle(fontWeight: FontWeight.w800, color: muted))))),
              ])),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                label('Condition *'),
                DropdownButtonFormField<String>(
                  value: condition, isExpanded: true, decoration: field('Condition'),
                  items: const [
                    DropdownMenuItem(value: 'Brand New', child: Text('Brand New')),
                    DropdownMenuItem(value: 'Foreign Used', child: Text('Foreign Used')),
                    DropdownMenuItem(value: 'Local Used', child: Text('Local Used')),
                    DropdownMenuItem(value: 'Refurbished', child: Text('Refurbished')),
                  ], onChanged: (v) => refresh(() => condition = v ?? condition)),
              ])),
            ]),
          ]);

          Widget selectCard(String value, String title, String detail, IconData icon) {
            final selected = verification == value;
            return InkWell(
              borderRadius: BorderRadius.circular(15), onTap: () => refresh(() => verification = value),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 160), padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(color: selected ? const Color(0xFFFFF8F1) : const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(15),
                  border: Border.all(color: selected ? orange : line, width: selected ? 1.6 : 1)),
                child: Row(children: [
                  Icon(icon, color: orange, size: 22), const SizedBox(width: 12),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: ink)),
                    const SizedBox(height: 3), Text(detail, style: const TextStyle(fontSize: 11, color: muted)),
                  ])),
                  Icon(selected ? Icons.radio_button_checked : Icons.radio_button_off,
                    color: selected ? orange : muted, size: 19),
                ]),
              ),
            );
          }

          Widget stepTwo() => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                label('Country *'),
                DropdownButtonFormField<String>(
                  value: country, isExpanded: true, decoration: field('Country'),
                  items: const [
                    DropdownMenuItem(value: 'Nigeria', child: Text('🇳🇬 Nigeria')),
                    DropdownMenuItem(value: 'Ghana', child: Text('🇬🇭 Ghana')),
                    DropdownMenuItem(value: 'Kenya', child: Text('🇰🇪 Kenya')),
                    DropdownMenuItem(value: 'United Kingdom', child: Text('🇬🇧 United Kingdom')),
                    DropdownMenuItem(value: 'United States', child: Text('🇺🇸 United States')),
                    DropdownMenuItem(value: 'Canada', child: Text('🇨🇦 Canada')),
                  ],
                  onChanged: (v) {
                    const flags = {'Nigeria':'🇳🇬','Ghana':'🇬🇭','Kenya':'🇰🇪','United Kingdom':'🇬🇧','United States':'🇺🇸','Canada':'🇨🇦'};
                    refresh(() { country = v ?? country; flag = flags[country] ?? '🌍'; });
                  }),
              ])),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                label('City / Region *'),
                TextField(controller: cityCtrl, textCapitalization: TextCapitalization.words,
                  decoration: field('e.g. Lagos, Ikeja')),
              ])),
            ]),
            const SizedBox(height: 22), label('Trust & verification method *'),
            selectCard('physical_hub', 'Physical Hub Check',
              'Inspection at a regional Diaspora Mall hub', Icons.business_rounded),
            const SizedBox(height: 10),
            selectCard('remote_reviewed', 'Remote Review',
              'Identity and listing documents reviewed remotely', Icons.verified_user_outlined),
            const SizedBox(height: 12),
            Container(padding: const EdgeInsets.all(13),
              decoration: BoxDecoration(color: const Color(0xFFF5F8FC), borderRadius: BorderRadius.circular(13)),
              child: const Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Icon(Icons.info_outline_rounded, color: Color(0xFF64748B), size: 18), SizedBox(width: 9),
                Expanded(child: Text('Your choice is a verification preference. Verification is not granted until moderation completes its checks.',
                  style: TextStyle(fontSize: 11, color: Color(0xFF64748B), height: 1.4))),
              ])),
          ]);

          Widget promotionCard(String value, String title, String price, String details, {bool recommended = false}) {
            final selected = placement == value;
            return InkWell(
              borderRadius: BorderRadius.circular(15), onTap: () => refresh(() => placement = value),
              child: Container(padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(color: selected ? const Color(0xFFF8FAFC) : Colors.white,
                  borderRadius: BorderRadius.circular(15),
                  border: Border.all(color: selected ? ink : (recommended ? const Color(0xFFF1D7B1) : line),
                    width: selected ? 1.5 : 1)),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: [
                    Icon(value == 'free' ? Icons.circle_outlined : Icons.workspace_premium_rounded,
                      color: value == 'free' ? muted : const Color(0xFFD59A27), size: 19),
                    const SizedBox(width: 9),
                    Expanded(child: Text(title, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: ink))),
                    Container(padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                      decoration: BoxDecoration(color: value == 'free' ? const Color(0xFFF1F4F8) : const Color(0xFFFFF0DA),
                        borderRadius: BorderRadius.circular(20)),
                      child: Text(price, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800,
                        color: value == 'free' ? ink : const Color(0xFFC87913)))),
                  ]),
                  const SizedBox(height: 8), Text(details, style: const TextStyle(fontSize: 11.5, color: muted, height: 1.45)),
                  if (recommended) const Padding(padding: EdgeInsets.only(top: 8),
                    child: Text('RECOMMENDED', style: TextStyle(color: orange, fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: .7))),
                ]),
              ),
            );
          }

          Widget stepThree() => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            label('Description & details'),
            TextField(controller: descriptionCtrl, minLines: 3, maxLines: 5,
              textCapitalization: TextCapitalization.sentences,
              decoration: field('Describe the product, specifications and condition...')),
            const SizedBox(height: 20),
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              label('Product images *'),
              Text(photos.length.toString() + '/10 added', style: const TextStyle(fontSize: 11, color: muted, fontWeight: FontWeight.w700)),
            ]),
            if (photos.isNotEmpty) Wrap(spacing: 9, runSpacing: 9, children: photos.asMap().entries.map((e) => Stack(children: [
              Container(width: 88, height: 88, clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(13), border: Border.all(color: line)),
                child: Image.network(e.value, fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => const Center(child: Icon(Icons.broken_image_outlined, color: muted)))),
              Positioned(top: 4, right: 4, child: InkWell(onTap: () => refresh(() => photos.removeAt(e.key)),
                child: Container(padding: const EdgeInsets.all(4),
                  decoration: const BoxDecoration(color: Color(0xFFE53935), shape: BoxShape.circle),
                  child: const Icon(Icons.delete_outline, color: Colors.white, size: 14)))),
              if (e.key == 0) const Positioned(left: 4, bottom: 4, child: DecoratedBox(
                decoration: BoxDecoration(color: orange, borderRadius: BorderRadius.all(Radius.circular(5))),
                child: Padding(padding: EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                  child: Text('COVER', style: TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.w900))))),
            ])).toList()),
            const SizedBox(height: 10),
            OutlinedButton.icon(onPressed: photos.length >= 10 ? null : addPhoto,
              icon: const Icon(Icons.add_photo_alternate_outlined, size: 18), label: const Text('Add photo URL'),
              style: OutlinedButton.styleFrom(foregroundColor: ink, side: const BorderSide(color: line),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)))),
            const SizedBox(height: 22), label('Visibility & front page placement *'),
            promotionCard('free', 'Standard Free Ad', 'Free (₦0)',
              'Listed in its selected category. Standard free listings are not placed in the homepage promotion feed.'),
            const SizedBox(height: 10),
            promotionCard('paid_homepage', 'Paid Front Page Promotion & VIP Spotlight', '₦3,500 / wk',
              'Request premium homepage placement and a featured seller profile for increased diaspora visibility.',
              recommended: true),
            const SizedBox(height: 14),
            Container(padding: const EdgeInsets.all(13),
              decoration: BoxDecoration(color: const Color(0xFFFFFBEB),
                border: Border.all(color: const Color(0xFFF5E6A8)), borderRadius: BorderRadius.circular(13)),
              child: const Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Icon(Icons.schedule_rounded, color: Color(0xFFB7791F), size: 19), SizedBox(width: 9),
                Expanded(child: Text('Every listing goes to Admin Moderation and stays unpublished until approved. Paid promotion requests also require payment confirmation.',
                  style: TextStyle(color: Color(0xFF8A5A18), fontSize: 11.5, height: 1.4))),
              ])),
          ]);

          void submit() {
            final amount = num.tryParse(priceCtrl.text.replaceAll(',', '').trim()) ?? 0;
            if (titleCtrl.text.trim().isEmpty || amount <= 0 || cityCtrl.text.trim().isEmpty || photos.isEmpty) {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                content: Text('Complete the required details and add at least one product photo.')));
              return;
            }
            if (used >= _listingLimit) {
              Navigator.pop(dialogContext); _showUpgradePlansModal(); return;
            }
            if (submitting) return;
            refresh(() => submitting = true);
            final submittedTitle = titleCtrl.text.trim();
            final seller = _isLoggedIn ? (_currentUser['name'] as String? ?? 'Diaspora Trader') : 'Diaspora Trader';
            final phone = _isLoggedIn ? (_currentUser['phone'] as String? ?? '') : '';
            final paid = placement == 'paid_homepage';
            final formatted = amount.toStringAsFixed(0).replaceAllMapped(
              RegExp(r'\B(?=(\d{3})+(?!\d))'), (m) => ',');
            final listing = <String, dynamic>{
              'id': 'user-' + DateTime.now().millisecondsSinceEpoch.toString(),
              'title': submittedTitle, 'price': '₦ ' + formatted, 'priceValue': amount,
              'negotiable': true, 'condition': condition,
              'location': cityCtrl.text.trim() + ', ' + country + ' ' + flag,
              'country': country, 'city': cityCtrl.text.trim(), 'category': category,
              'sellerTenure': 'NEW SELLER', 'seller': seller, 'phone': phone,
              'whatsapp': phone.replaceAll(RegExp(r'\D'), ''), 'badge': 'pending', 'mine': true,
              'isPromoted': false, 'isPaidPromotion': paid, 'promotionTier': placement,
              'promotionFee': paid ? 3500 : 0,
              'promotionPaymentStatus': paid ? 'awaiting_payment' : 'not_required',
              'promoType': paid ? 'Paid Front Page Promotion & VIP Spotlight' : null,
              'status': 'pending', 'isInspected': false, 'inspectionType': verification,
              'imageUrl': photos.first, 'images': List<String>.from(photos),
              'description': descriptionCtrl.text.trim(), 'createdAt': DateTime.now().toIso8601String(),
            };
            setState(() {
              _products.insert(0, listing); _selectedCategory = category;
              _currentIndex = 0; _isFullSkillsPageOpen = false;
            });
            Navigator.pop(dialogContext);
            showDialog<void>(context: context, builder: (successContext) => AlertDialog(
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
              contentPadding: const EdgeInsets.fromLTRB(24, 26, 24, 18),
              content: Column(mainAxisSize: MainAxisSize.min, children: [
                Container(width: 64, height: 64,
                  decoration: const BoxDecoration(color: Color(0xFFFFF2E8), shape: BoxShape.circle),
                  child: const Icon(Icons.hourglass_top_rounded, color: orange, size: 32)),
                const SizedBox(height: 16),
                const Text('Submitted for review', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: ink)),
                const SizedBox(height: 8),
                Text('Your listing "' + submittedTitle + '" has been sent to the moderation team. It will appear in the marketplace only after approval.',
                  textAlign: TextAlign.center, style: const TextStyle(color: muted, height: 1.45, fontSize: 13)),
                const SizedBox(height: 16),
                SizedBox(width: double.infinity, child: FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: orange, padding: const EdgeInsets.symmetric(vertical: 13)),
                  onPressed: () => Navigator.pop(successContext),
                  child: const Text('Done', style: TextStyle(fontWeight: FontWeight.w800)))),
              ]),
            ));
          }

          final height = MediaQuery.of(dialogContext).size.height;
          return Dialog(
            insetPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 18),
            backgroundColor: Colors.transparent,
            child: ConstrainedBox(constraints: BoxConstraints(maxWidth: 560, maxHeight: height * .92),
              child: Container(
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(25),
                  boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 30, offset: Offset(0, 14))]),
                clipBehavior: Clip.antiAlias,
                child: Column(children: [
                  Container(padding: const EdgeInsets.fromLTRB(19, 17, 12, 15),
                    color: const Color(0xFFFAF8F5),
                    child: Column(children: [
                      Row(children: [
                        Container(width: 38, height: 38,
                          decoration: BoxDecoration(color: const Color(0xFFFFEFE3), borderRadius: BorderRadius.circular(12)),
                          child: const Icon(Icons.auto_awesome_rounded, color: orange, size: 21)),
                        const SizedBox(width: 11),
                        const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text('Post an Ad / List Product', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900, color: ink)),
                          SizedBox(height: 3), Text('Create a listing in three simple steps', style: TextStyle(fontSize: 11.5, color: muted)),
                        ])),
                        IconButton(onPressed: () => Navigator.pop(dialogContext),
                          icon: const Icon(Icons.close_rounded, color: muted), tooltip: 'Close'),
                      ]),
                      const SizedBox(height: 14), progress(), const SizedBox(height: 8),
                      Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                        Text('STEP $step OF 3', style: const TextStyle(color: orange, fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1)),
                        const Text('SUBJECT TO ADMIN REVIEW', style: TextStyle(color: muted, fontSize: 9, fontWeight: FontWeight.w800, letterSpacing: .5)),
                      ]),
                    ])),
                  Expanded(child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(18, 17, 18, 18),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      planBanner(), const SizedBox(height: 20),
                      if (step == 1) stepOne(),
                      if (step == 2) stepTwo(),
                      if (step == 3) stepThree(),
                    ]))),
                  Container(padding: const EdgeInsets.fromLTRB(18, 12, 18, 12),
                    decoration: const BoxDecoration(color: Colors.white,
                      border: Border(top: BorderSide(color: Color(0xFFEFF1F4)))),
                    child: Row(children: [
                      if (step > 1) ...[
                        Expanded(flex: 2, child: OutlinedButton(
                          onPressed: submitting ? null : () => refresh(() => step--),
                          style: OutlinedButton.styleFrom(foregroundColor: ink, side: const BorderSide(color: line),
                            padding: const EdgeInsets.symmetric(vertical: 14),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13))),
                          child: const Text('Back', style: TextStyle(fontWeight: FontWeight.w800)))),
                        const SizedBox(width: 10),
                      ],
                      Expanded(flex: step == 1 ? 1 : 3, child: FilledButton(
                        onPressed: submitting ? null : (step < 3 ? advance : submit),
                        style: FilledButton.styleFrom(backgroundColor: orange, foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13))),
                        child: submitting
                          ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                          : Row(mainAxisAlignment: MainAxisAlignment.center, mainAxisSize: MainAxisSize.min, children: [
                              Flexible(child: Text(step == 1 ? 'Continue to Location & Hubs' :
                                step == 2 ? 'Next: Product Images' : 'Submit for Admin Review',
                                overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 12))),
                              const SizedBox(width: 7),
                              Icon(step == 3 ? Icons.check_circle_outline_rounded : Icons.arrow_forward_rounded, size: 17),
                            ]))),
                    ])),
                ]),
              )),
          );
        },
      ),
    ).whenComplete(() {
      titleCtrl.dispose(); priceCtrl.dispose(); descriptionCtrl.dispose(); cityCtrl.dispose();
    });
  }

  // ADMIN MODERATION MODAL
  void _showAdminModal() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) {
          final pending = _products.where((p) => p['status'] == 'pending').toList();

          return Container(
            height: 500,
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Admin Moderation Center', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(ctx)),
                  ],
                ),
                Text('Pending Ads Queue (${pending.length})', style: const TextStyle(color: Colors.grey, fontSize: 12)),
                const Divider(),
                if (pending.isEmpty)
                  const Expanded(
                    child: Center(
                      child: Text('No pending ads waiting for moderation.'),
                    ),
                  )
                else
                  Expanded(
                    child: ListView.builder(
                      itemCount: pending.length,
                      itemBuilder: (c, i) {
                        final item = pending[i];
                        return Card(
                          margin: const EdgeInsets.symmetric(vertical: 6),
                          child: Padding(
                            padding: const EdgeInsets.all(10),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(item['title'] as String, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                                Text('${item['price']} · Seller: ${item['seller']}', style: const TextStyle(color: Color(0xFFFF6600), fontSize: 11, fontWeight: FontWeight.bold)),
                                const SizedBox(height: 8),
                                Row(
                                  children: [
                                    ElevatedButton.icon(
                                      style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFF6600)),
                                      onPressed: () {
                                        setState(() {
                                          item['status'] = 'approved';
                                        });
                                        setSheetState(() {});
                                        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('✓ Ad approved and published live!')));
                                      },
                                      icon: const Icon(Icons.check, size: 16, color: Colors.white),
                                      label: const Text('Approve', style: TextStyle(color: Colors.white, fontSize: 11)),
                                    ),
                                    const SizedBox(width: 8),
                                    OutlinedButton.icon(
                                      style: OutlinedButton.styleFrom(foregroundColor: Colors.red),
                                      onPressed: () {
                                        setState(() {
                                          _products.removeWhere((p) => p['id'] == item['id']);
                                        });
                                        setSheetState(() {});
                                      },
                                      icon: const Icon(Icons.close, size: 16),
                                      label: const Text('Reject', style: TextStyle(fontSize: 11)),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }

  // SELLER PLANS MODAL
  void _showUpgradePlansModal() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => Container(
        height: 520,
        padding: const EdgeInsets.all(16),
        child: ListView(
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Seller Subscription Tiers', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(ctx)),
              ],
            ),
            const Text('Upgrade your listing capacity and get free monthly boosts', style: TextStyle(color: Colors.grey, fontSize: 12)),
            const SizedBox(height: 12),
            _buildPlanCard('Starter Seller', '₦4,900/mo', 20, 2, () {
              setState(() {
                _currentPlanName = 'Starter Seller';
                _listingLimit = 20;
                _boostsRemaining = 2;
              });
              Navigator.pop(ctx);
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('✓ Plan upgraded to Starter Seller!')));
            }),
            _buildPlanCard('Business Growth', '₦14,900/mo', 60, 6, () {
              setState(() {
                _currentPlanName = 'Business Growth';
                _listingLimit = 60;
                _boostsRemaining = 6;
              });
              Navigator.pop(ctx);
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('✓ Plan upgraded to Business Growth!')));
            }),
            _buildPlanCard('VIP Enterprise', '₦34,900/mo', 999, 15, () {
              setState(() {
                _currentPlanName = 'VIP Enterprise';
                _listingLimit = 999;
                _boostsRemaining = 15;
              });
              Navigator.pop(ctx);
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('✓ Plan upgraded to VIP Enterprise!')));
            }),
          ],
        ),
      ),
    );
  }

  Widget _buildPlanCard(String name, String price, int limit, int boosts, VoidCallback onSelect) {
    return Card(
      margin: const EdgeInsets.symmetric(vertical: 6),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                Text(price, style: const TextStyle(color: Color(0xFFFF6600), fontWeight: FontWeight.w900, fontSize: 12)),
                Text('Up to $limit listings · $boosts free boosts/mo', style: const TextStyle(color: Colors.grey, fontSize: 10)),
              ],
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFF6600)),
              onPressed: onSelect,
              child: const Text('Select', style: TextStyle(color: Colors.white, fontSize: 11)),
            ),
          ],
        ),
      ),
    );
  }

  void _showEscrowInfo() {
    showDialog(
      context: context,
      builder: (c) => AlertDialog(
        title: Row(
          children: const [
            Icon(Icons.shield, color: Color(0xFFFF6600)),
            SizedBox(width: 8),
            Text('Hub Escrow Protection'),
          ],
        ),
        content: const Text('All transactions on Diaspora Mall can be inspected at our physical inspection hubs in Lagos, Accra, Nairobi, London, and Atlanta before funds are released to sellers.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c), child: const Text('Understood')),
        ],
      ),
    );
  }

  void _showLegalSheet() {
    showModalBottomSheet(
      context: context,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.all(16),
        child: ListView(
          children: const [
            Text('Terms of Service & Privacy Policy', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            SizedBox(height: 12),
            Text('1. Freemium Marketplace: Basic listings are free for all verified sellers.'),
            SizedBox(height: 6),
            Text('2. Escrow Protection: Buyers can opt for Physical Hub inspection before funds release.'),
            SizedBox(height: 6),
            Text('3. Transparent Promotions: Promoted placements increase exposure across feeds without false guarantees.'),
            SizedBox(height: 6),
            Text('4. Data Privacy: Sellers contact and NIN information are encrypted and protected.'),
          ],
        ),
      ),
    );
  }

  void _showLocationPicker() {
    showModalBottomSheet(
      context: context,
      builder: (ctx) => ListView(
        children: [
          const Padding(
            padding: EdgeInsets.all(16),
            child: Text('Select Marketplace Hub Country', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ),
          ListTile(title: const Text('Lagos, Nigeria 🇳🇬 (Ikeja Hub)'), onTap: () { setState(() => _selectedCity = 'Lagos 🇳🇬'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Abuja, Nigeria 🇳🇬 (Garki Hub)'), onTap: () { setState(() => _selectedCity = 'Abuja 🇳🇬'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Accra, Ghana 🇬🇭 (Airport City Hub)'), onTap: () { setState(() => _selectedCity = 'Accra 🇬🇭'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Nairobi, Kenya 🇰🇪 (Westlands Hub)'), onTap: () { setState(() => _selectedCity = 'Nairobi 🇰🇪'); Navigator.pop(ctx); }),
          ListTile(title: const Text('London, UK 🇬🇧 (Diaspora Logistics Hub)'), onTap: () { setState(() => _selectedCity = 'London 🇬🇧'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Atlanta, US 🇺🇸 (Global Trade Center)'), onTap: () { setState(() => _selectedCity = 'Atlanta 🇺🇸'); Navigator.pop(ctx); }),
        ],
      ),
    );
  }
}

class ProductDetailView extends StatefulWidget {
  final Map<String, dynamic> item;
  final bool isSaved;
  final VoidCallback onToggleSave;

  const ProductDetailView({
    super.key,
    required this.item,
    required this.isSaved,
    required this.onToggleSave,
  });

  @override
  State<ProductDetailView> createState() => _ProductDetailViewState();
}

class _ProductDetailViewState extends State<ProductDetailView> {
  bool _showPhone = false;
  late bool _saved;
  bool _isPriceAlertActive = false;
  String _escrowStatus = 'ready'; // 'ready', 'held', 'released'
  int _countdownSeconds = 48 * 3600;

  // Verified Buyer Reviews
  final List<Map<String, dynamic>> _reviews = [
    {
      'author': 'Chinedu E.',
      'rating': 5,
      'date': '2 days ago',
      'comment': 'Inspected at Ikeja Hub. Condition was exactly as described. Very trustworthy seller!',
      'verifiedHub': true,
    },
    {
      'author': 'Amina K.',
      'rating': 5,
      'date': '1 week ago',
      'comment': 'Smooth escrow transaction. Funds were released after successful delivery and hub check.',
      'verifiedHub': true,
    },
  ];

  @override
  void initState() {
    super.initState();
    _saved = widget.isSaved;
  }

  List<String> get _images {
    final raw = widget.item['images'];
    if (raw is List && raw.isNotEmpty) {
      return List<String>.from(raw);
    }
    final single = widget.item['imageUrl'] as String?;
    return [single ?? 'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800'];
  }

  void _chatOnWhatsApp() {
    final sellerName = widget.item['seller'] as String? ?? 'Seller';
    final title = widget.item['title'] as String;
    final price = widget.item['price'] as String;
    final phone = (widget.item['phone'] as String? ?? '+2348023345590').replaceAll(RegExp(r'\D'), '');

    final prefilledMessage = 'Hello $sellerName, I am interested in buying "$title" ($price) listed on Diaspora Mall.\n\nProduct Link: https://diasporamall.com/?product=${widget.item['id']}\n\nIs this available for Hub inspection?';

    Clipboard.setData(ClipboardData(text: prefilledMessage));

    showDialog(
      context: context,
      builder: (c) => AlertDialog(
        title: Row(
          children: const [
            Icon(Icons.chat, color: Color(0xFF25D366)),
            SizedBox(width: 8),
            Text('Chat on WhatsApp'),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Seller WhatsApp: $phone', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            const SizedBox(height: 8),
            const Text('Pre-filled inquiry message copied to clipboard:', style: TextStyle(color: Colors.grey, fontSize: 11)),
            const SizedBox(height: 4),
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(color: Colors.grey.shade100, borderRadius: BorderRadius.circular(8)),
              child: Text(prefilledMessage, style: const TextStyle(fontSize: 10.5, fontStyle: FontStyle.italic)),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c), child: const Text('Close')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF25D366)),
            onPressed: () {
              Navigator.pop(c);
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('Launching WhatsApp with $sellerName...')),
              );
            },
            child: const Text('Launch WhatsApp', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  // FULL-SCREEN TAP-TO-ZOOM LIGHTBOX
  void _openTapToZoom(int initialIndex) {
    int activeIndex = initialIndex;
    final images = _images;
    final TransformationController transformController = TransformationController();

    showGeneralDialog(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Dismiss',
      barrierColor: Colors.black.withOpacity(0.95),
      pageBuilder: (dialogCtx, anim1, anim2) {
        return StatefulBuilder(
          builder: (dialogCtx, setZoomState) {
            return Scaffold(
              backgroundColor: Colors.transparent,
              body: SafeArea(
                child: Stack(
                  children: [
                    // Zoomable Image View
                    Center(
                      child: InteractiveViewer(
                        transformationController: transformController,
                        minScale: 1.0,
                        maxScale: 4.5,
                        child: Image.network(
                          images[activeIndex],
                          fit: BoxFit.contain,
                          errorBuilder: (_, __, ___) => const Icon(Icons.broken_image, color: Colors.white, size: 60),
                        ),
                      ),
                    ),

                    // Top Control Bar
                    Positioned(
                      top: 10,
                      left: 14,
                      right: 14,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.black54,
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: Text(
                              '${activeIndex + 1} of ${images.length}',
                              style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold),
                            ),
                          ),
                          Row(
                            children: [
                              IconButton(
                                icon: const Icon(Icons.zoom_out, color: Colors.white),
                                onPressed: () {
                                  transformController.value = Matrix4.identity();
                                  setZoomState(() {});
                                },
                              ),
                              IconButton(
                                icon: const Icon(Icons.zoom_in, color: Colors.white),
                                onPressed: () {
                                  transformController.value = Matrix4.identity()..scale(2.2);
                                  setZoomState(() {});
                                },
                              ),
                              const SizedBox(width: 4),
                              IconButton(
                                icon: const Icon(Icons.close, color: Colors.white, size: 26),
                                onPressed: () => Navigator.pop(dialogCtx),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),

                    // Navigation Arrows
                    if (images.length > 1) ...[
                      Positioned(
                        left: 10,
                        top: MediaQuery.of(dialogCtx).size.height / 2 - 30,
                        child: GestureDetector(
                          onTap: () {
                            setZoomState(() {
                              activeIndex = (activeIndex > 0 ? activeIndex - 1 : images.length - 1);
                              transformController.value = Matrix4.identity();
                            });
                          },
                          child: Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(color: Colors.black54, shape: BoxShape.circle),
                            child: const Icon(Icons.chevron_left, color: Colors.white, size: 28),
                          ),
                        ),
                      ),
                      Positioned(
                        right: 10,
                        top: MediaQuery.of(dialogCtx).size.height / 2 - 30,
                        child: GestureDetector(
                          onTap: () {
                            setZoomState(() {
                              activeIndex = (activeIndex < images.length - 1 ? activeIndex + 1 : 0);
                              transformController.value = Matrix4.identity();
                            });
                          },
                          child: Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(color: Colors.black54, shape: BoxShape.circle),
                            child: const Icon(Icons.chevron_right, color: Colors.white, size: 28),
                          ),
                        ),
                      ),
                    ],

                    // Bottom Thumbnail Strip
                    Positioned(
                      bottom: 16,
                      left: 16,
                      right: 16,
                      child: Container(
                        height: 60,
                        alignment: Alignment.center,
                        child: SingleChildScrollView(
                          scrollDirection: Axis.horizontal,
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: images.asMap().entries.map((entry) {
                              final idx = entry.key;
                              final url = entry.value;
                              final isCurrent = idx == activeIndex;
                              return GestureDetector(
                                onTap: () {
                                  setZoomState(() {
                                    activeIndex = idx;
                                    transformController.value = Matrix4.identity();
                                  });
                                },
                                child: Container(
                                  width: 50,
                                  height: 50,
                                  margin: const EdgeInsets.symmetric(horizontal: 4),
                                  decoration: BoxDecoration(
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(
                                      color: isCurrent ? const Color(0xFFFF6600) : Colors.white38,
                                      width: isCurrent ? 2.5 : 1,
                                    ),
                                    image: DecorationImage(image: NetworkImage(url), fit: BoxFit.cover),
                                  ),
                                ),
                              );
                            }).toList(),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          },
        );
      },
    );
  }

  // MASONRY GRID HERO SECTION
  Widget _buildMasonryPhotoGrid() {
    final images = _images;

    if (images.length == 1) {
      return GestureDetector(
        onTap: () => _openTapToZoom(0),
        child: Stack(
          children: [
            Image.network(
              images[0],
              height: 260,
              width: double.infinity,
              fit: BoxFit.cover,
              errorBuilder: (_, __, ___) => Container(height: 260, color: Colors.grey.shade200, child: const Icon(Icons.image, size: 48)),
            ),
            Positioned(
              top: 10,
              right: 10,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(color: Colors.black.withOpacity(0.75), borderRadius: BorderRadius.circular(12)),
                child: Row(
                  children: const [
                    Icon(Icons.zoom_in, color: Color(0xFFFF6600), size: 14),
                    SizedBox(width: 4),
                    Text('Tap to Zoom', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                  ],
                ),
              ),
            ),
          ],
        ),
      );
    } else if (images.length == 2) {
      return SizedBox(
        height: 260,
        child: Row(
          children: [
            Expanded(
              child: GestureDetector(
                onTap: () => _openTapToZoom(0),
                child: Image.network(images[0], errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFEDEDED), child: Center(child: Icon(Icons.image_not_supported_outlined, color: Colors.grey, size: 36))), height: 260, fit: BoxFit.cover),
              ),
            ),
            const SizedBox(width: 2),
            Expanded(
              child: GestureDetector(
                onTap: () => _openTapToZoom(1),
                child: Image.network(images[1], errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFEDEDED), child: Center(child: Icon(Icons.image_not_supported_outlined, color: Colors.grey, size: 36))), height: 260, fit: BoxFit.cover),
              ),
            ),
          ],
        ),
      );
    } else {
      // 3+ Images Asymmetric Masonry Grid
      return SizedBox(
        height: 270,
        child: Row(
          children: [
            // Featured Large View (2 flex)
            Expanded(
              flex: 2,
              child: GestureDetector(
                onTap: () => _openTapToZoom(0),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    Image.network(images[0], errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFEDEDED), child: Center(child: Icon(Icons.image_not_supported_outlined, color: Colors.grey, size: 36))), fit: BoxFit.cover),
                    Positioned(
                      top: 10,
                      left: 10,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
                        decoration: BoxDecoration(color: const Color(0xFFFF6600), borderRadius: BorderRadius.circular(8)),
                        child: const Text('Featured View', style: TextStyle(color: Colors.white, fontSize: 9.5, fontWeight: FontWeight.bold)),
                      ),
                    ),
                    Positioned(
                      bottom: 8,
                      left: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(6)),
                        child: Row(
                          children: const [
                            Icon(Icons.zoom_in, color: Colors.white, size: 12),
                            SizedBox(width: 2),
                            Text('Tap to Zoom', style: TextStyle(color: Colors.white, fontSize: 9.5)),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 2),
            // Side Stack (1 flex)
            Expanded(
              flex: 1,
              child: Column(
                children: [
                  Expanded(
                    child: GestureDetector(
                      onTap: () => _openTapToZoom(1),
                      child: SizedBox(
                        width: double.infinity,
                        child: Image.network(images[1], errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFEDEDED), child: Center(child: Icon(Icons.image_not_supported_outlined, color: Colors.grey, size: 36))), fit: BoxFit.cover),
                      ),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Expanded(
                    child: GestureDetector(
                      onTap: () => _openTapToZoom(2),
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          Image.network(images[2], errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFEDEDED), child: Center(child: Icon(Icons.image_not_supported_outlined, color: Colors.grey, size: 36))), fit: BoxFit.cover),
                          if (images.length > 3)
                            Container(
                              color: Colors.black54,
                              child: Center(
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    const Icon(Icons.photo_library, color: Color(0xFFFF6600), size: 18),
                                    Text(
                                      '+${images.length - 3} Photos',
                                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 11),
                                    ),
                                    const Text('View All', style: TextStyle(color: Colors.white70, fontSize: 9.5)),
                                  ],
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      );
    }
  }

  void _showWriteReviewModal() {
    final commentCtrl = TextEditingController();
    final nameCtrl = TextEditingController();
    int rating = 5;

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setRevState) {
          return Padding(
            padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom, left: 16, right: 16, top: 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Write a Verified Review', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(ctx)),
                  ],
                ),
                TextField(controller: nameCtrl, decoration: const InputDecoration(labelText: 'Your Name *', border: OutlineInputBorder())),
                const SizedBox(height: 10),
                Row(
                  children: [
                    const Text('Rating: ', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                    ...List.generate(5, (index) {
                      return IconButton(
                        icon: Icon(
                          index < rating ? Icons.star : Icons.star_border,
                          color: Colors.amber,
                          size: 24,
                        ),
                        onPressed: () => setRevState(() => rating = index + 1),
                      );
                    }),
                  ],
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: commentCtrl,
                  maxLines: 2,
                  decoration: const InputDecoration(labelText: 'Review & Hub Experience *', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFF6600)),
                    onPressed: () {
                      if (commentCtrl.text.trim().isNotEmpty) {
                        setState(() {
                          _reviews.insert(0, {
                            'author': nameCtrl.text.trim().isNotEmpty ? nameCtrl.text.trim() : 'Verified Buyer',
                            'rating': rating,
                            'date': 'Just now',
                            'comment': commentCtrl.text.trim(),
                            'verifiedHub': true,
                          });
                        });
                        Navigator.pop(ctx);
                        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('✓ Verified review submitted!')));
                      }
                    },
                    child: const Text('Submit Review', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                  ),
                ),
                const SizedBox(height: 12),
              ],
            ),
          );
        },
      ),
    );
  }

  void _showReportSellerDialog() {
    int selectedReason = 0;
    final reasons = [
      'Counterfeit / Misleading item condition',
      'Seller requested advance payment outside escrow',
      'Refused Hub physical inspection',
      'Incorrect pricing or phone contact',
    ];

    showDialog(
      context: context,
      builder: (c) => StatefulBuilder(
        builder: (c, setRepState) => AlertDialog(
          title: Row(
            children: const [
              Icon(Icons.flag, color: Colors.red),
              SizedBox(width: 8),
              Text('Report Seller / Ad', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: reasons.asMap().entries.map((e) {
              return RadioListTile<int>(
                dense: true,
                title: Text(e.value, style: const TextStyle(fontSize: 12)),
                value: e.key,
                groupValue: selectedReason,
                onChanged: (v) => setRepState(() => selectedReason = v!),
              );
            }).toList(),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(c), child: const Text('Cancel')),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
              onPressed: () {
                Navigator.pop(c);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('✓ Report submitted to Diaspora Mall Trust & Safety.')),
                );
              },
              child: const Text('Submit Report', style: TextStyle(color: Colors.white)),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;

    return Scaffold(
      appBar: AppBar(
        title: Text(item['title'] as String, style: const TextStyle(fontSize: 14)),
        actions: [
          IconButton(
            icon: const Icon(Icons.share),
            onPressed: () {
              Clipboard.setData(ClipboardData(text: 'https://diasporamall.com/?product=${item['id']}'));
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('🔗 Link copied to clipboard!')));
            },
          ),
          IconButton(
            icon: Icon(_saved ? Icons.bookmark : Icons.bookmark_outline),
            onPressed: () {
              setState(() => _saved = !_saved);
              widget.onToggleSave();
            },
          ),
        ],
      ),
      body: ListView(
        children: [
          // IMMERSIVE MASONRY PHOTO GRID
          _buildMasonryPhotoGrid(),

          Container(
            color: Colors.white,
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(item['location'] as String, style: const TextStyle(fontSize: 12, color: Colors.grey)),
                    if (item['isPromoted'] == true)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(color: Colors.orange.shade100, borderRadius: BorderRadius.circular(4)),
                        child: const Text('🔥 Promoted Ad', style: TextStyle(fontSize: 10, color: Color(0xFFFF6600), fontWeight: FontWeight.bold)),
                      ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(item['title'] as String, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(item['price'] as String, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Color(0xFFFF6600))),
                    OutlinedButton.icon(
                      style: OutlinedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        side: BorderSide(color: _isPriceAlertActive ? Colors.amber : Colors.grey.shade400),
                        backgroundColor: _isPriceAlertActive ? Colors.amber.shade50 : Colors.transparent,
                      ),
                      onPressed: () {
                        setState(() => _isPriceAlertActive = !_isPriceAlertActive);
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text(_isPriceAlertActive ? '🔔 Price alert set for ${item['title']}!' : 'Price alert removed.')),
                        );
                      },
                      icon: Icon(Icons.notifications_active, size: 14, color: _isPriceAlertActive ? Colors.amber.shade800 : Colors.grey),
                      label: Text(
                        _isPriceAlertActive ? 'Alert Active' : 'Set Price Alert',
                        style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.bold, color: _isPriceAlertActive ? Colors.amber.shade900 : Colors.black87),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                // Main Contact & WhatsApp Buttons
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF25D366),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        ),
                        onPressed: _chatOnWhatsApp,
                        icon: const Icon(Icons.chat, size: 18),
                        label: const Text('Chat on WhatsApp', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFFFF6600),
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        ),
                        onPressed: () {
                          setState(() => _showPhone = !_showPhone);
                        },
                        icon: const Icon(Icons.phone, size: 18),
                        label: Text(_showPhone ? (item['phone'] as String? ?? '+234 802 334 5590') : 'Show Contact', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 16),
                const Divider(),

                // Escrow Hub Inspection Notice & Countdown
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.orange.shade50,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: Colors.orange.shade200),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: const [
                          Icon(Icons.shield_outlined, color: Color(0xFFFF6600), size: 20),
                          SizedBox(width: 8),
                          Text('Diaspora Hub Escrow Protection', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Color(0xFFFF6600))),
                        ],
                      ),
                      const SizedBox(height: 4),
                      const Text(
                        'Funds are held securely until you physically inspect and approve the item at your local Diaspora Hub.',
                        style: TextStyle(fontSize: 11, color: Colors.black87),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('Inspection Window:', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 11)),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(color: Colors.black87, borderRadius: BorderRadius.circular(6)),
                            child: const Text('47h 58m remaining', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),
                const Text('Description', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                Text(item['description'] as String? ?? 'Authentic item on Diaspora Mall.', style: const TextStyle(fontSize: 12, color: Colors.black87, height: 1.4)),

                if (item['specs'] != null) ...[
                  const SizedBox(height: 16),
                  const Text('Specifications', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 6),
                  ...(item['specs'] as Map<String, dynamic>).entries.map((e) => Padding(
                    padding: const EdgeInsets.symmetric(vertical: 3),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(e.key, style: const TextStyle(color: Colors.grey, fontSize: 11)),
                        Text('${e.value}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 11)),
                      ],
                    ),
                  )),
                ],

                const SizedBox(height: 16),
                const Text('Seller Information', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const CircleAvatar(backgroundColor: Color(0xFFFF6600), child: Icon(Icons.store, color: Colors.white)),
                  title: Text(item['seller'] as String? ?? 'Verified Seller', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  subtitle: Text('${item['sellerTenure']} · 99% positive feedback', style: const TextStyle(fontSize: 11, color: Colors.grey)),
                ),

                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Verified Buyer Reviews', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                    TextButton(
                      onPressed: _showWriteReviewModal,
                      child: const Text('+ Write a Review', style: TextStyle(color: Color(0xFFFF6600), fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
                ..._reviews.map((r) => Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(color: Colors.grey.shade50, borderRadius: BorderRadius.circular(10), border: Border.all(color: Colors.grey.shade200)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(r['author'] as String, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 11.5)),
                          Row(
                            children: List.generate(r['rating'] as int, (_) => const Icon(Icons.star, color: Colors.amber, size: 14)),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(r['comment'] as String, style: const TextStyle(fontSize: 11, color: Colors.black87)),
                    ],
                  ),
                )),

                const SizedBox(height: 10),
                Center(
                  child: TextButton.icon(
                    onPressed: _showReportSellerDialog,
                    icon: const Icon(Icons.flag_outlined, color: Colors.red, size: 16),
                    label: const Text('Report Seller or Listing', style: TextStyle(color: Colors.red, fontSize: 11, fontWeight: FontWeight.bold)),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: Container(
        padding: const EdgeInsets.all(10),
        color: Colors.white,
        child: Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: () {
                  setState(() => _showPhone = !_showPhone);
                },
                icon: const Icon(Icons.call, size: 16),
                label: Text(_showPhone ? (item['phone'] as String? ?? 'Call') : 'Call Seller', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              flex: 2,
              child: ElevatedButton.icon(
                style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF25D366), foregroundColor: Colors.white),
                onPressed: _chatOnWhatsApp,
                icon: const Icon(Icons.chat, size: 16),
                label: const Text('Chat on WhatsApp', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

