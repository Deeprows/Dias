import 'dart:math' as math;
import 'dart:io' show Platform;

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:google_mlkit_text_recognition/google_mlkit_text_recognition.dart';
import 'package:geolocator/geolocator.dart';

import 'dias_api.dart';
import 'image_upload.dart';

// Diaspora Mall - Sign In / Register flow.
// Mirrors the webview: Sign in sheet -> Complete Your Verified Profile
// (after "Continue with Gmail / Google") -> Account Under Review.

const Color _orange = Color(0xFFFF6600);
const Color _orangeDeep = Color(0xFFF25C00);
const Color _ink = Color(0xFF17191F);
const Color _body = Color(0xFF3D4149);
const Color _muted = Color(0xFF73777F);
const Color _hint = Color(0xFF94A3B8);
const Color _line = Color(0xFFECE7E0);
const Color _fieldFill = Color(0xFFF8F6F2);
const Color _fieldLine = Color(0xFFE6DFD6);
const Color _danger = Color(0xFFDC2626);

class DiasporaAuthResult {
  const DiasporaAuthResult({
    required this.name,
    required this.email,
    this.uid = '',
    this.phone = '',
    this.role = 'buyer',
    this.verified = true,
    this.pendingReview = false,
    this.isNewAccount = false,
    this.profileImage,
    this.address,
    this.country,
    this.profession,
  });

  final String name;
  final String email;
  final String uid;
  final String phone;
  final String role;
  final bool verified;
  final bool pendingReview;
  final bool isNewAccount;
  final String? profileImage;
  final String? address;
  final String? country;
  final String? profession;
}

typedef DiasporaAuthCallback = void Function(DiasporaAuthResult result);

/// Opens the sign in / register dialog.
///
/// [onPickIdDocument] returns a local file path selected by the platform file picker.
Future<void> showDiasporaAuthDialog(
  BuildContext context, {
  bool initialRegister = false,
  bool initialProfile = false,
  required DiasporaAuthCallback onAuthenticated,
  Future<String?> Function()? onPickIdDocument,
}) {
  return Navigator.of(context).push<void>(
    MaterialPageRoute<void>(
      fullscreenDialog: true,
      builder: (_) => _AuthFlow(
        initialRegister: initialRegister,
        initialProfile: initialProfile,
        onAuthenticated: onAuthenticated,
        onPickIdDocument: onPickIdDocument,
      ),
    ),
  );
}

enum _Stage { auth, profile, review }

class _Profession {
  const _Profession(this.value, this.label);
  final String value;
  final String label;
}

const List<_Profession> _professions = [
  _Profession('Not specified', 'I am not showcasing skills yet'),
  _Profession('Tailor & Fashion Designer', 'Tailor & Fashion Designer (Fashion)'),
  _Profession('Auto Mechanic & Engineer', 'Auto Mechanic & Engineer (Vehicles)'),
  _Profession('Software & Tech Expert', 'Software & Tech Expert (Electronics)'),
  _Profession('Interior Designer & Decorator', 'Interior Designer & Decorator (Home)'),
  _Profession('Carpenter & Woodworker', 'Carpenter & Woodworker (Repair & Construction)'),
  _Profession('Chef & Catering Specialist', 'Chef & Catering Specialist (Food & Groceries)'),
  _Profession('General Artisan & Trades', 'General Artisan & Trades (Services)'),
];

const List<List<String>> _countries = [
  ['NG', '🇳🇬', 'All Nigeria'],
  ['GH', '🇬🇭', 'All Ghana'],
  ['KE', '🇰🇪', 'All Kenya'],
  ['GB', '🇬🇧', 'United Kingdom'],
  ['US', '🇺🇸', 'United States'],
  ['EG', '🇪🇬', 'Egypt'],
];

const List<String> _idTypes = [
  'National Identification Number (NIN)',
  'International Passport',
  'Government-Issued National ID Card',
  "Driver's License",
  "Voter's Card",
];

class _AuthFlow extends StatefulWidget {
  const _AuthFlow({
    required this.initialRegister,
    required this.initialProfile,
    required this.onAuthenticated,
    this.onPickIdDocument,
  });

  final bool initialRegister;
  final bool initialProfile;
  final DiasporaAuthCallback onAuthenticated;
  final Future<String?> Function()? onPickIdDocument;

  @override
  State<_AuthFlow> createState() => _AuthFlowState();
}

class _AuthFlowState extends State<_AuthFlow> {
  late bool _register = widget.initialRegister;
  _Stage _stage = _Stage.auth;
  bool _busy = false;
  bool _showPass = false;
  String _role = 'seller';
  Map<String, String> _errors = {};

  final ScrollController _scroll = ScrollController();

  // Sign in / register
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _email = TextEditingController();
  final _pass = TextEditingController();

  // Verified profile
  final _pName = TextEditingController();
  final _pBio = TextEditingController();
  final _pPhone = TextEditingController();
  final _pAddress = TextEditingController();
  final _pCity = TextEditingController();
  final _pRegion = TextEditingController();
  final _pPostalCode = TextEditingController();
  double? _gpsLatitude;
  double? _gpsLongitude;
  double? _gpsAccuracy;
  DateTime? _gpsCapturedAt;
  final _pIdNumber = TextEditingController();
  String _profession = _professions.first.value;
  String _country = 'NG';
  String _idType = _idTypes.first;
  String? _docName;
  String? _docPath;
  String _idMatchStatus = 'not_scanned';
  String _idScanMessage = 'Upload your ID image to check its number automatically.';
  String? _profilePhotoPath;
  String? _profilePhotoUrl;
  Map<String, dynamic>? _googleDiasUser;
  String _verificationStatus = 'not_submitted';
  String _reviewNote = '';
  bool _agreePrivacy = false;
  bool _agreeTerms = false;

  @override
  void initState() {
    super.initState();
    _pIdNumber.addListener(_resetIdScanIfChanged);
    if (widget.initialProfile) {
      _stage = _Stage.profile;
      _loadExistingAccount();
    }
  }

  Future<void> _loadExistingAccount() async {
    setState(() => _busy = true);
    try {
      final me = Map<String, dynamic>.from((await DiasApi.me())['user'] as Map);
      final verification = await DiasApi.fetchSellerVerification();
      final submission = verification['submission'] is Map
          ? Map<String, dynamic>.from(verification['submission'] as Map)
          : <String, dynamic>{};
      final status = (verification['status'] ?? me['sellerVerificationStatus'] ?? 'not_submitted').toString();
      if (!mounted) return;
      setState(() {
        _googleDiasUser = me;
        _email.text = (me['email'] ?? '').toString();
        _pName.text = (submission['legal_name'] ?? me['displayName'] ?? '').toString();
        _pPhone.text = (submission['phone'] ?? me['phone'] ?? '').toString();
        _pAddress.text = (submission['address'] ?? me['address'] ?? '').toString();
        _pCity.text = (submission['city'] ?? me['city'] ?? '').toString();
        _pRegion.text = (submission['region'] ?? '').toString();
        _pPostalCode.text = (submission['postal_code'] ?? '').toString();
        final savedLat = submission['location_lat'];
        final savedLng = submission['location_lng'];
        if (savedLat is num && savedLng is num) {
          _gpsLatitude = savedLat.toDouble();
          _gpsLongitude = savedLng.toDouble();
          _gpsAccuracy = (submission['location_accuracy_m'] as num?)?.toDouble();
          _gpsCapturedAt = DateTime.tryParse((submission['location_captured_at'] ?? '').toString());
        }
        _pBio.text = (me['bio'] ?? '').toString();
        _country = (submission['country_code'] ?? me['countryCode'] ?? 'NG').toString();
        final savedProfession = (submission['profession'] ?? me['profession'] ?? '').toString();
        if (_professions.any((p) => p.value == savedProfession)) _profession = savedProfession;
        final savedIdType = (submission['id_type'] ?? '').toString();
        if (_idTypes.contains(savedIdType)) _idType = savedIdType;
        // A Google avatar URL is not a Dias-hosted verification photo.
        // Ask the member to choose a photo that can be uploaded to Dias storage.
        _profilePhotoUrl = '';
        _verificationStatus = status;
        _reviewNote = (submission['admin_note'] ?? '').toString();
        _stage = status == 'pending_review' || status == 'approved'
            ? _Stage.review
            : _Stage.profile;
      });
    } catch (error) {
      if (mounted) setState(() {
        _stage = _Stage.profile;
        _errors = {'profile': error is DiasApiException ? error.message : 'Your Dias profile could not be loaded. Please try again.'};
      });
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _resetIdScanIfChanged() {
    if (_idMatchStatus == 'not_scanned') return;
    if (mounted) setState(() {
      _idMatchStatus = 'not_scanned';
      _idScanMessage = 'ID number changed. Scan the document again.';
    });
  }

  String _normaliseIdText(String value) => value.toUpperCase().replaceAll(RegExp(r'[^A-Z0-9]'), '');

  // Build candidates from individual OCR lines. Never concatenate the whole
  // document: doing so can join unrelated text and create false number matches.
  Set<String> _idOcrCandidates(RecognizedText result) {
    final candidates = <String>{};
    for (final block in result.blocks) {
      for (final line in block.lines) {
        final tokens = RegExp(r'[A-Z0-9]+')
            .allMatches(line.text.toUpperCase())
            .map((match) => match.group(0)!)
            .toList();
        for (var start = 0; start < tokens.length; start++) {
          var combined = '';
          for (var end = start; end < tokens.length && end < start + 4; end++) {
            combined += tokens[end];
            candidates.add(combined);
          }
        }
      }
    }
    return candidates;
  }

  bool _idDocumentTypeIsVisible(String text) {
    final upper = text.toUpperCase();
    late final RegExp marker;
    if (_idType == _idTypes[0]) {
      marker = RegExp(r'\bNIN\b|\bNIMC\b|NATIONAL\s+IDENTIFICATION\s+NUMBER|NATIONAL\s+IDENTITY\s+NUMBER|NATIONAL\s+IDENTITY\s+MANAGEMENT\s+COMMISSION');
    } else if (_idType == _idTypes[1]) {
      marker = RegExp(r'\bPASSPORT\b');
    } else if (_idType == _idTypes[2]) {
      marker = RegExp(r'NATIONAL\s+(IDENTITY|IDENTIFICATION)\s+CARD|IDENTITY\s+CARD|IDENTIFICATION\s+CARD');
    } else if (_idType == _idTypes[3]) {
      marker = RegExp(r'DRIVER.?S?\s+LICEN[CS]E|DRIVING\s+LICEN[CS]E');
    } else {
      marker = RegExp(r'VOTER.?S?\s+CARD|\bVOTER\b|\bINEC\b');
    }
    return marker.hasMatch(upper);
  }

  Future<void> _scanIdDocument(String path) async {
    final expected = _normaliseIdText(_pIdNumber.text);
    if (expected.isEmpty) {
      setState(() {
        _idMatchStatus = 'unreadable';
        _idScanMessage = 'Enter the ID number first, then upload the document.';
      });
      return;
    }
    if (_idType == _idTypes[0] &&
        (expected.length != 11 || expected.codeUnits.any((unit) => unit < 48 || unit > 57))) {
      setState(() {
        _idMatchStatus = 'mismatch';
        _idScanMessage = 'A Nigerian NIN must contain exactly 11 digits. Check the number you entered.';
      });
      return;
    }

    setState(() {
      _idMatchStatus = 'scanning';
      _idScanMessage = 'Scanning document securely on this device…';
    });
    TextRecognizer? recognizer;
    try {
      recognizer = TextRecognizer(script: TextRecognitionScript.latin);
      final image = InputImage.fromFilePath(path);
      final result = await recognizer.processImage(image);
      if (!mounted) return;
      if (result.text.trim().isEmpty) {
        setState(() {
          _idMatchStatus = 'unreadable';
          _idScanMessage = 'No readable text was found. Try a clearer, well-lit image.';
        });
        return;
      }

      final numberMatches = _idOcrCandidates(result).contains(expected);
      final typeMatches = _idDocumentTypeIsVisible(result.text);
      if (numberMatches && typeMatches) {
        setState(() {
          _idMatchStatus = 'matched';
          _idScanMessage = 'The number matches the selected ' + _idType.toLowerCase() + ' document.';
        });
      } else if (numberMatches && !typeMatches) {
        setState(() {
          _idMatchStatus = 'mismatch';
          _idScanMessage = 'The number appears in the image, but the document does not appear to be the selected ID type. Check your selection or upload the correct document.';
        });
      } else {
        setState(() {
          _idMatchStatus = 'mismatch';
          _idScanMessage = 'The exact ID number was not found on this document. Check the number or upload the correct document.';
        });
      }
    } catch (_) {
      if (mounted) {
        setState(() {
          _idMatchStatus = 'unreadable';
          _idScanMessage = 'Dias could not read this file. Upload a clear image or request manual review.';
        });
      }
    } finally {
      await recognizer?.close();
    }
  }
  @override
  void dispose() {
    _pIdNumber.removeListener(_resetIdScanIfChanged);
    _scroll.dispose();
    for (final c in [_name, _phone, _email, _pass, _pName, _pBio, _pPhone, _pAddress, _pCity, _pRegion, _pPostalCode, _pIdNumber]) {
      c.dispose();
    }
    super.dispose();
  }

  // ───────────────────────── helpers ─────────────────────────

  void _setStage(_Stage s) {
    setState(() {
      _stage = s;
      _errors = {};
    });
    if (_scroll.hasClients) _scroll.jumpTo(0);
  }

  void _clearError(String key) {
    if (_errors.containsKey(key)) setState(() => _errors.remove(key));
  }

  // ───────────────────────── actions ─────────────────────────

  Future<void> _submitAuth() async {
    FocusScope.of(context).unfocus();
    final errs = <String, String>{};
    final email = _email.text.trim();
    if (_register && _name.text.trim().length < 2) errs['name'] = 'Please enter your full name.';
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) errs['email'] = 'Enter a valid email address.';
    if (_pass.text.length < 10) errs['pass'] = 'Password must be at least 10 characters.';
    if (errs.isNotEmpty) {
      setState(() => _errors = errs);
      return;
    }

    setState(() { _errors = {}; _busy = true; });
    try {
      final response = _register
          ? await DiasApi.register(_name.text.trim(), email, _pass.text, phone: _phone.text.trim())
          : await DiasApi.login(email, _pass.text);
      final user = Map<String, dynamic>.from(response['user'] as Map);
      if (!mounted) return;
      widget.onAuthenticated(DiasporaAuthResult(
        uid: (user['uid'] ?? user['id'] ?? '').toString(),
        name: (user['displayName'] ?? email.split('@').first).toString(),
        email: (user['email'] ?? email).toString(),
        phone: (user['phone'] ?? '').toString(),
        role: (user['role'] ?? 'buyer').toString(),
        verified: user['emailVerified'] == true,
        pendingReview: user['sellerVerificationStatus'] == 'pending_review',
        isNewAccount: _register,
      ));
      if (_register && user['emailVerified'] != true && mounted) {
        await showDialog<void>(
          context: context,
          builder: (dialogContext) => AlertDialog(
            title: const Text('Verify your email'),
            content: const Text('We sent a verification link to your email address. Open it before uploading documents or posting listings.'),
            actions: [
              TextButton(
                onPressed: () async {
                  try {
                    final result = await DiasApi.resendVerification();
                    if (dialogContext.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text((result['message'] ?? 'Verification email sent.').toString())));
                  } catch (error) {
                    if (dialogContext.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error is DiasApiException ? error.message : 'Could not resend verification email.')));
                  }
                },
                child: const Text('Resend email'),
              ),
              TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('Continue')),
            ],
          ),
        );
      }
      if (mounted) Navigator.of(context).pop();
    } catch (error) {
      if (mounted) setState(() => _errors = {'auth': error is DiasApiException ? error.message : 'Unable to authenticate. Please try again.'});
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _forgotPassword() async {
    final email = _email.text.trim();
    if (!email.contains('@')) {
      setState(() => _errors = {'email': 'Enter your account email first.'});
      return;
    }
    setState(() { _busy = true; _errors = {}; });
    try {
      final result = await DiasApi.requestPasswordReset(email);
      if (mounted) setState(() => _errors = {'auth': (result['message'] ?? 'If the account exists, a password reset email has been sent.').toString()});
    } catch (error) {
      if (mounted) setState(() => _errors = {'auth': error is DiasApiException ? error.message : 'Password reset could not be requested.'});
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _continueWithGoogle() async {
    FocusScope.of(context).unfocus();
    setState(() { _busy = true; _errors = {}; });
    try {
      final response = await DiasApi.signInWithGoogle();
      final user = Map<String, dynamic>.from(response['user'] as Map);
      _googleDiasUser = user;
      _email.text = (user['email'] ?? '').toString();
      _pName.text = (user['displayName'] ?? '').toString();
      _pPhone.text = (user['phone'] ?? '').toString();
      if (!mounted) return;
      final verificationStatus = (user['sellerVerificationStatus'] ?? 'not_submitted').toString();
      _verificationStatus = verificationStatus;
      // Completing basic account details must not hide the seller verification form.
      if (verificationStatus == 'approved' || verificationStatus == 'pending_review') {
        widget.onAuthenticated(DiasporaAuthResult(
          uid: (user['uid'] ?? user['id'] ?? '').toString(),
          name: (user['displayName'] ?? '').toString(),
          email: (user['email'] ?? '').toString(),
          phone: (user['phone'] ?? '').toString(),
          role: (user['role'] ?? 'buyer').toString(),
          verified: user['emailVerified'] == true,
          pendingReview: verificationStatus == 'pending_review',
        ));
        if (verificationStatus == 'pending_review') {
          _setStage(_Stage.review);
        } else {
          Navigator.of(context).pop();
        }
      } else {
        _setStage(_Stage.profile);
      }
    } catch (error) {
      if (mounted) setState(() => _errors = {'auth': error is DiasApiException ? error.message : 'Google sign-in failed. Please try again.'});
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _captureResidenceLocation() async {
    FocusScope.of(context).unfocus();
    setState(() { _busy = true; _errors.remove('gps'); });
    try {
      if (!await Geolocator.isLocationServiceEnabled()) throw Exception('Turn on your phone location service and try again.');
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
        throw Exception('Location permission is required to verify your residential address. Enable it in Android settings.');
      }
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(accuracy: LocationAccuracy.high, timeLimit: Duration(seconds: 25)),
      );
      if (position.accuracy > 150) throw Exception('GPS accuracy is too low (${position.accuracy.toStringAsFixed(0)}m). Move near a window or outdoors and capture again.');
      if (!mounted) return;
      setState(() {
        _gpsLatitude = position.latitude; _gpsLongitude = position.longitude;
        _gpsAccuracy = position.accuracy; _gpsCapturedAt = position.timestamp;
      });
    } catch (error) {
      if (mounted) setState(() => _errors['gps'] = error.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _pickDocument() async {
    FocusScope.of(context).unfocus();
    final picked = await widget.onPickIdDocument?.call();
    if (!mounted || picked == null || picked.isEmpty) return;
    setState(() {
      _docPath = picked;
      _docName = picked.split(Platform.pathSeparator).last;
      _idMatchStatus = 'not_scanned';
      _idScanMessage = 'Scanning document…';
      _errors.remove('doc');
    });
    await _scanIdDocument(picked);
  }

  Future<void> _pickProfilePhoto() async {
    FocusScope.of(context).unfocus();
    final picked = await ImagePicker().pickImage(source: ImageSource.gallery, imageQuality: 85);
    if (!mounted || picked == null) return;
    setState(() {
      _profilePhotoPath = picked.path;
      _profilePhotoUrl = null;
      _errors.remove('pPhoto');
    });
  }

  Future<void> _submitProfile() async {
    FocusScope.of(context).unfocus();
    final errs = <String, String>{};
    if (_verificationStatus == 'approved' || _verificationStatus == 'pending_review') {
      setState(() => _errors = {'profile': 'Your application is already submitted. Check its status from your Dias account.'});
      return;
    }
    if (_pName.text.trim().length < 2) errs['pName'] = 'Enter your legal full name.';
    if (_pPhone.text.trim().length < 7) errs['pPhone'] = 'Enter a valid phone number.';
    if (_pAddress.text.trim().isEmpty) errs['pAddress'] = 'Enter your physical address.';
    if (_pCity.text.trim().isEmpty) errs['pCity'] = 'Enter your city or town.';
    if (_pRegion.text.trim().isEmpty) errs['pRegion'] = 'Enter your state, province or region.';
    if (_pPostalCode.text.trim().isEmpty) errs['pPostal'] = 'Enter the postal or ZIP code for this address.';
    if (_gpsLatitude == null || _gpsLongitude == null || _gpsAccuracy == null || _gpsAccuracy! > 150) errs['gps'] = 'Capture your current GPS location to continue.';
    if (_profilePhotoPath == null && (_profilePhotoUrl ?? '').isEmpty) errs['pPhoto'] = 'Choose a profile photo to upload.';
    if (_docPath == null) errs['doc'] = 'Please attach your identity document.';
    if (_pIdNumber.text.trim().isEmpty) errs['pId'] = 'Enter your ID number.';
    if (_idMatchStatus != 'matched' && _idMatchStatus != 'manual_review') errs['docMatch'] = 'Your document number must match, or request manual review if the image cannot be read.';
    if (!(_agreePrivacy && _agreeTerms)) errs['agree'] = 'Please agree to the Terms of Use and Privacy Policy.';
    if (errs.isNotEmpty) {
      setState(() => _errors = errs);
      return;
    }

    setState(() { _errors = {}; _busy = true; });
    try {
      final photoUrl = _profilePhotoPath != null
          ? await ImageUploader.upload(XFile(_profilePhotoPath!), purpose: 'profile')
          : _profilePhotoUrl!;
      final document = await DiasApi.uploadPrivateFile(
        filePath: _docPath!,
        fileName: _docName ?? 'identity-document',
        purpose: 'verification',
      );
      await DiasApi.submitSellerVerification(
        legalName: _pName.text.trim(),
        phone: _pPhone.text.trim(),
        address: _pAddress.text.trim(),
        city: _pCity.text.trim(),
        region: _pRegion.text.trim(),
        postalCode: _pPostalCode.text.trim(),
        locationLatitude: _gpsLatitude!,
        locationLongitude: _gpsLongitude!,
        locationAccuracyM: _gpsAccuracy!,
        locationCapturedAt: (_gpsCapturedAt ?? DateTime.now()).toUtc().toIso8601String(),
        profession: _profession,
        countryCode: _country,
        idType: _idType,
        idNumber: _pIdNumber.text.trim(),
        idNumberMatchStatus: _idMatchStatus,
        documentKey: (document['key'] ?? '').toString(),
        profileImage: photoUrl,
        bio: _pBio.text.trim(),
      );
      final current = Map<String, dynamic>.from((await DiasApi.me())['user'] as Map);
      if (!mounted) return;
      widget.onAuthenticated(DiasporaAuthResult(
        uid: (current['uid'] ?? current['id'] ?? '').toString(),
        name: _pName.text.trim(),
        email: (current['email'] ?? _email.text).toString(),
        phone: _pPhone.text.trim(),
        role: (current['role'] ?? 'buyer').toString(),
        verified: current['emailVerified'] == true,
        pendingReview: true,
        profileImage: photoUrl,
        address: _pAddress.text.trim(),
        country: _country,
        profession: _profession,
      ));
      _verificationStatus = 'pending_review';
      _reviewNote = '';
      _setStage(_Stage.review);
    } catch (error) {
      final message = error is DiasApiException
          ? error.message
          : error is ImageUploadException
              ? error.message
              : error.toString().replaceFirst('Exception: ', '').replaceFirst('ImageUploadException: ', '');
      if (mounted) setState(() => _errors = {'profile': message.isEmpty ? 'Your seller verification could not be submitted. Please retry.' : message});
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  // ───────────────────────── build ─────────────────────────

  @override
  Widget build(BuildContext context) {
    final insets = MediaQuery.of(context).viewInsets.bottom;
    return Scaffold(
      backgroundColor: const Color(0xFFF7F5F1),
      body: AnimatedPadding(
        duration: const Duration(milliseconds: 180),
        curve: Curves.easeOut,
        padding: EdgeInsets.fromLTRB(20, 16, 20, 16 + insets),
        child: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Container(
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(28),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.28),
                      blurRadius: 40,
                      offset: const Offset(0, 18),
                    ),
                  ],
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _buildHeader(),
                    Flexible(
                      child: GestureDetector(
                        behavior: HitTestBehavior.translucent,
                        onTap: () => FocusScope.of(context).unfocus(),
                        child: SingleChildScrollView(
                          controller: _scroll,
                          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                          padding: const EdgeInsets.fromLTRB(20, 22, 20, 24),
                          child: AnimatedSize(
                            duration: const Duration(milliseconds: 220),
                            curve: Curves.easeOutCubic,
                            alignment: Alignment.topCenter,
                            child: AnimatedSwitcher(
                              duration: const Duration(milliseconds: 220),
                              transitionBuilder: (child, anim) => FadeTransition(opacity: anim, child: child),
                              child: KeyedSubtree(
                                key: ValueKey<String>('${_stage.name}-$_register'),
                                child: _buildBody(),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildHeader() {
    late final String title;
    late final String subtitle;
    switch (_stage) {
      case _Stage.auth:
        title = 'Welcome to Diaspora Mall';
        subtitle = 'Sign in or create your account with Gmail';
        break;
      case _Stage.profile:
      case _Stage.review:
        title = 'Complete Your Verified Profile';
        subtitle = 'Required for selling on Diaspora Mall';
        break;
    }

    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF252932), Color(0xFF17191F), Color(0xFF101216)],
        ),
      ),
      child: Stack(
        children: [
          Positioned(
            right: -34,
            top: -54,
            child: Container(
              width: 150,
              height: 150,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: Colors.white.withOpacity(0.10), width: 20),
              ),
            ),
          ),
          Positioned(
            right: 70,
            bottom: -48,
            child: Container(
              width: 90,
              height: 90,
              decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withOpacity(0.08)),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 10, 20),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: _orange.withOpacity(0.18),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: _orange.withOpacity(0.45)),
                  ),
                  child: const Icon(Icons.storefront_rounded, color: _orange, size: 26),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 200),
                    layoutBuilder: (Widget? currentChild, List<Widget> previousChildren) => Stack(
                      alignment: Alignment.centerLeft,
                      children: <Widget>[
                        ...previousChildren,
                        if (currentChild != null) currentChild,
                      ],
                    ),
                    child: Column(
                      key: ValueKey<String>(title),
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          title,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 19,
                            fontWeight: FontWeight.w800,
                            height: 1.15,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          subtitle,
                          style: TextStyle(color: Colors.white.withOpacity(0.92), fontSize: 14),
                        ),
                      ],
                    ),
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close_rounded, color: Colors.white, size: 28),
                  tooltip: 'Close',
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBody() {
    switch (_stage) {
      case _Stage.auth:
        return _buildAuthBody();
      case _Stage.profile:
        return _buildProfileBody();
      case _Stage.review:
        return _buildReviewBody();
    }
  }

  // ───────────────────────── sign in / register ─────────────────────────

  Widget _buildAuthBody() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_errors['auth'] != null) _errorText(_errors['auth']!),
        _GoogleButton(onTap: _busy ? null : _continueWithGoogle),
        const SizedBox(height: 18),
        Container(
          padding: const EdgeInsets.all(15),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: _line),
          ),
          child: const Row(
            children: [
              Icon(Icons.verified_user_outlined, color: _orange, size: 21),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Use your Gmail address to sign in or create your Dias account. New members complete their profile after authentication.',
                  style: TextStyle(color: _muted, fontSize: 12.5, height: 1.45),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _roleChip(String value, String label, IconData icon) {
    final selected = _role == value;
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: () => setState(() => _role = value),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
        decoration: BoxDecoration(
          color: selected ? const Color(0xFFFFF1E6) : _fieldFill,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: selected ? _orange : _fieldLine, width: selected ? 2 : 1.2),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 18, color: selected ? _orange : _muted),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                label,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w800,
                  color: selected ? _orangeDeep : _body,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ───────────────────────── verified profile ─────────────────────────

  Widget _buildProfileBody() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_verificationStatus == 'rejected' && _reviewNote.trim().isNotEmpty) ...[
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(13),
            decoration: BoxDecoration(color: const Color(0xFFFFEEEE), borderRadius: BorderRadius.circular(14)),
            child: Text('Dias review note: $_reviewNote', style: const TextStyle(color: _danger, fontSize: 13)),
          ),
          const SizedBox(height: 14),
        ],
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: const Color(0xFFFFF3E8),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: const Color(0xFFFFDDBF), width: 1.4),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              const Icon(Icons.shield_outlined, color: _orange, size: 30),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  'Gmail account: ${_email.text}. Upload your documents to apply for seller verification.',
                  style: TextStyle(color: Color(0xFF7C2D12), fontSize: 14, height: 1.4, fontWeight: FontWeight.w500),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        _field(
          label: 'Full Name (Legal Name) *',
          controller: _pName,
          hint: 'e.g. Oluwaseun Adeleke',
          icon: Icons.person_outline_rounded,
          errorKey: 'pName',
          capitalization: TextCapitalization.words,
        ),
        const SizedBox(height: 16),
        _label('Your Profession / Skill & Portfolio Specialty *'),
        _dropdown<String>(
          value: _profession,
          items: [
            for (final p in _professions)
              DropdownMenuItem<String>(
                value: p.value,
                child: Text(p.label, overflow: TextOverflow.ellipsis),
              ),
          ],
          onChanged: (v) => setState(() => _profession = v ?? _profession),
        ),
        const SizedBox(height: 10),
        _textInput(
          controller: _pBio,
          hint: 'Short description of your skills for diaspora clients...',
          errorKey: 'pBio',
          capitalization: TextCapitalization.sentences,
        ),
        const SizedBox(height: 16),
        _pair(
          (wide) => _field(
            label: 'Phone Number *',
            controller: _pPhone,
            hint: '+234 803 ...',
            icon: Icons.phone_outlined,
            keyboardType: TextInputType.phone,
            errorKey: 'pPhone',
            compact: wide,
            tallLabel: wide,
          ),
          (wide) => Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _label('Country of Residence *', tall: wide),
              _dropdown<String>(
                value: _country,
                items: [
                  for (final c in _countries)
                    DropdownMenuItem<String>(
                      value: c[0],
                      child: Text('${c[1]} ${c[2]}', overflow: TextOverflow.ellipsis),
                    ),
                ],
                onChanged: (v) => setState(() => _country = v ?? _country),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        _field(
          label: 'Street / Building Address (Private) *',
          controller: _pAddress,
          hint: 'e.g. 14 Admiralty Way, Lekki Phase 1',
          icon: Icons.location_on_outlined,
          errorKey: 'pAddress',
          capitalization: TextCapitalization.words,
        ),
        const SizedBox(height: 12),
        _pair(
          (wide) => _field(label: 'City / Town *', controller: _pCity, hint: 'e.g. Cairo', icon: Icons.location_city_outlined, errorKey: 'pCity', compact: wide, tallLabel: wide, capitalization: TextCapitalization.words),
          (wide) => _field(label: 'State / Province / Region *', controller: _pRegion, hint: 'e.g. Cairo Governorate', icon: Icons.map_outlined, errorKey: 'pRegion', compact: wide, tallLabel: wide, capitalization: TextCapitalization.words),
        ),
        const SizedBox(height: 12),
        _field(label: 'Postal / ZIP Code *', controller: _pPostalCode, hint: 'Enter the postal code for this address', icon: Icons.markunread_mailbox_outlined, errorKey: 'pPostal'),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: const Color(0xFFF4F8FF), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFD9E5F5))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Confirm your current location *', style: TextStyle(fontWeight: FontWeight.w800, color: _ink)),
            const SizedBox(height: 5),
            const Text('Allow GPS once so Dias can compare your current position with the address you entered. Your coordinates are private and visible only to authorised verification staff. GPS proximity is a signal for review, not proof of residence.', style: TextStyle(color: _muted, fontSize: 11.5, height: 1.4)),
            const SizedBox(height: 10),
            OutlinedButton.icon(onPressed: _busy ? null : _captureResidenceLocation, icon: const Icon(Icons.my_location), label: Text(_gpsLatitude == null ? 'Capture current GPS location' : 'Capture location again')),
            if (_gpsLatitude != null) Text('Location captured · accuracy ${_gpsAccuracy?.toStringAsFixed(0) ?? '?'} metres', style: const TextStyle(color: Color(0xFF15803D), fontWeight: FontWeight.w700, fontSize: 12)),
            if (_errors['gps'] != null) _errorText(_errors['gps']!),
          ]),
        ),
        const SizedBox(height: 16),
        OutlinedButton.icon(
          onPressed: _busy ? null : _pickProfilePhoto,
          icon: Icon(_profilePhotoPath == null ? Icons.add_a_photo_outlined : Icons.check_circle_outline),
          label: Text(_profilePhotoPath != null ? 'Profile photo selected' : ((_profilePhotoUrl ?? '').isNotEmpty ? 'Change profile photo' : 'Choose profile photo *')),
          style: OutlinedButton.styleFrom(
            foregroundColor: _orangeDeep,
            padding: const EdgeInsets.symmetric(vertical: 14),
            side: BorderSide(color: _errors['pPhoto'] != null ? _danger : _fieldLine),
          ),
        ),
        if (_errors['pPhoto'] != null) _errorText(_errors['pPhoto']!),
        const SizedBox(height: 16),
        _pair(
          (wide) => Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _label('Means of Identification *', tall: wide),
              _dropdown<String>(
                value: _idType,
                items: [
                  for (final t in _idTypes)
                    DropdownMenuItem<String>(value: t, child: Text(t, overflow: TextOverflow.ellipsis)),
                ],
                onChanged: (v) => setState(() {
                  _idType = v ?? _idType;
                  _idMatchStatus = 'not_scanned';
                  _idScanMessage = 'Identification type changed. Scan the document again.';
                }),
              ),
            ],
          ),
          (wide) => _field(
            label: 'ID Number / Code *',
            controller: _pIdNumber,
            hint: 'e.g. NIN-89482910',
            errorKey: 'pId',
            compact: wide,
            tallLabel: wide,
            capitalization: TextCapitalization.characters,
          ),
        ),
        const SizedBox(height: 16),
        _label('Upload Government-Issued ID Document *'),
        const Text('Your ID document and number are private. Only authorised Dias administrators can review them; they are never displayed on public profiles.', style: TextStyle(color: _muted, fontSize: 11, height: 1.4)),
        _uploadTile(),
        const SizedBox(height: 8),
        _idScanStatus(),
        if (_idMatchStatus == 'unreadable')
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              onPressed: () => setState(() {
                _idMatchStatus = 'manual_review';
                _idScanMessage = 'Manual review requested. A Dias administrator must compare the document and number.';
              }),
              icon: const Icon(Icons.admin_panel_settings_outlined),
              label: const Text('Request manual administrator review'),
            ),
          ),
        if (_errors['docMatch'] != null) _errorText(_errors['docMatch']!),
        if (_errors['doc'] != null) _errorText(_errors['doc']!),
        if (_errors['profile'] != null) _errorText(_errors['profile']!),
        const SizedBox(height: 16),
        const Divider(color: _line, height: 1),
        const SizedBox(height: 10),
        _agreeRow(
          value: _agreePrivacy,
          onChanged: (v) => setState(() {
            _agreePrivacy = v;
            _errors.remove('agree');
          }),
          lead: 'Privacy Policy & Data Security',
          text: 'I consent to Dias collecting and securely storing my address, postal code and one-time GPS coordinates for identity and residence verification. Access is restricted to authorised reviewers and used for marketplace safety.',
        ),
        _agreeRow(
          value: _agreeTerms,
          onChanged: (v) => setState(() {
            _agreeTerms = v;
            _errors.remove('agree');
          }),
          lead: 'Terms of Use',
          text: 'I agree to abide by Diaspora Mall community guidelines, hub inspection policies, and authenticity standards.',
        ),
        if (_errors['agree'] != null) _errorText(_errors['agree']!),
        const SizedBox(height: 16),
        _PrimaryButton(
          label: 'Submit Profile & Request Verification',
          loading: _busy,
          onPressed: _submitProfile,
        ),
        const SizedBox(height: 8),
      ],
    );
  }

  Widget _idScanStatus() {
    final color = _idMatchStatus == 'matched' ? const Color(0xFF15803D)
        : _idMatchStatus == 'mismatch' ? _danger
        : _idMatchStatus == 'manual_review' ? _orangeDeep
        : _muted;
    final icon = _idMatchStatus == 'matched' ? Icons.verified_rounded
        : _idMatchStatus == 'mismatch' ? Icons.error_outline_rounded
        : _idMatchStatus == 'scanning' ? Icons.document_scanner_outlined
        : _idMatchStatus == 'manual_review' ? Icons.admin_panel_settings_outlined
        : Icons.info_outline_rounded;
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Icon(icon, size: 18, color: color),
      const SizedBox(width: 8),
      Expanded(child: Text(_idScanMessage, style: TextStyle(color: color, fontSize: 12, height: 1.35, fontWeight: FontWeight.w600))),
    ]);
  }

  Widget _uploadTile() {
    final attached = _docName != null;
    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: _pickDocument,
      child: CustomPaint(
        painter: _DashedRRectPainter(
          color: attached
              ? const Color(0xFF16A34A)
              : (_errors['doc'] != null ? _danger : const Color(0xFF9DB2D3)),
        ),
        child: Container(
          height: 62,
          alignment: Alignment.center,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: BoxDecoration(
            color: attached ? const Color(0xFFF0FDF4) : const Color(0xFFF4F8FF),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                attached ? Icons.check_circle_rounded : Icons.file_upload_outlined,
                color: attached ? const Color(0xFF16A34A) : _orange,
                size: 24,
              ),
              const SizedBox(width: 10),
              Flexible(
                child: Text(
                  attached ? 'Attached: $_docName (tap to change)' : 'Click to attach document scan or photo',
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: attached ? const Color(0xFF166534) : _body,
                    fontSize: 14.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _agreeRow({
    required bool value,
    required ValueChanged<bool> onChanged,
    required String lead,
    required String text,
  }) {
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: () => onChanged(!value),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              width: 26,
              height: 26,
              margin: const EdgeInsets.only(top: 1),
              decoration: BoxDecoration(
                color: value ? _orange : Colors.white,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: value ? _orange : const Color(0xFF8A97AA), width: 1.8),
              ),
              child: value ? const Icon(Icons.check_rounded, size: 19, color: Colors.white) : null,
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Text.rich(
                TextSpan(
                  children: [
                    TextSpan(text: '$lead: ', style: const TextStyle(fontWeight: FontWeight.w800, color: _ink)),
                    TextSpan(text: text),
                  ],
                ),
                style: const TextStyle(fontSize: 14.5, height: 1.4, color: _body),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ───────────────────────── under review ─────────────────────────

  Widget _buildReviewBody() {
    final name = _pName.text.trim().isEmpty ? 'there' : _pName.text.trim();
    final approved = _verificationStatus == 'approved';
    final rejected = _verificationStatus == 'rejected';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        const SizedBox(height: 12),
        Container(
          width: 92,
          height: 92,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: const Color(0xFFFEF1C7),
            boxShadow: [
              BoxShadow(color: const Color(0xFFF59E0B).withOpacity(0.25), blurRadius: 22, offset: const Offset(0, 8)),
            ],
          ),
          child: const Center(
            child: Icon(Icons.error_outline_rounded, color: Color(0xFFE08A12), size: 58),
          ),
        ),
        const SizedBox(height: 24),
        Text(
          approved ? 'Seller Profile Approved' : rejected ? 'Verification Needs Attention' : 'Account Under Review',
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: _ink),
        ),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(
            color: approved ? const Color(0xFFE8F7EE) : rejected ? const Color(0xFFFFEEEE) : const Color(0xFFFFF3E8),
            borderRadius: BorderRadius.circular(30),
          ),
          child: Text(
            approved ? 'APPROVED' : rejected ? 'REJECTED' : 'PENDING REVIEW',
            style: TextStyle(fontWeight: FontWeight.w800, fontSize: 11,
              color: approved ? const Color(0xFF15803D) : rejected ? _danger : _orangeDeep),
          ),
        ),
        const SizedBox(height: 14),
        Text(
          approved
              ? 'Congratulations, $name. Your seller profile has been approved. You can now access seller features.'
              : rejected
                  ? 'Your seller verification needs an update. Review the note below, correct your details and submit again.'
                  : 'Thank you, $name. Your identification documents and profile details have been submitted securely to the Diaspora Mall moderation team.',
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 16, height: 1.5, color: _muted),
        ),
        if (_reviewNote.trim().isNotEmpty) ...[
          const SizedBox(height: 14),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: const Color(0xFFFFF3E8), borderRadius: BorderRadius.circular(14)),
            child: Text('Dias review note: $_reviewNote', style: const TextStyle(color: _body, fontSize: 13)),
          ),
        ],
        const SizedBox(height: 22),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: _line, width: 1.4),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: const [
              Text('What happens next?', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: _ink)),
              SizedBox(height: 10),
              _Bullet('Our compliance team verifies your NIN / Passport & address.'),
              SizedBox(height: 8),
              _Bullet('Once approved, you will receive push notification access to post products and sell globally.'),
            ],
          ),
        ),
        const SizedBox(height: 26),
        if (rejected)
          _PrimaryButton(
            label: 'Update Details & Resubmit',
            expand: false,
            onPressed: () => _setStage(_Stage.profile),
          )
        else
          _PrimaryButton(
            label: 'Return to Dashboard',
            expand: false,
            onPressed: () => Navigator.of(context).pop(),
          ),
        const SizedBox(height: 8),
      ],
    );
  }

  // ───────────────────────── field builders ─────────────────────────

  Widget _pair(Widget Function(bool wide) left, Widget Function(bool wide) right) {
    return LayoutBuilder(
      builder: (context, c) {
        if (c.maxWidth < 300) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [left(false), const SizedBox(height: 16), right(false)],
          );
        }
        return Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: left(true)),
            const SizedBox(width: 12),
            Expanded(child: right(true)),
          ],
        );
      },
    );
  }

  Widget _label(String text, {bool tall = false}) {
    final t = Text(
      text,
      style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: _ink, height: 1.25),
    );
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: tall ? SizedBox(height: 38, child: Align(alignment: Alignment.bottomLeft, child: t)) : t,
    );
  }

  Widget _field({
    required String label,
    required TextEditingController controller,
    required String hint,
    IconData? icon,
    TextInputType? keyboardType,
    bool obscure = false,
    Widget? suffix,
    String? errorKey,
    TextInputAction action = TextInputAction.next,
    ValueChanged<String>? onSubmitted,
    TextCapitalization capitalization = TextCapitalization.none,
    Iterable<String>? autofill,
    bool compact = false,
    bool tallLabel = false,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _label(label, tall: tallLabel),
        _textInput(
          controller: controller,
          hint: hint,
          icon: icon,
          keyboardType: keyboardType,
          obscure: obscure,
          suffix: suffix,
          errorKey: errorKey,
          action: action,
          onSubmitted: onSubmitted,
          capitalization: capitalization,
          autofill: autofill,
          compact: compact,
        ),
      ],
    );
  }

  Widget _textInput({
    required TextEditingController controller,
    required String hint,
    IconData? icon,
    TextInputType? keyboardType,
    bool obscure = false,
    Widget? suffix,
    String? errorKey,
    TextInputAction action = TextInputAction.next,
    ValueChanged<String>? onSubmitted,
    TextCapitalization capitalization = TextCapitalization.none,
    Iterable<String>? autofill,
    bool compact = false,
  }) {
    return TextField(
      controller: controller,
      keyboardType: keyboardType,
      obscureText: obscure,
      textInputAction: action,
      onSubmitted: onSubmitted,
      textCapitalization: capitalization,
      autofillHints: autofill,
      enableSuggestions: !obscure,
      autocorrect: !obscure,
      cursorColor: _orange,
      onChanged: errorKey == null ? null : (_) => _clearError(errorKey),
      style: TextStyle(fontSize: compact ? 14.5 : 16, color: _ink),
      decoration: _decoration(
        hint: hint,
        icon: icon,
        suffix: suffix,
        error: errorKey == null ? null : _errors[errorKey],
        compact: compact,
      ),
    );
  }

  Widget _dropdown<T>({
    required T value,
    required List<DropdownMenuItem<T>> items,
    required ValueChanged<T?> onChanged,
  }) {
    return DropdownButtonFormField<T>(
      value: value,
      isExpanded: true,
      items: items,
      onChanged: onChanged,
      borderRadius: BorderRadius.circular(16),
      dropdownColor: Colors.white,
      icon: const Icon(Icons.keyboard_arrow_down_rounded, color: _muted),
      style: const TextStyle(fontSize: 15.5, color: _ink),
      decoration: _decoration(hint: '', icon: null, compact: false),
    );
  }

  Widget _errorText(String text) {
    return Padding(
      padding: const EdgeInsets.only(top: 8, left: 4),
      child: Text(text, style: const TextStyle(color: _danger, fontSize: 12.5, height: 1.3)),
    );
  }
}

// ───────────────────────── shared styling ─────────────────────────

OutlineInputBorder _border(Color color, [double width = 1.3]) {
  return OutlineInputBorder(
    borderRadius: BorderRadius.circular(16),
    borderSide: BorderSide(color: color, width: width),
  );
}

InputDecoration _decoration({
  required String hint,
  IconData? icon,
  Widget? suffix,
  String? error,
  bool compact = false,
}) {
  return InputDecoration(
    hintText: hint,
    hintStyle: TextStyle(color: _hint, fontSize: compact ? 14.5 : 16),
    prefixIcon: icon == null ? null : Icon(icon, size: compact ? 20 : 23, color: const Color(0xFF8A97AA)),
    prefixIconConstraints: BoxConstraints(minWidth: compact ? 40 : 52, minHeight: 24),
    suffixIcon: suffix,
    errorText: error,
    errorMaxLines: 2,
    filled: true,
    fillColor: _fieldFill,
    isDense: false,
    contentPadding: EdgeInsets.symmetric(horizontal: compact ? 12 : 16, vertical: 17),
    border: _border(_fieldLine),
    enabledBorder: _border(_fieldLine),
    focusedBorder: _border(_orange, 2),
    errorBorder: _border(_danger),
    focusedErrorBorder: _border(_danger, 2),
  );
}

// ───────────────────────── small widgets ─────────────────────────

class _Bullet extends StatelessWidget {
  const _Bullet(this.text);
  final String text;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.only(top: 8, right: 10),
          child: CircleAvatar(radius: 2.5, backgroundColor: _muted),
        ),
        Expanded(
          child: Text(text, style: const TextStyle(fontSize: 15, height: 1.45, color: _body)),
        ),
      ],
    );
  }
}

class _PrimaryButton extends StatelessWidget {
  const _PrimaryButton({
    required this.label,
    required this.onPressed,
    this.icon,
    this.loading = false,
    this.expand = true,
  });

  final String label;
  final VoidCallback onPressed;
  final IconData? icon;
  final bool loading;
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final button = Container(
      decoration: BoxDecoration(
        gradient: const LinearGradient(colors: [Color(0xFFFF7A1A), _orangeDeep]),
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(color: _orange.withOpacity(0.30), blurRadius: 18, offset: const Offset(0, 8)),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: loading ? null : onPressed,
          child: Container(
            height: 58,
            padding: EdgeInsets.symmetric(horizontal: expand ? 16 : 40),
            alignment: Alignment.center,
            child: loading
                ? const SizedBox(
                    width: 24,
                    height: 24,
                    child: CircularProgressIndicator(strokeWidth: 2.6, color: Colors.white),
                  )
                : Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Flexible(
                        child: Text(
                          label,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(color: Colors.white, fontSize: 16.5, fontWeight: FontWeight.w800),
                        ),
                      ),
                      if (icon != null) ...[
                        const SizedBox(width: 8),
                        Icon(icon, color: Colors.white, size: 22),
                      ],
                    ],
                  ),
          ),
        ),
      ),
    );
    return expand ? button : Center(child: IntrinsicWidth(child: button));
  }
}

class _GoogleButton extends StatelessWidget {
  const _GoogleButton({required this.onTap});
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Container(
          height: 58,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFFD5DCE8), width: 1.4),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: const [
              SizedBox(width: 24, height: 24, child: CustomPaint(painter: _GoogleGPainter())),
              SizedBox(width: 14),
              Text(
                'Continue with Gmail',
                style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w800, color: _ink),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _GoogleGPainter extends CustomPainter {
  const _GoogleGPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width;
    final stroke = s * 0.21;
    final rect = Rect.fromCircle(center: Offset(s / 2, s / 2), radius: (s - stroke) / 2);
    double rad(double deg) => deg * math.pi / 180;
    Paint arc(Color c) => Paint()
      ..color = c
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke;

    const red = Color(0xFFEA4335);
    const yellow = Color(0xFFFBBC05);
    const green = Color(0xFF34A853);
    const blue = Color(0xFF4285F4);

    canvas.drawArc(rect, rad(-140), rad(95), false, arc(red));
    canvas.drawArc(rect, rad(140), rad(80), false, arc(yellow));
    canvas.drawArc(rect, rad(40), rad(100), false, arc(green));
    canvas.drawArc(rect, rad(0), rad(40), false, arc(blue));
    canvas.drawRect(
      Rect.fromLTRB(s * 0.5, s / 2 - stroke / 2, s * 0.97, s / 2 + stroke / 2),
      Paint()..color = blue,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _DashedRRectPainter extends CustomPainter {
  const _DashedRRectPainter({required this.color});
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final rrect = RRect.fromRectAndRadius(
      Rect.fromLTWH(1, 1, size.width - 2, size.height - 2),
      const Radius.circular(16),
    );
    final path = Path()..addRRect(rrect);
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.7;
    for (final metric in path.computeMetrics()) {
      double d = 0;
      while (d < metric.length) {
        canvas.drawPath(metric.extractPath(d, d + 7), paint);
        d += 12;
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DashedRRectPainter oldDelegate) => oldDelegate.color != color;
}
).hasMatch(expected)) {
      setState(() {
        _idMatchStatus = 'mismatch';
        _idScanMessage = 'A Nigerian NIN must contain exactly 11 digits. Check the number you entered.';
      });
      return;
    }
    setState(() { _idMatchStatus = 'scanning'; _idScanMessage = 'Scanning document securely on this device…'; });
    TextRecognizer? recognizer;
    try {
      recognizer = TextRecognizer(script: TextRecognitionScript.latin);
      final image = InputImage.fromFilePath(path);
      final result = await recognizer.processImage(image);
      if (!mounted) return;
      if (result.text.trim().isEmpty) {
        setState(() { _idMatchStatus = 'unreadable'; _idScanMessage = 'No readable text was found. Try a clearer, well-lit image.'; });
        return;
      }

      final numberMatches = _idOcrCandidates(result).contains(expected);
      final typeMatches = _idDocumentTypeIsVisible(result.text);
      if (numberMatches && typeMatches) {
        setState(() {
          _idMatchStatus = 'matched';
          _idScanMessage = 'The number matches the selected \${_idType.toLowerCase()} document.';
        });
      } else if (numberMatches && !typeMatches) {
        setState(() {
          _idMatchStatus = 'mismatch';
          _idScanMessage = 'The number appears in the image, but the document does not appear to be the selected ID type. Check your selection or upload the correct document.';
        });
      } else {
        setState(() {
          _idMatchStatus = 'mismatch';
          _idScanMessage = 'The exact ID number was not found on this document. Check the number or upload the correct document.';
        });
      }
    } catch (_) {
      if (mounted) setState(() { _idMatchStatus = 'unreadable'; _idScanMessage = 'Dias could not read this file. Upload a clear image or request manual review.'; });
    } finally {
      await recognizer?.close();
    }
  }

  @override
  void dispose() {
    _pIdNumber.removeListener(_resetIdScanIfChanged);
    _scroll.dispose();
    for (final c in [_name, _phone, _email, _pass, _pName, _pBio, _pPhone, _pAddress, _pCity, _pRegion, _pPostalCode, _pIdNumber]) {
      c.dispose();
    }
    super.dispose();
  }

  // ───────────────────────── helpers ─────────────────────────

  void _setStage(_Stage s) {
    setState(() {
      _stage = s;
      _errors = {};
    });
    if (_scroll.hasClients) _scroll.jumpTo(0);
  }

  void _clearError(String key) {
    if (_errors.containsKey(key)) setState(() => _errors.remove(key));
  }

  // ───────────────────────── actions ─────────────────────────

  Future<void> _submitAuth() async {
    FocusScope.of(context).unfocus();
    final errs = <String, String>{};
    final email = _email.text.trim();
    if (_register && _name.text.trim().length < 2) errs['name'] = 'Please enter your full name.';
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(email)) errs['email'] = 'Enter a valid email address.';
    if (_pass.text.length < 10) errs['pass'] = 'Password must be at least 10 characters.';
    if (errs.isNotEmpty) {
      setState(() => _errors = errs);
      return;
    }

    setState(() { _errors = {}; _busy = true; });
    try {
      final response = _register
          ? await DiasApi.register(_name.text.trim(), email, _pass.text, phone: _phone.text.trim())
          : await DiasApi.login(email, _pass.text);
      final user = Map<String, dynamic>.from(response['user'] as Map);
      if (!mounted) return;
      widget.onAuthenticated(DiasporaAuthResult(
        uid: (user['uid'] ?? user['id'] ?? '').toString(),
        name: (user['displayName'] ?? email.split('@').first).toString(),
        email: (user['email'] ?? email).toString(),
        phone: (user['phone'] ?? '').toString(),
        role: (user['role'] ?? 'buyer').toString(),
        verified: user['emailVerified'] == true,
        pendingReview: user['sellerVerificationStatus'] == 'pending_review',
        isNewAccount: _register,
      ));
      if (_register && user['emailVerified'] != true && mounted) {
        await showDialog<void>(
          context: context,
          builder: (dialogContext) => AlertDialog(
            title: const Text('Verify your email'),
            content: const Text('We sent a verification link to your email address. Open it before uploading documents or posting listings.'),
            actions: [
              TextButton(
                onPressed: () async {
                  try {
                    final result = await DiasApi.resendVerification();
                    if (dialogContext.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text((result['message'] ?? 'Verification email sent.').toString())));
                  } catch (error) {
                    if (dialogContext.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(error is DiasApiException ? error.message : 'Could not resend verification email.')));
                  }
                },
                child: const Text('Resend email'),
              ),
              TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('Continue')),
            ],
          ),
        );
      }
      if (mounted) Navigator.of(context).pop();
    } catch (error) {
      if (mounted) setState(() => _errors = {'auth': error is DiasApiException ? error.message : 'Unable to authenticate. Please try again.'});
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _forgotPassword() async {
    final email = _email.text.trim();
    if (!email.contains('@')) {
      setState(() => _errors = {'email': 'Enter your account email first.'});
      return;
    }
    setState(() { _busy = true; _errors = {}; });
    try {
      final result = await DiasApi.requestPasswordReset(email);
      if (mounted) setState(() => _errors = {'auth': (result['message'] ?? 'If the account exists, a password reset email has been sent.').toString()});
    } catch (error) {
      if (mounted) setState(() => _errors = {'auth': error is DiasApiException ? error.message : 'Password reset could not be requested.'});
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _continueWithGoogle() async {
    FocusScope.of(context).unfocus();
    setState(() { _busy = true; _errors = {}; });
    try {
      final response = await DiasApi.signInWithGoogle();
      final user = Map<String, dynamic>.from(response['user'] as Map);
      _googleDiasUser = user;
      _email.text = (user['email'] ?? '').toString();
      _pName.text = (user['displayName'] ?? '').toString();
      _pPhone.text = (user['phone'] ?? '').toString();
      if (!mounted) return;
      final verificationStatus = (user['sellerVerificationStatus'] ?? 'not_submitted').toString();
      _verificationStatus = verificationStatus;
      // Completing basic account details must not hide the seller verification form.
      if (verificationStatus == 'approved' || verificationStatus == 'pending_review') {
        widget.onAuthenticated(DiasporaAuthResult(
          uid: (user['uid'] ?? user['id'] ?? '').toString(),
          name: (user['displayName'] ?? '').toString(),
          email: (user['email'] ?? '').toString(),
          phone: (user['phone'] ?? '').toString(),
          role: (user['role'] ?? 'buyer').toString(),
          verified: user['emailVerified'] == true,
          pendingReview: verificationStatus == 'pending_review',
        ));
        if (verificationStatus == 'pending_review') {
          _setStage(_Stage.review);
        } else {
          Navigator.of(context).pop();
        }
      } else {
        _setStage(_Stage.profile);
      }
    } catch (error) {
      if (mounted) setState(() => _errors = {'auth': error is DiasApiException ? error.message : 'Google sign-in failed. Please try again.'});
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _captureResidenceLocation() async {
    FocusScope.of(context).unfocus();
    setState(() { _busy = true; _errors.remove('gps'); });
    try {
      if (!await Geolocator.isLocationServiceEnabled()) throw Exception('Turn on your phone location service and try again.');
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
        throw Exception('Location permission is required to verify your residential address. Enable it in Android settings.');
      }
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(accuracy: LocationAccuracy.high, timeLimit: Duration(seconds: 25)),
      );
      if (position.accuracy > 150) throw Exception('GPS accuracy is too low (${position.accuracy.toStringAsFixed(0)}m). Move near a window or outdoors and capture again.');
      if (!mounted) return;
      setState(() {
        _gpsLatitude = position.latitude; _gpsLongitude = position.longitude;
        _gpsAccuracy = position.accuracy; _gpsCapturedAt = position.timestamp;
      });
    } catch (error) {
      if (mounted) setState(() => _errors['gps'] = error.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _pickDocument() async {
    FocusScope.of(context).unfocus();
    final picked = await widget.onPickIdDocument?.call();
    if (!mounted || picked == null || picked.isEmpty) return;
    setState(() {
      _docPath = picked;
      _docName = picked.split(Platform.pathSeparator).last;
      _idMatchStatus = 'not_scanned';
      _idScanMessage = 'Scanning document…';
      _errors.remove('doc');
    });
    await _scanIdDocument(picked);
  }

  Future<void> _pickProfilePhoto() async {
    FocusScope.of(context).unfocus();
    final picked = await ImagePicker().pickImage(source: ImageSource.gallery, imageQuality: 85);
    if (!mounted || picked == null) return;
    setState(() {
      _profilePhotoPath = picked.path;
      _profilePhotoUrl = null;
      _errors.remove('pPhoto');
    });
  }

  Future<void> _submitProfile() async {
    FocusScope.of(context).unfocus();
    final errs = <String, String>{};
    if (_verificationStatus == 'approved' || _verificationStatus == 'pending_review') {
      setState(() => _errors = {'profile': 'Your application is already submitted. Check its status from your Dias account.'});
      return;
    }
    if (_pName.text.trim().length < 2) errs['pName'] = 'Enter your legal full name.';
    if (_pPhone.text.trim().length < 7) errs['pPhone'] = 'Enter a valid phone number.';
    if (_pAddress.text.trim().isEmpty) errs['pAddress'] = 'Enter your physical address.';
    if (_pCity.text.trim().isEmpty) errs['pCity'] = 'Enter your city or town.';
    if (_pRegion.text.trim().isEmpty) errs['pRegion'] = 'Enter your state, province or region.';
    if (_pPostalCode.text.trim().isEmpty) errs['pPostal'] = 'Enter the postal or ZIP code for this address.';
    if (_gpsLatitude == null || _gpsLongitude == null || _gpsAccuracy == null || _gpsAccuracy! > 150) errs['gps'] = 'Capture your current GPS location to continue.';
    if (_profilePhotoPath == null && (_profilePhotoUrl ?? '').isEmpty) errs['pPhoto'] = 'Choose a profile photo to upload.';
    if (_docPath == null) errs['doc'] = 'Please attach your identity document.';
    if (_pIdNumber.text.trim().isEmpty) errs['pId'] = 'Enter your ID number.';
    if (_idMatchStatus != 'matched' && _idMatchStatus != 'manual_review') errs['docMatch'] = 'Your document number must match, or request manual review if the image cannot be read.';
    if (!(_agreePrivacy && _agreeTerms)) errs['agree'] = 'Please agree to the Terms of Use and Privacy Policy.';
    if (errs.isNotEmpty) {
      setState(() => _errors = errs);
      return;
    }

    setState(() { _errors = {}; _busy = true; });
    try {
      final photoUrl = _profilePhotoPath != null
          ? await ImageUploader.upload(XFile(_profilePhotoPath!), purpose: 'profile')
          : _profilePhotoUrl!;
      final document = await DiasApi.uploadPrivateFile(
        filePath: _docPath!,
        fileName: _docName ?? 'identity-document',
        purpose: 'verification',
      );
      await DiasApi.submitSellerVerification(
        legalName: _pName.text.trim(),
        phone: _pPhone.text.trim(),
        address: _pAddress.text.trim(),
        city: _pCity.text.trim(),
        region: _pRegion.text.trim(),
        postalCode: _pPostalCode.text.trim(),
        locationLatitude: _gpsLatitude!,
        locationLongitude: _gpsLongitude!,
        locationAccuracyM: _gpsAccuracy!,
        locationCapturedAt: (_gpsCapturedAt ?? DateTime.now()).toUtc().toIso8601String(),
        profession: _profession,
        countryCode: _country,
        idType: _idType,
        idNumber: _pIdNumber.text.trim(),
        idNumberMatchStatus: _idMatchStatus,
        documentKey: (document['key'] ?? '').toString(),
        profileImage: photoUrl,
        bio: _pBio.text.trim(),
      );
      final current = Map<String, dynamic>.from((await DiasApi.me())['user'] as Map);
      if (!mounted) return;
      widget.onAuthenticated(DiasporaAuthResult(
        uid: (current['uid'] ?? current['id'] ?? '').toString(),
        name: _pName.text.trim(),
        email: (current['email'] ?? _email.text).toString(),
        phone: _pPhone.text.trim(),
        role: (current['role'] ?? 'buyer').toString(),
        verified: current['emailVerified'] == true,
        pendingReview: true,
        profileImage: photoUrl,
        address: _pAddress.text.trim(),
        country: _country,
        profession: _profession,
      ));
      _verificationStatus = 'pending_review';
      _reviewNote = '';
      _setStage(_Stage.review);
    } catch (error) {
      final message = error is DiasApiException
          ? error.message
          : error is ImageUploadException
              ? error.message
              : error.toString().replaceFirst('Exception: ', '').replaceFirst('ImageUploadException: ', '');
      if (mounted) setState(() => _errors = {'profile': message.isEmpty ? 'Your seller verification could not be submitted. Please retry.' : message});
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  // ───────────────────────── build ─────────────────────────

  @override
  Widget build(BuildContext context) {
    final insets = MediaQuery.of(context).viewInsets.bottom;
    return Scaffold(
      backgroundColor: const Color(0xFFF7F5F1),
      body: AnimatedPadding(
        duration: const Duration(milliseconds: 180),
        curve: Curves.easeOut,
        padding: EdgeInsets.fromLTRB(20, 16, 20, 16 + insets),
        child: SafeArea(
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Container(
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(28),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.28),
                      blurRadius: 40,
                      offset: const Offset(0, 18),
                    ),
                  ],
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _buildHeader(),
                    Flexible(
                      child: GestureDetector(
                        behavior: HitTestBehavior.translucent,
                        onTap: () => FocusScope.of(context).unfocus(),
                        child: SingleChildScrollView(
                          controller: _scroll,
                          keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                          padding: const EdgeInsets.fromLTRB(20, 22, 20, 24),
                          child: AnimatedSize(
                            duration: const Duration(milliseconds: 220),
                            curve: Curves.easeOutCubic,
                            alignment: Alignment.topCenter,
                            child: AnimatedSwitcher(
                              duration: const Duration(milliseconds: 220),
                              transitionBuilder: (child, anim) => FadeTransition(opacity: anim, child: child),
                              child: KeyedSubtree(
                                key: ValueKey<String>('${_stage.name}-$_register'),
                                child: _buildBody(),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildHeader() {
    late final String title;
    late final String subtitle;
    switch (_stage) {
      case _Stage.auth:
        title = 'Welcome to Diaspora Mall';
        subtitle = 'Sign in or create your account with Gmail';
        break;
      case _Stage.profile:
      case _Stage.review:
        title = 'Complete Your Verified Profile';
        subtitle = 'Required for selling on Diaspora Mall';
        break;
    }

    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFF252932), Color(0xFF17191F), Color(0xFF101216)],
        ),
      ),
      child: Stack(
        children: [
          Positioned(
            right: -34,
            top: -54,
            child: Container(
              width: 150,
              height: 150,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: Colors.white.withOpacity(0.10), width: 20),
              ),
            ),
          ),
          Positioned(
            right: 70,
            bottom: -48,
            child: Container(
              width: 90,
              height: 90,
              decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withOpacity(0.08)),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 20, 10, 20),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: _orange.withOpacity(0.18),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: _orange.withOpacity(0.45)),
                  ),
                  child: const Icon(Icons.storefront_rounded, color: _orange, size: 26),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: AnimatedSwitcher(
                    duration: const Duration(milliseconds: 200),
                    layoutBuilder: (Widget? currentChild, List<Widget> previousChildren) => Stack(
                      alignment: Alignment.centerLeft,
                      children: <Widget>[
                        ...previousChildren,
                        if (currentChild != null) currentChild,
                      ],
                    ),
                    child: Column(
                      key: ValueKey<String>(title),
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          title,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 19,
                            fontWeight: FontWeight.w800,
                            height: 1.15,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          subtitle,
                          style: TextStyle(color: Colors.white.withOpacity(0.92), fontSize: 14),
                        ),
                      ],
                    ),
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close_rounded, color: Colors.white, size: 28),
                  tooltip: 'Close',
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBody() {
    switch (_stage) {
      case _Stage.auth:
        return _buildAuthBody();
      case _Stage.profile:
        return _buildProfileBody();
      case _Stage.review:
        return _buildReviewBody();
    }
  }

  // ───────────────────────── sign in / register ─────────────────────────

  Widget _buildAuthBody() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_errors['auth'] != null) _errorText(_errors['auth']!),
        _GoogleButton(onTap: _busy ? null : _continueWithGoogle),
        const SizedBox(height: 18),
        Container(
          padding: const EdgeInsets.all(15),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: _line),
          ),
          child: const Row(
            children: [
              Icon(Icons.verified_user_outlined, color: _orange, size: 21),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Use your Gmail address to sign in or create your Dias account. New members complete their profile after authentication.',
                  style: TextStyle(color: _muted, fontSize: 12.5, height: 1.45),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _roleChip(String value, String label, IconData icon) {
    final selected = _role == value;
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: () => setState(() => _role = value),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
        decoration: BoxDecoration(
          color: selected ? const Color(0xFFFFF1E6) : _fieldFill,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: selected ? _orange : _fieldLine, width: selected ? 2 : 1.2),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 18, color: selected ? _orange : _muted),
            const SizedBox(width: 6),
            Flexible(
              child: Text(
                label,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  fontSize: 13.5,
                  fontWeight: FontWeight.w800,
                  color: selected ? _orangeDeep : _body,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ───────────────────────── verified profile ─────────────────────────

  Widget _buildProfileBody() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_verificationStatus == 'rejected' && _reviewNote.trim().isNotEmpty) ...[
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(13),
            decoration: BoxDecoration(color: const Color(0xFFFFEEEE), borderRadius: BorderRadius.circular(14)),
            child: Text('Dias review note: $_reviewNote', style: const TextStyle(color: _danger, fontSize: 13)),
          ),
          const SizedBox(height: 14),
        ],
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: const Color(0xFFFFF3E8),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: const Color(0xFFFFDDBF), width: 1.4),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              const Icon(Icons.shield_outlined, color: _orange, size: 30),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  'Gmail account: ${_email.text}. Upload your documents to apply for seller verification.',
                  style: TextStyle(color: Color(0xFF7C2D12), fontSize: 14, height: 1.4, fontWeight: FontWeight.w500),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        _field(
          label: 'Full Name (Legal Name) *',
          controller: _pName,
          hint: 'e.g. Oluwaseun Adeleke',
          icon: Icons.person_outline_rounded,
          errorKey: 'pName',
          capitalization: TextCapitalization.words,
        ),
        const SizedBox(height: 16),
        _label('Your Profession / Skill & Portfolio Specialty *'),
        _dropdown<String>(
          value: _profession,
          items: [
            for (final p in _professions)
              DropdownMenuItem<String>(
                value: p.value,
                child: Text(p.label, overflow: TextOverflow.ellipsis),
              ),
          ],
          onChanged: (v) => setState(() => _profession = v ?? _profession),
        ),
        const SizedBox(height: 10),
        _textInput(
          controller: _pBio,
          hint: 'Short description of your skills for diaspora clients...',
          errorKey: 'pBio',
          capitalization: TextCapitalization.sentences,
        ),
        const SizedBox(height: 16),
        _pair(
          (wide) => _field(
            label: 'Phone Number *',
            controller: _pPhone,
            hint: '+234 803 ...',
            icon: Icons.phone_outlined,
            keyboardType: TextInputType.phone,
            errorKey: 'pPhone',
            compact: wide,
            tallLabel: wide,
          ),
          (wide) => Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _label('Country of Residence *', tall: wide),
              _dropdown<String>(
                value: _country,
                items: [
                  for (final c in _countries)
                    DropdownMenuItem<String>(
                      value: c[0],
                      child: Text('${c[1]} ${c[2]}', overflow: TextOverflow.ellipsis),
                    ),
                ],
                onChanged: (v) => setState(() => _country = v ?? _country),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        _field(
          label: 'Street / Building Address (Private) *',
          controller: _pAddress,
          hint: 'e.g. 14 Admiralty Way, Lekki Phase 1',
          icon: Icons.location_on_outlined,
          errorKey: 'pAddress',
          capitalization: TextCapitalization.words,
        ),
        const SizedBox(height: 12),
        _pair(
          (wide) => _field(label: 'City / Town *', controller: _pCity, hint: 'e.g. Cairo', icon: Icons.location_city_outlined, errorKey: 'pCity', compact: wide, tallLabel: wide, capitalization: TextCapitalization.words),
          (wide) => _field(label: 'State / Province / Region *', controller: _pRegion, hint: 'e.g. Cairo Governorate', icon: Icons.map_outlined, errorKey: 'pRegion', compact: wide, tallLabel: wide, capitalization: TextCapitalization.words),
        ),
        const SizedBox(height: 12),
        _field(label: 'Postal / ZIP Code *', controller: _pPostalCode, hint: 'Enter the postal code for this address', icon: Icons.markunread_mailbox_outlined, errorKey: 'pPostal'),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: const Color(0xFFF4F8FF), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFD9E5F5))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Confirm your current location *', style: TextStyle(fontWeight: FontWeight.w800, color: _ink)),
            const SizedBox(height: 5),
            const Text('Allow GPS once so Dias can compare your current position with the address you entered. Your coordinates are private and visible only to authorised verification staff. GPS proximity is a signal for review, not proof of residence.', style: TextStyle(color: _muted, fontSize: 11.5, height: 1.4)),
            const SizedBox(height: 10),
            OutlinedButton.icon(onPressed: _busy ? null : _captureResidenceLocation, icon: const Icon(Icons.my_location), label: Text(_gpsLatitude == null ? 'Capture current GPS location' : 'Capture location again')),
            if (_gpsLatitude != null) Text('Location captured · accuracy ${_gpsAccuracy?.toStringAsFixed(0) ?? '?'} metres', style: const TextStyle(color: Color(0xFF15803D), fontWeight: FontWeight.w700, fontSize: 12)),
            if (_errors['gps'] != null) _errorText(_errors['gps']!),
          ]),
        ),
        const SizedBox(height: 16),
        OutlinedButton.icon(
          onPressed: _busy ? null : _pickProfilePhoto,
          icon: Icon(_profilePhotoPath == null ? Icons.add_a_photo_outlined : Icons.check_circle_outline),
          label: Text(_profilePhotoPath != null ? 'Profile photo selected' : ((_profilePhotoUrl ?? '').isNotEmpty ? 'Change profile photo' : 'Choose profile photo *')),
          style: OutlinedButton.styleFrom(
            foregroundColor: _orangeDeep,
            padding: const EdgeInsets.symmetric(vertical: 14),
            side: BorderSide(color: _errors['pPhoto'] != null ? _danger : _fieldLine),
          ),
        ),
        if (_errors['pPhoto'] != null) _errorText(_errors['pPhoto']!),
        const SizedBox(height: 16),
        _pair(
          (wide) => Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _label('Means of Identification *', tall: wide),
              _dropdown<String>(
                value: _idType,
                items: [
                  for (final t in _idTypes)
                    DropdownMenuItem<String>(value: t, child: Text(t, overflow: TextOverflow.ellipsis)),
                ],
                onChanged: (v) => setState(() {
                  _idType = v ?? _idType;
                  _idMatchStatus = 'not_scanned';
                  _idScanMessage = 'Identification type changed. Scan the document again.';
                }),
              ),
            ],
          ),
          (wide) => _field(
            label: 'ID Number / Code *',
            controller: _pIdNumber,
            hint: 'e.g. NIN-89482910',
            errorKey: 'pId',
            compact: wide,
            tallLabel: wide,
            capitalization: TextCapitalization.characters,
          ),
        ),
        const SizedBox(height: 16),
        _label('Upload Government-Issued ID Document *'),
        const Text('Your ID document and number are private. Only authorised Dias administrators can review them; they are never displayed on public profiles.', style: TextStyle(color: _muted, fontSize: 11, height: 1.4)),
        _uploadTile(),
        const SizedBox(height: 8),
        _idScanStatus(),
        if (_idMatchStatus == 'unreadable')
          Align(
            alignment: Alignment.centerLeft,
            child: TextButton.icon(
              onPressed: () => setState(() {
                _idMatchStatus = 'manual_review';
                _idScanMessage = 'Manual review requested. A Dias administrator must compare the document and number.';
              }),
              icon: const Icon(Icons.admin_panel_settings_outlined),
              label: const Text('Request manual administrator review'),
            ),
          ),
        if (_errors['docMatch'] != null) _errorText(_errors['docMatch']!),
        if (_errors['doc'] != null) _errorText(_errors['doc']!),
        if (_errors['profile'] != null) _errorText(_errors['profile']!),
        const SizedBox(height: 16),
        const Divider(color: _line, height: 1),
        const SizedBox(height: 10),
        _agreeRow(
          value: _agreePrivacy,
          onChanged: (v) => setState(() {
            _agreePrivacy = v;
            _errors.remove('agree');
          }),
          lead: 'Privacy Policy & Data Security',
          text: 'I consent to Dias collecting and securely storing my address, postal code and one-time GPS coordinates for identity and residence verification. Access is restricted to authorised reviewers and used for marketplace safety.',
        ),
        _agreeRow(
          value: _agreeTerms,
          onChanged: (v) => setState(() {
            _agreeTerms = v;
            _errors.remove('agree');
          }),
          lead: 'Terms of Use',
          text: 'I agree to abide by Diaspora Mall community guidelines, hub inspection policies, and authenticity standards.',
        ),
        if (_errors['agree'] != null) _errorText(_errors['agree']!),
        const SizedBox(height: 16),
        _PrimaryButton(
          label: 'Submit Profile & Request Verification',
          loading: _busy,
          onPressed: _submitProfile,
        ),
        const SizedBox(height: 8),
      ],
    );
  }

  Widget _idScanStatus() {
    final color = _idMatchStatus == 'matched' ? const Color(0xFF15803D)
        : _idMatchStatus == 'mismatch' ? _danger
        : _idMatchStatus == 'manual_review' ? _orangeDeep
        : _muted;
    final icon = _idMatchStatus == 'matched' ? Icons.verified_rounded
        : _idMatchStatus == 'mismatch' ? Icons.error_outline_rounded
        : _idMatchStatus == 'scanning' ? Icons.document_scanner_outlined
        : _idMatchStatus == 'manual_review' ? Icons.admin_panel_settings_outlined
        : Icons.info_outline_rounded;
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Icon(icon, size: 18, color: color),
      const SizedBox(width: 8),
      Expanded(child: Text(_idScanMessage, style: TextStyle(color: color, fontSize: 12, height: 1.35, fontWeight: FontWeight.w600))),
    ]);
  }

  Widget _uploadTile() {
    final attached = _docName != null;
    return InkWell(
      borderRadius: BorderRadius.circular(16),
      onTap: _pickDocument,
      child: CustomPaint(
        painter: _DashedRRectPainter(
          color: attached
              ? const Color(0xFF16A34A)
              : (_errors['doc'] != null ? _danger : const Color(0xFF9DB2D3)),
        ),
        child: Container(
          height: 62,
          alignment: Alignment.center,
          padding: const EdgeInsets.symmetric(horizontal: 12),
          decoration: BoxDecoration(
            color: attached ? const Color(0xFFF0FDF4) : const Color(0xFFF4F8FF),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                attached ? Icons.check_circle_rounded : Icons.file_upload_outlined,
                color: attached ? const Color(0xFF16A34A) : _orange,
                size: 24,
              ),
              const SizedBox(width: 10),
              Flexible(
                child: Text(
                  attached ? 'Attached: $_docName (tap to change)' : 'Click to attach document scan or photo',
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: attached ? const Color(0xFF166534) : _body,
                    fontSize: 14.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _agreeRow({
    required bool value,
    required ValueChanged<bool> onChanged,
    required String lead,
    required String text,
  }) {
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: () => onChanged(!value),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              width: 26,
              height: 26,
              margin: const EdgeInsets.only(top: 1),
              decoration: BoxDecoration(
                color: value ? _orange : Colors.white,
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: value ? _orange : const Color(0xFF8A97AA), width: 1.8),
              ),
              child: value ? const Icon(Icons.check_rounded, size: 19, color: Colors.white) : null,
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Text.rich(
                TextSpan(
                  children: [
                    TextSpan(text: '$lead: ', style: const TextStyle(fontWeight: FontWeight.w800, color: _ink)),
                    TextSpan(text: text),
                  ],
                ),
                style: const TextStyle(fontSize: 14.5, height: 1.4, color: _body),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ───────────────────────── under review ─────────────────────────

  Widget _buildReviewBody() {
    final name = _pName.text.trim().isEmpty ? 'there' : _pName.text.trim();
    final approved = _verificationStatus == 'approved';
    final rejected = _verificationStatus == 'rejected';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.center,
      children: [
        const SizedBox(height: 12),
        Container(
          width: 92,
          height: 92,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: const Color(0xFFFEF1C7),
            boxShadow: [
              BoxShadow(color: const Color(0xFFF59E0B).withOpacity(0.25), blurRadius: 22, offset: const Offset(0, 8)),
            ],
          ),
          child: const Center(
            child: Icon(Icons.error_outline_rounded, color: Color(0xFFE08A12), size: 58),
          ),
        ),
        const SizedBox(height: 24),
        Text(
          approved ? 'Seller Profile Approved' : rejected ? 'Verification Needs Attention' : 'Account Under Review',
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: _ink),
        ),
        const SizedBox(height: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(
            color: approved ? const Color(0xFFE8F7EE) : rejected ? const Color(0xFFFFEEEE) : const Color(0xFFFFF3E8),
            borderRadius: BorderRadius.circular(30),
          ),
          child: Text(
            approved ? 'APPROVED' : rejected ? 'REJECTED' : 'PENDING REVIEW',
            style: TextStyle(fontWeight: FontWeight.w800, fontSize: 11,
              color: approved ? const Color(0xFF15803D) : rejected ? _danger : _orangeDeep),
          ),
        ),
        const SizedBox(height: 14),
        Text(
          approved
              ? 'Congratulations, $name. Your seller profile has been approved. You can now access seller features.'
              : rejected
                  ? 'Your seller verification needs an update. Review the note below, correct your details and submit again.'
                  : 'Thank you, $name. Your identification documents and profile details have been submitted securely to the Diaspora Mall moderation team.',
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 16, height: 1.5, color: _muted),
        ),
        if (_reviewNote.trim().isNotEmpty) ...[
          const SizedBox(height: 14),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: const Color(0xFFFFF3E8), borderRadius: BorderRadius.circular(14)),
            child: Text('Dias review note: $_reviewNote', style: const TextStyle(color: _body, fontSize: 13)),
          ),
        ],
        const SizedBox(height: 22),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(
            color: const Color(0xFFF8FAFC),
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: _line, width: 1.4),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: const [
              Text('What happens next?', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: _ink)),
              SizedBox(height: 10),
              _Bullet('Our compliance team verifies your NIN / Passport & address.'),
              SizedBox(height: 8),
              _Bullet('Once approved, you will receive push notification access to post products and sell globally.'),
            ],
          ),
        ),
        const SizedBox(height: 26),
        if (rejected)
          _PrimaryButton(
            label: 'Update Details & Resubmit',
            expand: false,
            onPressed: () => _setStage(_Stage.profile),
          )
        else
          _PrimaryButton(
            label: 'Return to Dashboard',
            expand: false,
            onPressed: () => Navigator.of(context).pop(),
          ),
        const SizedBox(height: 8),
      ],
    );
  }

  // ───────────────────────── field builders ─────────────────────────

  Widget _pair(Widget Function(bool wide) left, Widget Function(bool wide) right) {
    return LayoutBuilder(
      builder: (context, c) {
        if (c.maxWidth < 300) {
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [left(false), const SizedBox(height: 16), right(false)],
          );
        }
        return Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: left(true)),
            const SizedBox(width: 12),
            Expanded(child: right(true)),
          ],
        );
      },
    );
  }

  Widget _label(String text, {bool tall = false}) {
    final t = Text(
      text,
      style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: _ink, height: 1.25),
    );
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: tall ? SizedBox(height: 38, child: Align(alignment: Alignment.bottomLeft, child: t)) : t,
    );
  }

  Widget _field({
    required String label,
    required TextEditingController controller,
    required String hint,
    IconData? icon,
    TextInputType? keyboardType,
    bool obscure = false,
    Widget? suffix,
    String? errorKey,
    TextInputAction action = TextInputAction.next,
    ValueChanged<String>? onSubmitted,
    TextCapitalization capitalization = TextCapitalization.none,
    Iterable<String>? autofill,
    bool compact = false,
    bool tallLabel = false,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _label(label, tall: tallLabel),
        _textInput(
          controller: controller,
          hint: hint,
          icon: icon,
          keyboardType: keyboardType,
          obscure: obscure,
          suffix: suffix,
          errorKey: errorKey,
          action: action,
          onSubmitted: onSubmitted,
          capitalization: capitalization,
          autofill: autofill,
          compact: compact,
        ),
      ],
    );
  }

  Widget _textInput({
    required TextEditingController controller,
    required String hint,
    IconData? icon,
    TextInputType? keyboardType,
    bool obscure = false,
    Widget? suffix,
    String? errorKey,
    TextInputAction action = TextInputAction.next,
    ValueChanged<String>? onSubmitted,
    TextCapitalization capitalization = TextCapitalization.none,
    Iterable<String>? autofill,
    bool compact = false,
  }) {
    return TextField(
      controller: controller,
      keyboardType: keyboardType,
      obscureText: obscure,
      textInputAction: action,
      onSubmitted: onSubmitted,
      textCapitalization: capitalization,
      autofillHints: autofill,
      enableSuggestions: !obscure,
      autocorrect: !obscure,
      cursorColor: _orange,
      onChanged: errorKey == null ? null : (_) => _clearError(errorKey),
      style: TextStyle(fontSize: compact ? 14.5 : 16, color: _ink),
      decoration: _decoration(
        hint: hint,
        icon: icon,
        suffix: suffix,
        error: errorKey == null ? null : _errors[errorKey],
        compact: compact,
      ),
    );
  }

  Widget _dropdown<T>({
    required T value,
    required List<DropdownMenuItem<T>> items,
    required ValueChanged<T?> onChanged,
  }) {
    return DropdownButtonFormField<T>(
      value: value,
      isExpanded: true,
      items: items,
      onChanged: onChanged,
      borderRadius: BorderRadius.circular(16),
      dropdownColor: Colors.white,
      icon: const Icon(Icons.keyboard_arrow_down_rounded, color: _muted),
      style: const TextStyle(fontSize: 15.5, color: _ink),
      decoration: _decoration(hint: '', icon: null, compact: false),
    );
  }

  Widget _errorText(String text) {
    return Padding(
      padding: const EdgeInsets.only(top: 8, left: 4),
      child: Text(text, style: const TextStyle(color: _danger, fontSize: 12.5, height: 1.3)),
    );
  }
}

// ───────────────────────── shared styling ─────────────────────────

OutlineInputBorder _border(Color color, [double width = 1.3]) {
  return OutlineInputBorder(
    borderRadius: BorderRadius.circular(16),
    borderSide: BorderSide(color: color, width: width),
  );
}

InputDecoration _decoration({
  required String hint,
  IconData? icon,
  Widget? suffix,
  String? error,
  bool compact = false,
}) {
  return InputDecoration(
    hintText: hint,
    hintStyle: TextStyle(color: _hint, fontSize: compact ? 14.5 : 16),
    prefixIcon: icon == null ? null : Icon(icon, size: compact ? 20 : 23, color: const Color(0xFF8A97AA)),
    prefixIconConstraints: BoxConstraints(minWidth: compact ? 40 : 52, minHeight: 24),
    suffixIcon: suffix,
    errorText: error,
    errorMaxLines: 2,
    filled: true,
    fillColor: _fieldFill,
    isDense: false,
    contentPadding: EdgeInsets.symmetric(horizontal: compact ? 12 : 16, vertical: 17),
    border: _border(_fieldLine),
    enabledBorder: _border(_fieldLine),
    focusedBorder: _border(_orange, 2),
    errorBorder: _border(_danger),
    focusedErrorBorder: _border(_danger, 2),
  );
}

// ───────────────────────── small widgets ─────────────────────────

class _Bullet extends StatelessWidget {
  const _Bullet(this.text);
  final String text;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Padding(
          padding: EdgeInsets.only(top: 8, right: 10),
          child: CircleAvatar(radius: 2.5, backgroundColor: _muted),
        ),
        Expanded(
          child: Text(text, style: const TextStyle(fontSize: 15, height: 1.45, color: _body)),
        ),
      ],
    );
  }
}

class _PrimaryButton extends StatelessWidget {
  const _PrimaryButton({
    required this.label,
    required this.onPressed,
    this.icon,
    this.loading = false,
    this.expand = true,
  });

  final String label;
  final VoidCallback onPressed;
  final IconData? icon;
  final bool loading;
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final button = Container(
      decoration: BoxDecoration(
        gradient: const LinearGradient(colors: [Color(0xFFFF7A1A), _orangeDeep]),
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(color: _orange.withOpacity(0.30), blurRadius: 18, offset: const Offset(0, 8)),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: loading ? null : onPressed,
          child: Container(
            height: 58,
            padding: EdgeInsets.symmetric(horizontal: expand ? 16 : 40),
            alignment: Alignment.center,
            child: loading
                ? const SizedBox(
                    width: 24,
                    height: 24,
                    child: CircularProgressIndicator(strokeWidth: 2.6, color: Colors.white),
                  )
                : Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Flexible(
                        child: Text(
                          label,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(color: Colors.white, fontSize: 16.5, fontWeight: FontWeight.w800),
                        ),
                      ),
                      if (icon != null) ...[
                        const SizedBox(width: 8),
                        Icon(icon, color: Colors.white, size: 22),
                      ],
                    ],
                  ),
          ),
        ),
      ),
    );
    return expand ? button : Center(child: IntrinsicWidth(child: button));
  }
}

class _GoogleButton extends StatelessWidget {
  const _GoogleButton({required this.onTap});
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Container(
          height: 58,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: const Color(0xFFD5DCE8), width: 1.4),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: const [
              SizedBox(width: 24, height: 24, child: CustomPaint(painter: _GoogleGPainter())),
              SizedBox(width: 14),
              Text(
                'Continue with Gmail',
                style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w800, color: _ink),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _GoogleGPainter extends CustomPainter {
  const _GoogleGPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width;
    final stroke = s * 0.21;
    final rect = Rect.fromCircle(center: Offset(s / 2, s / 2), radius: (s - stroke) / 2);
    double rad(double deg) => deg * math.pi / 180;
    Paint arc(Color c) => Paint()
      ..color = c
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke;

    const red = Color(0xFFEA4335);
    const yellow = Color(0xFFFBBC05);
    const green = Color(0xFF34A853);
    const blue = Color(0xFF4285F4);

    canvas.drawArc(rect, rad(-140), rad(95), false, arc(red));
    canvas.drawArc(rect, rad(140), rad(80), false, arc(yellow));
    canvas.drawArc(rect, rad(40), rad(100), false, arc(green));
    canvas.drawArc(rect, rad(0), rad(40), false, arc(blue));
    canvas.drawRect(
      Rect.fromLTRB(s * 0.5, s / 2 - stroke / 2, s * 0.97, s / 2 + stroke / 2),
      Paint()..color = blue,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _DashedRRectPainter extends CustomPainter {
  const _DashedRRectPainter({required this.color});
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final rrect = RRect.fromRectAndRadius(
      Rect.fromLTWH(1, 1, size.width - 2, size.height - 2),
      const Radius.circular(16),
    );
    final path = Path()..addRRect(rrect);
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.7;
    for (final metric in path.computeMetrics()) {
      double d = 0;
      while (d < metric.length) {
        canvas.drawPath(metric.extractPath(d, d + 7), paint);
        d += 12;
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DashedRRectPainter oldDelegate) => oldDelegate.color != color;
}
