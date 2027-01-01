// Theme list shown in Settings. Each entry points at a CSS file in this folder.
// A theme file overrides the CSS variables from app/dash.css in :root and in html.dark.
// Fields: id (unique), name, mood (one line), file (path relative to app/), swatch (3 hex colours for the preview), notes (optional).
window.THEME_LIST = [
  { id: 'paper-and-ink', name: 'Morning Ledger', mood: 'A broadsheet newspaper on ruled notebook paper, with a red margin.', file: 'themes/paper-and-ink.css', swatch: ['#ebe5d3', '#f8f4e6', '#a8231a'], notes: 'Serif throughout; halftone dots for done days, hatching for partial.' },
  { id: 'swiss-grid', name: 'Field Orders', mood: 'Khaki and olive drab. Field reports, stencilled buttons, a black command bar.', file: 'themes/swiss-grid.css', swatch: ['#cfc8a6', '#e4dec0', '#4b5a2a'], notes: 'Condensed capitals; square status codes; orange marks the active control.' },
  { id: 'warm-earth-dark', name: 'Fairy Glen', mood: 'A moonlit glade: starlight, arched cards and glowing pill buttons.', file: 'themes/warm-earth-dark.css', swatch: ['#120d1f', '#1d1733', '#f2c25e'], notes: 'Dark by default; days marked with sparkles; light variant is dawn mist.' },
  { id: 'soft-pastel', name: 'Washi Scrapbook', mood: 'Pastel cards under washi tape, hand-lettered headings, sticker buttons.', file: 'themes/soft-pastel.css', swatch: ['#fbf3ea', '#ffffff', '#7a5cc8'], notes: 'Round stickers and paper squares; plum variant for dark mode.' },
  { id: 'oled-mono', name: 'Watch Face', mood: 'A smartwatch dial on true black. Thin numerals, ring marks, one mint accent.', file: 'themes/oled-mono.css', swatch: ['#000000', '#111114', '#7cf3c8'], notes: 'Dark by default; hairline edges, round day marks, no fills.' },
  { id: 'retro-terminal', name: 'Retro Terminal', mood: 'Late-80s terminal. Amber on near-black.', file: 'themes/retro-terminal.css', swatch: ['#0b0f0b', '#101a12', '#ffb000'], notes: 'Monospace throughout; bracketed status glyphs.' },
  { id: 'high-contrast', name: 'Road Signs', mood: 'Roadside signage: yellow signs, black frames, hard shadows. Every pair at least 7:1.', file: 'themes/high-contrast.css', swatch: ['#ffffff', '#000000', '#ffd400'], notes: 'Light or dark to match your system; heavy frames and sinking buttons.' }
];
