# Changelog

## v3.1.0

### Improvements

- **Export to PDF** — new format option in the export dialog. Articles are exported as paginated A4 documents with headings, lists, quotes, tables (the header row repeats after a page break) and clickable links; Cyrillic text is supported out of the box.
- **Images are embedded into the export** — article images (both YouTrack attachments and external URLs) are downloaded by the app backend and embedded into DOCX and PDF files; unsupported formats (ICO, SVG, WebP) are converted to PNG on the fly. Images with explicit sizes ({width=N height=M}) keep them. Inline images flow with the text in DOCX; in PDF their alt text links to the image placed after a separator at the end of the document. Reference-style inline images (![alt][ref]) are supported too. Images that fail to load keep showing the alt text as a link to the original and never break the export.
- **Better Markdown fidelity in DOCX and PDF** — the exporter now matches YouTrack rendering: fenced code blocks are rendered as monospace code instead of being parsed as headings or tables; nested lists keep their indentation; nested quotes render all levels; bold italic (***text***), bare URLs, reference links ([text][ref]), issue links (DEMO-123), @mentions, colored text (<span style="color/background-color">), <u>/<mark>/<sub>/<sup>/<kbd>, auto-links (<http://…>), inline HTML tags and HTML entities (&macr;, &#8212;) are all handled; collapsible <details> sections export their content; Markdown comments ([//]: # …) no longer leak into the export; internal links ([text](#anchor)) jump to the section in PDF; emoji shortcodes (:smile:) become real emoji; checklists render as ☑/⬜; tables keep their column alignment and span the full page width.
- **LaTeX formulas are rendered in DOCX and PDF** — fenced ```latex and ```tex blocks become native, editable equations in Word (DOCX) and high-resolution formula images in PDF, instead of plain source code. KaTeX and its fonts load only when an article contains a formula; if a formula cannot be rendered, its source remains visible as a code block.
- **Numbered lists keep their numbers** in DOCX and PDF, instead of turning into bullets.
- **No doubled line spacing in DOCX** — blank source lines no longer produce empty paragraphs on top of Word's own paragraph spacing.
- **Error message placement** — the dialog now shows a short notice while the detailed reason goes to the YouTrack notification.

## v3.0.3

### Fixes

- **DOCX export defaults to the full article** — switching the format to Word (DOCX) in the export dialog now selects **Full Article (Text & Tables)**, instead of silently keeping **Tables Only** carried over from the Excel format. A tables-only choice made for DOCX is still kept when switching formats back and forth.

## v3.0.2

### Improvements

- **Notifications look native** — the app's messages are now shown as YouTrack's own notifications in the main window (with an icon of the message type), instead of inside the widget panel.

### Under the hood

- Tooling and code cleanup only. Export output and behavior are unchanged.

## v3.0.1

### Compatibility

- **Requires YouTrack 2026.2 or later** — the minimum YouTrack version is raised to 2026.2. On YouTrack 2025, keep using the 2.0.x line from the **Versions** tab.

### Fixes

- **Malformed `.rels` XML with hyperlinks containing `&`** — URLs with query strings (e.g. `?a=1&b=2`) are now escaped in the `Target` attribute of `.rels` relationship parts. Previously the raw `&` produced invalid XML, causing Excel/Word to report the exported file as corrupt and openpyxl/Expat to reject it.

### Features

- **Remember export settings (optional)** — a new **Remember these settings in this browser** checkbox in the export dialog. When it is ticked, the format, content and formatting option you export with are preselected the next time you open the dialog. Unticking it and exporting forgets them. Off by default; the settings are kept in your browser only.
- **Dialog language follows YouTrack** — the dialog (English or Russian) now follows the language of your YouTrack interface instead of the browser language. Other interface languages get English.

### Under the hood

- Updated to React 19 and the current YouTrack Apps tooling (Enhanced DX). No changes to export output.

## v2.0.4

### Versioning

- **Minimum YouTrack version declared** — the app manifest now explicitly requires YouTrack 2025.1 or later.
- **Last release line for YouTrack 2025** — the next major version, 3.0.0, will require YouTrack 2026. The 2.0.x line stays available for YouTrack 2025 on the **Versions** tab.
- No functional changes since v2.0.3.

## v2.0.3

- **Feature / UX:** Unified export dialog. 4 separate export menu items are merged into a single "Export article..." menu item with format and content settings.
- **BREAKING:** Removed legacy Admin and Project settings panels from YouTrack menus, as the app no longer requires backend configuration.
- **Under the hood:** Cleaned up unused legacy backend code, removed obsolete permission checks, and optimized the app's build footprint for a smaller, cleaner release.

## v1.2.2

- Performance: export now runs entirely in the browser with no server requests
- Fix: hyperlinks in XLSX files are now clickable in Excel
- **BREAKING (admins migrating from v1.0.x):** configurable settings removed — file prefix (`export`), date suffix, and notification mode are no longer configurable per-project

## v1.0.13

- Security: added safe url guard for XLSX hyperlinks (both single-cell and multi-run)
- Security: added safe url guard for DOCX table hyperlinks
- Refactoring: dry refactoring
- Fix: corrected table heading detection — use line index instead of `indexOf` to avoid wrong heading for duplicate table rows

## v1.0.12

- Security: sanitize URL schemes in hyperlinks during Office export (block javascript:, file://, etc.)
- DOCX: blockquote styling with grey left border

## v1.0.11

- Renamed app display title to Adv.DocExporter
- Updated logging to be more centralized and context-aware
- Normalized app to comply with updated Marketplace guidelines

## v1.0.1

- Security: added READ_ARTICLE permission check on global /export endpoint

## v1.0.0

- First stable release
- Published to JetBrains Marketplace (Stable channel)
- Project-level settings: file name prefix, date suffix, notification mode
- EULA, PRIVACY, GETTING_STARTED for Marketplace listing
- Publish and sync scripts for Marketplace, GitLab, public GitHub
