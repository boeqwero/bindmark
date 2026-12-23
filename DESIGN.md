# Bindmark design

Swiss studio workbench: catalog of real tools, then a three-zone workspace. Not a purple SaaS landing.

Dial: ENERGY 1 / RHYTHM 2 / MOTION 2

## Read

Reading this as: a print-shop job ticket for people who hit a PDF paywall, in a utilitarian paper-and-ink language, dial ENERGY 1 / RHYTHM 2 / MOTION 2.

## Audience and use

Someone has a scanned PDF, a receipt photo, a fat PDF, pages to merge, or a PDF they need as Word. They pick one job, attach a file, wait, download. Desk jobs stay in the tab. Press jobs go to the host and are deleted.

## Tone

Utilitarian. Job docket, not a SaaS dashboard. Warm paper light mode is the print-shop identity; dark mode is the same docket on a warm charcoal bench, not a blue-black tech theme.

## Material

Real: product name Bindmark; GitHub and Worker names stay pdf-paywall-free; desk jobs (merge, split/extract, rotate/reorder/delete, reverse, crop, compare, watermark/numbers/Bates, images to PDF); press jobs (searchable PDF, tables to Excel/CSV, compression, PDF to Word, PDF to images, extract images, PDF to text, repair, PDF/A, grayscale, open with password, protect, flatten); 40 MB cap; 15 minute deletion on the press; no long-term storage.

Pictures: one small functional upload glyph, one logo mark (a docket sheet with a folded corner and accent dot), and the live ticket (empty briefing, uploading, queued, running, ready, collected, cancelled, error).

## Absent

Testimonials, user counts, ratings, invented press quotes, custom domain until one is attached.

## Palette

Light (default): paper `#f3ead8`, raised paper `#faf5ea`, sunk paper `#eadfc9`, ink `#1a1612`, soft ink `#3b3328`, mute `#5a5348`, rule `#c9bda8`, strong rule `#8d7c62`, accent `#9e2f16`, tide `#1f5c57`, ready `#1f4d32`, error `#8b1e10`, warning `#7a5312`.

Dark: paper `#171310`, raised paper `#211b16`, sunk paper `#120f0c`, ink `#f3ead8`, soft ink `#d7ccb8`, mute `#a99d8a`, rule `#3a3128`, strong rule `#7d6f5c`, accent `#e2683f` with dark accent ink `#1b0e08`, tide `#6fb8b0` with dark tide ink `#0e1c1b`, ready `#8fd3a8`, error `#ff9b86`, warning `#e7c27a`.

Accent (rust) is reserved for the hosted press: run button, progress fill, active stage, and the logo dot. Tide (teal) marks on-device jobs: selected desk row, desk run button, desk ticket rule. Ready green is for the download action and ready/collected stamps. Themes switch through `data-theme` on `html`, respect `prefers-color-scheme` before any stored choice, and persist the explicit choice in `localStorage` under `bindmark-theme` (migrated from `pdfpaywallfree-theme`).

## Type

Iowan Old Style / Palatino / Georgia for the wordmark, section titles, ticket status, stats, and stamps (document, not product-sans). System UI for controls and body. Mono for ticket number, file badge, and output filename. Body 16px. Scale 1.125. No tracked capitals, no eyebrow.

## Shell

Top mast with logo lockup and wordmark, a one-line lede, and a theme toggle. Main is one workbench: left docket (tool switcher in two groups, dropzone, contextual options, run, recent list), right ticket (sticky on desktop, below the form on mobile). Footer is a three-column colophon: brand and limits, Data and transparency links, Legal links. Footer links open the site information dialog in place. Favicon is an inline SVG data URI, served without an extra route.

## Interaction

- Station tabs (All / Bindery / Convert / Finish / Vault / Press) filter the chip grid. Jobs stay native radios in two compact groups (On this device / On the press). Names sit on a dense chip grid; the selected job's one-line caption sits under the grid (tide rule for desk, rust for press). Arrow keys move within a group. Selected press chip is ink-marked; selected desk chip is tide-marked. A stitch mark on the left of the docket is the bindery cue, not a logo restyle.
- File input is a dropzone: click, keyboard, or drag-and-drop. Merge and images-to-PDF take more than one file. Client-side checks mirror the server for press jobs (type per job, 40 MB cap, empty file). One file shows a card with name, size, type badge, Replace, and Remove. Two or more files become a numbered list with Up, Down, and Remove so merge order is visible. Desk PDFs under 12 MB also show a page count once pdf-lib has loaded.
- Options swap with the job. OCR and tables show an accuracy disclaimer. Open-with-password takes a password that is not stored in localStorage. Watermark has CONFIDENTIAL / DRAFT / COPY chips that fill the text field. Rotate is four radio presets, not a hidden select.
- Run button is disabled until a valid file is attached. Desk jobs use the tide fill; press jobs use rust. `Ctrl/Cmd + Enter` runs. Desk jobs run via vendored pdf-lib in this tab. Press uploads use real XHR progress; queued/running use an indeterminate bar, elapsed timer, and a stage rail (Upload, Queue, Press, Ready on the press; Attach, Desk, Ready on the device).
- Ticket states: empty briefing for the chosen job, uploading, queued, running, ready (stats, warning, download, discard), downloading, collected, cancelled, error (message, hint, try again, clear). Cancel calls `DELETE /api/jobs/{id}` for press jobs. Download fetches the file, saves it, then confirms the server-side deletion. Desk downloads save a blob that never left the tab.
- Recent job kinds (not files, not passwords) live in `localStorage` under `bindmark-history`.
- Limits (upload cap, TTL) are read from `/health` and fall back to 40 MB / 15 minutes.
- Theme toggle switches light/dark, updates its label for the next action, follows system changes when no choice is stored, and keeps theme icons decorative.
- Footer links are real anchors with `data-info-link`; with JavaScript they open a modal `<dialog>` showing that topic (one panel at a time), close on backdrop click, button, or Esc, restore focus, clear the HTML hash deep link on close, and let the page scroll normally when closed.
- Dialog content covers how data is handled, privacy, cookies (no cookies; theme and recent list stored locally; edge security), credits, editorial policy, About PacketReef, contact, terms, disclaimer, accessibility, acceptable use, and abuse reporting.

## Motion

`--dur-micro: 120ms` and `--dur-short: 180ms` on transform, opacity, and color. Progress uses `transform: scaleX` (determinate) or a sliding segment (indeterminate). Ticket states swap in place; the stamp lands at `scale(0.94) -> 1`; the dialog rises 6px. `prefers-reduced-motion: reduce` freezes movement, hover slides, and button presses, and shows a static progress bar.

## Reasons

- Paper and serif: the object is a PDF, not a cloud console.
- Dark mode keeps warm charcoal and cream instead of neutral gray, so the docket survives at night.
- Rust on the press run, progress, and logo dot: that is the hosted decision. Tide on desk jobs: they never leave the tab, so they get a different ink.
- Compact radio chips instead of twelve stacked cards: the names have to fit on one screen with the ticket. The caption under the grid is the selected job, so the long copy is not repeated twelve times.
- Ticket card with perforation notches and offset paper shadow: it is the one object that changes state, so it carries the product's identity.
- Footer information opens in a dialog rather than growing the workbench: the app stays one task, but every required policy is one click away.
