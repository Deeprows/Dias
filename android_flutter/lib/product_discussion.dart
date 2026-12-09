import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import 'package:url_launcher/url_launcher.dart';
import 'dias_api.dart';

class ProductDiscussionSection extends StatefulWidget {
  const ProductDiscussionSection({super.key, required this.listingId});
  final String listingId;

  @override
  State<ProductDiscussionSection> createState() => _ProductDiscussionSectionState();
}

class _ProductDiscussionSectionState extends State<ProductDiscussionSection> {
  final TextEditingController _message = TextEditingController();
  final TextEditingController _video = TextEditingController();
  List<Map<String, dynamic>> _comments = [];
  bool _loading = true;
  bool _sending = false;
  bool _canReply = false;
  String _mode = 'comment';
  String? _replyTo;

  @override
  void initState() { super.initState(); _load(); }
  @override
  void dispose() { _message.dispose(); _video.dispose(); super.dispose(); }

  Future<void> _load() async {
    try {
      final result = await DiasApi.fetchListingDiscussion(widget.listingId);
      if (!mounted) return;
      setState(() {
        _comments = List<Map<String, dynamic>>.from(result['comments'] as List? ?? []);
        _canReply = result['canReply'] == true;
        _loading = false;
      });
    } catch (_) {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _send() async {
    final message = _message.text.trim();
    final video = _video.text.trim();
    if (message.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Write a question or reply first.')));
      return;
    }
    if (video.isNotEmpty) {
      final uri = Uri.tryParse(video);
      if (uri == null || uri.scheme != 'https' || !uri.hasAuthority) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Video links must begin with https://')));
        return;
      }
    }
    setState(() => _sending = true);
    try {
      await DiasApi.postListingDiscussion(widget.listingId, message,
        type: _replyTo != null ? 'seller_reply' : _mode,
        videoUrl: video,
        parentId: _replyTo ?? '');
      _message.clear(); _video.clear();
      if (mounted) setState(() { _replyTo = null; _mode = 'comment'; });
      await _load();
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Your message has been posted.')));
    } catch (error) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error is DiasApiException ? error.message : 'Your message could not be posted.')));
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final roots = _comments.where((c) => (c['parent_id'] ?? '').toString().isEmpty).toList();
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFECE7E0))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: const [
          Icon(Icons.forum_outlined, color: Color(0xFFFF6600)),
          SizedBox(width: 8),
          Expanded(child: Text('Product questions & video inspection', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800))),
        ]),
        const SizedBox(height: 5),
        const Text('Ask the seller for more details or request a fresh video before deciding to buy.',
          style: TextStyle(fontSize: 11, color: Colors.black54, height: 1.4)),
        const SizedBox(height: 12),
        if (!_canReply || _replyTo != null) ...[
        if (!_canReply) Wrap(spacing: 8, children: [
          ChoiceChip(label: const Text('Ask a question'), selected: _mode == 'comment',
            onSelected: (_) => setState(() { _mode = 'comment'; _replyTo = null; })),
          ChoiceChip(label: const Text('Request a video'), selected: _mode == 'video_request',
            onSelected: (_) => setState(() { _mode = 'video_request'; _replyTo = null; })),
        ]),
        if (_replyTo != null) Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Row(children: [
            const Expanded(child: Text('Replying to buyer question', style: TextStyle(fontSize: 11, color: Color(0xFFFF6600), fontWeight: FontWeight.w700))),
            TextButton(onPressed: () => setState(() => _replyTo = null), child: const Text('Cancel')),
          ]),
        ),
        TextField(controller: _message, minLines: 2, maxLines: 4, maxLength: 2000,
          decoration: InputDecoration(
            hintText: _replyTo != null ? 'Write your response to the buyer...' :
              (_mode == 'video_request' ? 'Tell the seller what you want to see in the video...' : 'Ask the seller about this product...'),
            border: const OutlineInputBorder(), isDense: true)),
        if (_canReply) ...[
          const SizedBox(height: 8),
          TextField(controller: _video, keyboardType: TextInputType.url,
            decoration: const InputDecoration(labelText: 'Product video link (optional)',
              hintText: 'https://...', prefixIcon: Icon(Icons.video_library_outlined), border: OutlineInputBorder(), isDense: true)),
          const SizedBox(height: 6),
          const Text('Add a YouTube, Filemoon or other HTTPS video link. Supported providers may play here; other links can be opened externally.',
            style: TextStyle(fontSize: 10, color: Colors.black54)),
        ],
        const SizedBox(height: 10),
        SizedBox(width: double.infinity, child: FilledButton.icon(
          onPressed: _sending ? null : _send,
          icon: _sending ? const SizedBox(width: 16,height: 16,child: CircularProgressIndicator(strokeWidth: 2,color: Colors.white)) : const Icon(Icons.send,size:16),
          label: Text(_replyTo != null ? 'Send seller reply' : _mode == 'video_request' ? 'Request video' : 'Post question'),
          style: FilledButton.styleFrom(backgroundColor: const Color(0xFFFF6600)))),
        ],
        if (_canReply && _replyTo == null) const Text('Select “Reply to buyer” on a question below to respond with details or a video link.',
          style: TextStyle(fontSize: 11, color: Colors.black54)),
        const Divider(height: 26),
        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          const Text('Community discussion', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
          Text('${roots.length} posts', style: const TextStyle(fontSize: 10, color: Colors.grey)),
        ]),
        if (_loading) const Padding(padding: EdgeInsets.all(14), child: Center(child: CircularProgressIndicator()))
        else if (roots.isEmpty) const Padding(padding: EdgeInsets.symmetric(vertical: 14),
          child: Text('No questions yet. Be the first to ask the seller for more information or a product video.',
            style: TextStyle(fontSize: 11, color: Colors.black54)))
        else ...roots.map((root) {
          final replies = _comments.where((c) => c['parent_id'] == root['id']).toList();
          final isRequest = root['message_type'] == 'video_request';
          return Container(
            margin: const EdgeInsets.only(top: 9),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: const Color(0xFFF8F7F5), borderRadius: BorderRadius.circular(12)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(child: Text((root['author_name'] ?? 'Dias member').toString(),
                  style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800))),
                if (isRequest) const Chip(label: Text('Video requested', style: TextStyle(fontSize: 9)),
                  visualDensity: VisualDensity.compact, padding: EdgeInsets.zero),
              ]),
              Text((root['message'] ?? '').toString(), style: const TextStyle(fontSize: 12, height: 1.4)),
              if (_canReply) Align(alignment: Alignment.centerRight, child: TextButton.icon(
                onPressed: () => setState(() { _replyTo = root['id'].toString(); _message.clear(); _video.clear(); }),
                icon: const Icon(Icons.reply, size: 14), label: const Text('Reply to buyer', style: TextStyle(fontSize: 10)))),
              ...replies.map((reply) => Container(
                margin: const EdgeInsets.only(top: 8, left: 10),
                padding: const EdgeInsets.all(9),
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: const Color(0xFFFFD9C2))),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: const [
                    Icon(Icons.storefront, size: 14, color: Color(0xFFFF6600)),
                    SizedBox(width: 5),
                    Text('Seller response', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: Color(0xFFFF6600))),
                  ]),
                  const SizedBox(height: 4),
                  Text((reply['message'] ?? '').toString(), style: const TextStyle(fontSize: 12, height: 1.4)),
                  if ((reply['video_url'] ?? '').toString().isNotEmpty)
                    Padding(padding: const EdgeInsets.only(top: 8),
                      child: InlineProductVideo(url: reply['video_url'].toString())),
                ]),
              )),
            ]),
          );
        }),
      ]),
    );
  }
}

class InlineProductVideo extends StatefulWidget {
  const InlineProductVideo({super.key, required this.url});
  final String url;
  @override
  State<InlineProductVideo> createState() => _InlineProductVideoState();
}

class _InlineProductVideoState extends State<InlineProductVideo> {
  WebViewController? _controller;
  bool _supported = false;
  bool _failed = false;

  @override
  void initState() { super.initState(); _prepare(); }

  String? _embedUrl() {
    final uri = Uri.tryParse(widget.url);
    if (uri == null || uri.scheme != 'https') return null;
    final host = uri.host.toLowerCase();
    if (host == 'youtu.be') {
      final id = uri.pathSegments.isEmpty ? '' : uri.pathSegments.first;
      return id.isEmpty ? null : 'https://www.youtube-nocookie.com/embed/$id';
    }
    if (host.contains('youtube.com')) {
      final id = uri.queryParameters['v'] ?? (uri.pathSegments.length > 1 && uri.pathSegments.first == 'embed' ? uri.pathSegments[1] : '');
      return id.isEmpty ? null : 'https://www.youtube-nocookie.com/embed/$id';
    }
    if (host.contains('filemoon')) {
      final path = uri.path.replaceFirst('/d/', '/e/');
      return Uri.https(uri.host, path).toString();
    }
    return null;
  }

  Future<void> _prepare() async {
    final embed = _embedUrl();
    if (embed == null) return;
    final uri = Uri.parse(embed);
    final html = '<!doctype html><html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0;background:#000"><iframe src="${htmlEscape(embed)}" style="width:100%;height:100%;border:0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></body></html>';
    final controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(NavigationDelegate(
        onWebResourceError: (_) { if (mounted) setState(() => _failed = true); },
      ))
      ..loadHtmlString(html, baseUrl: uri.origin);
    if (mounted) setState(() { _controller = controller; _supported = true; });
  }

  String htmlEscape(String value) => const HtmlEscape().convert(value);

  @override
  Widget build(BuildContext context) {
    if (!_supported || _failed || _controller == null) {
      return OutlinedButton.icon(
        onPressed: () async {
          final uri = Uri.tryParse(widget.url);
          if (uri != null && uri.scheme == 'https') {
            await launchUrl(uri, mode: LaunchMode.externalApplication);
          }
        },
        icon: const Icon(Icons.play_circle_outline, size: 17),
        label: Text(_failed ? 'Open video externally' : 'Play product video'),
      );
    }
    return ClipRRect(
      borderRadius: BorderRadius.circular(10),
      child: SizedBox(height: 205, child: WebViewWidget(controller: _controller!)),
    );
  }
}
