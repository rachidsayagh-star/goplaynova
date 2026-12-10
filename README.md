# GoPlayNova

Free online games site — English (default), Arabic (/ar/), French (/fr/).
Built with HTML5, CSS and JavaScript. Hosted free on GitHub Pages; custom domain GoPlayNova.com to be connected later.

## Structure
- `index.html` — English homepage
- `ar/index.html` — Arabic homepage
- `fr/index.html` — French homepage
- `games/` — one folder per game
- `assets/` — images (transparent PNG, backgrounds, UI), audio (sfx, music), vfx, css, js

## Media (real, original)
- `assets/images/transparent/` — star, 5 orb colours, boss, shield (transparent PNG)
- `assets/images/backgrounds/` — 6 world backgrounds (1280x720 PNG)
- `assets/images/ui/` — logo + favicon PNG
- `assets/audio/sfx/` — eat, levelup, boss, gameover, click (MP3)
- `assets/audio/music/loop.mp3` — 16s music loop (MP3)
Nova Arena loads these files and falls back to canvas/WebAudio if a file is missing.
