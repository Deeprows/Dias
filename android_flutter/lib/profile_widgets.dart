import 'package:flutter/material.dart';
import 'i18n.dart';
import 'image_upload.dart';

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
  const SalesAnalyticsCard({super.key, this.traderName = 'Diaspora Trader'});

  @override
  State<SalesAnalyticsCard> createState() => _SalesAnalyticsCardState();
}

class _RangeData {
  final String total;
  final String growth;
  final String escrow;
  final List<String> labels;
  final List<double> values;
  const _RangeData(this.total, this.growth, this.escrow, this.labels, this.values);
}

class _SalesAnalyticsCardState extends State<SalesAnalyticsCard> {
  String _range = '6M';

  static const Map<String, _RangeData> _ranges = {
    '6M': _RangeData(
      '₦84,500,000',
      '+24%',
      '₦18,200,000',
      ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'],
      [12500000, 18400000, 24000000, 31200000, 45000000, 58500000],
    ),
    '30D': _RangeData(
      '₦58,500,000',
      '+18%',
      '₦18,200,000',
      ['W1', 'W2', 'W3', 'W4'],
      [9800000, 14200000, 16500000, 18000000],
    ),
    '7D': _RangeData(
      '₦14,200,000',
      '+9%',
      '₦6,400,000',
      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      [1400000, 2100000, 1800000, 2600000, 2200000, 2500000, 1600000],
    ),
  };

  static const List<Map<String, dynamic>> _topCategories = [
    {'name': 'Toyotas / SUVs', 'sales': 34},
    {'name': 'MacBooks / Tech', 'sales': 28},
    {'name': 'Designer Fashion', 'sales': 19},
    {'name': 'Real Estate / Land', 'sales': 8},
  ];

  @override
  Widget build(BuildContext context) {
    final data = _ranges[_range]!;

    return Column(
      children: [
        // Header banner
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              colors: [Color(0xFF0F172A), Color(0xFF1E293B)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(18),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(color: kBrandOrange, borderRadius: BorderRadius.circular(12)),
                    child: const Icon(Icons.trending_up, color: Colors.white, size: 18),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('My Sales & Escrow Analytics',
                            style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 13)),
                        Text('${widget.traderName} Performance Dashboard',
                            style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 10),
                            overflow: TextOverflow.ellipsis),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.all(3),
                decoration: BoxDecoration(
                  color: const Color(0xFF1E293B),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFF334155)),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: _ranges.keys.map((r) {
                    final selected = r == _range;
                    return GestureDetector(
                      onTap: () => setState(() => _range = r),
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                        decoration: BoxDecoration(
                          color: selected ? kBrandOrange : Colors.transparent,
                          borderRadius: BorderRadius.circular(9),
                        ),
                        child: Text(r,
                            style: TextStyle(
                                color: selected ? Colors.white : const Color(0xFF94A3B8),
                                fontSize: 11,
                                fontWeight: FontWeight.bold)),
                      ),
                    );
                  }).toList(),
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: _kpiBox('Total Revenue', data.total, kBrandOrange, trailing: data.growth, trailingColor: const Color(0xFF34D399), trailingIcon: Icons.north_east),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _kpiBox('Pending Escrow Payouts', data.escrow, const Color(0xFFFBBF24), trailing: 'Held', trailingColor: const Color(0xFFFCD34D), trailingIcon: Icons.lock_outline),
                  ),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),

        // Metrics row
        Row(
          children: [
            Expanded(child: _metric(Icons.shopping_bag_outlined, kBrandOrange, '78', 'Completed Orders')),
            const SizedBox(width: 8),
            Expanded(child: _metric(Icons.verified_user_outlined, const Color(0xFF059669), '100%', 'Escrow Success')),
            const SizedBox(width: 8),
            Expanded(child: _metric(Icons.timer_outlined, const Color(0xFFF59E0B), '< 5 mins', 'Avg Response')),
          ],
        ),
        const SizedBox(height: 10),

        // Revenue chart
        Container(
          width: double.infinity,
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
                  const Icon(Icons.bar_chart, color: kBrandOrange, size: 18),
                  const SizedBox(width: 6),
                  const Expanded(
                    child: Text('Revenue & Escrow Growth (NGN)',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: Colors.orange.shade50,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: Colors.orange.shade200),
                    ),
                    child: const Text('Hub Verified',
                        style: TextStyle(color: kBrandOrange, fontSize: 9.5, fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              SizedBox(
                height: 170,
                width: double.infinity,
                child: CustomPaint(
                  painter: _AreaChartPainter(values: data.values, labels: data.labels),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),

        // Top categories
        Container(
          width: double.infinity,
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
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: const [
                  Row(
                    children: [
                      Icon(Icons.shopping_bag_outlined, color: Color(0xFF059669), size: 18),
                      SizedBox(width: 6),
                      Text('Top Categories by Sales Volume',
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 10),
              ..._topCategories.map((c) {
                final sales = c['sales'] as int;
                return Padding(
                  padding: const EdgeInsets.symmetric(vertical: 5),
                  child: Row(
                    children: [
                      SizedBox(
                        width: 104,
                        child: Text(c['name'] as String,
                            style: const TextStyle(fontSize: 10.5, color: Color(0xFF64748B)),
                            overflow: TextOverflow.ellipsis),
                      ),
                      Expanded(
                        child: LayoutBuilder(
                          builder: (context, constraints) {
                            final w = constraints.maxWidth * (sales / 40.0);
                            return Stack(
                              children: [
                                Container(
                                  height: 14,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFF1F5F9),
                                    borderRadius: BorderRadius.circular(7),
                                  ),
                                ),
                                Container(
                                  height: 14,
                                  width: w,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF0A3D2E),
                                    borderRadius: BorderRadius.circular(7),
                                  ),
                                ),
                              ],
                            );
                          },
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text('$sales', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                    ],
                  ),
                );
              }),
              const Align(
                alignment: Alignment.centerRight,
                child: Text('Units Sold', style: TextStyle(fontSize: 9.5, color: Colors.grey)),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _kpiBox(String label, String value, Color valueColor,
      {required String trailing, required Color trailingColor, required IconData trailingIcon}) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.06),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.white.withOpacity(0.12)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 10)),
          const SizedBox(height: 4),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(value, style: TextStyle(color: valueColor, fontSize: 17, fontWeight: FontWeight.w900)),
          ),
          const SizedBox(height: 2),
          Row(
            children: [
              Icon(trailingIcon, size: 11, color: trailingColor),
              const SizedBox(width: 2),
              Text(trailing, style: TextStyle(color: trailingColor, fontSize: 10, fontWeight: FontWeight.bold)),
            ],
          ),
        ],
      ),
    );
  }

  Widget _metric(IconData icon, Color color, String value, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 6),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Column(
        children: [
          Icon(icon, color: color, size: 20),
          const SizedBox(height: 4),
          Text(value, style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 13)),
          const SizedBox(height: 2),
          Text(label, textAlign: TextAlign.center, style: const TextStyle(fontSize: 9.5, color: Colors.grey)),
        ],
      ),
    );
  }
}

class _AreaChartPainter extends CustomPainter {
  final List<double> values;
  final List<String> labels;
  _AreaChartPainter({required this.values, required this.labels});

  void _drawText(Canvas canvas, String text, Offset offset, {bool rightAlign = false, bool center = false}) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 9)),
      textDirection: TextDirection.ltr,
    )..layout();
    double dx = offset.dx;
    if (rightAlign) dx = offset.dx - tp.width;
    if (center) dx = offset.dx - tp.width / 2;
    tp.paint(canvas, Offset(dx, offset.dy - tp.height / 2));
  }

  @override
  void paint(Canvas canvas, Size size) {
    if (values.isEmpty) return;
    const left = 38.0;
    const right = 8.0;
    const top = 8.0;
    const bottom = 20.0;
    final chartW = size.width - left - right;
    final chartH = size.height - top - bottom;

    double maxV = values.reduce((a, b) => a > b ? a : b) * 1.1;
    if (maxV <= 0) maxV = 1;

    final gridPaint = Paint()
      ..color = const Color(0xFFE2E8F0)
      ..strokeWidth = 1;

    for (int i = 0; i <= 4; i++) {
      final y = top + chartH * (i / 4);
      canvas.drawLine(Offset(left, y), Offset(size.width - right, y), gridPaint);
      final v = maxV * (1 - i / 4);
      final label = v >= 10000000 ? '₦${(v / 1000000).toStringAsFixed(0)}M' : '₦${(v / 1000000).toStringAsFixed(1)}M';
      _drawText(canvas, label, Offset(left - 4, y), rightAlign: true);
    }

    final points = <Offset>[];
    for (int i = 0; i < values.length; i++) {
      final x = values.length == 1 ? left + chartW / 2 : left + chartW * (i / (values.length - 1));
      final y = top + chartH * (1 - values[i] / maxV);
      points.add(Offset(x, y));
      _drawText(canvas, labels[i], Offset(x, size.height - 6), center: true);
    }

    // Smooth line path
    final line = Path()..moveTo(points.first.dx, points.first.dy);
    for (int i = 1; i < points.length; i++) {
      final p0 = points[i - 1];
      final p1 = points[i];
      final cx = (p0.dx + p1.dx) / 2;
      line.cubicTo(cx, p0.dy, cx, p1.dy, p1.dx, p1.dy);
    }

    final fill = Path.from(line)
      ..lineTo(points.last.dx, top + chartH)
      ..lineTo(points.first.dx, top + chartH)
      ..close();

    final fillPaint = Paint()
      ..shader = LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [kBrandOrange.withOpacity(0.4), kBrandOrange.withOpacity(0.0)],
      ).createShader(Rect.fromLTWH(left, top, chartW, chartH));
    canvas.drawPath(fill, fillPaint);

    final linePaint = Paint()
      ..color = kBrandOrange
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.5
      ..strokeCap = StrokeCap.round;
    canvas.drawPath(line, linePaint);

    final dotFill = Paint()..color = Colors.white;
    final dotStroke = Paint()
      ..color = kBrandOrange
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2;
    for (final p in points) {
      canvas.drawCircle(p, 3.5, dotFill);
      canvas.drawCircle(p, 3.5, dotStroke);
    }
  }

  @override
  bool shouldRepaint(covariant _AreaChartPainter old) => old.values != values || old.labels != labels;
}

// ---------------------------------------------------------------------------
// ADMIN MODERATION ENTRY CARD
// ---------------------------------------------------------------------------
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
  final ValueChanged<Map<String, String>> onSave;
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
          _row('Valid ID Type', '${profile['idType']} (${profile['idNumber']})'),
          const Divider(height: 1),
          _row('Secured Address', profile['address'] ?? ''),
          const Divider(height: 1),
          _row('GPS Location Tracker', profile['gps'] ?? '', valueColor: const Color(0xFFC2410C)),
          const Divider(height: 1),
          InkWell(
            onTap: () => _openEditor(context),
            borderRadius: const BorderRadius.vertical(bottom: Radius.circular(16)),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: const [
                  Text('Update Identification & Address',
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

  Widget _row(String label, String value, {Color? valueColor}) {
    return Padding(
      padding: const EdgeInsets.all(14),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 100,
            child: Text(label, style: const TextStyle(color: Colors.black54, fontSize: 12, fontWeight: FontWeight.w500)),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              value,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.right,
              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: valueColor ?? Colors.black87),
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
  final ValueChanged<Map<String, String>> onSave;
  const _IdentityEditor({required this.profile, required this.onSave});

  @override
  State<_IdentityEditor> createState() => _IdentityEditorState();
}

class _IdentityEditorState extends State<_IdentityEditor> {
  late TextEditingController _name;
  late TextEditingController _phone;
  late TextEditingController _idNumber;
  late TextEditingController _address;
  late String _idType;

  static const List<String> _idTypes = [
    'National Identity Card (NIN)',
    'International Passport',
    "Driver's License",
  ];

  @override
  void initState() {
    super.initState();
    _name = TextEditingController(text: widget.profile['name']);
    _phone = TextEditingController(text: widget.profile['phone']);
    _idNumber = TextEditingController(text: widget.profile['idNumber']);
    _address = TextEditingController(text: widget.profile['address']);
    final current = widget.profile['idType'] ?? _idTypes.first;
    _idType = _idTypes.contains(current) ? current : _idTypes.first;
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _idNumber.dispose();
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
                  child: Text('Upgrade Profile & Verify Identity',
                      style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                ),
                IconButton(icon: const Icon(Icons.close), onPressed: () => Navigator.pop(context)),
              ],
            ),
            const SizedBox(height: 8),
            TextField(controller: _name, decoration: _dec('Full Name / Store Name')),
            const SizedBox(height: 10),
            TextField(controller: _phone, keyboardType: TextInputType.phone, decoration: _dec('Verified Phone Number')),
            const SizedBox(height: 10),
            DropdownButtonFormField<String>(
              value: _idType,
              isExpanded: true,
              decoration: _dec('Valid Means of ID'),
              items: _idTypes.map((t) => DropdownMenuItem(value: t, child: Text(t, style: const TextStyle(fontSize: 13)))).toList(),
              onChanged: (v) => setState(() => _idType = v ?? _idType),
            ),
            const SizedBox(height: 10),
            TextField(controller: _idNumber, decoration: _dec('ID Number')),
            const SizedBox(height: 10),
            TextField(
              controller: _address,
              maxLines: 2,
              decoration: _dec('Physical Address (hidden from the public, secured by Diaspora Mall)'),
            ),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(
                color: Colors.orange.shade50,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.orange.shade200),
              ),
              child: Row(
                children: [
                  const Icon(Icons.location_on, color: kBrandOrange, size: 18),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(widget.profile['gps'] ?? '',
                        style: const TextStyle(fontFamily: 'monospace', fontSize: 11)),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                    decoration: BoxDecoration(color: kBrandOrange, borderRadius: BorderRadius.circular(10)),
                    child: const Text('GPS Locked', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                  ),
                ],
              ),
            ),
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
                onPressed: () {
                  final updated = Map<String, String>.from(widget.profile);
                  updated['name'] = _name.text.trim().isEmpty ? (widget.profile['name'] ?? '') : _name.text.trim();
                  updated['phone'] = _phone.text.trim();
                  updated['idType'] = _idType;
                  updated['idNumber'] = _idNumber.text.trim();
                  updated['address'] = _address.text.trim();
                  widget.onSave(updated);
                  Navigator.pop(context);
                },
                child: const Text('Save & Verify Profile', style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
