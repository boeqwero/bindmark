# PDFPaywallFree design

App screen for four paid-only PDF jobs. Not a marketing landing page.

Dial: ENERGY 1 / RHYTHM 1 / MOTION 1

## Read

Reading this as: a print-shop job ticket for people who hit a PDF paywall, in a utilitarian paper-and-ink language, dial ENERGY 1 / RHYTHM 1 / MOTION 1.

## Audience and use

Someone has a scanned PDF, a receipt photo, a fat PDF, or a PDF they need as Word. They pick one job, upload, wait, download. That is the whole product.

## Tone

Utilitarian. Job docket, not a SaaS dashboard. Light paper is the identity (print shop, not "dark looks tech"). No theme toggle.

## Material

Real: product name PDFPaywallFree; four jobs (searchable PDF, tables to Excel/CSV, compression, PDF to Word); 40 MB cap; 15 minute deletion; no long-term storage.

Pictures: none. The signature is the live ticket (empty, running, error, ready).

Absent: logo mark, testimonials, user counts, custom domain until one is attached.

## Palette

Paper `#f3ead8`, ink `#1a1612`, mute `#5a5348`, rule `#c9bda8`, accent `#9e2f16` on the primary job button and ready state only.

## Type

Iowan Old Style / Palatino / Georgia for the wordmark and page title (document, not product-sans). System UI for controls and status. Body 16px. Scale 1.125. No tracked capitals, no eyebrow.

## Shell

Top bar with wordmark. Main is one workbench: job pick, file, options, run, ticket. Footer is privacy and limits. No sidebar.

## Motion

`--dur-micro: 120ms` and `--dur-short: 180ms` on transform and opacity. Progress uses `transform: scaleX`. `prefers-reduced-motion: reduce` freezes it.

## Reasons

- Paper and serif: the object is a PDF, not a cloud console.
- Accent only on run/download: that is the decision on the screen.
- Four jobs as radios, not identical cards: OCR is usually the hard one; the others are sibling presses.
- Light only: a docket on newsprint. Dark would fight the identity.
