import 'package:flutter/material.dart';

void main() {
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
          seedColor: const Color(0xFF00B53F),
          primary: const Color(0xFF00B53F),
          surface: const Color(0xFFFAF8F5),
        ),
        scaffoldBackgroundColor: const Color(0xFFFAF8F5),
      ),
      home: const MainHomeScreen(),
    );
  }
}

class MainHomeScreen extends StatefulWidget {
  const MainHomeScreen({super.key});

  @override
  State<MainHomeScreen> createState() => _MainHomeScreenState();
}

class _MainHomeScreenState extends State<MainHomeScreen> {
  int _currentIndex = 0;
  String _selectedCity = 'All Nigeria';
  String _searchQuery = '';
  String _selectedCategory = 'All';
  RangeValues _priceRange = const RangeValues(0, 70000000);
  bool _showPriceFilter = false;
  final Set<String> _savedProductIds = <String>{};

  List<Map<String, dynamic>> get _visibleProducts {
    return _products.where((item) {
      final query = _searchQuery.trim().toLowerCase();
      final matchesSearch = query.isEmpty ||
          (item['title'] as String).toLowerCase().contains(query) ||
          (item['seller'] as String).toLowerCase().contains(query);
      final matchesCategory = _selectedCategory == 'All' ||
          _selectedCategory == 'Trending' ||
          _categoryMatchesProduct(_selectedCategory, item);
      final rawPrice = (item['price'] as String).replaceAll(RegExp(r'[^0-9]'), '');
      final price = double.tryParse(rawPrice) ?? 0;
      return matchesSearch && matchesCategory &&
          price >= _priceRange.start && price <= _priceRange.end;
    }).toList();
  }

  bool _categoryMatchesProduct(String category, Map<String, dynamic> item) {
    final title = (item['title'] as String).toLowerCase();
    if (category == 'Vehicles') return title.contains('car') || title.contains('benz') || title.contains('peugeot') || title.contains('toyota') || title.contains('hyundai');
    return false;
  }

  void _selectCategory(String name) {
    if (name == 'Post ad') {
      _showPostAdDialog();
      return;
    }
    setState(() {
      _currentIndex = 0;
      _selectedCategory = name == 'Trending' ? 'Trending' : name;
    });
  }

  void _toggleSaved(String id) {
    setState(() {
      if (_savedProductIds.contains(id)) {
        _savedProductIds.remove(id);
      } else {
        _savedProductIds.add(id);
      }
    });
  }

  void _showPostAdDialog() {
    final titleController = TextEditingController();
    final priceController = TextEditingController();
    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Post an Ad'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: titleController, decoration: const InputDecoration(labelText: 'Product title')),
            TextField(controller: priceController, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Price (₦)')),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(dialogContext), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              final title = titleController.text.trim();
              final price = double.tryParse(priceController.text.trim());
              if (title.isEmpty || price == null || price <= 0) {
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Enter a product title and a valid price.')));
                return;
              }
              setState(() {
                _products.insert(0, {
                  'id': 'user-\u0024{DateTime.now().millisecondsSinceEpoch}',
                  'title': title,
                  'price': '₦ \u0024{price.toStringAsFixed(0)}',
                  'negotiable': true,
                  'condition': 'New',
                  'location': _selectedCity,
                  'sellerTenure': 'NEW SELLER',
                  'seller': 'My Store',
                  'phone': '',
                  'badge': 'verified',
                  'imageUrl': 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',
                  'specs': <String, String>{},
                });
                _selectedCategory = 'All';
                _currentIndex = 0;
              });
              Navigator.pop(dialogContext);
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Your ad has been added.')));
            },
            child: const Text('Publish Ad'),
          ),
        ],
      ),
    );
  }

  void _showInfo(String title, String message) {
    showDialog<void>(context: context, builder: (ctx) => AlertDialog(
      title: Text(title), content: Text(message),
      actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Close'))],
    ));
  }

  final List<Map<String, dynamic>> _categories = [
    {'name': 'Post ad', 'icon': Icons.add_circle, 'color': Color(0xFFFDBA74)},
    {'name': 'Trending', 'icon': Icons.local_fire_department, 'color': Colors.orange},
    {'name': 'Vehicles', 'icon': Icons.directions_car, 'color': Colors.blue},
    {'name': 'Property', 'icon': Icons.home, 'color': Colors.amber},
    {'name': 'Phones & Tablets', 'icon': Icons.smartphone, 'color': Colors.indigo},
    {'name': 'Electronics', 'icon': Icons.laptop, 'color': Colors.lightBlue},
    {'name': 'Home, Furniture &', 'icon': Icons.chair, 'color': Colors.teal},
    {'name': 'Fashion', 'icon': Icons.checkroom, 'color': Colors.pink},
    {'name': 'Beauty & Personal', 'icon': Icons.auto_awesome, 'color': Colors.purple},
    {'name': 'Services', 'icon': Icons.build, 'color': Colors.blueGrey},
    {'name': 'Repair & Construction', 'icon': Icons.construction, 'color': Colors.amber},
    {'name': 'Commercial Equip', 'icon': Icons.precision_manufacturing, 'color': Colors.grey},
    {'name': 'Leisure & Activities', 'icon': Icons.fitness_center, 'color': Colors.green},
    {'name': 'Babies & Kids', 'icon': Icons.child_care, 'color': Colors.orangeAccent},
    {'name': 'Food & Agriculture', 'icon': Icons.shopping_basket, 'color': Colors.lightGreen},
    {'name': 'Animals & Pets', 'icon': Icons.pets, 'color': Colors.brown},
  ];

  final List<Map<String, dynamic>> _products = [
    {
      'id': '1',
      'title': 'Mercedes-Benz G-Class 2014 Gray',
      'price': '₦ 60,000,000',
      'negotiable': true,
      'marketPrice': '₦ 75.69 M ~ 85.6 M',
      'condition': 'Foreign Used',
      'location': 'Lagos, Ikeja',
      'sellerTenure': '5+ YEARS ON JIJI',
      'seller': 'Solam Energy & Auto',
      'phone': '0802 334 5590',
      'badge': 'crown',
      'imageUrl': 'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=600',
      'specs': {
        'Make': 'Mercedes-Benz',
        'Model': 'G-Class',
        'Year': '2014',
        'Transmission': 'Automatic',
        'Color': 'Matte Gray',
      },
    },
    {
      'id': '2',
      'title': 'Peugeot 508 2016 Silver',
      'price': '₦ 6,500,000',
      'negotiable': true,
      'marketPrice': '₦ 6.8 M ~ 7.4 M',
      'condition': 'Local Used',
      'location': 'Abuja, Garki 2',
      'sellerTenure': '3+ YEARS ON JIJI',
      'seller': 'Master G Autos',
      'phone': '0813 892 4011',
      'badge': 'diamond',
      'imageUrl': 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=600',
      'specs': {
        'Make': 'Peugeot',
        'Model': '508',
        'Year': '2016',
        'Transmission': 'Automatic',
        'Color': 'Silver',
      },
    },
    {
      'id': '3',
      'title': 'Toyota Land Cruiser Prado 2008 Black',
      'price': '₦ 8,925,000',
      'originalPrice': '₦ 12,000,000',
      'discount': '-29%',
      'negotiable': true,
      'condition': 'Local Used',
      'location': 'Lagos, Amuwo Odofin',
      'sellerTenure': '5+ YEARS ON JIJI',
      'seller': 'Amuwo Direct Motors',
      'phone': '0805 210 9942',
      'badge': 'crown',
      'imageUrl': 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=600',
      'specs': {
        'Make': 'Toyota',
        'Model': 'Land Cruiser Prado',
        'Year': '2008',
        'Color': 'Black',
      },
    },
    {
      'id': '4',
      'title': 'Hyundai Sonata 2021 Black',
      'price': '₦ 16,800,000',
      'negotiable': true,
      'condition': 'Foreign Used',
      'location': 'Lagos, Lekki',
      'sellerTenure': '5+ YEARS ON JIJI',
      'seller': 'Lekki Auto Vault',
      'phone': '0809 111 2234',
      'badge': 'verified',
      'imageUrl': 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=600',
      'specs': {
        'Make': 'Hyundai',
        'Model': 'Sonata',
        'Year': '2021',
        'Color': 'Black',
      },
    },
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            // Top Green Bar (Logo & Tagline + Location + Search Bar)
            Container(
              color: const Color(0xFF00B53F),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Branded Logo & Tagline at Top Left
                  Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Row(
                      children: [
                        Container(
                          width: 32,
                          height: 32,
                          padding: const EdgeInsets.all(4),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: const Icon(Icons.shield, color: Color(0xFF00B53F), size: 22),
                        ),
                        const SizedBox(width: 8),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: const [
                            Text(
                              'DIASPORA MALL',
                              style: TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.w900,
                                fontSize: 13,
                                letterSpacing: 0.5,
                              ),
                            ),
                            Text(
                              'Shop African. Sell globally. Trade with trust.',
                              style: TextStyle(
                                color: Color(0xFFE8F5E9),
                                fontSize: 9.5,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),

                  Row(
                    children: [
                      // Location Pill
                      GestureDetector(
                        onTap: _showLocationPicker,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Row(
                            children: [
                              Text(
                                _selectedCity,
                                style: const TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.black87,
                                ),
                              ),
                              const Icon(Icons.arrow_drop_down, size: 18),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),

                      // Search Pill
                      Expanded(
                        child: Container(
                          height: 38,
                          padding: const EdgeInsets.symmetric(horizontal: 10),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Row(
                            children: [
                              Expanded(
                                child: TextField(
                                  onChanged: (v) => setState(() => _searchQuery = v),
                                  decoration: const InputDecoration(
                                    hintText: 'I am looking for...',
                                    hintStyle: TextStyle(fontSize: 12, color: Colors.grey),
                                    border: InputBorder.none,
                                    isDense: true,
                                    contentPadding: EdgeInsets.zero,
                                  ),
                                ),
                              ),
                              const Icon(Icons.search, color: Colors.grey, size: 20),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 8),

                  // 4 Quick Chips
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        _buildQuickChip('🔍 Niche Intelligence', () => _selectCategory('Trending')),
                        const SizedBox(width: 6),
                        _buildQuickChip('💸 How to sell', () => _showInfo('How to sell', 'Tap SELL or Post ad, enter your product title and price, then publish your listing.')),
                        const SizedBox(width: 6),
                        _buildQuickChip('💻 Apply for job', () => _selectCategory('Services')),
                        const SizedBox(width: 6),
                        _buildQuickChip('🧺 How to buy', () => _showInfo('How to buy', 'Search for an item, open its listing, and contact the seller to arrange payment and delivery.')),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // Content
            Expanded(
              child: _buildBody(),
            ),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (idx) {
          if (idx == 2) {
            _showPostAdDialog();
          } else {
            setState(() => _currentIndex = idx);
          }
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), label: 'Home'),
          NavigationDestination(icon: Icon(Icons.bookmark_outline), label: 'Saved'),
          NavigationDestination(
            icon: Icon(Icons.add_circle, color: Color(0xFF00B53F), size: 36),
            label: 'SELL',
          ),
          NavigationDestination(icon: Icon(Icons.chat_outlined), label: 'Messages'),
          NavigationDestination(icon: Icon(Icons.person_outline), label: 'Profile'),
        ],
      ),
    );
  }

  Widget _buildQuickChip(String label, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: const Color(0xFFEDF0F5),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(
        label,
        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: Colors.black87),
      ),
      ),
    );
  }

  Future<void> _simulateRefresh() async {
    await Future.delayed(const Duration(milliseconds: 1200));
    setState(() {
      _products.insert(0, {
        'id': 'fresh-${DateTime.now().millisecondsSinceEpoch}',
        'title': 'Toyota Corolla 2020 LE Silver (Just Added)',
        'price': '₦ 11,500,000',
        'negotiable': true,
        'marketPrice': '₦ 12.0 M ~ 13.5 M',
        'condition': 'Foreign Used',
        'location': 'Lagos, Ikeja',
        'sellerTenure': '4+ YEARS ON JIJI',
        'seller': 'Ikeja Certified Wheels',
        'phone': '0802 918 3340',
        'badge': 'crown',
        'imageUrl': 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=600',
        'specs': {
          'Make': 'Toyota',
          'Model': 'Corolla LE',
          'Year': '2020',
          'Transmission': 'Automatic',
          'Color': 'Silver',
        },
      });
    });
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('✓ Database refreshed: Fresh listings updated!'),
          duration: Duration(seconds: 2),
          backgroundColor: Color(0xFF00B53F),
        ),
      );
    }
  }

  Widget _buildBody() {
    if (_currentIndex != 0) return _buildNavigationBody();
    return RefreshIndicator(
      color: const Color(0xFF00B53F),
      onRefresh: _simulateRefresh,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
        // 4-Column Category Grid (Screenshot 1 match)
        Container(
          color: Colors.white,
          padding: const EdgeInsets.all(12),
          child: GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 4,
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 0.85,
            ),
            itemCount: _categories.length,
            itemBuilder: (context, index) {
              final cat = _categories[index];
              return InkWell(
                onTap: () => _selectCategory(cat['name'] as String),
                borderRadius: BorderRadius.circular(16),
                child: Column(
                children: [
                  Container(
                    height: 52,
                    width: 52,
                    decoration: BoxDecoration(
                      color: const Color(0xFFEBF2F7),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Icon(cat['icon'] as IconData, color: cat['color'] as Color, size: 28),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    cat['name'] as String,
                    textAlign: TextAlign.center,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600),
                  ),
                ],
              ));
            },
          ),
        ),

        if (_selectedCategory != 'All' || _searchQuery.isNotEmpty)
          Padding(padding: const EdgeInsets.fromLTRB(14, 8, 14, 0), child: Row(children: [
            Expanded(child: Text(_searchQuery.isNotEmpty ? 'Search: $_searchQuery' : 'Category: $_selectedCategory', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold))),
            TextButton(onPressed: () => setState(() { _selectedCategory = 'All'; _searchQuery = ''; }), child: const Text('Clear')),
          ])),
        // Section Title: Trending ads & Price Filter
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                'Trending ads',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
              ),
              Row(
                children: [
                  OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      foregroundColor: const Color(0xFF00B53F),
                      side: const BorderSide(color: Color(0xFF00B53F)),
                    ),
                    onPressed: () {
                      setState(() => _showPriceFilter = !_showPriceFilter);
                    },
                    icon: const Icon(Icons.tune, size: 14),
                    label: Text(
                      _priceRange.start > 0 || _priceRange.end < 70000000
                          ? '₦${(_priceRange.start / 1000000).toStringAsFixed(0)}M-₦${(_priceRange.end / 1000000).toStringAsFixed(0)}M'
                          : 'Price Range',
                      style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold),
                    ),
                  ),
                  const SizedBox(width: 8),
                  const Icon(Icons.grid_view, size: 20, color: Colors.grey),
                ],
              ),
            ],
          ),
        ),

        // Interactive Price Range Slider Filter Panel
        if (_showPriceFilter)
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.grey.shade300),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Budget: ₦${(_priceRange.start / 1000000).toStringAsFixed(1)}M - ₦${(_priceRange.end / 1000000).toStringAsFixed(1)}M',
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Color(0xFF00B53F)),
                    ),
                    TextButton(
                      onPressed: () {
                        setState(() => _priceRange = const RangeValues(0, 70000000));
                      },
                      child: const Text('Reset', style: TextStyle(fontSize: 11, color: Colors.red)),
                    ),
                  ],
                ),
                RangeSlider(
                  values: _priceRange,
                  min: 0,
                  max: 70000000,
                  divisions: 70,
                  activeColor: const Color(0xFF00B53F),
                  inactiveColor: Colors.grey.shade200,
                  labels: RangeLabels(
                    '₦${(_priceRange.start / 1000000).toStringAsFixed(0)}M',
                    '₦${(_priceRange.end / 1000000).toStringAsFixed(0)}M',
                  ),
                  onChanged: (RangeValues values) {
                    setState(() => _priceRange = values);
                  },
                ),
              ],
            ),
          ),

        // 2-Column Products Grid (Screenshot 2 match)
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 10),
          child: GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              crossAxisSpacing: 8,
              mainAxisSpacing: 8,
              childAspectRatio: 0.72,
            ),
            itemCount: _visibleProducts.length,
            itemBuilder: (context, index) {
              final item = _visibleProducts[index];
              return _buildProductCard(item);
            },
          ),
        ),
      ],
    ),
  );
}

  Widget _buildNavigationBody() {
    if (_currentIndex == 1) {
      final saved = _products.where((p) => _savedProductIds.contains(p['id'])).toList();
      return _simpleListingPage('Saved items', saved, emptyMessage: 'No saved items yet. Tap the bookmark on any product to save it.');
    }
    if (_currentIndex == 3) {
      return ListView(padding: const EdgeInsets.all(16), children: [
        const Text('Messages', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        Card(child: ListTile(leading: const CircleAvatar(child: Icon(Icons.store)), title: const Text('Seller conversations'), subtitle: const Text('Your conversations with sellers will appear here.'), onTap: () => _showInfo('Messages', 'Messaging will be available when a seller conversation is started from a product listing.'))),
      ]);
    }
    if (_currentIndex == 4) {
      return ListView(padding: const EdgeInsets.all(16), children: [
        const Text('Profile', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        const Card(child: ListTile(leading: CircleAvatar(child: Icon(Icons.person)), title: Text('Diaspora Mall account'), subtitle: Text('Manage your seller and buyer activity.'))),
        Card(child: ListTile(leading: const Icon(Icons.add_box_outlined), title: const Text('My listings'), onTap: () => setState(() => _currentIndex = 0))),
        Card(child: ListTile(leading: const Icon(Icons.bookmark_outline), title: const Text('Saved items'), onTap: () => setState(() => _currentIndex = 1))),
        Card(child: ListTile(leading: const Icon(Icons.location_on_outlined), title: const Text('Marketplace location'), subtitle: Text(_selectedCity), onTap: _showLocationPicker)),
        Card(child: ListTile(leading: const Icon(Icons.help_outline), title: const Text('Help & support'), onTap: () => _showInfo('Help & support', 'Contact Diaspora Mall support for assistance.'))),
      ]);
    }
    return ListView(padding: const EdgeInsets.all(16), children: [
      const Text('Sell on Diaspora Mall', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
      const SizedBox(height: 8),
      const Text('Create a listing and reach buyers across the diaspora.'),
      const SizedBox(height: 16),
      FilledButton.icon(onPressed: _showPostAdDialog, icon: const Icon(Icons.add), label: const Text('Post an Ad')),
    ]);
  }

  Widget _simpleListingPage(String title, List<Map<String, dynamic>> items, {required String emptyMessage}) {
    return ListView(padding: const EdgeInsets.all(12), children: [
      Text(title, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
      const SizedBox(height: 12),
      if (items.isEmpty) Padding(padding: const EdgeInsets.symmetric(vertical: 48), child: Center(child: Text(emptyMessage, textAlign: TextAlign.center)))
      else GridView.builder(shrinkWrap: true, physics: const NeverScrollableScrollPhysics(), gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2, crossAxisSpacing: 8, mainAxisSpacing: 8, childAspectRatio: 0.72), itemCount: items.length, itemBuilder: (context, index) => _buildProductCard(items[index])),
    ]);
  }

  Widget _buildProductCard(Map<String, dynamic> item) {
    return GestureDetector(
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => ProductDetailView(item: item)),
        );
      },
      child: Card(
        color: Colors.white,
        elevation: 0.5,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Stack(
              children: [
                Image.network(
                  item['imageUrl'] as String,
                  height: 120,
                  width: double.infinity,
                  fit: BoxFit.cover,
                ),
                Positioned(
                  top: 6,
                  right: 6,
                  child: Material(
                    color: Colors.white.withOpacity(0.95),
                    shape: const CircleBorder(),
                    child: IconButton(
                      visualDensity: VisualDensity.compact,
                      iconSize: 18,
                      onPressed: () => _toggleSaved(item['id'] as String),
                      icon: Icon(_savedProductIds.contains(item['id']) ? Icons.bookmark : Icons.bookmark_border,
                          color: const Color(0xFF00B53F)),
                    ),
                  ),
                ),
                Positioned(
                  top: 6,
                  left: 6,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.95),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      item['sellerTenure'] as String,
                      style: const TextStyle(fontSize: 9, fontWeight: FontWeight.bold),
                    ),
                  ),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.all(8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item['price'] as String,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF00B53F),
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    item['title'] as String,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      const Icon(Icons.location_on, size: 12, color: Colors.grey),
                      const SizedBox(width: 2),
                      Expanded(
                        child: Text(
                          item['location'] as String,
                          style: const TextStyle(fontSize: 10, color: Colors.grey),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showLocationPicker() {
    showModalBottomSheet(
      context: context,
      builder: (ctx) => ListView(
        children: [
          ListTile(title: const Text('All Nigeria 🇳🇬'), onTap: () { setState(() => _selectedCity = 'All Nigeria'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Lagos 🇳🇬'), onTap: () { setState(() => _selectedCity = 'Lagos'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Abuja 🇳🇬'), onTap: () { setState(() => _selectedCity = 'Abuja'); Navigator.pop(ctx); }),
          ListTile(title: const Text('Accra, Ghana 🇬🇭'), onTap: () { setState(() => _selectedCity = 'Accra'); Navigator.pop(ctx); }),
          ListTile(title: const Text('London, UK 🇬🇧'), onTap: () { setState(() => _selectedCity = 'London'); Navigator.pop(ctx); }),
        ],
      ),
    );
  }
}

class ProductDetailView extends StatelessWidget {
  final Map<String, dynamic> item;

  const ProductDetailView({super.key, required this.item});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF00B53F),
        elevation: 1,
        title: const Text(
          'Home page',
          style: TextStyle(color: Color(0xFF00B53F), fontSize: 15, fontWeight: FontWeight.bold),
        ),
        actions: [
          IconButton(icon: const Icon(Icons.share, color: Colors.black87), onPressed: () {}),
          IconButton(icon: const Icon(Icons.bookmark_outline, color: Colors.black87), onPressed: () {}),
          const SizedBox(width: 8),
        ],
      ),
      body: ListView(
        children: [
          Image.network(
            item['imageUrl'] as String,
            height: 250,
            width: double.infinity,
            fit: BoxFit.cover,
          ),
          Container(
            color: Colors.white,
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(item['location'] as String, style: const TextStyle(fontSize: 12, color: Colors.grey)),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(color: Colors.grey.shade100, borderRadius: BorderRadius.circular(4)),
                      child: const Text('Promoted', style: TextStyle(fontSize: 10, color: Colors.black54)),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(item['title'] as String, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                Text(item['price'] as String, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Color(0xFF00B53F))),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton.icon(
                        style: OutlinedButton.styleFrom(
                          foregroundColor: const Color(0xFF00B53F),
                          side: const BorderSide(color: Color(0xFF00B53F), width: 1.5),
                        ),
                        onPressed: () {},
                        icon: const Icon(Icons.chat),
                        label: const Text('Chat on WhatsApp'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: const Color(0xFF00B53F),
                          foregroundColor: Colors.white,
                        ),
                        onPressed: () {},
                        icon: const Icon(Icons.phone),
                        label: const Text('Show contact'),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
