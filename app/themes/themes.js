// Theme list shown in Settings. Each entry points at a CSS file in this folder.
// A theme file overrides the CSS variables from app/dash.css in :root and in html.dark.
// Fields: id (unique), name, mood (one line), file (path relative to app/), swatch (3 hex colours for the preview), notes (optional).
window.THEME_LIST = [
  { id: 'paper-and-ink', name: 'Paper & Ink', mood: 'Warm ruled notebook, iron-gall ink. Calm and slow.', file: 'themes/paper-and-ink.css', swatch: ['#efe9dc', '#fbf8f0', '#2f5d46'], notes: 'Light by default; dark variant keeps the paper feel.' },
  { id: 'swiss-grid', name: 'Swiss Grid', mood: 'Flat, bold, precise. A printed poster for a dashboard.', file: 'themes/swiss-grid.css', swatch: ['#f2f2f2', '#ffffff', '#d7261e'], notes: 'High contrast, 2px card rules, faint 12-column grid.' },
  { id: 'warm-earth-dark', name: 'Warm Earth', mood: 'A lamp-lit study. Warm browns and amber.', file: 'themes/warm-earth-dark.css', swatch: ['#1a1612', '#241f19', '#e0a458'], notes: 'Dark by default; today gets a soft amber ring.' },
  { id: 'soft-pastel', name: 'Soft Pastel', mood: 'Sorbet and lavender. Friendly, no streak pressure.', file: 'themes/soft-pastel.css', swatch: ['#f6f1fb', '#ffffff', '#6d4fb5'], notes: 'Pill chips, 20px cards, lavender tint.' },
  { id: 'oled-mono', name: 'OLED Mono', mood: 'True black, one mint accent, watch-face numbers.', file: 'themes/oled-mono.css', swatch: ['#000000', '#0c0c0e', '#7cf3c8'], notes: 'Dark by default; monospace numbers, borders only.' },
  { id: 'retro-terminal', name: 'Retro Terminal', mood: 'Late-80s terminal. Amber on near-black.', file: 'themes/retro-terminal.css', swatch: ['#0b0f0b', '#101a12', '#ffb000'], notes: 'Monospace throughout; bracketed status glyphs.' },
  { id: 'high-contrast', name: 'High Contrast', mood: 'Black on white, or white on black. Every pair at least 7:1.', file: 'themes/high-contrast.css', swatch: ['#ffffff', '#000000', '#00501f'], notes: 'Light or dark to match your system; 2px rules and a solid focus ring.' }
];
