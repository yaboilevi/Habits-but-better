# UI brief: six layout themes for Habits, but better

Prepared by Agent U (UI research). Scope: visual direction only. No files under app/, js/, css/ or layouts/ were changed.

## 1. What the app looks like now (from app/dash.css and app/index.html)

- Variables in use: `--paper`, `--card`, `--ink`, `--mute`, `--line`, `--moss`, `--ochre`, `--clay`, plus soft tints `--moss-soft`, `--ochre-soft`, `--clay-soft`, `--field`, and radius `--r: 14px`. Dark mode is `html.dark`.
- Body font is `system-ui, "Segoe UI", sans-serif`. Headings use `Georgia, "Iowan Old Style", "Palatino Linotype", serif`.
- Status cues: the week strip has symbols (✓ full, ½ partial, ✕ missed, • to do, dotted = upcoming), so it passes without colour. The legend under the calendar is colour swatches with text labels.
- Gap: in dash.css the calendar `.day` cells show status only by tint and border (`.st-full`, `.st-partial`, `.st-missed`) plus `.dots`. dash.js was not read, so I cannot confirm whether a glyph is added at runtime. If not, the calendar fails the colour-removal test. Fix: add a small ✓ / ½ / ✕ glyph inside each `.day` (any theme).
- Naming: the brief asks for `--bg`, `--acc` and `--bad`. The app uses `--paper`, `--moss` and `--clay`. Proposed alias map is in section 6.

## 2. Established directions (research notes)

Sources are listed in section 8. Items marked "search snippet" come from search results, not fetched pages.

- **Calm / soft neutral and pastel** for habit apps: Habitue offers Sage, Stone and Blossom palettes; CalmTrack and Ritual Grove sell calm, no-streak-anxiety tones (search snippets). Uxcel's HabitFlow case study uses soft pastels, rounded shapes and generous space.
- **Paper / notebook**: bullet-journal and paper habit trackers are the reference point. Warm off-white, ink-like text and ruled rows fit the existing `--paper` and `--line` pair.
- **Swiss / grid**: high-contrast, flat, visible grid, bold sans. Fits a "dashboard" reading of the widget board.
- **Dark / OLED**: pure black backgrounds, accent-only colour. Good for night use; needs care with halation and with greys on black.
- **Neo-brutalist**: high contrast, thick borders, bold colour, hard offsets. NN/g describes it as high contrast, blocky, with thick borders. Strong identity, but it can be loud for a calm tracker.
- **Retro terminal**: monospace, green or amber on near-black. Fits a "plain tool" feel.
- **Glassmorphism**: search snippets say blur and translucency cost performance and render inconsistently. Not recommended for this offline widget app.
- **Neumorphism**: search snippets say it has weak readability. Excluded.
- **Cozy / hand-drawn**: not verified in this research; treated as a flavour (signature detail) rather than a base theme.

## 3. Accessibility rules every theme must meet

- **Body text**: 4.5:1 against the card (WCAG 2.1 SC 1.4.3). Large text (18.66px bold or 24px+) may use 3:1.
- **UI and non-text**: 3:1 for control borders, focus indicators and state cues (SC 1.4.11). Inactive controls are exempt.
- **Colour is never the only cue** (SC 1.4.1). Every status tile carries a glyph (✓ / ½ / ✕) in ink colour. Glyph ink must pass 4.5:1 on every tile fill.
- **Tile fills vs card**: pale status fills will be under 3:1 against the card. That is allowed only because the glyph carries the meaning and the tile border passes 3:1. Every theme below lists a border colour that passes 3:1.
- **Focus**: `:focus-visible` outline in `--acc`, at least 3px, with 3:1 against card and page.
- **Dark mode**: check every pair in both modes. Apple's App Store Connect guidance warns that passing in light mode alone is a common mistake. Apple also warns that Increase Contrast in Dark Mode can lower contrast between dark text and dark backgrounds.
- **Reduced motion**: keep the existing `prefers-reduced-motion` block. Any blink, scanline or glow animation must sit inside it.
- **Typography weight**: avoid Light and Thin weights on small text (Apple HIG advice).

## 4. Typography options (offline-safe)

All stacks below use fonts that ship with Windows 10 or 11, so no web font is needed. Nothing is loaded from a network.

- **Serif display**: `Georgia, "Iowan Old Style", "Palatino Linotype", serif` (already in app).
- **Sans body**: `system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`. Microsoft names Segoe UI Variable as the Windows app default, but it only ships on Windows 11. Windows 10 (the user's OS) has Segoe UI, so list "Segoe UI Variable" first and "Segoe UI" second.
- **Monospace**: `Consolas, "Cascadia Mono", ui-monospace, monospace`. Consolas ships with Windows 10 and 11. Cascadia Mono is Windows 11 only.
- **Bundling**: no web font is recommended. If a font is ever bundled, ship it as a local @font-face file next to the CSS with a system fallback. Search results did not cover offline bundling beyond this, so treat that as untested.
- Use `font-family` in CSS, not the `font` shorthand, when overriding fonts per theme (search snippet, Booking.com case).

## 5. Six theme proposals

Contrast ratios are computed with the WCAG 2.1 relative-luminance formula. Pass means at least the stated minimum. The table in section 7 shows all values.

### Theme 1: Paper & Ink (light, notebook)
- **Mood**: a warm, ruled notebook with iron-gall ink. Calm and slow.
- **Mode**: light only. Dark would lose the paper feel. Hurts readability in dark: the tints lose contrast.
- **Palette**:
  - `--bg` (paper): `#efe9dc`
  - `--card`: `#fbf8f0`
  - `--ink`: `#1f1d18`
  - `--mute`: `#5c5649`
  - `--line`: `#8a806c` (used for control borders, so it passes 3:1)
  - `--acc`: `#2f5d46`
  - `--bad`: `#9a3f2a`
  - Full tile `#cfe3d3`, border `#3b6b4e`
  - Partial tile `#f3dfa6`, border `#8a6512`
  - Missed tile `#f0cbbf`, border `#9a3f2a`
- **Font stack**: heading `Georgia, "Iowan Old Style", "Palatino Linotype", serif`; body `system-ui, "Segoe UI", sans-serif`.
- **Radius**: 14px cards, 10px controls.
- **Shadow**: none. Use `box-shadow: 0 2px 0 var(--line)` on cards to suggest a page edge.
- **Signature detail**: ruled lines under each habit row plus a thin clay margin rule on the left of each card (`border-left: 3px solid var(--bad)`).
- **New variables**: `--full`, `--partial`, `--missed` (tile fills); `--full-line`, `--partial-line`, `--missed-line` (tile borders); `--shadow-edge`.

### Theme 2: Swiss Grid (light, high contrast)
- **Mood**: flat, bold, precise. A printed poster for a dashboard.
- **Mode**: light only. Dark would need a new palette. Hurts readability: none in light mode, but the red accent reads loudly if used for large areas.
- **Palette**:
  - `--bg`: `#f2f2f2`
  - `--card`: `#ffffff`
  - `--ink`: `#111111`
  - `--mute`: `#4a4a4a`
  - `--line`: `#6e6e6e`
  - `--acc`: `#d7261e`
  - `--bad`: `#b3150f`
  - Full tile `#b9dcc0`, border `#1d6b2a`
  - Partial tile `#ffe08a`, border `#8a5a00`
  - Missed tile `#f5b5ae`, border `#b3150f`
- **Font stack**: `"Segoe UI Variable Display", "Segoe UI", system-ui, Arial, sans-serif`, headings 700, uppercase, letter-spacing 0.04em.
- **Radius**: 4px cards, 2px controls.
- **Shadow**: none. Use a 2px solid `--ink` border on cards.
- **Signature detail**: a visible 12-column grid overlay at 4% opacity in the board background, and oversized numerals for streaks.
- **New variables**: `--full`, `--partial`, `--missed`, `--full-line`, `--partial-line`, `--missed-line`, `--card-border-w: 2px`.

### Theme 3: Warm Earth Dark (dark, cozy)
- **Mood**: a lamp-lit study. Warm browns and amber.
- **Mode**: dark only. Hurts readability in light mode because the accent and tile tints are tuned to dark backgrounds.
- **Palette**:
  - `--bg`: `#1a1612`
  - `--card`: `#241f19`
  - `--ink`: `#f1e8d8`
  - `--mute`: `#bfb29c`
  - `--line`: `#7a6d5c`
  - `--acc`: `#e0a458`
  - `--bad`: `#f08a6b`
  - Full tile `#3d5a3f`, border `#7fb391`
  - Partial tile `#6b5523`, border `#e0b050`
  - Missed tile `#6e3a2e`, border `#e08a6e`
- **Font stack**: heading `Georgia, "Iowan Old Style", serif`; body `system-ui, "Segoe UI", sans-serif`.
- **Radius**: 16px cards, 12px controls.
- **Shadow**: `0 8px 24px rgba(0,0,0,0.35)`.
- **Signature detail**: today's date gets a soft amber ring (`box-shadow: 0 0 0 3px var(--acc)` at 40% alpha, no animation).
- **New variables**: `--full`, `--partial`, `--missed`, `--full-line`, `--partial-line`, `--missed-line`, `--shadow`.

### Theme 4: Soft Pastel (light, playful)
- **Mood**: sorbet and lavender. Friendly and gentle, with no streak pressure.
- **Mode**: light only. Hurts readability in dark: the pastel tiles become muddy.
- **Palette**:
  - `--bg`: `#f6f1fb`
  - `--card`: `#ffffff`
  - `--ink`: `#2b2540`
  - `--mute`: `#5d5676`
  - `--line`: `#8a82a0`
  - `--acc`: `#6d4fb5`
  - `--bad`: `#a3324f`
  - Full tile `#c9f0dc`, border `#3f7a58`
  - Partial tile `#fdeab5`, border `#8a6410`
  - Missed tile `#f9cfd9`, border `#a3324f`
- **Font stack**: `"Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif`, headings 600.
- **Radius**: 20px cards, 999px pill chips.
- **Shadow**: `0 6px 18px rgba(109,79,181,0.12)`.
- **Signature detail**: week-strip dots become pills with a lavender tint and the glyph centred.
- **New variables**: `--full`, `--partial`, `--missed`, `--full-line`, `--partial-line`, `--missed-line`, `--shadow`, `--radius-pill: 999px`.

### Theme 5: OLED Mono (dark, high contrast)
- **Mood**: true black, one mint accent, numbers that look like a watch face.
- **Mode**: dark only. Hurts readability in light mode and on bright screens with pure black (halation for some users; keep `--ink` off pure white if that bothers you).
- **Palette**:
  - `--bg`: `#000000`
  - `--card`: `#0c0c0e`
  - `--ink`: `#f5f5f5`
  - `--mute`: `#a8a8b0`
  - `--line`: `#6e6e78`
  - `--acc`: `#7cf3c8`
  - `--bad`: `#ff8a80`
  - Full tile `#1f5a3a`, border `#7cf3c8`
  - Partial tile `#6a5300`, border `#ffd166`
  - Missed tile `#6b2424`, border `#ff8a80`
- **Font stack**: body `"Segoe UI Variable", "Segoe UI", system-ui, sans-serif`; numbers `Consolas, "Cascadia Mono", ui-monospace, monospace` with `font-variant-numeric: tabular-nums`.
- **Radius**: 12px cards, 10px controls.
- **Shadow**: none. Borders only.
- **Signature detail**: day numbers and streak counts in monospace; the focus ring is a 2px mint outline with 2px offset.
- **New variables**: `--full`, `--partial`, `--missed`, `--full-line`, `--partial-line`, `--missed-line`, `--font-num`.

### Theme 6: Retro Terminal (dark, monospace)
- **Mood**: a late-80s terminal. Amber on near-black, plain and deliberate.
- **Mode**: dark only. Hurts readability in light mode and for long reading of the green text; the green on black is fine at 14px+ but avoid smaller sizes.
- **Palette**:
  - `--bg`: `#0b0f0b`
  - `--card`: `#101a12`
  - `--ink`: `#b8f5b0`
  - `--mute`: `#8fc487`
  - `--line`: `#5f8a58`
  - `--acc`: `#ffb000`
  - `--bad`: `#ff6f59`
  - Full tile `#1f4d22`, border `#7cd66f`
  - Partial tile `#5a4a00`, border `#ffb000`
  - Missed tile `#5a2222`, border `#ff6f59`
- **Font stack**: `Consolas, "Cascadia Mono", ui-monospace, monospace` for all text.
- **Radius**: 2px cards, 0px controls.
- **Shadow**: none. A static scanline overlay at 3% alpha via `repeating-linear-gradient` is allowed; it must not sit over text in a way that drops contrast below 4.5:1 (check after adding).
- **Signature detail**: status glyphs become bracketed text: `[X]` full, `[/]` partial, `[ ]` to do. Today's cell gets a block cursor, blinking only inside the reduced-motion guard (so it is off when reduced motion is set).
- **New variables**: `--full`, `--partial`, `--missed`, `--full-line`, `--partial-line`, `--missed-line`, `--font-num`, `--scanline`.

## 6. Shared variable plan

Map the requested names onto dash.css so the builder agent can use one set:

| Requested | Current dash.css | Action |
|---|---|---|
| `--bg` | `--paper` | Add `--bg` as the main name; keep `--paper` as an alias during migration |
| `--card` | `--card` | Keep |
| `--ink` | `--ink` | Keep |
| `--mute` | `--mute` | Keep |
| `--line` | `--line` | Keep; used for control borders, so it must pass 3:1 |
| `--acc` | `--moss` | Add `--acc`; `--moss` aliases to it |
| `--bad` | `--clay` | Add `--bad`; `--clay` aliases to it |

New variables for every theme: `--full`, `--partial`, `--missed` (tile fills), `--full-line`, `--partial-line`, `--missed-line` (tile borders, all at least 3:1 against `--card`), `--shadow`, `--font-num`, plus optional `--scanline` for theme 6. Keep `--r` for radius, or rename to `--radius` if the builder prefers.

## 7. Contrast table

Ratios computed by the WCAG relative-luminance formula. "Need" is the WCAG minimum for that pair.

### Text and UI pairs on the card

| Theme | ink/card (4.5) | mute/card (4.5) | bad/card (4.5) | acc/card (3) | line/card (3) |
|---|---|---|---|---|---|
| 1 Paper & Ink | 15.87 | 6.86 | 6.35 | 7.13 | 3.67 |
| 2 Swiss Grid | 18.88 | 8.86 | 6.93 | 5.02 | 5.10 |
| 3 Warm Earth Dark | 13.44 | 7.83 | 6.66 | 7.49 | 3.24 |
| 4 Soft Pastel | 14.57 | 6.87 | 6.72 | 6.11 | 3.63 |
| 5 OLED Mono | 17.93 | 8.28 | 8.56 | 14.43 | 3.88 |
| 6 Retro Terminal | 14.19 | 8.84 | 6.51 | 9.73 | 4.47 |

All pass. Body text is `--ink` on `--card`, and `--bg` text pairs pass too (ink/bg: 13.92, 16.87, 14.80, 13.11, 19.26, 15.38).

### Status glyph pairs (ink on tile fill, 4.5 minimum)

| Theme | ink/full | ink/partial | ink/missed |
|---|---|---|---|
| 1 Paper & Ink | 12.49 | 12.76 | 11.22 |
| 2 Swiss Grid | 12.64 | 14.64 | 10.88 |
| 3 Warm Earth Dark | 6.32 | 5.86 | 7.49 |
| 4 Soft Pastel | 11.78 | 12.22 | 10.38 |
| 5 OLED Mono | 7.46 | 6.76 | 10.12 |
| 6 Retro Terminal | 7.81 | 6.93 | 9.92 |

All pass.

### Tile border vs card (3:1 minimum, the non-text cue)

| Theme | Full border | Partial border | Missed border |
|---|---|---|---|
| 1 Paper & Ink | `#3b6b4e` 5.82 | `#8a6512` 5.01 | `#9a3f2a` 6.35 |
| 2 Swiss Grid | `#1d6b2a` 6.59 | `#8a5a00` 5.93 | `#b3150f` 6.93 |
| 3 Warm Earth Dark | `#7fb391` 6.82 | `#e0b050` 8.17 | `#e08a6e` 6.25 |
| 4 Soft Pastel | `#3f7a58` 5.08 | `#8a6410` 5.37 | `#a3324f` 6.72 |
| 5 OLED Mono | `#7cf3c8` 14.43 | `#ffd166` 13.55 | `#ff8a80` 8.56 |
| 6 Retro Terminal | `#7cd66f` 9.93 | `#ffb000` 9.73 | `#ff6f59` 6.51 |

All pass.

### Tile fill vs card (informational, not a pass requirement)

The pale fills themselves are below 3:1 against the card, in every theme. This is expected: the fill is a tint and the border plus glyph carry the state. Values: Paper full 1.27, partial 1.24, missed 1.41; Swiss 1.49, 1.29, 1.74; Warm dark 2.13, 2.29, 1.80; Pastel 1.24, 1.19, 1.40; OLED 2.40, 2.65, 1.77; Retro 1.82, 2.05, 1.43. Do not use these fills as the only cue.

## 8. Sources

Standards (fetched or read from search results):
- W3C, Understanding SC 1.4.3 Contrast (Minimum): https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum
- W3C, Understanding SC 1.4.11 Non-text Contrast: https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast
- W3C, Understanding SC 1.4.1 Use of Color: https://www.w3.org/WAI/WCAG21/Understanding/Use-of-Color.html
- WebAIM, Contrast and Color Accessibility: https://webaim.org/articles/contrast/
- MDN, Use of color: https://developer.mozilla.org/docs/Web/Accessibility/Understanding_WCAG/Perceivable/Use_of_color

Platform guidance (search snippets):
- Apple HIG, Dark Mode: https://developer.apple.com/design/human-interface-guidelines/dark-mode.md
- Apple HIG, Color: https://developer.apple.com/design/human-interface-guidelines/color.md
- Apple HIG, Typography: https://developer.apple.com/design/human-interface-guidelines/typography.md
- App Store Connect, Dark interface evaluation criteria: https://developer.apple.com/help/app-store-connect/manage-app-accessibility/dark-interface-evaluation-criteria
- Microsoft, Windows typography: https://learn.microsoft.com/windows/apps/design/style/typography
- Smashing Magazine, Using UI System Fonts in Web Design: https://www.smashingmagazine.com/2015/11/using-system-ui-fonts-practical-guide/

Style and product references (search snippets; not verified by fetching the pages):
- NN/g, Neobrutalism: https://www.nngroup.com/articles/neobrutalism/
- Habitue (Sage, Stone, Blossom palettes): https://apps.apple.com/app/id6748765107
- CalmTrack: https://apps.apple.com/app/id6744504658
- Ritual Grove: https://apps.apple.com/lr/app/id6783386178
- Uxcel, HabitFlow case study: https://app.uxcel.com/showcase/habitflow-424
- daisyUI, UI design trends 2026: https://trends.daisyui.com/ui-design-trends-2026/
- Glassmorphism performance caveat: https://setproduct.com/blog/liquid-glass-vs-glassmorphism

## 9. Light, dark, and readability summary

- Light only: Theme 1 (Paper & Ink), Theme 2 (Swiss Grid), Theme 4 (Soft Pastel).
- Dark only: Theme 3 (Warm Earth Dark), Theme 5 (OLED Mono), Theme 6 (Retro Terminal).
- Both is possible with work: no theme here is designed for both. Each theme could get a companion dark or light variant from its own accent family if the builder wants a pair.
- Most readability risk: Theme 6 for long reading in small green text; Theme 5 for pure-black halation; Theme 4 for status fills that are very faint, so the glyph and border must be kept.

## 10. Open items for the builder

- Confirm whether dash.js adds a glyph to calendar `.day` cells. If not, add one in every theme before any theme ships.
- Verify the focus ring (`--acc`) against the page background as well as the card in every theme.
- Re-run this table after any colour change; the values here are for the hex codes listed, not for approximations.
- Check reduced-motion behaviour for the blink (theme 6) and any glow (theme 3).
