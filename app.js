/* ==========================================================================
   OzKala Creations — Storefront Application Logic (app.js)
   Handles logo rendering, currency conversion, catalog filtering/sorting,
   personalisation modals, shopping bag state, FAQs, and navigation.
   ========================================================================== */

(function () {
  'use strict';

  // Geoapify address autocomplete. Create a free key at https://myprojects.geoapify.com/
  // Replace the placeholder, then restrict the key to your storefront's HTTP referrer(s).
  const GEOAPIFY_API_KEY = '90a257e06de04562b0bda8ab4d821079';

  // Google Apps Script web app endpoint for order submissions.
  const ORDER_ENDPOINT = 'https://script.google.com/macros/s/AKfycbx9_nYqtMTDee6Aab2F2J9fwLsSQMHbhknSh2gXDuGWQhBm4fdjONbZ7WRN4r9gDSji/exec';
  const PRODUCT_CODES = {
    'ankhi-jhyal-key-hanger': 'OZ-WD-001',
    'pagoda-desk-figurine': 'OZ-WD-002',
    'himalayan-car-charm': 'OZ-WC-001',
    'botanical-wood-earrings': 'OZ-WC-002',
    'heritage-bookmark': 'OZ-WC-003',
    'custom-photo-keychain': 'OZ-KM-001',
    'fridge-magnet-keepsake': 'OZ-KM-002',
    'family-photo-portrait': 'OZ-PK-001',
    'personalised-car-charm': 'OZ-WC-004',
    'custom-bookmark': 'OZ-WC-005',
    'personalised-bookmark': 'OZ-WC-005',
    'personalised-keychain': 'OZ-KM-003',
    'personalised-fridge-magnet': 'OZ-KM-004',
    'personalised-key-hanger': 'OZ-WD-003',
    'personalised-desk-figurine': 'OZ-WD-004',
    'coasters': 'OZ-WD-005',
    'personalised-coasters': 'OZ-WD-006',
    'personalised-birthday-cake-topper': 'OZ-CE-001',
    'personalised-wedding-cake-topper': 'OZ-CE-002',
    'personalised-anniversary-cake-topper': 'OZ-CE-003',
    'special-celebration-cake-topper': 'OZ-CE-004'
  };

  /**
   * Renders the OzKala Creations SVG logo in dark ('#1F1914') or light ('#FAF6F0') theme.
   * @param {'dark'|'light'} theme
   * @returns {string}
   */
  function getOzKalaLogoSVG(theme = 'dark') {
    const lightLogo = theme === 'light' ? ' ozkala-logo-light' : '';
    return `<img src="images/ozkala-creations-logo.png" alt="OzKala Creations" class="ozkala-brand-logo${lightLogo}" />`;
  }

  /* ------------------------------------------------------------------------
     Currency & Formatting Helpers
     ------------------------------------------------------------------------ */
  const CURRENCIES = {
    AUD: { symbol: 'AUD $', rate: 1, label: 'Australia (AUD $)' },
    CAD: { symbol: 'CAD $', rate: 0.91, label: 'Canada (CAD $)' },
    NZD: { symbol: 'NZD $', rate: 1.09, label: 'New Zealand (NZD $)' },
    GBP: { symbol: 'GBP £', rate: 0.52, label: 'United Kingdom (GBP £)' },
    USD: { symbol: 'USD $', rate: 0.66, label: 'United States (USD $)' }
  };

  let currentCurrency = 'AUD';

  function formatPrice(amountAUD) {
    try {
      const c = CURRENCIES[currentCurrency] || CURRENCIES.AUD;
      return `${c.symbol}${(Number(amountAUD || 0) * c.rate).toFixed(2)}`;
    } catch (err) {
      return `AUD $${Number(amountAUD || 0).toFixed(2)}`;
    }
  }

  function escapeHTML(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------------
     Catalog & Personalisation Configuration
     ------------------------------------------------------------------------ */
  const OCCASIONS = [
    'Dashain',
    'Bhaitika',
    'Tihar',
    'Rakshya Bandhan',
    "Father's Day",
    "Mother's Day",
    'Birthday',
    'Anniversary',
    'Graduation',
    'Housewarming'
  ];

  const ENGRAVING_FINISHES = [
    { id: 'natural', label: 'Natural Engraving', badge: '+$0 AUD' },
    { id: 'dark', label: 'Dark Deep-Burn', badge: '+$5 AUD' }
  ];

  const PORTRAIT_SIZES = [
    { id: 'small', label: 'Small (15×20 cm)', deltaAUD: 0 },
    { id: 'medium', label: 'Medium (20×30 cm)', deltaAUD: 15 },
    { id: 'large', label: 'Large (30×40 cm)', deltaAUD: 35 }
  ];

  const FREE_TEXT_CHAR_LIMIT = 25;

  const COLLECTION_META = {
    'wall-desk-decor': {
      title: 'Wall & Desk Decor',
      desc: 'Laser-cut 3mm basswood plywood key hangers, desk & dashboard figurines, and architectural plaques inspired by Himalayan timbercraft.',
      subtypes: ['Key Hangers', 'Desk & Dashboard Figurines', 'Coasters', 'Plaques & Signs']
    },
    'wearables-charms': {
      title: 'Wearables & Charms',
      desc: 'Featherlight 3mm basswood plywood earrings, rear-view car charms, and page-marking bookmarks.',
      subtypes: ['Earrings', 'Car Charms', 'Bookmarks']
    },
    'keychains-magnets': {
      title: 'Keychains & Magnets',
      desc: 'Everyday carry 3mm basswood plywood keychains and magnetic keepsakes, with separate personalised versions available.',
      subtypes: ['Keychains', 'Fridge Magnets']
    },
    'portraits-keepsakes': {
      title: 'Portraits & Keepsakes',
      desc: 'High-detail laser-engraved 3mm basswood plywood photo portraits available in Small, Medium, and Large sizes.',
      subtypes: ['Portraits']
    },
    'celebration-events': {
      title: 'Celebration & Events',
      desc: 'Thoughtful laser-cut and personalised details for birthdays, weddings, anniversaries, and special celebrations.',
      subtypes: ['Cake Toppers']
    },
    'catalog': {
      title: 'Catalog',
      desc: 'All OzKala Creations 3mm basswood plywood pieces in one place. Filter by occasion, product type, availability, or price.',
      subtypes: [
        'Key Hangers',
        'Desk & Dashboard Figurines',
        'Coasters',
        'Plaques & Signs',
        'Earrings',
        'Car Charms',
        'Bookmarks',
        'Keychains',
        'Fridge Magnets',
        'Portraits',
        'Cake Toppers'
      ]
    },
    'personalised-gifts': {
      title: 'Personalised Gifts',
      desc: 'Thoughtful keepsakes made uniquely yours with custom text engraving or a personalised portrait photo.',
      subtypes: ['Personalised Car Charms', 'Personalised Bookmarks', 'Personalised Keychains', 'Personalised Fridge Magnets', 'Personalised Key Hangers', 'Personalised Desk & Dashboard Figurines', 'Personalised Coasters', 'Portraits', 'Personalised Cake Toppers']
    }
  };

  /**
   * Product photos live in images/products/<product-id>/. Each product has
   * three gallery slots: main image, alternate angle, and close-up detail.
   * Add or edit a product's `gallery` array to point at your uploaded JPG,
   * PNG, or WebP files. The first gallery image is used on collection cards.
   */
  const PRODUCTS = [
    {
      id: 'ankhi-jhyal-key-hanger',
      title: 'Ankhi Jhyal Carved Key Hanger',
      image: 'images/wall-desk-decor/ankhi-jhyal-key-hanger-placeholder.svg',
      videoUrl: 'videos/ankhi-jhyal-key-hanger-sample.mp4',
      darkImage: null,
      category: 'wall-desk-decor',
      productType: 'Key Hangers',
      priceAUD: 44.99,
      compareAtAUD: 54.99,
      sale: true,
      inStock: true,
      defaultPreviewText: 'SHREE GANESH',
      occasions: ['Housewarming', 'Dashain', 'Tihar'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'key-hanger',
      description: 'Intricate Newari lattice key hanger crafted from 3mm basswood plywood with 5 brass hooks and a ready-made decorative nameplate.',
      shortDescription: "A Newari-inspired Ankhi Jhyal key hanger with five brass hooks.",
      longDescription: "Inspired by traditional Newari window latticework, this 3mm basswood plywood key hanger combines decorative carving with everyday function. It includes five brass hooks and a ready-made decorative nameplate. Choose the finish shown in the product options.",
},{
      
      id: 'ganesha-cutout-charm',
      title: 'Ganesha Cutout Car Charm & Pendant',
      image: 'images/wearables-charms/hanuman-cutout-charm-1.jpg',
      images: [
        'images/wearables-charms/ganesha-cutout-charm-1.jpg',
        'images/wearables-charms/ganesha-cutout-charm-2.jpg'
      ],
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Car Charms',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'शुभ यात्रा',
      occasions: ['Birthday', 'Graduation', 'Dashain'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'charm',
      description: 'Rear-view mirror 3mm basswood plywood car charm with woven cord and laser engraving.',
      shortDescription: "A lightweight basswood charm for your rear-view mirror or as a pendant.",
      longDescription: "This lightweight 3mm basswood plywood charm is designed to hang from a vehicle rear-view mirror or be worn as a pendant. It includes a woven cord and laser-engraved detailing.",
},
    {
      
      id: 'hanuman-cutout-charm',
      title: 'Hanuman Cutout Car Charm & Pendant',
      image: 'images/wearables-charms/hanuman-cutout-charm-1.jpg',
      images: [
        'images/wearables-charms/hanuman-cutout-charm-1.jpg',
        'images/wearables-charms/hanuman-cutout-charm-2.jpg'
      ],
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Car Charms',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'शुभ यात्रा',
      occasions: ['Birthday', 'Graduation', 'Dashain'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'charm',
      description: 'Rear-view mirror 3mm basswood plywood car charm with woven cord and laser engraving.',
      shortDescription: "A lightweight basswood charm for your rear-view mirror or as a pendant.",
      longDescription: "This lightweight 3mm basswood plywood charm is designed to hang from a vehicle rear-view mirror or be worn as a pendant. It includes a woven cord and laser-engraved detailing.",
},
    {
      id: 'om-namah-sivaya-cutout-charm-1',
      title: 'Om Namah Sivaya Cutout Car Charm & Pendant 1',
      image: 'images/wearables-charms/om-namah-sivaya-cutout-charm-1.jpg',
      images: [
        'images/wearables-charms/om-namah-sivaya-cutout-charm-1.jpg',
        'images/wearables-charms/om-namah-sivaya-cutout-charm-2.jpg'
      ],
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Car Charms',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'शुभ यात्रा',
      occasions: ['Birthday', 'Graduation', 'Dashain'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'charm',
      description: 'Rear-view mirror 3mm basswood plywood car charm with woven cord and laser engraving.',
      shortDescription: "A lightweight basswood charm for your rear-view mirror or as a pendant.",
      longDescription: "This lightweight 3mm basswood plywood charm is designed to hang from a vehicle rear-view mirror or be worn as a pendant. It includes a woven cord and laser-engraved detailing.",
},
    {
      id: 'om-namah-sivaya-cutout-charm-2',
      title: 'Om Namah Sivaya Cutout Car Charm & Pendant 2',
      image: 'images/wearables-charms/om-namah-sivaya-cutout-charm-3.jpg',
      images: [
        'images/wearables-charms/om-namah-sivaya-cutout-charm-3.jpg',
        'images/wearables-charms/om-namah-sivaya-cutout-charm-4.jpg'
      ],
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Car Charms',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'शुभ यात्रा',
      occasions: ['Birthday', 'Graduation', 'Dashain'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'charm',
      description: 'Rear-view mirror 3mm basswood plywood car charm with woven cord and laser engraving.',
      shortDescription: "A lightweight basswood charm for your rear-view mirror or as a pendant.",
      longDescription: "This lightweight 3mm basswood plywood charm is designed to hang from a vehicle rear-view mirror or be worn as a pendant. It includes a woven cord and laser-engraved detailing.",
},
    {
      id: 'kal-bhairab-cutout-charm',
      title: 'Kaal Bhairab Cutout Car Charm & Pendant',
      image: 'images/wearables-charms/kal-bhairab-cutout-charm-1.jpg',
      images: [
        'images/wearables-charms/kal-bhairab-cutout-charm-1.jpg',
        'images/wearables-charms/kal-bhairab-cutout-charm-2.jpg'
      ],
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Car Charms',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'शुभ यात्रा',
      occasions: ['Birthday', 'Graduation', 'Dashain'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'charm',
      description: 'Rear-view mirror 3mm basswood plywood car charm with woven cord and laser engraving.',
      shortDescription: "A lightweight basswood charm for your rear-view mirror or as a pendant.",
      longDescription: "This lightweight 3mm basswood plywood charm is designed to hang from a vehicle rear-view mirror or be worn as a pendant. It includes a woven cord and laser-engraved detailing.",
},
    {
      id: 'leaf-earrings',
      title: 'Leaf Earrings',
      image: 'images/wearables-charms/leaf-flower-earrings-1.jpg',
      images: [
        'images/wearables-charms/leaf-flower-earrings-1.jpg',
        'images/wearables-charms/leaf-flower-earrings-2.jpg'
      ],
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Earrings',
      priceAUD: 14.99,
      sale: false,
      inStock: true,
      defaultPreviewText: 'OZKALA',
      occasions: ["Mother's Day", 'Birthday', 'Tihar', 'Bhaitika', 'Anniversary'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'earrings',
      description: 'Ultra-lightweight laser-cut 3mm basswood plywood earrings finished with hypoallergenic surgical steel hooks.',
          shortDescription: "Lightweight laser-cut basswood earrings with surgical steel hooks.",
      longDescription: "These ultra-lightweight earrings are laser-cut from 3mm basswood plywood and finished with hypoallergenic surgical steel hooks. The detailed cut-out pattern gives each pair a distinctive handcrafted look.",
},
    {
      id: 'turtle-earrings',
      title: 'Turtle Earrings',
      image: 'images/wearables-charms/turtle-earrings-1.jpg',
      images: [
        'images/wearables-charms/turtle-earrings-1.jpg',
        'images/wearables-charms/turtle-earrings-2.jpg'
      ],
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Earrings',
      priceAUD: 14.99,
      sale: false,
      inStock: true,
      defaultPreviewText: 'OZKALA',
      occasions: ["Mother's Day", 'Birthday', 'Tihar', 'Bhaitika', 'Anniversary'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'earrings',
      description: 'Ultra-lightweight laser-cut 3mm basswood plywood earrings finished with hypoallergenic surgical steel hooks.',
          shortDescription: "Lightweight laser-cut basswood earrings with surgical steel hooks.",
      longDescription: "These ultra-lightweight earrings are laser-cut from 3mm basswood plywood and finished with hypoallergenic surgical steel hooks. The detailed cut-out pattern gives each pair a distinctive handcrafted look.",
},
{
      id: 'dolphin-earrings',
      title: 'Dolphin Earrings',
      image: 'images/wearables-charms/dolphin-earrings-1.jpg',
      images: [
        'images/wearables-charms/dolphin-earrings-1.jpg',
        'images/wearables-charms/dolphin-earrings-2.jpg'
      ],
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Earrings',
      priceAUD: 14.99,
      sale: false,
      inStock: true,
      defaultPreviewText: 'OZKALA',
      occasions: ["Mother's Day", 'Birthday', 'Tihar', 'Bhaitika', 'Anniversary'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'earrings',
      description: 'Ultra-lightweight laser-cut 3mm basswood plywood earrings finished with hypoallergenic surgical steel hooks.',
          shortDescription: "Lightweight laser-cut basswood earrings with surgical steel hooks.",
      longDescription: "These ultra-lightweight earrings are laser-cut from 3mm basswood plywood and finished with hypoallergenic surgical steel hooks. The detailed cut-out pattern gives each pair a distinctive handcrafted look.",
},
    {
      id: 'personalised-keychain',
      title: 'Custom Engraved Keychain',
      image: 'images/products/personalised-keychain/custom-engraved-keychain-1.jpg',
      images: [
        'images/products/personalised-keychain/custom-engraved-keychain-1.jpg',
        'images/products/personalised-keychain/custom-engraved-keychain-2.jpg',
        'images/products/personalised-keychain/custom-engraved-keychain-3.jpg',
        'images/products/personalised-keychain/custom-engraved-keychain-4.jpg',
        'images/products/personalised-keychain/custom-engraved-keychain-5.jpg'
      ],
      darkImage: null,
      category: 'keychains-magnets',
      productType: 'Keychains',
      priceAUD: 11.99,
      compareAtAUD: 14.99,
      sale: true,
      inStock: true,
      isPersonalised: true,
      defaultPreviewText: 'KATHMANDU',
      occasions: ["Father's Day", 'Anniversary', 'Rakshya Bandhan', 'Bhaitika'],
      materials: [{ name: '6mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'keychain',
      description: 'Pocket-sized 6mm basswood plywood keychain with stainless split ring and ready-made decorative engraving.',
          shortDescription: "A compact engraved basswood keychain with a stainless split ring.",
      longDescription: "A pocket-sized keychain made from 6mm basswood plywood, supplied with a stainless split ring. The product detail page lets you select the available finish and add your engraving text.",
},
    {
      id: 'fridge-magnet-keepsake',
      title: 'Nepal Flag Engraved Fridge Magnet',
      image: 'images/keychains-magnets/nepal-flag-fridge-magnet-1.jpg',
      images: [
        'images/keychains-magnets/nepal-flag-fridge-magnet-1.jpg',
        'images/keychains-magnets/nepal-flag-fridge-magnet-2.jpg'
      ],
      darkImage: null,
      category: 'keychains-magnets',
      productType: 'Fridge Magnets',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'HOME SWEET HOME',
      occasions: ['Housewarming', "Mother's Day", 'Tihar'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'magnet',
      description: 'Magnet-backed 3mm basswood plywood keepsake featuring crisp laser-etched artwork.',
          shortDescription: "A decorative basswood keepsake with a magnet backing.",
      longDescription: "A 3mm basswood plywood keepsake with a magnet backing, designed for display on a fridge or other magnetic surface. Its laser-etched artwork makes it a practical small gift.",
},
    {
      id: 'ganesha-desk-idol',
      title: 'Tiered Ganesha Desk & Dashboard Idol',
      image: 'images/wall-desk-decor/ganesha-framed-1.jpg',
      images: [
        'images/wall-desk-decor/ganesha-framed-1.jpg',
        'images/wall-desk-decor/ganesha-framed-2.jpg',
        'images/wall-desk-decor/ganesha-framed-3.jpg',
        'images/wall-desk-decor/ganesha-framed-4.jpg'
      ],
      darkImage: null,
      category: 'wall-desk-decor',
      productType: 'Desk & Dashboard Figurines',
      priceAUD: 19.99,
      sale: false,
      inStock: true,
      defaultPreviewText: 'ॐ शान्ति',
      occasions: ['Dashain', 'Tihar', 'Graduation', 'Housewarming'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'idol',
      shortDescription: 'A beautifully layered Ganesha idol, designed for desks, shelves and car dashboards.',
      longDescription: 'This tiered Ganesha desk and dashboard idol is crafted from 3mm basswood plywood. Its layered design creates depth and detail, making it a thoughtful decorative piece for your home, office or vehicle.',
      description: 'Freestanding layered 3mm basswood plywood figurine designed for desks, shelves, or car dashboards.'
    },
    {
      id: 'hanuman-desk-idol',
      title: 'Tiered Hanuman Desk & Dashboard Idol',
      image: 'images/wall-desk-decor/hanuman-framed-1.jpg',
      images: [
        'images/wall-desk-decor/hanuman-framed-1.jpg',
        'images/wall-desk-decor/hanuman-framed-2.jpg',
        'images/wall-desk-decor/hanuman-framed-3.jpg'
      ],
      darkImage: null,
      category: 'wall-desk-decor',
      productType: 'Desk & Dashboard Figurines',
      priceAUD: 19.99,
      sale: false,
      inStock: true,
      defaultPreviewText: 'ॐ शान्ति',
      occasions: ['Dashain', 'Tihar', 'Graduation', 'Housewarming'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'idol',
      shortDescription: 'A beautifully layered Hanuman idol, designed for desks, shelves and car dashboards.',
      longDescription: 'This tiered Hanuman desk and dashboard idol is crafted from 3mm basswood plywood. Its layered design creates depth and detail, making it a thoughtful decorative piece for your home, office or vehicle.',
      description: 'Freestanding layered 3mm basswood plywood figurine designed for desks, shelves, or car dashboards.'
    },
    {
      id: 'seven-horses-plaque',
      title: 'Seven Horses Wall Plaque',
      image: 'images/wall-desk-decor/seven-horses-1.jpg',
      images: [
        'images/wall-desk-decor/seven-horses-1.jpg',
        'images/wall-desk-decor/seven-horses-2.jpg'
      ],
      darkImage: null,
      category: 'wall-desk-decor',
      productType: 'Plaques & Signs',
      priceAUD: 49.99,
      sale: false,
      inStock: true,
      defaultPreviewText: 'ॐ शान्ति',
      occasions: ['Dashain', 'Tihar', 'Graduation', 'Housewarming'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'idol',
      shortDescription: 'A beautifully carved Seven Lucky Horses plaque, designed for walls.',
      longDescription: 'This Engraved Seven Horses wall plaque is crafted from 3mm basswood plywood. It is a thoughtful decorative piece for your home.',
      description: 'Freestanding layered 3mm basswood plywood figurine designed for desks, shelves, or car dashboards.'
    },
    {
      id: 'om-mane-padme-hum-bookmark',
      title: 'Om Mane Padme Hum Bookmark',
      image: 'images/wearables-charms/om-mane-padme-hum-bookmark-1.jpg',
      images: [
        'images/wall-desk-decor/om-mane-padme-hum-bookmark-1.jpg',
        'images/wall-desk-decor/om-mane-padme-hum-bookmark-2.jpg'
      ],
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Bookmarks',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'READ & CREATE',
      occasions: ['Graduation', 'Birthday', 'Bhaitika', 'Rakshya Bandhan'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'bookmark',
      description: 'Slim 3mm basswood plywood bookmark with tassel and ready-made decorative engraving.',
      shortDescription: "A slim basswood-pillar bookmark with a tassel.",
      longDescription: "A slim 3mm basswood plywood bookmark featuring a carved-pillar-inspired design and tassel. Its lightweight profile makes it suitable for everyday reading and gifting.",
},
    {
      id: 'photo-portrait',
      title: 'Laser-Engraved Photo Portrait',
      image: 'images/portraits-keepsakes/laser-engraved-portrait-1.jpg',
      images: [
        'images/portraits-keepsakes/laser-engraved-portrait-11.jpg',
        'images/portraits-keepsakes/laser-engraved-portrait-12.jpg',
        'images/portraits-keepsakes/laser-engraved-portrait-13.jpg'
      ],
      videoUrl: 'videos/laser-engraved-portrait.MP4',
      darkImage: null,
      category: 'portraits-keepsakes',
      productType: 'Portraits',
      priceAUD: 24.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      hasSizes: true,
      defaultPreviewText: 'FOREVER FAMILY',
      occasions: ['Anniversary', "Mother's Day", "Father's Day", 'Dashain'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'portrait',
      description: 'Photo-grade 0.05mm laser-engraved 3mm basswood plywood portrait with stand and custom caption.',
      shortDescription: "A photo-engraved basswood portrait with a display stand and caption.",
      longDescription: "Your supplied photograph is converted into a high-detail laser engraving on 3mm basswood plywood. The portrait includes a stand and custom caption, with Small, Medium and Large size options.",
}
  ];

  // Personalised cake toppers: text engraving only, with no finish surcharge.
  const CAKE_TOPPER_PLACEHOLDER = 'images/celebration-events/celebration-events-placeholder.svg';
  PRODUCTS.push(
    {
      id: 'personalised-birthday-cake-topper',
      title: 'Personalised Birthday Cake Topper',
      image: 'images/celebration-events/personalised-nepali-birthday-cake-topper-1.jpg',
      images: [
        'images/celebration-events/personalised-nepali-birthday-cake-topper-1.jpg',
        'images/celebration-events/personalised-nepali-birthday-cake-topper-2.jpg'
      ],
      category: 'celebration-events',
      productType: 'Cake Toppers',
      collectionSubtype: 'Cake Toppers',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      isPersonalised: true,
      textPersonalisation: true,
      textOnlyEngraving: true,
      photoUpload: false,
      personalisationMode: false,
      defaultPreviewText: 'HAPPY BIRTHDAY',
      occasions: ['Birthday'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'cake-topper',
      description: 'A personalised birthday cake topper with your chosen text engraved on a laser-cut wooden design.',
      shortDescription: 'Celebrate their special day with a cake topper personalised with your own wording.',
      longDescription: 'A laser-cut 3mm basswood plywood birthday cake topper, personalised with your chosen name or short message. Text engraving only; up to 25 characters. Dark Deep-Burn and image engraving are not available for this product.'
    },
    {
      id: 'personalised-wedding-cake-topper',
      title: 'Personalised Wedding Cake Topper',
      image: 'images/celebration-events/personalised-wedding-cake-topper-1.jpg',
      images: [
        'images/celebration-events/personalised-wedding-cake-topper-1.jpg',
        'images/celebration-events/personalised-wedding-cake-topper-2.jpg'
      ],
      category: 'celebration-events',
      productType: 'Cake Toppers',
      collectionSubtype: 'Cake Toppers',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      isPersonalised: true,
      textPersonalisation: true,
      textOnlyEngraving: true,
      photoUpload: false,
      personalisationMode: false,
      defaultPreviewText: 'JUST MARRIED',
      occasions: ['Wedding', 'Anniversary'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'cake-topper',
      description: 'A personalised wedding cake topper with your chosen names or wording.',
      shortDescription: 'Add a personal touch to your wedding cake with custom text.',
      longDescription: 'A laser-cut 3mm basswood plywood wedding cake topper, personalised with your chosen names or short message. Text engraving only; up to 25 characters. Dark Deep-Burn and image engraving are not available for this product.'
    },
    {
      id: 'personalised-anniversary-cake-topper',
      title: 'Personalised Anniversary Cake Topper',
      image: 'images/celebration-events/personalised-anniversary-cake-topper-1.jpg',
      images: [
        'images/celebration-events/personalised-anniversary-cake-topper-1.jpg',
        'images/celebration-events/personalised-anniversary-cake-topper-2.jpg'
      ],
      category: 'celebration-events',
      productType: 'Cake Toppers',
      collectionSubtype: 'Cake Toppers',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      isPersonalised: true,
      textPersonalisation: true,
      textOnlyEngraving: true,
      photoUpload: false,
      personalisationMode: false,
      defaultPreviewText: 'HAPPY ANNIVERSARY',
      occasions: ['Anniversary'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'cake-topper',
      description: 'A personalised anniversary cake topper for a memorable celebration.',
      shortDescription: 'Mark a special milestone with a cake topper personalised with your wording.',
      longDescription: 'A laser-cut 3mm basswood plywood anniversary cake topper, personalised with your chosen names, date or short message. Text engraving only; up to 25 characters. Dark Deep-Burn and image engraving are not available for this product.'
    },
    {
      id: 'special-celebration-cake-topper',
      title: 'Special Celebration Cake Topper',
      image: 'images/celebration-events/personalised-celebration-cake-topper-1.jpg',
      images: [
        'images/celebration-events/personalised-celebration-cake-topper-1.jpg',
        'images/celebration-events/personalised-celebration-cake-topper-2.jpg'
      ],
      category: 'celebration-events',
      productType: 'Cake Toppers',
      collectionSubtype: 'Cake Toppers',
      priceAUD: 9.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      isPersonalised: true,
      textPersonalisation: true,
      textOnlyEngraving: true,
      photoUpload: false,
      personalisationMode: false,
      defaultPreviewText: 'CELEBRATE',
      occasions: ['Birthday', 'Anniversary', 'Graduation', 'Housewarming'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'cake-topper',
      description: 'A custom-text cake topper for birthdays, milestones and other special occasions.',
      shortDescription: 'Make any occasion extra special with your own engraved wording.',
      longDescription: 'A laser-cut 3mm basswood plywood cake topper for special celebrations, personalised with your chosen short message. Text engraving only; up to 25 characters. Dark Deep-Burn and image engraving are not available for this product.'
    }
  );

  // Separate standard designs from customer-personalised versions.
  // New personalised variants initially inherit the matching standard product price.
  const productById = id => PRODUCTS.find(product => product.id === id);
  const addPersonalisedVariant = (sourceId, id, title, productType, descriptions = {}) => {
    const source = productById(sourceId);
    // Keep the storefront alive if a source product is renamed or removed.
    if (!source) {
      console.error(`Unable to create personalised product "${id}": source product "${sourceId}" was not found.`);
      return;
    }
    // Each personalised item has its own independent image folder. Do not inherit
    // the ready-made product's image/images/gallery fields when creating the variant.
    const variantImages = [1, 2, 3].map(index => `images/products/${id}/image-${index}.svg`);
    PRODUCTS.push({
      ...source,
      id,
      title,
      productType,
      image: variantImages[0],
      images: variantImages,
      gallery: variantImages,
      isPersonalised: true,
      defaultPreviewText: 'YOUR TEXT',
      description: `${source.description} Available with your own custom engraving (up to ${FREE_TEXT_CHAR_LIMIT} characters).`,
      shortDescription: descriptions.short || `${title} with your own personal touch.`,
      longDescription: descriptions.long || `${source.longDescription || source.description} Personalise this item with your chosen engraving (up to ${FREE_TEXT_CHAR_LIMIT} characters).`
    });
  };
  PRODUCTS.forEach(product => {
    product.isPersonalised = product.isPersonalised === true || product.artType === 'portrait';
    product.collectionSubtype = product.productType;
  });
  addPersonalisedVariant('himalayan-car-charm', 'personalised-car-charm', 'Personalised Car Charm', 'Personalised Car Charms', { short: "A basswood car charm personalised with your chosen short engraving.", long: "A lightweight 3mm basswood plywood charm for a rear-view mirror or pendant. Add a name, date or short phrase of up to 25 characters to make it your own." });
  addPersonalisedVariant('heritage-bookmark', 'personalised-bookmark', 'Personalised Bookmark', 'Personalised Bookmarks', { short: "A basswood bookmark personalised with your chosen text or uploaded image.", long: "A slim 3mm basswood plywood bookmark with tassel. Choose Text Engraving for a name or short phrase of up to 25 characters, or Image Engraving to upload your own JPG, PNG or WebP image." });
  addPersonalisedVariant('fridge-magnet-keepsake', 'personalised-fridge-magnet', 'Personalised Fridge Magnet', 'Personalised Fridge Magnets', { short: "A magnet-backed basswood keepsake with your custom engraving.", long: "A magnet-backed 3mm basswood plywood keepsake personalised with a name, date or short message of up to 25 characters." });
  addPersonalisedVariant('ankhi-jhyal-key-hanger', 'personalised-key-hanger', 'Personalised Key Hanger', 'Personalised Key Hangers', { short: "A Newari-inspired key hanger with your own short engraved message.", long: "A Newari-inspired 3mm basswood plywood key hanger with five brass hooks. Add a short personal engraving of up to 25 characters to make the piece your own." });
  addPersonalisedVariant('ganesha-desk-idol', 'personalised-desk-figurine', 'Personalised Desk & Dashboard Figurine', 'Personalised Desk & Dashboard Figurines', { short: "A layered desk or dashboard figurine with custom engraving.", long: "A freestanding layered 3mm basswood plywood figurine for desks, shelves or dashboards. Add a short custom engraving of up to 25 characters." });
  ['personalised-car-charm','personalised-fridge-magnet','personalised-key-hanger','personalised-desk-figurine'].forEach(id => {
    const p = productById(id); if (p) { p.personalisationMode = true; p.photoUpload = false; p.textPersonalisation = false; }
  });
  ['personalised-bookmark','personalised-keychain'].forEach(id => {
    const p = productById(id);
    if (p) { p.personalisationMode = true; p.photoUpload = false; p.textPersonalisation = false; }
  });
  PRODUCTS.push({
    id: 'coffee-cup-heart-coasters',
    title: 'Coffee Cup Heart Coasters',
    image: 'images/wall-desk-decor/coffee-cup-heart-coasters-1.jpg',
    gallery: [
      'images/wall-desk-decor/coffee-cup-heart-coasters-1.jpg',
      'images/wall-desk-decor/coffee-cup-heart-coasters-2.jpg',
      'images/wall-desk-decor/coffee-cup-heart-coasters-3.jpg'
    ],
    darkImage: null,
    category: 'wall-desk-decor',
    productType: 'Coasters',
    priceAUD: 17.99,
    compareAtAUD: null,
    sale: false,
    inStock: true,
    isPersonalised: false,
    defaultPreviewText: '',
    occasions: ['Housewarming', "Mother's Day", "Father's Day", 'Birthday'],
    materials: [{ name: '3mm Cork', hex: '#D2A674' }],
    artType: 'coaster',
    description: 'Decorative 3mm cork coasters featuring ready-made designs. Comes in a set of four.',
    shortDescription: "Ready-made decorative designs on 3mm cork coasters.",
    longDescription: "These decorative coasters are made from 3mm cork and feature ready-made engraved designs. This is the ready-made coaster option; choose one of the separate personalised coaster products to supply your own image or text.",
});
PRODUCTS.push({
    id: 'espresso-yourself-coasters',
    title: 'Espresso Yourself Coasters',
    image: 'images/wall-desk-decor/espresso-yourself-coasters-1.jpg',
    gallery: [
      'images/wall-desk-decor/espresso-yourself-coasters-1.jpg',
      'images/wall-desk-decor/espresso-yourself-coasters-2.jpg',
      'images/wall-desk-decor/espresso-yourself-coasters-3.jpg'
    ],
    darkImage: null,
    category: 'wall-desk-decor',
    productType: 'Coasters',
    priceAUD: 17.99,
    compareAtAUD: null,
    sale: false,
    inStock: true,
    isPersonalised: false,
    defaultPreviewText: '',
    occasions: ['Housewarming', "Mother's Day", "Father's Day", 'Birthday'],
    materials: [{ name: '3mm Cork', hex: '#D2A674' }],
    artType: 'coaster',
    description: 'Decorative 3mm cork coasters featuring ready-made designs. Comes in a set of four.',
    shortDescription: "Ready-made decorative designs on 3mm cork coasters.",
    longDescription: "These decorative coasters are made from 3mm cork and feature ready-made engraved designs. This is the ready-made coaster option; choose one of the separate personalised coaster products to supply your own image or text.",
});
PRODUCTS.push({
    id: 'save-water-drink-beer-coasters',
    title: 'Save Water Drink Beer Coasters',
    image: 'images/wall-desk-decor/save-water-drink-beer-coasters-1.jpg',
    gallery: [
      'images/wall-desk-decor/save-water-drink-beer-coasters-1.jpg',
      'images/wall-desk-decor/save-water-drink-beer-coasters-2.jpg',
      'images/wall-desk-decor/save-water-drink-beer-coasters-3.jpg'
    ],
    darkImage: null,
    category: 'wall-desk-decor',
    productType: 'Coasters',
    priceAUD: 17.99,
    compareAtAUD: null,
    sale: false,
    inStock: true,
    isPersonalised: false,
    defaultPreviewText: '',
    occasions: ['Housewarming', "Mother's Day", "Father's Day", 'Birthday'],
    materials: [{ name: '3mm Cork', hex: '#D2A674' }],
    artType: 'coaster',
    description: 'Decorative 3mm cork coasters featuring ready-made designs. Comes in a set of four.',
    shortDescription: "Ready-made decorative designs on 3mm cork coasters.",
    longDescription: "These decorative coasters are made from 3mm cork and feature ready-made engraved designs. This is the ready-made coaster option; choose one of the separate personalised coaster products to supply your own image or text.",
});
  PRODUCTS.push({
    id: 'personalised-coasters',
    title: 'Personalised Coasters',
    image: 'images/products/personalised-coasters/image-1.svg',
    gallery: [
      'images/products/personalised-coasters/image-1.svg',
      'images/products/personalised-coasters/image-2.svg',
      'images/products/personalised-coasters/image-3.svg'
    ],
    darkImage: null,
    category: 'wall-desk-decor',
    productType: 'Personalised Coasters',
    collectionSubtype: 'Coasters',
    priceAUD: 18.99,
    compareAtAUD: null,
    sale: false,
    inStock: true,
    isPersonalised: true,
    personalisationMode: true,
    photoUpload: false,
    textPersonalisation: false,
    defaultPreviewText: 'YOUR TEXT',
    occasions: ['Housewarming', "Mother's Day", "Father's Day", 'Birthday', 'Anniversary'],
    materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
    artType: 'coaster',
    description: 'Personalised 3mm basswood plywood coasters, engraved with your uploaded image or custom text.',
        shortDescription: "Basswood coasters personalised with your chosen text or uploaded image.",
      longDescription: "Choose Text Engraving for a name, date or short message of up to 25 characters, or Image Engraving to upload a JPG, PNG or WebP image. Uploaded images are attached to your order request and stored privately in the order-specific Google Drive folder.",
});

  // Product descriptions now live with each product definition (or variant configuration).

  PRODUCTS.forEach(product => {
    if (product.id.includes('bookmark')) product.collectionSubtype = 'Bookmarks';
    if (product.id.includes('keychain')) product.collectionSubtype = 'Keychains';
    if (product.id.includes('coaster')) product.collectionSubtype = 'Coasters';
    if (product.id === 'personalised-key-hanger') product.collectionSubtype = 'Key Hangers';
    if (product.id === 'personalised-desk-figurine') product.collectionSubtype = 'Desk & Dashboard Figurines';
    if (product.id === 'personalised-car-charm') product.collectionSubtype = 'Car Charms';
    if (product.id === 'personalised-fridge-magnet') product.collectionSubtype = 'Fridge Magnets';
    const slug = product.id;
    // Product data can be maintained directly with `images` and `longDescription` /
    // `shortDescription`. Prefer the inline images array, then the legacy gallery field.
    const suppliedImages = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
    const suppliedGallery = Array.isArray(product.gallery) ? product.gallery.filter(Boolean) : [];
    product.gallery = suppliedImages.length
      ? suppliedImages
      : (suppliedGallery.length ? suppliedGallery : [1, 2, 3].map(index => `images/products/${slug}/image-${index}.svg`));
    // Keep both image fields in sync for older and newer gallery components.
    product.images = [...product.gallery];
    product.image = product.gallery[0] || product.image;
    // Descriptions are maintained directly on each product definition.
    product.shortDescription = product.shortDescription || product.description || '';
    product.longDescription = product.longDescription || product.description || '';
    if (!product.collectionSubtype) product.collectionSubtype = product.productType;
  });

  function getLaserProductSVG(artType, baseHex, finish, customText) {
    const isDark = finish === 'dark';
    const fillTone = isDark ? '#2B1D14' : (baseHex || '#B57B4C');
    const etchColor = isDark ? '#F7C873' : '#24170F';
    const borderColor = isDark ? '#D4843E' : '#5C3B24';
    const safeLabel = escapeHTML((customText || '').trim()).slice(0, FREE_TEXT_CHAR_LIMIT);

    return `
      <svg viewBox="0 0 220 170" class="w-full h-full max-h-44" fill="none">
        <rect x="24" y="16" width="172" height="138" rx="14" fill="${fillTone}" stroke="${borderColor}" stroke-width="2.5"/>
        <rect x="34" y="26" width="152" height="118" rx="9" stroke="${etchColor}" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.75"/>
        <circle cx="110" cy="74" r="30" stroke="${etchColor}" stroke-width="2"/>
        <polygon points="110,48 132,74 110,100 88,74" stroke="${etchColor}" stroke-width="1.8"/>
        <circle cx="110" cy="74" r="7" fill="${etchColor}" opacity="0.85"/>
        ${safeLabel ? `<text x="110" y="128" text-anchor="middle" fill="${etchColor}" font-family="'Plus Jakarta Sans', 'Noto Sans Devanagari', sans-serif" font-weight="700" font-size="11.5" letter-spacing="0.6">${safeLabel}</text>` : ''}
      </svg>
    `;
  }

  /**
   * Renders a product photo (`<img>` from `product.image` or `product.darkImage`)
   * with graceful fallback to the SVG preview if no image path is set or load fails.
   */
  function renderProductVisual(product, finish = 'natural', customText = '') {
    const src = finish === 'dark' && product.darkImage ? product.darkImage : product.image;
    const fallbackSVG = getLaserProductSVG(product.artType, product.materials[0].hex, finish, customText);

    if (!src) return fallbackSVG;

    const filterClass = finish === 'dark' && !product.darkImage ? 'brightness-75 contrast-125' : '';
    const altText = escapeHTML(`${product.title} engraved on 3mm basswood plywood`);

    return `
      <img
        src="${escapeHTML(src)}"
        alt="${altText}"
        loading="lazy"
        class="w-full h-full object-cover rounded-xl ${filterClass}"
        onerror="this.outerHTML = decodeURIComponent('${encodeURIComponent(fallbackSVG)}')"
      />
    `;
  }

  /* ------------------------------------------------------------------------
     Announcement Bar
     ------------------------------------------------------------------------ */
  const ANNOUNCEMENTS = [
    'Custom Laser Engraving & Gifts · Handcrafted in Sydney · Ships Australia-wide →',
    'Natural Engraving ($0) or Dark Deep-Burn (+$5 AUD) · Digital Proof Included →',
    'Dashain, Tihar, Bhaitika & Rakshya Bandhan Keepsakes · Free Shipping on Orders Over $100 →'
  ];
  let announceIdx = 0;

  function updateAnnouncement() {
    const el = document.getElementById('announce-text');
    if (el) el.innerHTML = `<span>${ANNOUNCEMENTS[announceIdx]}</span>`;
  }

  document.getElementById('announce-prev')?.addEventListener('click', () => {
    announceIdx = (announceIdx - 1 + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length;
    updateAnnouncement();
  });
  document.getElementById('announce-next')?.addEventListener('click', () => {
    announceIdx = (announceIdx + 1) % ANNOUNCEMENTS.length;
    updateAnnouncement();
  });

  /* ------------------------------------------------------------------------
     Hero Carousel
     ------------------------------------------------------------------------ */
  const HERO_SLIDES = [
    {
      eyebrow: 'Personalised Keepsakes',
      badge: 'Custom Engraving',
      title: 'Custom Engraved Keychain',
      subtitle: 'A compact, personalised basswood keychain with your own wording, thoughtfully engraved in Sydney.',
      productId: 'personalised-keychain',
      targetRoute: 'keychains-magnets',
      ctaLabel: 'Shop Keychains & Magnets'
    },
    {
      eyebrow: 'Layered Nepali-Inspired Craft',
      badge: 'Featured Creation',
      title: 'Tiered Ganesha Desk & Dashboard Idol',
      subtitle: 'A beautifully layered Ganesha design, crafted from 3mm basswood plywood for your desk, shelf, or dashboard.',
      productId: 'ganesha-desk-idol',
      targetRoute: 'wall-desk-decor',
      ctaLabel: 'Shop Wall & Desk Decor'
    },
    {
      eyebrow: 'Coffee-Time Home Details',
      badge: 'Coaster Collection',
      title: 'Coffee Cup Heart Coasters',
      subtitle: 'A charming set of coffee cup and heart-shaped coasters, designed to bring a little warmth to your coffee moments.',
      productId: 'coffee-cup-heart-coasters',
      targetRoute: 'wall-desk-decor',
      ctaLabel: 'Shop Wall & Desk Decor'
    }
  ];

  let heroSlideIdx = 0;

  function getUnitPriceAUD(product, finishId = 'natural', sizeId = 'small') {
    let total = product.priceAUD;
    if (finishId === 'dark') total += 5;
    if (product.hasSizes) {
      const sz = PORTRAIT_SIZES.find(s => s.id === sizeId);
      if (sz) total += sz.deltaAUD;
    }
    return total;
  }

  function renderHero() {
    const slide = HERO_SLIDES[heroSlideIdx] || HERO_SLIDES[0];
    const p = PRODUCTS.find(x => x.id === slide.productId) || PRODUCTS[0];

    document.getElementById('hero-eyebrow').textContent = slide.eyebrow;
    document.getElementById('hero-slide-badge').textContent = slide.badge;
    document.getElementById('hero-title').textContent = slide.title;
    document.getElementById('hero-subtitle').textContent = slide.subtitle;
    document.getElementById('hero-price').textContent = formatPrice(p.priceAUD);

    const cmpEl = document.getElementById('hero-compare-price');
    const saleBadge = document.getElementById('hero-sale-badge');
    if (p.compareAtAUD && p.compareAtAUD > p.priceAUD) {
      cmpEl.textContent = formatPrice(p.compareAtAUD);
      cmpEl.classList.remove('hidden');
      saleBadge?.classList.remove('hidden');
    } else {
      cmpEl.classList.add('hidden');
      saleBadge?.classList.add('hidden');
    }

    const ctaBtn = document.getElementById('hero-primary-cta');
    ctaBtn.textContent = slide.ctaLabel;
    ctaBtn.onclick = () => navigateTo(slide.targetRoute);

    document.getElementById('hero-details-btn').onclick = () => openQuickViewModal(p.id);

    document.getElementById('hero-visual-stage').innerHTML = renderProductVisual(p, 'natural', '');

    document.getElementById('hero-dots').innerHTML = HERO_SLIDES.map((_, idx) => `
      <button type="button" aria-label="Go to slide ${idx + 1}" onclick="setHeroSlide(${idx})" class="h-2 rounded-full transition-all ${idx === heroSlideIdx ? 'w-7 bg-oz-walnut' : 'w-2.5 bg-oz-border hover:bg-oz-copper'}"></button>
    `).join('');
  }

  function setHeroSlide(idx) {
    heroSlideIdx = (idx + HERO_SLIDES.length) % HERO_SLIDES.length;
    renderHero();
  }

  document.getElementById('hero-prev-btn')?.addEventListener('click', () => setHeroSlide(heroSlideIdx - 1));
  document.getElementById('hero-next-btn')?.addEventListener('click', () => setHeroSlide(heroSlideIdx + 1));

  // Allow the complete Featured Creations panel to be swiped horizontally on touch devices.
  // Vertical page scrolling remains native; only a deliberate horizontal gesture changes slides.
  const featuredCarousel = document.getElementById('featured-creations-carousel');
  let heroTouchStartX = 0;
  let heroTouchStartY = 0;
  featuredCarousel?.addEventListener('touchstart', (event) => {
    if (!event.touches || event.touches.length !== 1) return;
    heroTouchStartX = event.touches[0].clientX;
    heroTouchStartY = event.touches[0].clientY;
  }, { passive: true });
  featuredCarousel?.addEventListener('touchend', (event) => {
    if (!event.changedTouches || event.changedTouches.length !== 1) return;
    const deltaX = event.changedTouches[0].clientX - heroTouchStartX;
    const deltaY = event.changedTouches[0].clientY - heroTouchStartY;
    if (Math.abs(deltaX) > 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
      setHeroSlide(heroSlideIdx + (deltaX < 0 ? 1 : -1));
    }
  }, { passive: true });

  /* ------------------------------------------------------------------------
     Product Cards & Personalisation Modals
     ------------------------------------------------------------------------ */
  const cardCustomState = {};

  function getCardState(productId) {
    if (!cardCustomState[productId]) {
      cardCustomState[productId] = {
        finish: 'natural',
        size: 'small',
        text: ''
      };
    }
    return cardCustomState[productId];
  }

  function updateCardSize(productId, size) {
    const st = getCardState(productId);
    st.size = size;
    refreshSingleCard(productId);
  }

  function refreshSingleCard(productId) {
    const p = PRODUCTS.find(x => x.id === productId);
    if (!p) return;
    const st = getCardState(productId);
    const price = getUnitPriceAUD(p, st.finish, st.size);

    document.querySelectorAll(`[data-card-price="${productId}"]`).forEach(el => {
      el.textContent = formatPrice(price);
    });
    document.querySelectorAll(`[data-card-art="${productId}"]`).forEach(box => {
      box.innerHTML = renderProductVisual(p, st.finish, '');
    });
  }

  function addCardToCart(productId) {
    const p = PRODUCTS.find(x => x.id === productId);
    if (!p) return;
    if (!p.inStock) { showToast('This item is currently unavailable.'); return; }
    if (p.artType === 'portrait' || p.photoUpload || p.textPersonalisation || p.personalisationMode) {
      openProductPage(productId);
      return;
    }
    if (!p.isPersonalised) {
      addToCart({ productId, finish: 'natural', size: null, material: p.materials[0].name, engravingText: '', occasion: '', qty: 1 });
      return;
    }
    const st = getCardState(productId);
    openOrderTextModal(p, st);
  }

  function openOrderTextModal(p, st) {
    let noteText = (st.text || '').slice(0, FREE_TEXT_CHAR_LIMIT);
    let modalFinish = st.finish || 'natural';
    let modalSize = p.hasSizes ? (st.size || 'small') : 'small';

    function getCurrentModalPrice() {
      return getUnitPriceAUD(p, modalFinish, modalSize);
    }

    openModal(`
      <div class="space-y-4 py-1">
        <span class="text-xs font-semibold uppercase tracking-wider text-oz-copper">Personalise Your Order · 3mm Basswood Plywood</span>
        <h3 class="font-serif text-2xl sm:text-3xl font-semibold text-oz-walnut">${p.title}</h3>
        <p class="text-xs sm:text-sm text-oz-muted leading-relaxed">
          Up to <strong>${FREE_TEXT_CHAR_LIMIT} characters</strong> (names, dates, or short phrases) are included free. Actual laser engraving on 3mm basswood plywood grain may vary slightly from digital mockups.
        </p>

        <div>
          <span class="block text-xs font-semibold uppercase tracking-wider text-oz-walnut mb-1.5">Engraving Finish</span>
          <div class="grid grid-cols-2 gap-2">
            ${ENGRAVING_FINISHES.map(f => `
              <button type="button" data-modal-finish="${f.id}" class="py-2.5 px-3 rounded-xl border text-xs font-semibold transition ${modalFinish === f.id ? 'bg-oz-walnut text-oz-cream border-oz-walnut' : 'bg-white text-oz-walnut border-oz-border hover:bg-oz-sand'}">
                ${f.label} (${f.badge})
              </button>
            `).join('')}
          </div>
        </div>

        ${p.hasSizes ? `
          <div>
            <label for="modal-portrait-size" class="block text-xs font-semibold uppercase tracking-wider text-oz-walnut mb-1.5">Portrait Size</label>
            <select id="modal-portrait-size" class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-oz-border text-xs font-medium text-oz-walnut focus:outline-none focus:border-oz-copper">
              ${PORTRAIT_SIZES.map(sz => `<option value="${sz.id}" ${modalSize === sz.id ? 'selected' : ''}>${sz.label}${sz.deltaAUD ? ' (+$' + sz.deltaAUD + ')' : ''}</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label for="order-engraving-input" class="block text-xs font-semibold uppercase tracking-wider text-oz-walnut">Engraving Text (English or नेपाली · Max ${FREE_TEXT_CHAR_LIMIT} chars)</label>
            <span id="order-char-counter" class="text-[11px] font-medium text-oz-muted">${noteText.length} / ${FREE_TEXT_CHAR_LIMIT} chars</span>
          </div>
          <input id="order-engraving-input" type="text" maxlength="${FREE_TEXT_CHAR_LIMIT}" value="${escapeHTML(noteText)}" placeholder="e.g. शुभ दशैं · Name" class="w-full px-4 py-3 rounded-xl bg-white border border-oz-border text-sm text-oz-walnut focus:outline-none focus:border-oz-copper" />
        </div>



        <div class="flex items-center justify-end gap-2.5 pt-2">
          <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl border border-oz-border bg-white text-xs font-semibold text-oz-walnut">Cancel</button>
          <button type="button" id="confirm-order-text-btn" class="px-6 py-2.5 rounded-xl bg-oz-walnut hover:bg-oz-copper text-oz-cream text-xs sm:text-sm font-semibold transition">
            Add to bag · ${formatPrice(getCurrentModalPrice())}
          </button>
        </div>
      </div>
    `);

    const inputEl = document.getElementById('order-engraving-input');
    const counterEl = document.getElementById('order-char-counter');
    const confirmBtn = document.getElementById('confirm-order-text-btn');
    const sizeEl = document.getElementById('modal-portrait-size');
    
    function syncModalSummary() {
      if (inputEl && inputEl.value.length > FREE_TEXT_CHAR_LIMIT) {
        inputEl.value = inputEl.value.slice(0, FREE_TEXT_CHAR_LIMIT);
      }
      const len = (inputEl?.value || '').length;
      if (counterEl) {
        counterEl.textContent = `${len} / ${FREE_TEXT_CHAR_LIMIT} chars`;
        counterEl.className = len >= FREE_TEXT_CHAR_LIMIT
          ? 'text-[11px] font-semibold text-oz-copper'
          : 'text-[11px] font-medium text-oz-muted';
      }
      if (confirmBtn) {
        confirmBtn.textContent = `Add to bag · ${formatPrice(getCurrentModalPrice())}`;
      }
    }

    document.querySelectorAll('[data-modal-finish]').forEach(btn => {
      btn.addEventListener('click', () => {
        modalFinish = btn.dataset.modalFinish;
        document.querySelectorAll('[data-modal-finish]').forEach(b => {
          const active = b.dataset.modalFinish === modalFinish;
          b.className = `py-2.5 px-3 rounded-xl border text-xs font-semibold transition ${active ? 'bg-oz-walnut text-oz-cream border-oz-walnut' : 'bg-white text-oz-walnut border-oz-border hover:bg-oz-sand'}`;
        });
        syncModalSummary();
      });
    });

    sizeEl?.addEventListener('change', (e) => {
      modalSize = e.target.value;
      syncModalSummary();
    });

    inputEl?.addEventListener('input', syncModalSummary);

    confirmBtn?.addEventListener('click', async () => {
      const val = (inputEl?.value || '').slice(0, FREE_TEXT_CHAR_LIMIT).trim();
      if (p.artType === 'portrait' && !selectedPortraitPhoto) {
        showToast('Please upload the portrait photograph before adding this item.');
        photoInput?.focus();
        return;
      }
      st.finish = modalFinish;
      if (p.hasSizes) st.size = modalSize;
      st.text = val;
      refreshSingleCard(p.id);
      closeModal();
      await addToCart({
        productId: p.id,
        finish: modalFinish,
        size: p.hasSizes ? modalSize : null,
        material: p.materials[0].name,
        engravingText: val,
        occasion: '',
        qty: Number(st.qty) || 1,
      });
    });
  }

  function getProductGallery(product, finish = 'natural') {
    const photos = Array.isArray(product.gallery) && product.gallery.length ? product.gallery.filter(Boolean) : [product.image].filter(Boolean);
    if (finish === 'dark' && product.darkImage) photos[0] = product.darkImage;
    return [...new Set(photos)];
  }

  function renderProductCardHTML(p) {
    const photos = getProductGallery(p);
    return `
      <article class="product-discovery-card group" data-open-product="${p.id}" role="link" tabindex="0" aria-label="View ${escapeHTML(p.title)}">
        <div class="product-card-image-wrap">
          <div class="product-card-gallery" data-product-gallery="${p.id}" data-gallery-index="0">
            <img class="product-card-image" src="${escapeHTML(photos[0] || '')}" alt="${escapeHTML(p.title)}" loading="lazy" />
            ${p.isPersonalised ? '<span class="product-personalise-badge product-card-personalise-overlay">Personalise Me</span>' : ''}
            ${p.compareAtAUD && p.compareAtAUD > p.priceAUD ? '<span class="sale-badge product-card-sale-overlay">SALE</span>' : ''}
            ${photos.length > 1 ? `<span class="product-card-dots">${photos.map((_,i)=>`<i class="${i===0?'is-active':''}"></i>`).join('')}</span><button type="button" data-gallery-prev class="product-gallery-arrow product-gallery-prev" aria-label="Previous photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg></button><button type="button" data-gallery-next class="product-gallery-arrow product-gallery-next" aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7"/></svg></button>` : ''}
          </div>
        </div>
        <div class="product-card-copy">
          <span class="product-card-title">${p.title}</span>
          <p class="product-card-price ${p.compareAtAUD && p.compareAtAUD > p.priceAUD ? 'sale-price-row' : ''}">${p.compareAtAUD && p.compareAtAUD > p.priceAUD ? `<span class="sale-original-price">${formatPrice(p.compareAtAUD)}</span><span class="sale-current-price">${formatPrice(p.priceAUD)}</span>` : formatPrice(p.priceAUD)}</p>

        </div>
      </article>`;
  }

  function changeProductCardImage(productId, nextIndex) {
    const p = PRODUCTS.find(x => x.id === productId);
    if (!p) return;
    const photos = getProductGallery(p);
    if (photos.length < 2) return;
    const index = (nextIndex + photos.length) % photos.length;
    document.querySelectorAll(`[data-product-gallery="${productId}"]`).forEach(el => {
      el.dataset.galleryIndex = index;
      const img = el.querySelector('img');
      if (img) img.src = photos[index];
      el.querySelectorAll('.product-card-dots i').forEach((dot,i)=>dot.classList.toggle('is-active',i===index));
    });
  }

  function wireProductCardGalleries(container) {
    if (!container) return;
    container.querySelectorAll('[data-product-gallery]').forEach(el => {
      if (el.dataset.wired) return;
      el.dataset.wired = '1';
      let x = 0;
      el.addEventListener('touchstart', e => { x = e.changedTouches[0].clientX; }, {passive:true});
      el.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - x;
        if (Math.abs(dx) > 35) {
          el.dataset.swipedAt = Date.now();
          changeProductCardImage(el.dataset.productGallery, Number(el.dataset.galleryIndex || 0) + (dx < 0 ? 1 : -1));
        }
      }, {passive:true});
      el.querySelector('[data-gallery-prev]')?.addEventListener('click', e => { e.stopPropagation(); changeProductCardImage(el.dataset.productGallery, Number(el.dataset.galleryIndex || 0)-1); });
      el.querySelector('[data-gallery-next]')?.addEventListener('click', e => { e.stopPropagation(); changeProductCardImage(el.dataset.productGallery, Number(el.dataset.galleryIndex || 0)+1); });
    });
    container.querySelectorAll('[data-card-quick-add]').forEach(btn => {
      if (btn.dataset.quickWired) return;
      btn.dataset.quickWired = '1';
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const product = PRODUCTS.find(p => p.id === btn.dataset.cardQuickAdd);
        if (!product || !product.inStock) { btn.disabled = true; btn.textContent = 'Unavailable'; showToast('This item is currently unavailable.'); return; }
        addCardToCart(product.id);
      });
    });
    container.querySelectorAll('.product-discovery-card[data-open-product]').forEach(el => {
      if (el.dataset.openWired) return;
      el.dataset.openWired = '1';
      el.addEventListener('click', e => {
        // Gallery arrows are independent controls and stop propagation themselves.
        if (e.target.closest('[data-gallery-prev], [data-gallery-next], button, a, input, select, textarea')) return;
        const gallery = el.querySelector('[data-product-gallery]');
        if (gallery?.dataset.swipedAt && Date.now()-Number(gallery.dataset.swipedAt)<500) { e.preventDefault(); return; }
        openProductPage(el.dataset.openProduct);
      });
      el.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === el) {
          e.preventDefault();
          openProductPage(el.dataset.openProduct);
        }
      });
    });
  }

  function wireHomeCardGalleries() { wireProductCardGalleries(document.getElementById('home-products-grid')); }
  function wireCollectionCardGalleries() { wireProductCardGalleries(document.getElementById('collection-products-grid')); }

  let productPageReturnRoute = 'catalog';

  function openQuickViewModal(productId) { openProductPage(productId); }

  function returnFromProductPage() { navigateTo(productPageReturnRoute || 'catalog'); }

  function openProductPage(productId, { updateUrl = true, direct = false } = {}) {
    const p = PRODUCTS.find(item => item.id === productId);
    if (!p) return;
    if (!direct) productPageReturnRoute = currentRoute || 'catalog';
    else productPageReturnRoute = p.category || 'catalog';
    if (updateUrl) {
      const path = `/products/${p.id}`;
      if (window.location.pathname !== path) window.history.pushState({ productId }, '', path);
    }
    document.querySelectorAll('.page-view').forEach(view => view.classList.add('hidden'));
    document.getElementById('view-product').classList.remove('hidden');
    renderProductDetailPage(p);
    document.title = `${p.title} | OzKala Creations`;
    const metaDesc = document.getElementById('meta-description');
    const ogTitle = document.getElementById('og-title');
    const ogDesc = document.getElementById('og-description');
    if (metaDesc) metaDesc.setAttribute('content', p.shortDescription || p.description || '');
    if (ogTitle) ogTitle.setAttribute('content', `${p.title} | OzKala Creations`);
    if (ogDesc) ogDesc.setAttribute('content', p.shortDescription || p.description || '');
    setCanonicalPath(`/products/${p.id}`);
    document.getElementById('product-breadcrumb-name').textContent = p.title;
    document.getElementById('product-back-link').onclick = returnFromProductPage;
    window.scrollTo({top:0, behavior:'smooth'});
  }

  function renderProductDetailPage(p) {
    const host = document.getElementById('product-detail-content');
    const state = getCardState(p.id);
    let finish = p.textOnlyEngraving ? 'natural' : (state.finish || 'natural'), size = state.size || 'small';
    let engraving = (state.text || '').slice(0, FREE_TEXT_CHAR_LIMIT);
    let occasion = '', quantity = 1, materialIndex = 0, photoIndex = 0;
    let selectedPortraitPhoto = null, personalisationChoice = p.id === 'personalised-desk-figurine' ? 'photo' : 'text';

    const price = () => getUnitPriceAUD(p, finish, size);
    const photos = () => getProductGallery(p, finish);
    const material = () => p.materials[materialIndex] || p.materials[0];

    function paint() {
      const gallery = photos();
      const mediaItems = gallery.map((src) => ({ type: 'image', src }));
      if (p.videoUrl) mediaItems.splice(Math.min(1, mediaItems.length), 0, { type: 'video', src: p.videoUrl });
      photoIndex = Math.min(photoIndex, mediaItems.length-1);
      const activeMedia = mediaItems[photoIndex] || { type: 'image', src: gallery[0] || p.image };
      const code = PRODUCT_CODES[p.id] || p.id;
      host.innerHTML = `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 items-start">
          <div class="product-detail-gallery">
            <div class="product-detail-main-image" id="product-detail-gallery">
              ${activeMedia.type === 'video'
                ? `<video id="product-detail-main-video" class="product-detail-main-video" src="${escapeHTML(activeMedia.src)}" playsinline preload="metadata" aria-label="${escapeHTML(p.title)} product video"></video>`
                : `<img id="product-detail-main-img" src="${escapeHTML(activeMedia.src || p.image)}" alt="${escapeHTML(p.title)} — photo ${photoIndex+1}" />`}
              ${mediaItems.length>1?`<button id="detail-prev" class="product-detail-arrow product-detail-prev" aria-label="Previous media"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg></button><button id="detail-next" class="product-detail-arrow product-detail-next" aria-label="Next media"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5 7 7-7 7"/></svg></button>`:''}
            </div>
            ${mediaItems.length>1?`<div class="product-detail-media-dots" role="group" aria-label="Product media navigation">${mediaItems.map((item,i)=>`<button type="button" data-detail-thumb="${i}" class="${i===photoIndex?'is-active':''} ${item.type==='video'?'is-video-dot':''}" aria-label="${item.type==='video'?'Play product video':'Show photo '+(i+1)}">${item.type==='video'?'<svg viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1.2 11 7 1 12.8Z"/></svg>':''}</button>`).join('')}</div>`:''}
            <p class="product-gallery-hint">${mediaItems.length>1?'Swipe to explore · Select a dot to view photos or video':'Additional gallery media can be added to this product listing'}</p>
          </div>
          <div class="product-detail-info">
            <button type="button" id="detail-share" class="product-share-icon-button" aria-label="Share this product" title="Share this product">
              <svg viewBox="0 0 100 120" aria-hidden="true" focusable="false">
                <g fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M29 43H22C16.5 43 12 47.5 12 53V98C12 103.5 16.5 108 22 108H78C83.5 108 88 103.5 88 98V53C88 47.5 83.5 43 78 43H71" />
                  <path d="M50 78V10M32 28L50 10L68 28" />
                </g>
              </svg>
            </button>
            <p class="product-detail-brand">OzKala Creations</p>
            <p class="product-detail-type">${p.productType}</p>
            <h1 class="product-detail-title">${p.title}</h1>
            <p class="product-detail-code">Product code: ${code}</p>
            <p id="detail-price" class="product-detail-price ${p.compareAtAUD && p.compareAtAUD > p.priceAUD ? 'sale-price-row' : ''}">${p.compareAtAUD && p.compareAtAUD > p.priceAUD ? `<span class="sale-original-price">${formatPrice(price() + (p.compareAtAUD - p.priceAUD))}</span><span class="sale-current-price">${formatPrice(price())}</span><span class="sale-badge">Sale</span>` : formatPrice(price())}</p>
            <p class="product-detail-stock">${p.inStock?'Available to order':'Currently unavailable'}</p>
            <p class="product-detail-description">${escapeHTML(p.shortDescription || p.description)}</p>
            ${p.personalisationMode && p.id !== 'personalised-desk-figurine' ? `<div class="product-option-group"><span class="product-option-label">Choose personalisation</span><div class="personalisation-choice-pills"><button type="button" data-personalisation-choice="text" class="${personalisationChoice==='text'?'is-selected':''}">Text Engraving</button><button type="button" data-personalisation-choice="photo" class="${personalisationChoice==='photo'?'is-selected':''}">Image Engraving</button></div></div>` : ''}
            ${p.isPersonalised && !p.textOnlyEngraving ? `<div class="product-option-group">
              <span class="product-option-label">Engraving finish</span>
              <div class="product-option-buttons">${ENGRAVING_FINISHES.map(f=>`<button type="button" data-detail-finish="${f.id}" class="${finish===f.id?'is-selected':''}">${f.label} <small>${f.badge}</small></button>`).join('')}</div>
            </div>` : ''}
            ${p.hasSizes?`<div class="product-option-group"><label class="product-option-label" for="detail-size">Portrait size</label><select id="detail-size" class="product-detail-select">${PORTRAIT_SIZES.map(s=>`<option value="${s.id}" ${size===s.id?'selected':''}>${s.label}${s.deltaAUD?` (+${formatPrice(s.deltaAUD)})`:''}</option>`).join('')}</select></div>`:''}
            ${p.materials.length>1?`<div class="product-option-group"><span class="product-option-label">Material: ${material().name}</span><div class="product-option-buttons">${p.materials.map((m,i)=>`<button type="button" data-detail-material="${i}" class="${i===materialIndex?'is-selected':''}"><i style="background:${m.hex}"></i>${m.name}</button>`).join('')}</div></div>`:`<p class="product-detail-material">Material: ${material().name}</p>`}
            ${(p.isPersonalised && p.artType !== 'portrait' && !p.photoUpload && !p.personalisationMode) || (p.personalisationMode && personalisationChoice==='text') ? `<div class="product-option-group"><label class="product-option-label" for="detail-engraving">Engraving text <span class="product-option-note">(required · max ${FREE_TEXT_CHAR_LIMIT} characters)</span></label><input id="detail-engraving" class="product-detail-input" maxlength="${FREE_TEXT_CHAR_LIMIT}" value="${escapeHTML(engraving)}" placeholder="Add a name, date or short message" /></div>` : ''}
            ${(p.artType === 'portrait' || p.photoUpload || (p.personalisationMode && personalisationChoice==='photo')) ? `<div class="product-option-group portrait-upload-detail"><label class="product-option-label" for="detail-customer-photo">Upload your image <span class="product-option-note">(required · JPG, PNG or WebP · up to 8 MB)</span></label><input id="detail-customer-photo" type="file" accept="image/jpeg,image/png,image/webp" class="product-detail-input" /><p id="detail-customer-photo-status" class="product-option-note" aria-live="polite">${selectedPortraitPhoto ? `Selected: ${escapeHTML(selectedPortraitPhoto.name)}` : ''}</p></div>` : ''}
            ${p.relatedChoice ? `<div class="product-option-group"><span class="product-option-label">Also available as</span><div class="personalisation-choice-pills"><button type="button" class="is-selected" disabled>${p.id.includes('image')?'Image Engraving':'Text Engraving'}</button><button type="button" data-related-choice="${p.relatedChoice}">${p.id.includes('image')?'Text Engraving':'Image Engraving'}</button></div></div>` : ''}
            <div class="product-purchase-row">
              <div class="product-quantity-control"><button type="button" id="detail-qty-minus" aria-label="Decrease quantity">−</button><span id="detail-qty">${quantity}</span><button type="button" id="detail-qty-plus" aria-label="Increase quantity">+</button></div>
              <button type="button" id="detail-add" class="product-add-button" ${p.inStock?'':'disabled'}>Add to bag · ${formatPrice(price()*quantity)}</button>

            </div>
            <div class="product-detail-features"><h2>Product details</h2><p>${escapeHTML(p.longDescription || p.description)}</p><p><strong>Material:</strong> ${material().name}</p><p><strong>Product code:</strong> ${code}</p><p><strong>Suggested occasions:</strong> ${p.occasions.join(' · ')}</p></div>
          </div>
        </div>`;

      const updatePrice = () => {
        const detailPrice = host.querySelector('#detail-price');
        if (p.compareAtAUD && p.compareAtAUD > p.priceAUD) {
          const comparePrice = price() + (p.compareAtAUD - p.priceAUD);
          detailPrice.classList.add('sale-price-row');
          detailPrice.innerHTML = `<span class="sale-original-price">${formatPrice(comparePrice)}</span><span class="sale-current-price">${formatPrice(price())}</span><span class="sale-badge">Sale</span>`;
        } else {
          detailPrice.classList.remove('sale-price-row');
          detailPrice.textContent = formatPrice(price());
        }
        host.querySelector('#detail-add').textContent = `Add to bag · ${formatPrice(price()*quantity)}`;
        host.querySelector('#detail-qty').textContent = quantity;
      };
      host.querySelectorAll('[data-personalisation-choice]').forEach(b=>b.addEventListener('click',()=>{personalisationChoice=b.dataset.personalisationChoice;selectedPortraitPhoto=null;engraving='';state.text='';paint();}));
      host.querySelector('[data-related-choice]')?.addEventListener('click',()=>openProductPage(host.querySelector('[data-related-choice]').dataset.relatedChoice));
      host.querySelectorAll('[data-detail-finish]').forEach(b=>b.addEventListener('click',()=>{finish=b.dataset.detailFinish;state.finish=finish;paint();}));
      host.querySelectorAll('[data-detail-material]').forEach(b=>b.addEventListener('click',()=>{materialIndex=Number(b.dataset.detailMaterial)||0;paint();}));
      host.querySelectorAll('[data-detail-thumb]').forEach(b=>b.addEventListener('click',()=>{photoIndex=Number(b.dataset.detailThumb)||0;paint();}));
      host.querySelector('#detail-prev')?.addEventListener('click',()=>{photoIndex=(photoIndex-1+mediaItems.length)%mediaItems.length;paint();});
      host.querySelector('#detail-next')?.addEventListener('click',()=>{photoIndex=(photoIndex+1)%mediaItems.length;paint();});
      host.querySelector('#detail-size')?.addEventListener('change',e=>{size=e.target.value;state.size=size;updatePrice();});
      host.querySelector('#detail-engraving')?.addEventListener('input',e=>{engraving=e.target.value.slice(0,FREE_TEXT_CHAR_LIMIT);state.text=engraving;});
      const customerPhotoInput = host.querySelector('#detail-customer-photo');
      customerPhotoInput?.addEventListener('change',e=>{
        const file=e.target.files?.[0]||null;
        selectedPortraitPhoto=null;
        const status=host.querySelector('#detail-customer-photo-status');
        if(!file){ if(status) status.textContent=''; return; }
        if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
          e.target.value=''; if(status) status.textContent='Please choose a JPG, PNG or WebP image.'; showToast('Unsupported photo format.'); return;
        }
        if(file.size>8*1024*1024){
          e.target.value=''; if(status) status.textContent='Photo must be 8 MB or smaller.'; showToast('Please choose an image smaller than 8 MB.'); return;
        }
        selectedPortraitPhoto=file;
        if(status) status.textContent=`Selected: ${file.name} (${(file.size/1024/1024).toFixed(1)} MB)`;
      });
      host.querySelector('#detail-share')?.addEventListener('click', async () => {
        const shareData = { title: p.title, text: `Take a look at ${p.title} from OzKala Creations.`, url: `${window.location.origin}/products/${p.id}` };
        try {
          if (navigator.share) await navigator.share(shareData);
          else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(shareData.url); showToast('Product link copied.'); }
          else { window.prompt('Copy this product link:', shareData.url); }
        } catch (err) { if (err?.name !== 'AbortError') showToast('Could not share this product link.'); }
      });
      host.querySelector('#detail-qty-minus')?.addEventListener('click',()=>{quantity=Math.max(1,quantity-1);updatePrice();});
      host.querySelector('#detail-qty-plus')?.addEventListener('click',()=>{quantity=Math.min(20,quantity+1);updatePrice();});
      host.querySelector('#detail-add')?.addEventListener('click',async()=>{
        if(!p.inStock){showToast('This item is currently unavailable.');return;}
        if(p.artType==='portrait' || p.photoUpload || (p.personalisationMode && personalisationChoice==='photo')){
          if(!selectedPortraitPhoto){
            showToast('Please upload the image before adding this item to your bag.');
            customerPhotoInput?.focus();
            return;
          }
          await addToCart({productId:p.id,finish,size:p.hasSizes?size:null,material:material().name,engravingText:'',occasion:'',qty:quantity,portraitPhoto:selectedPortraitPhoto,customisationType:'photo'});
          return;
        }
        if((p.textPersonalisation || p.personalisationMode) && !engraving.trim()){
          showToast('Please enter the text you would like engraved on your coasters.');
          host.querySelector('#detail-engraving')?.focus();
          return;
        }
        await addToCart({productId:p.id,finish,size:p.hasSizes?size:null,material:material().name,engravingText:p.isPersonalised ? engraving.trim() : '',occasion,qty:quantity,customisationType:(p.personalisationMode || p.textPersonalisation || p.isPersonalised) ? 'text' : 'ready-made'});
      });

      const galleryNode=host.querySelector('#product-detail-gallery');
      let touchX=0,touchY=0;
      galleryNode?.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX;touchY=e.changedTouches[0].clientY;},{passive:true});
      galleryNode?.addEventListener('touchend',e=>{
        const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY;
        if(mediaItems.length>1&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){photoIndex=(photoIndex+(dx<0?1:-1)+mediaItems.length)%mediaItems.length;paint();}
      },{passive:true});
      const productVideo = host.querySelector('#product-detail-main-video');
      productVideo?.addEventListener('click', async (event) => {
        event.preventDefault();
        try {
          if (productVideo.paused) await productVideo.play();
          else productVideo.pause();
        } catch (error) {
          console.warn('Product video could not be played:', error);
        }
      });
      host.querySelector('#product-detail-main-img')?.addEventListener('click',()=>{
        const src=activeMedia.src;
        openModal(`<div class="product-image-lightbox"><img src="${escapeHTML(src)}" alt="${escapeHTML(p.title)}" /></div>`);
      });
    }
    paint();
  }

  /* ------------------------------------------------------------------------
     Navigation, Route SEO & Collection Filtering
     ------------------------------------------------------------------------ */
  let currentRoute = 'home';
  const filterState = {
    occasions: new Set(),
    types: new Set()
  };

  const ROUTE_SEO = {
    home: {
      title: 'OzKala Creations — Custom Laser Engraving & Personalised Gifts Australia',
      desc: 'Shop custom laser-engraved 3mm basswood plywood portraits, key hangers, car charms, earrings, bookmarks, keychains, fridge magnets & Nepali festival gifts in Sydney, Australia.'
    },
    'wall-desk-decor': {
      title: 'Wall & Desk Decor — Laser-Engraved 3mm Basswood | OzKala Creations',
      desc: 'Laser-cut 3mm basswood plywood key hangers, desk & dashboard figurines, and plaques crafted in Sydney with Australia-wide shipping.'
    },
    'wearables-charms': {
      title: 'Wearables & Charms — Earrings, Car Charms & Bookmarks | OzKala Creations',
      desc: 'Lightweight 3mm basswood plywood earrings, rear-view car charms, and custom engraved bookmarks handcrafted in Australia.'
    },
    'keychains-magnets': {
      title: 'Keychains & Fridge Magnets — Custom Laser Engraved | OzKala Creations',
      desc: 'Personalised 3mm basswood plywood keychains and fridge magnets etched with custom names, dates, or Nepali script.'
    },
    'portraits-keepsakes': {
      title: 'Laser-Engraved Photo Portraits — Small, Medium & Large | OzKala Creations',
      desc: '0.05mm precision laser-engraved 3mm basswood plywood family & pet photo portraits in Small, Medium, and Large sizes.'
    },
    'celebration-events': {
      title: 'Celebration & Events — Custom Cake Toppers | OzKala Creations',
      desc: 'Discover laser-cut and personalised cake toppers for birthdays, weddings, anniversaries, and special celebrations, handcrafted in Sydney, Australia.'
    },
    catalog: {
      title: 'Full Catalog — Custom Laser-Engraved 3mm Basswood Gifts | OzKala Creations',
      desc: 'Browse all OzKala Creations laser-engraved 3mm basswood plywood gifts and filter by occasion, product type, availability, or price.'
    },
    contact: {
      title: 'Contact & Custom Laser Orders — OzKala Creations Sydney',
      desc: 'Request a custom laser-engraved portrait, festival gift bundle, or bulk order from our Sydney workshop.'
    }
  };

  const COLLECTION_URL_SLUGS = {
    'wall-desk-decor': 'wall-&-desk-decor',
    'wearables-charms': 'wearables-&-charms',
    'keychains-magnets': 'keychains-&-magnets',
    'portraits-keepsakes': 'portraits-&-keepsakes',
    'celebration-events': 'celebration-&-events',
    'personalised-gifts': 'personalised-gifts',
    'catalog': 'catalog'
  };
  function publicPathForRoute(route) {
    if (route === 'home') return '/';
    if (route === 'contact') return '/contact';
    return `/collections/${COLLECTION_URL_SLUGS[route] || route}`;
  }
  function setCanonicalPath(path) {
    const canon = document.getElementById('meta-canonical');
    if (canon) canon.setAttribute('href', `https://ozkalacreations.com.au${path}`);
  }
  function routeFromLocation() {
    const pathname = decodeURIComponent(window.location.pathname || '/').replace(/\/+$/, '') || '/';
    const productMatch = pathname.match(/^\/products\/([^/]+)$/);
    if (productMatch) {
      const product = PRODUCTS.find(item => item.id === productMatch[1]);
      if (product) {
        openProductPage(product.id, { updateUrl: false, direct: true });
        return;
      }
    }
    const collectionMatch = pathname.match(/^\/collections\/([^/]+)$/);
    if (collectionMatch) {
      const route = Object.keys(COLLECTION_URL_SLUGS).find(key => COLLECTION_URL_SLUGS[key] === collectionMatch[1]) || collectionMatch[1];
      if (COLLECTION_META[route]) { navigateTo(route, { updateUrl: false }); return; }
    }
    if (pathname === '/contact') { navigateTo('contact', { updateUrl: false }); return; }
    navigateTo('home', { updateUrl: false });
  }

  function applyRouteSEO(route) {
    const seo = ROUTE_SEO[route] || ROUTE_SEO.home;
    document.title = seo.title;
    const metaDesc = document.getElementById('meta-description');
    const ogTitle = document.getElementById('og-title');
    const ogDesc = document.getElementById('og-description');
    const canon = document.getElementById('meta-canonical');
    if (metaDesc) metaDesc.setAttribute('content', seo.desc);
    if (ogTitle) ogTitle.setAttribute('content', seo.title);
    if (ogDesc) ogDesc.setAttribute('content', seo.desc);
    setCanonicalPath(publicPathForRoute(route));
  }

  function navigateTo(route, { updateUrl = true, replaceUrl = false } = {}) {
    currentRoute = route;
    if (updateUrl) {
      const path = publicPathForRoute(route);
      if (replaceUrl) window.history.replaceState({ route }, '', path);
      else if (window.location.pathname !== path) window.history.pushState({ route }, '', path);
    }
    applyRouteSEO(route);
    filterState.occasions.clear();
    filterState.types.clear();

    document.querySelectorAll('.page-view').forEach(v => v.classList.add('hidden'));

    document.querySelectorAll('.main-nav-btn').forEach(btn => {
      const active = btn.dataset.route === route;
      btn.classList.toggle('font-semibold', active);
      btn.classList.toggle('text-oz-walnut', active);
      btn.classList.toggle('underline', active);
      btn.classList.toggle('underline-offset-8', active);
    });

    if (route === 'home') {
      document.getElementById('view-home').classList.remove('hidden');
    } else if (route === 'contact') {
      document.getElementById('view-contact').classList.remove('hidden');
    } else {
      document.getElementById('view-collection').classList.remove('hidden');
      setupCollectionView(route);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setupCollectionView(route) {
    const meta = COLLECTION_META[route] || COLLECTION_META.catalog;
    document.getElementById('collection-page-title').textContent = meta.title;
    document.getElementById('collection-page-desc').textContent = meta.desc;

    const subtypePills = document.getElementById('collection-subtype-pills');
    if (meta.subtypes.length > 1) {
      subtypePills.classList.remove('hidden');
      subtypePills.innerHTML = `
        <button type="button" onclick="resetTypeFilter()" class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${filterState.types.size === 0 ? 'bg-oz-walnut text-oz-cream border-oz-walnut' : 'bg-white text-oz-walnut border-oz-border hover:bg-oz-sand'}">
          All ${meta.title}
        </button>
        ${meta.subtypes.map(st => `
          <button type="button" onclick="toggleTypePill('${st}')" class="px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${filterState.types.has(st) ? 'bg-oz-walnut text-oz-cream border-oz-walnut' : 'bg-white text-oz-walnut border-oz-border hover:bg-oz-sand'}">
            ${st}
          </button>
        `).join('')}
      `;
    } else {
      subtypePills.classList.add('hidden');
    }

    const occasionOptionsHTML = OCCASIONS.map(occ => `
      <label class="flex items-center gap-2.5 py-1.5 cursor-pointer text-sm">
        <input type="checkbox" ${filterState.occasions.has(occ) ? 'checked' : ''} onchange="toggleOccasionCheck('${occ.replace(/'/g, "\\'")}')" class="rounded border-oz-border text-oz-walnut focus:ring-oz-copper" />
        <span>${occ}</span>
      </label>
    `).join('');
    document.getElementById('occasion-checkbox-list').innerHTML = occasionOptionsHTML;
    const desktopOccasionList = document.getElementById('desktop-occasion-checkbox-list');
    if (desktopOccasionList) desktopOccasionList.innerHTML = occasionOptionsHTML;

    applyCollectionFilters();
  }

  function openCollectionFilters() {
    const drawer = document.getElementById('collection-filter-drawer');
    const backdrop = document.getElementById('collection-filter-backdrop');
    if (!drawer || !backdrop) return;
    drawer.classList.add('is-open');
    backdrop.classList.add('is-visible');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('filters-open');
    updateAvailabilitySelection();
    updatePriceSelection();
    const closeButton = drawer.querySelector('.collection-filter-close');
    closeButton?.focus();
  }

  function closeCollectionFilters() {
    const drawer = document.getElementById('collection-filter-drawer');
    const backdrop = document.getElementById('collection-filter-backdrop');
    if (!drawer || !backdrop) return;
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-visible');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('filters-open');
  }

  function applyAndCloseCollectionFilters() {
    applyCollectionFilters();
    closeCollectionFilters();
  }

  function toggleDesktopCollectionPopover(name) {
    const target = document.getElementById(`desktop-${name}-popover`);
    const wasOpen = target && !target.classList.contains('hidden');
    document.querySelectorAll('.collection-desktop-popover').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.collection-desktop-filter-trigger').forEach(el => el.setAttribute('aria-expanded', 'false'));
    if (target && !wasOpen) {
      target.classList.remove('hidden');
      const trigger = target.parentElement?.querySelector('.collection-desktop-filter-trigger');
      trigger?.setAttribute('aria-expanded', 'true');
    }
  }

  function syncDesktopCollectionFilters() {
    const pairs = [
      ['desktop-chk-in-stock', 'chk-in-stock'],
      ['desktop-chk-out-stock', 'chk-out-stock'],
      ['desktop-price-min', 'price-min-input'],
      ['desktop-price-max', 'price-max-input'],
      ['desktop-collection-sort', 'collection-sort']
    ];
    pairs.forEach(([sourceId, targetId]) => {
      const source = document.getElementById(sourceId);
      const target = document.getElementById(targetId);
      if (source && target) target.value = source.value;
      if (source && target && source.type === 'checkbox') target.checked = source.checked;
    });
    updateAvailabilitySelection();
    updatePriceSelection();
    applyCollectionFilters();
  }

  function resetDesktopCollectionPrice() {
    const min = document.getElementById('desktop-price-min');
    const max = document.getElementById('desktop-price-max');
    if (min) min.value = '';
    if (max) max.value = '';
    syncDesktopCollectionFilters();
  }

  function syncDesktopControlsFromDrawer() {
    const pairs = [
      ['chk-in-stock', 'desktop-chk-in-stock'],
      ['chk-out-stock', 'desktop-chk-out-stock'],
      ['price-min-input', 'desktop-price-min'],
      ['price-max-input', 'desktop-price-max'],
      ['collection-sort', 'desktop-collection-sort']
    ];
    pairs.forEach(([sourceId, targetId]) => {
      const source = document.getElementById(sourceId);
      const target = document.getElementById(targetId);
      if (source && target) {
        if (source.type === 'checkbox') target.checked = source.checked;
        else target.value = source.value;
      }
    });
  }

  function toggleDrawerFilterSection(name) {
    const content = document.getElementById(`drawer-${name}-content`);
    const button = content?.previousElementSibling;
    if (!content || !button) return;
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded));
    content.classList.toggle('hidden', expanded);
  }

  function updateAvailabilitySelection() {
    const selected = Number(!!document.getElementById('chk-in-stock')?.checked) +
      Number(!!document.getElementById('chk-out-stock')?.checked);
    const label = document.getElementById('avail-selected-count');
    if (label) label.textContent = `${selected} selected`;
  }

  function updatePriceSelection() {
    const min = document.getElementById('price-min-input')?.value;
    const max = document.getElementById('price-max-input')?.value;
    const label = document.getElementById('highest-price-label');
    if (label) label.textContent = min || max ? `Price: ${min || '0'} – ${max || 'Any'}` : 'Set a price range';
  }

  function updateSortSelection() {
    // Sorting is applied immediately so the selected order is reflected in the list.
    applyCollectionFilters();
  }

  function removeAllCollectionFilters() {
    filterState.occasions.clear();
    filterState.types.clear();
    const inStock = document.getElementById('chk-in-stock');
    const outStock = document.getElementById('chk-out-stock');
    const min = document.getElementById('price-min-input');
    const max = document.getElementById('price-max-input');
    const sort = document.getElementById('collection-sort');
    if (inStock) inStock.checked = false;
    if (outStock) outStock.checked = false;
    if (min) min.value = '';
    if (max) max.value = '';
    if (sort) sort.value = 'featured';
    ['desktop-chk-in-stock','desktop-chk-out-stock'].forEach(id => { const el=document.getElementById(id); if(el) el.checked=false; });
    ['desktop-price-min','desktop-price-max'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
    const desktopSort = document.getElementById('desktop-collection-sort'); if (desktopSort) desktopSort.value='featured';

    setupCollectionView(currentRoute);
    updateAvailabilitySelection();
    updatePriceSelection();
    const occasionLabel = document.getElementById('occasion-selected-label');
    if (occasionLabel) occasionLabel.textContent = 'None selected';
    const chips = document.getElementById('active-filter-chips');
    if (chips) { chips.innerHTML = ''; chips.classList.add('hidden'); chips.classList.remove('flex'); }
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeCollectionFilters();
  });

  function toggleFilterDropdown(name) {
    ['occasion', 'availability', 'price'].forEach(key => {
      const el = document.getElementById(`dropdown-${key}`);
      if (!el) return;
      if (key === name) el.classList.toggle('hidden');
      else el.classList.add('hidden');
    });
  }

  function toggleOccasionCheck(occ) {
    if (filterState.occasions.has(occ)) filterState.occasions.delete(occ);
    else filterState.occasions.add(occ);
    syncOccasionCheckboxes();
    applyCollectionFilters();
  }

  function syncOccasionCheckboxes() {
    document.querySelectorAll('#occasion-checkbox-list input[type="checkbox"], #desktop-occasion-checkbox-list input[type="checkbox"]').forEach(input => {
      const text = input.closest('label')?.querySelector('span')?.textContent?.trim();
      if (text) input.checked = filterState.occasions.has(text);
    });
  }

  function resetDesktopOccasionFilter() {
    filterState.occasions.clear();
    syncOccasionCheckboxes();
    applyCollectionFilters();
  }
  function toggleTypePill(t) {
    if (filterState.types.has(t) && filterState.types.size === 1) filterState.types.clear();
    else {
      filterState.types.clear();
      filterState.types.add(t);
    }
    setupCollectionView(currentRoute);
  }
  function resetOccasionFilter() {
    filterState.occasions.clear();
    setupCollectionView(currentRoute);
  }
  function resetTypeFilter() {
    filterState.types.clear();
    setupCollectionView(currentRoute);
  }
  function resetAvailabilityFilter() {
    document.getElementById('chk-in-stock').checked = false;
    document.getElementById('chk-out-stock').checked = false;
    updateAvailabilitySelection();
    applyCollectionFilters();
  }
  function resetPriceFilter() {
    document.getElementById('price-min-input').value = '';
    document.getElementById('price-max-input').value = '';
    updatePriceSelection();
    applyCollectionFilters();
  }

  function applyCollectionFilters() {
    syncDesktopControlsFromDrawer();
    const baseList = currentRoute === 'catalog'
      ? PRODUCTS
      : currentRoute === 'personalised-gifts'
        ? PRODUCTS.filter(p => p.isPersonalised)
        : PRODUCTS.filter(p => p.category === currentRoute);

    document.getElementById('count-in-stock').textContent = `(${baseList.filter(p => p.inStock).length})`;
    document.getElementById('count-out-stock').textContent = `(${baseList.filter(p => !p.inStock).length})`;
    document.getElementById('occasion-selected-label').textContent = filterState.occasions.size ? `${filterState.occasions.size} selected` : 'None selected';

    const inStockOnly = document.getElementById('chk-in-stock')?.checked;
    const outStockOnly = document.getElementById('chk-out-stock')?.checked;
    const minP = parseFloat(document.getElementById('price-min-input')?.value);
    const maxP = parseFloat(document.getElementById('price-max-input')?.value);
    const sortBy = document.getElementById('collection-sort')?.value || 'featured';

    let filtered = baseList.filter(p => {
      if (filterState.occasions.size > 0 && (!Array.isArray(p.occasions) || !p.occasions.some(o => filterState.occasions.has(o)))) return false;
      const subtypeForFilter = currentRoute === 'personalised-gifts'
        ? (p.productType === 'Cake Toppers' ? 'Personalised Cake Toppers' : p.productType)
        : (p.collectionSubtype || p.productType);
      if (filterState.types.size > 0 && !filterState.types.has(subtypeForFilter)) return false;
      if (inStockOnly && !outStockOnly && !p.inStock) return false;
      if (outStockOnly && !inStockOnly && p.inStock) return false;
      if (!isNaN(minP) && p.priceAUD < minP) return false;
      if (!isNaN(maxP) && p.priceAUD > maxP) return false;
      return true;
    });

    if (sortBy === 'price-asc') filtered.sort((a, b) => a.priceAUD - b.priceAUD);
    if (sortBy === 'price-desc') filtered.sort((a, b) => b.priceAUD - a.priceAUD);
    if (sortBy === 'alpha-asc') filtered.sort((a, b) => a.title.localeCompare(b.title));

    const productCountText = `${filtered.length} product${filtered.length === 1 ? '' : 's'}`;
    document.getElementById('collection-product-count').textContent = productCountText;
    const drawerCount = document.getElementById('drawer-product-count');
    if (drawerCount) drawerCount.textContent = productCountText;
    updateAvailabilitySelection();
    updatePriceSelection();

    const chips = [];
    filterState.occasions.forEach(o => chips.push(`<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-oz-sand border border-oz-border text-xs font-medium text-oz-walnut">${o} <button type="button" onclick="toggleOccasionCheck('${o.replace(/'/g, "\\'")}')">×</button></span>`));
    filterState.types.forEach(t => chips.push(`<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-oz-sand border border-oz-border text-xs font-medium text-oz-walnut">${t} <button type="button" onclick="toggleTypePill('${t}')">×</button></span>`));
    const chipBar = document.getElementById('active-filter-chips');
    if (chips.length) {
      chipBar.innerHTML = chips.join('') + `<button type="button" onclick="resetOccasionFilter(); resetTypeFilter();" class="text-xs underline text-oz-copper ml-2">Clear all</button>`;
      chipBar.classList.remove('hidden');
      chipBar.classList.add('flex');
    } else {
      chipBar.classList.add('hidden');
    }

    const showPortraitSize = currentRoute === 'portraits-keepsakes';
    const grid = document.getElementById('collection-products-grid');
    grid.innerHTML = filtered.length
      ? filtered.map(p => renderProductCardHTML(p, { showPortraitSize })).join('')
      : `<div class="col-span-full text-center py-16 bg-white rounded-3xl border border-oz-border">
           <p class="font-serif text-2xl text-oz-walnut">No laser-engraved creations match those filters</p>
           <button type="button" onclick="resetOccasionFilter(); resetTypeFilter(); resetPriceFilter(); resetAvailabilityFilter();" class="mt-4 px-5 py-2.5 rounded-xl bg-oz-walnut text-oz-cream text-xs font-semibold">Reset all filters</button>
         </div>`;
    wireCollectionCardGalleries();
  }

  /* ------------------------------------------------------------------------
     Shopping Bag Drawer
     ------------------------------------------------------------------------ */
  // Keep the customer's bag and checkout details across refreshes on this device.
  // Data is removed only after the customer submits an order request.
  const CHECKOUT_STORAGE_KEY = 'ozkala_checkout_v1';

  function readSavedCheckout() {
    try {
      const raw = localStorage.getItem(CHECKOUT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      console.warn('Could not restore saved OzKala checkout:', error);
      return null;
    }
  }

  const savedCheckoutAtLoad = readSavedCheckout();
  let cart = Array.isArray(savedCheckoutAtLoad?.cart)
    ? savedCheckoutAtLoad.cart.filter(item =>
        item && PRODUCTS.some(product => product.id === item.productId) &&
        Number.isInteger(Number(item.qty)) && Number(item.qty) > 0
      ).map(item => ({
        key: String(item.key || ''),
        productId: item.productId,
        finish: item.finish === 'dark' ? 'dark' : 'natural',
        size: item.size || null,
        material: item.material || '',
        engravingText: String(item.engravingText || ''),
        occasion: String(item.occasion || ''),
        qty: Math.min(20, Number(item.qty)),
        photoKey: String(item.photoKey || ''),
        photoName: String(item.photoName || ''),
        customisationType: String(item.customisationType || '')
      }))
    : [];

  function saveCheckoutState() {
    try {
      const fieldValue = id => document.getElementById(id)?.value || '';
      const state = {
        cart,
        customer: {
          name: fieldValue('order-customer-name'),
          email: fieldValue('order-customer-email'),
          phone: fieldValue('order-customer-phone'),
          address: fieldValue('order-customer-address'),
          unit: fieldValue('order-customer-unit'),
          suburb: fieldValue('order-customer-suburb'),
          state: fieldValue('order-customer-state'),
          postcode: fieldValue('order-customer-postcode'),
          note: fieldValue('order-note')
        },
        fulfilment: fieldValue('fulfilment-method'),
        paymentMethod: fieldValue('payment-method')
      };
      localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      // The checkout remains usable if browser storage is unavailable/full.
      console.warn('Could not save OzKala checkout state:', error);
    }
  }

  function restoreCheckoutFields() {
    const saved = savedCheckoutAtLoad;
    if (!saved) return;
    const customer = saved.customer || {};
    const values = {
      'order-customer-name': customer.name,
      'order-customer-email': customer.email,
      'order-customer-phone': customer.phone,
      'order-customer-address': customer.address,
      'order-customer-unit': customer.unit,
      'order-customer-suburb': customer.suburb,
      'order-customer-state': customer.state,
      'order-customer-postcode': customer.postcode,
      'order-note': customer.note,
      'fulfilment-method': saved.fulfilment,
      'payment-method': saved.paymentMethod
    };
    Object.entries(values).forEach(([id, value]) => {
      const field = document.getElementById(id);
      if (field && typeof value === 'string') field.value = value;
    });
    const fulfilment = document.getElementById('fulfilment-method')?.value || '';
    const payment = document.getElementById('payment-method');
    const cashOption = payment?.querySelector('option[value=\"Cash on Pickup\"]');
    if (cashOption) cashOption.disabled = fulfilment === 'shipping';
    if (payment && fulfilment === 'shipping' && payment.value === 'Cash on Pickup') {
      payment.value = 'Bank Transfer';
    }
    const addressWrap = document.getElementById('order-address-wrap');
    const addressInput = document.getElementById('order-customer-address');
    if (addressWrap) addressWrap.classList.toggle('hidden', fulfilment !== 'shipping');
    ['order-customer-address', 'order-customer-suburb', 'order-customer-state', 'order-customer-postcode'].forEach(id => {
      const field = document.getElementById(id);
      if (field) field.required = fulfilment === 'shipping';
    });
  }

  function clearSavedCheckoutState() {
    try { localStorage.removeItem(CHECKOUT_STORAGE_KEY); }
    catch (error) { console.warn('Could not clear saved checkout state:', error); }
  }

  const PHOTO_DB_NAME = 'ozkala_customer_photos';
  const PHOTO_DB_STORE = 'portrait_uploads';
  const portraitPhotoMemoryFallback = new Map();

  function openPhotoDatabase() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('Browser photo storage is unavailable.'));
      const request = indexedDB.open(PHOTO_DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(PHOTO_DB_STORE)) db.createObjectStore(PHOTO_DB_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open photo storage.'));
    });
  }

  async function savePortraitPhoto(photoKey, file) {
    let db = null;
    try {
      db = await openPhotoDatabase();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(PHOTO_DB_STORE, 'readwrite');
        tx.objectStore(PHOTO_DB_STORE).put(file, photoKey);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error('Could not save portrait photo.'));
        tx.onabort = () => reject(tx.error || new Error('Portrait photo storage was blocked by the browser.'));
      });
    } catch (error) {
      // Safari private browsing and some embedded browsers restrict IndexedDB.
      // Keep the File in memory so the customer can still submit the order.
      console.warn('IndexedDB unavailable; keeping portrait photo in memory until order submission:', error);
      portraitPhotoMemoryFallback.set(photoKey, file);
    } finally {
      if (db) db.close();
    }
  }

  async function getPortraitPhoto(photoKey) {
    if (!photoKey) return null;
    if (portraitPhotoMemoryFallback.has(photoKey)) return portraitPhotoMemoryFallback.get(photoKey);
    const db = await openPhotoDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTO_DB_STORE, 'readonly');
      const request = tx.objectStore(PHOTO_DB_STORE).get(photoKey);
      request.onsuccess = () => { const result = request.result || null; db.close(); resolve(result); };
      request.onerror = () => { db.close(); resolve(portraitPhotoMemoryFallback.get(photoKey) || null); };
    });
  }

  async function deletePortraitPhoto(photoKey) {
    if (!photoKey) return;
    portraitPhotoMemoryFallback.delete(photoKey);
    try {
      const db = await openPhotoDatabase();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(PHOTO_DB_STORE, 'readwrite');
        tx.objectStore(PHOTO_DB_STORE).delete(photoKey);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (error) { console.warn('Could not delete locally stored portrait photo:', error); }
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.onerror = () => reject(reader.error || new Error('Could not read portrait photo.'));
      reader.readAsDataURL(file);
    });
  }

  async function addToCart({ productId, finish = 'natural', size = null, material, engravingText, occasion = '', qty = 1, portraitPhoto = null, customisationType = '' }) {
    const currentProduct = PRODUCTS.find(product => product.id === productId);
    if (!currentProduct || !currentProduct.inStock) { showToast('This item is currently unavailable and cannot be added to your bag.'); return; }
    const baseKey = `${productId}|${finish}|${size || ''}|${material}|${engravingText}|${occasion}|${customisationType}`;
    const photoKey = portraitPhoto ? `customer-photo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` : '';
    const key = portraitPhoto ? `${baseKey}|${photoKey}` : baseKey;
    if (portraitPhoto) {
      try { await savePortraitPhoto(photoKey, portraitPhoto); }
      catch (error) { showToast('Could not save the photo on this device. Please try again.'); return; }
    }
    const existing = !portraitPhoto && cart.find(item => item.key === key);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        key, productId, finish, size, material, engravingText, occasion, qty,
        photoKey,
        photoName: portraitPhoto ? portraitPhoto.name : '',
        customisationType
      });
    }
    saveCheckoutState();
    renderCart();
    openCartDrawer();
    showToast('Added custom item to your bag');
  }

  function updateCartQty(idx, delta) {
    if (!cart[idx]) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) {
      const removed = cart.splice(idx, 1)[0];
      if (removed?.photoKey) deletePortraitPhoto(removed.photoKey);
    }
    saveCheckoutState();
    renderCart();
  }

  function renderCart() {
    const totalItems = cart.reduce((sum, i) => sum + i.qty, 0);
    document.getElementById('cart-badge').textContent = totalItems;

    const container = document.getElementById('cart-items-container');
    let subtotalAUD = 0;

    if (!cart.length) {
      container.innerHTML = `
        <div class="text-center py-16 space-y-3">
          <p class="font-serif text-2xl text-oz-walnut">Your bag is empty</p>
          <p class="text-xs text-oz-muted">Personalise a portrait, key hanger, car charm, or keychain to begin.</p>
          <button type="button" onclick="closeCartDrawer(); navigateTo('catalog');" class="px-5 py-2.5 rounded-xl bg-oz-walnut text-oz-cream text-xs font-semibold">Explore Catalog</button>
        </div>
      `;
    } else {
      container.innerHTML = cart.map((item, idx) => {
        const p = PRODUCTS.find(x => x.id === item.productId) || PRODUCTS[0];
        const unitAUD = getUnitPriceAUD(p, item.finish, item.size);
        subtotalAUD += unitAUD * item.qty;
        const finishLabel = item.finish === 'dark' ? 'Dark Deep-Burn (+$5)' : 'Natural Engraving';
        const sizeObj = item.size ? PORTRAIT_SIZES.find(s => s.id === item.size) : null;
        const engravingText = String(item.engravingText || '').trim();

        return `
          <div class="flex gap-3.5 p-3.5 rounded-2xl bg-white border border-oz-border">
            <div class="w-16 h-16 rounded-xl bg-[#EFE6DA] p-1.5 flex-shrink-0 flex items-center justify-center">
              ${renderProductVisual(p, item.finish, '')}
            </div>
            <div class="flex-1 min-w-0">
              <h4 class="font-serif text-base font-semibold text-oz-walnut truncate">${p.title}</h4>
              <p class="text-[11px] text-oz-muted">${finishLabel}${sizeObj ? ` · ${sizeObj.label}` : ''}</p>
              ${engravingText ? `<p class="text-[11px] text-oz-copper font-medium truncate">Engraving: “${escapeHTML(engravingText)}”</p>` : ''}
              ${item.photoKey ? `<p class="text-[11px] text-oz-olive font-medium truncate">${item.customisationType === 'photo' && p.artType !== 'portrait' ? 'Customer image' : 'Portrait photo'}: ${escapeHTML(item.photoName || 'Uploaded')}</p>` : ((p.artType === 'portrait' || p.photoUpload || item.customisationType === 'photo') && !item.photoKey ? `<p class="text-[11px] text-oz-copper font-medium">Customer image required</p>` : '')}
              ${item.occasion ? `<p class="text-[10px] text-oz-olive font-semibold">Gift Card: ${item.occasion}</p>` : ''}
              <div class="mt-2 flex items-center justify-between">
                <div class="inline-flex items-center border border-oz-border rounded-lg bg-oz-cream">
                  <button type="button" onclick="updateCartQty(${idx}, -1)" class="px-2 py-0.5 text-xs font-bold">−</button>
                  <span class="px-2 text-xs font-semibold">${item.qty}</span>
                  <button type="button" onclick="updateCartQty(${idx}, 1)" class="px-2 py-0.5 text-xs font-bold">+</button>
                </div>
                <span class="text-xs font-bold text-oz-walnut">${formatPrice(unitAUD * item.qty)}</span>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    document.getElementById('cart-subtotal').textContent = formatPrice(subtotalAUD);
    const fulfilment = document.getElementById('fulfilment-method')?.value || '';
    const shippingCost = fulfilment === 'shipping' ? (subtotalAUD >= 100 ? 0 : 11.99) : 0;
    document.getElementById('cart-shipping-cost').textContent = fulfilment === 'pickup'
      ? 'Free' : fulfilment === 'shipping' ? formatPrice(shippingCost) : 'Select an option';
    document.getElementById('cart-total').textContent = fulfilment
      ? formatPrice(subtotalAUD + shippingCost) : 'Select an option';
  }

  function openCartDrawer() {
    const d = document.getElementById('cart-drawer');
    d.classList.remove('hidden');
    requestAnimationFrame(() => {
      document.getElementById('cart-backdrop').classList.remove('opacity-0');
      document.getElementById('cart-panel').classList.remove('translate-x-full');
    });
  }
  function closeCartDrawer() {
    document.getElementById('cart-backdrop').classList.add('opacity-0');
    document.getElementById('cart-panel').classList.add('translate-x-full');
    setTimeout(() => document.getElementById('cart-drawer').classList.add('hidden'), 300);
  }

  document.getElementById('cart-open-btn')?.addEventListener('click', openCartDrawer);
  document.getElementById('cart-close-btn')?.addEventListener('click', closeCartDrawer);
  document.getElementById('cart-backdrop')?.addEventListener('click', closeCartDrawer);
  document.getElementById('fulfilment-method')?.addEventListener('change', () => {
    const fulfilment = document.getElementById('fulfilment-method')?.value;
    const payment = document.getElementById('payment-method');
    const addressWrap = document.getElementById('order-address-wrap');
    const addressInput = document.getElementById('order-customer-address');
    if (fulfilment === 'shipping' && payment?.value === 'Cash on Pickup') payment.value = 'Bank Transfer';
    if (payment) {
      const cashOption = payment.querySelector('option[value="Cash on Pickup"]');
      if (cashOption) cashOption.disabled = fulfilment === 'shipping';
    }
    if (addressWrap) addressWrap.classList.toggle('hidden', fulfilment !== 'shipping');
    ['order-customer-address', 'order-customer-suburb', 'order-customer-state', 'order-customer-postcode'].forEach(id => {
      const field = document.getElementById(id);
      if (field) field.required = fulfilment === 'shipping';
    });
    saveCheckoutState();
    renderCart();
  });

  document.getElementById('checkout-form')?.addEventListener('submit', event => {
    event.preventDefault();
  });

  // Save checkout details as the customer types or changes a selection.
  ['order-customer-name', 'order-customer-email', 'order-customer-phone',
   'order-customer-address', 'order-customer-unit', 'order-customer-suburb',
   'order-customer-state', 'order-customer-postcode', 'order-note', 'payment-method'].forEach(id => {
    const field = document.getElementById(id);
    field?.addEventListener('input', () => { field.setCustomValidity(''); saveCheckoutState(); });
    field?.addEventListener('change', saveCheckoutState);
  });

  // Australian mobile validation: accept 04XXXXXXXX, +614XXXXXXXX, or 614XXXXXXXX.
  function normaliseAustralianMobile(value) {
    const cleaned = String(value || '').replace(/[\s().-]/g, '');
    if (/^04\d{8}$/.test(cleaned)) return cleaned;
    if (/^\+614\d{8}$/.test(cleaned)) return cleaned;
    if (/^614\d{8}$/.test(cleaned)) return `+${cleaned}`;
    return '';
  }

  // Geoapify-only autocomplete. Enter unit/apartment numbers separately.
  const addressField = document.getElementById('order-customer-address');
  const addressSuggestions = document.getElementById('address-suggestions');
  let addressLookupTimer = null;
  let addressLookupController = null;
  let selectedGeoapifyAddress = '';
  let geoapifySuggestionRecords = [];

  function hideAddressSuggestions() {
    if (!addressSuggestions || !addressField) return;
    addressSuggestions.classList.add('hidden');
    addressSuggestions.replaceChildren();
    geoapifySuggestionRecords = [];
    addressField.setAttribute('aria-expanded', 'false');
  }

  function getGeoapifyProperties(result) {
    return result?.properties || result || {};
  }

  function getStreetLine(properties) {
    const street = properties.street || properties.road || properties.name || '';
    const number = properties.housenumber || properties.house_number || '';
    return [number, street].filter(Boolean).join(' ').trim();
  }

  function getSuburb(properties) {
    return properties.suburb || properties.district || properties.city ||
      properties.town || properties.village || properties.municipality || '';
  }

  function formatGeoapifySuggestion(properties) {
    return [getStreetLine(properties), getSuburb(properties), properties.state,
      properties.postcode, properties.country]
      .filter(Boolean).filter((value, index, values) => values.indexOf(value) === index).join(', ');
  }

  function chooseGeoapifyAddress(index) {
    const properties = geoapifySuggestionRecords[index];
    if (!properties || !addressField) return;

    addressField.value = getStreetLine(properties);
    const suburbField = document.getElementById('order-customer-suburb');
    const stateField = document.getElementById('order-customer-state');
    const postcodeField = document.getElementById('order-customer-postcode');

    if (suburbField) suburbField.value = getSuburb(properties);
    if (stateField) stateField.value = properties.state || '';
    if (postcodeField) postcodeField.value = String(properties.postcode || '').replace(/\D/g, '').slice(0, 4);

    selectedGeoapifyAddress = addressField.value.trim();
    hideAddressSuggestions();

    [addressField, suburbField, stateField, postcodeField].forEach(field => {
      if (!field) return;
      field.setCustomValidity('');
      field.dispatchEvent(new Event('input', { bubbles: true }));
      field.dispatchEvent(new Event('change', { bubbles: true }));
    });
    addressField.focus();
    saveCheckoutState();
  }

  addressField?.addEventListener('input', () => {
    const query = addressField.value.trim();
    if (query === selectedGeoapifyAddress) {
      saveCheckoutState();
      hideAddressSuggestions();
      return;
    }
    selectedGeoapifyAddress = '';
    saveCheckoutState();
    hideAddressSuggestions();

    if (addressLookupTimer) clearTimeout(addressLookupTimer);
    if (addressLookupController) addressLookupController.abort();
    if (query.length < 4 || !addressSuggestions) return;

    if (!GEOAPIFY_API_KEY || GEOAPIFY_API_KEY === 'YOUR_GEOAPIFY_API_KEY') {
      console.info('Geoapify API key is not configured. Manual address entry remains available.');
      return;
    }

    addressLookupTimer = setTimeout(async () => {
      addressLookupController = new AbortController();
      try {
        const params = new URLSearchParams({
          text: query, filter: 'countrycode:au', limit: '6', lang: 'en',
          format: 'json', apiKey: GEOAPIFY_API_KEY
        });
        const response = await fetch(
          `https://api.geoapify.com/v1/geocode/autocomplete?${params.toString()}`,
          { signal: addressLookupController.signal, headers: { Accept: 'application/json' } }
        );
        if (!response.ok) throw new Error(`Geoapify returned ${response.status}`);

        const data = await response.json();
        const results = Array.isArray(data.results) ? data.results
          : Array.isArray(data.features) ? data.features : [];
        if (!results.length && data.statusCode) {
          throw new Error(data.message || `Geoapify returned ${data.statusCode}`);
        }

        const seen = new Set();
        const unique = [];
        results.forEach(result => {
          const properties = getGeoapifyProperties(result);
          const countryCode = String(properties.countrycode || '').toLowerCase();
          if (countryCode && countryCode !== 'au') return;
          const label = formatGeoapifySuggestion(properties);
          if (!label || seen.has(label)) return;
          seen.add(label);
          unique.push({ properties, label });
        });

        if (addressField.value.trim() !== query) return;
        addressSuggestions.replaceChildren();
        geoapifySuggestionRecords = unique.slice(0, 6).map(item => item.properties);
        geoapifySuggestionRecords.forEach((properties, index) => {
          const option = document.createElement('button');
          option.type = 'button';
          option.className = 'address-suggestion';
          option.setAttribute('role', 'option');
          option.textContent = unique[index].label;
          option.addEventListener('mousedown', event => event.preventDefault());
          option.addEventListener('click', () => chooseGeoapifyAddress(index));
          addressSuggestions.appendChild(option);
        });

        if (geoapifySuggestionRecords.length) {
          addressSuggestions.classList.remove('hidden');
          addressField.setAttribute('aria-expanded', 'true');
        } else {
          hideAddressSuggestions();
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.warn('Geoapify address lookup unavailable; manual address entry remains enabled.', error);
        }
      }
    }, 350);
  });

  addressField?.addEventListener('keydown', event => {
    if (event.key === 'Escape') hideAddressSuggestions();
    if (event.key === 'ArrowDown' && addressSuggestions && !addressSuggestions.classList.contains('hidden')) {
      const first = addressSuggestions.querySelector('.address-suggestion');
      if (first) { event.preventDefault(); first.focus(); }
    }
  });

  addressSuggestions?.addEventListener('keydown', event => {
    const options = [...addressSuggestions.querySelectorAll('.address-suggestion')];
    const index = options.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' && options.length) {
      event.preventDefault(); options[(index + 1) % options.length].focus();
    } else if (event.key === 'ArrowUp' && options.length) {
      event.preventDefault();
      if (index <= 0) addressField?.focus();
      else options[index - 1].focus();
    } else if (event.key === 'Escape') {
      hideAddressSuggestions(); addressField?.focus();
    }
  });

  document.addEventListener('click', event => {
    if (!event.target.closest('#order-address-wrap')) hideAddressSuggestions();
  });

  function generateOrderReference() {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    let randomPart;
    if (window.crypto && window.crypto.getRandomValues) {
      const bytes = new Uint8Array(4);
      window.crypto.getRandomValues(bytes);
      randomPart = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    } else {
      randomPart = Math.floor(Math.random() * 0x100000000).toString(16).padStart(8, '0').toUpperCase();
    }
    return `OZK-${datePart}-${randomPart}`;
  }

  document.getElementById('checkout-btn')?.addEventListener('click', async (event) => {
    const button = event.currentTarget;
    if (!cart.length) {
      showToast('Your bag is empty.');
      return;
    }

    const getValue = (id) => document.getElementById(id)?.value?.trim() || '';
    const fulfilment = getValue('fulfilment-method');
    const name = getValue('order-customer-name');
    const email = getValue('order-customer-email');
    const phone = getValue('order-customer-phone');
    const streetAddress = getValue('order-customer-address');
    const unitNumber = getValue('order-customer-unit');
    const suburb = getValue('order-customer-suburb');
    const state = getValue('order-customer-state');
    const postcode = getValue('order-customer-postcode');
    const address = [unitNumber, streetAddress, suburb, state, postcode, 'Australia']
      .filter(Boolean).join(', ');
    const paymentMethod = getValue('payment-method') || 'Cash on Pickup';
    const note = getValue('order-note');

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast('Please enter your name and a valid email address.');
      ( !name ? document.getElementById('order-customer-name') : document.getElementById('order-customer-email') )?.focus();
      return;
    }
    const normalisedPhone = normaliseAustralianMobile(phone);
    if (!normalisedPhone) {
      showToast('Enter a valid Australian mobile: 04XXXXXXXX or +614XXXXXXXX.');
      const phoneField = document.getElementById('order-customer-phone');
      phoneField?.setCustomValidity('Enter 10 digits starting with 04, or +614 followed by 8 digits.');
      phoneField?.reportValidity();
      phoneField?.focus();
      return;
    }
    document.getElementById('order-customer-phone')?.setCustomValidity('');
    if (!fulfilment) {
      showToast('Please choose a shipping method.');
      document.getElementById('fulfilment-method')?.focus();
      return;
    }
    if (!paymentMethod) {
      showToast('Please choose a payment method.');
      document.getElementById('payment-method')?.focus();
      return;
    }
    if (fulfilment === 'shipping') {
      const requiredAddressFields = [
        ['order-customer-address', 'Enter your street address.'],
        ['order-customer-suburb', 'Enter your suburb or town.'],
        ['order-customer-state', 'Enter your state.'],
        ['order-customer-postcode', 'Enter a valid 4-digit Australian postcode.']
      ];
      for (const [id, message] of requiredAddressFields) {
        const field = document.getElementById(id);
        const value = field?.value?.trim() || '';
        const invalidPostcode = id === 'order-customer-postcode' && !/^\d{4}$/.test(value);
        if (!value || invalidPostcode) {
          showToast(message);
          field?.setCustomValidity(message);
          field?.reportValidity();
          field?.focus();
          return;
        }
        field?.setCustomValidity('');
      }
    }
    if (fulfilment === 'shipping' && paymentMethod === 'Cash on Pickup') {
      showToast('Cash on Pickup is only available for pickup orders.');
      return;
    }

    let items;
    try {
      const photoLines = cart.filter(item => {
        const product = PRODUCTS.find(p => p.id === item.productId);
        return product?.artType === 'portrait' || product?.photoUpload || item.customisationType === 'photo';
      });
      if (photoLines.length > 4) {
        throw new Error('A maximum of four customer photo uploads can be submitted in one order. Please contact us for larger orders.');
      }
      items = await Promise.all(cart.map(async (item) => {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      if (!product) throw new Error('A product in your bag could not be found.');
      const size = item.size ? PORTRAIT_SIZES.find((s) => s.id === item.size) : null;
      let photo = null;
      if (product.artType === 'portrait' || product.photoUpload || item.customisationType === 'photo') {
        if (!item.photoKey) throw new Error(`Please add the required image for ${product.title}.`);
        const blob = await getPortraitPhoto(item.photoKey);
        if (!blob) throw new Error(`The saved image for ${product.title} is missing. Please remove and re-add this item with its image.`);
        if (blob.size > 8 * 1024 * 1024) throw new Error(`The uploaded image for ${product.title} exceeds the 8 MB limit.`);
        photo = {
          name: item.photoName || 'customer-image',
          mimeType: blob.type || 'image/jpeg',
          data: await fileToBase64(blob)
        };
      }
      if ((product.textPersonalisation || product.personalisationMode || item.customisationType === 'text') && !String(item.engravingText || '').trim() && product.artType !== 'portrait') {
        throw new Error(`Please enter the engraving text for ${product.title}.`);
      }
      return {
        productCode: PRODUCT_CODES[product.id] || product.id,
        title: product.title,
        quantity: item.qty,
        unitPrice: Number(getUnitPriceAUD(product, item.finish, item.size).toFixed(2)),
        finish: item.finish === 'dark' ? 'Dark Deep-Burn (+$5)' : 'Natural Engraving',
        size: size ? size.label : '',
        engravingText: item.engravingText || '',
        occasion: item.occasion || '',
        photo
      };
      }));
    } catch (photoError) {
      console.error('OzKala portrait upload preparation failed:', photoError);
      showToast(photoError.message || 'Could not prepare portrait photo. Please try again.');
      return;
    }

    const orderReference = generateOrderReference();
    const payload = {
      orderReference,
      customer: { name, email, phone: normalisedPhone, address },
      items,
      fulfilment,
      paymentMethod,
      note,
      website: ''
    };

    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = 'Submitting request…';
    button.classList.add('opacity-60', 'cursor-not-allowed');

    try {
      // text/plain avoids a browser CORS preflight. Google Apps Script does not
      // expose a readable cross-origin response here, so the site cannot verify
      // server-side success; the customer acknowledgement email is the check.
      await fetch(ORDER_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });

      // The customer has clicked Submit Order Request and the request has
      // been dispatched. Clear the saved copy and in-memory checkout now.
      clearSavedCheckoutState();
      await Promise.all(cart.map(item => deletePortraitPhoto(item.photoKey)));
      cart.length = 0;
      ['order-note', 'order-customer-name', 'order-customer-email',
       'order-customer-phone', 'order-customer-address', 'order-customer-unit',
       'order-customer-suburb', 'order-customer-state', 'order-customer-postcode'].forEach((id) => {
        const field = document.getElementById(id);
        if (field) field.value = '';
      });
      const fulfilmentSelect = document.getElementById('fulfilment-method');
      if (fulfilmentSelect) fulfilmentSelect.value = '';
      const paymentSelect = document.getElementById('payment-method');
      if (paymentSelect) paymentSelect.value = 'Cash on Pickup';
      const addressWrap = document.getElementById('order-address-wrap');
      if (addressWrap) addressWrap.classList.add('hidden');
      ['order-customer-address', 'order-customer-suburb', 'order-customer-state', 'order-customer-postcode'].forEach(id => {
        const field = document.getElementById(id);
        if (field) field.required = false;
      });
      const cashOption = paymentSelect?.querySelector('option[value="Cash on Pickup"]');
      if (cashOption) cashOption.disabled = false;
      renderCart();
      closeCartDrawer();
      refreshAfterOrderAcknowledgement = true;
      openModal(`
        <div class="text-center py-7 sm:py-10 space-y-5">
          <div class="mx-auto w-14 h-14 rounded-full bg-oz-sand flex items-center justify-center text-oz-olive">
            <svg class="w-7 h-7" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
          </div>
          <h2 class="font-serif text-2xl sm:text-3xl font-semibold text-oz-walnut">Order request received</h2>
          <p class="text-sm sm:text-base text-oz-walnut">Your order has been received. Your reference is <strong class="block mt-2 text-oz-copper break-all">${escapeHTML(orderReference)}</strong></p>
          <p class="text-xs leading-relaxed text-oz-muted">This is an acknowledgement of your request, not an order confirmation. Our team will contact you to confirm the order and next steps.</p>
          <div class="flex justify-center pt-2">
            <button type="button" id="order-success-ok" class="px-8 py-3 rounded-xl bg-oz-walnut hover:bg-oz-copper text-oz-cream text-sm font-semibold transition">OK</button>
          </div>
        </div>
      `);
      const successOkButton = document.getElementById('order-success-ok');
      if (successOkButton) successOkButton.addEventListener('click', closeModal);
    } catch (error) {
      console.error('OzKala order submission failed:', error);
      showToast('We could not send your request. Please try again or email ozkalacreations@gmail.com.');
    } finally {
      button.disabled = false;
      button.textContent = originalLabel;
      button.classList.remove('opacity-60', 'cursor-not-allowed');
    }
  });

  /* ------------------------------------------------------------------------
     Universal Modal, Search & Policies
     ------------------------------------------------------------------------ */
  function openModal(html) {
    const modal = document.getElementById('universal-modal');
    document.getElementById('modal-body').innerHTML = html;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  let refreshAfterOrderAcknowledgement = false;

  function closeModal() {
    const modal = document.getElementById('universal-modal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');

    if (refreshAfterOrderAcknowledgement) {
      refreshAfterOrderAcknowledgement = false;
      // Reload after either acknowledgement button (or modal dismissal).
      window.location.reload();
    }
  }

  document.getElementById('modal-close-btn')?.addEventListener('click', closeModal);
  document.getElementById('modal-backdrop')?.addEventListener('click', closeModal);

  function openSearchModal() {
    openModal(`
      <div class="space-y-4">
        <h3 class="font-serif text-2xl sm:text-3xl font-semibold text-oz-walnut">Search OzKala Creations</h3>
        <input id="live-search-input" type="search" autofocus placeholder="Search key hangers, portraits, car charms, earrings, Dashain..." class="w-full px-4 py-3.5 rounded-2xl bg-white border border-oz-border text-sm text-oz-walnut focus:outline-none focus:border-oz-copper" />
        <div id="live-search-results" class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pt-1"></div>
      </div>
    `);

    const input = document.getElementById('live-search-input');
    const resultsBox = document.getElementById('live-search-results');

    function renderSearchMatches(q) {
      const term = q.trim().toLowerCase();
      const matches = PRODUCTS.filter(p =>
        !term ||
        p.title.toLowerCase().includes(term) ||
        p.productType.toLowerCase().includes(term) ||
        p.occasions.some(o => o.toLowerCase().includes(term)) ||
        p.description.toLowerCase().includes(term)
      );
      resultsBox.innerHTML = matches.length ? matches.map(p => `
        <button type="button" onclick="closeModal(); openQuickViewModal('${p.id}')" class="flex items-center gap-3 p-3 rounded-2xl bg-white border border-oz-border hover:border-oz-copper text-left transition">
          <div class="w-14 h-14 rounded-xl bg-[#EFE6DA] p-1.5 flex-shrink-0 flex items-center justify-center">
            ${renderProductVisual(p, 'natural', '')}
          </div>
          <div class="min-w-0">
            <p class="font-serif text-base font-semibold text-oz-walnut truncate">${p.title}</p>
            <p class="text-xs text-oz-muted">${p.productType} · ${formatPrice(p.priceAUD)}</p>
          </div>
        </button>
      `).join('') : `<p class="col-span-full text-sm text-oz-muted py-6 text-center">No matching items found.</p>`;
    }

    renderSearchMatches('');
    input.addEventListener('input', (e) => renderSearchMatches(e.target.value));
  }

  document.getElementById('search-open-btn')?.addEventListener('click', openSearchModal);
document.getElementById('open-video-btn')?.addEventListener('click', () => {
    openModal(`
      <div class="space-y-4">
        <span class="text-xs font-semibold uppercase tracking-widest text-oz-copper">Behind the Laser Beam</span>
        <h3 class="font-serif text-2xl sm:text-3xl font-semibold text-oz-walnut">0.05mm Precision Engraving in Sydney</h3>
        <div class="aspect-video rounded-2xl bg-[#1F1914] border border-oz-border p-6 flex flex-col items-center justify-center text-center text-oz-cream space-y-3">
          <div class="w-24 h-24">${getOzKalaLogoSVG('light')}</div>
          <p class="text-sm text-oz-cream/85 max-w-md">
            Every 3mm basswood plywood portrait, Ankhi Jhyal key hanger, and car charm is test-calibrated for grain depth, hand-sanded smooth, and sealed with natural finish before shipping.
          </p>
        </div>
      </div>
    `);
  });

  function openPolicyModal(type) {
    const policies = {
      shipping: {
        title: 'Australia-Wide Shipping Policy',
        body: 'All custom laser-engraved orders are handcrafted in Sydney. Local pickup is free. Standard Australia-wide shipping is $11.99 AUD on orders under $100, and shipping is free on orders of $100 or more. Your order is a request until we reply to confirm the items, total and collection or delivery arrangements. For bank transfer orders, payment details are provided privately after confirmation.'
      },
      refund: {
        title: 'Digital Proof & Refund Policy',
        body: 'Before engraving personalised portraits or custom wording, we email a complimentary digital layout proof. Because custom items are etched specifically for you, change-of-mind returns are unavailable once engraved, though any transit damage is replaced free of charge.'
      },
      privacy: {
        title: 'Privacy Policy',
        body: 'Uploaded family or pet photographs and personal inscriptions are used strictly to prepare your laser engraving file and are never shared with third parties.'
      },
      terms: {
        title: 'Terms of Service',
        body: 'Natural grain variations in our 3mm basswood plywood make every OzKala Creations piece unique. Natural Engraving preserves warm wood tones, while Dark Deep-Burn (+$5 AUD) increases char depth and contrast.'
      }
    };
    const p = policies[type] || policies.shipping;
    openModal(`
      <div class="space-y-3 py-2">
        <span class="text-xs font-semibold uppercase tracking-widest text-oz-copper">OzKala Creations</span>
        <h3 class="font-serif text-3xl font-semibold text-oz-walnut">${p.title}</h3>
        <p class="text-sm sm:text-base text-oz-muted leading-relaxed">${p.body}</p>
      </div>
    `);
  }

  /* ------------------------------------------------------------------------
     Frequently Asked Questions Accordion
     ------------------------------------------------------------------------ */
  const FAQS = [
    {
      q: 'What is the difference between Natural Engraving and Dark Deep-Burn (+$5)?',
      a: 'Natural Engraving creates a lighter, subtle mark that lets the natural timber grain remain visible. Dark Deep-Burn (+$5 AUD) uses a deeper engraving finish to create a darker, higher-contrast result.'
    },
    {
      q: 'Can you engrave Nepali (Devanagari) script as well as English?',
      a: 'Yes. We can engrave English and Nepali (Devanagari) script on suitable products. Enter your preferred wording when personalising your item. If you have a specific font or layout request, please contact us before ordering.'
    },
    {
      q: 'Can I upload my own photo?',
      a: 'Yes. Photo uploads are available on selected products displaying the “Personalise Me” badge. If you would like to use your own photo on another item, email us at ozkalacreations@gmail.com and we will be happy to discuss it.'
    },
    {
      q: 'How long does production and delivery take?',
      a: 'Production is completed on the same day your payment is received. After dispatch, delivery usually takes 2–7 business days, depending on your location and the delivery network.'
    },
    {
      q: 'Do you deliver across Australia?',
      a: 'Yes. We offer delivery across Australia to eligible Australian postcodes. Enter your delivery address during checkout to confirm whether your postcode is supported.'
    },
    {
      q: 'Can I collect my order?',
      a: 'Yes. Local collection is available from the OzKala Creations office. Once your order is ready, our team will contact you to arrange a suitable collection time.'
    }
  ];

  function renderFAQs() {
    const box = document.getElementById('faq-accordion');
    if (!box) return;
    box.innerHTML = FAQS.map((item, idx) => {
      const isOpen = idx === 0;
      return `
        <div class="faq-item rounded-2xl bg-white border border-oz-border overflow-hidden" data-open="${isOpen ? 'true' : 'false'}">
          <button type="button" aria-expanded="${isOpen}" onclick="toggleFAQItem(this)" class="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-oz-walnut hover:text-oz-copper transition">
            <span>${item.q}</span>
            <span class="faq-icon text-oz-copper text-xl leading-none select-none">+</span>
          </button>
          <div class="faq-content">
            <div class="px-5 pb-4 pt-1 text-sm text-oz-muted leading-relaxed border-t border-oz-border/50">
              ${item.a}
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function toggleFAQItem(btn) {
    const item = btn?.closest('.faq-item');
    if (!item) return;
    const nextOpen = item.getAttribute('data-open') !== 'true';
    item.setAttribute('data-open', nextOpen ? 'true' : 'false');
    btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
  }

  /* ------------------------------------------------------------------------
     Currency, Mobile Drawer, Forms & Toast
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.currency-select').forEach(sel => {
    sel.addEventListener('change', (e) => {
      currentCurrency = e.target.value;
      document.querySelectorAll('.currency-select').forEach(o => o.value = currentCurrency);
      renderHero();
      document.getElementById('home-products-grid').innerHTML = ['photo-portrait', 'ganesha-cutout-charm'].map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean).map(p => renderProductCardHTML(p)).join('');
      wireHomeCardGalleries();
      if (Object.keys(COLLECTION_META).includes(currentRoute)) {
        applyCollectionFilters();
      }
      renderCart();
      showToast(`Currency updated to ${CURRENCIES[currentCurrency].label}`);
    });
  });

  function openMobileDrawer() {
    const d = document.getElementById('mobile-drawer');
    d.classList.remove('hidden');
    requestAnimationFrame(() => {
      document.getElementById('mobile-drawer-backdrop').classList.remove('opacity-0');
      document.getElementById('mobile-drawer-panel').classList.remove('-translate-x-full');
    });
  }
  function closeMobileDrawer() {
    document.getElementById('mobile-drawer-backdrop').classList.add('opacity-0');
    document.getElementById('mobile-drawer-panel').classList.add('-translate-x-full');
    setTimeout(() => document.getElementById('mobile-drawer').classList.add('hidden'), 300);
  }
  document.getElementById('mobile-menu-btn')?.addEventListener('click', openMobileDrawer);
  document.getElementById('mobile-drawer-close')?.addEventListener('click', closeMobileDrawer);
  document.getElementById('mobile-drawer-backdrop')?.addEventListener('click', closeMobileDrawer);

  document.getElementById('contact-page-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = [...form.querySelectorAll('input, select, textarea')];
    const [name, email, category, material, details] = fields.map((field) => field.value.trim());
    const submitButton = form.querySelector('[type="submit"]');
    const success = document.getElementById('contact-form-success');
    if (!name || !email || !details) {
      if (success) {
        success.textContent = 'Please complete your name, email and project details.';
        success.classList.remove('hidden');
      }
      return;
    }
    const originalButtonText = submitButton?.textContent?.trim() || 'Send Message & Request Proof';
    if (submitButton) { submitButton.disabled = true; submitButton.textContent = 'Sending enquiry…'; }
    try {
      await fetch(ORDER_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'contact',
          name, email, category, material, details,
          website: ''
        })
      });
      form.reset();
      if (success) {
        success.textContent = 'Your enquiry has been submitted to OzKala Creations. We will reply by email as soon as possible.';
        success.classList.remove('hidden');
      }
    } catch (error) {
      console.error('OzKala contact form submission failed:', error);
      if (success) {
        success.textContent = 'We could not send your enquiry. Please try again or email ozkalacreations@gmail.com.';
        success.classList.remove('hidden');
      }
    } finally {
      if (submitButton) { submitButton.disabled = false; submitButton.textContent = originalButtonText; }
    }
  });

  let toastTimer;
  function showToast(msg) {
    const b = document.getElementById('toast-banner');
    document.getElementById('toast-message').textContent = msg;
    b.classList.remove('opacity-0', 'translate-y-3');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => b.classList.add('opacity-0', 'translate-y-3'), 3000);
  }

  // Expose handlers referenced by inline event attributes
  window.navigateTo = navigateTo;
  window.setHeroSlide = setHeroSlide;
  window.updateCardSize = updateCardSize;
  window.addCardToCart = addCardToCart;
  window.openQuickViewModal = openQuickViewModal;
  window.openProductPage = openProductPage;
  window.openCollectionFilters = openCollectionFilters;
  window.toggleDesktopCollectionPopover = toggleDesktopCollectionPopover;
  window.syncDesktopCollectionFilters = syncDesktopCollectionFilters;
  window.resetDesktopCollectionPrice = resetDesktopCollectionPrice;
  window.resetDesktopOccasionFilter = resetDesktopOccasionFilter;
  window.toggleDrawerFilterSection = toggleDrawerFilterSection;
  window.updateAvailabilitySelection = updateAvailabilitySelection;
  window.updatePriceSelection = updatePriceSelection;
  window.updateSortSelection = updateSortSelection;
  window.removeAllCollectionFilters = removeAllCollectionFilters;
  window.applyAndCloseCollectionFilters = applyAndCloseCollectionFilters;
  window.closeCollectionFilters = closeCollectionFilters;
  window.toggleFilterDropdown = toggleFilterDropdown;
  window.toggleOccasionCheck = toggleOccasionCheck;
  window.toggleTypePill = toggleTypePill;
  window.resetOccasionFilter = resetOccasionFilter;
  window.resetTypeFilter = resetTypeFilter;
  window.resetAvailabilityFilter = resetAvailabilityFilter;
  window.resetPriceFilter = resetPriceFilter;
  window.applyCollectionFilters = applyCollectionFilters;
  window.updateCartQty = updateCartQty;
  window.closeCartDrawer = closeCartDrawer;
  window.openSearchModal = openSearchModal;
  window.openPolicyModal = openPolicyModal;
  window.closeModal = closeModal;
  window.closeMobileDrawer = closeMobileDrawer;
  window.toggleFAQItem = toggleFAQItem;
  window.showToast = showToast;

  window.addEventListener('popstate', routeFromLocation);

  window.addEventListener('DOMContentLoaded', () => {
    try {
      document.getElementById('header-logo-slot').innerHTML = getOzKalaLogoSVG('dark');
      document.getElementById('footer-logo-slot').innerHTML = getOzKalaLogoSVG('light');
      renderHero();
      document.getElementById('home-products-grid').innerHTML = ['photo-portrait', 'ganesha-cutout-charm'].map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean).map(p => renderProductCardHTML(p)).join('');
      wireHomeCardGalleries();
      renderFAQs();
      restoreCheckoutFields();
      renderCart();
      routeFromLocation();
    } catch (err) {
      console.error('Failed to initialise OzKala Creations storefront:', err);
    }
  });
})();