import 'package:flutter/material.dart';
import 'image_upload.dart';
import 'profile_widgets.dart' show kBrandOrange, kNavy;

// ---------------------------------------------------------------------------
// PROMOTED ADVERTISERS (VIP TOP) CAROUSEL
// ---------------------------------------------------------------------------
class PromotedAdvertisersSection extends StatelessWidget {
  final List<Map<String, dynamic>> products;
  final void Function(Map<String, dynamic>) onOpenProduct;

  const PromotedAdvertisersSection({super.key, required this.products, required this.onOpenProduct});

  List<_Advertiser> _collect() {
    final Map<String, _Advertiser> map = {};
    for (final p in products) {
      if (p['isPromoted'] != true) continue;
      if (p['status'] != 'approved') continue;
      final seller = (p['seller'] as String?) ?? 'Verified Seller';
      final cat = (p['category'] as String?) ?? 'top-seller';
      final existing = map[seller];
      if (existing == null) {
        map[seller] = _Advertiser(seller, p, cat);
      } else {
        existing.count += 1;
      }
    }
    return map.values.toList();
  }

  static String categoryLabel(String id) {
    switch (id) {
      case 'vehicles':
        return 'Vehicles';
      case 'fashion':
        return 'Fashion';
      case 'phones':
        return 'Phones';
      case 'electronics':
        return 'Electronics';
      case 'home':
        return 'Home';
      case 'property':
        return 'Property';
      case 'services':
        return 'Services';
      case 'repair':
        return 'Repair';
      case 'agriculture':
        return 'Food & Agric';
      default:
        return 'Top Seller';
    }
  }

  @override
  Widget build(BuildContext context) {
    final advertisers = _collect();
    if (advertisers.isEmpty) return const SizedBox.shrink();

    return Container(
      margin: const EdgeInsets.fromLTRB(12, 10, 12, 6),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [Colors.amber.shade50, Colors.orange.shade50, Colors.amber.shade50],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.amber.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(colors: [kBrandOrange, Color(0xFFF59E0B)]),
                  borderRadius: BorderRadius.circular(9),
                ),
                child: const Icon(Icons.workspace_premium, color: Colors.white, size: 16),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Flexible(
                          child: Text('Promoted Advertisers',
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13)),
                        ),
                        const SizedBox(width: 6),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(colors: [Color(0xFFF59E0B), kBrandOrange]),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Text('VIP TOP',
                              style: TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w900)),
                        ),
                      ],
                    ),
                    const Text('Verified profiles with active front-page promotional ads',
                        style: TextStyle(color: Colors.black54, fontSize: 10)),
                  ],
                ),
              ),
              const SizedBox(width: 6),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(color: Colors.orange.shade100, borderRadius: BorderRadius.circular(12)),
                child: Text('${advertisers.length}\nFeatured',
                    textAlign: TextAlign.center,
                    style: const TextStyle(color: kBrandOrange, fontSize: 10, fontWeight: FontWeight.w800)),
              ),
            ],
          ),
          const SizedBox(height: 10),
          SizedBox(
            height: 156,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: advertisers.length,
              separatorBuilder: (_, __) => const SizedBox(width: 10),
              itemBuilder: (context, index) {
                final a = advertisers[index];
                return GestureDetector(
                  onTap: () => onOpenProduct(a.topProduct),
                  child: Container(
                    width: 132,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: Colors.amber.shade200),
                    ),
                    child: Column(
                      children: [
                        Stack(
                          clipBehavior: Clip.none,
                          children: [
                            Container(
                              padding: const EdgeInsets.all(2),
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(color: Colors.amber.shade500, width: 2),
                              ),
                              child: CircleAvatar(
                                radius: 20,
                                backgroundColor: Colors.grey.shade200,
                                backgroundImage: appImageProvider(a.topProduct['imageUrl'] as String),
                                onBackgroundImageError: (_, __) {},
                              ),
                            ),
                            Positioned(
                              right: -2,
                              bottom: -2,
                              child: Container(
                                padding: const EdgeInsets.all(2),
                                decoration: BoxDecoration(
                                  color: Colors.amber.shade600,
                                  shape: BoxShape.circle,
                                  border: Border.all(color: Colors.white, width: 1.5),
                                ),
                                child: const Icon(Icons.workspace_premium, size: 9, color: Colors.white),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 6),
                        Text(a.seller,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 11)),
                        const SizedBox(height: 2),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: const [
                            Text('★ 4.9', style: TextStyle(color: Color(0xFFF59E0B), fontWeight: FontWeight.bold, fontSize: 10)),
                            SizedBox(width: 4),
                            Text('•', style: TextStyle(color: Colors.grey, fontSize: 10)),
                            SizedBox(width: 4),
                            Text('🌍', style: TextStyle(fontSize: 10)),
                          ],
                        ),
                        const SizedBox(height: 3),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                          decoration: BoxDecoration(color: Colors.amber.shade100, borderRadius: BorderRadius.circular(6)),
                          child: Text(categoryLabel(a.firstCategory),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(color: Colors.amber.shade900, fontSize: 9, fontWeight: FontWeight.bold)),
                        ),
                        const Spacer(),
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.symmetric(vertical: 5),
                          decoration: BoxDecoration(color: kBrandOrange, borderRadius: BorderRadius.circular(8)),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: const [
                              Text('View Ad', style: TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.bold)),
                              Icon(Icons.chevron_right, size: 13, color: Colors.white),
                            ],
                          ),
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
  }
}

class _Advertiser {
  final String seller;
  final Map<String, dynamic> topProduct;
  final String firstCategory;
  int count = 1;
  _Advertiser(this.seller, this.topProduct, this.firstCategory);
}

// ---------------------------------------------------------------------------
// FRONT PAGE POLICY NOTICE & CATEGORY VIEW NOTICE
// ---------------------------------------------------------------------------
class FrontPageNotice extends StatelessWidget {
  const FrontPageNotice({super.key});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 6),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(color: kNavy, borderRadius: BorderRadius.circular(14)),
      child: Row(
        children: [
          Icon(Icons.auto_awesome, color: Colors.amber.shade400, size: 20),
          const SizedBox(width: 10),
          Expanded(
            child: RichText(
              text: TextSpan(
                style: const TextStyle(color: Color(0xFFE2E8F0), fontSize: 11, height: 1.3),
                children: [
                  TextSpan(
                    text: 'Front Page Showcase',
                    style: TextStyle(color: Colors.amber.shade300, fontWeight: FontWeight.bold),
                  ),
                  const TextSpan(text: ': Reserved exclusively for paid promotions. Free listings reside in their categories below.'),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class CategoryViewNotice extends StatelessWidget {
  final String categoryName;
  final VoidCallback onShowFrontPage;
  const CategoryViewNotice({super.key, required this.categoryName, required this.onShowFrontPage});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(12, 8, 12, 6),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(
        color: Colors.orange.shade50,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.orange.shade200),
      ),
      child: Row(
        children: [
          const Icon(Icons.info_outline, color: kBrandOrange, size: 18),
          const SizedBox(width: 8),
          Expanded(
            child: Text('Showing all community listings in $categoryName (free & promoted).',
                style: const TextStyle(fontSize: 11)),
          ),
          GestureDetector(
            onTap: onShowFrontPage,
            child: const Text('Show Front Page',
                style: TextStyle(color: kBrandOrange, fontWeight: FontWeight.bold, fontSize: 10.5)),
          ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// PUSH NOTIFICATION TOAST (price drop / message)
// ---------------------------------------------------------------------------
class PushToastCard extends StatelessWidget {
  final String title;
  final String body;
  final bool isPriceDrop;
  final bool canViewAd;
  final VoidCallback onView;
  final VoidCallback onDismiss;

  const PushToastCard({
    super.key,
    required this.title,
    required this.body,
    required this.isPriceDrop,
    required this.canViewAd,
    required this.onView,
    required this.onDismiss,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      elevation: 0,
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: kNavy,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: kBrandOrange.withOpacity(0.5)),
          boxShadow: const [BoxShadow(color: Colors.black54, blurRadius: 18, offset: Offset(0, 6))],
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: kBrandOrange.withOpacity(0.18),
                shape: BoxShape.circle,
                border: Border.all(color: kBrandOrange.withOpacity(0.35)),
              ),
              child: Icon(isPriceDrop ? Icons.trending_down : Icons.chat_bubble_outline, color: kBrandOrange, size: 20),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(title,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 12.5)),
                      ),
                      const SizedBox(width: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                        decoration: BoxDecoration(color: const Color(0xFF431407), borderRadius: BorderRadius.circular(4)),
                        child: const Text('PUSH NOTIFICATION',
                            style: TextStyle(color: Color(0xFFFB923C), fontSize: 8, fontWeight: FontWeight.bold)),
                      ),
                    ],
                  ),
                  const SizedBox(height: 3),
                  Text(body, style: const TextStyle(color: Color(0xFFCBD5E1), fontSize: 11, height: 1.3)),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      if (canViewAd)
                        GestureDetector(
                          onTap: onView,
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                            decoration: BoxDecoration(color: kBrandOrange, borderRadius: BorderRadius.circular(10)),
                            child: const Text('View Ad',
                                style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 11)),
                          ),
                        ),
                      if (canViewAd) const SizedBox(width: 8),
                      GestureDetector(
                        onTap: onDismiss,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(color: const Color(0xFF1E293B), borderRadius: BorderRadius.circular(10)),
                          child: const Text('Dismiss',
                              style: TextStyle(color: Color(0xFFCBD5E1), fontWeight: FontWeight.w600, fontSize: 11)),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            GestureDetector(
              onTap: onDismiss,
              child: const Padding(
                padding: EdgeInsets.all(2),
                child: Icon(Icons.close, color: Color(0xFF94A3B8), size: 18),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// NOTIFICATIONS BELL SHEET
// ---------------------------------------------------------------------------
class AppNotification {
  final String id;
  final String title;
  final String message;
  final String time;
  final String type; // order | verification | promo | price | message
  final String? productId;
  bool read;

  AppNotification({
    required this.id,
    required this.title,
    required this.message,
    required this.time,
    required this.type,
    this.productId,
    this.read = false,
  });
}

IconData _notifIcon(String type) {
  switch (type) {
    case 'order':
      return Icons.lock_outline;
    case 'verification':
      return Icons.verified_user_outlined;
    case 'promo':
      return Icons.campaign_outlined;
    case 'price':
      return Icons.trending_down;
    default:
      return Icons.chat_bubble_outline;
  }
}

void showNotificationsSheet(
  BuildContext context, {
  required List<AppNotification> notifications,
  required VoidCallback onMarkAllRead,
  required void Function(AppNotification) onOpen,
}) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
    builder: (ctx) {
      return DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.6,
        minChildSize: 0.35,
        maxChildSize: 0.92,
        builder: (context, controller) {
          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 8, 6),
                child: Row(
                  children: [
                    const Icon(Icons.notifications_active_outlined, color: kBrandOrange),
                    const SizedBox(width: 8),
                    const Expanded(
                      child: Text('Notifications', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                    ),
                    TextButton(
                      onPressed: () {
                        onMarkAllRead();
                        Navigator.pop(ctx);
                      },
                      child: const Text('Mark all read',
                          style: TextStyle(color: kBrandOrange, fontSize: 11.5, fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              ),
              const Divider(height: 1),
              Expanded(
                child: notifications.isEmpty
                    ? const Center(child: Text('No notifications yet', style: TextStyle(color: Colors.grey)))
                    : ListView.separated(
                        controller: controller,
                        itemCount: notifications.length,
                        separatorBuilder: (_, __) => const Divider(height: 1),
                        itemBuilder: (context, i) {
                          final n = notifications[i];
                          return ListTile(
                            tileColor: n.read ? null : Colors.orange.shade50,
                            leading: CircleAvatar(
                              backgroundColor: kBrandOrange.withOpacity(0.12),
                              child: Icon(_notifIcon(n.type), color: kBrandOrange, size: 20),
                            ),
                            title: Text(n.title,
                                style: TextStyle(fontSize: 12.5, fontWeight: n.read ? FontWeight.w600 : FontWeight.bold)),
                            subtitle: Padding(
                              padding: const EdgeInsets.only(top: 2),
                              child: Text('${n.message}\n${n.time}', style: const TextStyle(fontSize: 11)),
                            ),
                            isThreeLine: true,
                            onTap: () {
                              Navigator.pop(ctx);
                              onOpen(n);
                            },
                          );
                        },
                      ),
              ),
            ],
          );
        },
      );
    },
  );
}
