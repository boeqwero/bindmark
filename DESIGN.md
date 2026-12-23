# PDFPaywallFree design

App screen for four paid-only PDF jobs. Not a marketing landing page.

Dial: ENERGY 1 / RHYTHM 2 / MOTION 2

## Read

Reading this as: a print-shop job ticket for people who hit a PDF paywall, in a utilitarian paper-and-ink language, dial ENERGY 1 / RHYTHM 2 / MOTION 2.

## Audience and use

Someone has a scanned PDF, a receipt photo, a fat PDF, or a PDF they need as Word. They pick one job, attach a file, wait, download. That is the whole product.

## Tone

Utilitarian. Job docket, not a SaaS dashboard. Warm paper light mode is the print-shop identity; dark mode is the same docket on a warm charcoal bench, not a blue-black tech theme.

## Material

Real: product name PDFPaywallFree; four jobs (searchable PDF, tables to Excel/CSV, compression, PDF to Word); 40 MB cap; 15 minute deletion; no long-term storage.

Pictures: one small functional upload glyph, one logo mark (a docket sheet with a folded corner and accent dot), and the live ticket (empty briefing, uploading, queued, running, ready, collected, cancelled, error).

## Absent

Testimonials, user counts, ratings, invented press quotes, custom domain until one is attached.

## Palette

Light (default): paper `#f3ead8`, raised paper `#faf5ea`, sunk paper `#eadfc9`, ink `#1a1612`, soft ink `#3b3328`, mute `#5a5348`, rule `#c9bda8`, strong rule `#8d7c62`, accent `#9e2f16`, ready `#1f4d32`, error `#8b1e10`, warning `#7a5312`.

Dark: paper `#171310`, raised paper `#211b16`, sunk paper `#120f0c`, ink `#f3ead8`, soft ink `#d7ccb8`, mute `#a99d8a`, rule `#3a3128`, strong rule `#7d6f5c`, accent `#e2683f` with dark accent ink `#1b0e08`, ready `#8fd3a8`, error `#ff9b86`, warning `#e7c27a`.

Accent is reserved for the primary run button, progress fill, active stage, and the logo dot. Ready green is for the download action and ready/collected stamps. Themes switch through `data-theme` on `html`, respect `prefers-color-scheme` before any stored choice, and persist the explicit choice in `localStorage` under `pdfpaywallfree-theme`.

## Type

Iowan Old Style / Palatino / Georgia for the wordmark, section titles, ticket status, stats, and stamps (document, not product-sans). System UI for controls and body. Mono for ticket number, file badge, and output filename. Body 16px. Scale 1.125. No tracked capitals, no eyebrow.

## Shell

Top mast with logo lockup and wordmark, a one-line lede, and a theme toggle. Main is one workbench: left docket (job picker, dropzone, contextual options, run), right ticket (sticky on desktop, below the form on mobile). Footer is a three-column colophon: brand and limits, Data and transparency links, Legal links. Footer links open the site information dialog in place. Favicon is an inline SVG data URI, served without an extra route.

## Interaction

- Four jobs stay native radios; arrow keys move between them. Selected row is ink-marked, not accent-marked.
- File input is a dropzone: click, keyboard, or drag-and-drop. Client-side checks mirror the server (type per job, 40 MB cap, empty file). Attached file shows name, size, type badge, Replace, and Remove.
- Options swap with the job: OCR language + force-OCR for OCR, language for tables, three described presets for compression, none for Word.
- Run button is disabled until a valid file is attached. `Ctrl/Cmd + Enter` runs. Upload progress is real (XHR upload events); queued/running use an indeterminate bar, elapsed timer, and four-stage rail (Upload, Queue, Press, Ready).
- Ticket states: empty briefing for the chosen job, uploading, queued, running, ready (stats, warning, download, discard), downloading, collected, cancelled, error (message, hint, try again, clear). Cancel calls `DELETE /api/jobs/{id}`. Download fetches the file, saves it, then confirms the server-side deletion.
- Limits (upload cap, TTL) are read from `/health` and fall back to 40 MB / 15 minutes.
- Theme toggle switches light/dark, updates its label for the next action, follows system changes when no choice is stored, and keeps theme icons decorative.
- Footer links are real anchors with `data-info-link`; with JavaScript they open a modal `<dialog>` showing that topic (one panel at a time), close on backdrop click, button, or Esc, restore focus, clear the HTML hash deep link on close, and let the page scroll normally when closed.
- Dialog content covers how data is handled, privacy, cookies (no cookies; theme stored locally; edge security), credits, editorial policy, About PacketReef, contact, terms, disclaimer, accessibility, acceptable use, and abuse reporting.

## Motion

`--dur-micro: 120ms` and `--dur-short: 180ms` on transform, opacity, and color. Progress uses `transform: scaleX` (determinate) or a sliding segment (indeterminate). Ticket states swap in place; the stamp lands at `scale(0.94) -> 1`; the dialog rises 6px. `prefers-reduced-motion: reduce` freezes movement, hover slides, and button presses, and shows a static progress bar.

## Reasons

- Paper and serif: the object is a PDF, not a cloud console.
- Dark mode keeps warm charcoal and cream instead of neutral gray, so the docket survives at night.
- Accent only on run, progress, active stage, and logo dot: that is the decision on the screen.
- Four jobs as radios, not identical cards: OCR is usually the hard one; the others are sibling presses.
- Ticket card with perforation notches and offset paper shadow: it is the one object that changes state, so it carries the product's identity.
- Footer information opens in a dialog rather than growing the workbench: the app stays one task, but every required policy is one click away.
