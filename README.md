# ATTX Detailing · Cotizador

Landing page and online quote calculator for ATTX Detailing. Customers pick their vehicle, plan, extras and home-transfer distance, see the total instantly, and send the quote by WhatsApp. Static site: **no build step, no dependencies to install**.

## Run it locally

The page uses ES modules, so it must be served over HTTP (opening `index.html` by double-click will not work):

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. In VS Code you can also use the *Live Server* extension.

## Project structure

```
index.html                    Page structure (semantic HTML)
assets/
├── css/                      Styles, one file per concern
│   ├── tokens.css            Design tokens: colors, type scale, spacing, radii
│   ├── base.css              Reset, self-hosted fonts, utilities
│   ├── components.css        Buttons, inputs, switch, badges, advisor options
│   ├── layout.css            Top bar, sections, numbered steps
│   ├── sections.css          Hero, how it works, FAQ, contact CTA, footer
│   ├── plans.css             Plan carousel and plan detail
│   ├── quote.css             Extras, quantity and transfer
│   ├── compare.css           Plan comparison (table on desktop, tabs on mobile)
│   ├── tips.css              Tips carousel
│   ├── motion.css            Animations: logo intro, scroll reveals, glows
│   ├── summary.css           Fixed total bar
│   ├── overlays.css          Drawer, dialogs, bottom sheet, toast
│   └── responsive.css        Breakpoints, reduced motion, print
├── js/
│   ├── main.js               Entry point: wires every module together
│   ├── data/
│   │   ├── catalog.js        ⭐ Prices, plans, extras, transfer fees, contacts
│   │   └── content.js        ⭐ FAQ, steps, advisor questions, tips
│   ├── core/                 State (with local persistence), pricing rules, formatting, DOM helpers
│   ├── components/           Reusable UI: carousel, drawer, dialogs, tips, toast, intro (logo zoom-out), motion (scroll reveals)
│   └── features/             One module per feature: vehicle, plans, extras, transfer,
│                             compare, advisor, summary, share (WhatsApp/copy), receipt (print/image)
├── fonts/                    Sora + Inter (self-hosted, variable)
├── vendor/                   Pinned third-party libraries (Lucide icons, html2canvas)
└── img/                      Logo (light and dark variants) and favicon
```

## How to update prices or content

Everything the customer sees is generated from two files, so you do not need to touch the HTML:

- **`assets/js/data/catalog.js`** — plan prices (`plans.<plan>.prices`), extras, transfer tiers (`transferTiers`), contacts and the starting point for distance calculation.
- **`assets/js/data/content.js`** — FAQ answers, the "how it works" steps, the plan advisor questions and the tips.

The FAQ reads prices and times from the catalog, so it stays in sync automatically. Colors, fonts and spacing are CSS variables at the top of `assets/css/tokens.css`.

## Features

- Animated logo intro that zooms out into the page (add `?nointro` to the URL to skip it; skipped automatically with "reduce motion")
- Instant total with price breakdown, saved in the browser so the customer can come back to it
- **Send the quote by WhatsApp** (message pre-written, choose between contacts)
- Plan advisor: two questions and it recommends a plan
- Side-by-side plan comparison table, always matching the selected vehicle
- Home-transfer cost from GPS, address search or pasted coordinates
- Copy, print, save as image and native share
- FAQ, care tips, accessible (keyboard, screen reader, reduced motion), mobile first
