import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';

/// Cloudflare upload endpoint (a Worker that stores the file in R2 / Cloudflare
/// Images and answers with `{ "url": "https://..." }`).
///
/// Set it at build time:
///   flutter build apk --release --dart-define=IMAGE_UPLOAD_URL=https://upload.example.com/upload
///
/// See cloudflare/upload-worker.js for a ready-made Worker.
const String kImageUploadUrl = String.fromEnvironment('IMAGE_UPLOAD_URL');
const String kDiasApiUrl = String.fromEnvironment('DIAS_API_URL');

/// A photo that is still uploading (or failed) in the Post Ad form.
class PendingUpload {
  PendingUpload(this.file);
  final XFile file;
  double progress = 0;
  String? error;
  bool get failed => error != null;
}

class ImageUploadException implements Exception {
  ImageUploadException(this.message);
  final String message;
  @override
  String toString() => message;
}

class ImageUploader {
  ImageUploader._();

  /// Optional: return a Firebase ID token (or any bearer token) so your Worker
  /// can reject uploads from people who are not signed in.
  static Future<String?> Function()? authTokenProvider;

  static const int maxBytes = 8 * 1024 * 1024; // 8 MB after on-device compression
  static const Duration timeout = Duration(seconds: 60);

  static String get endpoint => kImageUploadUrl.isNotEmpty ? kImageUploadUrl : (kDiasApiUrl.isNotEmpty ? '${kDiasApiUrl.replaceFirst(RegExp(r'/+

  /// Debug builds without an endpoint keep photos on the phone so the flow can
  /// be tested. Release builds never do this, because other users could not
  /// see a file that only exists on the seller's phone.
  static bool get isPreviewMode => !isConfigured && !kReleaseMode;

  /// Uploads [file] and returns the public URL to store on the listing.
  static Future<String> upload(XFile file, {String purpose = 'listing', void Function(double progress)? onProgress}) async {
    if (!isConfigured) {
      if (isPreviewMode) {
        onProgress?.call(1);
        return file.path; // local path, rendered by [appImage]
      }
      throw ImageUploadException('Photo upload is not available right now.');
    }

    final length = await file.length();
    if (length > maxBytes) {
      throw ImageUploadException('This photo is too large (max 8 MB).');
    }

    final uri = Uri.parse(endpoint);
    final request = http.MultipartRequest('POST', uri)
      ..fields['purpose'] = purpose
      ..headers['X-Dias-Client'] = 'native'
      ..files.add(await http.MultipartFile.fromPath(
        'file',
        file.path,
        filename: _safeName(file),
      ));

    final token = await authTokenProvider?.call();
    if (token != null && token.isNotEmpty) request.headers['Authorization'] = 'Bearer $token';

    // Re-stream the multipart body so we can report upload progress.
    final total = request.contentLength;
    final body = request.finalize();
    final streamed = http.StreamedRequest('POST', uri)
      ..headers.addAll(request.headers)
      ..contentLength = total;

    var sent = 0;
    body.listen(
      (chunk) {
        streamed.sink.add(chunk);
        sent += chunk.length;
        if (total > 0) onProgress?.call((sent / total).clamp(0.0, 1.0));
      },
      onDone: streamed.sink.close,
      onError: (Object e) {
        streamed.sink.addError(e);
        streamed.sink.close();
      },
      cancelOnError: true,
    );

    try {
      final response = await http.Response.fromStream(await streamed.send().timeout(timeout));
      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw ImageUploadException(_serverMessage(response));
      }
      final data = jsonDecode(response.body);
      final url = data is Map ? data['url'] : null;
      if (url is! String || !url.startsWith('http')) {
        throw ImageUploadException('Upload finished but the server returned no image link.');
      }
      onProgress?.call(1);
      return url;
    } on TimeoutException {
      throw ImageUploadException('Upload timed out. Check your connection and retry.');
    } on SocketException {
      throw ImageUploadException('No internet connection. Retry when you are back online.');
    } on http.ClientException {
      throw ImageUploadException('Upload failed. Check your connection and retry.');
    }
  }

  static String friendlyError(Object e) =>
      e is ImageUploadException ? e.message : 'Upload failed. Tap to retry.';

  static String _serverMessage(http.Response r) {
    try {
      final data = jsonDecode(r.body);
      if (data is Map && data['error'] is String) return data['error'] as String;
    } catch (_) {}
    if (r.statusCode == 413) return 'This photo is too large (max 8 MB).';
    if (r.statusCode == 401 || r.statusCode == 403) return 'Please sign in again to upload photos.';
    return 'Upload failed (${r.statusCode}). Tap to retry.';
  }

  static String _safeName(XFile f) {
    final name = f.name.isNotEmpty ? f.name : f.path.split('/').last;
    return name.replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_');
  }
}

/// True when [src] is a web link (uploaded photo) rather than a file on the phone.
bool isRemoteImage(String src) => src.startsWith('http://') || src.startsWith('https://');

/// Drop-in replacement for `Image.network` that also understands the local
/// file paths used in debug preview mode.
Widget appImage(
  String src, {
  BoxFit? fit,
  double? width,
  double? height,
  ImageErrorWidgetBuilder? errorBuilder,
}) {
  if (isRemoteImage(src)) {
    return Image.network(src, fit: fit, width: width, height: height, errorBuilder: errorBuilder);
  }
  return Image.file(File(src), fit: fit, width: width, height: height, errorBuilder: errorBuilder);
}

/// Drop-in replacement for `NetworkImage(url)` for CircleAvatar / DecorationImage.
ImageProvider appImageProvider(String src) =>
    isRemoteImage(src) ? NetworkImage(src) : FileImage(File(src));
), '')}/api/uploads/images' : '');
  static bool get isConfigured => endpoint.startsWith('https://');

  /// Debug builds without an endpoint keep photos on the phone so the flow can
  /// be tested. Release builds never do this, because other users could not
  /// see a file that only exists on the seller's phone.
  static bool get isPreviewMode => !isConfigured && !kReleaseMode;

  /// Uploads [file] and returns the public URL to store on the listing.
  static Future<String> upload(XFile file, {void Function(double progress)? onProgress}) async {
    if (!isConfigured) {
      if (isPreviewMode) {
        onProgress?.call(1);
        return file.path; // local path, rendered by [appImage]
      }
      throw ImageUploadException('Photo upload is not available right now.');
    }

    final length = await file.length();
    if (length > maxBytes) {
      throw ImageUploadException('This photo is too large (max 8 MB).');
    }

    final uri = Uri.parse(kImageUploadUrl);
    final request = http.MultipartRequest('POST', uri)
      ..files.add(await http.MultipartFile.fromPath(
        'file',
        file.path,
        filename: _safeName(file),
      ));

    final token = await authTokenProvider?.call();
    if (token != null && token.isNotEmpty) request.headers['Authorization'] = 'Bearer $token';

    // Re-stream the multipart body so we can report upload progress.
    final total = request.contentLength;
    final body = request.finalize();
    final streamed = http.StreamedRequest('POST', uri)
      ..headers.addAll(request.headers)
      ..contentLength = total;

    var sent = 0;
    body.listen(
      (chunk) {
        streamed.sink.add(chunk);
        sent += chunk.length;
        if (total > 0) onProgress?.call((sent / total).clamp(0.0, 1.0));
      },
      onDone: streamed.sink.close,
      onError: (Object e) {
        streamed.sink.addError(e);
        streamed.sink.close();
      },
      cancelOnError: true,
    );

    try {
      final response = await http.Response.fromStream(await streamed.send().timeout(timeout));
      if (response.statusCode < 200 || response.statusCode >= 300) {
        throw ImageUploadException(_serverMessage(response));
      }
      final data = jsonDecode(response.body);
      final url = data is Map ? data['url'] : null;
      if (url is! String || !url.startsWith('http')) {
        throw ImageUploadException('Upload finished but the server returned no image link.');
      }
      onProgress?.call(1);
      return url;
    } on TimeoutException {
      throw ImageUploadException('Upload timed out. Check your connection and retry.');
    } on SocketException {
      throw ImageUploadException('No internet connection. Retry when you are back online.');
    } on http.ClientException {
      throw ImageUploadException('Upload failed. Check your connection and retry.');
    }
  }

  static String friendlyError(Object e) =>
      e is ImageUploadException ? e.message : 'Upload failed. Tap to retry.';

  static String _serverMessage(http.Response r) {
    try {
      final data = jsonDecode(r.body);
      if (data is Map && data['error'] is String) return data['error'] as String;
    } catch (_) {}
    if (r.statusCode == 413) return 'This photo is too large (max 8 MB).';
    if (r.statusCode == 401 || r.statusCode == 403) return 'Please sign in again to upload photos.';
    return 'Upload failed (${r.statusCode}). Tap to retry.';
  }

  static String _safeName(XFile f) {
    final name = f.name.isNotEmpty ? f.name : f.path.split('/').last;
    return name.replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_');
  }
}

/// True when [src] is a web link (uploaded photo) rather than a file on the phone.
bool isRemoteImage(String src) => src.startsWith('http://') || src.startsWith('https://');

/// Drop-in replacement for `Image.network` that also understands the local
/// file paths used in debug preview mode.
Widget appImage(
  String src, {
  BoxFit? fit,
  double? width,
  double? height,
  ImageErrorWidgetBuilder? errorBuilder,
}) {
  if (isRemoteImage(src)) {
    return Image.network(src, fit: fit, width: width, height: height, errorBuilder: errorBuilder);
  }
  return Image.file(File(src), fit: fit, width: width, height: height, errorBuilder: errorBuilder);
}

/// Drop-in replacement for `NetworkImage(url)` for CircleAvatar / DecorationImage.
ImageProvider appImageProvider(String src) =>
    isRemoteImage(src) ? NetworkImage(src) : FileImage(File(src));
