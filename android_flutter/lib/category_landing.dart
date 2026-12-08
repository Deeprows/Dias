import 'package:flutter/material.dart';

const _diasGreen = Color(0xFF07543F);

class NativeCategoryLanding extends StatelessWidget {
  final String categoryId;
  final String title;
  final int listingCount;
  final VoidCallback onBack;
  final String selectedSubcategory;
  final ValueChanged<String> onSelectSubcategory;

  const NativeCategoryLanding({
    super.key,
    required this.categoryId,
    required this.title,
    required this.listingCount,
    required this.onBack,
    required this.selectedSubcategory,
    required this.onSelectSubcategory,
  });

  static const Map<String, Map<String, dynamic>> _content = {
    'skills-portfolios': {
      'eyebrow': 'TALENT ACROSS THE DIASPORA',
      'description': 'Meet skilled professionals, artisans and specialists. Review their experience, services and work samples before reaching out.',
      'promise': 'Discover people and the work they do',
      'highlights': ['Skilled professionals', 'Work portfolios', 'Direct enquiries'],
      'subcategories': ['Tailors & Fashion', 'Auto Mechanics & Engineers', 'Tech & Software', 'Interior & Decor', 'Construction & Trades'],
      'colors': [Color(0xFF064E3B), Color(0xFF0F766E)],
    },
    'trending': {
      'eyebrow': 'THE DIAS DISCOVERY EDIT',
      'description': 'See what the community is viewing, saving and talking about. Trending listings are ranked by engagement, not simply by paid placement.',
      'promise': 'Discover what is getting attention',
      'highlights': ['Popular finds', 'Rising listings', 'Community favourites'],
      'subcategories': ['Cars', 'Phones', 'Houses', 'Fashion'],
      'colors': [Color(0xFFEA580C), Color(0xFFDB2777)],
    },
    'vehicles': {
      'eyebrow': 'MOVE WITH CONFIDENCE',
      'description': 'Explore cars, motorcycles, buses, vehicle parts and heavy equipment from sellers across the community.',
      'promise': 'Vehicles and mobility',
      'highlights': ['Cars & SUVs', 'Motorcycles', 'Parts & accessories'],
      'subcategories': ['Cars', 'Buses & Microbuses', 'Heavy Equipment', 'Motorcycles', 'Vehicle Parts'],
      'colors': [Color(0xFF1D4ED8), Color(0xFF0891B2)],
    },
    'property': {
      'eyebrow': 'FIND YOUR PLACE',
      'description': 'Browse homes, apartments, land and commercial property for rent or sale.',
      'promise': 'Spaces to live, work and invest',
      'highlights': ['For rent', 'For sale', 'Land & commercial'],
      'subcategories': ['Houses & Apartments for Rent', 'Houses & Apartments for Sale', 'Land & Plots', 'Commercial Property'],
      'colors': [Color(0xFFD97706), Color(0xFFEA580C)],
    },
    'phones': {
      'eyebrow': 'SMARTER CONNECTIONS',
      'description': 'Find mobile phones, tablets, wearables and accessories for work and everyday life.',
      'promise': 'Stay connected',
      'highlights': ['Smartphones', 'Tablets', 'Accessories'],
      'subcategories': ['Mobile Phones', 'Tablets', 'Accessories', 'Smart Watches'],
      'colors': [Color(0xFF4F46E5), Color(0xFF7C3AED)],
    },
    'electronics': {
      'eyebrow': 'TECH FOR EVERY DAY',
      'description': 'Discover computers, TVs, audio equipment and useful electronics.',
      'promise': 'Technology for every space',
      'highlights': ['Computers', 'TV & audio', 'Accessories'],
      'subcategories': ['Laptops & Computers', 'TV & DVD Equipment', 'Audio & Music Equipment', 'Security & Surveillance'],
      'colors': [Color(0xFF0284C7), Color(0xFF1D4ED8)],
    },
    'home': {
      'eyebrow': 'MAKE YOUR SPACE YOURS',
      'description': 'Shop furniture, appliances, kitchen essentials and home accessories.',
      'promise': 'Make yourself at home',
      'highlights': ['Furniture', 'Appliances', 'Home décor'],
      'subcategories': ['Furniture', 'Home Appliances', 'Kitchen & Dining', 'Home Accessories'],
      'colors': [Color(0xFF0D9488), Color(0xFF047857)],
    },
    'fashion': {
      'eyebrow': 'EXPRESS YOUR STYLE',
      'description': 'Explore clothing, shoes, bags, traditional attire, watches and jewellery.',
      'promise': 'Style from across the community',
      'highlights': ['Clothing', 'Shoes & bags', 'Traditional wear'],
      'subcategories': ['Bags', 'Clothing', 'Shoes', 'Traditional Attire', 'Watches & Jewelry'],
      'colors': [Color(0xFFDB2777), Color(0xFFE11D48)],
    },
    'beauty': {
      'eyebrow': 'CARE, BEAUTY & WELLNESS',
      'description': 'Browse skincare, hair care, makeup, fragrances and personal-care products.',
      'promise': 'Everyday care and self-expression',
      'highlights': ['Skincare', 'Hair care', 'Fragrance'],
      'subcategories': ['Skincare', 'Hair Beauty', 'Makeup', 'Fragrances'],
      'colors': [Color(0xFFC026D3), Color(0xFF7E22CE)],
    },
    'services': {
      'eyebrow': 'FIND THE RIGHT PROFESSIONAL',
      'description': 'Connect with service providers and specialists for personal and business needs.',
      'promise': 'Get help from skilled people',
      'highlights': ['Business services', 'Home services', 'Professional support'],
      'subcategories': ['Automotive Services', 'Building & Trades', 'Cleaning Services', 'Legal Services'],
      'colors': [Color(0xFF047857), Color(0xFF0F766E)],
    },
    'repair': {
      'eyebrow': 'TOOLS, TRADES & MATERIALS',
      'description': 'Find building materials, plumbing supplies, electrical equipment and tools.',
      'promise': 'Build, fix and improve',
      'highlights': ['Building materials', 'Tools', 'Repair services'],
      'subcategories': ['Building Materials', 'Electrical Equipment', 'Plumbing & Water', 'Hand Tools'],
      'colors': [Color(0xFFEA580C), Color(0xFFD97706)],
    },
    'commercial': {
      'eyebrow': 'POWER YOUR BUSINESS',
      'description': 'Explore commercial, industrial, catering, medical and business equipment.',
      'promise': 'Equipment for growing businesses',
      'highlights': ['Industrial', 'Catering', 'Office & medical'],
      'subcategories': ['Manufacturing Equipment', 'Restaurant & Catering', 'Medical Equipment', 'Printing Equipment'],
      'colors': [Color(0xFF334155), Color(0xFF64748B)],
    },
    'leisure': {
      'eyebrow': 'MAKE TIME FOR WHAT YOU LOVE',
      'description': 'Discover fitness gear, sports equipment, books, games and musical instruments.',
      'promise': 'Explore your interests',
      'highlights': ['Sports & fitness', 'Books & games', 'Music'],
      'subcategories': ['Gym & Fitness', 'Sports Equipment', 'Musical Instruments', 'Books & Games'],
      'colors': [Color(0xFF059669), Color(0xFF65A30D)],
    },
    'babies': {
      'eyebrow': 'LITTLE THINGS THAT MATTER',
      'description': 'Shop baby essentials, children’s clothing, shoes, toys and accessories.',
      'promise': 'For growing families',
      'highlights': ['Baby essentials', 'Kids fashion', 'Toys'],
      'subcategories': ['Baby & Child Care', 'Children’s Clothing', 'Children’s Shoes', 'Prams & Strollers', 'Toys'],
      'colors': [Color(0xFFF43F5E), Color(0xFFFB923C)],
    },
    'groceries': {
      'eyebrow': 'FRESH FINDS & FARM NEEDS',
      'description': 'Explore groceries, agricultural supplies, livestock and farm equipment.',
      'promise': 'Food, farming and supplies',
      'highlights': ['Groceries', 'Farm produce', 'Agricultural tools'],
      'subcategories': ['Farm Machinery', 'Feeds, Supplements & Seeds', 'Food & Groceries', 'Livestock & Poultry'],
      'colors': [Color(0xFF65A30D), Color(0xFF047857)],
    },
    'animals': {
      'eyebrow': 'PETS & ANIMAL CARE',
      'description': 'Find pets, animal supplies and accessories from community sellers.',
      'promise': 'Care for your animals',
      'highlights': ['Pets', 'Feed & supplies', 'Accessories'],
      'subcategories': ['Birds', 'Cats & Kittens', 'Dogs & Puppies', 'Pet Accessories'],
      'colors': [Color(0xFFD97706), Color(0xFFEAB308)],
    },
  };

  @override
  Widget build(BuildContext context) {
    final data = _content[categoryId] ?? {
      'eyebrow': 'EXPLORE THE DIAS MARKETPLACE',
      'description': 'Discover $title listings from sellers across the Dias community.',
      'promise': 'Explore listings from the community',
      'highlights': ['Browse listings', 'Compare options', 'Contact sellers'],
      'subcategories': <String>[],
      'colors': [const Color(0xFF047857), const Color(0xFF0D9488)],
    };
    final highlights = List<String>.from(data['highlights'] as List);
    final subcategories = List<String>.from(data['subcategories'] as List);
    final colors = List<Color>.from(data['colors'] as List);
    final isSkills = categoryId == 'skills-portfolios';
    final isTrending = categoryId == 'trending';
    const displayTitles = <String, String>{
      'home': 'Home, Furniture & Living',
      'beauty': 'Beauty & Personal Care',
      'groceries': 'Food & Agriculture',
      'commercial': 'Commercial Equipment',
      'repair': 'Repair & Construction',
      'skills-portfolios': 'Skills & Portfolios',
    };
    final displayTitle = displayTitles[categoryId] ?? title;

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          TextButton.icon(
            onPressed: onBack,
            style: TextButton.styleFrom(foregroundColor: Colors.blueGrey, padding: EdgeInsets.zero),
            icon: const Icon(Icons.arrow_back, size: 17),
            label: const Text('Back to marketplace', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
          ),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(19),
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: colors, begin: Alignment.topLeft, end: Alignment.bottomRight),
              borderRadius: BorderRadius.circular(24),
              boxShadow: [BoxShadow(color: colors.first.withOpacity(.18), blurRadius: 15, offset: const Offset(0, 7))],
            ),
            child: Stack(
              children: [
                Positioned(right: -12, bottom: -25, child: Icon(Icons.explore_outlined, size: 150, color: Colors.white.withOpacity(.10))),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(color: Colors.white.withOpacity(.16), borderRadius: BorderRadius.circular(30), border: Border.all(color: Colors.white24)),
                      child: Text(data['eyebrow'] as String, style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w900, letterSpacing: 1.1)),
                    ),
                    const SizedBox(height: 12),
                    Text(displayTitle, style: const TextStyle(color: Colors.white, fontSize: 23, fontWeight: FontWeight.w900, height: 1.1)),
                    const SizedBox(height: 8),
                    Text(data['description'] as String, style: const TextStyle(color: Colors.white, fontSize: 12, height: 1.45)),
                    const SizedBox(height: 14),
                    Wrap(spacing: 7, runSpacing: 7, children: [
                      _pill(Icons.grid_view_rounded, isSkills ? 'Professional directory' : '$listingCount ${isTrending ? 'trending listings' : 'listings'}'),
                      _pill(Icons.public, 'Dias community'),
                    ]),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          Row(children: List.generate(highlights.length, (index) => Expanded(
            child: Container(
              margin: EdgeInsets.only(right: index == highlights.length - 1 ? 0 : 7),
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 11),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(13), border: Border.all(color: const Color(0xFFE5E7EB))),
              child: Column(children: [
                CircleAvatar(radius: 12, backgroundColor: const Color(0xFFE8F5EF), child: Text('0${index + 1}', style: const TextStyle(color: _diasGreen, fontSize: 8, fontWeight: FontWeight.w900))),
                const SizedBox(height: 7),
                Text(highlights[index], textAlign: TextAlign.center, style: const TextStyle(fontSize: 9, height: 1.2, fontWeight: FontWeight.w800)),
              ]),
            ),
          ))),
          if (subcategories.isNotEmpty) ...[
            const SizedBox(height: 14),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(13),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFE5E7EB))),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Browse ${isSkills ? 'specialisms' : 'subcategories'}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900)),
                const SizedBox(height: 3),
                const Text('Narrow your results to what you need', style: TextStyle(fontSize: 10, color: Colors.blueGrey)),
                const SizedBox(height: 10),
                Wrap(spacing: 7, runSpacing: 7, children: [
                  _chip(isSkills ? 'All talents' : 'All listings', selectedSubcategory.isEmpty, () => onSelectSubcategory('')),
                  ...subcategories.map((item) => _chip(item, selectedSubcategory == item, () => onSelectSubcategory(selectedSubcategory == item ? '' : item))),
                ]),
              ]),
            ),
          ],
          const SizedBox(height: 10),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: const Color(0xFFEAF5EF), borderRadius: BorderRadius.circular(13), border: Border.all(color: const Color(0xFFCDE8D8))),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Icon(Icons.search, color: _diasGreen, size: 18),
              const SizedBox(width: 9),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(data['promise'] as String, style: const TextStyle(color: _diasGreen, fontSize: 11, fontWeight: FontWeight.w900)),
                const SizedBox(height: 3),
                Text(isSkills ? 'Explore professional profiles, review experience and work samples, then contact the right person directly.' : 'Browse the listings below, compare options and contact sellers directly. Choose Dias Deal when you want to use the platform checkout.', style: const TextStyle(color: Color(0xFF285D49), fontSize: 10, height: 1.35)),
              ])),
            ]),
          ),
        ],
      ),
    );
  }

  Widget _pill(IconData icon, String label) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 6),
    decoration: BoxDecoration(color: Colors.white.withOpacity(.16), borderRadius: BorderRadius.circular(30)),
    child: Row(mainAxisSize: MainAxisSize.min, children: [Icon(icon, size: 12, color: Colors.white), const SizedBox(width: 5), Text(label, style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800))]),
  );

  Widget _chip(String label, bool selected, VoidCallback onTap) => InkWell(
    onTap: onTap,
    borderRadius: BorderRadius.circular(30),
    child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(color: selected ? _diasGreen : const Color(0xFFF8FAFC), borderRadius: BorderRadius.circular(30), border: Border.all(color: selected ? _diasGreen : const Color(0xFFE2E8F0))),
      child: Text(label, style: TextStyle(color: selected ? Colors.white : const Color(0xFF475569), fontSize: 10, fontWeight: FontWeight.w800)),
    ),
  );
}
