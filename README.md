# Blackout

**Found poems from old pages.**

A blackout poetry studio. Start with a passage, drag across the words you don't need, and keep the ones the poem is made of. The page is typeset as you work, and exports as a high-resolution PNG.

[**Open Blackout →**](https://kasyou.github.io/blackout/) &nbsp;·&nbsp; [Report an issue](https://github.com/Kasyou/blackout/issues)

![Blackout, a redacted page with a found poem visible](preview.png)

## The idea

Blackout poetry is an old trick: take a page of ordinary prose, black out most of it, and what remains starts to argue with what was removed. Blackout gives you a clean sheet and a marker.

Two original passages are built in, each with a found poem already hidden inside it. You can also paste anything you like — an old letter, a manual, a paragraph from your own draft — and make something else.

## How to use

1. **Read the passage.** Use **New passage** to cycle the two samples, or paste your own words into the panel.
2. **Redact.** Click a word to black it out. Drag across several words to draw a bar through them. Start on a blacked-out word and drag to give words back.
3. **Tune the marker.** Four inks, plus **Show-through** — at 0 the bars are solid, higher values let the old words ghost through.
4. **Tune the page.** Serif, Sans or Mono; one or two columns; a text size. Long passages are auto-fitted to the page.
5. **Export.** **Export PNG** renders the page at 1800 × 2400.

Editing the passage clears the marks. If you paste a genuinely new passage, the sample title and credit are cleared too, since they no longer apply.

## Under the hood

- The page is a 900 × 1200 Canvas 2D document drawn from scratch: label, title, credit, a hairline rule, columns of words, marker bars and a paper grain.
- Every word is measured and placed individually; that gives both the typesetting and the hit-testing the same word boxes.
- Columns flow top-to-bottom, left-to-right. If a passage won't fit at the requested size, the page steps the size down until it does (down to 12 px) and reports the fitted size.
- Marker bars are rounded rectangles drawn over the text at an adjustable alpha, with a thin highlight stroke so they read as ink rather than as a redaction rectangle.
- The export uses the same layout at 2× scale; the grain is generated in code.

No dependencies, no fonts to download, no network calls. The two sample passages are original to this project.

## Controls

| Input | Action |
| --- | --- |
| Click a word | Redact / restore it |
| Drag across words | Paint a redaction (or erase, if you start on a bar) |
| New passage | Cycle the built-in samples |
| Clear marks | Show the whole passage again |
| Marker swatches | Ink, red, blue or green |
| Show-through | How much of the old text ghosts through |
| Serif / Sans / Mono | Body typeface |
| 1 col / 2 cols | Column count |
| Size | Maximum body size (auto-fits if needed) |
| Export PNG | Download the 1800 × 2400 page |

## Run it locally

```bash
python -m http.server 4179
```

Open <http://localhost:4179>. Opening `index.html` directly also works.

## Project layout

```
blackout/
├── index.html      # page, panel and controls
├── styles.css      # deep pine desk, paper, red marker
├── app.js          # samples, typesetting, hit-testing, renderer
├── favicon.svg
├── preview.png
└── LICENSE
```

## License

MIT — see [LICENSE](LICENSE). Find a poem.
