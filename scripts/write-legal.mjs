import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "apps", "web");
const origin = "https://pdf-paywall-free.bytebridge.workers.dev";

function escape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

const pages = [
  {
    slug: "how-we-handle-your-data",
    title: "How we handle your data | Bindmark",
    h1: "How we handle your data",
    description: "Desk PDF jobs stay in this tab. Press files are deleted after download or within 15 minutes. No account, no archive.",
    body: [
      "Merge, split, rotate, watermark, and images-to-PDF run in this browser. Those files are not sent to the job host.",
      "When you run a press job, the file is sent to this site’s job host and used only to perform the job you asked for. It is deleted after the download finishes or when the temporary retention window ends (15 minutes by default, shown on the ticket).",
      "The job record holds the file name, job type, chosen options, file sizes, timestamps, and the request address used for rate limiting. It is kept only as long as the job. PDF passwords are written to a mode-0600 file next to that job and are not stored in Redis.",
      "No account is needed. There is no archive and no copy kept after deletion. Recent job kinds on this page live in your browser’s local storage only. The public page is served through a Cloudflare Worker, which forwards uploads, status checks, and downloads to the job host.",
    ],
  },
  {
    slug: "privacy",
    title: "Privacy policy | Bindmark",
    h1: "Privacy policy",
    description: "Bindmark processes press uploads only to run the job you asked for. Files are deleted after download or within 15 minutes. No account.",
    body: [
      "Bindmark processes the file you upload for a press job, its filename, the options for the job, and your network address to run the job and enforce rate limits. Files are deleted after download or within 15 minutes by default.",
      "The service is hosted behind Cloudflare Workers and an origin job host. Those providers may process request metadata such as IP address and user agent to deliver and protect the service.",
      "No account or profile is created. Do not upload material you are not allowed to process or secrets you cannot risk exposing in transit. This page describes this release and is not legal advice.",
    ],
  },
  {
    slug: "cookies",
    title: "Cookie policy | Bindmark",
    h1: "Cookie policy",
    description: "Bindmark does not set cookies. Theme and recent job kinds stay in local storage on this device.",
    body: [
      "Bindmark does not set cookies.",
      "Your theme choice (light or dark) is stored in your browser’s local storage under bindmark-theme so the page opens in the same theme next time. Recent job kinds are stored under bindmark-history. Both stay on your device and are not sent to the server. Clear site data in your browser to remove them.",
      "Cloudflare’s edge may process security-related cookies or headers as part of protecting the site. Those are controlled by Cloudflare, not this workbench.",
    ],
  },
  {
    slug: "credits",
    title: "Credits | Bindmark",
    h1: "Credits",
    description: "Bindmark is written by Philimon Qwero under the MIT license. Press jobs use open-source PDF tools.",
    body: [
      "Bindmark is written and published by Philimon Qwero, under the MIT license.",
      "Press jobs run on open-source tools: OCRmyPDF and Tesseract for searchable PDFs; Docling, pandas, and openpyxl for table extraction; Ghostscript for compression, PDF/A, and grayscale; pdf2docx for Word output; qpdf for repair, protect, open-with-password, and flatten; Poppler for page images, embedded images, and text; LibreOffice for Office and HTML to PDF; pypdf and Pillow for PDF and image handling; FastAPI and Redis Queue for the API and queue. On-device jobs use pdf-lib in this tab.",
      "The public edge runs on Cloudflare Workers.",
    ],
  },
  {
    slug: "editorial-policy",
    title: "Editorial policy | Bindmark",
    h1: "Editorial policy",
    description: "Bindmark describes the jobs that actually run. Limits come from the server. No invented testimonials or user counts.",
    body: [
      "Pages on this site describe what the workbench actually does: the jobs on this page, their file limits, and when files are deleted. Limits shown on the page are read from the server at load when available.",
      "When a job cannot produce a good result, the ticket says so instead of hiding it, for example the warning when a scanned PDF is converted to Word, and the accuracy notes on OCR and table jobs.",
      "No testimonials, user counts, ratings, or press quotes are invented.",
    ],
  },
  {
    slug: "about-packetreef",
    title: "About PacketReef | Bindmark",
    h1: "About PacketReef",
    description: "PacketReef is a companion networking toolbox by Philimon Qwero, the publisher of Bindmark.",
    body: [
      "PacketReef is a companion networking toolbox by the same publisher, Philimon Qwero, for everyday work such as subnet math, DNS lookups, and small decoders.",
      "Bindmark stays focused on PDF jobs with temporary storage. PacketReef is at packetreef-edge.bytebridge.workers.dev.",
    ],
    extra: `<p>Open PacketReef: <a href="https://packetreef-edge.bytebridge.workers.dev/" rel="noopener noreferrer">packetreef-edge.bytebridge.workers.dev</a>.</p>`,
  },
  {
    slug: "contact",
    title: "Contact | Bindmark",
    h1: "Contact",
    description: "Report bugs, questions, or takedown requests for Bindmark on GitHub. Do not attach sensitive files to a public issue.",
    body: [
      "For bug reports, questions, or takedown requests, open an issue in the GitHub repository. Do not include sensitive files or personal data in a public issue.",
    ],
    extra: `<p><a href="https://github.com/boeqwero/pdf-paywall-free/issues" rel="noopener noreferrer">github.com/boeqwero/pdf-paywall-free/issues</a></p>`,
  },
  {
    slug: "terms",
    title: "Terms of use | Bindmark",
    h1: "Terms of use",
    description: "Bindmark is provided as-is. You must have the right to process the files you run. Press jobs are temporary.",
    body: [
      "Bindmark is provided as-is, without warranties of availability, accuracy, or fitness for a particular purpose.",
      "You keep responsibility for the files you process and must have the right to process them. Do not use the service for unlawful content, malware, or activity that disrupts other users.",
      "Press jobs are rate-limited and temporary; files are deleted on download or after the retention window. By using the site you accept these terms. This is not legal advice.",
    ],
  },
  {
    slug: "disclaimer",
    title: "Disclaimer | Bindmark",
    h1: "Disclaimer",
    description: "OCR, tables, compression, and conversion can misread or drop data. Check the output. This is not legal advice.",
    body: [
      "OCR, table extraction, compression, and PDF-to-Word conversion can lose formatting, misread text, or drop data. Check the output before relying on it. On-device stamps use a standard font and will not match a typeset original.",
      "Nothing on this site is legal, financial, or professional advice. The service may be unavailable during maintenance or upstream outages.",
    ],
  },
  {
    slug: "accessibility",
    title: "Accessibility | Bindmark",
    h1: "Accessibility",
    description: "Bindmark uses semantic HTML, keyboard navigation, focus rings, and reduced-motion support. Report barriers on GitHub.",
    body: [
      "The workbench uses semantic HTML, labeled controls, keyboard navigation, visible focus rings, live status announcements, and a layout that reflows on small screens.",
      "Motion is limited and honors prefers-reduced-motion. Light and dark themes are both supported.",
      "If you hit a barrier, open a GitHub issue and say what blocked you.",
    ],
    extra: `<p><a href="https://github.com/boeqwero/pdf-paywall-free/issues" rel="noopener noreferrer">github.com/boeqwero/pdf-paywall-free/issues</a></p>`,
  },
  {
    slug: "acceptable-use",
    title: "Acceptable use | Bindmark",
    h1: "Acceptable use",
    description: "Process only files you may handle. Do not upload malware, other people’s private data, or try to bypass rate limits.",
    body: [
      "Process only files you own or have permission to process.",
      "Do not upload malware, illegal material, or other people’s private data without permission.",
      "Do not try to bypass rate limits, probe the host, overload the queue, or automate uploads beyond normal personal use.",
      "Press files are temporary and may be deleted at any time after download or at the end of the retention window.",
    ],
  },
  {
    slug: "report-abuse",
    title: "Report abuse | Bindmark",
    h1: "Report abuse",
    description: "Report abuse, illegal content, or a security problem on GitHub. Do not post uploaded files in a public issue.",
    body: [
      "To report abuse, illegal content, or a security problem, open a GitHub issue with enough detail to investigate.",
      "Do not post uploaded files, personal data, or exploit details publicly in a report; say that you need a private channel first. Press jobs are short-lived and files are deleted on download or within 15 minutes by default.",
    ],
    extra: `<p><a href="https://github.com/boeqwero/pdf-paywall-free/issues" rel="noopener noreferrer">github.com/boeqwero/pdf-paywall-free/issues</a></p>`,
  },
];

const footer = `    <footer class="colophon colophon-site">
      <p class="colophon-mark">Bindmark · Philimon Qwero</p>
      <div class="footer-cols">
        <nav aria-labelledby="footer-tools">
          <h2 id="footer-tools">Tools</h2>
          <ul>
            <li><a href="/merge-pdf">Merge PDFs</a></li>
            <li><a href="/split-pdf">Split PDF</a></li>
            <li><a href="/ocr-searchable-pdf">OCR PDF</a></li>
            <li><a href="/compress-pdf">Compress PDF</a></li>
            <li><a href="/pdf-to-word">PDF to Word</a></li>
            <li><a href="/">All tools</a></li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-guides">
          <h2 id="footer-guides">Guides</h2>
          <ul>
            <li><a href="/guides/">All guides</a></li>
            <li><a href="/guides/how-desk-and-press-jobs-work/">Desk jobs and press jobs</a></li>
            <li><a href="/guides/how-to-merge-pdf/">How to merge PDFs</a></li>
            <li><a href="/guides/how-to-ocr-searchable-pdf/">How to OCR a scan</a></li>
            <li><a href="/guides/how-to-compress-pdf/">How to compress a PDF</a></li>
            <li><a href="/guides/how-to-pdf-to-word/">How to convert PDF to Word</a></li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-data">
          <h2 id="footer-data">Data and transparency</h2>
          <ul>
            <li><a href="/how-we-handle-your-data/">How we handle your data</a></li>
            <li><a href="/privacy/">Privacy policy</a></li>
            <li><a href="/cookies/">Cookie policy</a></li>
            <li><a href="/credits/">Credits</a></li>
            <li><a href="/editorial-policy/">Editorial policy</a></li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-legal">
          <h2 id="footer-legal">Legal</h2>
          <ul>
            <li><a href="/about-packetreef/">About PacketReef</a></li>
            <li><a href="/contact/">Contact</a></li>
            <li><a href="/terms/">Terms of use</a></li>
            <li><a href="/disclaimer/">Disclaimer</a></li>
            <li><a href="/accessibility/">Accessibility</a></li>
            <li><a href="/acceptable-use/">Acceptable use</a></li>
            <li><a href="/report-abuse/">Report abuse</a></li>
          </ul>
        </nav>
      </div>
    </footer>`;

const logo = `<svg class="mark-logo" viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false">
              <rect class="logo-tile" width="32" height="32" rx="7" fill="#1a1612" />
              <path class="logo-sheet" d="M9 6h9l5 5v14a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z" fill="#f3ead8" />
              <path class="logo-stroke" d="M18 6v5h5" fill="none" stroke="#1a1612" stroke-width="1.6" stroke-linejoin="round" />
              <path class="logo-stroke" d="M12 16h8M12 19.5h8M12 23h4.5" fill="none" stroke="#1a1612" stroke-width="1.7" stroke-linecap="round" />
              <circle class="logo-dot" cx="23" cy="23" r="2.2" fill="#9e2f16" />
            </svg>`;

function pageHtml(page) {
  const path = page.path || `/${page.slug}/`;
  const url = `${origin}${path}`;
  const crumb = page.crumb || `      <p class="crumb"><a href="/">Home</a></p>`;
  const paras = (page.body || []).map((text) => `          <p>${escape(text)}</p>`).join("\n");
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="color-scheme" content="light dark" />
    <title>${page.title}</title>
    <meta name="description" content="${page.description}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:title" content="${page.title}" />
    <meta property="og:description" content="${page.description}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="/og.svg" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,PHN2ZyB4bWxucz0naHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmcnIHZpZXdCb3g9JzAgMCAzMiAzMic+PHJlY3Qgd2lkdGg9JzMyJyBoZWlnaHQ9JzMyJyByeD0nNycgZmlsbD0nIzFhMTYxMicvPjxwYXRoIGQ9J005IDZoOWw1IDV2MTRhMSAxIDAgMCAxLTEgMUg5YTEgMSAwIDAgMS0xLTFWN2ExIDEgMCAwIDEgMS0xWicgZmlsbD0nI2YzZWFkOCcvPjxwYXRoIGQ9J00xOCA2djVoNScgZmlsbD0nbm9uZScgc3Ryb2tlPScjMWExNjEyJyBzdHJva2Utd2lkdGg9JzEuNicgc3Ryb2tlLWxpbmVqb2luPSdyb3VuZCcvPjxwYXRoIGQ9J00xMiAxNmg4TTEyIDE5LjVoOE0xMiAyM2g0LjUnIHN0cm9rZT0nIzFhMTYxMicgc3Ryb2tlLXdpZHRoPScxLjcnIHN0cm9rZS1saW5lY2FwPSdyb3VuZCcvPjxjaXJjbGUgY3g9JzIzJyBjeT0nMjMnIHI9JzIuMicgZmlsbD0nIzllMmYxNicvPjwvc3ZnPg==" />
    <link rel="stylesheet" href="/styles.css" />
    <script>
      (function () {
        try {
          var t = localStorage.getItem("bindmark-theme") || localStorage.getItem("pdfpaywallfree-theme");
          if (t === "light" || t === "dark") document.documentElement.dataset.theme = t;
          else if (window.matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.dataset.theme = "dark";
        } catch (e) {}
      })();
    </script>
  </head>
  <body>
    <a class="skip" href="#content">Skip to content</a>
    <div class="topbar">
      <header class="mast site-header">
        <p class="mark">
          <a class="mark-lockup brand" href="/">
            ${logo}
            <span class="mark-text">Bindmark</span>
          </a>
        </p>
      </header>
    </div>
    <main id="content" class="legal-page">
${crumb}
      <h1>${escape(page.h1)}</h1>
${paras}
      ${page.html || page.extra || ""}
    </main>
${footer}
  </body>
</html>
`;
}

const tools = [
  { slug: "merge-pdf", name: "Merge PDFs", privacy: "device", attach: "two or more PDFs", result: "one PDF in the order you attached", extra: "Drag the file list to change order, or sort A–Z." },
  { slug: "split-pdf", name: "Split PDF", privacy: "device", attach: "one PDF", result: "a smaller PDF or a zip of parts", extra: "Use a page range, every N pages, or one file per page." },
  { slug: "remove-pdf-pages", name: "Remove pages", privacy: "device", attach: "one PDF", result: "the same PDF without the pages you drop", extra: "Click page thumbnails to mark pages for deletion." },
  { slug: "extract-pdf-pages", name: "Extract pages", privacy: "device", attach: "one PDF", result: "only the pages you keep", extra: "Leave the range blank to keep every page." },
  { slug: "organize-pdf", name: "Organize PDF", privacy: "device", attach: "one PDF", result: "a reordered, rotated, or trimmed PDF", extra: "Reorder with page numbers, rotate, or delete in one pass." },
  { slug: "scan-to-pdf", name: "Scan to PDF", privacy: "device", attach: "one or more photos", result: "a PDF, one page per image", extra: "Use the camera when choosing a file. There is no auto-crop." },
  { slug: "reverse-pdf-pages", name: "Reverse pages", privacy: "device", attach: "one PDF", result: "the same file with last page first", extra: "Nothing else is changed." },
  { slug: "compress-pdf", name: "Compress PDF", privacy: "press", attach: "one PDF", result: "a smaller PDF, no watermark", extra: "Email is 72 dpi, balanced is 150 dpi, print is 300 dpi." },
  { slug: "repair-pdf", name: "Repair PDF", privacy: "press", attach: "one PDF", result: "a rewritten PDF if objects can be recovered", extra: "Check the pages after. Repair is not a guarantee." },
  { slug: "ocr-searchable-pdf", name: "OCR PDF", privacy: "press", attach: "a scanned PDF or a photo", result: "a PDF with a selectable text layer", extra: "Tesseract can misread names and numbers. Check the text layer." },
  { slug: "grayscale-pdf", name: "Grayscale PDF", privacy: "press", attach: "one PDF", result: "a gray PDF", extra: "Color is stripped with Ghostscript." },
  { slug: "jpg-to-pdf", name: "JPG to PDF", privacy: "device", attach: "JPEG, PNG, or WebP files", result: "one PDF, one page per image", extra: "Choose page size and margins before you run." },
  { slug: "word-to-pdf", name: "Word to PDF", privacy: "press", attach: "a DOC or DOCX file", result: "a PDF from LibreOffice", extra: "Fonts and complex layout can shift." },
  { slug: "powerpoint-to-pdf", name: "PowerPoint to PDF", privacy: "press", attach: "a PPT or PPTX file", result: "a PDF of the deck", extra: "Converted with LibreOffice." },
  { slug: "excel-to-pdf", name: "Excel to PDF", privacy: "press", attach: "an XLS or XLSX file", result: "a PDF of the sheet", extra: "Converted with LibreOffice." },
  { slug: "html-to-pdf", name: "HTML to PDF", privacy: "press", attach: "an .html file saved on this device", result: "a PDF of that file", extra: "Public URLs are not fetched." },
  { slug: "pdf-to-jpg", name: "PDF to JPG", privacy: "press", attach: "one PDF", result: "a zip of PNG or JPEG pages", extra: "150 dpi is the cap. 200 page cap." },
  { slug: "pdf-to-word", name: "PDF to Word", privacy: "press", attach: "one PDF", result: "a .docx file", extra: "Scans should be made searchable first. Layout can drop." },
  { slug: "pdf-to-powerpoint", name: "PDF to PowerPoint", privacy: "press", attach: "one PDF", result: "a .pptx of page images", extra: "Text on slides is not editable." },
  { slug: "pdf-to-excel-tables", name: "PDF to Excel", privacy: "press", attach: "a PDF or a photo of a table", result: "a zip with Excel and CSV", extra: "Docling can miss cells on messy scans. Check the sheet." },
  { slug: "pdf-to-pdfa", name: "PDF to PDF/A", privacy: "press", attach: "one PDF", result: "a PDF/A-2b copy", extra: "This is not a certified archive deposit." },
  { slug: "extract-pdf-images", name: "Extract images", privacy: "press", attach: "one PDF", result: "a zip of embedded pictures", extra: "Vector-only pages yield nothing. This is not a photo of each page." },
  { slug: "pdf-to-text", name: "PDF to text", privacy: "press", attach: "one PDF", result: "document.txt and document.md in a zip", extra: "Scans need OCR first." },
  { slug: "rotate-pdf", name: "Rotate PDF", privacy: "device", attach: "one PDF", result: "the same PDF with pages turned", extra: "90°, 180°, or 270°, on all pages or a range." },
  { slug: "add-page-numbers", name: "Page numbers", privacy: "device", attach: "one PDF", result: "a PDF with numbers on each page", extra: "Set the format and the foot position." },
  { slug: "add-watermark", name: "Watermark", privacy: "device", attach: "one PDF", result: "a PDF with stamp text", extra: "Angle and opacity are live in the preview." },
  { slug: "crop-pdf", name: "Crop PDF", privacy: "device", attach: "one PDF", result: "tighter crop boxes on every page", extra: "The same margin is trimmed on all sides." },
  { slug: "add-text-to-pdf", name: "Add text", privacy: "device", attach: "one PDF", result: "new type on the first page", extra: "This does not rewrite existing PDF text." },
  { slug: "bates-numbering", name: "Bates numbering", privacy: "device", attach: "one PDF", result: "serial marks on each page", extra: "Set a prefix and a start number." },
  { slug: "add-pdf-form-fields", name: "Add form fields", privacy: "device", attach: "one PDF", result: "a text field on each page", extra: "This does not fill an existing form." },
  { slug: "unlock-pdf", name: "Unlock PDF", privacy: "press", attach: "one encrypted PDF", result: "an unlocked PDF if the password is correct", extra: "Bindmark does not guess or crack passwords." },
  { slug: "protect-pdf", name: "Protect PDF", privacy: "press", attach: "one PDF", result: "an encrypted PDF", extra: "You must set a password. Bindmark does not keep it." },
  { slug: "redact-pdf", name: "Redact PDF", privacy: "device", attach: "one PDF", result: "black covers on the pages you choose", extra: "This is not a forensic wipe of the original stream." },
  { slug: "compare-pdf", name: "Compare PDFs", privacy: "device", attach: "two PDFs", result: "a one-page ticket of counts and page boxes", extra: "This is not a pixel or text diff." },
  { slug: "sign-pdf", name: "Sign PDF", privacy: "device", attach: "one PDF", result: "your mark on the last page or every page", extra: "Draw or type a mark. This is not a certificate signature." },
  { slug: "flatten-pdf", name: "Flatten PDF", privacy: "press", attach: "one PDF", result: "comments and fields baked into the page", extra: "Use this when marks must print as ink." },
];

function guideHtml(tool) {
  const desk = tool.privacy === "device";
  const where = desk
    ? "This job runs in this browser tab. The file is not uploaded."
    : "This job runs on the press. The file is deleted after download or within 15 minutes.";
  const steps = [
    `Open <a href="/${tool.slug}">${escape(tool.name)}</a>.`,
    `Attach ${escape(tool.attach)}. The cap is 40 MB.`,
    tool.extra ? escape(tool.extra) : "Set any options the ticket shows.",
    "Press the run button, or use Ctrl or ⌘ + Enter.",
    desk
      ? `Download ${escape(tool.result)}. It never left this tab.`
      : `Download ${escape(tool.result)}. Then the press copy is deleted.`,
  ];
  const list = steps.map((step) => `            <li>${step}</li>`).join("\n");
  return `          <p>${escape(where)}</p>
          <h2>Steps</h2>
          <ol>
${list}
          </ol>
          <h2>Limits</h2>
          <p>40 MB cap. No account. ${desk ? "Nothing is stored on Bindmark." : "No archive. Rate limits apply on the press."}</p>
          <p><a href="/${tool.slug}">Run ${escape(tool.name)}</a></p>`;
}

for (const page of pages) {
  const dir = join(root, page.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), pageHtml(page));
  console.log(page.slug);
}

const overview = {
  slug: "how-desk-and-press-jobs-work",
  path: "/guides/how-desk-and-press-jobs-work/",
  title: "Desk jobs and press jobs | Bindmark",
  h1: "Desk jobs and press jobs",
  description: "Desk PDF jobs stay in this tab. Press jobs upload to the host and are deleted after download or within 15 minutes.",
  crumb: `      <p class="crumb"><a href="/">Home</a> / <a href="/guides/">Guides</a></p>`,
  body: [
    "Bindmark has two benches. Desk jobs (merge, split, crop, watermark, images to PDF, and the other Local tools) run in this browser. The file is not sent to the job host.",
    "Press jobs (OCR, compress, Word, Excel, repair, protect, and the other Press tools) upload the file. It is used only for that job, then deleted after download or within 15 minutes.",
    "The ticket on the right says which bench you are on. Local badges stay in the tab. Press badges leave, then they are deleted.",
  ],
};

const guideIndexItems = [
  `<li><a href="/guides/how-desk-and-press-jobs-work/"><strong>Desk jobs and press jobs</strong></a><span>Where a file goes, and when it is deleted.</span></li>`,
  ...tools.map(
    (tool) =>
      `<li><a href="/guides/how-to-${tool.slug}/"><strong>How to ${escape(tool.name)}</strong></a><span>${tool.privacy === "device" ? "Runs in this tab." : "Runs on the press."}</span></li>`,
  ),
];

const guideIndex = {
  slug: "guides",
  path: "/guides/",
  title: "Guides | Bindmark",
  h1: "Guides",
  description: "How to use Bindmark PDF tools. Desk jobs stay in the tab. Press jobs are deleted after download.",
  html: `          <p>Each guide matches a tool that actually runs. Desk jobs never leave this tab. Press jobs are deleted after download or within 15 minutes.</p>
          <ul class="guide-index">
            ${guideIndexItems.join("\n            ")}
          </ul>`,
};

mkdirSync(join(root, "guides"), { recursive: true });
writeFileSync(join(root, "guides", "index.html"), pageHtml(guideIndex));
mkdirSync(join(root, "guides", overview.slug), { recursive: true });
writeFileSync(join(root, "guides", overview.slug, "index.html"), pageHtml(overview));
console.log("guides", overview.slug);

for (const tool of tools) {
  const slug = `how-to-${tool.slug}`;
  const dir = join(root, "guides", slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, "index.html"),
    pageHtml({
      slug,
      path: `/guides/${slug}/`,
      title: `How to ${tool.name} | Bindmark`,
      h1: `How to ${tool.name}`,
      description: `Use Bindmark to ${tool.name.toLowerCase()}. ${tool.privacy === "device" ? "Runs in this tab. Nothing is uploaded." : "Runs on the press. Deleted after download."}`,
      crumb: `      <p class="crumb"><a href="/">Home</a> / <a href="/guides/">Guides</a></p>`,
      html: guideHtml(tool),
    }),
  );
  console.log("guide", slug);
}


