# Christoph Habersam — website

Static home page (no build step). Open `index.html` or publish with GitHub Pages
(Settings → Pages → Deploy from branch → `main` / root).

## Structure
- `index.html` — markup: loader, menu, intro, album, 8 works, footer
- `assets/css/style.css` — styles & animations (colors in `:root`)
- `assets/js/main.js` — loader counter, menu, parallax, right album strip, print formats
- `assets/img/photo-01…08.jpg` — **placeholder images**, replace with real photographs (portrait 4:5, ~1200×1500)

## Editing photos & prices
Each photo is one `<article class="work">` in `index.html`:

```html
<article class="work" data-title="Still Water" data-price="350"
         data-img="assets/img/photo-03.jpg" data-meta="Lofoten · 2025"></article>
```

`data-price` is the price for the smallest format. Formats and price multipliers
are in `FORMATS` at the top of `assets/js/main.js` (30×40, 40×50, 50×70, 70×100 cm).
