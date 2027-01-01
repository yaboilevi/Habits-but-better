# FAB menu for app actions (design)

Date: 2026-12-28. Status: approved by Levi in conversation.

## Intent
The dashboard header holds four action buttons (Theme, Settings, Customize widgets, Reset layout) next to the page links. Move the actions into one floating action button menu, on desktop and on phones, so the page is calmer and every action sits in one predictable place.

## Goals
- All four actions live in one FAB menu on desktop and phone.
- Stats and Research stay as page links: in the desktop header, and in the bottom tabs on phones (Stats only, as today).
- The menu opens and closes the way the Material 3 FAB menu pattern describes: one trigger, a short list of labelled items, tap outside or Esc to close.

## Non-goals
- Drag-to-reorder on desktop and add/remove on phones. Those are the next step and wait on Levi's answer about phone reordering.
- Changing what Theme, Settings, Customize or Reset do.

## Anti-goals
- Hiding an action so it can't be found. Every item is labelled, and the trigger is labelled.

## Approaches considered
1. **Bottom-right FAB menu on both desktop and phone (chosen).** One place for actions, same on every screen size. Matches the approved direction.
2. Keep the header buttons on desktop, FAB only on phones. Rejected: two patterns for the same actions.
3. Move actions into the Settings dialog. Rejected: Customize needs to be one tap away while arranging widgets.

## Design
- Trigger: a 56px round button, bottom-right, with a "+" icon (rotates to "×" while open) and the label "Actions". On phones it sits above the bottom tab bar, including the safe-area inset.
- Items, opening upward, each with a visible text label:
  - Theme (toggles dark mode; keeps aria-pressed)
  - Settings (opens the Settings dialog)
  - Customize widgets / Done (toggles edit mode)
  - Reset layout (shown only in edit mode, as today)
- Open: the items fade and slide in, staggered. Close on Escape, on tapping the scrim, or after choosing an item that opens a dialog. Focus moves to the first item on open and returns to the trigger on close.
- Items are native buttons, so keyboard and screen readers work without extra roles.
- Element IDs stay the same (`theme`, `open-settings`, `edit-layout`, `reset-layout`), so the existing JavaScript keeps working.

## What's left to the builder
- Exact colours and shadows come from the theme variables, so every theme still applies.
- Reduced-motion users get no animation.
- Desktop header keeps Stats and Research only.
