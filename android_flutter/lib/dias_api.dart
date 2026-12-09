import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:http/http.dart' as http;

const String kDiasApiBaseUrl = String.fromEnvironment('DIAS_API_URL');
const String kFirebaseApiKey = String.fromEnvironment('FIREBASE_API_KEY');
const String kFirebaseAppId = String.fromEnvironment('FIREBASE_APP_ID');
const String kFirebaseMessagingSenderId = String.fromEnvironment('FIREBASE_MESSAGING_SENDER_ID');
const String kFirebaseProjectId = String.fromEnvironment('FIREBASE_PROJECT_ID');
const String kFirebaseWebClientId = String.fromEnvironment('FIREBASE_WEB_CLIENT_ID');

bool get isDiasApiConfigured => kDiasApiBaseUrl.startsWith('https://');

Future<void> initializeDiasFirebase() async {
  if ([kFirebaseApiKey,kFirebaseAppId,kFirebaseMessagingSenderId,kFirebaseProjectId].any((v)=>v.isEmpty)) {
    return; // Email/password marketplace accounts do not depend on Firebase.
  }
  if (Firebase.apps.isEmpty) {
    await Firebase.initializeApp(options: FirebaseOptions(
      apiKey: kFirebaseApiKey,
      appId: kFirebaseAppId,
      messagingSenderId: kFirebaseMessagingSenderId,
      projectId: kFirebaseProjectId,
    ));
  }
}

class DiasApiException implements Exception {
  DiasApiException(this.message, [this.statusCode = 0]);
  final String message;
  final int statusCode;
  @override
  String toString() => message;
}

class DiasApi {
  DiasApi._();
  static const _secure = FlutterSecureStorage();
  static const _sessionKey = 'dias_session_token';

  static Uri _uri(String path) {
    if (!isDiasApiConfigured) {
      throw DiasApiException('Dias API is not configured. Add DIAS_API_URL to the Android build.');
    }
    return Uri.parse('${kDiasApiBaseUrl.replaceFirst(RegExp(r'/+$'), '')}${path.startsWith('/') ? path : '/$path'}');
  }

  static Future<String?> sessionToken() => _secure.read(key: _sessionKey);

  static Future<Map<String, String>> _headers({bool json = true}) async {
    final token = await sessionToken();
    return {
      'Accept': 'application/json',
      if (json) 'Content-Type': 'application/json',
      'X-Dias-Client': 'native',
      if (token != null && token.isNotEmpty) 'Authorization': 'Bearer $token',
    };
  }

  static Future<Map<String, dynamic>> _decode(http.Response response) async {
    Map<String, dynamic> data = {};
    try {
      final decoded = jsonDecode(response.body);
      if (decoded is Map<String, dynamic>) data = decoded;
    } catch (_) {}
    final token = response.headers['x-dias-session'];
    if (token != null && token.isNotEmpty) await _secure.write(key: _sessionKey, value: token);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw DiasApiException(data['error'] is String ? data['error'] as String : 'Dias request failed (${response.statusCode}).', response.statusCode);
    }
    return data;
  }

  static Future<Map<String, dynamic>> _jsonRequest(String path, {String method = 'GET', Map<String, dynamic>? body}) async {
    final request = http.Request(method, _uri(path));
    request.headers.addAll(await _headers());
    if (body != null) request.body = jsonEncode(body);
    final streamed = await request.send().timeout(const Duration(seconds: 30));
    return _decode(await http.Response.fromStream(streamed));
  }

  static Future<Map<String, dynamic>> register(String name, String email, String password, {String phone = ''}) async {
    return _jsonRequest('/api/auth/register', method: 'POST', body: {'name': name, 'email': email, 'password': password, 'phone': phone});
  }

  static Future<Map<String, dynamic>> login(String email, String password) async {
    return _jsonRequest('/api/auth/login', method: 'POST', body: {'email': email, 'password': password});
  }

  static Future<Map<String, dynamic>> exchangeGoogleToken(String idToken) async {
    return _jsonRequest('/api/auth/google', method: 'POST', body: {'idToken': idToken});
  }

  static Future<Map<String, dynamic>> signInWithGoogle() async {
    if (Firebase.apps.isEmpty || kFirebaseWebClientId.isEmpty) {
      throw DiasApiException('Google sign-in is not configured for Android. Add the Firebase app settings and FIREBASE_WEB_CLIENT_ID.');
    }
    final google = GoogleSignIn(serverClientId: kFirebaseWebClientId);
    final account = await google.signIn();
    if (account == null) throw DiasApiException('Google sign-in was cancelled.');
    final authData = await account.authentication;
    final credential = GoogleAuthProvider.credential(
      accessToken: authData.accessToken,
      idToken: authData.idToken,
    );
    final result = await FirebaseAuth.instance.signInWithCredential(credential);
    final firebaseUser = result.user;
    if (firebaseUser == null) throw DiasApiException('Google did not return a valid account.');
    final token = await firebaseUser.getIdToken(true);
    if (token == null || token.isEmpty) throw DiasApiException('Could not verify your Google account.');
    try {
      return await exchangeGoogleToken(token);
    } finally {
      await FirebaseAuth.instance.signOut();
      await google.signOut();
    }
  }

  static Future<Map<String, dynamic>> requestPasswordReset(String email) =>
      _jsonRequest('/api/auth/password/forgot', method: 'POST', body: {'email': email});

  static Future<Map<String, dynamic>> resendVerification() =>
      _jsonRequest('/api/auth/verify-email/resend', method: 'POST');

  static Future<Map<String, dynamic>> me() => _jsonRequest('/api/auth/me');

  static Future<void> logout() async {
    try {
      await _jsonRequest('/api/auth/logout', method: 'POST');
    } finally {
      await _secure.delete(key: _sessionKey);
    }
  }

  static Future<Map<String, dynamic>> updateProfile(Map<String, dynamic> values) =>
      _jsonRequest('/api/profile', method: 'PATCH', body: values);

  static Future<Map<String, dynamic>> fetchSellerVerification() =>
      _jsonRequest('/api/seller/verification');

  static Future<Map<String, dynamic>> submitSellerVerification({
    required String legalName,
    required String phone,
    required String address,
    required String city,
    required String region,
    required String postalCode,
    required double locationLatitude,
    required double locationLongitude,
    required double locationAccuracyM,
    required String locationCapturedAt,
    required String profession,
    required String countryCode,
    required String idType,
    required String idNumber,
    required String idNumberMatchStatus,
    required String documentKey,
    String? profileImage,
    String? bio,
  }) => _jsonRequest('/api/seller/verification', method: 'POST', body: {
        'legalName': legalName,
        'phone': phone,
        'address': address,
        'city': city,
        'region': region,
        'postalCode': postalCode,
        'locationLatitude': locationLatitude,
        'locationLongitude': locationLongitude,
        'locationAccuracyM': locationAccuracyM,
        'locationCapturedAt': locationCapturedAt,
        'profession': profession,
        'countryCode': countryCode,
        'idType': idType,
        'idNumber': idNumber,
        'idNumberMatchStatus': idNumberMatchStatus,
        'documentKey': documentKey,
        if (profileImage != null) 'profileImage': profileImage,
        if (bio != null) 'bio': bio,
      });

  static Future<Map<String, dynamic>> uploadPrivateFile({
    required String filePath,
    required String fileName,
    required String purpose,
  }) async {
    final request = http.MultipartRequest('POST', _uri('/api/uploads/private'));
    request.headers.addAll(await _headers(json: false));
    request.fields['purpose'] = purpose;
    request.files.add(await http.MultipartFile.fromPath('file', filePath, filename: fileName));
    final streamed = await request.send().timeout(const Duration(seconds: 90));
    return _decode(await http.Response.fromStream(streamed));
  }

  static Future<Map<String, dynamic>> createListing({
    required String title,
    required String description,
    required String category,
    required String condition,
    required num priceNaira,
    required String countryCode,
    required String city,
    required List<String> imageUrls,
    String videoUrl = '',
    Map<String, dynamic> attributes = const {},
  }) async {
    final imageKeys = imageUrls.map((value) {
      final uri = Uri.tryParse(value);
      if (uri == null || !uri.hasAuthority) return '';
      return uri.pathSegments.join('/');
    }).where((value) => value.isNotEmpty).toList();
    return _jsonRequest('/api/listings', method: 'POST', body: {
      'title': title,
      'description': description,
      'category': category,
      'condition': condition,
      'priceMinor': (priceNaira * 100).round(),
      'currency': 'NGN',
      'countryCode': countryCode,
      'city': city,
      'location': city,
      'imageKeys': imageKeys,
      'videoUrl': videoUrl,
      'attributes': attributes,
    });
  }

  static Future<Map<String, dynamic>> fetchListings({bool mine = false}) =>
      _jsonRequest('/api/listings?limit=100${mine ? '&mine=1' : ''}');

  static Future<Map<String, dynamic>> fetchSellerStorefront(String sellerId) =>
      _jsonRequest('/api/sellers/${Uri.encodeComponent(sellerId)}/storefront');

  static Future<Map<String, dynamic>> fetchMarketplaceConfig() => _jsonRequest('/api/marketplace/config');

  static Future<Map<String, dynamic>> fetchProfessionalProfiles() => _jsonRequest('/api/professionals');

  static Future<Map<String, dynamic>> createProfessionalProfile(Map<String, dynamic> values) =>
      _jsonRequest('/api/professionals', method: 'POST', body: values);

  static Future<Map<String, dynamic>> fetchPaymentDetails() => _jsonRequest('/api/payment-details');

  static Future<Map<String, dynamic>> createPaymentRequest(Map<String, dynamic> values) =>
      _jsonRequest('/api/payment-requests', method: 'POST', body: values);

  static Future<Map<String, dynamic>> fetchSubscription() => _jsonRequest('/api/seller/subscription');

  static Future<Map<String, dynamic>> fetchSellerAnalytics() => _jsonRequest('/api/seller/analytics');

  static Future<void> redeemPromotionCredit(String listingId, {int durationDays = 7, String packageName = 'Seller boost'}) async {
    await _jsonRequest('/api/listings/$listingId/promote-credit', method: 'POST', body: {
      'durationDays': durationDays,
      'packageName': packageName,
    });
  }

  static Future<void> reviewListing(String listingId, {required String status, String reason = ''}) async {
    await _jsonRequest('/api/admin/listings/${Uri.encodeComponent(listingId)}/review', method: 'POST', body: {
      'status': status,
      'reason': reason,
    });
  }

  static Future<Map<String, dynamic>> fetchAdminListings() =>
      _jsonRequest('/api/admin/listings?status=all');

  static Future<Map<String, dynamic>> fetchAdminApplication() => _jsonRequest('/api/admin/application');

  static Future<Map<String, dynamic>> submitAdminApplication({
    required String fullName,
    required String experience,
    required String reason,
  }) => _jsonRequest('/api/admin/applications', method: 'POST', body: {
        'fullName': fullName,
        'experience': experience,
        'reason': reason,
      });

  static Future<Map<String, dynamic>> fetchAdminApplications() => _jsonRequest('/api/admin/applications');

  static Future<void> reviewAdminApplication(String id, {required String status, String note = ''}) async {
    await _jsonRequest('/api/admin/applications/${Uri.encodeComponent(id)}/review', method: 'POST', body: {
      'status': status,
      'note': note,
    });
  }

  static Future<Map<String, dynamic>> fetchAdminSellerVerifications({String status = 'pending_review'}) =>
      _jsonRequest('/api/admin/seller-verifications?status=${Uri.encodeQueryComponent(status)}');

  static Future<void> reviewAdminSellerVerification(String id, {required String status, String adminNote = ''}) async {
    await _jsonRequest('/api/admin/seller-verifications/${Uri.encodeComponent(id)}', method: 'PATCH', body: {
      'status': status,
      'adminNote': adminNote,
    });
  }

  static Future<Map<String, dynamic>> fetchAdminPaymentRequests() =>
      _jsonRequest('/api/payment-requests?all=1');

  static Future<void> reviewAdminPaymentRequest(String id, {required String status, String adminNote = '', String planId = '', String planName = '', int listingLimit = 5, int boostsRemaining = 0, String interval = 'monthly', int durationDays = 7}) async {
    await _jsonRequest('/api/admin/payment-requests/${Uri.encodeComponent(id)}/review', method: 'POST', body: {
      'status': status,
      'adminNote': adminNote,
      'planId': planId,
      'planName': planName,
      'listingLimit': listingLimit,
      'boostsRemaining': boostsRemaining,
      'interval': interval,
      'durationDays': durationDays,
    });
  }

  static Future<Map<String, dynamic>> fetchAdminPayouts({String status = 'all'}) =>
      _jsonRequest('/api/admin/seller-payouts?status=${Uri.encodeQueryComponent(status)}');

  static Future<void> reviewAdminPayout(String id, String action, {String note = '', String otp = ''}) async {
    await _jsonRequest('/api/admin/seller-payouts/${Uri.encodeComponent(id)}/${Uri.encodeComponent(action)}', method: 'POST', body: {
      'note': note,
      'otp': otp,
    });
  }

  static Future<Map<String, dynamic>> fetchAdminDisputes({String status = 'all'}) =>
      _jsonRequest('/api/admin/order-disputes?status=${Uri.encodeQueryComponent(status)}');

  static Future<void> reviewAdminDispute(String id, {required String status, String adminNote = '', String resolutionNote = ''}) async {
    await _jsonRequest('/api/admin/order-disputes/${Uri.encodeComponent(id)}', method: 'PATCH', body: {
      'status': status,
      'adminNote': adminNote,
      'resolutionNote': resolutionNote,
    });
  }

  static Future<Map<String, dynamic>> fetchAdminTransactions() => _jsonRequest('/api/admin/transactions');

  static Future<Map<String, dynamic>> updateAdminMarketplaceConfig(Map<String, dynamic> values) =>
      _jsonRequest('/api/admin/marketplace/config', method: 'PUT', body: values);

  static Future<Map<String, dynamic>> fetchAdminMarketplaceConfig() => _jsonRequest('/api/marketplace/config');
  static Future<void> saveAdminAdCampaigns(List<Map<String, dynamic>> campaigns) async {
    await _jsonRequest('/api/admin/ad-campaigns', method: 'PUT', body: {'campaigns': campaigns});
  }

  static Future<http.Response> fetchAdminSellerVerificationDocument(String id) async {
    final request = http.Request('GET', _uri('/api/admin/seller-verifications/${Uri.encodeComponent(id)}/document'));
    request.headers.addAll(await _headers(json: false));
    final streamed = await request.send().timeout(const Duration(seconds: 30));
    final response = await http.Response.fromStream(streamed);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      Map<String, dynamic> data = {};
      try { final decoded = jsonDecode(response.body); if (decoded is Map<String, dynamic>) data = decoded; } catch (_) {}
      throw DiasApiException(data['error'] is String ? data['error'] as String : 'The protected document could not be loaded (${response.statusCode}).', response.statusCode);
    }
    return response;
  }


  static Future<Map<String, dynamic>> fetchNotifications() => _jsonRequest('/api/notifications');

  static Future<void> markNotificationRead(String id) async {
    await _jsonRequest('/api/notifications/$id/read', method: 'POST');
  }

  static Future<void> markAllNotificationsRead() async {
    await _jsonRequest('/api/notifications/read-all', method: 'POST');
  }

  static Future<List<String>> fetchFavoriteIds() async {
    final result = await _jsonRequest('/api/favorites');
    return (result['listingIds'] as List? ?? []).map((value) => value.toString()).toList();
  }

  static Future<Map<String, dynamic>> fetchListingDiscussion(String listingId) =>
      _jsonRequest('/api/listings/${Uri.encodeComponent(listingId)}/discussion');

  static Future<void> postListingDiscussion(String listingId, String message, {String type = 'comment', String videoUrl = '', String parentId = ''}) async {
    await _jsonRequest('/api/listings/${Uri.encodeComponent(listingId)}/discussion', method: 'POST', body: {
      'message': message,
      'type': type,
      'videoUrl': videoUrl,
      if (parentId.isNotEmpty) 'parentId': parentId,
    });
  }

  static Future<List<Map<String, dynamic>>> fetchListingReviews(String listingId) async {
    final result = await _jsonRequest('/api/listings/${Uri.encodeComponent(listingId)}/reviews');
    return List<Map<String, dynamic>>.from(result['reviews'] as List? ?? []);
  }

  static Future<void> submitListingReview(String listingId, int rating, String comment) async {
    await _jsonRequest('/api/listings/${Uri.encodeComponent(listingId)}/reviews', method: 'POST', body: {
      'rating': rating,
      'comment': comment,
    });
  }

  static Future<void> reportListing(String listingId, String reason, {String details = ''}) async {
    await _jsonRequest('/api/listings/${Uri.encodeComponent(listingId)}/report', method: 'POST', body: {
      'reason': reason,
      'details': details,
    });
  }

  static Future<List<String>> fetchPriceAlertIds() async {
    final result = await _jsonRequest('/api/price-alerts');
    return (result['listingIds'] as List? ?? []).map((value) => value.toString()).toList();
  }

  static Future<void> setPriceAlert(String listingId, bool enabled) async {
    if (enabled) {
      await _jsonRequest('/api/price-alerts', method: 'POST', body: {'listingId': listingId});
    } else {
      final request = http.Request('DELETE', _uri('/api/price-alerts/${Uri.encodeComponent(listingId)}'));
      request.headers.addAll(await _headers());
      final streamed = await request.send().timeout(const Duration(seconds: 30));
      await _decode(await http.Response.fromStream(streamed));
    }
  }

  static Future<Map<String, dynamic>> fetchConversations() =>
      _jsonRequest('/api/conversations');

  static Future<Map<String, dynamic>> openConversation(String listingId) =>
      _jsonRequest('/api/conversations', method: 'POST', body: {'listingId': listingId});

  static Future<Map<String, dynamic>> fetchConversationMessages(String conversationId) =>
      _jsonRequest('/api/conversations/${Uri.encodeComponent(conversationId)}/messages');

  static Future<Map<String, dynamic>> sendConversationMessage(String conversationId, String text) =>
      _jsonRequest('/api/conversations/${Uri.encodeComponent(conversationId)}/messages', method: 'POST', body: {'text': text});

  static Future<void> markConversationRead(String conversationId) async {
    await _jsonRequest('/api/conversations/${Uri.encodeComponent(conversationId)}/read', method: 'POST');
  }

  static Future<void> setFavorite(String listingId, bool saved) async {
    if (saved) {
      await _jsonRequest('/api/favorites', method: 'POST', body: {'listingId': listingId});
    } else {
      final request = http.Request('DELETE', _uri('/api/favorites/$listingId'));
      request.headers.addAll(await _headers());
      final streamed = await request.send().timeout(const Duration(seconds: 30));
      await _decode(await http.Response.fromStream(streamed));
    }
  }
}
