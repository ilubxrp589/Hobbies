# Browser checks

Each `.json` file here is a JSON array of JavaScript snippets. A headless browser opens the built page (`build/t7-field-guide.html`), then runs the snippets in order, one per step, waiting for the page to finish loading before each one. Every snippet returns a short line of text.

A step that checks something prints `ok=true` when it passes, or prints the value it expects (for example `missingWhy=[]`, or a count such as `figs=2/2`). Steps that only set the scene, such as opening a tab or reloading at a deep link, print what they did. Any uncaught error on the page counts as a failure, even when every line says `ok=true`.

The runner that drives the browser and takes the screenshots is not part of this repository. Any tool that can load a local file, evaluate an expression in the page and print its result can run these files.

| File | What it checks |
|---|---|
| `learn-full.json` | Every Learn chapter renders, every diagram mounts, no page-wide horizontal scroll, and each tab shows only its own view |
| `learn-shell.json`, `learn-shell-focus.json` | Deep links into the Learn tab, the chapter picker, and the teardown sleeping while Learn shows |
| `learn-figs.json`, `learn-figs-layout.json`, `learn-figs-shots.json` | Each Learn diagram draws, its reserved space matches its mounted size, and a gallery for screenshots |
| `learn-tl-sim.json` | The timelapse simulator, mounted in its own section from a `#learn-tl-what` deep link: it plays, pauses, stops drawing when scrolled away or when the tab is hidden, starts paused under reduced motion, shows the battery warning at 1 s for 120 min (and reads its warnings out through a polite live region), flickers only on Auto, and has no sideways scroll (run it at desktop and 390 px) |
| `learn-scenes.json` | The scene cheat sheet: every card complete and none wider than the page |
| `learn-why.json` | The photo path's "Why? →" links and lesson figures |
| `path-figs.json` | Every photo path lesson figure paints |
| `path-why-back.json` | After "Why? →" and Back, the same path lesson is still open |
| `path-timelapse.json` | The photo path's timelapse work: one assignment on each level with its own tag, shown as "Timelapse" in the open dropdown, a "Timelapse:" lesson on each level whose "Why? →" link points at that level's chapter-7 section and, followed, opens the Timelapse chapter with that section at the top of the screen, and no sideways scroll (run it at desktop and 390 px) |
| `drone-timelapse.json` | The drone tab's three Hyperlapse shots: every text field filled, the civil-twilight rule in each `when`, the place wording shared with the shot it came from, a "Timelapse" group in the shot picker, time passing (the sun's colour changes, clouds show, traffic runs 8×) with the time-ratio badge inside the inset, the summer-to-fall forest fade, and that leaving one, for a normal shot or the parts view, restores that shot's own time of day exactly (run it at desktop and 390 px) |
| `tabs-mid-width.json` | The four tabs stay on one line with no sideways scroll at in-between widths (run it at 700 and 820 px) |
