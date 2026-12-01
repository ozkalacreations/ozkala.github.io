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
- Checkout, contact, and newsletter forms POST to the OzKala Creations Google Apps Script web app. Orders, contact enquiries, and newsletter subscriptions are stored in separate tabs in the connected Google spreadsheet. The script emails the business and sends customer acknowledgements. Orders remain requests until OzKala Creations replies to confirm them.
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


## Google Sheets order, contact and newsletter submissions

The website sends all three form types to the same Google Apps Script web app. The connected spreadsheet uses these tabs:
- `Orders` — order requests.
- `Customer Enquiries` — contact form submissions.
- `Newsletter Subscribers` — opted-in email addresses and subscription status.

The script emails `ozkalacreations@gmail.com` for new orders, enquiries and subscribers. It sends acknowledgement emails to customers/subscribers. Newsletter subscribers can request removal by emailing `ozkalacreations@gmail.com` with `UNSUBSCRIBE` in the subject; the business should promptly change their row's Subscription Status to `Unsubscribed`.

The forms send JSON as `text/plain` in `no-cors` mode to avoid a browser preflight. Browsers do not expose the Apps Script response to this static website, so a page message cannot independently verify that a submission was saved or that an email was delivered. The acknowledgement email is the confirmation to look for. Test all three flows before publishing.
