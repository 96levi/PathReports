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
2. **Hierarchy & Nesting:** Leading spaces (tabs normalized to 8 spaces) define parent-child relationships at unlimited depth:
   - **Parent Node (`children.length > 0`):** Any line with more-indented lines directly beneath it. Rendered as a checkbox that expands its nested children when checked.
   - **Leaf Node (`children.length === 0`):** Any line with no indented lines beneath it. Rendered as a checkbox answer.
3. **Inline Text Input (`:` and `:___`):**
   - Any line ending with a trailing `:___` (colon followed by 3+ underscores) strips the trailing `:___` from its label and attaches a larger multi-line `<textarea>` (auto-checking the box when typed).
   - Any other line ending with a trailing colon (`:`) strips the trailing `:` from its label and attaches an inline `<input type="text">` next to its checkbox (auto-checking the box when typed). Colons inside the middle of a label are ignored.
4. **Inline Notes (`#`):** Any text following `#` (outside of a URL) is stripped from the label and report output and shown via an interactive `(i)` hover icon next to the item; multiple `# note1 # note2 ...` segments render one `(i)` icon per note, and URLs inside notes render as clickable links opening in a new tab.
5. **Selectable ROM Options (`(ROM: ...; ...)`):** Any line containing `(ROM: opt1; opt2; ...)` with semicolon-separated options renders each option as a clickable pill inline; clicking an option auto-checks the item and outputs only `(ROM: <selected>)` in the live preview, print view, and clipboard copy (and persists with saved presets).
6. **Repeatable Questions (`^`):** Any line starting with `^` strips the leading `^` from its label and enables **+ Thêm** / **Xóa** controls to duplicate or remove independent instances of that question (and its full nested subtree), keeping at least one instance and persisting instance counts in saved presets.

## Interactive, Print & Rich Text Output Rules
- **Branch Visibility:** Child nodes stay hidden until every ancestor checkbox above them is checked.
- **Blank Removal:** Print view (`@media print` / `Preview Clean Print`) and live output omit all unchecked items and inactive branches.
- **Rich Text Output & Clipboard Copy:**
  - Live preview box below the form renders active items with exact `rawIndent` spacing and proportional `margin-left`.
  - **Single-Answer Inline Merge:** For any last-level question (a parent whose children are all leaves with no subquestions), when only **one** non-textarea answer is checked (and the parent itself has no typed text), the answer is merged onto the same line as `Question: Answer`; when multiple answers are checked, they remain on separate indented lines.
  - Any active top-level line (`indent === 0`) is wrapped in `<strong>`; for top-level lines ending with `:` (or merged inline as `Question: Answer`), only the label and `:` are wrapped in `<strong>` while the text after `:` stays regular weight.
  - **Copy Result** button writes both `text/html` (using `<p style="margin:0 0 0 <depth*24>pt;...">` with `<strong>` and Times New Roman 12pt for Word/Docs/Rich-Text EMRs) and `text/plain` (using real `\t` Tab indentation per nesting depth) to the clipboard; a companion **Sao chép (Tab)** button copies pure `text/plain` with `\t` indentation for HIS/EMR fields that strip HTML styles.