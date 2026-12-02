# ATTX Detailing · Cotizador

Online quote calculator for ATTX Detailing services. A static site with no build step: open `index.html` or publish the folder on any static hosting (GitHub Pages, Netlify, Vercel).

## Structure

```
index.html              Semantic page structure
assets/css/styles.css   Styles with design tokens (colors, spacing, type)
assets/js/data.js       ⭐ Prices, plans, extras, transfer fees, contacts and tips
assets/js/app.js        Quote logic, carousel, menu, copy/print/image
assets/img/             Logo and favicon
```

## How to update prices or services

Everything is edited in **`assets/js/data.js`**. The interface is generated from that file, so you don't need to touch the HTML:

- **Plan prices:** `plans.<plan>.prices.auto` / `.camioneta`
- **Extras:** the `extras` list (name, description, prices, which plan includes them)
- **Transfer:** `transferTiers` (maximum km and price per tier)
- **Contacts and tips:** `contacts` and `tips`

Colors and spacing are defined as CSS variables at the top of `styles.css` (`:root`).
