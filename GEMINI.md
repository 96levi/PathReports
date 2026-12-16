# PathReports — Project Specification & Rules

## Tech Stack & Architecture
- Angular standalone components (`@if`, `@for`, Angular Signals `signal()` / `computed()`).
- Pure client-side app (`--ssr=false`), no external UI libraries required.
- File layout:
  - `src/app/models/checklist.model.ts`
  - `src/app/services/checklist.service.ts`
  - `src/app/components/tree-node/tree-node.component.ts`
  - `src/app/app.ts`, `src/app/app.html`, `src/app/app.css`
  - `src/styles.css` (global A4 `@page` and `@media print` rules)

## Auto-Detection Algorithm Rules (Pure-Indentation `.txt` Parser)
1. **Top-Level Nodes (`indent === 0`):** Every unindented line starts directly as a top-level question or section header (no reserved document title line).
2. **Hierarchy & Nesting:** Leading spaces (tabs normalized to 2 spaces) define parent-child relationships at unlimited depth:
   - **Parent Node (`children.length > 0`):** Any line with more-indented lines directly beneath it. Rendered as a checkbox that expands its nested children when checked.
   - **Leaf Node (`children.length === 0`):** Any line with no indented lines beneath it. Rendered as a checkbox answer.
3. **Inline Text Input (`:`):** Any line ending with a trailing colon (`:`) strips the trailing `:` from its label and attaches an inline `<input type="text">` next to its checkbox (auto-checking the box when typed). Colons inside the middle of a label are ignored.

## Interactive, Print & Rich Text Output Rules
- **Branch Visibility:** Child nodes stay hidden until every ancestor checkbox above them is checked.
- **Blank Removal:** Print view (`@media print` / `Preview Clean Print`) and live output omit all unchecked items and inactive branches.
- **Rich Text Output & Clipboard Copy:**
  - Live preview box below the form renders active items with exact `rawIndent` spacing and proportional `margin-left`.
  - Any active line whose resulting text has letters and **all letters are UPPERCASE** (Unicode-aware `/\p{L}/u` for Vietnamese support) is wrapped in `<strong>`.
  - **Copy Result** button writes both `text/html` (with `<strong>` and `&nbsp;` indentation) and `text/plain` (with exact leading spaces) to the clipboard.