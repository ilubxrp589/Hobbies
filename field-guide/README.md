# Camera & Drone Field Guide

A single-page field guide to a Canon EOS Rebel T7 (with the EF-S 18–55 IS II, EF 28–105 USM and EF 75–300 III) and a DJI Mini 5 Pro, for cityscape and nature photography around Atlanta, GA.

Live copy: https://hobbies.halcyon-names.io

## Tabs

- **Inside the camera:** a 3D teardown of the T7 (three.js). Pull it apart, follow the light path, and fire the shutter.
- **Atlanta photo path:** six levels from camera fluency to a portfolio, each with lessons, interactive drawn figures and field assignments at real Atlanta spots.
- **Mini 5 Pro drone:** a 3D teardown of the drone, plus guided shots flown in a 3D city, valley and farm.
- **Understanding photography:** the *why* behind exposure, lenses, focus, motion, the night sky and timelapse, with diagrams you can move and a settings cheat sheet.
- **XRP Ledger anatomy:** one real XRP Ledger mainnet ledger, followed in 3D from 0% (its first transaction arrives) to 100% (validated), with every hash re-checked in the browser. It is its own page, `ledger-anatomy.html`, shown in a frame; it is built in a separate project and copied into `build/` with its two captured ledgers in `build/data/`.

All illustrations are drawn in code. The page has no photos.

## Build

```sh
python3 src/build.py            # writes build/t7-field-guide.html (an artifact page fragment)
python3 site/build-site.py      # wraps it as site/out/index.html for the static site, next to
                                #   build/ledger-anatomy.html and build/data/*.json (the XRP Ledger tab)
```

## Files

| File | What it holds |
|---|---|
| `src/teardown.html` | Page shell, tab bar, router, the camera teardown, and the XRP Ledger tab's frame |
| `src/path.html` | Photo path: levels, lessons, assignments, spots |
| `src/figures.js` | Drawn lesson figures shared by the path and the Learn tab |
| `src/drone.html`, `drone-data.js`, `drone.js` | Drone tab |
| `src/learn.html`, `learn-data.js`, `learn-calc.js`, `learn-figs.js`, `learn.js` | Understanding photography tab |
| `src/build.py` | Splices the tabs into one page |
| `site/build-site.py` | Wraps the page for static hosting |
| `tests/` | Node unit tests for the maths, plus browser checks |
