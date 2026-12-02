# Christoph Habersam — website

Static home page (no build step). Open `index.html` or publish with GitHub Pages
(Settings → Pages → Deploy from branch → `main` / root).

## Structure
- `photo-01.html … photo-10.html` — one detail page per photograph (opened by clicking the photo on the home page)
- `assets/js/common.js` — shared loader, navbar, About overlay, cursor, page transitions
- `assets/js/photo.js`, `assets/css/photo.css` — detail page logic and styles
- `index.html` — markup: loader, menu, intro, album, 8 works, footer
- `assets/css/style.css` — styles & animations (colors in `:root`)
- `assets/js/main.js` — loader counter, menu, parallax, right album strip, print formats
- `assets/img/photo-01…10.webp` — photographs in display order (any proportions; the frame follows the image). A work whose file is missing is skipped automatically

## Editing photos & prices
Each photo is one `<article class="work">` in `index.html`:

```html
<article class="work" data-title="Peugeot 404" data-price="380"
         data-img="assets/img/photo-03.webp" data-meta="Colour · Portrait"></article>
```

`data-price` is the price for the smallest format. Formats and price multipliers
are in `FORMATS` at the top of `assets/js/main.js` (30×40, 40×50, 50×70, 70×100 cm).

## Photo detail pages
Texts, prices, crops and proportions for every photograph live in `tools/photos.py`.
After editing it, rebuild all pages (photo-01.html is the layout template):

```
python3 tools/build_photo_pages.py
```

## Languages (EN / DE)
All texts live in `assets/js/i18n.js` (`en` and `de`). Elements carry `data-i18n="key"`; the English text is also
written in the HTML as a fallback. The choice is remembered per browser.
