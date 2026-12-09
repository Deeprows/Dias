import 'dart:async';
import 'dart:convert';
import 'dart:io' show File;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';
import 'package:file_picker/file_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:speech_to_text/speech_to_text.dart' as stt;

import 'auth_screens.dart';
import 'home_widgets.dart';
import 'i18n.dart';
import 'image_upload.dart';
import 'dias_api.dart';
import 'profile_widgets.dart';
import 'category_landing.dart';
import 'sell_support_pages.dart';
import 'admin_pdf_preview.dart';
import 'sponsored_partner_page.dart';
import 'dias_policy_pages.dart';
import 'product_discussion.dart';

const Color kBrandOrange = Color(0xFFFF6600);
const Color kBrandOrangeDark = Color(0xFFE85A00);
const Color kPageBackground = Color(0xFFF7F5F1);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Portrait-only keeps the layout stable (no re-flow / shifting on rotate).
  await initializeDiasFirebase().catchError((_) {});
  ImageUploader.authTokenProvider = DiasApi.sessionToken;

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
          backgroundColor: Colors.white,
          foregroundColor: Color(0xFF17191F),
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

class _SellerVerificationCard extends StatelessWidget {
  const _SellerVerificationCard({required this.status, required this.profileImage, required this.onTap});
  final String status;
  final String profileImage;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final approved = status == 'approved';
    final pending = status == 'pending_review';
    final rejected = status == 'rejected';
    final label = approved ? 'Approved' : pending ? 'Pending review' : rejected ? 'Rejected – update required' : 'Not submitted';
    final description = approved
        ? 'Your seller profile is approved. Your profile photo is saved.'
        : pending
            ? 'Your documents are with the Dias review team. Return here to track progress.'
            : rejected
                ? 'Your application needs attention. Update your details and submit it again.'
                : 'Complete your details, add a profile photo and submit your ID when ready.';
    final color = approved ? const Color(0xFF15803D) : rejected ? Colors.red.shade700 : const Color(0xFFFF6600);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFECE7E0))),
      child: Row(children: [
        CircleAvatar(radius: 25,
          backgroundColor: const Color(0xFFFFF1E6),
          backgroundImage: profileImage.startsWith('http') ? NetworkImage(profileImage) : null,
          child: profileImage.startsWith('http') ? null : const Icon(Icons.verified_user_outlined, color: Color(0xFFFF6600))),
        const SizedBox(width: 12),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('Seller profile & verification', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
          const SizedBox(height: 4),
          Text(label, style: TextStyle(color: color, fontWeight: FontWeight.w800, fontSize: 11)),
          const SizedBox(height: 3),
          Text(description, style: const TextStyle(color: Color(0xFF73777F), fontSize: 10.5, height: 1.35)),
        ])),
        IconButton(tooltip: 'Open seller verification', onPressed: onTap,
          icon: const Icon(Icons.chevron_right, color: Color(0xFFFF6600))),
      ]),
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
  final TextEditingController _homeSearchController = TextEditingController();
  final stt.SpeechToText _speech = stt.SpeechToText();
  bool _voiceSearchListening = false;
  bool _speechInitialized = false;
  String _selectedCategory = 'All';
  String _selectedSubcategory = '';
  RangeValues _priceRange = const RangeValues(0, 70000000);
  bool _showPriceFilter = false;
  final Map<String, String> _specFilters = {};
  final Set<String> _savedProductIds = {};
  bool _isAdmin = false;
  List<Map<String, dynamic>> _sponsoredPartners = [];

  // Authentication State
  bool _isLoggedIn = false;
  Map<String, dynamic> _currentUser = {
    'uid': '',
    'name': '',
    'email': '',
    'phone': '',
    'isVerified': false,
    'sellerVerificationStatus': 'not_submitted',
    'role': 'buyer',
  };

  // Skills & Portfolios state
  bool _isFullSkillsPageOpen = false;
  String _skillsCategoryFilter = 'all';
  int _skillsCurrentPage = 1;

  // Seller Subscription Plan state
  String _currentPlanName = 'Free Basic Seller';
  int _listingLimit = 5;
  int _boostsRemaining = 0;

  // Language, toasts, notifications & profile state
  String _lang = 'en';
  bool _isListView = false;
  bool _freshAdded = false;
  String _sortBy = 'recommended';
  Map<String, dynamic>? _pushToast;
  Timer? _toastTimer;
  Timer? _notificationTimer;
  Timer? _conversationTimer;
  bool _hasLoadedNotifications = false;

  final List<AppNotification> _notifications = [];

  Map<String, String> _profile = {
    'name': '',
    'phone': '',
    'idType': '',
    'idNumber': '',
    'address': '',
    'gps': '',
  };

  String _tr(String key) => AppStrings.of(_lang, key);
  int get _unreadCount => _notifications.where((n) => !n.read).length;
  bool get _isFrontPage => _selectedCategory == 'All';

  @override
  void initState() {
    super.initState();
    _loadSponsoredPartners();
    _loadPrefs();
    _restoreDiasSession();
    _loadProfessionalProfiles();
    _notificationTimer = Timer.periodic(const Duration(seconds: 20), (_) => _loadNotifications());
    _conversationTimer = Timer.periodic(const Duration(seconds: 6), (_) => _loadConversations());
  }

  @override
  void dispose() {
    _toastTimer?.cancel();
    _notificationTimer?.cancel();
    _conversationTimer?.cancel();
    _homeSearchController.dispose();
    if (_voiceSearchListening) _speech.stop();
    super.dispose();
  }

  Future<void> _startVoiceSearch() async {
    if (_voiceSearchListening) {
      await _speech.stop();
      if (mounted) setState(() => _voiceSearchListening = false);
      return;
    }
    try {
      if (!_speechInitialized) {
        _speechInitialized = await _speech.initialize(
          onStatus: (status) {
            if (!mounted) return;
            if (status == 'done' || status == 'notListening') {
              setState(() => _voiceSearchListening = false);
            }
          },
          onError: (error) {
            if (!mounted) return;
            setState(() => _voiceSearchListening = false);
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text(error.errorMsg.isNotEmpty
                  ? 'Voice search: ${error.errorMsg}'
                  : 'Voice search could not hear you. Please try again.')),
            );
          },
        );
      }
      if (!_speechInitialized) {
        if (mounted) ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Speech recognition is unavailable on this device.')),
        );
        return;
      }
      if (!mounted) return;
      setState(() => _voiceSearchListening = true);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Listening… Say the product you want to find.'), duration: Duration(seconds: 2)),
      );
      await _speech.listen(
        listenFor: const Duration(seconds: 20),
        pauseFor: const Duration(seconds: 3),
        localeId: 'en_US',
        onResult: (result) {
          final words = result.recognizedWords.trim();
          if (words.isEmpty || !mounted) return;
          setState(() {
            _homeSearchController.value = TextEditingValue(
              text: words,
              selection: TextSelection.collapsed(offset: words.length),
            );
            _searchQuery = words;
            _selectedCategory = 'All';
          });
          if (result.finalResult) {
            _speech.stop();
            if (mounted) ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text('Showing products matching "$words".')),
            );
          }
        },
      );
    } catch (error) {
      if (mounted) {
        setState(() => _voiceSearchListening = false);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not start voice search. Check microphone permission and try again.')),
        );
      }
    }
  }

  Future<void> _loadSponsoredPartners() async {
    try {
      final raw = await rootBundle.loadString('assets/data/sponsored_partners.json');
      final decoded = jsonDecode(raw);
      final rows = decoded is List ? decoded : (decoded is Map ? decoded['partners'] as List? ?? [] : []);
      final partners = rows.whereType<Map>().map((row) => Map<String, dynamic>.from(row))
          .where((row) => row['status'] == 'active').toList();
      if (mounted) setState(() => _sponsoredPartners = partners);
    } catch (error) {
      debugPrint('Sponsored partner data could not be loaded: $error');
    }
  }

  void _openSponsoredPartner(Map<String, dynamic> partner) {
    Navigator.of(context).push(MaterialPageRoute<void>(
      builder: (_) => SponsoredPartnerPage(partner: partner),
    ));
  }

  Future<void> _restoreDiasSession() async {
    try {
      final result = await DiasApi.me();
      final user = Map<String, dynamic>.from(result['user'] as Map);
      if (!mounted) return;
      setState(() {
        _isLoggedIn = true;
        _isAdmin = user['role'] == 'admin';
        _currentUser = {
          'uid': user['uid'] ?? user['id'],
          'name': user['displayName'] ?? '',
          'email': user['email'] ?? '',
          'phone': user['phone'] ?? '',
          'isVerified': user['emailVerified'] == true,
          'sellerVerificationStatus': user['sellerVerificationStatus'] ?? 'not_submitted',
          'role': user['role'] ?? 'buyer',
          'profileImage': user['photoURL'] ?? '',
          'address': user['address'] ?? '',
          'country': user['countryCode'] ?? 'NG',
          'profession': user['profession'] ?? '',
        };
        _profile['name'] = _currentUser['name'] as String;
        _profile['phone'] = _currentUser['phone'] as String;
        _profile['address'] = _currentUser['address'] as String;
      });
      await _loadMarketplace();
      await _loadSavedListings();
      await _loadSellerSubscription();
      await _loadNotifications();
      await _loadConversations();
    } on DiasApiException catch (error) {
      if (error.statusCode != 401 && mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.message)));
      }
      if (mounted) await _loadMarketplace();
    } catch (_) {
      if (mounted) await _loadMarketplace();
    }
  }

  Future<void> _loadProfessionalProfiles() async {
    try {
      final result = await DiasApi.fetchProfessionalProfiles();
      final rows = List<Map<String, dynamic>>.from(result['profiles'] as List? ?? []);
      final profiles = rows.map((row) {
        final countryCode = (row['countryCode'] ?? 'NG').toString().toUpperCase();
        final country = countryCode == 'NG' ? 'Nigeria' : countryCode == 'GB' ? 'United Kingdom' : countryCode == 'US' ? 'United States' : countryCode;
        final rating = (row['rating'] as num?)?.toDouble() ?? 0;
        final jobs = (row['completedJobs'] as num?)?.toInt() ?? 0;
        final verified = row['isVerified'] == true;
        final profession = (row['profession'] ?? 'Professional').toString();
        final category = (row['categoryId'] ?? 'services').toString();
        final badge = verified
            ? (rating >= 4.9 && jobs >= 30 ? 'Top Rated Specialist' : 'Verified Professional')
            : 'Profile Submitted';
        final level = verified
            ? (rating >= 4.9 && jobs >= 30 ? 'Master Specialist (Level 5)' : 'Skilled Professional (Level 3)')
            : 'Verification pending';
        final projects = List<Map<String, dynamic>>.from((row['projects'] as List? ?? []).whereType<Map>());
        final portfolioImages = List<String>.from((row['portfolioImages'] as List? ?? []).map((v) => v.toString()));
        return <String, dynamic>{
          'id': (row['id'] ?? '').toString(),
          'userId': (row['userId'] ?? '').toString(),
          'name': (row['name'] ?? 'Dias Professional').toString(),
          'profession': profession,
          'category': category,
          'bio': (row['bio'] ?? '').toString(),
          'avatar': (row['avatar'] ?? '').toString(),
          'location': [row['city'], country].where((v) => v != null && v.toString().isNotEmpty).join(', '),
          'experience': (row['yearsExperience'] ?? '').toString(),
          'rating': rating,
          'jobs': jobs,
          'isVerified': verified,
          'skillBadge': badge,
          'skillLevel': level,
          'phone': (row['phone'] ?? '').toString(),
          'whatsapp': (row['whatsapp'] ?? row['phone'] ?? '').toString(),
          'linkedinUrl': (row['linkedinUrl'] ?? '').toString(),
          'linkedin': (row['linkedinUrl'] ?? '').toString(),
          'portfolioImages': portfolioImages,
          'portfolio': portfolioImages.isNotEmpty ? portfolioImages : projects.expand((project) => List<String>.from((project['imageUrls'] as List? ?? []).map((v) => v.toString()))).toList(),
          'projects': projects,
          'status': (row['status'] ?? 'pending_review').toString(),
          'countryCode': countryCode,
        };
      }).where((profile) => (profile['id'] as String).isNotEmpty).toList();
      if (!mounted) return;
      setState(() {
        _skills
          ..clear()
          ..addAll(profiles);
      });
    } catch (_) {
      // Keep the directory usable when the API is temporarily unavailable.
    }
  }

  Future<void> _loadMarketplace() async {
    try {
      final publicResult = _isAdmin
          ? await DiasApi.fetchAdminListings()
          : await DiasApi.fetchListings();
      final publicRows = List<Map<String, dynamic>>.from(publicResult['listings'] as List? ?? []);
      var ownRows = <Map<String, dynamic>>[];
      if (_isLoggedIn && !_isAdmin) {
        final ownResult = await DiasApi.fetchListings(mine: true);
        ownRows = List<Map<String, dynamic>>.from(ownResult['listings'] as List? ?? []);
      }
      final byId = <String, Map<String, dynamic>>{};
      for (final row in [...publicRows, ...ownRows]) {
        final id = row['id']?.toString() ?? '';
        if (id.isEmpty) continue;
        final seller = row['seller'] is Map ? Map<String, dynamic>.from(row['seller'] as Map) : <String, dynamic>{};
        final images = List<String>.from((row['images'] as List? ?? []).map((value) => value.toString()));
        final priceMinor = (row['price_minor'] as num?)?.toDouble() ?? 0;
        final priceValue = priceMinor / 100;
        final currency = (row['currency'] ?? 'NGN').toString();
        final ownerId = (row['owner_id'] ?? '').toString();
        final city = (row['city'] ?? '').toString();
        final countryCode = (row['country_code'] ?? 'NG').toString();
        Map<String, dynamic> attributes = {};
        final rawAttributes = row['attributes_json'] ?? row['attributes'];
        if (rawAttributes is Map) {
          attributes = Map<String, dynamic>.from(rawAttributes);
        } else if (rawAttributes is String && rawAttributes.trim().isNotEmpty) {
          try {
            final decoded = jsonDecode(rawAttributes);
            if (decoded is Map) attributes = Map<String, dynamic>.from(decoded);
          } catch (_) {}
        }
        final rawSpecs = attributes['specs'];
        final specs = <String, dynamic>{
          for (final entry in attributes.entries)
            if (entry.key != 'specs' &&
                entry.value != null &&
                entry.value is! Map &&
                entry.value is! List &&
                entry.value.toString().trim().isNotEmpty)
              entry.key: entry.value,
          if (rawSpecs is Map) ...Map<String, dynamic>.from(rawSpecs),
        };
        byId[id] = {
          'id': id,
          'title': (row['title'] ?? '').toString(),
          'description': (row['description'] ?? '').toString(),
          'videoUrl': (row['video_url'] ?? '').toString(),
          'price': currency == 'NGN' ? '₦ ${priceValue.toStringAsFixed(0)}' : '${currency} ${priceValue.toStringAsFixed(2)}',
          'priceValue': priceValue,
          'negotiable': row['negotiable'] == 1 || row['negotiable'] == true,
          'condition': (row['condition'] ?? 'Used').toString(),
          'location': [city, countryCode].where((value) => value.isNotEmpty).join(', '),
          'category': (row['category'] ?? 'other').toString(),
          'subcategory': (row['subcategory'] ?? attributes['subcategory'] ?? '').toString(),
          'attributes': attributes,
          'specs': specs.isEmpty ? null : specs,
          'seller': (seller['storeName'] ?? row['display_name'] ?? 'Dias Seller').toString(),
          'sellerUid': ownerId,
          'phone': (row['phone'] ?? '').toString(),
          'whatsapp': '',
          'sellerPhoto': (seller['logo'] ?? row['photo_url'] ?? '').toString(),
          'sellerTenure': 'Dias seller',
          'badge': row['is_promoted'] == 1 ? 'crown' : '',
          'isPromoted': row['is_promoted'] == 1 || row['is_promoted'] == true,
          'likes': row['favorite_count'] ?? 0,
          'promoType': row['promotion_type'] ?? '',
          'status': (row['status'] ?? 'pending').toString(),
          'isInspected': false,
          'imageUrl': images.isNotEmpty ? images.first : '',
          'images': images,
          'mine': ownerId == (_currentUser['uid'] ?? ''),
          'sellerVerified': row['seller_verification_status'] == 'approved',
          'createdAt': row['created_at'] ?? '',
          'views': row['view_count'] ?? 0,
        };
      }
      if (!mounted) return;
      setState(() {
        _products
          ..clear()
          ..addAll(byId.values.toList()..sort((a, b) => (b['createdAt'] ?? '').toString().compareTo((a['createdAt'] ?? '').toString())));
      });
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error is DiasApiException ? error.message : 'Marketplace listings could not be loaded.')));
    }
  }

  Future<void> _loadSellerSubscription() async {
    if (!_isLoggedIn) return;
    try {
      final result = await DiasApi.fetchSubscription();
      final row = Map<String, dynamic>.from(result['subscription'] as Map? ?? {});
      if (!mounted) return;
      setState(() {
        _currentPlanName = (row['plan_name'] ?? 'Free Basic Seller').toString();
        _listingLimit = (row['listing_limit'] as num?)?.toInt() ?? 5;
        _boostsRemaining = (row['boosts_remaining'] as num?)?.toInt() ?? 0;
      });
    } catch (_) {}
  }

  Future<void> _loadSavedListings() async {
    if (!_isLoggedIn) return;
    try {
      final ids = await DiasApi.fetchFavoriteIds();
      if (mounted) setState(() { _savedProductIds..clear()..addAll(ids); });
    } catch (_) {}
  }

  Future<void> _loadPrefs() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final saved = prefs.getString('dm_lang');
      final device = WidgetsBinding.instance.platformDispatcher.locale.languageCode;
      if (!mounted) return;
      setState(() {
        _lang = saved ?? detectDeviceLanguage(device);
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

  Future<void> _loadNotifications() async {
    if (!_isLoggedIn) return;
    try {
      final result = await DiasApi.fetchNotifications();
      final rows = List<Map<String, dynamic>>.from(result['notifications'] as List? ?? []);
      final loaded = rows.map((row) {
        final data = row['data'] is Map ? Map<String, dynamic>.from(row['data'] as Map) : <String, dynamic>{};
        return AppNotification(
          id: (row['id'] ?? '').toString(),
          title: (row['title'] ?? '').toString(),
          message: (row['message'] ?? '').toString(),
          time: (row['timestamp'] ?? '').toString(),
          type: (row['type'] ?? 'order').toString(),
          productId: (data['listingId'] ?? data['productId'])?.toString(),
          read: row['read'] == true,
        );
      }).toList();
      final previousIds = _notifications.map((item) => item.id).toSet();
      final newUnread = _hasLoadedNotifications
          ? loaded.where((item) => !item.read && !previousIds.contains(item.id)).toList()
          : <AppNotification>[];
      if (mounted) setState(() {
        _notifications..clear()..addAll(loaded);
        _hasLoadedNotifications = true;
      });
      if (newUnread.isNotEmpty && mounted) {
        final item = newUnread.first;
        _showToast(
          title: item.title,
          body: item.message,
          isPriceDrop: item.type == 'price_drop',
          productId: item.productId,
        );
      }
    } catch (_) {}
  }

  Future<void> _loadConversations() async {
    if (!_isLoggedIn) {
      if (_chatThreads.isNotEmpty && mounted) setState(_chatThreads.clear);
      return;
    }
    try {
      final result = await DiasApi.fetchConversations();
      final rows = List<Map<String, dynamic>>.from(result['conversations'] as List? ?? []);
      final uid = (_currentUser['uid'] ?? '').toString();
      final threads = rows.map((row) {
        final isBuyer = (row['buyerUid'] ?? '').toString() == uid;
        final unread = row['unreadCountByUid'] is Map
            ? Map<String, dynamic>.from(row['unreadCountByUid'] as Map)
            : <String, dynamic>{};
        final stamp = DateTime.tryParse((row['updatedAt'] ?? '').toString())?.toLocal();
        final time = stamp == null
            ? ''
            : '${stamp.hour.toString().padLeft(2, '0')}:${stamp.minute.toString().padLeft(2, '0')}';
        return <String, dynamic>{
          ...row,
          'seller': (isBuyer ? row['sellerName'] : row['buyerName'])?.toString() ?? 'Dias member',
          'itemTitle': (row['productTitle'] ?? '').toString(),
          'lastMessage': (row['lastMessage'] ?? '').toString(),
          'time': time,
          'unreadCount': (unread[uid] as num?)?.toInt() ?? 0,
        };
      }).toList();
      if (mounted) setState(() {
        _chatThreads
          ..clear()
          ..addAll(threads);
      });
    } catch (_) {}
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
          onMessageSeller: () => _startConversation(item),
          onViewSeller: () => _openSellerStorefront((item['sellerUid'] ?? '').toString()),
        ),
      ),
    );
  }

  Future<void> _openSellerStorefront(String sellerId) async {
    if (sellerId.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Seller profile is not available for this listing yet.')));
      return;
    }
    try {
      final data = await DiasApi.fetchSellerStorefront(sellerId);
      if (!mounted) return;
      final seller = Map<String, dynamic>.from(data['seller'] as Map? ?? {});
      final rawListings = data['listings'] as List? ?? [];
      final listings = rawListings.map((row) {
        final value = Map<String, dynamic>.from(row as Map);
        final sellerData = Map<String, dynamic>.from(value['seller'] as Map? ?? {});
        final images = List<String>.from(value['images'] as List? ?? []);
        final minor = (value['price_minor'] ?? value['price'] ?? 0) as num;
        final currency = (value['currency'] ?? 'NGN').toString();
        final amount = minor / 100;
        return <String, dynamic>{
          ...value,
          'id': (value['id'] ?? '').toString(),
          'title': (value['title'] ?? 'Marketplace listing').toString(),
          'description': (value['description'] ?? '').toString(),
          'price': currency == 'NGN' ? '₦ ${amount.toStringAsFixed(0)}' : '$currency ${amount.toStringAsFixed(2)}',
          'seller': (sellerData['storeName'] ?? seller['name'] ?? 'Dias Seller').toString(),
          'sellerUid': sellerId,
          'sellerPhoto': (sellerData['logo'] ?? seller['photo'] ?? '').toString(),
          'sellerVerified': seller['verified'] == true,
          'phone': '',
          'imageUrl': images.isNotEmpty ? images.first : '',
          'images': images,
          'isPromoted': value['is_promoted'] == 1 || value['is_promoted'] == true,
          'mine': false,
        };
      }).toList();
      if (!mounted) return;
      Navigator.push(context, MaterialPageRoute(builder: (_) => SellerStorefrontView(
        seller: seller, listings: listings, onOpenProduct: _openProduct,
      )));
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(error is DiasApiException ? error.message : 'Seller storefront could not be loaded.'),
      ));
    }
  }

  Future<void> _startConversation(Map<String, dynamic> item) async {
    if (!_isLoggedIn) {
      _showAuthModal();
      return;
    }
    try {
      final result = await DiasApi.openConversation((item['id'] ?? '').toString());
      await _loadConversations();
      final conversationId = (result['id'] ?? '').toString();
      final thread = _chatThreads.cast<Map<String, dynamic>?>().firstWhere(
        (row) => row?['id']?.toString() == conversationId,
        orElse: () => null,
      );
      if (thread != null && mounted) _openChatDialog(thread);
      setState(() => _currentIndex = 3);
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error is DiasApiException ? error.message : 'Conversation could not be opened.')),
      );
    }
  }

  Future<void> _openNotifications() async {
    await _loadNotifications();
    if (!mounted) return;
    showNotificationsSheet(
      context,
      notifications: List<AppNotification>.from(_notifications),
      onMarkAllRead: () async {
        try {
          await DiasApi.markAllNotificationsRead();
          await _loadNotifications();
        } catch (_) {}
      },
      onOpen: (n) async {
        try {
          await DiasApi.markNotificationRead(n.id);
          await _loadNotifications();
        } catch (_) {}
        final product = _findProduct(n.productId);
        if (product != null) _openProduct(product);
      },
    );
  }

  Future<void> _refreshListings() => _loadMarketplace();

  Future<void> _boostListing(Map<String, dynamic> item) async {
    if (!_isLoggedIn) {
      _showAuthModal();
      return;
    }
    if (_boostsRemaining <= 0) {
      _showInfo('No boost credits left', 'Upgrade your seller plan to get more free monthly boosts.');
      return;
    }
    try {
      await DiasApi.redeemPromotionCredit(item['id'].toString());
      await _loadMarketplace();
      await _loadSellerSubscription();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Your listing promotion has been activated.')),
      );
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error is DiasApiException ? error.message : 'Your listing could not be promoted.')),
      );
    }
  }


  Widget _budgetPresetChip(String label, RangeValues range) => ActionChip(
    label: Text(label, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700)),
    visualDensity: VisualDensity.compact,
    padding: const EdgeInsets.symmetric(horizontal: 3),
    backgroundColor: _priceRange.start == range.start && _priceRange.end == range.end
        ? const Color(0xFFFFF0E6)
        : const Color(0xFFF3F5F4),
    side: BorderSide(
      color: _priceRange.start == range.start && _priceRange.end == range.end
          ? const Color(0xFFFF6600)
          : const Color(0xFFE1E6E3),
    ),
    onPressed: () => setState(() => _priceRange = range),
  );

  List<Map<String, dynamic>> _applySort(List<Map<String, dynamic>> list) {
    final result = List<Map<String, dynamic>>.from(list);
    if (_sortBy == 'price_asc') {
      result.sort((a, b) => ((a['priceValue'] as num?) ?? 0).compareTo((b['priceValue'] as num?) ?? 0));
    } else if (_sortBy == 'price_desc') {
      result.sort((a, b) => ((b['priceValue'] as num?) ?? 0).compareTo((a['priceValue'] as num?) ?? 0));
    } else if (_sortBy == 'newest') {
      result.sort((a, b) => (b['createdAt'] ?? '').toString().compareTo((a['createdAt'] ?? '').toString()));
    } else if (_sortBy == 'popular') {
      result.sort((a, b) {
        final aScore = (((a['views'] as num?)?.toInt() ?? 0) + ((a['likes'] as num?)?.toInt() ?? 0) * 3);
        final bScore = (((b['views'] as num?)?.toInt() ?? 0) + ((b['likes'] as num?)?.toInt() ?? 0) * 3);
        return bScore.compareTo(aScore);
      });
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
    {'id': 'groceries', 'name': 'Food, Agriculture & Groceries', 'icon': Icons.shopping_basket, 'color': Colors.lightGreen},
    {'id': 'beauty', 'name': 'Beauty & Personal Care', 'icon': Icons.spa, 'color': Colors.purple},
    {'id': 'commercial', 'name': 'Commercial Equipment', 'icon': Icons.precision_manufacturing, 'color': Colors.blueGrey},
    {'id': 'leisure', 'name': 'Sports, Leisure & Hobbies', 'icon': Icons.sports_soccer, 'color': Colors.green},
    {'id': 'babies', 'name': 'Babies & Kids', 'icon': Icons.child_friendly, 'color': Colors.pink},
    {'id': 'animals', 'name': 'Pets & Animals', 'icon': Icons.pets, 'color': Colors.brown},
  ];

  final List<Map<String, dynamic>> _products = [];

  final List<Map<String, dynamic>> _skills = [];

  final List<Map<String, dynamic>> _chatThreads = [];

  Map<String, String> get _categoryFilterFields {
    const fields = <String, Map<String, String>>{
      'vehicles': {'make': 'Make', 'model': 'Model', 'year': 'Year', 'transmission': 'Transmission', 'fuelType': 'Fuel type'},
      'property': {'propertyType': 'Property type', 'bedrooms': 'Bedrooms', 'bathrooms': 'Bathrooms', 'furnishing': 'Furnishing'},
      'phones': {'brand': 'Brand', 'model': 'Model', 'storage': 'Storage', 'ram': 'RAM'},
      'electronics': {'brand': 'Brand', 'model': 'Model', 'screenSize': 'Screen size', 'powerSource': 'Power source'},
      'home': {'brand': 'Brand', 'material': 'Material', 'size': 'Size'},
      'fashion': {'brand': 'Brand', 'size': 'Size', 'material': 'Material', 'ageGroup': 'Age group'},
      'beauty': {'brand': 'Brand', 'material': 'Product type', 'quantity': 'Quantity'},
      'services': {'serviceType': 'Service type', 'experience': 'Experience', 'availability': 'Availability'},
      'repair': {'serviceType': 'Service type', 'experience': 'Experience'},
      'commercial': {'brand': 'Manufacturer', 'model': 'Model', 'capacity': 'Capacity', 'powerSource': 'Power source'},
      'leisure': {'brand': 'Brand', 'model': 'Model', 'size': 'Size'},
      'babies': {'brand': 'Brand', 'ageGroup': 'Age group', 'material': 'Material'},
      'groceries': {'brand': 'Brand / producer', 'quantity': 'Quantity', 'unit': 'Unit'},
      'agriculture': {'brand': 'Brand / producer', 'quantity': 'Quantity', 'unit': 'Unit'},
      'animals': {'animalType': 'Animal type', 'breed': 'Breed', 'ageGroup': 'Age', 'quantity': 'Quantity'},
    };
    return fields[_selectedCategory] ?? const {};
  }

  List<Map<String, dynamic>> get _filteredProducts {
    final list = _products.where((item) {
      if (item['status'] != 'approved') return false;

      if (_searchQuery.trim().isNotEmpty) {
        final q = _searchQuery.toLowerCase();
        final title = (item['title'] as String).toLowerCase();
        final desc = (item['description'] as String).toLowerCase();
        final seller = (item['seller'] as String).toLowerCase();
        final category = (item['category'] ?? '').toString().toLowerCase();
        final subcategory = (item['subcategory'] ?? '').toString().toLowerCase();
        final rawSpecs = item['specs'];
        final specText = rawSpecs is Map
            ? rawSpecs.entries.map((entry) => '${entry.key} ${entry.value}').join(' ').toLowerCase()
            : '';
        if (!title.contains(q) &&
            !desc.contains(q) &&
            !seller.contains(q) &&
            !category.contains(q) &&
            !subcategory.contains(q) &&
            !specText.contains(q)) return false;
      }

      if (_selectedCategory != 'All' && _selectedCategory != 'trending') {
        final itemCategory = (item['category'] ?? '').toString();
        final categoryMatches = itemCategory == _selectedCategory ||
            (_selectedCategory == 'groceries' && itemCategory == 'agriculture') ||
            (_selectedCategory == 'agriculture' && itemCategory == 'groceries');
        if (!categoryMatches) return false;
        if (_selectedSubcategory.isNotEmpty &&
            (item['subcategory'] ?? '').toString().trim().toLowerCase() !=
                _selectedSubcategory.trim().toLowerCase()) return false;
      } else if (_selectedCategory == 'All' && _searchQuery.trim().isEmpty && item['isPromoted'] != true) {
        // Front page showcase is reserved for paid promotions;
        // free listings live in their categories (or appear in search).
        return false;
      }

      final rawSpecs = item['specs'];
      final specs = rawSpecs is Map ? rawSpecs : <String, dynamic>{};
      for (final filter in _specFilters.entries) {
        final query = filter.value.trim().toLowerCase();
        if (query.isEmpty) continue;
        final value = (specs[filter.key] ?? '').toString().toLowerCase();
        if (!value.contains(query)) return false;
      }

      final priceVal = item['priceValue'] as num;
      if (priceVal < _priceRange.start || priceVal > _priceRange.end) {
        return false;
      }

      return true;
    }).toList();
    if (_selectedCategory == 'trending') {
      list.sort((a, b) {
        final aScore = ((a['views'] as num?)?.toInt() ?? 0) +
            (((a['likes'] as num?)?.toInt() ?? 0) * 3);
        final bScore = ((b['views'] as num?)?.toInt() ?? 0) +
            (((b['likes'] as num?)?.toInt() ?? 0) * 3);
        return bScore.compareTo(aScore);
      });
      return list;
    }
    return _applySort(list);
  }

  Future<void> _toggleBookmark(String productId) async {
    if (!_isLoggedIn) {
      _showAuthModal();
      return;
    }
    final saved = !_savedProductIds.contains(productId);
    try {
      await DiasApi.setFavorite(productId, saved);
      if (!mounted) return;
      setState(() {
        if (saved) {
          _savedProductIds.add(productId);
        } else {
          _savedProductIds.remove(productId);
        }
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(saved ? 'Ad saved to your account' : 'Ad removed from saved listings'),
          duration: const Duration(seconds: 1),
          backgroundColor: const Color(0xFFFF6600),
        ),
      );
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error is DiasApiException ? error.message : 'Saved listings could not be updated.')));
    }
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
      drawer: _buildDiasDrawer(),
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
    final green = const Color(0xFF07543F);
    final darkGreen = const Color(0xFF064735);
    return Material(
      color: green,
      elevation: 2,
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        // Dias web and Android share the same green brand header.
        Container(
          height: 62,
          padding: const EdgeInsets.symmetric(horizontal: 10),
          color: green,
          child: Row(children: [
            Builder(builder: (menuContext) => IconButton(
              tooltip: 'Open Dias menu',
              visualDensity: VisualDensity.compact,
              padding: EdgeInsets.zero,
              constraints: const BoxConstraints.tightFor(width: 38, height: 42),
              onPressed: () => Scaffold.of(menuContext).openDrawer(),
              icon: const Icon(Icons.menu_rounded, color: Colors.white, size: 27),
            )),
            const SizedBox(width: 5),
            Expanded(child: InkWell(
              onTap: () => setState(() {
                _currentIndex = 0;
                _selectedCategory = 'All';
                _isFullSkillsPageOpen = false;
              }),
              borderRadius: BorderRadius.circular(10),
              child: Row(children: [
                Container(
                  width: 36,
                  height: 36,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(10),
                    boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.10), blurRadius: 5, offset: const Offset(0, 2))],
                  ),
                  child: const Text('D', style: TextStyle(color: Color(0xFF07543F), fontSize: 25, fontWeight: FontWeight.w900, height: 1)),
                ),
                const SizedBox(width: 8),
                RichText(text: const TextSpan(
                  style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900, letterSpacing: -1.1, height: 1),
                  children: [
                    TextSpan(text: 'Dias', style: TextStyle(color: Colors.white)),
                    TextSpan(text: '.', style: TextStyle(color: Color(0xFFFFBD79))),
                  ],
                )),
              ]),
            )),
            if (!_isLoggedIn)
              TextButton(
                onPressed: _showAuthModal,
                style: TextButton.styleFrom(foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 7), minimumSize: Size.zero, tapTargetSize: MaterialTapTargetSize.shrinkWrap),
                child: const Text('Sign in', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
              )
            else
              IconButton(
                tooltip: 'My profile',
                visualDensity: VisualDensity.compact,
                onPressed: () => setState(() => _currentIndex = 4),
                icon: const Icon(Icons.account_circle_outlined, color: Colors.white, size: 24),
              ),
            IconButton(
              tooltip: 'Notifications',
              visualDensity: VisualDensity.compact,
              onPressed: _openNotifications,
              icon: Badge(
                isLabelVisible: _unreadCount > 0,
                label: Text(_unreadCount > 9 ? '9+' : '$_unreadCount'),
                backgroundColor: const Color(0xFFE53935),
                child: const Icon(Icons.notifications_none_rounded, color: Colors.white, size: 24),
              ),
            ),
            if (_isAdmin)
              IconButton(tooltip: 'Admin', visualDensity: VisualDensity.compact, onPressed: _showAdminModal, icon: const Icon(Icons.admin_panel_settings_outlined, color: Colors.white)),
          ]),
        ),
        Container(
          color: green,
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
          child: Container(
            height: 46,
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(11), boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.08), blurRadius: 4, offset: const Offset(0, 1))]),
            child: Row(children: [
              Expanded(child: TextField(
                controller: _homeSearchController,
                onChanged: (value) => setState(() => _searchQuery = value),
                textInputAction: TextInputAction.search,
                decoration: InputDecoration(
                  hintText: _tr('search'),
                  hintStyle: const TextStyle(fontSize: 13, color: Color(0xFF8A9298)),
                  border: InputBorder.none,
                  contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  isDense: true,
                ),
              )),
              IconButton(
                tooltip: _voiceSearchListening ? 'Stop voice search' : 'Search by voice',
                visualDensity: VisualDensity.compact,
                onPressed: _startVoiceSearch,
                icon: Icon(_voiceSearchListening ? Icons.mic_rounded : Icons.mic_none_rounded,
                  color: _voiceSearchListening ? const Color(0xFFFF6600) : const Color(0xFF64716B), size: 21),
              ),
              Container(
                width: 52,
                height: 46,
                decoration: const BoxDecoration(color: Color(0xFFF36B21), borderRadius: BorderRadius.horizontal(right: Radius.circular(11))),
                child: const Icon(Icons.search_rounded, color: Colors.white, size: 25),
              ),
            ]),
          ),
        ),
        // Compact mobile version of the web marketplace navigation.
        Container(
          height: 39,
          color: darkGreen,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          child: ListView(
            scrollDirection: Axis.horizontal,
            children: [
              _buildHeaderLink('Deals & offers', () => _openCategoryPage('trending')),
              _buildHeaderLink('Browse marketplace', () => setState(() { _currentIndex = 0; _selectedCategory = 'All'; _isFullSkillsPageOpen = false; })),
              _buildHeaderLink('Jobs & services', () => _openCategoryPage('services')),
              _buildHeaderLink('Sell on Dias', _showPostAdModal),
              _buildHeaderLink('How to buy', () => _showInfo('How to buy', 'Browse listings, contact the seller, and agree on payment and delivery. Choose Dias Deal when you want to use the platform checkout.')),
            ],
          ),
        ),
        if (isHome)
          Material(
            color: const Color(0xFF0D7255),
            child: InkWell(
              onTap: _showLocationPicker,
              child: Container(
                height: 40,
                padding: const EdgeInsets.symmetric(horizontal: 13),
                child: Row(children: [
                  const Icon(Icons.location_on_outlined, size: 17, color: Colors.white),
                  const SizedBox(width: 6),
                  Expanded(child: Text(
                    "Deliver to ${_selectedCity.replaceAll(' 🇳🇬', '')}",
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 12, color: Colors.white, fontWeight: FontWeight.w700),
                  )),
                  const Icon(Icons.keyboard_arrow_down_rounded, size: 19, color: Colors.white70),
                ]),
              ),
            ),
          ),
      ]),
    );
  }

  Widget _buildHeaderLink(String label, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 11),
        child: Center(child: Text(label, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700))),
      ),
    );
  }

  Future<void> _openSellSupportPage(String page) async {
    List<Map<String, dynamic>> plans = [];
    if (page == 'plans') {
      try {
        final config = await DiasApi.fetchMarketplaceConfig();
        plans = List<Map<String, dynamic>>.from(config['sellerPlans'] as List? ?? [])
            .where((plan) => plan['tier'] != 'free' && (plan['priceMonthly'] as num? ?? 0) > 0)
            .toList();
      } catch (error) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(error is DiasApiException ? error.message : 'Seller plans could not be loaded.')),
        );
      }
    }
    if (!mounted) return;
    Navigator.of(context).push(MaterialPageRoute(
      builder: (_) => SellSupportPage(
        page: page,
        plans: plans,
        onSell: _showPostAdModal,
        onChoosePlan: (plan) => _showPlanPaymentDialog(plan),
      ),
    ));
  }

  Widget _buildDiasDrawer() {
    Widget item(IconData icon, String label, VoidCallback action, {bool emphasized = false}) => ListTile(
      dense: true,
      leading: Icon(icon, color: emphasized ? kBrandOrange : const Color(0xFF48545D), size: 21),
      title: Text(label, style: TextStyle(fontSize: 14, fontWeight: emphasized ? FontWeight.w800 : FontWeight.w600, color: const Color(0xFF202830))),
      onTap: action,
    );
    void go(BuildContext drawerContext, VoidCallback action) { Navigator.pop(drawerContext); action(); }

    return Drawer(
      width: 300, backgroundColor: Colors.white,
      child: SafeArea(child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Container(
          padding: const EdgeInsets.fromLTRB(20, 22, 16, 20),
          decoration: const BoxDecoration(color: Color(0xFF07543F)),
          child: Row(children: [
            Container(width: 42, height: 42, alignment: Alignment.center,
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12)),
              child: const Text('D', style: TextStyle(color: Color(0xFF07543F), fontSize: 29, fontWeight: FontWeight.w900))),
            const SizedBox(width: 11),
            const Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text('Dias', style: TextStyle(color: Colors.white, fontSize: 25, fontWeight: FontWeight.w900)),
              Text('Shop African. Sell globally.', style: TextStyle(color: Colors.white70, fontSize: 11)),
            ]),
          ]),
        ),
        if (!_isLoggedIn)
          item(Icons.login_rounded, 'Sign in to your account', () => go(context, _showAuthModal), emphasized: true)
        else
          item(Icons.account_circle_outlined, 'My profile', () => go(context, () => setState(() => _currentIndex = 4)), emphasized: true),
        const Divider(height: 1),
        const Padding(padding: EdgeInsets.fromLTRB(18, 15, 18, 5), child: Text('DISCOVER DIAS', style: TextStyle(fontSize: 10, letterSpacing: 1.1, fontWeight: FontWeight.w800, color: Color(0xFF858B91)))),
        Expanded(child: ListView(padding: EdgeInsets.zero, children: [
          item(Icons.storefront_outlined, 'All marketplace', () => go(context, () => setState(() { _currentIndex = 0; _selectedCategory = 'All'; _isFullSkillsPageOpen = false; }))),
          item(Icons.local_fire_department_outlined, 'Trending', () => go(context, () => _openCategoryPage('trending'))),
          item(Icons.work_outline_rounded, 'Jobs & services', () => go(context, () => _openCategoryPage('services'))),
          item(Icons.workspace_premium_outlined, 'Skills & portfolios', () => go(context, () => _openCategoryPage('skills-portfolios'))),
          item(Icons.bookmark_border_rounded, 'Saved items', () => go(context, () => setState(() => _currentIndex = 1))),
          item(Icons.chat_bubble_outline_rounded, 'Messages', () => go(context, () => setState(() => _currentIndex = 3))),
          const Divider(height: 1),
          const Padding(padding: EdgeInsets.fromLTRB(18, 13, 18, 5), child: Text('SELL & SUPPORT', style: TextStyle(fontSize: 10, letterSpacing: 1.1, fontWeight: FontWeight.w800, color: Color(0xFF858B91)))),
          item(Icons.add_business_outlined, 'Sell on Dias', () => go(context, () => _openSellSupportPage('sell')), emphasized: true),
          item(Icons.shopping_bag_outlined, 'How to buy', () => go(context, () => _openSellSupportPage('buy'))),
          item(Icons.shield_outlined, 'Payment safety', () => go(context, () => _openSellSupportPage('safety'))),
          item(Icons.card_membership_outlined, 'Seller plans', () => go(context, () => _openSellSupportPage('plans'))),
          if (_isAdmin) item(Icons.admin_panel_settings_outlined, 'Admin dashboard', () => go(context, _showAdminModal)),
        ])),
        const Divider(height: 1),
        Padding(padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12), child: Text('Dias marketplace', style: TextStyle(color: Colors.grey.shade600, fontSize: 11))),
      ])),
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

  Future<void> _openCategoryPage(String categoryId) async {
    if (categoryId == 'post-ad') {
      _showPostAdModal();
      return;
    }
    setState(() {
      _selectedCategory = categoryId;
      _selectedSubcategory = '';
      _specFilters.clear();
      _priceRange = const RangeValues(0, 70000000);
      _showPriceFilter = false;
      _skillsCategoryFilter = 'all';
      _skillsCurrentPage = 1;
    });
    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => StatefulBuilder(
          builder: (_, pageSetState) =>
              _buildDedicatedCategoryPage(categoryId, pageSetState),
        ),
      ),
    );
    if (!mounted) return;
    setState(() {
      _selectedCategory = 'All';
      _selectedSubcategory = '';
      _specFilters.clear();
      _priceRange = const RangeValues(0, 70000000);
      _showPriceFilter = false;
    });
  }

  Widget _buildDedicatedCategoryPage(String categoryId, StateSetter pageSetState) {
    final category = _categories.firstWhere(
      (c) => c['id'] == categoryId,
      orElse: () => {'name': categoryId},
    );
    final title = category['name'] as String;
    final listings = _filteredProducts;
    final isSkills = categoryId == 'skills-portfolios';
    final fields = _categoryFilterFields;

    void refreshPage(VoidCallback change) {
      setState(change);
      pageSetState(() {});
    }

    return Scaffold(
      backgroundColor: kPageBackground,
      appBar: AppBar(
        backgroundColor: const Color(0xFF07543F),
        foregroundColor: Colors.white,
        elevation: 0,
        title: Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
        leading: IconButton(
          tooltip: 'Back to Home',
          icon: const Icon(Icons.arrow_back),
          onPressed: () => Navigator.of(context).maybePop(),
        ),
        actions: [
          IconButton(
            tooltip: 'Home',
            icon: const Icon(Icons.home_outlined),
            onPressed: () => Navigator.of(context).pop(),
          ),
        ],
      ),
      body: RefreshIndicator(
        color: const Color(0xFFFF6600),
        onRefresh: () async {
          await _refreshListings();
          pageSetState(() {});
        },
        child: ListView(
          padding: const EdgeInsets.only(bottom: 28),
          children: [
            NativeCategoryLanding(
              categoryId: categoryId,
              title: title,
              listingCount: isSkills ? _skills.length : listings.length,
              selectedSubcategory: _selectedSubcategory,
              onSelectSubcategory: (value) => refreshPage(() {
                _selectedSubcategory = _selectedSubcategory == value ? '' : value;
              }),
              onBack: () => Navigator.of(context).maybePop(),
            ),
            if (isSkills) ...[
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 14, 14, 4),
                child: Row(
                  children: [
                    const Expanded(
                      child: Text('Professional directory', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
                    ),
                    ElevatedButton.icon(
                      style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFF6600), foregroundColor: Colors.white),
                      onPressed: _showAddSkillModal,
                      icon: const Icon(Icons.add, size: 16),
                      label: const Text('Showcase Skill'),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12),
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(children: [
                    for (final option in const [
                      ('all', 'All Skills'),
                      ('fashion', 'Tailors & Fashion'),
                      ('vehicles', 'Auto Mechanics'),
                      ('electronics', 'Tech & Software'),
                      ('home', 'Interior & Decor'),
                      ('services', 'Construction & Trades'),
                    ])
                      Padding(
                        padding: const EdgeInsets.only(right: 6),
                        child: FilterChip(
                          selected: _skillsCategoryFilter == option.$1,
                          label: Text(option.$2),
                          selectedColor: const Color(0xFFFF6600),
                          labelStyle: TextStyle(
                            color: _skillsCategoryFilter == option.$1 ? Colors.white : Colors.black87,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                          onSelected: (_) => refreshPage(() {
                            _skillsCategoryFilter = option.$1;
                            _skillsCurrentPage = 1;
                          }),
                        ),
                      ),
                  ]),
                ),
              ),
              ...(() {
                var people = _skills;
                if (_skillsCategoryFilter != 'all') {
                  people = people.where((person) => person['category'] == _skillsCategoryFilter).toList();
                }
                if (_selectedSubcategory.isNotEmpty) {
                  const subcategoryMap = {
                    'Tailors & Fashion': 'fashion',
                    'Auto Mechanics & Engineers': 'vehicles',
                    'Tech & Software': 'electronics',
                    'Interior & Decor': 'home',
                    'Construction & Trades': 'services',
                  };
                  final mapped = subcategoryMap[_selectedSubcategory];
                  if (mapped != null) {
                    people = people.where((person) => person['category'] == mapped).toList();
                  }
                }
                if (people.isEmpty) {
                  return <Widget>[const Padding(
                    padding: EdgeInsets.all(28),
                    child: Center(child: Text('No professional profiles in this category yet.')),
                  )];
                }
                return people.map((person) => Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: _buildSkillCard(person, isFullDirectory: true),
                )).toList();
              })(),
            ] else ...[
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 6),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(
                        '${listings.length} listings',
                        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900),
                      ),
                    ),
                    PopupMenuButton<String>(
                      initialValue: _sortBy,
                      onSelected: (value) => refreshPage(() => _sortBy = value),
                      itemBuilder: (_) => const [
                        PopupMenuItem(value: 'recommended', child: Text('Recommended')),
                        PopupMenuItem(value: 'newest', child: Text('Newest first')),
                        PopupMenuItem(value: 'popular', child: Text('Most popular')),
                        PopupMenuItem(value: 'price_asc', child: Text('Price: low to high')),
                        PopupMenuItem(value: 'price_desc', child: Text('Price: high to low')),
                      ],
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 8),
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(10), border: Border.all(color: Colors.black12)),
                        child: Row(children: [
                          const Icon(Icons.swap_vert, size: 16),
                          const SizedBox(width: 4),
                          Text(_tr('sort'), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                        ]),
                      ),
                    ),
                    const SizedBox(width: 7),
                    IconButton.filledTonal(
                      tooltip: 'Toggle list/grid',
                      onPressed: () => refreshPage(() => _isListView = !_isListView),
                      icon: Icon(_isListView ? Icons.grid_view : Icons.view_list),
                    ),
                  ],
                ),
              ),
              if (fields.isNotEmpty)
                Container(
                  margin: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(13), border: Border.all(color: Colors.black12)),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(children: [
                        const Expanded(child: Text('Refine by specifications', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13))),
                        TextButton(
                          onPressed: () => refreshPage(() => _specFilters.clear()),
                          child: const Text('Clear'),
                        ),
                      ]),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: fields.entries.map((field) => SizedBox(
                          width: (MediaQuery.of(context).size.width - 68) / 2,
                          child: TextFormField(
                            key: ValueKey('dedicated-${categoryId}-${field.key}'),
                            initialValue: _specFilters[field.key] ?? '',
                            onChanged: (value) => refreshPage(() => _specFilters[field.key] = value),
                            decoration: InputDecoration(
                              labelText: field.value,
                              hintText: 'Any',
                              isDense: true,
                              filled: true,
                              fillColor: const Color(0xFFFAFAF9),
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(9)),
                            ),
                          ),
                        )).toList(),
                      ),
                    ],
                  ),
                ),
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 4, 14, 8),
                child: OutlinedButton.icon(
                  onPressed: () => refreshPage(() => _showPriceFilter = !_showPriceFilter),
                  icon: const Icon(Icons.tune, size: 17),
                  label: Text(_showPriceFilter ? 'Hide budget filter' : 'Filter by budget'),
                ),
              ),
              if (_showPriceFilter)
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: Column(children: [
                    Text('₦${(_priceRange.start / 1000000).toStringAsFixed(1)}M – ₦${(_priceRange.end / 1000000).toStringAsFixed(1)}M'),
                    RangeSlider(
                      values: _priceRange,
                      min: 0,
                      max: 70000000,
                      divisions: 70,
                      activeColor: const Color(0xFFFF6600),
                      onChanged: (value) => refreshPage(() => _priceRange = value),
                    ),
                  ]),
                ),
              if (listings.isEmpty)
                const Padding(
                  padding: EdgeInsets.all(32),
                  child: Center(child: Column(children: [
                    Icon(Icons.search_off, size: 48, color: Colors.grey),
                    SizedBox(height: 8),
                    Text('No listings found in this category yet.', style: TextStyle(fontWeight: FontWeight.w700)),
                  ])),
                )
              else if (_isListView)
                ...listings.map((item) => Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                  child: _buildProductListTile(item),
                ))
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
                    itemCount: listings.length,
                    itemBuilder: (_, index) => _buildProductCard(listings[index]),
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildHomeTab() {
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
            margin: const EdgeInsets.fromLTRB(12, 10, 12, 4),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: const Color(0xFFECE7E0)),
            ),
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
                    return InkWell(
                      onTap: () => _openCategoryPage(cat['id'] as String),
                      borderRadius: BorderRadius.circular(16),
                      child: Column(
                        children: [
                          Container(
                            height: 54,
                            width: 54,
                            decoration: BoxDecoration(
                              color: const Color(0xFFFFF4EB),
                              borderRadius: BorderRadius.circular(17),
                              border: Border.all(
                                color: const Color(0xFFF1E4D8),
                                width: 1,
                              ),
                            ),
                            child: Icon(
                              cat['icon'] as IconData,
                              color: cat['color'] as Color,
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
                              fontWeight: FontWeight.w600,
                              color: Colors.black87,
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

          // SPONSORED PARTNERS — content is maintained in assets/data/sponsored_partners.json
          for (final partner in _sponsoredPartners)
            InkWell(
              onTap: () => _openSponsoredPartner(partner),
              borderRadius: BorderRadius.circular(16),
              child: Container(
                margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(colors: [Color(0xFF0F172A), Color(0xFF1E293B)]),
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [BoxShadow(color: Colors.black.withOpacity(.08), blurRadius: 9, offset: const Offset(0, 3))],
                ),
                child: Row(children: [
                  Container(
                    width: 42, height: 42,
                    decoration: BoxDecoration(color: Colors.white.withOpacity(.10), borderRadius: BorderRadius.circular(12)),
                    child: const Icon(Icons.handshake_outlined, color: Colors.amber, size: 23),
                  ),
                  const SizedBox(width: 11),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(color: Colors.amber.withOpacity(.18), borderRadius: BorderRadius.circular(6)),
                      child: const Text('SPONSORED PARTNER', style: TextStyle(color: Colors.amber, fontSize: 8.5, fontWeight: FontWeight.bold)),
                    ),
                    const SizedBox(height: 6),
                    Text((partner['title'] ?? partner['partnerName'] ?? 'Sponsored partner').toString(),
                      maxLines: 2, overflow: TextOverflow.ellipsis,
                      style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold)),
                    if ((partner['tagline'] ?? '').toString().isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(partner['tagline'].toString(), maxLines: 2, overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: Colors.white70, fontSize: 10)),
                    ],
                  ])),
                  const SizedBox(width: 8),
                  const Icon(Icons.arrow_forward_ios_rounded, color: Colors.white70, size: 15),
                ]),
              ),
            ),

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
                        const PopupMenuItem(value: 'newest', child: Text('Newest first')),
                        const PopupMenuItem(value: 'popular', child: Text('Most popular')),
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
                  const SizedBox(height: 2),
                  const Text('Quick budget presets', style: TextStyle(fontSize: 10, color: Colors.blueGrey, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 7),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: [
                      _budgetPresetChip('Under ₦1M', const RangeValues(0, 1000000)),
                      _budgetPresetChip('₦1M–₦10M', const RangeValues(1000000, 10000000)),
                      _budgetPresetChip('₦10M–₦25M', const RangeValues(10000000, 25000000)),
                      _budgetPresetChip('₦25M+', const RangeValues(25000000, 70000000)),
                      _budgetPresetChip('All prices', const RangeValues(0, 70000000)),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text('${filtered.length} listings match this budget', style: const TextStyle(fontSize: 10, color: Colors.blueGrey, fontWeight: FontWeight.w600)),
                ],
              ),
            ),

          // Category-specific buyer filters use the same attribute keys saved by sellers.
          if (_selectedCategory != 'All' && _selectedCategory != 'trending' && _categoryFilterFields.isNotEmpty)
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
                    children: [
                      const Icon(Icons.filter_alt_outlined, size: 17, color: Color(0xFFFF6600)),
                      const SizedBox(width: 6),
                      const Expanded(child: Text('Refine by specifications', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800))),
                      TextButton(
                        onPressed: () => setState(() => _specFilters.clear()),
                        child: const Text('Clear', style: TextStyle(fontSize: 11, color: Colors.red)),
                      ),
                    ],
                  ),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: _categoryFilterFields.entries.map((field) {
                      return SizedBox(
                        width: (MediaQuery.of(context).size.width - 68) / 2,
                        child: TextFormField(
                          key: ValueKey('spec-filter-${_selectedCategory}-${field.key}'),
                          initialValue: _specFilters[field.key] ?? '',
                          onChanged: (value) => setState(() => _specFilters[field.key] = value),
                          decoration: InputDecoration(
                            labelText: field.value,
                            hintText: 'Any',
                            isDense: true,
                            filled: true,
                            fillColor: const Color(0xFFFAFAF9),
                            contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 11),
                            border: OutlineInputBorder(borderRadius: BorderRadius.circular(9), borderSide: BorderSide(color: Colors.grey.shade300)),
                            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(9), borderSide: BorderSide(color: Colors.grey.shade300)),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                  const SizedBox(height: 7),
                  Text('${filtered.length} matching listings', style: const TextStyle(fontSize: 10, color: Colors.blueGrey, fontWeight: FontWeight.w600)),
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
                        _selectedSubcategory = '';
                        _specFilters.clear();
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
                onTap: () => _openCategoryPage('skills-portfolios'),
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
                    onTap: () => _openCategoryPage('skills-portfolios'),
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
                  backgroundImage: appImageProvider(skill['avatar'] as String),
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
                  backgroundImage: appImageProvider(skill['avatar'] as String),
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

  Future<void> _submitProfessionalProfile({
    required String name,
    required String profession,
    required String category,
    required String bio,
    required String phone,
    required String linkedin,
  }) async {
    try {
      await DiasApi.createProfessionalProfile({
        'name': name,
        'profession': profession,
        'categoryId': category,
        'bio': bio,
        'phone': phone,
        'whatsapp': phone.replaceAll(RegExp(r'\\D'), ''),
        'linkedinUrl': linkedin,
        'countryCode': 'NG',
        'city': _selectedCity.replaceAll(' 🇳🇬', ''),
        'yearsExperience': 'Not specified',
        'projects': <Map<String, dynamic>>[],
      });
      await _loadProfessionalProfiles();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Your professional profile has been submitted for Dias review.')),
      );
    } on DiasApiException catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error.message)));
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not submit your profile. Please try again.')),
      );
    }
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

                    if (!_isLoggedIn) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Please sign in before creating a professional profile.')),
                      );
                      return;
                    }
                    Navigator.pop(ctx);
                    _submitProfessionalProfile(
                      name: nameCtrl.text.trim(),
                      profession: profCtrl.text.trim(),
                      category: cat,
                      bio: bioCtrl.text.trim(),
                      phone: phoneCtrl.text.trim(),
                      linkedin: linkedinCtrl.text.trim(),
                    );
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
              onMessageSeller: () => _startConversation(item),
              onViewSeller: () => _openSellerStorefront((item['sellerUid'] ?? '').toString()),
            ),
          ),
        );
      },
      child: Card(
        elevation: 0,
        color: Colors.white,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: const BorderSide(color: Color(0xFFECE7E0)),
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                appImage(
                  item['imageUrl'] as String,
                  height: 132,
                  width: double.infinity,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                    height: 132,
                    color: const Color(0xFFF1EEE9),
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
              padding: const EdgeInsets.fromLTRB(10, 10, 10, 11),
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
                  appImage(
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
    if (!_isLoggedIn) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.lock_outline, size: 48, color: Colors.grey),
            const SizedBox(height: 10),
            const Text('Sign in to view your Dias messages', style: TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 10),
            ElevatedButton(onPressed: _showAuthModal, child: const Text('Sign in')),
          ],
        ),
      );
    }
    if (_chatThreads.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.forum_outlined, size: 52, color: Colors.grey),
            const SizedBox(height: 10),
            const Text('No conversations yet', style: TextStyle(fontWeight: FontWeight.bold)),
            const SizedBox(height: 5),
            const Text('Message a seller from any approved listing to start a conversation.', textAlign: TextAlign.center, style: TextStyle(color: Colors.grey, fontSize: 12)),
          ],
        ),
      );
    }
    return ListView.builder(
      itemCount: _chatThreads.length,
      itemBuilder: (context, index) {
        final thread = _chatThreads[index];
        final unread = (thread['unreadCount'] as num?)?.toInt() ?? 0;
        return ListTile(
          leading: CircleAvatar(
            backgroundColor: const Color(0xFFFF6600),
            child: Text((thread['seller'] as String? ?? 'D').isNotEmpty ? (thread['seller'] as String)[0].toUpperCase() : 'D', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
          ),
          title: Text(thread['seller'] as String? ?? 'Dias member', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
          subtitle: Text('${thread['itemTitle']} · ${thread['lastMessage']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11)),
          trailing: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              Text(thread['time'] as String? ?? '', style: const TextStyle(fontSize: 10, color: Colors.grey)),
              if (unread > 0) Container(
                margin: const EdgeInsets.only(top: 4),
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: const BoxDecoration(color: kBrandOrange, shape: BoxShape.circle),
                child: Text('$unread', style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.bold)),
              ),
            ],
          ),
          onTap: () => _openChatDialog(thread),
        );
      },
    );
  }

  void _openChatDialog(Map<String, dynamic> thread) {
    final conversationId = (thread['id'] ?? '').toString();
    if (conversationId.isEmpty) return;
    final textController = TextEditingController();
    final messages = <Map<String, dynamic>>[];
    bool loading = true;
    bool sending = false;
    bool active = true;
    String? errorMessage;
    Timer? refreshTimer;

    Future<void> loadMessages(StateSetter updateSheet) async {
      try {
        final result = await DiasApi.fetchConversationMessages(conversationId);
        final rows = List<Map<String, dynamic>>.from(result['messages'] as List? ?? []);
        final uid = (_currentUser['uid'] ?? '').toString();
        final loaded = rows.map((row) => <String, dynamic>{
          'from': (row['senderUid'] ?? '').toString() == uid ? 'me' : 'them',
          'text': (row['text'] ?? '').toString(),
          'createdAt': (row['createdAt'] ?? '').toString(),
        }).toList();
        if (!active) return;
        updateSheet(() {
          messages
            ..clear()
            ..addAll(loaded);
          loading = false;
          errorMessage = null;
        });
        await DiasApi.markConversationRead(conversationId);
        await _loadConversations();
      } catch (error) {
        if (!active) return;
        updateSheet(() {
          loading = false;
          errorMessage = error is DiasApiException ? error.message : 'Messages could not be loaded.';
        });
      }
    }

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, updateSheet) {
          refreshTimer ??= Timer.periodic(const Duration(seconds: 4), (_) {
            if (active) loadMessages(updateSheet);
          });
          if (loading && messages.isEmpty && errorMessage == null) {
            Future.microtask(() => loadMessages(updateSheet));
          }
          return Padding(
            padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom),
            child: SizedBox(
              height: MediaQuery.of(ctx).size.height * 0.68,
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(thread['seller'] as String? ?? 'Dias member', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                              Text(thread['itemTitle'] as String? ?? '', style: const TextStyle(color: Colors.grey, fontSize: 11), maxLines: 1, overflow: TextOverflow.ellipsis),
                            ],
                          ),
                        ),
                        IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(ctx)),
                      ],
                    ),
                    const Divider(),
                    if (loading && messages.isEmpty) const Padding(
                      padding: EdgeInsets.all(18),
                      child: CircularProgressIndicator(color: kBrandOrange),
                    ),
                    if (errorMessage != null) Padding(
                      padding: const EdgeInsets.all(8),
                      child: Text(errorMessage!, style: const TextStyle(color: Colors.red, fontSize: 12)),
                    ),
                    Expanded(
                      child: ListView.builder(
                        itemCount: messages.length,
                        itemBuilder: (context, index) {
                          final message = messages[index];
                          final isMe = message['from'] == 'me';
                          return Align(
                            alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
                            child: Container(
                              constraints: const BoxConstraints(maxWidth: 300),
                              margin: const EdgeInsets.symmetric(vertical: 4),
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                              decoration: BoxDecoration(
                                color: isMe ? kBrandOrange : Colors.grey.shade200,
                                borderRadius: BorderRadius.circular(12),
                              ),
                              child: Text(
                                message['text'] as String? ?? '',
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
                            maxLength: 4000,
                            onChanged: (_) => updateSheet(() {}),
                            decoration: const InputDecoration(
                              hintText: 'Type your message...',
                              hintStyle: TextStyle(fontSize: 12),
                              border: OutlineInputBorder(),
                              contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                              counterText: '',
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        IconButton(
                          icon: sending
                              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: kBrandOrange))
                              : const Icon(Icons.send, color: kBrandOrange),
                          onPressed: sending ? null : () async {
                            final text = textController.text.trim();
                            if (text.isEmpty) return;
                            updateSheet(() { sending = true; errorMessage = null; });
                            try {
                              await DiasApi.sendConversationMessage(conversationId, text);
                              textController.clear();
                              await loadMessages(updateSheet);
                            } catch (error) {
                              if (active) updateSheet(() {
                                errorMessage = error is DiasApiException ? error.message : 'Message could not be sent.';
                              });
                            } finally {
                              if (active) updateSheet(() => sending = false);
                            }
                          },
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    ).whenComplete(() {
      active = false;
      refreshTimer?.cancel();
      textController.dispose();
    });
  }

  // TAB 4: PROFILE & SELLER MONETIZATION
  Widget _buildProfileTab() {
    if (!_isLoggedIn) {
      return ListView(
        padding: const EdgeInsets.fromLTRB(18, 28, 18, 28),
        children: [
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: const Color(0xFFECE7E0)),
              boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.035), blurRadius: 18, offset: const Offset(0, 7))],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Container(
                  width: 68,
                  height: 68,
                  decoration: BoxDecoration(color: const Color(0xFFFFE8D9), borderRadius: BorderRadius.circular(20)),
                  child: const Icon(Icons.person_outline_rounded, color: Color(0xFFFF6600), size: 34),
                ),
                const SizedBox(height: 18),
                const Text('YOUR DIAS ACCOUNT', style: TextStyle(color: Color(0xFFFF6600), fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1.5)),
                const SizedBox(height: 8),
                const Text('Welcome to Diaspora Mall', textAlign: TextAlign.center, style: TextStyle(color: Color(0xFF17191F), fontSize: 21, fontWeight: FontWeight.w900)),
                const SizedBox(height: 9),
                const Text(
                  'Sign in to set up your profile, add a profile photo, manage your storefront, showcase your skills and connect with other members.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Color(0xFF73777F), fontSize: 13, height: 1.5),
                ),
                const SizedBox(height: 22),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: () => _showAuthModal(initialRegister: false),
                    icon: const Icon(Icons.login_rounded, size: 19),
                    label: const Text('Continue with Gmail', style: TextStyle(fontWeight: FontWeight.w800)),
                    style: ElevatedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 15)),
                  ),
                ),
                const SizedBox(height: 12),
                const Text(
                  'New members complete their account details after Google sign-in. Identity documents are private and reviewed by authorised admins.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Color(0xFF8A8F98), fontSize: 10.5, height: 1.45),
                ),
              ],
            ),
          ),
        ],
      );
    }

    final verificationStatus = (_currentUser['sellerVerificationStatus'] ?? 'not_submitted').toString();
    final accountBadge = _isAdmin
        ? 'Dias admin'
        : verificationStatus == 'approved'
            ? 'Verified seller'
            : verificationStatus == 'pending_review'
                ? 'Seller verification pending'
                : 'Buyer account';
    return ListView(
      padding: const EdgeInsets.all(12),
      children: [
        // Account overview: quick access to buyer and seller activity.
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: const Color(0xFFECE7E0)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('YOUR MARKETPLACE', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w900, letterSpacing: 1, color: Color(0xFF73777F))),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: InkWell(
                      borderRadius: BorderRadius.circular(13),
                      onTap: () => setState(() => _currentIndex = 1),
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(color: const Color(0xFFFFF5ED), borderRadius: BorderRadius.circular(13)),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Icon(Icons.bookmark_outline_rounded, color: Color(0xFFFF6600)),
                            const SizedBox(height: 7),
                            Text('${_savedProductIds.length}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Color(0xFF17191F))),
                            const Text('Saved items', style: TextStyle(fontSize: 11, color: Color(0xFF73777F), fontWeight: FontWeight.w600)),
                          ],
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: InkWell(
                      borderRadius: BorderRadius.circular(13),
                      onTap: _showPostAdModal,
                      child: Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(color: const Color(0xFFF5F7FA), borderRadius: BorderRadius.circular(13)),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Icon(Icons.storefront_outlined, color: Color(0xFFFF6600)),
                            const SizedBox(height: 7),
                            Text('${_products.where((p) => p['mine'] == true).length}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: Color(0xFF17191F))),
                            const Text('Post listing', style: TextStyle(fontSize: 11, color: Color(0xFF73777F), fontWeight: FontWeight.w600)),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

        // Live Cloudflare seller activity dashboard
        SalesAnalyticsCard(traderName: _profile['name'] ?? 'Dias seller', isLoggedIn: _isLoggedIn),
        const SizedBox(height: 12),

        if (_isAdmin) ...[
          AdminEntryCard(
            pendingCount: _products.where((p) => p['status'] == 'pending').length,
            onTap: _showAdminModal,
          ),
          const SizedBox(height: 8),
          ListTile(
            tileColor: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            leading: const Icon(Icons.admin_panel_settings_outlined,color:kBrandOrange),
            title: const Text('Admin Login',style:TextStyle(fontWeight:FontWeight.w800)),
            subtitle: const Text('Open your Dias administrator workspace'),
            trailing: const Icon(Icons.chevron_right),
            onTap: _showAdminModal,
          ),
          const SizedBox(height: 12),
        ] else ...[
          ListTile(
            tileColor: Colors.white,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            leading: const Icon(Icons.verified_user_outlined,color:kBrandOrange),
            title: const Text('Apply for Admin Position',style:TextStyle(fontWeight:FontWeight.w800)),
            subtitle: const Text('Submit an application for founder review'),
            trailing: const Icon(Icons.chevron_right),
            onTap: _showAdminApplicationModal,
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
                      radius: 30,
                      backgroundColor: const Color(0xFFFFE8D9),
                      backgroundImage: (_currentUser['profileImage'] ?? '').toString().trim().isNotEmpty
                          ? NetworkImage((_currentUser['profileImage'] ?? '').toString())
                          : null,
                      child: (_currentUser['profileImage'] ?? '').toString().trim().isEmpty
                          ? Text(
                              ((_currentUser['name'] ?? 'D').toString().trim().isEmpty
                                  ? 'D'
                                  : (_currentUser['name'] as String).trim().substring(0, 1)).toUpperCase(),
                              style: const TextStyle(color: Color(0xFFFF6600), fontWeight: FontWeight.w900, fontSize: 24),
                            )
                          : null,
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
                              if (_currentUser['isVerified'] == true) const Icon(Icons.mark_email_read, color: Colors.green, size: 15),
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
                                  accountBadge,
                                  style: const TextStyle(color: Color(0xFFFF6600), fontSize: 9.5, fontWeight: FontWeight.bold),
                                ),
                              ),
                              const Spacer(),
                              TextButton(
                                style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(50, 24)),
                                onPressed: () async {
                                  try {
                                    await DiasApi.logout();
                                  } catch (_) {}
                                  if (!mounted) return;
                                  setState(() {
                                    _isLoggedIn = false;
                                    _isAdmin = false;
                                    _notifications.clear();
                                    _savedProductIds.clear();
                                    _currentUser = {'uid': '', 'name': '', 'email': '', 'phone': '', 'isVerified': false, 'sellerVerificationStatus': 'not_submitted', 'role': 'buyer'};
                                  });
                                  await _loadMarketplace();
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
                              Text('Sign in or register to post adverts with photos, message sellers, save listings and manage your account.', style: TextStyle(color: Colors.black54, fontSize: 11)),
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

        if (_isLoggedIn) ...[
          _SellerVerificationCard(
            status: verificationStatus,
            profileImage: (_currentUser['profileImage'] ?? '').toString(),
            onTap: _showSellerVerificationModal,
          ),
          const SizedBox(height: 12),
        ],

        // Account details
        IdentityCard(
          profile: _profile,
          onSave: (updated) async {
            await DiasApi.updateProfile({
              'displayName': updated['name'] ?? '',
              'phone': updated['phone'] ?? '',
              'address': updated['address'] ?? '',
            });
            if (!mounted) return;
            setState(() {
              _profile = updated;
              _currentUser = {
                ..._currentUser,
                'name': updated['name'] ?? '',
                'phone': updated['phone'] ?? '',
                'address': updated['address'] ?? '',
              };
            });
            ScaffoldMessenger.of(context).showSnackBar(
              const SnackBar(content: Text('Your account details have been saved to Dias.')),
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
                leading: const Icon(Icons.verified_user_outlined, color: Color(0xFFFF6600)),
                title: const Text('Trust & Inspection Policy', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
                subtitle: const Text('Verification, listing reviews and transaction limits', style: TextStyle(fontSize: 10)),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const DiasPolicyPage(kind: DiasPolicyKind.trust))),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.rule_outlined, color: Color(0xFFFF6600)),
                title: const Text('Marketplace Rules & Community Standards', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
                subtitle: const Text('Do’s and don’ts for buyers and sellers', style: TextStyle(fontSize: 10)),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const DiasPolicyPage(kind: DiasPolicyKind.community))),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.gavel_outlined, color: Color(0xFFFF6600)),
                title: const Text('Terms of Use', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
                subtitle: const Text('Your rights and responsibilities on Dias', style: TextStyle(fontSize: 10)),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const DiasPolicyPage(kind: DiasPolicyKind.terms))),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.privacy_tip_outlined, color: Color(0xFFFF6600)),
                title: const Text('Privacy & Data Protection', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
                subtitle: const Text('How account and verification information is handled', style: TextStyle(fontSize: 10)),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const DiasPolicyPage(kind: DiasPolicyKind.privacy))),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.security_outlined, color: Color(0xFFFF6600)),
                title: const Text('Security & Safe Trading', style: TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
                subtitle: const Text('Protect your account and avoid marketplace scams', style: TextStyle(fontSize: 10)),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const DiasPolicyPage(kind: DiasPolicyKind.safety))),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),

      ],
    );
  }

  // SIGN IN AND REGISTRATION (see auth_screens.dart)
  void _showSellerVerificationModal() {
    showDiasporaAuthDialog(
      context,
      initialProfile: true,
      onPickIdDocument: () async {
        final picked = await FilePicker.platform.pickFiles(
          type: FileType.custom,
          allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
          allowMultiple: false,
        );
        return picked?.files.single.path;
      },
      onAuthenticated: (_) => unawaited(_restoreDiasSession()),
    );
  }

  void _showAuthModal({bool initialRegister = false}) {
    showDiasporaAuthDialog(
      context,
      initialRegister: initialRegister,
      onPickIdDocument: () async {
        final picked = await FilePicker.platform.pickFiles(
          type: FileType.custom,
          allowedExtensions: ['pdf', 'jpg', 'jpeg', 'png', 'webp'],
          allowMultiple: false,
        );
        return picked?.files.single.path;
      },
      onAuthenticated: (result) {
        if (!mounted) return;
        setState(() {
          _isLoggedIn = true;
          _isAdmin = result.role == 'admin';
          _currentUser = {
            'uid': result.uid,
            'name': result.name,
            'email': result.email,
            'phone': result.phone,
            'isVerified': result.verified,
            'sellerVerificationStatus': result.pendingReview ? 'pending_review' : 'not_submitted',
            'role': result.role,
            if (result.profileImage != null) 'profileImage': result.profileImage,
            if (result.address != null) 'address': result.address,
            if (result.country != null) 'country': result.country,
            if (result.profession != null) 'profession': result.profession,
          };
          _profile['name'] = result.name;
          _profile['phone'] = result.phone;
          if (result.address != null) _profile['address'] = result.address!;
        });
        unawaited(_restoreDiasSession());
        if (result.pendingReview) return;
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            backgroundColor: const Color(0xFF0A3D2E),
            content: Text(result.isNewAccount && !result.verified
                ? 'Account created. Check your email to verify your address.'
                : result.isNewAccount
                    ? '🎉 Account created! Welcome, ${result.name}.'
                    : '✓ Welcome back, ${result.name}!'),
          ),
        );
      },
    );
  }

  // Guided three-step seller listing flow based on the Diaspora Mall web prototype.
  void _showPostAdModal() {
    if (!_isLoggedIn) {
      _showAuthModal();
      return;
    }
    if (_currentUser['isVerified'] != true) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Verify your email before posting a listing.')));
      return;
    }
    if (_currentUser['role'] != 'admin' && (_currentUser['role'] != 'seller' || _currentUser['sellerVerificationStatus'] != 'approved')) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Seller verification must be approved before you can post listings.')));
      return;
    }
    final titleCtrl = TextEditingController();
    final priceCtrl = TextEditingController();
    final descriptionCtrl = TextEditingController();
    final videoUrlCtrl = TextEditingController();
    final attributeCtrls = <String, TextEditingController>{
      for (final key in [
        'make','model','year','mileage','transmission','fuelType','bodyType',
        'propertyType','bedrooms','bathrooms','landSize','furnishing',
        'brand','storage','ram','screenSize','warranty','material','size',
        'serviceType','experience','availability','deliveryType','capacity',
        'powerSource','ageGroup','animalType','breed','quantity','unit',
      ]) key: TextEditingController(),
    };
    const categoryAttributeFields = <String, List<(String, String)>>{
      'vehicles': [('make','Make'),('model','Model'),('year','Year'),('mileage','Mileage (km)'),('transmission','Transmission'),('fuelType','Fuel type'),('bodyType','Body type')],
      'property': [('propertyType','Property type'),('bedrooms','Bedrooms'),('bathrooms','Bathrooms'),('landSize','Land size'),('furnishing','Furnishing')],
      'phones': [('brand','Brand'),('model','Model'),('storage','Storage'),('ram','RAM'),('warranty','Warranty')],
      'electronics': [('brand','Brand'),('model','Model'),('warranty','Warranty'),('screenSize','Screen size'),('powerSource','Power source')],
      'home': [('brand','Brand / maker'),('material','Material'),('size','Size'),('warranty','Warranty')],
      'fashion': [('brand','Brand'),('size','Size'),('material','Material'),('ageGroup','Target age group')],
      'beauty': [('brand','Brand'),('material','Product type'),('quantity','Quantity / volume'),('warranty','Expiry / shelf life')],
      'services': [('serviceType','Service offered'),('experience','Years of experience'),('availability','Availability'),('deliveryType','Service delivery')],
      'repair': [('serviceType','Repair specialty'),('experience','Experience'),('availability','Availability')],
      'commercial': [('brand','Brand / manufacturer'),('model','Model'),('capacity','Capacity'),('powerSource','Power source'),('warranty','Warranty')],
      'leisure': [('brand','Brand'),('model','Model'),('size','Size'),('material','Material')],
      'babies': [('brand','Brand'),('ageGroup','Suitable age'),('material','Material'),('size','Size')],
      'groceries': [('quantity','Quantity'),('unit','Unit'),('brand','Brand / producer')],
      'animals': [('animalType','Animal type'),('breed','Breed'),('ageGroup','Age'),('quantity','Quantity')],
    };
    final cityCtrl = TextEditingController(text: _selectedCity.replaceAll(RegExp(r'\s*🇳🇬|\s*🇬🇭|\s*🇰🇪'), '').trim());
    int step = 1;
    String category = 'vehicles', condition = 'Brand New', country = 'Nigeria';
    String flag = '🇳🇬', placement = 'free';
    bool submitting = false;
    final photos = <String>[];           // finished uploads (public URLs)
    final pending = <PendingUpload>[];   // uploading / failed photos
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

          int totalPhotos() => photos.length + pending.length;
          void notify(String message) =>
            ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));

          Future<void> startUpload(PendingUpload item) async {
            item.error = null;
            item.progress = 0;
            if (dialogContext.mounted) refresh(() {});
            try {
              final url = await ImageUploader.upload(item.file, onProgress: (v) {
                item.progress = v;
                if (dialogContext.mounted) refresh(() {});
              });
              pending.remove(item);
              photos.add(url);
            } catch (e) {
              item.error = ImageUploader.friendlyError(e);
            }
            if (dialogContext.mounted) refresh(() {});
          }

          Future<void> pickPhotos(ImageSource source) async {
            final room = 10 - totalPhotos();
            if (room <= 0) { notify('You can add up to 10 photos.'); return; }
            try {
              final picker = ImagePicker();
              // Resized and compressed on the phone before upload (saves data, loads fast).
              List<XFile> picked;
              if (source == ImageSource.camera) {
                final one = await picker.pickImage(source: source, maxWidth: 1600, maxHeight: 1600, imageQuality: 82);
                picked = one == null ? <XFile>[] : [one];
              } else {
                picked = await picker.pickMultiImage(maxWidth: 1600, maxHeight: 1600, imageQuality: 82);
              }
              if (picked.isEmpty) return;
              if (picked.length > room) {
                picked = picked.take(room).toList();
                notify('Only the first $room photos were added (10 max).');
              }
              final items = picked.map(PendingUpload.new).toList();
              pending.addAll(items);
              if (dialogContext.mounted) refresh(() {});
              for (final item in items) { startUpload(item); }
            } on PlatformException {
              notify('Could not open the camera or gallery. Check app permissions in Settings.');
            }
          }

          Future<void> choosePhotoSource() async {
            if (totalPhotos() >= 10) { notify('You can add up to 10 photos.'); return; }
            final choice = await showModalBottomSheet<String>(
              context: dialogContext,
              shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(22))),
              builder: (ctx) => SafeArea(child: Padding(
                padding: const EdgeInsets.fromLTRB(8, 10, 8, 8),
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  Container(width: 38, height: 4, margin: const EdgeInsets.only(bottom: 8),
                    decoration: BoxDecoration(color: line, borderRadius: BorderRadius.circular(9))),
                  ListTile(leading: const Icon(Icons.photo_camera_outlined, color: orange),
                    title: const Text('Take a photo', style: TextStyle(fontWeight: FontWeight.w700)),
                    onTap: () => Navigator.pop(ctx, 'camera')),
                  ListTile(leading: const Icon(Icons.photo_library_outlined, color: orange),
                    title: const Text('Choose from gallery', style: TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: const Text('Select several photos at once'),
                    onTap: () => Navigator.pop(ctx, 'gallery')),
                ]),
              )),
            );
            if (choice == 'camera') { await pickPhotos(ImageSource.camera); }
            else if (choice == 'gallery') { await pickPhotos(ImageSource.gallery); }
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
            const SizedBox(height: 22), label('Seller verification'),
            Container(padding: const EdgeInsets.all(13),
              decoration: BoxDecoration(color: const Color(0xFFF5F8FC), borderRadius: BorderRadius.circular(13)),
              child: const Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Icon(Icons.verified_user_outlined, color: Color(0xFF64748B), size: 18), SizedBox(width: 9),
                Expanded(child: Text('Seller identity verification is a separate account process. Submit your identity document through the verification form; the Dias team reviews it before seller access is approved. Physical hub inspections are not currently offered.',
                  style: TextStyle(fontSize: 11, color: Color(0xFF64748B), height: 1.4))),
              ])),
          ]);

          Widget promotionCard(String value, String title, String price, String details, {bool recommended = false, bool enabled = true}) {
            final selected = placement == value;
            return InkWell(
              borderRadius: BorderRadius.circular(15), onTap: enabled ? () => refresh(() => placement = value) : null,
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

          InputDecoration fieldDecoration(String hint) => InputDecoration(
            hintText: hint, filled: true, fillColor: const Color(0xFFF8FAFC),
            contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(13), borderSide: const BorderSide(color: line)),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(13), borderSide: const BorderSide(color: line)),
          );

          Widget categorySpecificFields() {
            final fields = categoryAttributeFields[category] ?? const <(String, String)>[];
            if (fields.isEmpty) return const SizedBox.shrink();
            return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              label('Details for ${categories.firstWhere((item) => item['id'] == category, orElse: () => {'name':'this category'})['name']}'),
              const Text('Add the details buyers normally need when comparing listings in this category.', style: TextStyle(color: muted, fontSize: 11.5, height: 1.4)),
              const SizedBox(height: 10),
              ...fields.map((field) => Padding(
                padding: const EdgeInsets.only(bottom: 11),
                child: TextField(
                  controller: attributeCtrls[field.$1],
                  textCapitalization: TextCapitalization.sentences,
                  keyboardType: ['year','mileage','bedrooms','bathrooms','landSize','storage','ram','screenSize','experience','capacity','quantity'].contains(field.$1)
                      ? TextInputType.number : TextInputType.text,
                  decoration: fieldDecoration(field.$2),
                ),
              )),
            ]);
          }

          Widget stepThree() => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            categorySpecificFields(),
            const SizedBox(height: 8),
            label('Description & details'),
            TextField(controller: descriptionCtrl, minLines: 3, maxLines: 5,
              textCapitalization: TextCapitalization.sentences,
              decoration: field('Describe the product, specifications and condition...')),
            const SizedBox(height: 18),
            label('Product video link (optional)'),
            TextField(controller: videoUrlCtrl, keyboardType: TextInputType.url,
              autocorrect: false, enableSuggestions: false,
              decoration: field('Paste YouTube, Filemoon or other video link',
                prefix: const Icon(Icons.video_library_outlined, color: muted))),
            const SizedBox(height: 6),
            const Text('Upload your video to YouTube, Filemoon or another video-hosting website, then paste its share link here. Buyers can open the video from your listing. Dias does not upload or host this video.',
              style: TextStyle(color: muted, fontSize: 11, height: 1.4)),
            const SizedBox(height: 20),
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              label('Product images *'),
              Text(totalPhotos().toString() + '/10 added', style: const TextStyle(fontSize: 11, color: muted, fontWeight: FontWeight.w700)),
            ]),
            if (photos.isNotEmpty || pending.isNotEmpty) Wrap(spacing: 9, runSpacing: 9, children: [
              ...photos.asMap().entries.map((e) => GestureDetector(
                // Tap any photo to make it the cover image.
                onTap: e.key == 0 ? null : () => refresh(() { final u = photos.removeAt(e.key); photos.insert(0, u); }),
                child: Stack(children: [
                  Container(width: 88, height: 88, clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(13), border: Border.all(color: line)),
                    child: appImage(e.value, fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => const Center(child: Icon(Icons.broken_image_outlined, color: muted)))),
                  Positioned(top: 4, right: 4, child: InkWell(onTap: () => refresh(() => photos.removeAt(e.key)),
                    child: Container(padding: const EdgeInsets.all(4),
                      decoration: const BoxDecoration(color: Color(0xFFE53935), shape: BoxShape.circle),
                      child: const Icon(Icons.delete_outline, color: Colors.white, size: 14)))),
                  if (e.key == 0) const Positioned(left: 4, bottom: 4, child: DecoratedBox(
                    decoration: BoxDecoration(color: orange, borderRadius: BorderRadius.all(Radius.circular(5))),
                    child: Padding(padding: EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                      child: Text('COVER', style: TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.w900))))),
                ]),
              )),
              ...pending.map((p) => GestureDetector(
                onTap: p.failed ? () => startUpload(p) : null,
                child: Stack(children: [
                  Container(width: 88, height: 88, clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(13), border: Border.all(color: p.failed ? const Color(0xFFE53935) : line)),
                    child: Image.file(File(p.file.path), fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => const Center(child: Icon(Icons.image_outlined, color: muted)))),
                  Positioned.fill(child: Container(
                    decoration: BoxDecoration(color: Colors.black.withOpacity(.45), borderRadius: BorderRadius.circular(13)),
                    child: Center(child: p.failed
                      ? const Column(mainAxisSize: MainAxisSize.min, children: [
                          Icon(Icons.refresh_rounded, color: Colors.white, size: 22),
                          SizedBox(height: 2),
                          Text('Retry', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
                        ])
                      : Stack(alignment: Alignment.center, children: [
                          SizedBox(width: 34, height: 34, child: CircularProgressIndicator(
                            value: p.progress > 0 && p.progress < 1 ? p.progress : null,
                            strokeWidth: 3, color: Colors.white, backgroundColor: Colors.white24)),
                          Text('${(p.progress * 100).round()}', style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w800)),
                        ])))),
                  Positioned(top: 4, right: 4, child: InkWell(onTap: () => refresh(() => pending.remove(p)),
                    child: Container(padding: const EdgeInsets.all(4),
                      decoration: const BoxDecoration(color: Color(0xFFE53935), shape: BoxShape.circle),
                      child: const Icon(Icons.close_rounded, color: Colors.white, size: 14)))),
                ]),
              )),
            ]),
            if (pending.any((p) => p.failed)) Padding(padding: const EdgeInsets.only(top: 8),
              child: Text(pending.firstWhere((p) => p.failed).error ?? 'Upload failed. Tap the photo to retry.',
                style: const TextStyle(color: Color(0xFFE53935), fontSize: 11.5, fontWeight: FontWeight.w600))),
            if (photos.length > 1) const Padding(padding: EdgeInsets.only(top: 8),
              child: Text('Tip: tap a photo to make it the cover image.', style: TextStyle(color: muted, fontSize: 11))),
            const SizedBox(height: 10),
            OutlinedButton.icon(onPressed: totalPhotos() >= 10 ? null : choosePhotoSource,
              icon: const Icon(Icons.add_photo_alternate_outlined, size: 18), label: const Text('Add photos'),
              style: OutlinedButton.styleFrom(foregroundColor: ink, side: const BorderSide(color: line),
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)))),
            const SizedBox(height: 22), label('Visibility & front page placement *'),
            promotionCard('free', 'Standard Free Ad', 'Free (₦0)',
              'Listed in its selected category. Standard free listings are not placed in the homepage promotion feed.'),
            const SizedBox(height: 10),
            promotionCard('paid_homepage', 'Paid Front Page Promotion & VIP Spotlight', 'Coming Soon',
              'Paid promotion will be enabled after the Cloudflare manual bank-transfer flow is connected on Android.',
              enabled: false),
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

          Future<void> submit() async {
            final amount = num.tryParse(priceCtrl.text.replaceAll(',', '').trim()) ?? 0;
            if (titleCtrl.text.trim().isEmpty || amount <= 0 || cityCtrl.text.trim().isEmpty || photos.isEmpty) {
              notify('Complete the required details and add at least one product photo.');
              return;
            }
            final videoLink = videoUrlCtrl.text.trim();
            if (videoLink.isNotEmpty) {
              final parsedVideoLink = Uri.tryParse(videoLink);
              if (parsedVideoLink == null || parsedVideoLink.scheme != 'https' || !parsedVideoLink.hasAuthority || parsedVideoLink.host.isEmpty) {
                notify('Enter a valid secure video link beginning with https://');
                return;
              }
            }
            if (pending.isNotEmpty) {
              notify('Wait for your photos to finish uploading, or remove any that failed.');
              return;
            }
            if (used >= _listingLimit) {
              Navigator.pop(dialogContext); _showUpgradePlansModal(); return;
            }
            if (submitting) return;
            refresh(() => submitting = true);
            final submittedTitle = titleCtrl.text.trim();
            const countryCodes = {
              'Nigeria':'NG','Ghana':'GH','Kenya':'KE','United Kingdom':'GB',
              'United States':'US','Canada':'CA',
            };
            try {
              await DiasApi.createListing(
                title: submittedTitle,
                description: descriptionCtrl.text.trim(),
                category: category,
                condition: condition,
                priceNaira: amount,
                countryCode: countryCodes[country] ?? 'NG',
                city: cityCtrl.text.trim(),
                imageUrls: List<String>.from(photos),
                videoUrl: videoLink,
                attributes: {
                  for (final entry in attributeCtrls.entries)
                    if (entry.value.text.trim().isNotEmpty)
                      entry.key: entry.value.text.trim(),
                },
              );
              await _loadMarketplace();
              if (!dialogContext.mounted) return;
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
            } catch (error) {
              if (dialogContext.mounted) refresh(() => submitting = false);
              notify(error is DiasApiException ? error.message : 'Your listing could not be submitted.');
            }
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
                              Flexible(child: Text(step == 1 ? 'Continue to Location & Details' :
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
      titleCtrl.dispose(); priceCtrl.dispose(); descriptionCtrl.dispose(); videoUrlCtrl.dispose(); cityCtrl.dispose();
    });
  }

  // ADMIN MODERATION MODAL
  Future<void> _showAdminApplicationModal() async {
    if (!_isLoggedIn) { _showAuthModal(); return; }
    Map<String, dynamic>? application;
    try {
      final result = await DiasApi.fetchAdminApplication();
      application = result['application'] is Map ? Map<String, dynamic>.from(result['application'] as Map) : null;
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error is DiasApiException ? error.message : 'Application status could not be loaded.')));
      return;
    }
    if (!mounted) return;
    final nameCtrl = TextEditingController(text: (_currentUser['name'] ?? '').toString());
    final experienceCtrl = TextEditingController();
    final reasonCtrl = TextEditingController();
    showModalBottomSheet<void>(
      context: context, isScrollControlled: true, useSafeArea: true,
      builder: (ctx) => StatefulBuilder(builder: (ctx, setSheetState) {
        final status = (application?['status'] ?? '').toString();
        final pending = status == 'pending';
        final approved = status == 'approved';
        return Padding(
          padding: EdgeInsets.fromLTRB(18, 18, 18, MediaQuery.of(ctx).viewInsets.bottom + 20),
          child: SingleChildScrollView(child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
            Row(children: [const Expanded(child: Text('Dias Administrator', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w900)),), IconButton(onPressed: () => Navigator.pop(ctx), icon: const Icon(Icons.close))]),
            const Text('Administrator access is reviewed by the founder. Applying does not grant admin permissions.', style: TextStyle(color: Color(0xFF73777F),fontSize:12,height:1.4)),
            const SizedBox(height: 14),
            if (approved || pending) ...[
              Container(width: double.infinity,padding: const EdgeInsets.all(14),decoration: BoxDecoration(color: approved ? const Color(0xFFEAF7EF) : const Color(0xFFFFF5E8),borderRadius: BorderRadius.circular(14)),child: Column(crossAxisAlignment: CrossAxisAlignment.start,children: [
                Text(approved ? 'APPLICATION APPROVED' : 'APPLICATION UNDER REVIEW',style: TextStyle(fontWeight: FontWeight.w900,color: approved ? Colors.green.shade800 : Colors.orange.shade900)),
                const SizedBox(height: 6),
                Text(approved ? 'Your account has administrator access. Sign out and sign back in with this Gmail if the Admin Login option is not yet visible.' : 'Your application has been received. You will get an in-app notification when it is reviewed.',style: const TextStyle(fontSize:12,height:1.4)),
                if ((application?['admin_note'] ?? '').toString().isNotEmpty) Padding(padding: const EdgeInsets.only(top:8),child: Text('Review note: ${application?['admin_note']}',style: const TextStyle(fontSize:12))),
              ])),
            ] else ...[
              TextField(controller:nameCtrl,decoration:const InputDecoration(labelText:'Full name',border:OutlineInputBorder())),
              const SizedBox(height:10),
              TextField(controller:experienceCtrl,minLines:3,maxLines:5,decoration:const InputDecoration(labelText:'Relevant leadership, moderation or operations experience',hintText:'Describe your experience (at least 20 characters)',border:OutlineInputBorder())),
              const SizedBox(height:10),
              TextField(controller:reasonCtrl,minLines:3,maxLines:5,decoration:const InputDecoration(labelText:'Why do you want to serve as a Dias administrator?',hintText:'Explain your motivation and how you will protect the community (at least 30 characters)',border:OutlineInputBorder())),
              const SizedBox(height:14),
              SizedBox(width:double.infinity,child:ElevatedButton.icon(onPressed:() async {
                try {
                  await DiasApi.submitAdminApplication(fullName:nameCtrl.text,experience:experienceCtrl.text,reason:reasonCtrl.text);
                  final refreshed=await DiasApi.fetchAdminApplication();
                  application=refreshed['application'] is Map ? Map<String,dynamic>.from(refreshed['application'] as Map) : {'status':'pending'};
                  setSheetState((){});
                } catch(error) {
                  if(ctx.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(error is DiasApiException ? error.message : 'Application could not be submitted.')));
                }
              },icon:const Icon(Icons.send_rounded),label:const Text('Submit application'))),
            ],
          ])),
        );
      }),
    ).whenComplete(() { nameCtrl.dispose(); experienceCtrl.dispose(); reasonCtrl.dispose(); });
  }

  Future<void> _showAdminApplicationsReview() async {
    List<Map<String,dynamic>> applications=[];
    try {
      final result=await DiasApi.fetchAdminApplications();
      applications=List<Map<String,dynamic>>.from(result['applications'] as List? ?? []);
    } catch(error) {
      if(mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(error is DiasApiException ? error.message : 'Applications could not be loaded.')));
      return;
    }
    if(!mounted)return;
    showModalBottomSheet<void>(context:context,isScrollControlled:true,useSafeArea:true,builder:(ctx)=>StatefulBuilder(builder:(ctx,setSheetState){
      final pending=applications.where((a)=>a['status']=='pending').toList();
      return SizedBox(height:MediaQuery.of(ctx).size.height*0.78,child:Padding(padding:const EdgeInsets.all(16),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Row(children:[const Expanded(child:Text('Admin applications',style:TextStyle(fontSize:18,fontWeight:FontWeight.w900))),IconButton(onPressed:()=>Navigator.pop(ctx),icon:const Icon(Icons.close))]),
        Text('${pending.length} awaiting your decision',style:const TextStyle(color:Color(0xFF73777F),fontSize:12)),
        const Divider(),
        Expanded(child:pending.isEmpty?const Center(child:Text('No pending administrator applications.')):ListView.builder(itemCount:pending.length,itemBuilder:(context,index){
          final item=pending[index];
          return Card(child:Padding(padding:const EdgeInsets.all(12),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
            Text((item['full_name']??'Applicant').toString(),style:const TextStyle(fontWeight:FontWeight.w900)),
            Text((item['email']??'').toString(),style:const TextStyle(color:Color(0xFF73777F),fontSize:12)),
            const SizedBox(height:8),
            const Text('Experience',style:TextStyle(fontWeight:FontWeight.w800,fontSize:12)),
            Text((item['experience']??'').toString(),style:const TextStyle(fontSize:12)),
            const SizedBox(height:8),
            const Text('Reason for applying',style:TextStyle(fontWeight:FontWeight.w800,fontSize:12)),
            Text((item['reason']??'').toString(),style:const TextStyle(fontSize:12)),
            const SizedBox(height:10),
            Wrap(spacing:8,children:[
              ElevatedButton.icon(onPressed:() async {try{await DiasApi.reviewAdminApplication(item['id'].toString(),status:'approved');applications.removeWhere((a)=>a['id']==item['id']);setSheetState((){});await _loadNotifications();}catch(e){if(ctx.mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(e is DiasApiException?e.message:'Approval failed.')));}},icon:const Icon(Icons.check,size:16),label:const Text('Approve')),
              OutlinedButton.icon(onPressed:() async {try{await DiasApi.reviewAdminApplication(item['id'].toString(),status:'rejected',note:'Not approved after review.');applications.removeWhere((a)=>a['id']==item['id']);setSheetState((){});await _loadNotifications();}catch(e){if(ctx.mounted)ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(e is DiasApiException?e.message:'Rejection failed.')));}},icon:const Icon(Icons.close,size:16),label:const Text('Reject')),
            ]),
          ])));
        })),
      ])));
    }));
  }

  Future<void> _showAdminOperationsMenu() async {
    showModalBottomSheet<void>(
      context: context, isScrollControlled: true, backgroundColor: Colors.transparent,
      builder: (menuContext) => Container(
        padding: const EdgeInsets.fromLTRB(18, 18, 18, 28),
        decoration: const BoxDecoration(color: Color(0xFFF5F7FA), borderRadius: BorderRadius.vertical(top: Radius.circular(25))),
        child: SafeArea(child: Column(mainAxisSize: MainAxisSize.min, children: [
          Row(children: [const Expanded(child: Text('Marketplace operations', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900))), IconButton(onPressed: () => Navigator.pop(menuContext), icon: const Icon(Icons.close_rounded))]),
          const SizedBox(height: 6),
          _adminOperationTile(menuContext, Icons.verified_user_rounded, 'Seller verification', 'Review identity and seller applications', 'verifications', const Color(0xFF4778D8)),
          _adminOperationTile(menuContext, Icons.account_balance_rounded, 'Bank payment requests', 'Confirm or reject manual transfers', 'payments', const Color(0xFF0D9488)),
          _adminOperationTile(menuContext, Icons.account_balance_wallet_rounded, 'Seller payouts', 'Review and process Paystack transfers', 'payouts', const Color(0xFFE85D04)),
          _adminOperationTile(menuContext, Icons.gavel_rounded, 'Order disputes', 'Review buyer and seller cases', 'disputes', const Color(0xFFB45309)),
          _adminOperationTile(menuContext, Icons.trending_up_rounded, 'Revenue & transactions', 'Inspect confirmed marketplace transactions', 'revenue', const Color(0xFF7C3AED)),
          _adminOperationTile(menuContext, Icons.settings_suggest_rounded, 'Plans, fees & advertising', 'Edit seller plans, promotions, Dias Deal fees and campaigns', 'settings', const Color(0xFF0F766E)),
        ])),
      ),
    );
  }

  Widget _adminOperationTile(BuildContext menuContext, IconData icon, String title, String subtitle, String kind, Color tint) {
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: ListTile(
        tileColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(15), side: const BorderSide(color: Color(0xFFE7EBF1))),
        leading: Container(width: 40, height: 40, decoration: BoxDecoration(color: tint.withOpacity(.10), borderRadius: BorderRadius.circular(12)), child: Icon(icon, color: tint)),
        title: Text(title, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900)),
        subtitle: Text(subtitle, style: const TextStyle(fontSize: 10)),
        trailing: const Icon(Icons.chevron_right_rounded),
        onTap: () { Navigator.pop(menuContext); _showAdminRecordsSheet(kind); },
      ),
    );
  }

  Future<void> _showAdminRecordsSheet(String kind) async {
    if (kind == 'settings') { _showAdminMarketplaceSettings(); return; }
    late Future<Map<String, dynamic>> future;
    late String title;
    late String listKey;
    if (kind == 'verifications') { future = DiasApi.fetchAdminSellerVerifications(); title = 'Seller verification'; listKey = 'submissions'; }
    else if (kind == 'payments') { future = DiasApi.fetchAdminPaymentRequests(); title = 'Bank payment requests'; listKey = 'requests'; }
    else if (kind == 'payouts') { future = DiasApi.fetchAdminPayouts(); title = 'Seller payouts'; listKey = 'payouts'; }
    else if (kind == 'disputes') { future = DiasApi.fetchAdminDisputes(); title = 'Order disputes'; listKey = 'disputes'; }
    else { future = DiasApi.fetchAdminTransactions(); title = 'Revenue & transactions'; listKey = 'transactions'; }

    showModalBottomSheet<void>(
      context: context, isScrollControlled: true, backgroundColor: Colors.transparent,
      builder: (sheetContext) => Container(
        height: MediaQuery.of(sheetContext).size.height * .88,
        decoration: const BoxDecoration(color: Color(0xFFF5F7FA), borderRadius: BorderRadius.vertical(top: Radius.circular(25))),
        child: SafeArea(child: Column(children: [
          Padding(padding: const EdgeInsets.fromLTRB(16, 12, 12, 10), child: Row(children: [
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF172033))),
              const SizedBox(height: 3),
              const Text('Secure Dias administrator workspace', style: TextStyle(fontSize: 10, color: Color(0xFF7B8493))),
            ])),
            IconButton(onPressed: () => Navigator.pop(sheetContext), icon: const Icon(Icons.close_rounded)),
          ])),
          Expanded(child: FutureBuilder<Map<String, dynamic>>(
            future: future,
            builder: (context, snapshot) {
              if (snapshot.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
              if (snapshot.hasError) return Center(child: Padding(padding: const EdgeInsets.all(24), child: Text(snapshot.error.toString(), textAlign: TextAlign.center)));
              final records = List<Map<String, dynamic>>.from(snapshot.data?[listKey] as List? ?? const []);
              if (records.isEmpty) return Center(child: Column(mainAxisSize: MainAxisSize.min, children: [
                const Icon(Icons.inbox_rounded, size: 42, color: Color(0xFF9AA3B2)),
                const SizedBox(height: 10),
                Text('No ' + title.toLowerCase() + ' found', style: const TextStyle(fontWeight: FontWeight.w800, color: Color(0xFF475467))),
              ]));
              return ListView.separated(
                padding: const EdgeInsets.fromLTRB(14, 4, 14, 22), itemCount: records.length,
                separatorBuilder: (_, __) => const SizedBox(height: 9),
                itemBuilder: (_, index) {
                  final row = records[index];
                  final status = (row['status'] ?? (kind == 'revenue' ? 'confirmed' : 'pending')).toString();
                  final amount = ((row['amount_minor'] as num? ?? 0) / 100).toStringAsFixed(2);
                  late String primary;
                  late String secondary;
                  if (kind == 'verifications') { primary = (row['fullName'] ?? row['legal_name'] ?? 'Seller application').toString(); secondary = (row['email'] ?? '').toString() + ' · ' + (row['profession'] ?? '').toString() + ' · ' + (row['country_code'] ?? '').toString(); }
                  else if (kind == 'payments') { primary = (row['package_name'] ?? row['purpose'] ?? 'Payment request').toString(); secondary = (row['email'] ?? '').toString() + ' · ₦' + amount; }
                  else if (kind == 'payouts') { primary = (row['seller_name'] ?? row['seller_email'] ?? 'Seller payout').toString(); secondary = (row['bank_name'] ?? '').toString() + ' · ' + (row['masked_account_number'] ?? '').toString() + ' · ₦' + amount; }
                  else if (kind == 'disputes') { primary = 'Order ' + (row['order_id'] ?? '').toString(); secondary = (row['reason'] ?? '').toString() + ' · Buyer: ' + (row['buyer_email'] ?? '').toString(); }
                  else { primary = (row['description'] ?? row['purpose'] ?? 'Marketplace transaction').toString(); secondary = (row['email'] ?? '').toString() + ' · ' + (row['confirmed_at'] ?? '').toString() + ' · ₦' + amount; }
                  final isPending = status == 'pending' || status == 'pending_review';
                  return Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE7EBF1))),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Expanded(child: Text(primary, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFF202938)))),
                        Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5), decoration: BoxDecoration(color: isPending ? const Color(0xFFFFF1E8) : const Color(0xFFEAF8F1), borderRadius: BorderRadius.circular(20)), child: Text(status.replaceAll('_', ' ').toUpperCase(), style: TextStyle(fontSize: 8, fontWeight: FontWeight.w900, color: isPending ? const Color(0xFFE85D04) : const Color(0xFF159B72)))),
                      ]),
                      const SizedBox(height: 5),
                      Text(secondary, style: const TextStyle(fontSize: 10, height: 1.4, color: Color(0xFF7B8493))),
                      if (kind == 'disputes') Padding(padding: const EdgeInsets.only(top: 8), child: Text((row['details'] ?? '').toString(), maxLines: 4, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, color: Color(0xFF475467)))),
                      if (kind == 'verifications') Padding(
                        padding: const EdgeInsets.only(top: 8),
                        child: Text(
                          'Residence: ${row['address'] ?? ''}, ${row['city'] ?? ''}, ${row['region'] ?? ''}, ${row['postal_code'] ?? ''} · GPS: ${row['location_lat'] ?? 'not captured'}, ${row['location_lng'] ?? ''} · Accuracy: ${row['location_accuracy_m'] ?? '—'}m',
                          style: const TextStyle(fontSize: 10, height: 1.45, color: Color(0xFF475467)),
                        ),
                      ),
                      if (kind == 'verifications' && row['hasDocument'] == true) Padding(padding: const EdgeInsets.only(top: 8), child: _adminActionButton('View protected ID document', const Color(0xFF4778D8), () => _showAdminVerificationDocument((row['id'] ?? '').toString(), primary))),
                      if ((isPending || (kind == 'disputes' && status == 'reviewing')) && kind != 'revenue') ...[
                        const SizedBox(height: 11),
                        Wrap(spacing: 8, runSpacing: 7, children: [
                          if (kind == 'verifications') _adminActionButton('Approve seller', const Color(0xFF159B72), () => _runAdminRecordAction(kind, row, 'approved', sheetContext)),
                          if (kind == 'verifications') _adminActionButton('Reject', const Color(0xFFCE3F45), () => _runAdminRecordAction(kind, row, 'rejected', sheetContext)),
                          if (kind == 'payments') _adminActionButton('Confirm payment', const Color(0xFF159B72), () => _runAdminRecordAction(kind, row, 'approved', sheetContext)),
                          if (kind == 'payments') _adminActionButton('Reject', const Color(0xFFCE3F45), () => _runAdminRecordAction(kind, row, 'rejected', sheetContext)),
                          if (kind == 'payouts') _adminActionButton('Send payout', const Color(0xFF159B72), () => _runAdminRecordAction(kind, row, 'approve', sheetContext)),
                          if (kind == 'payouts') _adminActionButton('Reject payout', const Color(0xFFCE3F45), () => _runAdminRecordAction(kind, row, 'reject', sheetContext)),
                          if (kind == 'disputes') _adminActionButton('Start review', const Color(0xFF4778D8), () => _runAdminRecordAction(kind, row, 'reviewing', sheetContext)),
                          if (kind == 'disputes') _adminActionButton('Resolve for buyer', const Color(0xFF159B72), () => _runAdminRecordAction(kind, row, 'resolved_buyer', sheetContext)),
                          if (kind == 'disputes') _adminActionButton('Resolve for seller', const Color(0xFFCE3F45), () => _runAdminRecordAction(kind, row, 'resolved_seller', sheetContext)),
                        ]),
                      ],
                      if (kind == 'payouts' && status == 'otp') Padding(padding: const EdgeInsets.only(top: 10), child: _adminActionButton('Enter transfer OTP', const Color(0xFF4778D8), () => _runAdminRecordAction(kind, row, 'finalize', sheetContext))),
                    ]),
                  );
                },
              );
            },
          )),
        ])),
      ),
    );
  }

  Widget _adminActionButton(String label, Color color, VoidCallback onPressed) => OutlinedButton(
    onPressed: onPressed,
    style: OutlinedButton.styleFrom(foregroundColor: color, side: BorderSide(color: color.withOpacity(.35)), padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10))),
    child: Text(label, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800)),
  );

  Future<void> _runAdminRecordAction(String kind, Map<String, dynamic> row, String action, BuildContext sheetContext) async {
    final id = (row['id'] ?? '').toString();
    try {
      if (kind == 'verifications') {
        await DiasApi.reviewAdminSellerVerification(id, status: action, adminNote: action == 'rejected' ? 'Please review the information and resubmit.' : '');
      } else if (kind == 'payments') {
        final approved = await showDialog<bool>(context: context, builder: (dialogContext) => AlertDialog(
          title: Text(action == 'approved' ? 'Confirm payment?' : 'Reject payment?'),
          content: Text(action == 'approved' ? 'Confirm ' + (row['package_name'] ?? 'this package').toString() + ' for ' + (row['email'] ?? 'this member').toString() + '? The package will be activated.' : 'Reject this bank transfer request?'),
          actions: [TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('Cancel')), ElevatedButton(onPressed: () => Navigator.pop(dialogContext, true), child: const Text('Continue'))],
        ));
        if (approved != true) return;
        if (action == 'approved') {
          final config = await DiasApi.fetchAdminMarketplaceConfig();
          final purpose = (row['purpose'] ?? '').toString();
          if (purpose == 'listing_promotion') {
            final packages = List<Map<String, dynamic>>.from(config['promotionPackages'] as List? ?? const []);
            final matches = packages.where((item) => item['id'].toString() == (row['package_id'] ?? '').toString()).toList();
            if (matches.isEmpty) throw DiasApiException('The matching promotion package is missing. Update the package in the web admin before approving this payment.');
            final package = matches.first;
            await DiasApi.reviewAdminPaymentRequest(id, status: action, planName: (row['package_name'] ?? '').toString(), durationDays: (package['durationDays'] as num? ?? 7).toInt());
          } else {
            final plans = List<Map<String, dynamic>>.from(config['sellerPlans'] as List? ?? const []);
            final matches = plans.where((item) => item['id'].toString() == (row['package_id'] ?? '').toString()).toList();
            if (matches.isEmpty) throw DiasApiException('The matching seller plan is missing. Update the plan in the web admin before approving this payment.');
            final plan = matches.first;
            await DiasApi.reviewAdminPaymentRequest(id, status: action, planId: (plan['id'] ?? '').toString(), planName: (plan['name'] ?? row['package_name'] ?? '').toString(), listingLimit: (plan['listingLimit'] as num? ?? 5).toInt(), boostsRemaining: (plan['monthlyBoosts'] as num? ?? 0).toInt());
          }
        } else {
          await DiasApi.reviewAdminPaymentRequest(id, status: action, adminNote: 'Payment could not be verified.');
        }
      } else if (kind == 'payouts') {
        if (action == 'finalize') {
          final controller = TextEditingController();
          final otp = await showDialog<String>(context: context, builder: (dialogContext) => AlertDialog(
            title: const Text('Paystack transfer OTP'),
            content: TextField(controller: controller, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Enter OTP', hintText: '4–8 digits')),
            actions: [TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('Cancel')), ElevatedButton(onPressed: () => Navigator.pop(dialogContext, controller.text.trim()), child: const Text('Finalize'))],
          ));
          controller.dispose();
          if (otp == null || otp.isEmpty) return;
          await DiasApi.reviewAdminPayout(id, 'finalize', otp: otp);
        } else {
          final confirmed = await showDialog<bool>(context: context, builder: (dialogContext) => AlertDialog(
            title: Text(action == 'approve' ? 'Send seller payout?' : 'Reject payout request?'),
            content: Text(action == 'approve' ? 'This initiates a real Paystack transfer of ₦' + ((row['amount_minor'] as num? ?? 0) / 100).toStringAsFixed(2) + '. Verify the bank beneficiary before continuing.' : 'Reject this payout and return the reserved balance to the seller?'),
            actions: [TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('Cancel')), ElevatedButton(onPressed: () => Navigator.pop(dialogContext, true), child: const Text('Confirm'))],
          ));
          if (confirmed != true) return;
          await DiasApi.reviewAdminPayout(id, action, note: action == 'reject' ? 'Rejected after admin review.' : '');
        }
      } else if (kind == 'disputes') {
        final confirmed = await showDialog<bool>(context: context, builder: (dialogContext) => AlertDialog(
          title: Text(action == 'reviewing' ? 'Start dispute review?' : 'Resolve dispute?'),
          content: Text(action == 'resolved_buyer' ? 'Resolve for the buyer. This can initiate a refund.' : action == 'resolved_seller' ? 'Resolve for the seller and complete the order.' : 'Mark this case as under review by Dias Support?'),
          actions: [TextButton(onPressed: () => Navigator.pop(dialogContext, false), child: const Text('Cancel')), ElevatedButton(onPressed: () => Navigator.pop(dialogContext, true), child: const Text('Continue'))],
        ));
        if (confirmed != true) return;
        await DiasApi.reviewAdminDispute(id, status: action, adminNote: 'Reviewed by Dias Support.', resolutionNote: 'Decision recorded by Dias Support.');
      }
      if (!mounted) return;
      Navigator.pop(sheetContext);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Admin action completed.')));
      _showAdminRecordsSheet(kind);
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error is DiasApiException ? error.message : 'The admin action could not be completed.')));
    }
  }

  Future<void> _showAdminMarketplaceSettings() async {
    final loaded = DiasApi.fetchAdminMarketplaceConfig();
    showModalBottomSheet<void>(
      context: context, isScrollControlled: true, backgroundColor: Colors.transparent,
      builder: (sheetContext) => Container(
        height: MediaQuery.of(sheetContext).size.height * .92,
        decoration: const BoxDecoration(color: Color(0xFFF5F7FA), borderRadius: BorderRadius.vertical(top: Radius.circular(25))),
        child: SafeArea(child: FutureBuilder<Map<String, dynamic>>(
          future: loaded,
          builder: (context, snapshot) {
            if (snapshot.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
            if (snapshot.hasError) return Center(child: Padding(padding: const EdgeInsets.all(24), child: Text(snapshot.error.toString())));
            final data = snapshot.data ?? {};
            final plans = List<Map<String, dynamic>>.from(data['sellerPlans'] as List? ?? const []);
            final promos = List<Map<String, dynamic>>.from(data['promotionPackages'] as List? ?? const []);
            final ads = List<Map<String, dynamic>>.from(data['adCampaigns'] as List? ?? const []);
            for (final plan in plans) { plan.putIfAbsent('featuresText', () => (plan['features'] as List? ?? const []).join(', ')); }
            final fees = Map<String, dynamic>.from(data['diasDealFees'] as Map? ?? const {'buyerFeePercent': 0, 'buyerFeeFixedMinor': 0});
            return StatefulBuilder(builder: (context, setSheetState) {
              Widget field(Map<String, dynamic> item, String key, String label, {bool numeric = false, int maxLines = 1}) => Padding(
                padding: const EdgeInsets.only(top: 8),
                child: TextFormField(
                  initialValue: (item[key] ?? '').toString(),
                  keyboardType: numeric ? const TextInputType.numberWithOptions(decimal: true) : TextInputType.text,
                  maxLines: maxLines,
                  onChanged: (value) => item[key] = numeric ? (num.tryParse(value) ?? 0) : value,
                  decoration: InputDecoration(labelText: label, isDense: true, filled: true, fillColor: const Color(0xFFF8FAFC), border: OutlineInputBorder(borderRadius: BorderRadius.circular(11))),
                ),
              );
              Widget heading(String title, String subtitle) => Padding(
                padding: const EdgeInsets.only(top: 20, bottom: 8),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: Color(0xFF172033))),
                  const SizedBox(height: 2), Text(subtitle, style: const TextStyle(fontSize: 10, color: Color(0xFF7B8493))),
                ]),
              );
              Widget save(String label, Future<void> Function() action) => SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: () async {
                    try { await action(); if (!mounted) return; ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(label + ' saved successfully.'))); }
                    catch (error) { if (!mounted) return; ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error is DiasApiException ? error.message : 'Could not save ' + label + '.'))); }
                  },
                  icon: const Icon(Icons.save_rounded, size: 17), label: Text('Save ' + label),
                  style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF0B4D3B), foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 13), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
                ),
              );
              return Column(children: [
                Padding(padding: const EdgeInsets.fromLTRB(17, 12, 12, 10), child: Row(children: [
                  const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('Marketplace configuration', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF172033))),
                    Text('Plans, promotions, fees and sponsored ads', style: TextStyle(fontSize: 10, color: Color(0xFF7B8493))),
                  ])),
                  IconButton(onPressed: () => Navigator.pop(sheetContext), icon: const Icon(Icons.close_rounded)),
                ])),
                Expanded(child: ListView(padding: const EdgeInsets.fromLTRB(15, 0, 15, 24), children: [
                  heading('Seller plans', 'Subscription pricing, listing allowances and boosts'),
                  if (plans.isEmpty) const Text('No seller plans are currently saved in API configuration.', style: TextStyle(fontSize: 11, color: Color(0xFF7B8493))),
                  ...plans.map((plan) => Container(
                    margin: const EdgeInsets.only(bottom: 9), padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(15), border: Border.all(color: const Color(0xFFE7EBF1))),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [Expanded(child: field(plan, 'name', 'Plan name')), const SizedBox(width: 8), Expanded(child: field(plan, 'priceMonthly', 'Monthly price (₦)', numeric: true))]),
                      Row(children: [Expanded(child: field(plan, 'listingLimit', 'Listing limit', numeric: true)), const SizedBox(width: 8), Expanded(child: field(plan, 'monthlyBoosts', 'Monthly boosts', numeric: true))]),
                      field(plan, 'featuresText', 'Features (comma separated)', maxLines: 2),
                    ]),
                  )),
                  OutlinedButton.icon(
                    onPressed: () => setSheetState(() => plans.add({
                      'id': 'seller-plan-' + DateTime.now().microsecondsSinceEpoch.toString(),
                      'tier': 'starter', 'name': 'New seller plan', 'badge': 'Starter', 'priceMonthly': 0,
                      'priceAnnual': 0, 'currency': 'NGN', 'listingLimit': 5, 'monthlyBoosts': 0,
                      'isPopular': false, 'features': <String>[], 'featuresText': '',
                    })),
                    icon: const Icon(Icons.add_rounded), label: const Text('Add seller plan'),
                  ),
                  save('seller plans', () async {
                    final prepared = plans.map((p) {
                      final item = Map<String, dynamic>.from(p);
                      if (item['featuresText'] != null) item['features'] = item.remove('featuresText').toString().split(',').map((s) => s.trim()).where((s) => s.isNotEmpty).toList();
                      item['priceMonthly'] = num.tryParse(item['priceMonthly'].toString()) ?? 0;
                      item['listingLimit'] = (num.tryParse(item['listingLimit'].toString()) ?? 1).toInt();
                      item['monthlyBoosts'] = (num.tryParse(item['monthlyBoosts'].toString()) ?? 0).toInt();
                      return item;
                    }).toList();
                    await DiasApi.updateAdminMarketplaceConfig({'sellerPlans': prepared});
                  }),
                  heading('Promotion packages', 'Paid listing promotion price and duration'),
                  if (promos.isEmpty) const Text('No promotion packages are currently saved in API configuration.', style: TextStyle(fontSize: 11, color: Color(0xFF7B8493))),
                  ...promos.map((pkg) => Container(
                    margin: const EdgeInsets.only(bottom: 9), padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(15), border: Border.all(color: const Color(0xFFE7EBF1))),
                    child: Column(children: [
                      Row(children: [Expanded(child: field(pkg, 'title', 'Package title')), const SizedBox(width: 8), Expanded(child: field(pkg, 'price', 'Price (₦)', numeric: true))]),
                      Row(children: [Expanded(child: field(pkg, 'durationDays', 'Duration (days)', numeric: true)), const SizedBox(width: 8), Expanded(child: field(pkg, 'badgeLabel', 'Badge label'))]),
                      field(pkg, 'description', 'Description', maxLines: 2),
                    ]),
                  )),
                  OutlinedButton.icon(
                    onPressed: () => setSheetState(() => promos.add({
                      'id': 'promotion-' + DateTime.now().microsecondsSinceEpoch.toString(),
                      'type': 'boosted', 'title': 'New promotion', 'price': 0, 'currency': 'NGN',
                      'durationDays': 7, 'badgeLabel': 'BOOST', 'description': '', 'features': <String>[],
                    })),
                    icon: const Icon(Icons.add_rounded), label: const Text('Add promotion package'),
                  ),
                  save('promotion packages', () async {
                    final prepared = promos.map((p) { final item = Map<String, dynamic>.from(p); item['price'] = num.tryParse(item['price'].toString()) ?? 0; item['durationDays'] = (num.tryParse(item['durationDays'].toString()) ?? 1).toInt(); return item; }).toList();
                    await DiasApi.updateAdminMarketplaceConfig({'promotionPackages': prepared});
                  }),
                  heading('Dias Deal fees', 'Optional buyer service fee on Dias Deal checkout'),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(15), border: Border.all(color: const Color(0xFFE7EBF1))),
                    child: Column(children: [
                      TextFormField(initialValue: (fees['buyerFeePercent'] ?? 0).toString(), keyboardType: const TextInputType.numberWithOptions(decimal: true), decoration: const InputDecoration(labelText: 'Buyer fee percentage (0–20)'), onChanged: (v) => fees['buyerFeePercent'] = num.tryParse(v) ?? 0),
                      TextFormField(initialValue: ((num.tryParse((fees['buyerFeeFixedMinor'] ?? 0).toString()) ?? 0) / 100).toStringAsFixed(2), keyboardType: const TextInputType.numberWithOptions(decimal: true), decoration: const InputDecoration(labelText: 'Fixed buyer fee (₦, max 10,000)'), onChanged: (v) => fees['buyerFeeFixedMinor'] = ((num.tryParse(v) ?? 0) * 100).round()),
                      const SizedBox(height: 10),
                      save('Dias Deal fees', () async {
                        await DiasApi.updateAdminMarketplaceConfig({'diasDealFees': {
                          'buyerFeePercent': num.tryParse((fees['buyerFeePercent'] ?? 0).toString()) ?? 0,
                          'buyerFeeFixedMinor': (num.tryParse((fees['buyerFeeFixedMinor'] ?? 0).toString()) ?? 0).round(),
                        }});
                      }),
                    ]),
                  ),
                  heading('Advertising campaigns', 'Manage sponsored banners, placements and schedules'),
                  ...ads.map((ad) => Container(
                    margin: const EdgeInsets.only(bottom: 9), padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(15), border: Border.all(color: const Color(0xFFE7EBF1))),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Expanded(child: field(ad, 'title', 'Campaign headline')),
                        DropdownButton<String>(value: ['active','paused','scheduled','ended'].contains(ad['status']) ? ad['status'] as String : 'paused', items: const [
                          DropdownMenuItem(value: 'active', child: Text('Active')), DropdownMenuItem(value: 'paused', child: Text('Paused')),
                          DropdownMenuItem(value: 'scheduled', child: Text('Scheduled')), DropdownMenuItem(value: 'ended', child: Text('Ended')),
                        ], onChanged: (v) => setSheetState(() => ad['status'] = v ?? 'paused')),
                      ]),
                      field(ad, 'advertiserName', 'Advertiser'), field(ad, 'imageUrl', 'HTTPS image URL'), field(ad, 'targetUrl', 'HTTPS destination URL'),
                      DropdownButtonFormField<String>(
                        value: ['homepage_banner','category_banner','search_sponsor','detail_sponsor'].contains(ad['placement']) ? ad['placement'] as String : 'homepage_banner',
                        decoration: const InputDecoration(labelText: 'Placement'),
                        items: const [
                          DropdownMenuItem(value: 'homepage_banner', child: Text('Homepage banner')),
                          DropdownMenuItem(value: 'category_banner', child: Text('Category banner')),
                          DropdownMenuItem(value: 'search_sponsor', child: Text('Search sponsor')),
                          DropdownMenuItem(value: 'detail_sponsor', child: Text('Detail sponsor')),
                        ], onChanged: (v) => ad['placement'] = v ?? 'homepage_banner',
                      ),
                      Row(children: [Expanded(child: field(ad, 'startDate', 'Start date (YYYY-MM-DD)')), const SizedBox(width: 8), Expanded(child: field(ad, 'endDate', 'End date (YYYY-MM-DD)'))]),
                      Text((ad['impressions'] ?? 0).toString() + ' impressions · ' + (ad['clicks'] ?? 0).toString() + ' clicks', style: const TextStyle(fontSize: 10, color: Color(0xFF7B8493))),
                    ]),
                  )),
                  save('advertising campaigns', () async => DiasApi.saveAdminAdCampaigns(ads)),
                  OutlinedButton.icon(
                    onPressed: () {
                      final now = DateTime.now();
                      final date = now.toIso8601String().substring(0, 10);
                      setSheetState(() => ads.insert(0, {
                        'id': 'ad-' + now.microsecondsSinceEpoch.toString(), 'title': 'New Dias campaign', 'advertiserName': '',
                        'imageUrl': '', 'targetUrl': '', 'placement': 'homepage_banner', 'startDate': date,
                        'endDate': date, 'status': 'paused', 'impressions': 0, 'clicks': 0,
                      }));
                    }, icon: const Icon(Icons.add_rounded), label: const Text('Add campaign'),
                  ),
                ])),
              ]);
            });
          },
        )),
      ),
    );
  }

  Future<void> _showAdminVerificationDocument(String id, String title) async {
    showDialog<void>(
      context: context, barrierDismissible: true,
      builder: (dialogContext) => Dialog(
        insetPadding: const EdgeInsets.all(18),
        child: SizedBox(
          height: MediaQuery.of(dialogContext).size.height * .78,
          child: Column(children: [
            Padding(padding: const EdgeInsets.fromLTRB(14, 8, 6, 8), child: Row(children: [
              Expanded(child: Text(title, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14))),
              IconButton(onPressed: () => Navigator.pop(dialogContext), icon: const Icon(Icons.close_rounded)),
            ])),
            Expanded(child: FutureBuilder<http.Response>(
              future: DiasApi.fetchAdminSellerVerificationDocument(id),
              builder: (context, snapshot) {
                if (snapshot.connectionState != ConnectionState.done) return const Center(child: CircularProgressIndicator());
                if (snapshot.hasError) return Center(child: Padding(padding: const EdgeInsets.all(20), child: Text(snapshot.error.toString(), textAlign: TextAlign.center)));
                final response = snapshot.data!;
                final type = response.headers['content-type'] ?? '';
                if (type.startsWith('image/')) return InteractiveViewer(child: Image.memory(response.bodyBytes, fit: BoxFit.contain, errorBuilder: (_, __, ___) => const Center(child: Text('This image could not be displayed.'))));
                if (type == 'application/pdf' || type.toLowerCase().contains('pdf')) return AdminPdfPreview(bytes: response.bodyBytes);
                return Padding(padding: const EdgeInsets.all(22), child: Text('The protected file was retrieved securely, but this file type (' + type + ') is not supported for preview.', textAlign: TextAlign.center));
              },
            )),
          ]),
        ),
      ),
    );
  }

  void _showAdminModal() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) => DefaultTabController(
        length: 3,
        child: StatefulBuilder(builder: (sheetContext, refresh) {
          final pending = _products.where((p) => p['status'] == 'pending').toList();
          final live = _products.where((p) => p['status'] == 'approved' || p['status'] == 'active').length;
          final unread = _notifications.where((n) => !n.read).length;

          Widget metric(String label, String value, IconData icon, Color tint) => Expanded(
            child: Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(17), border: Border.all(color: const Color(0xFFE7EBF1))),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Container(width: 34, height: 34, decoration: BoxDecoration(color: tint.withOpacity(.11), borderRadius: BorderRadius.circular(11)), child: Icon(icon, color: tint, size: 18)),
                const SizedBox(height: 10),
                Text(value, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: Color(0xFF172033))),
                Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w800, color: Color(0xFF7B8493))),
              ]),
            ),
          );

          Widget heading(String title, String subtitle) => Padding(
            padding: const EdgeInsets.fromLTRB(2, 8, 2, 13),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Color(0xFF172033))),
              const SizedBox(height: 3),
              Text(subtitle, style: const TextStyle(fontSize: 11, color: Color(0xFF7B8493))),
            ]),
          );

          Widget action(IconData icon, String title, String subtitle, Color tint, VoidCallback onTap, {String? count}) => Material(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            child: InkWell(
              onTap: onTap,
              borderRadius: BorderRadius.circular(16),
              child: Container(
                padding: const EdgeInsets.all(13),
                decoration: BoxDecoration(borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE7EBF1))),
                child: Row(children: [
                  Container(width: 42, height: 42, decoration: BoxDecoration(color: tint.withOpacity(.10), borderRadius: BorderRadius.circular(13)), child: Icon(icon, color: tint)),
                  const SizedBox(width: 11),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(title, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFF202938))),
                    const SizedBox(height: 3),
                    Text(subtitle, style: const TextStyle(fontSize: 10, color: Color(0xFF7B8493))),
                  ])),
                  if (count != null) Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5), decoration: BoxDecoration(color: const Color(0xFFFFF1E8), borderRadius: BorderRadius.circular(20)), child: Text(count, style: const TextStyle(color: Color(0xFFE85D04), fontSize: 10, fontWeight: FontWeight.w900))),
                  const Icon(Icons.chevron_right_rounded, color: Color(0xFF9AA3B2)),
                ]),
              ),
            ),
          );

          return Container(
            height: MediaQuery.of(sheetContext).size.height * .96,
            decoration: const BoxDecoration(color: Color(0xFFF5F7FA), borderRadius: BorderRadius.vertical(top: Radius.circular(28))),
            child: SafeArea(top: false, child: Column(children: [
              Container(
                padding: const EdgeInsets.fromLTRB(18, 18, 12, 16),
                decoration: const BoxDecoration(
                  gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF111827), Color(0xFF26364D)]),
                  borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
                ),
                child: Column(children: [
                  Row(children: [
                    Container(width: 46, height: 46, decoration: BoxDecoration(color: const Color(0x2AFF6600), borderRadius: BorderRadius.circular(15), border: Border.all(color: const Color(0x66FF6600))), child: const Icon(Icons.admin_panel_settings_rounded, color: Color(0xFFFF914D), size: 25)),
                    const SizedBox(width: 12),
                    const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('DIAS CONTROL CENTRE', style: TextStyle(color: Color(0xFFFFA15C), fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: 1.4)),
                      SizedBox(height: 4),
                      Text('Admin dashboard', style: TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w900)),
                      SizedBox(height: 3),
                      Text('Marketplace operations & platform oversight', style: TextStyle(color: Color(0xFFB8C1CF), fontSize: 10)),
                    ])),
                    IconButton(onPressed: () async { await _loadMarketplace(); if (sheetContext.mounted) refresh(() {}); }, icon: const Icon(Icons.refresh_rounded, color: Colors.white), tooltip: 'Refresh'),
                    IconButton(onPressed: () => Navigator.pop(sheetContext), icon: const Icon(Icons.close_rounded, color: Colors.white), tooltip: 'Close'),
                  ]),
                  const SizedBox(height: 13),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                    decoration: BoxDecoration(color: Colors.white.withOpacity(.08), borderRadius: BorderRadius.circular(13), border: Border.all(color: Colors.white.withOpacity(.10))),
                    child: Row(children: [
                      const Icon(Icons.verified_user_rounded, color: Color(0xFF54D6A0), size: 16),
                      const SizedBox(width: 8),
                      Expanded(child: Text((_currentUser['name'] ?? 'Dias Administrator').toString(), style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800))),
                      const Text('FOUNDER ADMIN', style: TextStyle(color: Color(0xFFFFB27D), fontSize: 8, fontWeight: FontWeight.w900, letterSpacing: 1)),
                    ]),
                  ),
                ]),
              ),
              Container(color: Colors.white, child: const TabBar(
                isScrollable: true,
                tabAlignment: TabAlignment.start,
                labelColor: Color(0xFFE85D04),
                unselectedLabelColor: Color(0xFF7B8493),
                indicatorColor: Color(0xFFFF6600),
                indicatorWeight: 3,
                labelStyle: TextStyle(fontSize: 11, fontWeight: FontWeight.w900),
                tabs: [
                  Tab(icon: Icon(Icons.space_dashboard_rounded, size: 17), text: 'Overview'),
                  Tab(icon: Icon(Icons.fact_check_rounded, size: 17), text: 'Moderation'),
                  Tab(icon: Icon(Icons.groups_rounded, size: 17), text: 'Admin team'),
                ],
              )),
              Expanded(child: TabBarView(children: [
                ListView(padding: const EdgeInsets.fromLTRB(15, 16, 15, 25), children: [
                  heading('Platform at a glance', 'A live snapshot of marketplace activity.'),
                  Row(children: [
                    metric('PENDING REVIEW', pending.length.toString(), Icons.pending_actions_rounded, const Color(0xFFE85D04)),
                    const SizedBox(width: 9),
                    metric('LIVE LISTINGS', live.toString(), Icons.storefront_rounded, const Color(0xFF159B72)),
                    const SizedBox(width: 9),
                    metric('TOTAL LISTINGS', _products.length.toString(), Icons.inventory_2_rounded, const Color(0xFF4778D8)),
                  ]),
                  const SizedBox(height: 9),
                  Row(children: [
                    metric('UNREAD ALERTS', unread.toString(), Icons.notifications_active_rounded, const Color(0xFF8B5CF6)),
                    const SizedBox(width: 9),
                    metric('ADMIN ACCESS', 'ACTIVE', Icons.shield_rounded, const Color(0xFF159B72)),
                  ]),
                  const SizedBox(height: 20),
                  heading('Quick actions', 'Your most important admin tasks in one place.'),
                  action(Icons.fact_check_rounded, 'Review marketplace listings', 'Approve or reject new submissions', const Color(0xFFE85D04), () => DefaultTabController.of(sheetContext).animateTo(1), count: pending.length.toString()),
                  const SizedBox(height: 9),
                  action(Icons.groups_rounded, 'Admin applications', 'Review requests to join the admin team', const Color(0xFF4778D8), () { Navigator.pop(sheetContext); _showAdminApplicationsReview(); }),
                  const SizedBox(height: 9),
                  action(Icons.tune_rounded, 'Marketplace operations', 'Seller checks, payouts, disputes, payments and revenue', const Color(0xFF0D9488), () { Navigator.pop(sheetContext); _showAdminOperationsMenu(); }),
                  const SizedBox(height: 9),
                  action(Icons.notifications_active_rounded, 'Notifications', 'View platform and account alerts', const Color(0xFF8B5CF6), () { Navigator.pop(sheetContext); _openNotifications(); }, count: unread.toString()),
                  const SizedBox(height: 20),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(color: const Color(0xFFFFF4EC), borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFFFE0CC))),
                    child: const Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Icon(Icons.lightbulb_outline_rounded, color: Color(0xFFE85D04), size: 20),
                      SizedBox(width: 10),
                      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Founder control', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w900, color: Color(0xFF873B0C))),
                        SizedBox(height: 4),
                        Text('Admin permissions are verified by the Dias API. A member receives admin access only after an authorised administrator approves the application.', style: TextStyle(fontSize: 10, height: 1.4, color: Color(0xFF8C5839))),
                      ])),
                    ]),
                  ),
                ]),
                ListView(padding: const EdgeInsets.fromLTRB(15, 16, 15, 25), children: [
                  heading('Listing moderation', 'Review new marketplace submissions before publication.'),
                  if (pending.isEmpty)
                    Container(
                      padding: const EdgeInsets.symmetric(vertical: 34, horizontal: 18),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: const Color(0xFFE7EBF1))),
                      child: const Column(children: [
                        Icon(Icons.task_alt_rounded, size: 42, color: Color(0xFF159B72)),
                        SizedBox(height: 10),
                        Text('You’re all caught up', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 15, color: Color(0xFF202938))),
                        SizedBox(height: 4),
                        Text('There are no listings waiting for review.', textAlign: TextAlign.center, style: TextStyle(fontSize: 11, color: Color(0xFF7B8493))),
                      ]),
                    )
                  else ...pending.map((item) => Container(
                    margin: const EdgeInsets.only(bottom: 10),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(17), border: Border.all(color: const Color(0xFFE7EBF1))),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text((item['title'] ?? 'Untitled listing').toString(), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: Color(0xFF202938))),
                      const SizedBox(height: 5),
                      Text((item['price'] ?? '').toString() + ' · Seller: ' + (item['seller'] ?? 'Unknown').toString(), style: const TextStyle(fontSize: 10, color: Color(0xFF7B8493))),
                      const SizedBox(height: 12),
                      Row(children: [
                        Expanded(child: ElevatedButton.icon(
                          style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF159B72), foregroundColor: Colors.white, elevation: 0, padding: const EdgeInsets.symmetric(vertical: 11), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11))),
                          onPressed: () async {
                            try {
                              await DiasApi.reviewListing((item['id'] ?? '').toString(), status: 'approved');
                              await _loadMarketplace();
                              if (sheetContext.mounted) refresh(() {});
                              if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Listing approved and published.')));
                            } catch (error) {
                              if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error is DiasApiException ? error.message : 'Listing approval failed.')));
                            }
                          },
                          icon: const Icon(Icons.check_rounded, size: 16), label: const Text('Approve', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800)),
                        )),
                        const SizedBox(width: 9),
                        Expanded(child: OutlinedButton.icon(
                          style: OutlinedButton.styleFrom(foregroundColor: const Color(0xFFCE3F45), side: const BorderSide(color: Color(0xFFF0C9CC)), padding: const EdgeInsets.symmetric(vertical: 11), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(11))),
                          onPressed: () async {
                            try {
                              await DiasApi.reviewListing((item['id'] ?? '').toString(), status: 'rejected', reason: 'Rejected by admin after review.');
                              await _loadMarketplace();
                              if (sheetContext.mounted) refresh(() {});
                              if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Listing rejected.')));
                            } catch (error) {
                              if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error is DiasApiException ? error.message : 'Listing rejection failed.')));
                            }
                          },
                          icon: const Icon(Icons.close_rounded, size: 16), label: const Text('Reject', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800)),
                        )),
                      ]),
                    ]),
                  )),
                ]),
                ListView(padding: const EdgeInsets.fromLTRB(15, 16, 15, 25), children: [
                  heading('Administrator team', 'Keep platform access controlled and accountable.'),
                  Container(
                    padding: const EdgeInsets.all(15),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(17), border: Border.all(color: const Color(0xFFE7EBF1))),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Row(children: [
                        Container(width: 42, height: 42, decoration: BoxDecoration(color: const Color(0xFFEAF8F1), borderRadius: BorderRadius.circular(13)), child: const Icon(Icons.verified_user_rounded, color: Color(0xFF159B72))),
                        const SizedBox(width: 11),
                        const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text('Founder administrator', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13, color: Color(0xFF202938))),
                          SizedBox(height: 3),
                          Text('Primary platform authority', style: TextStyle(fontSize: 10, color: Color(0xFF7B8493))),
                        ])),
                        const Text('ACTIVE', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w900, color: Color(0xFF159B72))),
                      ]),
                      const SizedBox(height: 10),
                      Text((_currentUser['email'] ?? '').toString(), style: const TextStyle(fontSize: 11, color: Color(0xFF657083))),
                    ]),
                  ),
                  const SizedBox(height: 10),
                  action(Icons.assignment_ind_rounded, 'Review admin applications', 'Approve or reject member applications', const Color(0xFF4778D8), () { Navigator.pop(sheetContext); _showAdminApplicationsReview(); }),
                  const SizedBox(height: 12),
                  Container(padding: const EdgeInsets.all(13), decoration: BoxDecoration(color: const Color(0xFFF0F4FA), borderRadius: BorderRadius.circular(15)), child: const Text('Security: a pending application never grants admin privileges. The server changes a member’s role only after an authorised administrator approves the request.', style: TextStyle(fontSize: 10, height: 1.4, color: Color(0xFF5C6879)))),
                ]),
              ])),
            ])),
          );
        }),
      ),
    );
  }

  // SELLER PLANS MODAL — prices and approvals are controlled by Cloudflare.
  Future<void> _showUpgradePlansModal() async {
    List<Map<String, dynamic>> plans = [];
    try {
      final config = await DiasApi.fetchMarketplaceConfig();
      plans = List<Map<String, dynamic>>.from(config['sellerPlans'] as List? ?? [])
          .where((plan) => plan['tier'] != 'free' && (plan['priceMonthly'] as num? ?? 0) > 0)
          .toList();
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error is DiasApiException ? error.message : 'Seller plans could not be loaded.')),
      );
      return;
    }
    if (!mounted) return;
    if (plans.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('No paid seller plans are currently available.')));
      return;
    }
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => Container(
        height: 540,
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
            const Text('Choose a plan. Paid access starts only after Dias confirms your bank transfer.', style: TextStyle(color: Colors.grey, fontSize: 12)),
            const SizedBox(height: 12),
            ...plans.map((plan) {
              final price = (plan['priceMonthly'] as num?)?.toDouble() ?? 0;
              final currency = (plan['currency'] ?? '₦').toString();
              final formatted = '$currency${price.toStringAsFixed(0)}/mo';
              final limit = (plan['listingLimit'] as num?)?.toInt() ?? 5;
              final boosts = (plan['monthlyBoosts'] as num?)?.toInt() ?? 0;
              return _buildPlanCard(
                (plan['name'] ?? 'Seller plan').toString(),
                formatted,
                limit,
                boosts,
                () {
                  Navigator.pop(ctx);
                  _showPlanPaymentDialog(plan);
                },
              );
            }),
            const SizedBox(height: 10),
            const Center(child: Text('Paystack · Coming Soon', style: TextStyle(color: Colors.grey, fontSize: 11, fontWeight: FontWeight.bold))),
          ],
        ),
      ),
    );
  }

  Future<void> _showPlanPaymentDialog(Map<String, dynamic> plan) async {
    Map<String, dynamic>? bankDetails;
    try {
      final result = await DiasApi.fetchPaymentDetails();
      if (result['details'] is Map) bankDetails = Map<String, dynamic>.from(result['details'] as Map);
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error is DiasApiException ? error.message : 'Bank details could not be loaded.')),
      );
      return;
    }
    if (!mounted) return;
    final sender = TextEditingController();
    final reference = TextEditingController();
    String transferDate = DateTime.now().toIso8601String().substring(0, 10);
    String receiptKey = '';
    String receiptName = '';
    bool uploading = false;
    bool submitting = false;
    String? formError;
    final price = (plan['priceMonthly'] as num?)?.toDouble() ?? 0;
    final amountMinor = (price * 100).round();
    final bankName = (bankDetails?['bankName'] ?? '').toString();
    final accountName = (bankDetails?['accountName'] ?? '').toString();
    final accountNumber = (bankDetails?['accountNumber'] ?? '').toString();
    final hasBankDetails = bankName.isNotEmpty && accountName.isNotEmpty && accountNumber.isNotEmpty;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (sheetContext) => StatefulBuilder(
        builder: (sheetContext, updateSheet) => Padding(
          padding: EdgeInsets.only(bottom: MediaQuery.of(sheetContext).viewInsets.bottom),
          child: SizedBox(
            height: MediaQuery.of(sheetContext).size.height * .86,
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(child: Text('Pay for ${plan['name']}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold))),
                      IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(sheetContext)),
                    ],
                  ),
                  Text('Monthly plan · ₦${price.toStringAsFixed(0)}', style: const TextStyle(color: kBrandOrange, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 12),
                  if (hasBankDetails) Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(13),
                    decoration: BoxDecoration(color: Colors.orange.shade50, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.orange.shade200)),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      const Text('Transfer to this account', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                      const SizedBox(height: 8),
                      Text(bankName, style: const TextStyle(fontSize: 12)),
                      Text(accountName, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                      Row(children: [
                        Expanded(child: Text(accountNumber, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, letterSpacing: 1))),
                        IconButton(
                          tooltip: 'Copy account number',
                          onPressed: () {
                            Clipboard.setData(ClipboardData(text: accountNumber));
                            ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Account number copied.')));
                          },
                          icon: const Icon(Icons.copy, color: kBrandOrange),
                        ),
                      ]),
                      if ((bankDetails?['instructions'] ?? '').toString().isNotEmpty)
                        Text((bankDetails?['instructions'] ?? '').toString(), style: const TextStyle(fontSize: 11, color: Colors.black54)),
                    ]),
                  ) else Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(10)),
                    child: const Text('Dias has not configured bank transfer details yet. Please contact support before making any payment.', style: TextStyle(color: Colors.red, fontSize: 12)),
                  ),
                  const SizedBox(height: 14),
                  TextField(controller: sender, decoration: const InputDecoration(labelText: 'Account name used for transfer *', border: OutlineInputBorder())),
                  const SizedBox(height: 10),
                  ListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Transfer date *', style: TextStyle(fontSize: 12)),
                    subtitle: Text(transferDate),
                    trailing: const Icon(Icons.calendar_month, color: kBrandOrange),
                    onTap: () async {
                      final selected = await showDatePicker(
                        context: sheetContext,
                        initialDate: DateTime.tryParse(transferDate) ?? DateTime.now(),
                        firstDate: DateTime.now().subtract(const Duration(days: 90)),
                        lastDate: DateTime.now(),
                      );
                      if (selected != null) updateSheet(() => transferDate = selected.toIso8601String().substring(0, 10));
                    },
                  ),
                  TextField(controller: reference, decoration: const InputDecoration(labelText: 'Bank transfer reference *', border: OutlineInputBorder())),
                  const SizedBox(height: 10),
                  OutlinedButton.icon(
                    onPressed: uploading ? null : () async {
                      final picked = await FilePicker.platform.pickFiles(
                        type: FileType.custom,
                        allowedExtensions: ['jpg','jpeg','png','webp','pdf'],
                        allowMultiple: false,
                      );
                      final file = picked?.files.single;
                      if (file?.path == null) return;
                      updateSheet(() { uploading = true; formError = null; });
                      try {
                        final uploaded = await DiasApi.uploadPrivateFile(filePath: file!.path!, fileName: file.name, purpose: 'receipt');
                        updateSheet(() {
                          receiptKey = (uploaded['key'] ?? '').toString();
                          receiptName = file.name;
                        });
                      } catch (error) {
                        updateSheet(() => formError = error is DiasApiException ? error.message : 'Receipt upload failed.');
                      } finally {
                        updateSheet(() => uploading = false);
                      }
                    },
                    icon: uploading ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.attach_file),
                    label: Text(uploading ? 'Uploading receipt…' : receiptName.isEmpty ? 'Attach transfer receipt (optional)' : 'Receipt attached: $receiptName'),
                  ),
                  if (formError != null) Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Text(formError!, style: const TextStyle(color: Colors.red, fontSize: 11)),
                  ),
                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      style: ElevatedButton.styleFrom(backgroundColor: kBrandOrange, foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 14)),
                      onPressed: !hasBankDetails || submitting || uploading ? null : () async {
                        if (sender.text.trim().isEmpty || reference.text.trim().isEmpty) {
                          updateSheet(() => formError = 'Enter the sender name and bank reference.');
                          return;
                        }
                        updateSheet(() { submitting = true; formError = null; });
                        try {
                          await DiasApi.createPaymentRequest({
                            'purpose': 'seller_subscription',
                            'amountMinor': amountMinor,
                            'packageId': (plan['id'] ?? '').toString(),
                            'packageName': (plan['name'] ?? 'Seller plan').toString(),
                            'senderName': sender.text.trim(),
                            'transferDate': transferDate,
                            'bankReference': reference.text.trim(),
                            if (receiptKey.isNotEmpty) 'receiptKey': receiptKey,
                          });
                          if (sheetContext.mounted) Navigator.pop(sheetContext);
                          if (mounted) {
                            Navigator.pop(context);
                            ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Payment request submitted. Your plan activates only after admin confirmation.')));
                          }
                        } catch (error) {
                          updateSheet(() => formError = error is DiasApiException ? error.message : 'Payment request could not be submitted.');
                        } finally {
                          if (sheetContext.mounted) updateSheet(() => submitting = false);
                        }
                      },
                      child: submitting ? const CircularProgressIndicator(color: Colors.white) : const Text('Submit transfer for confirmation', style: TextStyle(fontWeight: FontWeight.bold)),
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Center(child: Text('Paystack · Coming Soon', style: TextStyle(color: Colors.grey, fontSize: 10))),
                ],
              ),
            ),
          ),
        ),
      ),
    ).whenComplete(() {
      sender.dispose();
      reference.dispose();
    });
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
            Text('Payment Safety'),
          ],
        ),
        content: const Text('Dias currently does not collect buyer-to-seller payments or hold funds in escrow. Buyers and sellers arrange payment and delivery directly. Verify the item and seller before making payment.'),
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
            Text('2. Payment Safety: Dias does not currently process buyer-to-seller payments or hold funds in escrow. Verify items and sellers before paying.'),
            SizedBox(height: 6),
            Text('3. Transparent Promotions: Promoted placements increase exposure across feeds without false guarantees.'),
            SizedBox(height: 6),
            Text('4. Data Privacy: Identity documents are stored in private Cloudflare storage and accessed through protected account permissions.'),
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
            child: Text('Select marketplace region', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ),
          ListTile(title: const Text('Lagos, Nigeria 🇳🇬'), onTap: () { setState(() => _selectedCity = 'Lagos 🇳🇬'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Abuja, Nigeria 🇳🇬'), onTap: () { setState(() => _selectedCity = 'Abuja 🇳🇬'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Accra, Ghana 🇬🇭'), onTap: () { setState(() => _selectedCity = 'Accra 🇬🇭'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Nairobi, Kenya 🇰🇪'), onTap: () { setState(() => _selectedCity = 'Nairobi 🇰🇪'); Navigator.pop(ctx); }),
          ListTile(title: const Text('London, UK 🇬🇧'), onTap: () { setState(() => _selectedCity = 'London 🇬🇧'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Atlanta, US 🇺🇸'), onTap: () { setState(() => _selectedCity = 'Atlanta 🇺🇸'); Navigator.pop(ctx); }),
        ],
      ),
    );
  }
}

class SellerStorefrontView extends StatelessWidget {
  final Map<String, dynamic> seller;
  final List<Map<String, dynamic>> listings;
  final ValueChanged<Map<String, dynamic>> onOpenProduct;

  const SellerStorefrontView({super.key, required this.seller, required this.listings, required this.onOpenProduct});

  @override
  Widget build(BuildContext context) {
    final name = (seller['name'] ?? 'Dias Seller').toString();
    final photo = (seller['photo'] ?? '').toString();
    final bio = (seller['bio'] ?? '').toString().trim();
    final profession = (seller['profession'] ?? '').toString().trim();
    final country = (seller['countryCode'] ?? '').toString().trim();
    final verified = seller['verified'] == true;
    return Scaffold(
      backgroundColor: const Color(0xFFF7F5F1),
      appBar: AppBar(title: const Text('Seller storefront', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 17)),
        backgroundColor: Colors.white, foregroundColor: const Color(0xFF20242B), elevation: 0),
      body: CustomScrollView(slivers: [
        SliverToBoxAdapter(child: Container(
          margin: const EdgeInsets.fromLTRB(14, 14, 14, 12), padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: const Color(0xFFECE7E0))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              CircleAvatar(radius: 36, backgroundColor: const Color(0xFFFFE8D9),
                backgroundImage: photo.startsWith('http') ? NetworkImage(photo) : null,
                child: photo.startsWith('http') ? null : const Icon(Icons.storefront, color: Color(0xFFFF6600), size: 30)),
              const SizedBox(width: 14),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(name, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: Color(0xFF20242B))),
                const SizedBox(height: 5),
                Row(children: [
                  if (verified) const Icon(Icons.verified, color: Color(0xFF159B72), size: 16),
                  if (verified) const SizedBox(width: 4),
                  Flexible(child: Text(verified ? 'Verified Dias seller' : 'Dias marketplace seller',
                    style: TextStyle(fontSize: 11, color: verified ? const Color(0xFF159B72) : Colors.grey, fontWeight: FontWeight.w700))),
                ]),
                if (profession.isNotEmpty || country.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text([profession, country].where((v) => v.isNotEmpty).join(' · '), style: const TextStyle(fontSize: 11, color: Color(0xFF73777F))),
                ],
              ])),
            ]),
            if (bio.isNotEmpty) ...[
              const SizedBox(height: 14),
              Text(bio, style: const TextStyle(fontSize: 13, height: 1.45, color: Color(0xFF454A52))),
            ],
            const SizedBox(height: 14), Container(height: 1, color: const Color(0xFFECE7E0)), const SizedBox(height: 12),
            Row(children: [
              const Icon(Icons.storefront_outlined, color: Color(0xFFFF6600), size: 18), const SizedBox(width: 7),
              Text('${listings.length} products available', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: Color(0xFF303640))),
            ]),
          ]),
        )),
        SliverPadding(padding: const EdgeInsets.fromLTRB(14, 0, 14, 24),
          sliver: listings.isEmpty
            ? const SliverToBoxAdapter(child: Center(child: Padding(padding: EdgeInsets.all(35),
                child: Text('This seller has no approved products yet.', style: TextStyle(color: Colors.grey, fontSize: 13)))))
            : SliverGrid(
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2, crossAxisSpacing: 10, mainAxisSpacing: 10, childAspectRatio: .68),
                delegate: SliverChildBuilderDelegate((context, index) {
                  final item = listings[index];
                  final image = (item['imageUrl'] ?? '').toString();
                  return InkWell(
                    borderRadius: BorderRadius.circular(16), onTap: () => onOpenProduct(item),
                    child: Container(
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFECE7E0))),
                      clipBehavior: Clip.antiAlias,
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Expanded(child: image.isEmpty
                          ? const ColoredBox(color: Color(0xFFF1EEE9), child: Center(child: Icon(Icons.image_outlined, color: Colors.grey, size: 34)))
                          : appImage(image, width: double.infinity, fit: BoxFit.cover,
                              errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFF1EEE9), child: Center(child: Icon(Icons.image_outlined, color: Colors.grey, size: 34))))),
                        Padding(padding: const EdgeInsets.fromLTRB(10, 9, 10, 10), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text((item['title'] ?? '').toString(), maxLines: 2, overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: Color(0xFF20242B))),
                          const SizedBox(height: 5),
                          Text((item['price'] ?? '').toString(), maxLines: 1, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: Color(0xFFFF6600))),
                        ])),
                      ]),
                    ),
                  );
                }, childCount: listings.length),
              )),
      ]),
    );
  }
}

class ProductDetailView extends StatefulWidget {
  final Map<String, dynamic> item;
  final bool isSaved;
  final VoidCallback onToggleSave;
  final VoidCallback onMessageSeller;
  final VoidCallback onViewSeller;

  const ProductDetailView({
    super.key,
    required this.item,
    required this.isSaved,
    required this.onToggleSave,
    required this.onMessageSeller,
    required this.onViewSeller,
  });

  @override
  State<ProductDetailView> createState() => _ProductDetailViewState();
}

class _ProductDetailViewState extends State<ProductDetailView> {
  bool _showPhone = false;
  late bool _saved;
  bool _isPriceAlertActive = false;

  final List<Map<String, dynamic>> _reviews = [];
  bool _reviewsLoading = true;
  bool _reviewSubmitting = false;

  @override
  void initState() {
    super.initState();
    _saved = widget.isSaved;
    _loadPriceAlert();
    _loadReviews();
  }

  Future<void> _loadReviews() async {
    try {
      final rows = await DiasApi.fetchListingReviews((widget.item['id'] ?? '').toString());
      if (!mounted) return;
      setState(() {
        _reviews
          ..clear()
          ..addAll(rows.map((row) => <String, dynamic>{
            'author': (row['reviewer_name'] ?? 'Dias buyer').toString(),
            'rating': (row['rating'] as num?)?.toInt() ?? 0,
            'comment': (row['comment'] ?? '').toString(),
            'date': (row['created_at'] ?? '').toString(),
          }));
        _reviewsLoading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _reviewsLoading = false);
    }
  }

  Future<void> _loadPriceAlert() async {
    try {
      final ids = await DiasApi.fetchPriceAlertIds();
      if (mounted) setState(() => _isPriceAlertActive = ids.contains((widget.item['id'] ?? '').toString()));
    } catch (_) {}
  }

  Future<void> _togglePriceAlert() async {
    final listingId = (widget.item['id'] ?? '').toString();
    final enabled = !_isPriceAlertActive;
    try {
      await DiasApi.setPriceAlert(listingId, enabled);
      if (mounted) setState(() => _isPriceAlertActive = enabled);
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(enabled ? 'Price alert saved to your Dias account.' : 'Price alert removed.')),
      );
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error is DiasApiException ? error.message : 'Price alert could not be updated.')),
      );
    }
  }

  List<String> get _images {
    final raw = widget.item['images'];
    if (raw is List && raw.isNotEmpty) {
      return List<String>.from(raw);
    }
    final single = widget.item['imageUrl'] as String?;
    return single == null || single.isEmpty ? <String>[] : [single];
  }

  void _chatOnWhatsApp() {
    final sellerName = widget.item['seller'] as String? ?? 'Seller';
    final title = widget.item['title'] as String;
    final price = widget.item['price'] as String;
    final phone = (widget.item['phone'] as String? ?? '').replaceAll(RegExp(r'\D'), '');
    if (phone.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('This seller has not provided a WhatsApp number. Use Message seller on Dias instead.')));
      return;
    }

    final prefilledMessage = 'Hello $sellerName, I am interested in buying "$title" ($price) listed on Diaspora Mall. Is it still available?';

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
            onPressed: () async {
              Navigator.pop(c);
              final uri = Uri.parse('https://wa.me/$phone?text=${Uri.encodeComponent(prefilledMessage)}');
              final launched = await launchUrl(uri, mode: LaunchMode.externalApplication);
              if (!launched && mounted) {
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('WhatsApp could not be opened on this device.')));
              }
            },
            child: const Text('Open WhatsApp', style: TextStyle(color: Colors.white)),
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
                        child: appImage(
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
                                    image: DecorationImage(image: appImageProvider(url), fit: BoxFit.cover),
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

    if (images.isEmpty) {
      return Container(height: 220, color: Colors.grey.shade100, child: const Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Icon(Icons.image_not_supported_outlined, size: 42, color: Colors.grey), SizedBox(height: 8), Text('No listing photos available', style: TextStyle(color: Colors.grey, fontSize: 12))])));
    }
    if (images.length == 1) {
      return GestureDetector(
        onTap: () => _openTapToZoom(0),
        child: Stack(
          children: [
            appImage(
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
                child: appImage(images[0], errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFEDEDED), child: Center(child: Icon(Icons.image_not_supported_outlined, color: Colors.grey, size: 36))), height: 260, fit: BoxFit.cover),
              ),
            ),
            const SizedBox(width: 2),
            Expanded(
              child: GestureDetector(
                onTap: () => _openTapToZoom(1),
                child: appImage(images[1], errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFEDEDED), child: Center(child: Icon(Icons.image_not_supported_outlined, color: Colors.grey, size: 36))), height: 260, fit: BoxFit.cover),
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
                    appImage(images[0], errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFEDEDED), child: Center(child: Icon(Icons.image_not_supported_outlined, color: Colors.grey, size: 36))), fit: BoxFit.cover),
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
                        child: appImage(images[1], errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFEDEDED), child: Center(child: Icon(Icons.image_not_supported_outlined, color: Colors.grey, size: 36))), fit: BoxFit.cover),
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
                          appImage(images[2], errorBuilder: (_, __, ___) => const ColoredBox(color: Color(0xFFEDEDED), child: Center(child: Icon(Icons.image_not_supported_outlined, color: Colors.grey, size: 36))), fit: BoxFit.cover),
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
    int rating = 5;
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setRevState) => Padding(
          padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom, left: 16, right: 16, top: 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Review a completed purchase', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                  IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(ctx)),
                ],
              ),
              const Text('Only buyers with a completed order can submit a verified review.', style: TextStyle(color: Colors.grey, fontSize: 11)),
              const SizedBox(height: 10),
              Row(
                children: [
                  const Text('Rating: ', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                  ...List.generate(5, (index) => IconButton(
                    icon: Icon(index < rating ? Icons.star : Icons.star_border, color: Colors.amber, size: 24),
                    onPressed: () => setRevState(() => rating = index + 1),
                  )),
                ],
              ),
              TextField(
                controller: commentCtrl,
                maxLines: 3,
                maxLength: 2000,
                decoration: const InputDecoration(labelText: 'Your review *', border: OutlineInputBorder()),
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: kBrandOrange),
                  onPressed: _reviewSubmitting ? null : () async {
                    final comment = commentCtrl.text.trim();
                    if (comment.isEmpty) return;
                    setRevState(() => _reviewSubmitting = true);
                    try {
                      await DiasApi.submitListingReview((widget.item['id'] ?? '').toString(), rating, comment);
                      await _loadReviews();
                      if (ctx.mounted) Navigator.pop(ctx);
                      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Your verified purchase review has been submitted.')));
                    } catch (error) {
                      if (ctx.mounted) ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(content: Text(error is DiasApiException ? error.message : 'Review could not be submitted.')),
                      );
                    } finally {
                      if (mounted) setRevState(() => _reviewSubmitting = false);
                    }
                  },
                  child: _reviewSubmitting
                      ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : const Text('Submit Review', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                ),
              ),
              const SizedBox(height: 12),
            ],
          ),
        ),
      ),
    ).whenComplete(commentCtrl.dispose);
  }

  void _showReportSellerDialog() {
    int selectedReason = 0;
    final reasons = [
      'Counterfeit or misleading listing',
      'Prohibited or illegal item',
      'Incorrect price or contact information',
      'Suspicious or fraudulent seller behaviour',
    ];
    showDialog<void>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (dialogContext, setReportState) => AlertDialog(
          title: Row(
            children: const [
              Icon(Icons.flag, color: Colors.red),
              SizedBox(width: 8),
              Text('Report Seller / Ad', style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
            ],
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: reasons.asMap().entries.map((entry) => RadioListTile<int>(
              dense: true,
              title: Text(entry.value, style: const TextStyle(fontSize: 12)),
              value: entry.key,
              groupValue: selectedReason,
              onChanged: (value) => setReportState(() => selectedReason = value!),
            )).toList(),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('Cancel')),
            ElevatedButton(
              style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
              onPressed: () async {
                try {
                  await DiasApi.reportListing((widget.item['id'] ?? '').toString(), reasons[selectedReason]);
                  if (dialogContext.mounted) Navigator.pop(dialogContext);
                  if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Your report has been sent to Dias Trust & Safety.')));
                } catch (error) {
                  if (mounted) ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(content: Text(error is DiasApiException ? error.message : 'Your report could not be submitted.')),
                  );
                }
              },
              child: const Text('Submit Report', style: TextStyle(color: Colors.white)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _detailMetaChip(IconData icon, String label) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
    decoration: BoxDecoration(
      color: const Color(0xFFF3F5F4),
      borderRadius: BorderRadius.circular(20),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 12, color: Colors.blueGrey),
        const SizedBox(width: 5),
        Text(label, style: const TextStyle(fontSize: 10, color: Colors.blueGrey, fontWeight: FontWeight.w600)),
      ],
    ),
  );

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
                const SizedBox(height: 8),
                Wrap(
                  spacing: 7,
                  runSpacing: 6,
                  children: [
                    _detailMetaChip(Icons.sell_outlined, (item['condition'] ?? 'Condition not specified').toString()),
                    if ((item['category'] ?? '').toString().isNotEmpty)
                      _detailMetaChip(Icons.category_outlined, (item['subcategory'] ?? item['category']).toString()),
                    _detailMetaChip(Icons.visibility_outlined, '${item['views'] ?? 0} views'),
                    _detailMetaChip(Icons.favorite_border, '${item['likes'] ?? 0} saved'),
                  ],
                ),
                const SizedBox(height: 10),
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
                      onPressed: _togglePriceAlert,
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
                        onPressed: (item['phone'] as String? ?? '').isEmpty ? null : () {
                          setState(() => _showPhone = !_showPhone);
                        },
                        icon: const Icon(Icons.phone, size: 18),
                        label: Text(_showPhone ? ((item['phone'] as String? ?? '').isEmpty ? 'Contact unavailable' : item['phone'] as String) : 'Show Contact', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    onPressed: widget.onMessageSeller,
                    icon: const Icon(Icons.forum_outlined, size: 17),
                    label: const Text('Message seller on Dias', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: kBrandOrange,
                      side: const BorderSide(color: kBrandOrange),
                      padding: const EdgeInsets.symmetric(vertical: 11),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                    ),
                  ),
                ),
                if ((item['videoUrl'] ?? '').toString().trim().isNotEmpty) ...[
                  const SizedBox(height: 14),
                  SizedBox(width: double.infinity, child: OutlinedButton.icon(
                    onPressed: () async {
                      final uri = Uri.tryParse((item['videoUrl'] ?? '').toString());
                      if (uri == null || uri.scheme != 'https' || !uri.hasAuthority) {
                        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('This video link is invalid.')));
                        return;
                      }
                      final opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
                      if (!opened && mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('The video link could not be opened on this device.')));
                    },
                    icon: const Icon(Icons.play_circle_outline_rounded),
                    label: const Text('Watch product video'),
                    style: OutlinedButton.styleFrom(foregroundColor: kBrandOrange, side: const BorderSide(color: kBrandOrange), padding: const EdgeInsets.symmetric(vertical: 12)),
                  )),
                ],
                const SizedBox(height: 16),
                const Divider(),

                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.blueGrey.shade50,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: Colors.blueGrey.shade100),
                  ),
                  child: const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(Icons.info_outline, color: Colors.blueGrey, size: 18),
                          SizedBox(width: 8),
                          Text('Payment & delivery safety', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Colors.blueGrey)),
                        ],
                      ),
                      SizedBox(height: 5),
                      Text(
                        'Dias does not collect buyer-to-seller payments or hold funds in escrow. Confirm the item, seller and delivery arrangements before making payment.',
                        style: TextStyle(fontSize: 11, color: Colors.black87),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),
                const Text('Description', style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                Text(item['description'] as String? ?? '', style: const TextStyle(fontSize: 12, color: Colors.black87, height: 1.4)),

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
                  leading: CircleAvatar(
                    backgroundColor: const Color(0xFFFF6600),
                    backgroundImage: (item['sellerPhoto'] as String? ?? '').isNotEmpty
                        ? NetworkImage(item['sellerPhoto'] as String)
                        : null,
                    child: (item['sellerPhoto'] as String? ?? '').isEmpty
                        ? const Icon(Icons.store, color: Colors.white)
                        : null,
                  ),
                  title: Text(item['seller'] as String? ?? 'Dias Seller', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  subtitle: Text(item['sellerVerified'] == true ? 'Dias verified seller' : 'Dias marketplace seller', style: const TextStyle(fontSize: 11, color: Colors.grey)),
                  trailing: const Icon(Icons.storefront_outlined, color: Color(0xFFFF6600)),
                  onTap: widget.onViewSeller,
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
                if (_reviewsLoading) const Padding(
                  padding: EdgeInsets.all(10),
                  child: Center(child: CircularProgressIndicator(color: kBrandOrange)),
                ),
                if (!_reviewsLoading && _reviews.isEmpty) const Padding(
                  padding: EdgeInsets.all(10),
                  child: Text('No verified purchase reviews yet. Reviews appear after a buyer completes an order.', style: TextStyle(color: Colors.grey, fontSize: 11)),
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

                const SizedBox(height: 18),
                ProductDiscussionSection(
                  listingId: (item['id'] ?? '').toString(),
                ),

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
                onPressed: (item['phone'] as String? ?? '').isEmpty ? null : () async {
                  final phone = (item['phone'] as String).replaceAll(RegExp(r'[^0-9+]'), '');
                  final uri = Uri.parse('tel:$phone');
                  await launchUrl(uri, mode: LaunchMode.externalApplication);
                },
                icon: const Icon(Icons.call, size: 16),
                label: Text(_showPhone ? ((item['phone'] as String? ?? '').isEmpty ? 'Contact unavailable' : item['phone'] as String) : 'Call Seller', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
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
