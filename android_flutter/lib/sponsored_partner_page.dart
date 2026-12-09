import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

class SponsoredPartnerPage extends StatelessWidget {
  final Map<String, dynamic> partner;

  const SponsoredPartnerPage({super.key, required this.partner});

  @override
  Widget build(BuildContext context) {
    final name = (partner['partnerName'] ?? 'Dias partner').toString();
    final title = (partner['title'] ?? name).toString();
    final tagline = (partner['tagline'] ?? '').toString();
    final summary = (partner['summary'] ?? '').toString();
    final description = (partner['description'] ?? '').toString();
    final services = List<String>.from(partner['services'] as List? ?? []);
    final coverage = List<String>.from(partner['coverage'] as List? ?? []);
    final website = (partner['websiteUrl'] ?? '').toString().trim();
    final contact = (partner['contactUrl'] ?? '').toString().trim();

    return Scaffold(
      backgroundColor: const Color(0xFFF7F5F1),
      appBar: AppBar(
        title: const Text('Sponsored partner', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900)),
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF20242B),
        elevation: 0,
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 28),
        children: [
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [Color(0xFF0F172A), Color(0xFF1E293B)], begin: Alignment.topLeft, end: Alignment.bottomRight),
              borderRadius: BorderRadius.circular(22),
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
                decoration: BoxDecoration(color: Colors.amber.withOpacity(.16), borderRadius: BorderRadius.circular(7)),
                child: const Text('SPONSORED PARTNER', style: TextStyle(color: Colors.amber, fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: .6)),
              ),
              const SizedBox(height: 18),
              Text(name, style: const TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w700)),
              const SizedBox(height: 7),
              Text(title, style: const TextStyle(color: Colors.white, fontSize: 22, height: 1.2, fontWeight: FontWeight.w900)),
              if (tagline.isNotEmpty) ...[
                const SizedBox(height: 10),
                Text(tagline, style: const TextStyle(color: Colors.white70, fontSize: 12, height: 1.4)),
              ],
            ]),
          ),
          if (summary.isNotEmpty) ...[
            const SizedBox(height: 18),
            Text(summary, style: const TextStyle(fontSize: 16, height: 1.45, fontWeight: FontWeight.w800, color: Color(0xFF20242B))),
          ],
          if (description.isNotEmpty) ...[
            const SizedBox(height: 10),
            _section('About this partner', description),
          ],
          if (services.isNotEmpty) ...[
            const SizedBox(height: 18),
            const Text('Services', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
            const SizedBox(height: 9),
            ...services.map((item) => _bullet(item)),
          ],
          if (coverage.isNotEmpty) ...[
            const SizedBox(height: 18),
            const Text('Service coverage', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
            const SizedBox(height: 9),
            Wrap(spacing: 8, runSpacing: 8, children: coverage.map((item) => Chip(
              label: Text(item, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
              backgroundColor: Colors.white,
              side: const BorderSide(color: Color(0xFFE7E1D9)),
              visualDensity: VisualDensity.compact,
            )).toList()),
          ],
          const SizedBox(height: 22),
          if (website.isNotEmpty || contact.isNotEmpty)
            ElevatedButton.icon(
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFF6600), foregroundColor: Colors.white, minimumSize: const Size.fromHeight(50), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13))),
              onPressed: () async {
                final value = contact.isNotEmpty ? contact : website;
                final uri = Uri.tryParse(value);
                if (uri == null || !await launchUrl(uri, mode: LaunchMode.externalApplication)) {
                  if (context.mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('The partner contact link is not available.')));
                }
              },
              icon: const Icon(Icons.open_in_new),
              label: Text((partner['callToAction'] ?? 'Visit partner').toString(), style: const TextStyle(fontWeight: FontWeight.w900)),
            )
          else
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(13), border: Border.all(color: const Color(0xFFE7E1D9))),
              child: const Text('Partner contact details will be published here when available.', style: TextStyle(fontSize: 12, color: Color(0xFF68717B), height: 1.4)),
            ),
        ],
      ),
    );
  }

  Widget _section(String title, String body) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
    Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
    const SizedBox(height: 8),
    Text(body, style: const TextStyle(fontSize: 13, height: 1.55, color: Color(0xFF535B65))),
  ]);

  Widget _bullet(String value) => Padding(
    padding: const EdgeInsets.only(bottom: 9),
    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Icon(Icons.check_circle, color: Color(0xFF159B72), size: 17),
      const SizedBox(width: 9),
      Expanded(child: Text(value, style: const TextStyle(fontSize: 13, height: 1.4, color: Color(0xFF424A53)))),
    ]),
  );
}
