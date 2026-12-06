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
- Checkout offers free pickup or standard Australia-wide shipping for $11.99 AUD. Payment options are Cash on Pickup (pickup orders only) or Bank Transfer (details sent privately after order confirmation). The checkout email includes the selected fulfilment method and calculated total.

## Validation performed
- JavaScript syntax checked with `node --check`.
- HTML parsed and checked for duplicate IDs and missing local script/stylesheet references.
- Source-to-output file references checked.


## Product images
An `images/` directory is included with category subfolders and a visible SVG placeholder for every catalogue product. See `images/README.md` for the exact image paths and instructions for replacing placeholders with JPG, PNG, or WebP product photos.


## Google Sheets order submission

The checkout is configured to POST order requests to the OzKala Creations Google Apps Script web app. Deploy the Apps Script as a Web app (execute as your account; access: Anyone) and keep the endpoint URL in `app.js` current.

The checkout sends JSON as `text/plain` in `no-cors` mode to avoid a browser preflight. Browsers do not expose the Apps Script response to this static website, so the page cannot verify that the server saved the order. Customers should check for the acknowledgement email; if it does not arrive, they should contact the business. Test the complete flow before publishing.


## Portrait photo uploads — Google Drive + Google Sheets

Portrait products now require one customer photo per portrait line item. Uploads accept JPG, PNG, or WebP files up to 8 MB each, with up to four portrait photo uploads and a 25 MB combined photo limit per order. The selected photo is kept in the browser's IndexedDB so it remains available if the customer refreshes the page; the cart continues to retain the product and photo reference.

At checkout, the website sends each portrait image with its matching product code. Google Apps Script saves each image in a private Drive folder:

`OzKala Creations – Customer Photos / <ORDER-REFERENCE> /`

The spreadsheet receives a new `Portrait Photo URLs` column containing a separate clickable Drive URL for each portrait product in the order. Files are not made public; only the Drive account owner and people explicitly granted access in Drive can open them. The business notification email also includes the private photo links.

### Install the updated Apps Script

1. Open the Google Sheet **OzKala Creations – Customer Orders**.
2. Open **Extensions → Apps Script**.
3. Replace the existing project code with `apps-script/Code.gs` from this ZIP.
4. Save the project.
5. Run `setupOrderSystem()` once from the Apps Script editor and approve the requested Sheets, Drive, and email permissions. The script appends the `Portrait Photo URLs` header while retaining existing columns.
6. Open **Deploy → Manage deployments**. Edit the existing Web app deployment and choose **New version**. Keep **Execute as: Me** and **Who has access: Anyone**, then deploy.
7. Keep the existing Apps Script web app URL in `app.js` unchanged unless Google gives you a new deployment URL.

### Before publishing

- Place an order with one portrait and one non-portrait product; confirm the portrait image appears in the order-specific Drive folder.
- Confirm the `Portrait Photo URLs` cell contains the matching product code and Drive URL.
- Test two portrait products in one order and confirm both links appear in the same order row.
- Test a refresh before checkout and confirm the cart and selected portrait photo remain available.
- Check the business notification email and customer acknowledgement email.
- The static website uses `no-cors`, so it cannot read the Apps Script response. A successful browser dispatch is not proof that the server saved the order; verify the Sheet and Drive during testing.

The Apps Script backend recalculates prices on the server using the current eight-product catalogue, applies the existing engraving and portrait-size surcharges, adds $11.99 standard shipping (pickup is free), validates payment/fulfilment, protects duplicate order references, and emails `ozkalacreations@gmail.com` plus the customer. Update the catalogue in `Code.gs` whenever website products or prices change.


## Boutique product layout and photo galleries

The storefront now uses a clean discovery-card layout: product image, title, product code, and base price only. Selecting a card opens a dedicated product detail page with product description, available customisation controls, quantity, and Add to bag. Existing bag, checkout, order submission, Google Sheets, and private Google Drive portrait-upload flows remain in the existing application/backend files.

Both collection cards and product detail pages support touch-swipe galleries. The detail page also supports desktop arrows and thumbnails when multiple photos are configured. The current catalogue source contains one image path per product (the supplied placeholder artwork); no additional genuine OzKala product photos were supplied with this update, so the gallery navigation appears when additional images are added. To add them, add a `gallery` array to the relevant product object in `app.js`, for example:

`gallery: ['images/key-hangers/product-front.jpg', 'images/key-hangers/product-lifestyle.jpg', 'images/key-hangers/product-detail.jpg', 'images/key-hangers/product-dark-finish.jpg', 'images/key-hangers/product-dimensions.jpg']`

Place those actual product photographs at the matching paths inside the `images/` folder. Do not use reference-store screenshots as product photos.


## Google Apps Script deployment

The storefront order endpoint is configured to use the latest deployment URL supplied by OzKala. If a new Apps Script deployment is created later, update `ORDER_ENDPOINT` near the top of `app.js` to the new `/exec` URL.


## Latest fixes — mobile filters, engraving and portrait orders

- The mobile collection filter drawer handlers are now exposed for the inline mobile toolbar controls, and the drawer/backdrop use fixed viewport positioning and a high stacking order.
- Engraving text is limited to 25 characters in the storefront and Apps Script validation.
- Portrait photo upload is shown only on the portrait product detail page. A photo is required before the portrait can be added to the bag.
- If browser IndexedDB is unavailable (for example, some private-browsing configurations), the selected photo is kept in memory so the customer can complete the current order. In that fallback case, the customer should keep the tab open until the order is submitted.
- The Apps Script stores portrait images in a private Google Drive folder named `OzKala Creations - Customer Photos`, with a subfolder for each order reference, and writes the matching Drive URL in the `Portrait Photo URLs` sheet column.
- The Apps Script includes `authorizeOzKalaOrderServices()` for one-time Drive/Sheets/email permission authorisation and optional `sendOzKalaTestOrderEmail()` to test the business inbox.

### Apps Script deployment after updating

1. Open the Apps Script project attached to the OzKala Orders spreadsheet.
2. Replace the existing script with the included `apps-script/Code.gs`.
3. Run `authorizeOzKalaOrderServices()` once and approve the requested Google permissions. Make sure you are signed in as the Google account that owns the Orders spreadsheet and should send the business emails.
4. Run `sendOzKalaEmailDiagnostic()` from the Apps Script editor. It sends a delivery test to `ozkalacreations@gmail.com`. To test customer delivery too, enter your own email address in `TEST_CUSTOMER_EMAIL` inside that function before running it. Check Inbox, Spam and Promotions.
5. Deploy > Manage deployments > Edit the existing web app deployment > select **New version** > Deploy. Critically, keep **Execute as: Me** and **Who has access: Anyone**. If it is set to execute as the person accessing the app, email permissions/identity can prevent automated sending.
6. Keep the existing website `/exec` URL if you edited the existing deployment; update `ORDER_ENDPOINT` in `app.js` only if Google gives you a different URL.
7. Place a small test order. In the Orders sheet, check the **Notification Status** column. If a send fails, the cell now records Google's actual error message instead of only saying "Failed".

Note: The browser submits the order using a no-cors request, so the storefront cannot read Apps Script's response. Always confirm a test order appears in the Orders sheet and check the Notification Status column and Gmail spam/promotions folders.


## Email delivery troubleshooting
The order handler saves the order and photos first, then attempts the business notification and customer acknowledgement independently. A mail failure does not remove the saved order. The **Notification Status** column records each send result and the actual Apps Script error message when Google rejects a send. Check the Apps Script **Executions** page for the matching `doPost` execution and its logs. Also check the sending account's Gmail Sent, Spam and daily sending quota.
