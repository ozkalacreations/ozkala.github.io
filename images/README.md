# Product image folders

Upload product photos into the category folders below. Each current product has its own `*-placeholder.svg` file so the storefront displays a clear placeholder until you add a photo.

## Categories
- `wall-desk-decor/` — key hangers and desk/dashboard figurines
- `wearables-charms/` — car charms, earrings and bookmarks
- `keychains-magnets/` — keychains and fridge magnets
- `portraits-keepsakes/` — engraved photo portraits

## Add a real product photo
1. Upload your photo into the matching category folder (JPG, PNG or WebP recommended).
2. Open `app.js` and find the product in the `PRODUCTS` list by its `id`.
3. Change its `image` value from the placeholder path to your photo path, for example:
   `image: 'images/wall-desk-decor/ankhi-jhyal-key-hanger.jpg'`
4. If you have a separate photo for the Dark Deep-Burn finish, set `darkImage` to its path too. Otherwise leave `darkImage: null`; the storefront will apply a darker visual treatment to the natural product photo.
5. Keep paths relative to `index.html` and use lowercase filenames without spaces.

## Product image slots
- `wall-desk-decor/ankhi-jhyal-key-hanger-placeholder.svg` — Ankhi Jhyal Carved Key Hanger
- `wearables-charms/himalayan-car-charm-placeholder.svg` — Himalayan Car Charm & Pendant
- `wearables-charms/botanical-wood-earrings-placeholder.svg` — Mandala 3mm Basswood Earrings
- `keychains-magnets/custom-photo-keychain-placeholder.svg` — Custom Engraved Photo Keychain
- `keychains-magnets/fridge-magnet-keepsake-placeholder.svg` — Engraved Basswood Fridge Magnet
- `wall-desk-decor/pagoda-desk-figurine-placeholder.svg` — Tiered Pagoda Desk & Dashboard Figurine
- `wearables-charms/heritage-bookmark-placeholder.svg` — Carved Pillar Engraved Bookmark
- `portraits-keepsakes/family-photo-portrait-placeholder.svg` — Laser-Engraved Family Photo Portrait
