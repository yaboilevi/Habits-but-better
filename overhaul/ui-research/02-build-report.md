# Build report: six theme files (Agent D)

Files written: `app/themes/<slug>.css` (6), `app/themes/themes.js` (registry). No other app files touched.
Render method: Microsoft Edge via Playwright (`channel: 'msedge'`, headless), page `app/index.html`, localStorage `habits-theme` set before load, 3 habits and a log covering full, partial and missed days, today left open. Playwright lives in the scratchpad, not the repo.
Screenshots: `overhaul/ui-research/screenshots/<slug>-light.png`, `<slug>-dark.png` (1280x900, full page), `<slug>-phone.png` (390x844, full page, light).

## Calendar glyph finding

`app/dash.js` renders calendar day cells as the day number plus dots only. Status is tint and border, so the full, partial and missed states had no non-colour cue. The week strip already has glyphs (✓ ½ ✕ •). Each theme adds a glyph inside calendar tiles with `.day.st-*::after` (✓, ½, ✕; retro uses `[X]`, `[/]`, `[!]`). This was done in theme CSS because dash.js and dash.css are off-limits. The fix belongs in the main app: add the glyph in `dash.js` so it does not depend on a theme.

## Contrast (WCAG 2.1 ratios, measured from computed styles on the rendered page)

Format: light / dark. Body text needs 4.5:1. Tile borders against the card need 3:1.

| Slug (id) | ink/card | mute/card | full text | partial text | missed text | today text | full border | partial border | missed border | today border |
|---|---|---|---|---|---|---|---|---|---|---|
| paper-and-ink | 15.87 / 12.47 | 6.86 / 7.27 | 12.49 / 8.23 | 12.76 / 7.17 | 11.22 / 8.46 | 16.55 / 13.52 | 5.82 / 6.53 | 5.01 / 7.83 | 6.35 / 7.33 | 3.67 / 4.23 |
| swiss-grid | 18.88 / 15.96 | 8.86 / 9.26 | 12.64 / 12.16 | 14.64 / 9.71 | 10.88 / 13.00 | 18.88 / 17.32 | 6.59 / 9.07 | 5.93 / 12.08 | 6.93 / 7.62 | 5.10 / 5.18 |
| warm-earth-dark | 15.19 / 13.44 | 7.30 / 7.83 | 11.70 / 6.32 | 12.14 / 5.86 | 10.99 / 7.49 | 15.54 / 14.20 | 5.80 / 6.82 | 5.70 / 8.17 | 5.77 / 6.25 | 3.95 / 3.24 |
| soft-pastel | 14.57 / 12.59 | 6.87 / 8.01 | 11.78 / 6.76 | 12.22 / 8.55 | 10.38 / 9.68 | 14.17 / 13.97 | 5.08 / 8.20 | 5.37 / 9.68 | 6.72 / 7.47 | 3.63 / 3.51 |
| oled-mono | 19.66 / 17.93 | 8.74 / 8.28 | 16.80 / 7.46 | 16.83 / 6.76 | 14.59 / 10.12 | 19.66 / 18.68 | 6.04 / 14.43 | 6.92 / 13.55 | 6.54 / 8.56 | 5.26 / 3.88 |
| retro-terminal | 14.78 / 14.19 | 7.37 / 8.84 | 12.13 / 7.81 | 11.96 / 6.93 | 11.10 / 9.92 | 15.44 / 14.91 | 6.17 / 9.93 | 6.37 / 9.73 | 6.93 / 6.51 | 4.41 / 4.47 |

Every body-text pair passes 4.5:1 in both modes. The glyph is the same colour as the text, so the glyph ratio equals the text ratio. The "today" tile is the open-day tile (field background), and its border is the `--line` colour. Pale tile fills sit below 3:1 against the card, which is expected: the border and glyph carry the state.

## Per theme

**paper-and-ink** (`id: paper-and-ink`), light and dark variants. Light is the designed mode. Dark is a lamp-lit paper tone. Screenshots: `paper-and-ink-light.png`, `-dark.png`, `-phone.png`. Issues: none. Signature detail (3px clay left rule and a 2px bottom edge on cards) is applied in both modes.

**swiss-grid** (`id: swiss-grid`), light and dark. Red accent, 2px ink card rules, uppercase headings, faint 12-column grid on the board. Screenshots: `swiss-grid-light.png`, `-dark.png`, `-phone.png`. Issues: the red accent is strong on large areas (the brief flagged this). The big streak-number styling is not added.

**warm-earth-dark** (`id: warm-earth-dark`), dark by design, light variant added. Today has a soft amber ring with no animation. Screenshots: `warm-earth-dark-light.png`, `-dark.png`, `-phone.png`. Issues: the light-mode "today" border is 3.95:1 and the dark-mode "today" border is 3.24:1. Both pass 3:1. The dark full and partial tile text is 5.9 to 6.3:1, which passes but is the lowest tile pairing.

**soft-pastel** (`id: soft-pastel`), light and dark. Pill chips and buttons, 20px cards, lavender shadow. Screenshots: `soft-pastel-light.png`, `-dark.png`, `-phone.png`. Issues: the dark-mode "today" border is 3.51:1 and the light-mode one is 3.63:1, both passing. Week-strip dots use a lavender tint with the glyph centred. Not a pill-shaped strip change.

**oled-mono** (`id: oled-mono`), dark by design, light variant added. Pure black background, mint accent, monospace numbers (`--font-num`), borders only, mint focus ring. Screenshots: `oled-mono-light.png`, `-dark.png`, `-phone.png`. Issues: pure black (#000) may cause halation for some users, as the brief noted. The "today" border in dark is 3.88:1, which passes.

**retro-terminal** (`id: retro-terminal`), dark by design, light variant added. Monospace everywhere, 0 to 2px radius, bracketed glyphs in the week strip and the calendar. Screenshots: `retro-terminal-light.png`, `-dark.png`, `-phone.png`. Issues: the scanline overlay is not added, to avoid an overlay over text. The blinking block cursor is not added. Missed days use `[!]`, which the brief did not specify. The original week-strip glyph is hidden with `font-size: 0`, and the bracketed one is shown via `::before`. This fixed a wrap issue found on the first render.

## Phone (390px)

No horizontal overflow in any theme (scrollWidth minus clientWidth = 0). Checked with the light phone screenshot only.

## Not verified

- Focus-ring contrast against the page (the brief's open item). Only the card-level contrast was measured.
- Reduced-motion behaviour: no animations were added in any theme.
- Fonts: the Segoe UI Variable and Cascadia Mono names fall back to Segoe UI and Consolas on Windows 10. The fallback is what the user sees on that OS.
