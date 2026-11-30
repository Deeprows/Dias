import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:webview_flutter/webview_flutter.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Color(0xFFFF6600),
      statusBarIconBrightness: Brightness.light,
    ),
  );
  runApp(const DiasporaMallApp());
}

class DiasporaMallApp extends StatelessWidget {
  const DiasporaMallApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Diaspora Mall',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFFFF6600),
          primary: const Color(0xFFFF6600),
        ),
        scaffoldBackgroundColor: const Color(0xFFFAF8F5),
      ),
      home: const BundledWebAppShell(),
    );
  }
}

class BundledWebAppShell extends StatefulWidget {
  const BundledWebAppShell({super.key});

  @override
  State<BundledWebAppShell> createState() => _BundledWebAppShellState();
}

class _BundledWebAppShellState extends State<BundledWebAppShell> {
  static const MethodChannel _nativeChannel =
      MethodChannel('com.diasporamall.app/native');

  HttpServer? _localServer;
  WebViewController? _controller;
  bool _isReady = false;
  bool _hasError = false;
  String? _errorMessage;

  @override
  void initState() {
    super.initState();
    _bootBundledWebApp();
  }

  @override
  void dispose() {
    _localServer?.close(force: true);
    super.dispose();
  }

  Future<void> _bootBundledWebApp() async {
    try {
      setState(() {
        _hasError = false;
        _errorMessage = null;
      });

      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      _localServer = server;

      server.listen(_handleAssetRequest);

      final controller = WebViewController()
        ..setJavaScriptMode(JavaScriptMode.unrestricted)
        ..setBackgroundColor(const Color(0xFFFAF8F5))
        ..addJavaScriptChannel(
          'DiasporaNative',
          onMessageReceived: _handleNativeMessage,
        )
        ..setNavigationDelegate(
          NavigationDelegate(
            onPageFinished: (String url) async {
              // Bridge window.alert to clean Material dialog in native APK
              await _controller?.runJavaScript('''
                (function() {
                  if (!window.__diasporaAlertBridged) {
                    window.__diasporaAlertBridged = true;
                    window.alert = function(message) {
                      if (window.DiasporaNative) {
                        window.DiasporaNative.postMessage(JSON.stringify({
                          type: 'alert',
                          message: String(message == null ? '' : message)
                        }));
                      }
                    };
                  }
                })();
              ''');
              if (mounted && !_isReady) {
                setState(() => _isReady = true);
              }
            },
            onWebResourceError: (WebResourceError error) {
              if (error.isForMainFrame == true && mounted) {
                setState(() {
                  _hasError = true;
                  _errorMessage = error.description;
                });
              }
            },
            onNavigationRequest: (NavigationRequest request) {
              final uri = Uri.tryParse(request.url);
              if (uri == null) return NavigationDecision.navigate;

              final isLocalBundle =
                  uri.host == '127.0.0.1' || uri.host == 'localhost';
              if (isLocalBundle) {
                return NavigationDecision.navigate;
              }

              // Launch external links (WhatsApp, phone calls, email, external sites) natively
              _openExternalUrl(request.url);
              return NavigationDecision.prevent;
            },
          ),
        );

      _controller = controller;
      await controller.loadRequest(
        Uri.parse('http://127.0.0.1:${server.port}/?native_apk=1'),
      );
    } catch (e) {
      if (mounted) {
        setState(() {
          _hasError = true;
          _errorMessage = e.toString();
        });
      }
    }
  }

  Future<void> _handleAssetRequest(HttpRequest request) async {
    try {
      String reqPath = Uri.decodeComponent(request.uri.path);
      if (reqPath.isEmpty || reqPath == '/') {
        reqPath = '/index.html';
      }

      // Normalize path traversal
      if (reqPath.contains('..')) {
        request.response.statusCode = HttpStatus.forbidden;
        await request.response.close();
        return;
      }

      final relativePath =
          reqPath.startsWith('/') ? reqPath.substring(1) : reqPath;
      String assetKey = 'assets/webapp/$relativePath';

      ByteData data;
      try {
        data = await rootBundle.load(assetKey);
      } catch (_) {
        // Fallback to index.html for client-side routes without file extension
        if (!relativePath.contains('.')) {
          assetKey = 'assets/webapp/index.html';
          data = await rootBundle.load(assetKey);
        } else {
          request.response.statusCode = HttpStatus.notFound;
          await request.response.close();
          return;
        }
      }

      final bytes = data.buffer.asUint8List();
      request.response.statusCode = HttpStatus.ok;
      request.response.headers.contentType = _contentTypeForPath(assetKey);
      request.response.headers.set('Access-Control-Allow-Origin', '*');
      if (assetKey.endsWith('index.html')) {
        request.response.headers.set('Cache-Control', 'no-cache');
      } else {
        request.response.headers.set('Cache-Control', 'max-age=3600');
      }
      request.response.add(bytes);
      await request.response.close();
    } catch (_) {
      request.response.statusCode = HttpStatus.internalServerError;
      await request.response.close();
    }
  }

  ContentType _contentTypeForPath(String path) {
    final lower = path.toLowerCase();
    if (lower.endsWith('.html')) {
      return ContentType.html;
    } else if (lower.endsWith('.js') || lower.endsWith('.mjs')) {
      return ContentType('application', 'javascript', charset: 'utf-8');
    } else if (lower.endsWith('.css')) {
      return ContentType('text', 'css', charset: 'utf-8');
    } else if (lower.endsWith('.json')) {
      return ContentType.json;
    } else if (lower.endsWith('.svg')) {
      return ContentType('image', 'svg+xml');
    } else if (lower.endsWith('.png')) {
      return ContentType('image', 'png');
    } else if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
      return ContentType('image', 'jpeg');
    } else if (lower.endsWith('.webp')) {
      return ContentType('image', 'webp');
    } else if (lower.endsWith('.gif')) {
      return ContentType('image', 'gif');
    } else if (lower.endsWith('.ico')) {
      return ContentType('image', 'x-icon');
    } else if (lower.endsWith('.woff2')) {
      return ContentType('font', 'woff2');
    } else if (lower.endsWith('.woff')) {
      return ContentType('font', 'woff');
    } else if (lower.endsWith('.ttf')) {
      return ContentType('font', 'ttf');
    } else if (lower.endsWith('.txt')) {
      return ContentType.text;
    }
    return ContentType.binary;
  }

  Future<void> _handleNativeMessage(JavaScriptMessage message) async {
    try {
      final decoded = jsonDecode(message.message);
      if (decoded is! Map<String, dynamic>) return;

      final type = decoded['type'] as String?;
      if (type == 'alert') {
        final msg = decoded['message'] as String? ?? '';
        if (!mounted) return;
        showDialog<void>(
          context: context,
          builder: (ctx) => AlertDialog(
            title: const Row(
              children: [
                Icon(Icons.shield, color: Color(0xFFFF6600), size: 20),
                SizedBox(width: 8),
                Text(
                  'Diaspora Mall',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            content: Text(msg, style: const TextStyle(fontSize: 13)),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text(
                  'OK',
                  style: TextStyle(
                    color: Color(0xFFFF6600),
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
        );
      } else if (type == 'share') {
        final title = decoded['title'] as String? ?? 'Diaspora Mall';
        final text = decoded['text'] as String? ?? '';
        final url = decoded['url'] as String? ?? '';
        final combined = url.isNotEmpty ? '$text\n$url' : text;
        await _nativeChannel.invokeMethod('shareText', {
          'title': title,
          'text': combined,
        });
      }
    } catch (_) {
      // Ignore malformed messages
    }
  }

  Future<void> _openExternalUrl(String url) async {
    try {
      await _nativeChannel.invokeMethod('openUrl', {'url': url});
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not open link: $url')),
        );
      }
    }
  }

  Future<void> _handleBackNavigation() async {
    final controller = _controller;
    if (controller != null) {
      final canGoBack = await controller.canGoBack();
      if (canGoBack) {
        await controller.goBack();
        return;
      }
    }
    if (mounted) {
      SystemNavigator.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (bool didPop, Object? result) async {
        if (!didPop) {
          await _handleBackNavigation();
        }
      },
      child: Scaffold(
        backgroundColor: const Color(0xFFFF6600),
        body: SafeArea(
          child: Container(
            color: const Color(0xFFFAF8F5),
            child: Stack(
              children: [
                if (_controller != null)
                  WebViewWidget(controller: _controller!),
                if (!_isReady && !_hasError)
                  Container(
                    color: const Color(0xFFFF6600),
                    width: double.infinity,
                    height: double.infinity,
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          width: 72,
                          height: 72,
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(20),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withOpacity(0.15),
                                blurRadius: 16,
                                offset: const Offset(0, 6),
                              ),
                            ],
                          ),
                          child: const Icon(
                            Icons.shield,
                            color: Color(0xFFFF6600),
                            size: 42,
                          ),
                        ),
                        const SizedBox(height: 16),
                        const Text(
                          'DIASPORA MALL',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.2,
                          ),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'Shop African. Sell Globally. Trade with Trust.',
                          style: TextStyle(
                            color: Color(0xFFFFE0CC),
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 28),
                        const SizedBox(
                          width: 28,
                          height: 28,
                          child: CircularProgressIndicator(
                            color: Colors.white,
                            strokeWidth: 3,
                          ),
                        ),
                      ],
                    ),
                  ),
                if (_hasError)
                  Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(
                            Icons.error_outline,
                            size: 52,
                            color: Color(0xFFFF6600),
                          ),
                          const SizedBox(height: 12),
                          const Text(
                            'Unable to load bundled app',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          if (_errorMessage != null) ...[
                            const SizedBox(height: 6),
                            Text(
                              _errorMessage!,
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                fontSize: 12,
                                color: Colors.black54,
                              ),
                            ),
                          ],
                          const SizedBox(height: 16),
                          ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFFFF6600),
                              foregroundColor: Colors.white,
                            ),
                            onPressed: _bootBundledWebApp,
                            icon: const Icon(Icons.refresh),
                            label: const Text('Retry'),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
