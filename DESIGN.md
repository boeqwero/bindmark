# PDFPaywallFree design

App screen for four paid-only PDF jobs. Not a marketing landing page.

Dial: ENERGY 1 / RHYTHM 2 / MOTION 2

## Read

Reading this as: a print-shop job ticket for people who hit a PDF paywall, in a utilitarian paper-and-ink language, dial ENERGY 1 / RHYTHM 2 / MOTION 2.

## Audience and use

Someone has a scanned PDF, a receipt photo, a fat PDF, or a PDF they need as Word. They pick one job, attach a file, wait, download. That is the whole product.

## Tone

Utilitarian. Job docket, not a SaaS dashboard. Light paper is the identity (print shop, not "dark looks tech"). No theme toggle.

## Material

Real: product name PDFPaywallFree; four jobs (searchable PDF, tables to Excel/CSV, compression, PDF to Word); 40 MB cap; 15 minute deletion; no long-term storage.

Pictures: none beyond one small functional upload glyph. The signature is the live ticket (empty briefing, uploading, queued, running, ready, collected, cancelled, error).

## Absent

Logo mark, testimonials, user counts, custom domain until one is attached.

## Palette

Paper `#f3ead8`, raised paper `#faf5ea`, sunk paper `#eadfc9`, ink `#1a1612`, soft ink `#3b3328`, mute `#5a5348`, rule `#c9bda8`, strong rule `#8d7c62`, accent `#9e2f16` on the primary job button, progress fill, and active stage only, ready green `#1f4d32` on the download action and ready/collected stamp, error `#8b1e10`, warning `#7a5312`.

## Type

Iowan Old Style / Palatino / Georgia for the wordmark, section titles, ticket status, stats, and stamps (document, not product-sans). System UI for controls and body. Mono for ticket number, file badge, and output filename. Body 16px. Scale 1.125. No tracked capitals, no eyebrow.

## Shell

Top bar with wordmark and one-line lede. Main is one workbench: left docket (job picker, dropzone, contextual options, run), right ticket (sticky on desktop, below the form on mobile). Footer is privacy and limits. No sidebar.

## Interaction

- Four jobs stay native radios; arrow keys move between them. Selected row is ink-marked, not accent-marked.
- File input is a dropzone: click, keyboard, or drag-and-drop. Client-side checks mirror the server (type per job, 40 MB cap, empty file). Attached file shows name, size, type badge, Replace, and Remove.
- Options swap with the job: OCR language + force-OCR for OCR, language for tables, three described presets for compression, none for Word.
- Run button is disabled until a valid file is attached. `Ctrl/Cmd + Enter` runs. Upload progress is real (XHR upload events); queued/running use an indeterminate bar, elapsed timer, and four-stage rail (Upload, Queue, Press, Ready).
- Ticket states: empty briefing for the chosen job, uploading, queued, running, ready (stats, warning, download, discard), downloading, collected, cancelled, error (message, hint, try again, clear). Cancel calls `DELETE /api/jobs/{id}`. Download fetches the file, saves it, then confirms the server-side deletion.
- Limits (upload cap, TTL) are read from `/health` and fall back to 40 MB / 15 minutes.

## Motion

`--dur-micro: 120ms` and `--dur-short: 180ms` on transform, opacity, and color. Progress uses `transform: scaleX` (determinate) or a sliding segment (indeterminate). Ticket states swap in place; the stamp lands at `scale(0.94) -> 1`. `prefers-reduced-motion: reduce` freezes movement and shows a static progress bar.

## Reasons

- Paper and serif: the object is a PDF, not a cloud console.
- Accent only on run, progress, and active stage: that is the decision on the screen.
- Four jobs as radios, not identical cards: OCR is usually the hard one; the others are sibling presses.
- Ticket card with perforation notches and offset paper shadow: it is the one object that changes state, so it carries the product's identity.
- Light only: a docket on newsprint. Dark would fight the identity.
