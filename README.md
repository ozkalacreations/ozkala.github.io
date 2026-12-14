# OzKala Creations — GitHub Pages

A static storefront built from the supplied HTML, JavaScript, and stylesheet.

## Files
- `index.html` — storefront markup and page metadata
- `styles.css` — custom styling and animations
- `app.js` — product catalogue, navigation, cart, search, filters, and UI behaviour
- `.nojekyll` — tells GitHub Pages not to run Jekyll processing

## Preview locally
From this directory, run a local static server (recommended):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

You can also open `index.html` directly, but a local server is more representative of GitHub Pages.

## Publish with GitHub Pages
1. Create a GitHub repository.
2. Upload the contents of this ZIP to the repository root (so `index.html` is at the root).
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select your publishing branch (usually `main`) and folder `/ (root)`, then save.
6. Wait for the Pages deployment to finish and open the URL shown in Settings → Pages.

## Important static-site limitations
This package is front-end only. It has no server, payment processor, customer database, inventory service, or email/newsletter backend.
- Checkout, contact, and newsletter actions prepare an email using the visitor's configured email app. The visitor must send that email; this is not an automated order or payment. Orders remain requests until OzKala Creations replies to confirm them.
- Customer accounts and live order tracking are not enabled.
- Product/cart state is held in the page's JavaScript runtime and is not a persistent customer account or order record.
- Tailwind CSS and Google Fonts are loaded from external CDNs, so visitors need an internet connection for those resources.
- Checkout offers free pickup and standard Australia-wide shipping for $11.99 AUD on orders under $100; standard shipping is free on orders of $100 or more. Payment options are Cash on Pickup (pickup orders only) or Bank Transfer (details sent privately after order confirmation). The checkout email includes the selected fulfilment method and calculated total.

## Validation performed
- JavaScript syntax checked with `node --check`.
- HTML parsed and checked for duplicate IDs and missing local script/stylesheet references.
- Source-to-output file references checked.


## Product images and three-photo galleries

Every catalogue item has three separate image slots:
- `image-1.svg` — main product photo; this is the image shown on collection cards.
- `image-2.svg` — alternate angle or lifestyle photo.
- `image-3.svg` — close-up detail or finish photo.

The slots are stored in each product's `gallery` array in `app.js`. Replace the SVG placeholder paths with your own JPG, PNG, or WebP file paths. Example:

```js
gallery: [
  'images/products/ankhi-jhyal-key-hanger/front.jpg',
  'images/products/ankhi-jhyal-key-hanger/lifestyle.jpg',
  'images/products/ankhi-jhyal-key-hanger/detail.jpg'
]
```

Upload the three actual photo files into the matching product folder under `images/products/`. The first gallery image is automatically used on the collection card and as the initial image on the product detail page. All three images are available in the swipeable product gallery.

This is a static GitHub Pages storefront, so product photos are managed by uploading files to the repository and updating the `gallery` paths in `app.js`; it does not provide a private admin upload dashboard.

## Product descriptions

Each product now has separate `shortDescription` and `longDescription` fields. The short description appears near the top of the product detail page. The long description appears in the Product details section. Edit these fields independently in the product description maps near the product catalogue in `app.js`.

## Clean collection and product URLs

The storefront uses clean routes such as:
- `/collections/wall-&-desk-decor`
- `/products/ankhi-jhyal-carved-key-hanger`

`404.html` is included as the GitHub Pages fallback so direct visits and page refreshes on these nested routes load the storefront. The `<base href="/">` entry keeps images, stylesheets and scripts resolving from the site root. If the domain is hosted somewhere other than GitHub Pages, configure that host to serve `index.html` for unknown collection and product paths.

## Google Sheets order submission

The checkout is configured to POST order requests to the OzKala Creations Google Apps Script web app. Deploy the Apps Script as a Web app (execute as your account; access: Anyone) and keep the endpoint URL in `app.js` current.

The checkout sends JSON as `text/plain` in `no-cors` mode to avoid a browser preflight. Browsers do not expose the Apps Script response to this static website, so the page cannot verify that the server saved the order. Customers should check for the acknowledgement email; if it does not arrive, they should contact the business. Test the complete flow before publishing.


## Customer photo uploads — Google Drive + Google Sheets

Portrait products and Personalised Image Coasters each require one customer photo per line item. Uploads accept JPG, PNG, or WebP files up to 8 MB each, with up to four customer photo uploads and a 25 MB combined photo limit per order. The selected photo is kept in the browser's IndexedDB so it remains available if the customer refreshes the page; the cart continues to retain the product and photo reference.

At checkout, the website sends each customer image with its matching product code. Google Apps Script saves each image in a private Drive folder:

`OzKala Creations – Customer Photos / <ORDER-REFERENCE> /`

The spreadsheet receives a new `Customer Photo URLs` column containing a separate clickable Drive URL for each photo-upload product in the order. Files are not made public; only the Drive account owner and people explicitly granted access in Drive can open them. The business notification email also includes the private photo links.

### Install the updated Apps Script

1. Open the Google Sheet **OzKala Creations – Customer Orders**.
2. Open **Extensions → Apps Script**.
3. Replace the existing project code with `apps-script/Code.gs` from this ZIP.
4. Save the project.
5. Run `setupOrderSystem()` once from the Apps Script editor and approve the requested Sheets, Drive, and email permissions. The script creates the `Customer Photo URLs` column, or renames the older `Portrait Photo URLs` header in place while retaining existing order data.
6. Open **Deploy → Manage deployments**. Edit the existing Web app deployment and choose **New version**. Keep **Execute as: Me** and **Who has access: Anyone**, then deploy.
7. Keep the existing Apps Script web app URL in `app.js` unchanged unless Google gives you a new deployment URL.

### Before publishing

- Place an order with one portrait, one Personalised Image Coasters item, and one non-photo product; confirm both uploaded images appear in the order-specific Drive folder.
- Confirm the `Customer Photo URLs` cell contains the matching product code and Drive URL.
- Test one portrait and one Personalised Image Coasters item in the same order and confirm both links appear in the same order row.
- Test a refresh before checkout and confirm the cart and selected customer photo remain available.
- Check the business notification email and customer acknowledgement email.
- The static website uses `no-cors`, so it cannot read the Apps Script response. A successful browser dispatch is not proof that the server saved the order; verify the Sheet and Drive during testing.

The Apps Script backend recalculates prices on the server using the current 17-product catalogue, applies the existing engraving and portrait-size surcharges, adds $11.99 standard shipping (pickup is free), validates payment/fulfilment, protects duplicate order references, and emails `ozkalacreations@gmail.com` plus the customer. Update the catalogue in `Code.gs` whenever website products or prices change.


## Boutique product layout and photo galleries

The storefront uses a clean collection discovery grid with product image, title, product code and price. Selecting a product opens a dedicated product detail page with a three-image gallery, separate short and long descriptions, customisation controls, quantity and Add to bag.

Collection cards and product detail pages support touch-swipe galleries. Product detail pages also support desktop arrows and thumbnails. Each catalogue product has three separate placeholder files and a `gallery` array. See `images/README.md` for the exact file paths and instructions.

The clean URL structure is `/collections/<collection-slug>` and `/products/<product-id>`. GitHub Pages uses the included `404.html` fallback for direct visits and refreshes on nested routes.

The existing bag, checkout, order submission, Google Sheets, and private Google Drive customer-photo flows remain connected to the Apps Script backend. The backend catalogue now includes all 17 storefront products and validates product titles and prices.

## Google Apps Script deployment

The storefront order endpoint is configured to use the latest deployment URL supplied by OzKala. If a new Apps Script deployment is created later, update `ORDER_ENDPOINT` near the top of `app.js` to the new `/exec` URL.


## Latest fixes — collections, product details and customer photos

- Collection subtype filters group ready-made and personalised variants under their shared product type where applicable.
- Product detail pages have separate short and long descriptions and three replaceable image slots per product.
- Personalised Coasters has been split into ready-made Basswood Coasters, Personalised Image Coasters, and Personalised Text Coasters. The old artwork selector is removed.
- Personalised Image Coasters requires a JPG, PNG or WebP upload. Portraits keep their existing required photo upload. Both photo types are stored in the customer's browser until checkout, then saved in a private order-specific Google Drive folder.
- Personalised Text Coasters requires engraving text of up to 25 characters.
- The Apps Script `Customer Photo URLs` column records links for both portrait and coaster uploads. `setupOrderSystem()` renames an existing `Portrait Photo URLs` header in place.
- The Apps Script retains free standard shipping for orders of $100 or more and $11.99 shipping below $100; pickup remains free.

### Apps Script deployment after updating

1. Open the Apps Script project attached to the OzKala Orders spreadsheet.
2. Replace the existing script with the included `apps-script/Code.gs` from this ZIP (it is based on the Apps Script file supplied with this request).
3. Save the project.
4. Run `setupOrderSystem()` once if the new customer photo column or contact sheet needs to be configured. Approve any requested Google permissions.
5. Optionally run `testOrderEmailConfiguration()` and `testOzKalaStorageConfiguration()` to verify email and Drive/Sheets setup.
6. Deploy > Manage deployments > Edit the existing web app deployment > select **New version** > Deploy. Keep **Execute as: Me** and **Who has access: Anyone**.
7. Keep the existing website `/exec` URL if you edited the existing deployment; update `ORDER_ENDPOINT` in `app.js` only if Google gives you a different URL.

Note: The browser submits the order using a no-cors request, so the storefront cannot read Apps Script's response. Always confirm a test order appears in the Orders sheet, confirm customer photos appear in the private Drive order folder, and check the Notification Status column and email inbox.

## Geoapify address autocomplete setup
1. Create a free Geoapify account at https://myprojects.geoapify.com/ and copy the API key.
2. In `app.js`, replace `YOUR_GEOAPIFY_API_KEY` in the `GEOAPIFY_API_KEY` constant with your key.
3. In Geoapify project settings, restrict the key to your live storefront origin (HTTP referrer) and any local development origin you use. Do not leave the key unrestricted.
4. Publish the updated files. Address suggestions are filtered to Australia, delayed until the customer pauses typing, and limited to six results. Manual address entry remains available if the API is unavailable.
5. Keep the visible Geoapify and OpenStreetMap attribution in the site footer. The free plan currently includes 3,000 credits per day; autocomplete requests consume credits, so usage is subject to Geoapify's current limits and terms.

The Geoapify key is used in the browser, so it is not a secret. Protect it with HTTP-referrer restrictions and monitor usage in the Geoapify dashboard.

## Coaster product choices and collection filters

- `Basswood Coasters` remains the ready-made design product.
- `Personalised Image Coasters` requires a customer photo upload. The photo is sent with the order and saved privately in Google Drive.
- `Personalised Text Coasters` requires engraving text (up to 25 characters).
- The old artwork-design dropdown has been removed.
- Collection subtype filters use a shared group, so selecting `Coasters`, `Key Hangers`, `Car Charms`, `Bookmarks`, `Keychains`, or `Fridge Magnets` includes the relevant ready-made and personalised versions where both exist.


## Recent storefront updates
- Product pages include a Share action using native sharing where available, with a copy-link fallback.
- Collection cards show availability and a stock-aware Quick Add control. Stock is checked again at cart insertion.
- Personalised products with a choice of text or image engraving use rounded selection pills; photo uploads are attached to order submissions.
- Bookmark and keychain image/text options are separate product pages with cross-links between the two choices.
- Product gallery arrow controls are vertically centred within their image frames.


### Product detail videos
Product videos are supported only on product detail pages (never on collection/product cards).
To enable a video for a product, add a `videoUrl: 'videos/your-product-video.mp4'` property to that product's object in `app.js` and place the MP4 at that path. The video is inserted as the second media item after the first product photo. It has no native controls; tapping/clicking the video toggles play and pause. The video navigation marker is a small triangular play icon.


The supplied sample product video is assigned to Ankhi Jhyal Carved Key Hanger and stored at `videos/ankhi-jhyal-key-hanger-sample.mp4`. It appears as the second item in the product detail gallery only; product cards remain image-only.
