import 'package:flutter/material.dart';

enum DiasPolicyKind { trust, terms, privacy, community, safety }

class DiasPolicyPage extends StatelessWidget {
  final DiasPolicyKind kind;
  const DiasPolicyPage({super.key, required this.kind});

  static const _ink = Color(0xFF20242B);
  static const _orange = Color(0xFFFF6600);

  String get _title => switch (kind) {
    DiasPolicyKind.trust => 'Trust & Inspection Policy',
    DiasPolicyKind.terms => 'Terms of Use',
    DiasPolicyKind.privacy => 'Privacy & Data Protection',
    DiasPolicyKind.community => 'Marketplace Rules & Community Standards',
    DiasPolicyKind.safety => 'Security & Safe Trading',
  };

  List<(String, String)> get _sections => switch (kind) {
    DiasPolicyKind.trust => [
      ('Our trust commitment', 'Dias is designed to help buyers and sellers in the African diaspora community discover one another and trade with clearer information, account controls and reporting channels. Trust requires care from the platform and every member.'),
      ('Seller identity verification', 'Sellers may be asked to submit identity and account information for review. Verification applications are reviewed by the Dias team. An approved verification status means the submitted seller identity information passed the platform review process; it is not a guarantee that every product, statement, business, delivery or transaction is risk-free.'),
      ('What verification does not mean', 'A verification badge is not an endorsement, product warranty, credit check, guarantee of good character, or promise that a seller will fulfil an order. Buyers should still review the listing, ask questions and use sensible precautions.'),
      ('Inspections and physical checks', 'Dias may review submitted account details and listing reports through its platform processes. Standard marketplace listings are not automatically physically inspected. Dias does not claim that every item has been physically inspected. Where an assisted-purchase inspection or independent check is available, its exact scope and limitations will be explained before you pay for that service. Unless the item has been expressly covered by that agreed check, do not assume Dias has seen or tested it.'),
      ('Dias Assisted Purchase & Verification', 'If you are not comfortable buying directly from a seller, you may be able to request Dias Assisted Purchase (also called managed purchase). Instead of proceeding alone, you ask the Dias management team to help source or assess the item and coordinate the purchase process. Depending on the item, seller, location and service agreed, the team may contact the seller, check seller details, confirm availability and listing information, request current photos or videos, ask questions about condition and specifications, review supporting documents, arrange an inspection through an available local representative, or help coordinate purchase and delivery. The exact checks that can be completed will be stated before you decide.'),
      ('Service fee and your approval', 'Assisted Purchase is an optional paid service and is separate from the normal marketplace listing experience. Dias will disclose the service fee, what work it covers, any third-party inspection or travel charges, and any relevant limits before you commit. The product price, shipping, customs, taxes and other transaction costs are separate unless the written quote clearly says otherwise. You must approve the item, total costs and purchase plan before Dias proceeds. Do not send money based on an informal promise; use the official payment instructions provided for the service.'),
      ('What happens if checks cannot be completed', 'If the seller does not cooperate, evidence is insufficient, an inspection cannot be arranged, or the item cannot be reasonably verified within the agreed scope, Dias will explain what could and could not be confirmed. You may choose not to proceed with the product purchase. The service-fee refund, cancellation and any work already completed will be governed by the terms disclosed and accepted before payment. Assisted checks reduce uncertainty but cannot eliminate every risk or guarantee authenticity, quality, delivery or seller performance.'),
      ('No automatic custody or guarantee', 'Requesting management assistance does not automatically mean Dias takes ownership of the product, holds your money in escrow, acts as the seller, or guarantees the transaction. Any authority for Dias to place an order or receive goods on your behalf must be expressly agreed in writing, including who pays the seller, who holds the goods, delivery arrangements and responsibility for loss or damage. Dias Deal is not escrow unless a future, clearly identified service expressly says otherwise.'),
      ('Listing review and reports', 'Listings may be reviewed, restricted or removed when they appear to breach marketplace rules or create safety concerns. Members can report suspicious listings, misleading descriptions, suspected fraud, harassment or prohibited goods. Reports are assessed by the Dias team; action depends on the information available.'),
      ('Payments and transaction responsibility', 'Dias Deal may direct a buyer to a merchant checkout. Dias is not an escrow service and does not hold buyer funds in escrow. Direct Deal arrangements are made between buyer and seller. Before paying, confirm the seller, item, total price, delivery method and refund terms. Never treat a Dias listing or badge as a payment guarantee.'),
      ('How to trade more safely', 'Keep conversations and transaction details clear. Ask for recent item photos or a live demonstration where practical. Confirm the exact item, condition, quantity, currency, delivery cost and delivery timeline in writing. Be cautious of pressure, unusual payment requests and offers that appear too good to be true. Keep proof of payment and delivery.'),
      ('Raising a concern', 'Use the in-app report or support options where available and provide the listing reference, relevant messages and evidence. Do not publish another member’s private information or threaten, harass or retaliate against them.'),
    ],
    DiasPolicyKind.terms => [
      ('1. Agreement and eligibility', 'By creating an account or using Dias, you agree to these Terms and the related Privacy, Trust & Inspection, Marketplace Rules and Security policies. You must provide accurate information, be legally able to use the service and comply with laws that apply to you. If you do not agree, do not use the marketplace.'),
      ('2. What Dias provides', 'Dias provides online marketplace tools for members to create profiles, publish listings, discover products and services, communicate and access supported checkout or promotion features. Features may change, be unavailable or have eligibility requirements.'),
      ('3. Member accounts', 'You are responsible for the accuracy of your account information and for activity carried out through your account. Keep sign-in methods and devices secure. Do not impersonate another person, create misleading accounts, share access improperly or attempt to bypass account restrictions. Contact Dias if you suspect unauthorised access.'),
      ('4. Seller responsibilities', 'Sellers must have the right to offer each item or service. Listings must be accurate, lawful and current, with honest descriptions, images, prices, condition, availability and delivery information. Sellers must honour commitments, respond professionally, disclose material defects and comply with consumer, tax, export, import and product-safety laws that apply to them.'),
      ('5. Buyer responsibilities', 'Buyers should read listings carefully, ask questions, confirm important details and check the seller before making payment. Buyers must pay only through arrangements they understand, provide accurate delivery details and communicate respectfully.'),
      ('6. Prohibited conduct and goods', 'Do not list stolen, counterfeit, illegal, dangerous or restricted goods; weapons; controlled substances; items that infringe intellectual property; or goods and services prohibited by applicable law or Dias rules. Do not post scams, deceptive offers, malware, discriminatory or abusive content, fake reviews or misleading promotions. Dias may restrict additional categories to protect members.'),
      ('7. Orders, payments and refunds', 'Unless a specific checkout flow clearly states otherwise, the buyer and seller are responsible for agreeing on the transaction, delivery, cancellation and refund arrangements. Dias does not provide escrow and does not guarantee private Direct Deal payments. Where Dias Deal uses a merchant checkout, the payment provider and displayed checkout terms govern payment processing. Do not assume that contacting Dias automatically reverses a payment.'),
      ('8. Optional Dias Assisted Purchase & Verification', 'Where this service is offered, a buyer who does not wish to deal directly with a seller may request Dias management assistance to source, assess or coordinate the purchase of an item. Depending on the agreed scope and practical availability, Dias may contact the seller, seek evidence of availability and condition, review seller or product information, arrange an available third-party or local inspection, and coordinate agreed next steps. This is an optional paid service, not an automatic feature of every listing. Dias must disclose the service fee, included work, exclusions, any third-party costs and applicable cancellation or refund terms before the buyer accepts. The product price and delivery, customs or tax costs are separate unless expressly included in a written quote. The buyer must approve the item and total costs before a purchase is placed. Dias will not claim checks were completed when they were not. No check can guarantee that an item is genuine, defect-free or delivered successfully. Unless separately agreed in writing, Dias is not the seller, escrow agent, insurer or custodian of the buyer’s funds or goods.'),
      ('9. Promotions and advertising', 'Paid or sponsored placement may increase a listing’s visibility but does not guarantee views, sales, enquiries or outcomes. Advertisers are responsible for truthful claims, rights to supplied materials and compliance with advertising laws. Sponsored content should be clearly identified.'),
      ('8. Promotions and advertising', 'Paid or sponsored placement may increase a listing’s visibility but does not guarantee views, sales, enquiries or outcomes. Advertisers are responsible for truthful claims, rights to supplied materials and compliance with advertising laws. Sponsored content should be clearly identified.'),
      ('9. Moderation and enforcement', 'Dias may review reports, request information, hide or remove content, limit features, suspend or close accounts, or refer matters to appropriate authorities where reasonably necessary to enforce these Terms, protect members or comply with law. Where appropriate, members may be asked to provide information to resolve a report.'),
      ('10. Intellectual property', 'You retain rights you own in content you submit. You grant Dias permission to host, display, reproduce and format that content as needed to operate, promote and improve the marketplace. You must have permission to upload all text, images, logos and other materials.'),
      ('11. Availability and liability', 'The marketplace is provided on an as-available basis. To the extent permitted by law, Dias does not guarantee uninterrupted service, the accuracy of member content, product quality, seller performance or successful transactions between members. Nothing in these Terms excludes rights or liability that cannot legally be excluded.'),
      ('12. Changes and contact', 'Dias may update these Terms as the service evolves. Updated terms will be published in the app with a revised date. Continued use after an update takes effect means you accept the revised terms, to the extent permitted by law. Use the in-app support or reporting channel for questions or concerns.'),
    ],
    DiasPolicyKind.privacy => [
      ('Information you provide', 'Dias may collect information you submit when registering, maintaining a profile, publishing listings, contacting members, applying for seller verification, making reports or contacting support. This can include your name, contact details, profile information, listing content and documents you choose to submit.'),
      ('Verification documents', 'Identity documents submitted for seller verification are sensitive. They are used for the verification and platform-safety process, are not intended to be displayed publicly and should only be accessed by authorised personnel through protected processes. Do not upload documents belonging to another person without lawful authority.'),
      ('Information created through use', 'The service may process account identifiers, listing and transaction-related records, messages or support submissions, preferences, device and diagnostic information, and security logs needed to operate, maintain and protect the platform. The exact information depends on the features you use.'),
      ('How information is used', 'Information may be used to operate accounts and listings, provide marketplace features, review seller applications, respond to reports, support transactions, communicate service updates, prevent abuse, secure systems, troubleshoot errors and meet legal obligations.'),
      ('Sharing and service providers', 'Dias may share information with service providers that help operate authentication, hosting, storage, payment, analytics or communications features, and with authorities where required by law or necessary to address serious safety or fraud concerns. Information is not sold to advertisers as a user list. Public profile and listing details are visible to other marketplace users by design.'),
      ('Retention and security', 'Dias uses technical and organisational safeguards intended to protect information, including access controls and protected storage for private verification material. No internet service can promise absolute security. Information may be retained for as long as needed for the purposes described, dispute handling, platform integrity and legal obligations.'),
      ('Your choices', 'Keep profile and listing information accurate. Avoid placing sensitive personal details in public listings or messages. Contact Dias through the available support channel to ask about access, correction or deletion requests. Some records may need to be retained where law, security or legitimate dispute handling requires it.'),
      ('Children and third-party information', 'Dias is not intended for children who are not legally permitted to use online marketplace services. Do not submit another person’s personal information unless you have a lawful basis and the authority to do so.'),
      ('Policy updates', 'This policy may change as features, providers and legal requirements evolve. The current version will be published in the app. If you have a privacy concern, contact Dias through the in-app support channel.'),
    ],
    DiasPolicyKind.community => [
      ('Be honest', 'Use your real identity and provide truthful profile information. Do not impersonate people, fabricate credentials, manipulate reviews or misrepresent your relationship with a brand or business.'),
      ('Create accurate listings', 'Use genuine photos or images you have permission to use. Describe the item or service accurately, including condition, size, origin where relevant, stock availability, price and delivery terms. Update or remove unavailable listings promptly.'),
      ('Respect other members', 'No threats, harassment, hate speech, bullying, sexual exploitation, discrimination, doxxing or repeated unwanted contact. Disagreements must remain respectful.'),
      ('No scams or manipulation', 'Do not request advance payments under false pretences, send phishing links, promote fake investment schemes, manipulate platform features or pressure members to move to unsafe payment channels.'),
      ('Lawful goods and services only', 'Do not offer counterfeit, stolen, illegal, unsafe or restricted products or services. Sellers are responsible for licences, permits and legal compliance in the places where they operate and deliver.'),
      ('Respect privacy and intellectual property', 'Do not publish private identity documents, addresses, phone numbers, payment credentials or conversations without permission. Do not copy another person’s photos, trademarks or creative work without rights to do so.'),
      ('Enforcement', 'Members can report content through available in-app tools. Dias may remove content, restrict features or suspend accounts when rules are broken. Repeated or serious violations may result in account closure or referral to relevant authorities.'),
    ],
    DiasPolicyKind.safety => [
      ('Protect your account', 'Use a secure device, keep your sign-in method private, lock your phone and sign out of shared devices. Never share one-time codes, passwords or authentication links with anyone claiming to be Dias support.'),
      ('Check before you pay', 'Review the seller profile, listing history and verification status. Ask specific questions, request additional evidence where appropriate and confirm the exact amount, currency, delivery fee and refund arrangement before payment.'),
      ('Avoid suspicious requests', 'Be wary of urgent pressure, overpayment stories, requests for gift cards or cryptocurrency, requests to disclose authentication codes, and links that imitate payment or login pages. Open the app or payment provider directly rather than through an unexpected link.'),
      ('Meet and receive goods safely', 'Where collection is arranged, choose a public, suitable location and consider taking someone with you. Inspect the item before completing an agreed in-person payment. For shipped goods, use trackable delivery where practical and keep receipts and tracking details.'),
      ('Keep evidence', 'Retain listing details, seller communications, receipts, payment confirmations, shipping records and photographs relevant to the transaction. Do not alter evidence when reporting a concern.'),
      ('Report problems promptly', 'Report suspected fraud, unsafe goods, account compromise, impersonation or suspicious listings through available in-app reporting or support channels. Include relevant listing references and evidence. If there is immediate danger or suspected criminal activity, contact the appropriate local authorities.'),
      ('Optional management assistance', 'If you are uncomfortable buying directly, ask whether Dias Assisted Purchase & Verification is available for the item and location. It is an optional paid service. Before paying, read the written scope, fee, third-party costs, limits and cancellation/refund terms. Ask what checks will actually be performed and wait for Dias to confirm what it could verify. Do not assume every item can be physically inspected or that the service guarantees authenticity, quality, delivery or a successful outcome.'),
      ('Understand platform limits', 'A Dias seller badge is not a guarantee, standard listings are not automatically physically inspected, and Dias does not provide escrow. Private arrangements between buyers and sellers carry risks. Assisted Purchase can add checks and management support where available, but it does not remove all risk. Use caution and do not pay until you understand the details and are comfortable with the agreed process.'),
    ],
  };

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: const Color(0xFFF7F5F1),
    appBar: AppBar(title: Text(_title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900)),
      backgroundColor: Colors.white, foregroundColor: _ink, elevation: 0),
    body: ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: const Color(0xFFFFF0E6), borderRadius: BorderRadius.circular(15)),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Icon(Icons.verified_user_outlined, color: _orange, size: 24),
            const SizedBox(width: 11),
            Expanded(child: Text('Clear rules help everyone trade with confidence. Please read this page before buying, selling or sharing information on Dias.',
              style: const TextStyle(fontSize: 12, height: 1.5, color: _ink))),
          ]),
        ),
        const SizedBox(height: 14),
        ..._sections.map((section) => Container(
          margin: const EdgeInsets.only(bottom: 10),
          padding: const EdgeInsets.all(15),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14),
            border: Border.all(color: const Color(0xFFECE7E0))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(section.$1, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: _ink)),
            const SizedBox(height: 8),
            Text(section.$2, style: const TextStyle(fontSize: 12.5, height: 1.55, color: Color(0xFF535B65))),
          ]),
        )),
        const SizedBox(height: 6),
        const Text('These pages explain the current Dias marketplace approach and are not a substitute for legal advice. The applicable law may provide rights that cannot be waived.',
          style: TextStyle(fontSize: 10.5, height: 1.45, color: Color(0xFF777F88))),
      ],
    ),
  );
}
