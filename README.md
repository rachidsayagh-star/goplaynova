# GoPlayNova

Free online games site — English (default), Arabic (/ar/), French (/fr/).
Built with HTML5, CSS and JavaScript. Hosted free on GitHub Pages; custom domain GoPlayNova.com to be connected later.

## Structure
- `index.html` — English homepage
- `ar/index.html` — Arabic homepage
- `fr/index.html` — French homepage
- `privacy.html`, `terms.html`, `about.html`, `contact.html`, `cookies.html` — legal pages (also under `ar/` and `fr/`)
- `games/` — one folder per game
- `assets/` — images (transparent PNG, backgrounds, UI), audio (sfx, music), vfx, css, js

## Media (real, original)
- `assets/images/jewel-quest/` — 7 gem sprites (transparent PNG), 20 rotating cartoon backgrounds (bg-01..bg-20.jpg, one per 5 levels), thumbnail.jpg
- `assets/images/ui/` — logo + favicon PNG
- `assets/audio/jewel-quest/` — swap, match, cascade, win, lose, click + music loop (MP3)
Jewel Quest loads these files and falls back to canvas/WebAudio if a file is missing.
