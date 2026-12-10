# Product image gallery slots

Each product has a dedicated folder under `images/products/<product-id>/` with three SVG placeholders:

1. `image-1.svg` — main product photo (also used on the collection card)
2. `image-2.svg` — alternate angle or lifestyle photo
3. `image-3.svg` — close-up detail or finish photo

## Replace a placeholder with a real photo

1. Upload your JPG, PNG or WebP photo into that product's folder.
2. Open `app.js` and find the `PRODUCTS.forEach` gallery setup or the product's `gallery` array.
3. Replace the three placeholder paths with your real photo paths. For example:

```js
gallery: [
  'images/products/ankhi-jhyal-key-hanger/front.jpg',
  'images/products/ankhi-jhyal-key-hanger/lifestyle.jpg',
  'images/products/ankhi-jhyal-key-hanger/detail.jpg'
]
```

The first image is automatically displayed on the collection page. All three are displayed in the product detail gallery with thumbnails and swipe navigation.

Every product has its own folder and its own three placeholders, including separate folders for:
- `coasters` (ready-made)
- `personalised-image-coasters`
- `personalised-text-coasters`

The static storefront does not include an admin dashboard for image uploads. Add product photos to the GitHub repository and update the matching `gallery` paths in `app.js`.
