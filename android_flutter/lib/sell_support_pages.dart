import 'package:flutter/material.dart';

const _green = Color(0xFF07543F);
const _orange = Color(0xFFFF6600);
const _ink = Color(0xFF17212B);
const _muted = Color(0xFF66727D);

class SellSupportPage extends StatelessWidget {
  final String page;
  final List<Map<String, dynamic>> plans;
  final VoidCallback onSell;
  final ValueChanged<Map<String, dynamic>> onChoosePlan;

  const SellSupportPage({super.key, required this.page, this.plans = const [], required this.onSell, required this.onChoosePlan});

  String get _title => switch (page) {
    'sell' => 'Sell on Dias',
    'buy' => 'How to buy',
    'safety' => 'Payment safety',
    _ => 'Seller plans',
  };

  IconData get _icon => switch (page) {
    'sell' => Icons.storefront_outlined,
    'buy' => Icons.shopping_bag_outlined,
    'safety' => Icons.shield_outlined,
    _ => Icons.workspace_premium_outlined,
  };

  String get _subtitle => switch (page) {
    'sell' => 'Reach buyers across the Dias community. Create a clear listing and help customers make confident decisions.',
    'buy' => 'Discover products and services, speak with sellers, and choose how you want to complete your transaction.',
    'safety' => 'Understand the payment options and take practical steps to protect yourself before sending money.',
    _ => 'Explore the seller options currently configured for Dias.',
  };

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: const Color(0xFFF6F8F7),
    appBar: AppBar(backgroundColor: _green, foregroundColor: Colors.white, elevation: 0, title: Text(_title, style: const TextStyle(fontWeight: FontWeight.w800))),
    body: ListView(padding: const EdgeInsets.fromLTRB(16, 18, 16, 30), children: [
      Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(gradient: const LinearGradient(colors: [_green, Color(0xFF0B7957)], begin: Alignment.topLeft, end: Alignment.bottomRight), borderRadius: BorderRadius.circular(22)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Container(width: 48, height: 48, decoration: BoxDecoration(color: Colors.white.withOpacity(.15), borderRadius: BorderRadius.circular(15)), child: Icon(_icon, color: Colors.white, size: 27)),
          const SizedBox(height: 16),
          Text(_title, style: const TextStyle(color: Colors.white, fontSize: 25, fontWeight: FontWeight.w900)),
          const SizedBox(height: 7),
          Text(_subtitle, style: const TextStyle(color: Colors.white, height: 1.45, fontSize: 13)),
        ]),
      ),
      const SizedBox(height: 18),
      if (page == 'sell') _sellContent(),
      if (page == 'buy') _buyContent(),
      if (page == 'safety') _safetyContent(),
      if (page == 'plans') _plansContent(),
    ]),
  );

  Widget _section(String title, String body, IconData icon, {String? number}) => Container(
    margin: const EdgeInsets.only(bottom: 11), padding: const EdgeInsets.all(15),
    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE7ECE9))),
    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Container(width: 38, height: 38, alignment: Alignment.center, decoration: BoxDecoration(color: const Color(0xFFFFF1E8), borderRadius: BorderRadius.circular(12)), child: number == null ? Icon(icon, color: _orange, size: 20) : Text(number, style: const TextStyle(color: _orange, fontWeight: FontWeight.w900, fontSize: 15))),
      const SizedBox(width: 12),
      Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(title, style: const TextStyle(color: _ink, fontSize: 14, fontWeight: FontWeight.w800)),
        const SizedBox(height: 5),
        Text(body, style: const TextStyle(color: _muted, height: 1.45, fontSize: 12.5)),
      ])),
    ]),
  );

  Widget _heading(String value) => Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(value, style: const TextStyle(color: _ink, fontSize: 18, fontWeight: FontWeight.w900)));

  Widget _sellContent() => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
    _heading('Start selling in a few steps'),
    _section('Prepare your seller account', 'Sign in, verify your email and complete the seller verification requirements shown in your account.', Icons.verified_user_outlined, number: '1'),
    _section('Create your listing', 'Choose the closest category and subcategory. Add an accurate title, description, condition, price and location.', Icons.edit_note_outlined, number: '2'),
    _section('Upload genuine photos', 'Use clear photos of the actual item or work. Show important details and disclose defects honestly.', Icons.add_photo_alternate_outlined, number: '3'),
    _section('Submit for review', 'Submit your listing for Dias review. It becomes visible to buyers when it is approved.', Icons.fact_check_outlined, number: '4'),
    _section('Respond to interested buyers', 'Reply promptly, answer questions and agree on delivery and payment terms before completing a deal.', Icons.forum_outlined, number: '5'),
    _note('Seller approval is required before listing. Paid plans and promotional options do not guarantee a sale.'),
    const SizedBox(height: 10),
    FilledButton.icon(onPressed: onSell, icon: const Icon(Icons.add_circle_outline), label: const Text('Create a listing'), style: FilledButton.styleFrom(backgroundColor: _orange, padding: const EdgeInsets.symmetric(vertical: 15))),
  ]);

  Widget _buyContent() => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
    _heading('Your buying journey'),
    _section('Find what you need', 'Browse categories, search listings and compare descriptions, photos, prices and locations.', Icons.search, number: '1'),
    _section('Review the seller and item', 'Read the listing carefully. Ask for extra photos, proof of condition or other details where needed.', Icons.fact_check_outlined, number: '2'),
    _section('Contact the seller', 'Use Dias messaging to ask questions and discuss availability, collection or delivery.', Icons.chat_bubble_outline, number: '3'),
    _section('Choose how to deal', 'Direct Deal: arrange payment and delivery directly with the seller. Dias Deal: use the Dias checkout option when it is available for the listing.', Icons.compare_arrows, number: '4'),
    _section('Confirm fulfilment', 'Keep your messages and payment records. Check the item and agreed terms before confirming that the transaction is complete.', Icons.inventory_2_outlined, number: '5'),
    _note('Never rely on screenshots of transfers alone. Confirm payments through your own bank or payment account.'),
  ]);

  Widget _safetyContent() => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
    _heading('Know your payment options'),
    _section('Direct Deal', 'Buyer and seller arrange payment and delivery directly. Dias does not receive or hold the money for a Direct Deal.', Icons.handshake_outlined),
    _section('Dias Deal', 'Where Dias checkout is offered, payment is made through the platform checkout flow. Dias Deal is not an escrow service and is not a promise that funds are held until delivery.', Icons.account_balance_wallet_outlined),
    _heading('Before you pay'),
    _section('Verify the item', 'Ask questions, request current photos or video, and inspect expensive items in person where practical.', Icons.visibility_outlined),
    _section('Check payment details', 'Confirm the recipient and account details independently. Do not pay to a different account because of an unexpected message.', Icons.account_balance_outlined),
    _section('Avoid pressure and suspicious links', 'Be cautious of urgent payment demands, overpayment stories, fake receipts and links asking for passwords or one-time codes.', Icons.warning_amber_rounded),
    _section('Keep evidence', 'Keep your Dias messages, listing details, receipts and delivery records in case you need to report a problem.', Icons.receipt_long_outlined),
    _note('Dias does not currently hold buyer-to-seller funds in escrow. Always verify the payment route shown to you before proceeding.'),
  ]);

  Widget _plansContent() {
    if (plans.isEmpty) return _note('There are no paid seller plans currently available. You can still use the free listing option if your seller account is approved.');
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _heading('Choose a seller plan'),
      const Text('Plan details and prices are loaded from Dias marketplace settings. Paid access starts only after Dias confirms the required payment.', style: TextStyle(color: _muted, fontSize: 12.5, height: 1.45)),
      const SizedBox(height: 14),
      ...plans.map((plan) {
        final name = (plan['name'] ?? 'Seller plan').toString();
        final price = (plan['priceMonthly'] as num?)?.toDouble() ?? 0;
        final currency = (plan['currency'] ?? '₦').toString();
        final limit = (plan['listingLimit'] as num?)?.toInt() ?? 0;
        final boosts = (plan['monthlyBoosts'] as num?)?.toInt() ?? 0;
        final features = plan['features'] is List ? List<String>.from((plan['features'] as List).map((v) => v.toString())) : <String>[];
        return Container(
          margin: const EdgeInsets.only(bottom: 13), padding: const EdgeInsets.all(17),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: const Color(0xFFE4EAE6))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text(name, style: const TextStyle(color: _ink, fontSize: 17, fontWeight: FontWeight.w900)),
            const SizedBox(height: 5),
            Text('$currency\${price.toStringAsFixed(0)} / month', style: const TextStyle(color: _orange, fontSize: 21, fontWeight: FontWeight.w900)),
            const Divider(height: 22),
            _benefit('$limit active listings'),
            _benefit('$boosts monthly listing boosts'),
            ...features.map(_benefit),
            const SizedBox(height: 12),
            FilledButton(onPressed: () => onChoosePlan(plan), style: FilledButton.styleFrom(backgroundColor: _green, padding: const EdgeInsets.symmetric(vertical: 13)), child: const Text('Choose this plan')),
          ]),
        );
      }),
      const Text('Payment instructions and plan activation are confirmed by Dias. Paystack checkout may not be available yet.', style: TextStyle(color: _muted, fontSize: 11.5, height: 1.4)),
    ]);
  }

  Widget _benefit(String value) => Padding(padding: const EdgeInsets.symmetric(vertical: 4), child: Row(children: [
    const Icon(Icons.check_circle, size: 17, color: _green), const SizedBox(width: 8), Expanded(child: Text(value, style: const TextStyle(color: _muted, fontSize: 12.5))),
  ]));

  Widget _note(String value) => Container(
    padding: const EdgeInsets.all(14),
    decoration: BoxDecoration(color: const Color(0xFFFFF7ED), borderRadius: BorderRadius.circular(14), border: Border.all(color: const Color(0xFFFFE1C4))),
    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      const Icon(Icons.info_outline, color: _orange, size: 19), const SizedBox(width: 9),
      Expanded(child: Text(value, style: const TextStyle(color: Color(0xFF75421E), fontSize: 12, height: 1.45))),
    ]),
  );
}
