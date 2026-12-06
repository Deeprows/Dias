import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:image_picker/image_picker.dart';

/// Cloudflare Worker R2 image upload endpoint.
const String kImageUploadUrl = String.fromEnvironment('IMAGE_UPLOAD_URL');
const String kDiasApiUrl = String.fromEnvironment('DIAS_API_URL');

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

  /// Supplies the Cloudflare Dias session token (not a Firebase ID token).
  static Future<String?> Function()? authTokenProvider;

  static const int maxBytes = 8 * 1024 * 1024;
  static const Duration timeout = Duration(seconds: 60);

  static String get endpoint {
    if (kImageUploadUrl.isNotEmpty) return kImageUploadUrl;
    var base = kDiasApiUrl;
    while (base.endsWith('/')) {
      base = base.substring(0, base.length - 1);
    }
    return base.isEmpty ? '' : '$base/api/uploads/images';
  }

  static bool get isConfigured => endpoint.startsWith('https://');
  static bool get isPreviewMode => !isConfigured && !kReleaseMode;

  static Future<String> upload(
    XFile file, {
    String purpose = 'listing',
    void Function(double progress)? onProgress,
  }) async {
    if (!isConfigured) {
      if (isPreviewMode) {
        onProgress?.call(1);
        return file.path;
      }
      throw ImageUploadException('Photo upload is not available right now.');
    }

    final length = await file.length();
    if (length > maxBytes) throw ImageUploadException('This photo is too large (max 8 MB).');

    final uri = Uri.parse(endpoint);
    final request = http.MultipartRequest('POST', uri)
      ..fields['purpose'] = purpose
      ..headers['X-Dias-Client'] = 'native'
      ..files.add(await http.MultipartFile.fromPath('file', file.path, filename: _safeName(file)));

    final token = await authTokenProvider?.call();
    if (token != null && token.isNotEmpty) request.headers['Authorization'] = 'Bearer $token';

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
      onError: (Object error) {
        streamed.sink.addError(error);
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

  static String friendlyError(Object error) =>
      error is ImageUploadException ? error.message : 'Upload failed. Tap to retry.';

  static String _serverMessage(http.Response response) {
    try {
      final data = jsonDecode(response.body);
      if (data is Map && data['error'] is String) return data['error'] as String;
    } catch (_) {}
    if (response.statusCode == 413) return 'This photo is too large (max 8 MB).';
    if (response.statusCode == 401 || response.statusCode == 403) return 'Please sign in again to upload photos.';
    return 'Upload failed (${response.statusCode}). Tap to retry.';
  }

  static String _safeName(XFile file) {
    final name = file.name.isNotEmpty ? file.name : file.path.split('/').last;
    return name.replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_');
  }
}

bool isRemoteImage(String src) => src.startsWith('http://') || src.startsWith('https://');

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

ImageProvider appImageProvider(String src) =>
    isRemoteImage(src) ? NetworkImage(src) : FileImage(File(src));
