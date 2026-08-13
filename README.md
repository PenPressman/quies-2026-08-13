# Pocket Zen Garden

A tiny, calming browser toy. Drag across the sand to rake flowing ripple
patterns, drop a few stones, and rake around them — the grooves curve
gracefully out of the way instead of cutting through. No accounts, no
build step, no goals. Just quiet raking (_quies_ — rest, calm).

## What it is

A single `<canvas>` that fills the window and behaves like a miniature
Japanese sand garden:

- **Rake** — drag anywhere to carve a fan of parallel grooves. Fast drags
  are sub-stepped so the lines stay smooth.
- **Stone** — switch to the Stone tool and click to place a smooth stone.
  Any raking you do afterwards bends around it.
- **Smooth** — wipe the sand flat and start over.

Everything is drawn by hand on the canvas — the grooves get a soft shadow
and a bright highlight so they read as genuinely carved into the sand.

## How to run it

It's a static page with no dependencies. Open the file directly:

```
# from this folder
open index.html        # macOS
xdg-open index.html    # Linux
# or just double-click index.html in your file manager
```

Or serve it if you prefer a local URL:

```
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Tests

A dependency-free Node script checks the rake/stone geometry and that the
page is wired up correctly:

```
node test.js
```

Expected output ends with `8 tests passed.` and every line prefixed `ok`.

## What "working correctly" looks like

1. Open `index.html`; the whole window is warm sand with a toolbar at the
   bottom.
2. Drag across the sand — a band of several parallel grooves follows your
   pointer, curving with the direction you drag.
3. Click **🪨 Stone**, then click on the sand to drop a stone. Switch back
   to **🪮 Rake** and rake toward the stone: the grooves clearly bow around
   it and never run through it.
4. Click **🌬️ Smooth** and the sand returns to a clean, flat surface.

If dragging leaves ripples, stones deflect the grooves around themselves,
and `node test.js` reports 8 passing tests, it's working.
