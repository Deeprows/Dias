import 'package:flutter/material.dart';
import 'i18n.dart';
import 'image_upload.dart';
import 'dias_api.dart';

const Color kBrandOrange = Color(0xFFFF6600);
const Color kNavy = Color(0xFF0F172A);

String formatNaira(num v) {
  final s = v.round().toString();
  final withCommas = s.replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (m) => ',');
  return '₦$withCommas';
}

// ---------------------------------------------------------------------------
// MY SALES & ESCROW ANALYTICS DASHBOARD
// ---------------------------------------------------------------------------
class SalesAnalyticsCard extends StatefulWidget {
  final String traderName;
  final bool isLoggedIn;
  const SalesAnalyticsCard({super.key, this.traderName = 'Dias seller', this.isLoggedIn = false});

  @override
  State<SalesAnalyticsCard> createState() => _SalesAnalyticsCardState();
}

class _SalesAnalyticsCardState extends State<SalesAnalyticsCard> {
  Map<String, dynamic>? _data;
  bool _loading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    if (widget.isLoggedIn) _load();
  }

  @override
  void didUpdateWidget(covariant SalesAnalyticsCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.isLoggedIn && !oldWidget.isLoggedIn) _load();
    if (!widget.isLoggedIn && oldWidget.isLoggedIn) {
      setState(() { _data = null; _loading = false; _error = null; });
    }
  }

  Future<void> _load() async {
    if (!widget.isLoggedIn) return;
    setState(() { _loading = true; _error = null; });
    try {
      final result = await DiasApi.fetchSellerAnalytics();
      if (mounted) setState(() => _data = result);
    } catch (error) {
      if (mounted) setState(() => _error = error is DiasApiException ? error.message : 'Seller activity could not be loaded.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String _money(dynamic minor) {
    final value = ((minor as num?) ?? 0).round() ~/ 100;
    final raw = value.toString();
    final formatted = raw.replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (match) => ',');
    return '₦$formatted';
  }

  Widget _metric(String label, String value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.all(11),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: Colors.grey.shade200)),
      child: Row(
        children: [
          Icon(icon, color: color, size: 17),
          const SizedBox(width: 8),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(value, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 14)),
            Text(label, style: const TextStyle(color: Colors.grey, fontSize: 10)),
          ])),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final listings = _data?['listings'] is Map ? Map<String, dynamic>.from(_data!['listings'] as Map) : <String, dynamic>{};
    final orders = _data?['orders'] is Map ? Map<String, dynamic>.from(_data!['orders'] as Map) : <String, dynamic>{};
    final top = List<Map<String, dynamic>>.from(_data?['topListings'] as List? ?? []);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          padding: const EdgeInsets.all(15),
          decoration: BoxDecoration(
            gradient: const LinearGradient(colors: [Color(0xFF0F172A), Color(0xFF1E293B)]),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.insights, color: kBrandOrange, size: 20),
                  const SizedBox(width: 8),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Text('Seller Activity', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 13)),
                    Text(widget.traderName, style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 10)),
                  ])),
                  IconButton(
                    tooltip: 'Refresh activity',
                    onPressed: _loading || !widget.isLoggedIn ? null : _load,
                    icon: const Icon(Icons.refresh, color: Colors.white, size: 19),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              if (!widget.isLoggedIn)
                const Text('Sign in to view your real listing and order activity.', style: TextStyle(color: Color(0xFFCBD5E1), fontSize: 11))
              else if (_loading && _data == null)
                const Center(child: Padding(padding: EdgeInsets.all(12), child: CircularProgressIndicator(color: kBrandOrange)))
              else if (_error != null)
                Text(_error!, style: const TextStyle(color: Color(0xFFFCA5A5), fontSize: 11))
              else ...[
                Row(children: [
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Text('Confirmed payments to Dias', style: TextStyle(color: Color(0xFFCBD5E1), fontSize: 10)),
                    Text(_money(_data?['revenueMinor']), style: const TextStyle(color: kBrandOrange, fontSize: 19, fontWeight: FontWeight.w900)),
                    const Text('Plans and promotions only', style: TextStyle(color: Color(0xFF94A3B8), fontSize: 9)),
                  ])),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Text('Listing views', style: TextStyle(color: Color(0xFFCBD5E1), fontSize: 10)),
                    Text('${listings['views'] ?? 0}', style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w900)),
                    const Text('Unique visitor/day counts', style: TextStyle(color: Color(0xFF94A3B8), fontSize: 9)),
                  ])),
                ]),
              ],
            ],
          ),
        ),
        const SizedBox(height: 9),
        if (widget.isLoggedIn && _data != null) ...[
          Row(children: [
            Expanded(child: _metric('Order requests', '${orders['total'] ?? 0}', Icons.shopping_bag_outlined, kBrandOrange)),
            const SizedBox(width: 8),
            Expanded(child: _metric('Completed', '${orders['completed'] ?? 0}', Icons.check_circle_outline, Colors.green)),
          ]),
          const SizedBox(height: 8),
          Row(children: [
            Expanded(child: _metric('Live listings', '${listings['active'] ?? 0}', Icons.storefront_outlined, Colors.blue)),
            const SizedBox(width: 8),
            Expanded(child: _metric('Pending review', '${listings['pending'] ?? 0}', Icons.hourglass_empty, Colors.amber)),
          ]),
          const SizedBox(height: 8),
          Row(children: [
            Expanded(child: _metric('Marked sold', '${listings['sold'] ?? 0}', Icons.sell_outlined, Colors.teal)),
            const SizedBox(width: 8),
            Expanded(child: _metric('Total listings', '${listings['total'] ?? 0}', Icons.inventory_2_outlined, Colors.blueGrey)),
          ]),
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.all(13),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: Colors.grey.shade200)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('Most viewed listings', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
              const SizedBox(height: 8),
              if (top.isEmpty) const Text('Your listing views will appear here as buyers visit your adverts.', style: TextStyle(color: Colors.grey, fontSize: 10))
              else ...top.map((item) => Padding(
                padding: const EdgeInsets.symmetric(vertical: 5),
                child: Row(children: [
                  Expanded(child: Text((item['title'] ?? 'Listing').toString(), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11))),
                  Text('${item['view_count'] ?? 0} views', style: const TextStyle(fontSize: 10, color: Colors.grey, fontWeight: FontWeight.bold)),
                ]),
              )),
            ]),
          ),
          const Padding(
            padding: EdgeInsets.only(top: 8),
            child: Text('Order requests are not proof of payment. Dias does not hold escrow funds or collect purchase payments through this dashboard.', style: TextStyle(color: Colors.grey, fontSize: 10)),
          ),
        ],
      ],
    );
  }
}

class AdminEntryCard extends StatelessWidget {
  final int pendingCount;
  final VoidCallback onTap;
  const AdminEntryCard({super.key, required this.pendingCount, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: kNavy, borderRadius: BorderRadius.circular(16)),
        child: Row(
          children: [
            Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(color: kBrandOrange, borderRadius: BorderRadius.circular(12)),
                  child: const Icon(Icons.shield_outlined, color: Colors.white, size: 20),
                ),
                if (pendingCount > 0)
                  Positioned(
                    top: -4,
                    right: -4,
                    child: Container(
                      width: 18,
                      height: 18,
                      alignment: Alignment.center,
                      decoration: const BoxDecoration(color: Colors.red, shape: BoxShape.circle),
                      child: Text('$pendingCount', style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                    ),
                  ),
              ],
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Admin Moderation Dashboard',
                      style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 12)),
                  Text('$pendingCount pending ads awaiting review',
                      style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 10)),
                ],
              ),
            ),
            const Text('Open →', style: TextStyle(color: kBrandOrange, fontWeight: FontWeight.bold, fontSize: 12)),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// MY LISTINGS MANAGER (pause / mark sold / boost / delete)
// ---------------------------------------------------------------------------
class MyListingsCard extends StatelessWidget {
  final List<Map<String, dynamic>> listings;
  final int boostsRemaining;
  final void Function(Map<String, dynamic>) onTogglePause;
  final void Function(Map<String, dynamic>) onMarkSold;
  final void Function(Map<String, dynamic>) onDelete;
  final void Function(Map<String, dynamic>) onBoost;
  final VoidCallback onPostAd;

  const MyListingsCard({
    super.key,
    required this.listings,
    required this.boostsRemaining,
    required this.onTogglePause,
    required this.onMarkSold,
    required this.onDelete,
    required this.onBoost,
    required this.onPostAd,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.inventory_2_outlined, color: kBrandOrange, size: 18),
              const SizedBox(width: 6),
              const Expanded(
                child: Text('My Listings', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              ),
              TextButton.icon(
                style: TextButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 8), minimumSize: const Size(0, 28)),
                onPressed: onPostAd,
                icon: const Icon(Icons.add, size: 16, color: kBrandOrange),
                label: const Text('New ad', style: TextStyle(color: kBrandOrange, fontSize: 11, fontWeight: FontWeight.bold)),
              ),
            ],
          ),
          const Divider(height: 14),
          if (listings.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 10),
              child: Text('You have not posted any ads yet. Tap SELL to post your first ad with photos.',
                  style: TextStyle(color: Colors.grey, fontSize: 11)),
            )
          else
            ...listings.map((item) {
              final status = (item['status'] as String?) ?? 'approved';
              final promoted = item['isPromoted'] == true;
              Color statusColor = const Color(0xFF059669);
              String statusLabel = 'Active';
              if (status == 'paused') {
                statusColor = Colors.amber.shade800;
                statusLabel = 'Paused';
              } else if (status == 'sold') {
                statusColor = Colors.grey;
                statusLabel = 'Sold';
              } else if (status == 'pending') {
                statusColor = Colors.blue;
                statusLabel = 'In review';
              }
              return Container(
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: const Color(0xFFF8FAFC),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.grey.shade200),
                ),
                child: Column(
                  children: [
                    Row(
                      children: [
                        ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: appImage(
                            item['imageUrl'] as String,
                            width: 54,
                            height: 54,
                            fit: BoxFit.cover,
                            errorBuilder: (_, __, ___) => Container(
                              width: 54,
                              height: 54,
                              color: Colors.grey.shade200,
                              child: const Icon(Icons.image, color: Colors.grey),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(item['title'] as String,
                                  maxLines: 1, overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                              Text(item['price'] as String,
                                  style: const TextStyle(color: kBrandOrange, fontWeight: FontWeight.w900, fontSize: 12)),
                              Row(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                    decoration: BoxDecoration(
                                      color: statusColor.withOpacity(0.12),
                                      borderRadius: BorderRadius.circular(6),
                                    ),
                                    child: Text(statusLabel,
                                        style: TextStyle(color: statusColor, fontSize: 9, fontWeight: FontWeight.bold)),
                                  ),
                                  if (promoted) ...[
                                    const SizedBox(width: 4),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1.5),
                                      decoration: BoxDecoration(
                                        color: kBrandOrange.withOpacity(0.12),
                                        borderRadius: BorderRadius.circular(6),
                                      ),
                                      child: const Text('🔥 Boosted',
                                          style: TextStyle(color: kBrandOrange, fontSize: 9, fontWeight: FontWeight.bold)),
                                    ),
                                  ],
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      children: [
                        if (status != 'sold' && !promoted)
                          _action('Boost ($boostsRemaining)', Icons.rocket_launch_outlined, kBrandOrange, () => onBoost(item)),
                        if (status == 'approved' || status == 'paused')
                          _action(status == 'paused' ? 'Resume' : 'Pause',
                              status == 'paused' ? Icons.play_arrow : Icons.pause, Colors.blueGrey, () => onTogglePause(item)),
                        if (status != 'sold')
                          _action('Mark sold', Icons.check_circle_outline, const Color(0xFF059669), () => onMarkSold(item)),
                        _action('Delete', Icons.delete_outline, Colors.red, () => onDelete(item)),
                      ],
                    ),
                  ],
                ),
              );
            }),
        ],
      ),
    );
  }

  Widget _action(String label, IconData icon, Color color, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(
          border: Border.all(color: color.withOpacity(0.5)),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 13, color: color),
            const SizedBox(width: 3),
            Text(label, style: TextStyle(color: color, fontSize: 10, fontWeight: FontWeight.bold)),
          ],
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// PAN-AFRICAN LANGUAGE SETTINGS
// ---------------------------------------------------------------------------
class LanguageSettingsCard extends StatelessWidget {
  final String currentLang;
  final ValueChanged<String> onChanged;
  const LanguageSettingsCard({super.key, required this.currentLang, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.language, color: kBrandOrange, size: 18),
              const SizedBox(width: 8),
              Expanded(
                child: Text(AppStrings.of(currentLang, 'langTitle'),
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
              ),
            ],
          ),
          const Divider(height: 16),
          Text(AppStrings.of(currentLang, 'langSub'), style: const TextStyle(color: Colors.black54, fontSize: 11)),
          const SizedBox(height: 10),
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 8,
            crossAxisSpacing: 8,
            childAspectRatio: 3.3,
            children: kSupportedLanguages.map((l) {
              final selected = l.code == currentLang;
              return InkWell(
                onTap: () => onChanged(l.code),
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10),
                  decoration: BoxDecoration(
                    color: selected ? Colors.orange.shade50 : const Color(0xFFF8FAFC),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: selected ? kBrandOrange : Colors.grey.shade300, width: selected ? 1.5 : 1),
                  ),
                  child: Row(
                    children: [
                      Text(l.flag, style: const TextStyle(fontSize: 16)),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(l.label,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                                fontWeight: FontWeight.bold,
                                fontSize: 12,
                                color: selected ? kBrandOrange : Colors.black87)),
                      ),
                      if (selected) const Icon(Icons.check_circle_outline, color: kBrandOrange, size: 16),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// SELLER RETENTION ALERTS
// ---------------------------------------------------------------------------
class RetentionAlertsCard extends StatelessWidget {
  final bool enabled;
  final ValueChanged<bool> onChanged;
  const RetentionAlertsCard({super.key, required this.enabled, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: const [
              Icon(Icons.notifications_none, color: kBrandOrange, size: 18),
              SizedBox(width: 8),
              Text('Seller Retention Alerts', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
            ],
          ),
          const Divider(height: 16),
          Row(
            children: [
              const Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Alert on new ads from interacted sellers',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                    SizedBox(height: 2),
                    Text('Get in-app bell notifications when favorite or previously contacted sellers post new products.',
                        style: TextStyle(color: Colors.black54, fontSize: 10.5)),
                  ],
                ),
              ),
              Switch(
                value: enabled,
                activeColor: Colors.white,
                activeTrackColor: kBrandOrange,
                onChanged: onChanged,
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// CLOUDFLARE SECURED ACCOUNT
// ---------------------------------------------------------------------------
class SecureAccountCard extends StatelessWidget {
  final bool isLoggedIn;
  final String? userName;
  final VoidCallback onTap;
  const SecureAccountCard({super.key, required this.isLoggedIn, this.userName, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('CloudFlare Secured Account', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                const SizedBox(height: 2),
                Text(
                  isLoggedIn ? 'Signed in as ${userName ?? 'Diaspora member'}' : 'Register or login with Gmail & ID documents',
                  style: const TextStyle(color: Colors.black54, fontSize: 11),
                ),
              ],
            ),
          ),
          const SizedBox(width: 8),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: kBrandOrange,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            onPressed: onTap,
            child: Text(isLoggedIn ? 'Manage' : 'Register /\nLogin',
                textAlign: TextAlign.center, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// SIMULATED PUSH NOTIFICATION SYSTEM
// ---------------------------------------------------------------------------
class PushSimulatorCard extends StatelessWidget {
  final VoidCallback onPriceDrop;
  final VoidCallback onNewMessage;
  const PushSimulatorCard({super.key, required this.onPriceDrop, required this.onNewMessage});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: kNavy, borderRadius: BorderRadius.circular(16)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: const [
              Icon(Icons.notifications_active, color: Color(0xFFFDE047), size: 18),
              SizedBox(width: 8),
              Expanded(
                child: Text('Simulated Push Notification System',
                    style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 13)),
              ),
            ],
          ),
          const SizedBox(height: 6),
          const Text('Test live push notification toast overlays for price drops and messages:',
              style: TextStyle(color: Color(0xFFCBD5E1), fontSize: 11)),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: kBrandOrange,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: onPriceDrop,
                  child: const Text('Test Price Drop', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.amber.shade600,
                    foregroundColor: Colors.black,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  ),
                  onPressed: onNewMessage,
                  child: const Text('Test New Message', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// IDENTIFICATION, SECURED ADDRESS & GPS TRACKER
// ---------------------------------------------------------------------------
class IdentityCard extends StatelessWidget {
  final Map<String, String> profile;
  final Future<void> Function(Map<String, String>) onSave;
  const IdentityCard({super.key, required this.profile, required this.onSave});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Column(
        children: [
          _row('Account name', profile['name'] ?? ''),
          const Divider(height: 1),
          _row('Phone / WhatsApp', profile['phone'] ?? ''),
          const Divider(height: 1),
          _row('Address', profile['address'] ?? ''),
          const Divider(height: 1),
          InkWell(
            onTap: () => _openEditor(context),
            borderRadius: const BorderRadius.vertical(bottom: Radius.circular(16)),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: const [
                  Text('Edit account details',
                      style: TextStyle(color: kBrandOrange, fontWeight: FontWeight.bold, fontSize: 12)),
                  Text('→', style: TextStyle(color: kBrandOrange, fontWeight: FontWeight.bold)),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _row(String label, String value) {
    return Padding(
      padding: const EdgeInsets.all(14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 110,
            child: Text(label, style: const TextStyle(color: Colors.black54, fontSize: 12, fontWeight: FontWeight.w500)),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              value.isEmpty ? 'Not provided' : value,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.right,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Colors.black87),
            ),
          ),
        ],
      ),
    );
  }

  void _openEditor(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => _IdentityEditor(profile: profile, onSave: onSave),
    );
  }
}

class _IdentityEditor extends StatefulWidget {
  final Map<String, String> profile;
  final Future<void> Function(Map<String, String>) onSave;
  const _IdentityEditor({required this.profile, required this.onSave});

  @override
  State<_IdentityEditor> createState() => _IdentityEditorState();
}

class _IdentityEditorState extends State<_IdentityEditor> {
  late final TextEditingController _name;
  late final TextEditingController _phone;
  late final TextEditingController _address;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _name = TextEditingController(text: widget.profile['name']);
    _phone = TextEditingController(text: widget.profile['phone']);
    _address = TextEditingController(text: widget.profile['address']);
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _address.dispose();
    super.dispose();
  }

  InputDecoration _dec(String label) => InputDecoration(
    labelText: label,
    isDense: true,
    filled: true,
    fillColor: const Color(0xFFF8FAFC),
    border: OutlineInputBorder(borderRadius: BorderRadius.circular(10)),
  );

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              children: [
                const Expanded(
                  child: Text('Edit account details', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                ),
                IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(context)),
              ],
            ),
            const SizedBox(height: 8),
            TextField(controller: _name, textCapitalization: TextCapitalization.words, decoration: _dec('Full name')),
            const SizedBox(height: 10),
            TextField(controller: _phone, keyboardType: TextInputType.phone, decoration: _dec('Phone / WhatsApp')),
            const SizedBox(height: 10),
            TextField(controller: _address, maxLines: 2, decoration: _dec('Address')),
            const SizedBox(height: 14),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: kBrandOrange,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                ),
                onPressed: _saving ? null : () async {
                  setState(() => _saving = true);
                  final updated = Map<String, String>.from(widget.profile)
                    ..['name'] = _name.text.trim()
                    ..['phone'] = _phone.text.trim()
                    ..['address'] = _address.text.trim();
                  try {
                    await widget.onSave(updated);
                    if (mounted) Navigator.pop(context);
                  } catch (error) {
                    if (mounted) ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text(error is DiasApiException ? error.message : 'Profile could not be saved.')),
                    );
                  } finally {
                    if (mounted) setState(() => _saving = false);
                  }
                },
                child: _saving
                    ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : const Text('Save profile', style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
