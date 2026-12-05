/* ==========================================================================
   OzKala Creations — Storefront Application Logic (app.js)
   Handles logo rendering, currency conversion, catalog filtering/sorting,
   personalisation modals, shopping bag state, FAQs, and navigation.
   ========================================================================== */

(function () {
  'use strict';

  // Google Apps Script web app endpoint for order submissions.
  const ORDER_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwxq2nGQcw3Gl0JtezDYukun-kf2a_MC_H2h2ihft8THOGXWYEnVA1_-r54hvyaDGsl/exec';
  const PRODUCT_CODES = {
    'ankhi-jhyal-key-hanger': 'OZ-WD-001',
    'pagoda-desk-figurine': 'OZ-WD-002',
    'himalayan-car-charm': 'OZ-WC-001',
    'botanical-wood-earrings': 'OZ-WC-002',
    'heritage-bookmark': 'OZ-WC-003',
    'custom-photo-keychain': 'OZ-KM-001',
    'fridge-magnet-keepsake': 'OZ-KM-002',
    'family-photo-portrait': 'OZ-PK-001'
  };

  /**
   * Renders the OzKala Creations SVG logo in dark ('#1F1914') or light ('#FAF6F0') theme.
   * @param {'dark'|'light'} theme
   * @returns {string}
   */
  function getOzKalaLogoSVG(theme = 'dark') {
    const strokeColor = theme === 'light' ? '#FAF6F0' : '#1F1914';
    const accentColor = theme === 'light' ? '#F7C873' : '#1F1914';
    return `
      <svg viewBox="0 0 280 280" class="w-full h-full" fill="none" role="img" aria-label="OzKala Creations Logo">
        <path d="M 228 72 A 104 104 0 1 0 238 178" stroke="${strokeColor}" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M 224 65 A 104 104 0 0 0 176 38" stroke="${strokeColor}" stroke-width="3.5" stroke-linecap="round" opacity="0.7"/>
        <path d="M 241 168 A 104 104 0 0 1 215 214" stroke="${strokeColor}" stroke-width="3.5" stroke-linecap="round" opacity="0.7"/>

        <g class="laser-spark">
          <rect x="206" y="42" width="32" height="14" rx="3" fill="${strokeColor}"/>
          <path d="M 212 56 L 232 56 L 226 76 L 218 76 Z" fill="${strokeColor}"/>
          <line x1="222" y1="76" x2="222" y2="96" stroke="${accentColor}" stroke-width="2.5"/>
          <line x1="222" y1="96" x2="206" y2="85" stroke="${accentColor}" stroke-width="2" stroke-linecap="round"/>
          <line x1="222" y1="96" x2="238" y2="85" stroke="${accentColor}" stroke-width="2" stroke-linecap="round"/>
          <line x1="222" y1="96" x2="210" y2="94" stroke="${accentColor}" stroke-width="1.8" stroke-linecap="round"/>
          <line x1="222" y1="96" x2="234" y2="94" stroke="${accentColor}" stroke-width="1.8" stroke-linecap="round"/>
        </g>

        <text x="105" y="154" text-anchor="end" fill="${strokeColor}" font-family="'Plus Jakarta Sans', sans-serif" font-weight="800" font-size="56" letter-spacing="-1.5">Oz</text>
        <text x="112" y="155" text-anchor="start" fill="${strokeColor}" font-family="'Noto Sans Devanagari', sans-serif" font-weight="800" font-size="54">कला</text>
        <line x1="86" y1="102" x2="246" y2="102" stroke="${strokeColor}" stroke-width="5" stroke-linecap="round"/>

        <defs>
          <path id="ozkala-bottom-arc" d="M 62 195 A 102 102 0 0 0 218 195"/>
        </defs>
        <text fill="${strokeColor}" font-family="'Plus Jakarta Sans', sans-serif" font-weight="600" font-size="25" letter-spacing="2">
          <textPath href="#ozkala-bottom-arc" startOffset="50%" text-anchor="middle">Creations</textPath>
        </text>
      </svg>
    `;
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
      subtypes: ['Key Hangers', 'Desk & Dashboard Figurines', 'Plaques & Signs']
    },
    'wearables-charms': {
      title: 'Wearables & Charms',
      desc: 'Featherlight 3mm basswood plywood earrings, rear-view car charms, and page-marking bookmarks.',
      subtypes: ['Earrings', 'Car Charms', 'Bookmarks']
    },
    'keychains-magnets': {
      title: 'Keychains & Magnets',
      desc: 'Everyday carry 3mm basswood plywood keychains and magnetic keepsakes personalised with names, dates, or Devanagari script.',
      subtypes: ['Keychains', 'Fridge Magnets']
    },
    'portraits-keepsakes': {
      title: 'Portraits & Keepsakes',
      desc: 'High-detail laser-engraved 3mm basswood plywood photo portraits available in Small, Medium, and Large sizes.',
      subtypes: ['Portraits']
    },
    'catalog': {
      title: 'Catalog',
      desc: 'All OzKala Creations 3mm basswood plywood pieces in one place. Filter by occasion, product type, availability, or price.',
      subtypes: [
        'Key Hangers',
        'Desk & Dashboard Figurines',
        'Plaques & Signs',
        'Earrings',
        'Car Charms',
        'Bookmarks',
        'Keychains',
        'Fridge Magnets',
        'Portraits'
      ]
    }
  };

  /**
   * Place your product photos inside an `images/` folder next to index.html,
   * e.g. `images/ankhi-jhyal-key-hanger.jpg`, and set `image` (and optional `darkImage`).
   * Leave `image: null` to display the built-in laser-engraved basswood preview.
   */
  const PRODUCTS = [
    {
      id: 'ankhi-jhyal-key-hanger',
      title: 'Ankhi Jhyal Carved Key Hanger',
      image: 'images/wall-desk-decor/ankhi-jhyal-key-hanger-placeholder.svg',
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
      description: 'Intricate Newari lattice key hanger crafted from 3mm basswood plywood with 5 brass hooks and custom engraved nameplate.'
    },
    {
      id: 'himalayan-car-charm',
      title: 'Himalayan Car Charm & Pendant',
      image: 'images/wearables-charms/himalayan-car-charm-placeholder.svg',
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Car Charms',
      priceAUD: 22.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'शुभ यात्रा',
      occasions: ['Birthday', 'Graduation', 'Dashain'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'charm',
      description: 'Rear-view mirror 3mm basswood plywood car charm with woven cord and laser engraving.'
    },
    {
      id: 'botanical-wood-earrings',
      title: 'Mandala 3mm Basswood Earrings',
      image: 'images/wearables-charms/botanical-wood-earrings-placeholder.svg',
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Earrings',
      priceAUD: 26.99,
      compareAtAUD: 32.00,
      sale: true,
      inStock: true,
      defaultPreviewText: 'OZKALA',
      occasions: ["Mother's Day", 'Birthday', 'Tihar', 'Bhaitika'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'earrings',
      description: 'Ultra-lightweight laser-cut 3mm basswood plywood earrings finished with hypoallergenic surgical steel hooks.'
    },
    {
      id: 'custom-photo-keychain',
      title: 'Custom Engraved Photo Keychain',
      image: 'images/keychains-magnets/custom-photo-keychain-placeholder.svg',
      darkImage: null,
      category: 'keychains-magnets',
      productType: 'Keychains',
      priceAUD: 24.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'KATHMANDU',
      occasions: ["Father's Day", 'Anniversary', 'Rakshya Bandhan', 'Bhaitika'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'keychain',
      description: 'Pocket-sized 3mm basswood plywood keepsake keychain with stainless split ring and custom text.'
    },
    {
      id: 'fridge-magnet-keepsake',
      title: 'Engraved Basswood Fridge Magnet',
      image: 'images/keychains-magnets/fridge-magnet-keepsake-placeholder.svg',
      darkImage: null,
      category: 'keychains-magnets',
      productType: 'Fridge Magnets',
      priceAUD: 18.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'HOME SWEET HOME',
      occasions: ['Housewarming', "Mother's Day", 'Tihar'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'magnet',
      description: 'Strong magnet-backed 3mm basswood plywood keepsake featuring crisp laser-etched artwork.'
    },
    {
      id: 'pagoda-desk-figurine',
      title: 'Tiered Pagoda Desk & Dashboard Figurine',
      image: 'images/wall-desk-decor/pagoda-desk-figurine-placeholder.svg',
      darkImage: null,
      category: 'wall-desk-decor',
      productType: 'Desk & Dashboard Figurines',
      priceAUD: 39.99,
      compareAtAUD: 49.99,
      sale: true,
      inStock: true,
      defaultPreviewText: 'ॐ शान्ति',
      occasions: ['Dashain', 'Tihar', 'Graduation', 'Housewarming'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'figurine',
      description: 'Freestanding layered 3mm basswood plywood figurine designed for desks, shelves, or car dashboards.'
    },
    {
      id: 'heritage-bookmark',
      title: 'Carved Pillar Engraved Bookmark',
      image: 'images/wearables-charms/heritage-bookmark-placeholder.svg',
      darkImage: null,
      category: 'wearables-charms',
      productType: 'Bookmarks',
      priceAUD: 19.99,
      compareAtAUD: null,
      sale: false,
      inStock: true,
      defaultPreviewText: 'READ & CREATE',
      occasions: ['Graduation', 'Birthday', 'Bhaitika', 'Rakshya Bandhan'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'bookmark',
      description: 'Slim 3mm basswood plywood bookmark with tassel and personalised inscription.'
    },
    {
      id: 'family-photo-portrait',
      title: 'Laser-Engraved Family Photo Portrait',
      image: 'images/portraits-keepsakes/family-photo-portrait-placeholder.svg',
      darkImage: null,
      category: 'portraits-keepsakes',
      productType: 'Portraits',
      priceAUD: 69.99,
      compareAtAUD: 84.99,
      sale: true,
      inStock: true,
      hasSizes: true,
      defaultPreviewText: 'FOREVER FAMILY',
      occasions: ['Anniversary', "Mother's Day", "Father's Day", 'Dashain'],
      materials: [{ name: '3mm Basswood Plywood', hex: '#D2A674' }],
      artType: 'portrait',
      description: 'Photo-grade 0.05mm laser-engraved 3mm basswood plywood portrait with stand and custom caption.'
    }
  ];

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
    'Dashain, Tihar, Bhaitika & Rakshya Bandhan Keepsakes · Free Pickup or $11.99 Standard Shipping →'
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
      eyebrow: 'Ozकला Creations · Sydney Laser Studio',
      badge: 'Featured Creation',
      title: 'Heritage Ankhi Jhyal Key Hanger',
      subtitle: 'Newari carved window lattice crafted from 3mm basswood plywood. Available in Natural Engraving or Dark Deep-Burn (+$5 AUD).',
      productId: 'ankhi-jhyal-key-hanger',
      targetRoute: 'wall-desk-decor',
      ctaLabel: 'Shop Wall & Desk Decor'
    },
    {
      eyebrow: '0.05mm Basswood Photo Etching',
      badge: 'Custom Portraits',
      title: 'Laser-Engraved Family Photo Portraits',
      subtitle: 'Custom photo engraving on 3mm basswood plywood in Small, Medium, and Large sizes.',
      productId: 'family-photo-portrait',
      targetRoute: 'portraits-keepsakes',
      ctaLabel: 'Shop Portraits & Sizes'
    },
    {
      eyebrow: 'Everyday Pocket & Car Keepsakes',
      badge: 'Popular Gifts',
      title: 'Charms, Earrings, Bookmarks & Keychains',
      subtitle: 'Lightweight 3mm basswood plywood gifts personalised with names, dates, or Nepali script for festivals and milestones.',
      productId: 'himalayan-car-charm',
      targetRoute: 'catalog',
      ctaLabel: 'Browse All Products'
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
    document.getElementById('hero-view-counter').textContent = `${heroSlideIdx + 1} / ${HERO_SLIDES.length}`;
    document.getElementById('hero-price').textContent = formatPrice(p.priceAUD);

    const cmpEl = document.getElementById('hero-compare-price');
    if (p.compareAtAUD) {
      cmpEl.textContent = formatPrice(p.compareAtAUD);
      cmpEl.classList.remove('hidden');
    } else {
      cmpEl.classList.add('hidden');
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
    // Portrait products must pass through their detail view so a photo is attached.
    if (p.hasSizes) {
      openQuickViewModal(productId);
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

    confirmBtn?.addEventListener('click', () => {
      const val = (inputEl?.value || '').slice(0, FREE_TEXT_CHAR_LIMIT).trim();
      st.finish = modalFinish;
      if (p.hasSizes) st.size = modalSize;
      st.text = val;
      refreshSingleCard(p.id);
      closeModal();
      addToCart({
        productId: p.id,
        finish: modalFinish,
        size: p.hasSizes ? modalSize : null,
        material: p.materials[0].name,
        engravingText: val,
        occasion: '',
        qty: 1
      });
    });
  }

  function renderProductCardHTML(p, options = {}) {
    const showSizeOnCard = Boolean(p.hasSizes && options.showPortraitSize);
    const st = getCardState(p.id);
    const unitPrice = getUnitPriceAUD(p, st.finish, showSizeOnCard ? st.size : 'small');
    return `
      <article class="group bg-white border border-oz-border rounded-2xl overflow-hidden shadow-2xs hover:shadow-warm transition-all flex flex-col justify-between">
        <div>
          <div onclick="openQuickViewModal('${p.id}')" class="relative aspect-[4/3] bg-gradient-to-br from-[#EFE6DA] to-[#E4D7C6] p-4 flex items-center justify-center cursor-pointer overflow-hidden">
            <div data-card-art="${p.id}" class="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
              ${renderProductVisual(p, st.finish, '')}
            </div>
            ${p.sale ? `<span class="absolute bottom-3 left-3 px-3 py-0.5 rounded-full bg-oz-olive text-white text-xs font-semibold">Sale</span>` : ''}
            <span class="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-white/85 text-oz-walnut text-[10px] font-semibold border border-oz-border">
              ${p.productType}
            </span>
          </div>

          <div class="p-4 space-y-2.5">
            <div>
              <h3 onclick="openQuickViewModal('${p.id}')" class="font-serif text-xl font-semibold text-oz-walnut leading-snug hover:text-oz-copper cursor-pointer transition">
                ${p.title}
              </h3>
              <div class="mt-1 flex items-center gap-2">
                ${p.compareAtAUD ? `<span class="text-xs text-oz-muted line-through">${formatPrice(p.compareAtAUD)}</span>` : ''}
                <span data-card-price="${p.id}" class="text-sm font-bold text-oz-walnut">${formatPrice(unitPrice)}</span>
              </div>
            </div>

            ${showSizeOnCard ? `
              <div>
                <label class="sr-only">Portrait Size</label>
                <select onchange="updateCardSize('${p.id}', this.value)" class="w-full px-2.5 py-1.5 rounded-lg bg-oz-cream border border-oz-border text-xs font-medium text-oz-walnut">
                  ${PORTRAIT_SIZES.map(sz => `<option value="${sz.id}" ${st.size === sz.id ? 'selected' : ''}>${sz.label}${sz.deltaAUD ? ' (+$' + sz.deltaAUD + ')' : ''}</option>`).join('')}
                </select>
              </div>
            ` : ''}
          </div>
        </div>

        <div class="px-4 pb-4 pt-1 flex items-center gap-2">
          <button type="button" onclick="addCardToCart('${p.id}')" class="w-full py-2.5 px-3 rounded-xl bg-oz-walnut hover:bg-oz-copper text-oz-cream text-xs font-semibold transition">
            Add to bag
          </button>
        </div>
      </article>
    `;
  }

  // Compress customer portrait uploads before keeping them in this browser.
  // This avoids localStorage quota failures while retaining enough detail for engraving.
  function optimisePortraitPhoto(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\/(jpeg|png|webp)$/i.test(file.type)) {
        reject(new Error('Please choose a JPG, PNG or WebP image.'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('The selected photo could not be read.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('The selected photo could not be opened.'));
        img.onload = () => {
          const maxSide = 1400;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          let dataUrl = canvas.toDataURL('image/jpeg', 0.68);
          const base64 = dataUrl.split(',')[1] || '';
          const bytes = Math.floor(base64.length * 3 / 4);
          if (bytes > 900 * 1024) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.52);
            const compactBase64 = dataUrl.split(',')[1] || '';
            const compactBytes = Math.floor(compactBase64.length * 3 / 4);
            if (compactBytes <= 900 * 1024) {
              resolve({ name: (file.name || 'portrait-photo').replace(/[^\w.-]/g, '_').slice(0, 120),
                mimeType: 'image/jpeg', data: compactBase64, preview: dataUrl });
              return;
            }
            reject(new Error('This photo is too large to save on this device. Please choose a smaller image.'));
            return;
          }
          if (!base64) {
            reject(new Error('The selected photo could not be compressed.'));
            return;
          }
          resolve({ name: (file.name || 'portrait-photo').replace(/[^\w.-]/g, '_').slice(0, 120),
            mimeType: 'image/jpeg', data: base64, preview: dataUrl });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function openQuickViewModal(productId) {
    const p = PRODUCTS.find(x => x.id === productId);
    if (!p) return;
    const st = getCardState(p.id);
    let qvFinish = st.finish;
    let qvSize = st.size;
    let qvMatIdx = 0;
    let qvText = (st.text || p.defaultPreviewText || '').slice(0, FREE_TEXT_CHAR_LIMIT);
    let qvOccasion = '';
    let qvQty = 1;
    let qvPhoto = null;

    function renderQV() {
      const mat = p.materials[qvMatIdx] || p.materials[0];
      const unitPrice = getUnitPriceAUD(p, qvFinish, qvSize);

      openModal(`
        <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div class="md:col-span-5">
            <div class="aspect-square rounded-2xl bg-[#261D16] p-5 flex items-center justify-center border border-oz-border">
              ${renderProductVisual(p, qvFinish, qvText)}
            </div>
            <div class="mt-3 flex flex-wrap gap-1.5">
              ${p.occasions.map(o => `<span class="px-2.5 py-0.5 rounded-full bg-oz-sand text-[11px] font-medium text-oz-muted">${o}</span>`).join('')}
            </div>
          </div>

          <div class="md:col-span-7 space-y-3.5">
            <div>
              <span class="text-xs font-semibold uppercase tracking-wider text-oz-copper">${p.productType}</span>
              <h3 class="font-serif text-2xl sm:text-3xl font-semibold text-oz-walnut mt-0.5">${p.title}</h3>
              <p class="text-lg font-bold text-oz-walnut mt-1">${formatPrice(unitPrice)}</p>
              <p class="text-xs sm:text-sm text-oz-muted mt-1.5 leading-relaxed">${p.description}</p>
            </div>

            <div>
              <span class="block text-xs font-semibold uppercase tracking-wider text-oz-muted mb-1.5">Engraving Finish</span>
              <div class="grid grid-cols-2 gap-2">
                ${ENGRAVING_FINISHES.map(f => `
                  <button type="button" data-qv-finish="${f.id}" class="py-2 px-3 rounded-xl border text-xs font-semibold transition ${qvFinish === f.id ? 'bg-oz-walnut text-oz-cream border-oz-walnut' : 'bg-white text-oz-walnut border-oz-border'}">
                    ${f.label} (${f.badge})
                  </button>
                `).join('')}
              </div>
            </div>

            ${p.hasSizes ? `
              <div>
                <span class="block text-xs font-semibold uppercase tracking-wider text-oz-muted mb-1.5">Portrait Size</span>
                <div class="grid grid-cols-3 gap-2">
                  ${PORTRAIT_SIZES.map(sz => `
                    <button type="button" data-qv-size="${sz.id}" class="py-2 px-2 rounded-xl border text-xs font-semibold transition ${qvSize === sz.id ? 'bg-oz-sand border-oz-copper text-oz-walnut' : 'bg-white border-oz-border text-oz-muted'}">
                      ${sz.label}
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            ${p.hasSizes ? `
              <div class="rounded-xl border border-oz-border bg-oz-cream p-3">
                <label for="qv-portrait-photo" class="block text-xs font-semibold uppercase tracking-wider text-oz-walnut mb-2">Upload your portrait photo <span class="text-oz-copper">*</span></label>
                <input id="qv-portrait-photo" type="file" accept="image/jpeg,image/png,image/webp" class="block w-full text-xs text-oz-muted file:mr-3 file:rounded-lg file:border-0 file:bg-oz-walnut file:px-3 file:py-2 file:text-white" />
                <p class="mt-1.5 text-[11px] text-oz-muted">JPG, PNG or WebP. Your photo is attached to this product and saved with your order.</p>
                <div id="qv-photo-status" class="mt-2 text-xs text-oz-olive">${qvPhoto ? 'Photo ready: ' + escapeHTML(qvPhoto.name) : 'No photo selected yet.'}</div>
                ${qvPhoto ? `<img src="${qvPhoto.preview}" alt="Selected portrait preview" class="mt-2 max-h-28 rounded-lg object-contain" />` : ''}
              </div>
            ` : ''}

            <div>
              <span class="block text-xs font-semibold uppercase tracking-wider text-oz-muted mb-1.5">Material: <strong>${mat.name}</strong></span>
              <div class="flex flex-wrap gap-2">
                ${p.materials.map((m, idx) => `
                  <button type="button" data-qv-mat="${idx}" class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs ${qvMatIdx === idx ? 'border-oz-walnut bg-oz-sand font-semibold' : 'border-oz-border bg-white'}">
                    <span class="w-3 h-3 rounded-full" style="background:${m.hex}"></span>
                    <span>${m.name}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-semibold uppercase tracking-wider text-oz-copper mb-1">Engraving Text (Max ${FREE_TEXT_CHAR_LIMIT} chars)</label>
                <input id="qv-text-input" type="text" maxlength="${FREE_TEXT_CHAR_LIMIT}" value="${escapeHTML(qvText)}" class="w-full px-3 py-2 rounded-xl bg-white border border-oz-border text-xs text-oz-walnut" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold uppercase tracking-wider text-oz-muted mb-1">Gift Occasion Card</label>
                <select id="qv-occ-select" class="w-full px-3 py-2 rounded-xl bg-white border border-oz-border text-xs text-oz-walnut">
                  <option value="">None</option>
                  ${OCCASIONS.map(o => `<option value="${o}" ${qvOccasion === o ? 'selected' : ''}>${o}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="flex items-center gap-3 pt-1">
              <div class="inline-flex items-center border border-oz-border rounded-xl bg-white px-2 py-1">
                <button type="button" id="qv-minus" class="w-8 h-8 font-bold">−</button>
                <span class="w-8 text-center text-sm font-semibold">${qvQty}</span>
                <button type="button" id="qv-plus" class="w-8 h-8 font-bold">+</button>
              </div>
              <button type="button" id="qv-add-btn" class="flex-1 py-3 px-5 rounded-xl bg-oz-walnut hover:bg-oz-copper text-oz-cream font-semibold text-sm transition">
                Add to bag · ${formatPrice(unitPrice * qvQty)}
              </button>
            </div>
          </div>
        </div>
      `);

      document.querySelectorAll('[data-qv-finish]').forEach(btn => {
        btn.addEventListener('click', () => {
          qvFinish = btn.dataset.qvFinish;
          renderQV();
        });
      });
      document.querySelectorAll('[data-qv-size]').forEach(btn => {
        btn.addEventListener('click', () => {
          qvSize = btn.dataset.qvSize;
          renderQV();
        });
      });
      document.querySelectorAll('[data-qv-mat]').forEach(btn => {
        btn.addEventListener('click', () => {
          qvMatIdx = Number(btn.dataset.qvMat) || 0;
          renderQV();
        });
      });
      document.getElementById('qv-text-input')?.addEventListener('input', (e) => {
        if (e.target.value.length > FREE_TEXT_CHAR_LIMIT) {
          e.target.value = e.target.value.slice(0, FREE_TEXT_CHAR_LIMIT);
        }
        qvText = e.target.value;
      });
      document.getElementById('qv-portrait-photo')?.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const status = document.getElementById('qv-photo-status');
        if (status) status.textContent = 'Preparing photo…';
        try {
          qvPhoto = await optimisePortraitPhoto(file);
          if (status) status.textContent = 'Photo ready: ' + qvPhoto.name;
        } catch (error) {
          qvPhoto = null;
          if (status) status.textContent = error.message;
          showToast(error.message);
        }
      });
      document.getElementById('qv-occ-select')?.addEventListener('change', (e) => { qvOccasion = e.target.value; });
      document.getElementById('qv-minus')?.addEventListener('click', () => { qvQty = Math.max(1, qvQty - 1); renderQV(); });
      document.getElementById('qv-plus')?.addEventListener('click', () => { qvQty += 1; renderQV(); });
      document.getElementById('qv-add-btn')?.addEventListener('click', () => {
        if (p.hasSizes && !qvPhoto) {
          showToast('Please upload the portrait photo before adding this product to your bag.');
          document.getElementById('qv-portrait-photo')?.focus();
          return;
        }
        addToCart({
          productId: p.id,
          finish: qvFinish,
          size: p.hasSizes ? qvSize : null,
          material: mat.name,
          engravingText: qvText.slice(0, FREE_TEXT_CHAR_LIMIT).trim(),
          occasion: qvOccasion,
          photo: qvPhoto ? { name: qvPhoto.name, mimeType: qvPhoto.mimeType, data: qvPhoto.data } : null,
          qty: qvQty
        });
        closeModal();
      });
    }

    renderQV();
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
    catalog: {
      title: 'Full Catalog — Custom Laser-Engraved 3mm Basswood Gifts | OzKala Creations',
      desc: 'Browse all OzKala Creations laser-engraved 3mm basswood plywood gifts and filter by occasion, product type, availability, or price.'
    },
    contact: {
      title: 'Contact & Custom Laser Orders — OzKala Creations Sydney',
      desc: 'Request a custom laser-engraved portrait, festival gift bundle, or bulk order from our Sydney workshop.'
    }
  };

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
    if (canon) canon.setAttribute('href', route === 'home' ? 'https://ozkalacreations.com.au/' : `https://ozkalacreations.com.au/#${route}`);
  }

  function navigateTo(route) {
    currentRoute = route;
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

    document.getElementById('occasion-checkbox-list').innerHTML = OCCASIONS.map(occ => `
      <label class="flex items-center gap-2.5 py-1.5 cursor-pointer text-sm">
        <input type="checkbox" ${filterState.occasions.has(occ) ? 'checked' : ''} onchange="toggleOccasionCheck('${occ.replace(/'/g, "\\'")}')" class="rounded border-oz-border text-oz-walnut focus:ring-oz-copper" />
        <span>${occ}</span>
      </label>
    `).join('');

    applyCollectionFilters();
  }

  document.getElementById('mobile-filter-sort-toggle')?.addEventListener('click', () => {
    document.getElementById('collection-filter-sort-panel')?.classList.add('is-open');
  });
  document.getElementById('mobile-filter-sort-close')?.addEventListener('click', () => {
    document.getElementById('collection-filter-sort-panel')?.classList.remove('is-open');
  });

  function toggleFilterDropdown(name) {
    ['occasion', 'availability', 'price'].forEach(key => {
      const el = document.getElementById(`dropdown-${key}`);
      if (!el) return;
      if (key === name) el.classList.toggle('hidden');
      else el.classList.add('hidden');
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('[id^="filter-"]')) {
      ['occasion', 'availability', 'price'].forEach(key => {
        document.getElementById(`dropdown-${key}`)?.classList.add('hidden');
      });
    }
  });

  function toggleOccasionCheck(occ) {
    if (filterState.occasions.has(occ)) filterState.occasions.delete(occ);
    else filterState.occasions.add(occ);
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
    applyCollectionFilters();
  }
  function resetPriceFilter() {
    document.getElementById('price-min-input').value = '';
    document.getElementById('price-max-input').value = '';
    applyCollectionFilters();
  }

  function applyCollectionFilters() {
    const baseList = currentRoute === 'catalog'
      ? PRODUCTS
      : PRODUCTS.filter(p => p.category === currentRoute);

    document.getElementById('count-in-stock').textContent = `(${baseList.filter(p => p.inStock).length})`;
    document.getElementById('count-out-stock').textContent = `(${baseList.filter(p => !p.inStock).length})`;
    document.getElementById('occasion-selected-label').textContent = filterState.occasions.size ? `${filterState.occasions.size} selected` : 'None selected';
    const availabilityCount = Number(Boolean(document.getElementById('chk-in-stock')?.checked)) + Number(Boolean(document.getElementById('chk-out-stock')?.checked));
    const availabilityLabel = document.getElementById('avail-selected-count');
    if (availabilityLabel) availabilityLabel.textContent = `${availabilityCount} selected`;
    const activeFilterCount = filterState.occasions.size + filterState.types.size + availabilityCount +
      Number(Boolean(document.getElementById('price-min-input')?.value)) +
      Number(Boolean(document.getElementById('price-max-input')?.value));
    const mobileCount = document.getElementById('mobile-active-filter-count');
    if (mobileCount) mobileCount.textContent = activeFilterCount ? `(${activeFilterCount})` : '';

    const inStockOnly = document.getElementById('chk-in-stock')?.checked;
    const outStockOnly = document.getElementById('chk-out-stock')?.checked;
    const minP = parseFloat(document.getElementById('price-min-input')?.value);
    const maxP = parseFloat(document.getElementById('price-max-input')?.value);
    const sortBy = document.getElementById('collection-sort')?.value || 'featured';

    let filtered = baseList.filter(p => {
      if (filterState.occasions.size > 0 && Array.isArray(p.occasions) && !p.occasions.some(o => filterState.occasions.has(o))) return false;
      if (filterState.types.size > 0 && !filterState.types.has(p.productType)) return false;
      if (inStockOnly && !outStockOnly && !p.inStock) return false;
      if (outStockOnly && !inStockOnly && p.inStock) return false;
      if (!isNaN(minP) && p.priceAUD < minP) return false;
      if (!isNaN(maxP) && p.priceAUD > maxP) return false;
      return true;
    });

    if (sortBy === 'price-asc') filtered.sort((a, b) => a.priceAUD - b.priceAUD);
    else if (sortBy === 'price-desc') filtered.sort((a, b) => b.priceAUD - a.priceAUD);
    else if (sortBy === 'alpha-asc') filtered.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === 'best-selling') {
      // Use real sales metadata when supplied; otherwise preserve the curated order.
      filtered = filtered.map((product, index) => ({ product, index }))
        .sort((a, b) => (Number(b.product.salesCount ?? b.product.bestSellingRank ?? 0) -
                         Number(a.product.salesCount ?? a.product.bestSellingRank ?? 0)) || a.index - b.index)
        .map(entry => entry.product);
    }

    document.getElementById('collection-product-count').textContent = `${filtered.length} product${filtered.length === 1 ? '' : 's'}`;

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
        photo: item.photo && item.photo.data ? item.photo : null,
        qty: Math.min(20, Number(item.qty))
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
          note: fieldValue('order-note')
        },
        fulfilment: fieldValue('fulfilment-method'),
        paymentMethod: fieldValue('payment-method')
      };
      localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      // Keep checkout usable, but do not pretend an uploaded photo was saved.
      console.warn('Could not save OzKala checkout state:', error);
      return false;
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
    if (addressInput) addressInput.required = fulfilment === 'shipping';
  }

  function clearSavedCheckoutState() {
    try { localStorage.removeItem(CHECKOUT_STORAGE_KEY); }
    catch (error) { console.warn('Could not clear saved checkout state:', error); }
  }

  function addToCart({ productId, finish = 'natural', size = null, material, engravingText, occasion = '', photo = null, qty = 1 }) {
    const baseKey = `${productId}|${finish}|${size || ''}|${material}|${engravingText}|${occasion}`;
    const key = photo ? `${baseKey}|photo-${Date.now()}-${Math.random().toString(36).slice(2,7)}` : baseKey;
    const existing = photo ? null : cart.find(item => item.key === key);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ key, productId, finish, size, material, engravingText, occasion, photo, qty });
    }
    const saved = saveCheckoutState();
    if (!saved && photo) {
      cart.pop();
      showToast('Could not save photo on this device. Please choose a smaller photo or free up browser storage and try again.');
      return;
    }
    renderCart();
    openCartDrawer();
    showToast('Added custom item to your bag');
  }

  function updateCartQty(idx, delta) {
    if (!cart[idx]) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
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
              ${item.photo ? `<p class="text-[11px] text-oz-olive font-medium truncate">Portrait photo: ${escapeHTML(item.photo.name)}</p>` : ''}\n              ${item.photo ? `<p class="text-[11px] text-oz-olive font-medium truncate">Portrait photo: ${escapeHTML(item.photo.name)}</p>` : ''}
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
    const shippingCost = fulfilment === 'shipping' ? 11.99 : 0;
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
    if (addressInput) addressInput.required = fulfilment === 'shipping';
    saveCheckoutState();
    renderCart();
  });

  document.getElementById('checkout-form')?.addEventListener('submit', event => {
    event.preventDefault();
  });

  // Save checkout details as the customer types or changes a selection.
  ['order-customer-name', 'order-customer-email', 'order-customer-phone',
   'order-customer-address', 'order-note', 'payment-method'].forEach(id => {
    const field = document.getElementById(id);
    field?.addEventListener('input', saveCheckoutState);
    field?.addEventListener('change', saveCheckoutState);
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
    const address = getValue('order-customer-address');
    const paymentMethod = getValue('payment-method') || 'Cash on Pickup';
    const note = getValue('order-note');

    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast('Please enter your name and a valid email address.');
      ( !name ? document.getElementById('order-customer-name') : document.getElementById('order-customer-email') )?.focus();
      return;
    }
    if (!phone) {
      showToast('Please enter your phone number.');
      document.getElementById('order-customer-phone')?.focus();
      return;
    }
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
    if (fulfilment === 'shipping' && !address) {
      showToast('Please enter your shipping address.');
      document.getElementById('order-customer-address')?.focus();
      return;
    }
    if (fulfilment === 'shipping' && paymentMethod === 'Cash on Pickup') {
      showToast('Cash on Pickup is only available for pickup orders.');
      return;
    }

    const items = cart.map((item) => {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      if (!product) throw new Error('A product in your bag could not be found.');
      const size = item.size ? PORTRAIT_SIZES.find((s) => s.id === item.size) : null;
      return {
        productCode: PRODUCT_CODES[product.id] || product.id,
        title: product.title,
        quantity: item.qty,
        unitPrice: Number(getUnitPriceAUD(product, item.finish, item.size).toFixed(2)),
        finish: item.finish === 'dark' ? 'Dark Deep-Burn (+$5)' : 'Natural Engraving',
        size: size ? size.label : '',
        engravingText: item.engravingText || '',
        occasion: item.occasion || '',
        photo: item.photo ? { name: item.photo.name, mimeType: item.photo.mimeType, data: item.photo.data } : null
      };
    });

    const orderReference = generateOrderReference();
    const payload = {
      orderReference,
      customer: { name, email, phone, address },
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
      cart.length = 0;
      ['order-note', 'order-customer-name', 'order-customer-email',
       'order-customer-phone', 'order-customer-address'].forEach((id) => {
        const field = document.getElementById(id);
        if (field) field.value = '';
      });
      const fulfilmentSelect = document.getElementById('fulfilment-method');
      if (fulfilmentSelect) fulfilmentSelect.value = '';
      const paymentSelect = document.getElementById('payment-method');
      if (paymentSelect) paymentSelect.value = 'Cash on Pickup';
      const addressWrap = document.getElementById('order-address-wrap');
      const addressInput = document.getElementById('order-customer-address');
      if (addressWrap) addressWrap.classList.add('hidden');
      if (addressInput) addressInput.required = false;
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

  document.getElementById('account-open-btn')?.addEventListener('click', () => {
    openModal(`
      <div class="max-w-md mx-auto space-y-4 py-2">
        <span class="text-xs font-semibold uppercase tracking-widest text-oz-copper">Customer Portal</span>
        <h3 class="font-serif text-3xl font-semibold text-oz-walnut">Sign in to OzKala Creations</h3>
        <p class="text-sm text-oz-muted">Customer accounts and order tracking are not connected on this static website yet. For order updates, email our studio and include your order details.</p>
        <a href="mailto:hello@ozkalacreations.com.au?subject=Order%20status%20enquiry" class="block text-center w-full py-3 rounded-xl bg-oz-walnut hover:bg-oz-copper text-oz-cream font-semibold text-sm transition">
          Email the Studio
        </a>
      </div>
    `);
  });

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
        body: 'All custom laser-engraved orders are handcrafted in Sydney. Local pickup is free and standard Australia-wide shipping is $11.99 AUD. Your order is a request until we reply to confirm the items, total and collection or delivery arrangements. For bank transfer orders, payment details are provided privately after confirmation.'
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
      a: 'Natural Engraving etches cleanly into our 3mm basswood plywood for a warm, subtle wood-tone finish. Dark Deep-Burn (+$5 AUD) uses a slower, deeper dual-pass laser setting to produce a rich, high-contrast dark burn.'
    },
    {
      q: 'Can you engrave Nepali (Devanagari) script as well as English?',
      a: 'Yes! You can add English, Nepali (e.g., शुभ दशैं, शुभ यात्रा, family names), or dates when adding an item to your bag or inside Quick View.'
    },
    {
      q: 'How do I send my photo for a Laser-Engraved Portrait?',
      a: 'Order your preferred size (Small 15×20 cm, Medium 20×30 cm, or Large 30×40 cm) on 3mm basswood plywood and reply to your order confirmation email with your photo. We enhance contrast before engraving.'
    },
    {
      q: 'Do you offer Dashain, Bhaitika, Tihar, and Rakshya Bandhan gift cards?',
      a: 'Yes—select your festival or milestone occasion from the Gift Occasion Card dropdown in Quick View and we will include a themed keepsake gift card at no extra cost.'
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
      document.getElementById('home-products-grid').innerHTML = PRODUCTS.map(p => renderProductCardHTML(p)).join('');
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

  document.getElementById('newsletter-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('newsletter-email');
    const subject = encodeURIComponent('OzKala Creations newsletter subscription');
    const body = encodeURIComponent(`Please add this email address to the OzKala Creations mailing list: ${input.value}`);
    window.location.href = `mailto:hello@ozkalacreations.com.au?subject=${subject}&body=${body}`;
    const fb = document.getElementById('newsletter-feedback');
    if (fb) {
      fb.textContent = 'Your email app should open with a subscription request. Send the email to complete your request.';
      fb.classList.remove('hidden');
    }
  });

  document.getElementById('contact-page-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = [...form.querySelectorAll('input, select, textarea')];
    const [name, email, category, material, details] = fields.map((field) => field.value.trim());
    const subject = encodeURIComponent(`Website enquiry — ${category || 'Custom engraving'}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nProject category: ${category}\nMaterial: ${material}\n\nProject details:\n${details}`);
    window.location.href = `mailto:hello@ozkalacreations.com.au?subject=${subject}&body=${body}`;
    const success = document.getElementById('contact-form-success');
    if (success) {
      success.textContent = 'Your email app should open with your enquiry. Send the email to complete your request.';
      success.classList.remove('hidden');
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

  window.addEventListener('DOMContentLoaded', () => {
    try {
      document.getElementById('header-logo-slot').innerHTML = getOzKalaLogoSVG('dark');
      document.getElementById('footer-logo-slot').innerHTML = getOzKalaLogoSVG('light');
      renderHero();
      document.getElementById('home-products-grid').innerHTML = PRODUCTS.map(p => renderProductCardHTML(p, { showPortraitSize: false })).join('');
      renderFAQs();
      restoreCheckoutFields();
      renderCart();
      navigateTo('home');
    } catch (err) {
      console.error('Failed to initialise OzKala Creations storefront:', err);
    }
  });
})();