export type Privacy = "device" | "press";

export type ToolSeo = {
  kind: string;
  slug: string;
  name: string;
  h1: string;
  title: string;
  description: string;
  privacy: Privacy;
};

const LASTMOD = "2026-12-23";

function faqsFor(tool: ToolSeo): Array<{ q: string; a: string }> {
  const local = tool.privacy === "device";
  return [
    {
      q: "Is my PDF uploaded to a server?",
      a: local
        ? "No. This job runs in this browser tab. The file is not sent to Bindmark."
        : "Yes, to this press for this job only. The file is deleted after download or within 15 minutes. No account.",
    },
    {
      q: "What is the maximum file size?",
      a: "40 MB per job.",
    },
    {
      q: "Are files stored after conversion?",
      a: local
        ? "Nothing leaves this tab, so Bindmark never stores the file."
        : "No. Press files are deleted on download or within 15 minutes. Bindmark does not keep an archive.",
    },
  ];
}

export const TOOLS: ToolSeo[] = [
  { kind: "merge", slug: "merge-pdf", name: "Merge PDFs", h1: "Merge PDFs on this device", title: "Merge PDFs Online Free — Private | Bindmark", description: "Merge PDFs in your browser. Stack files in order, no account, nothing uploaded. Free, private, no paywall.", privacy: "device" },
  { kind: "split", slug: "split-pdf", name: "Split PDF", h1: "Split and extract PDF pages", title: "Split PDF Pages Online Free — Private | Bindmark", description: "Split a PDF or keep a page range in this tab. No upload, no account. Free and private.", privacy: "device" },
  { kind: "remove", slug: "remove-pdf-pages", name: "Remove pages", h1: "Remove PDF pages on this device", title: "Remove PDF Pages Online Free — Private | Bindmark", description: "Drop pages from a PDF in your browser. Nothing is uploaded. Free, no sign-up.", privacy: "device" },
  { kind: "extract", slug: "extract-pdf-pages", name: "Extract pages", h1: "Extract PDF pages on this device", title: "Extract PDF Pages Online Free — Private | Bindmark", description: "Keep selected PDF pages as a new file in this tab. No upload. Free and private.", privacy: "device" },
  { kind: "organize", slug: "organize-pdf", name: "Organize PDF", h1: "Organize, rotate, and reorder PDF pages", title: "Organize PDF Pages Online Free — Private | Bindmark", description: "Reorder, rotate, or drop PDF pages in your browser. Nothing is uploaded. Free, no account.", privacy: "device" },
  { kind: "scan", slug: "scan-to-pdf", name: "Scan to PDF", h1: "Scan photos to PDF on this device", title: "Scan to PDF Online Free — Private | Bindmark", description: "Turn camera pages or photos into a PDF in this tab. No upload. Free and private.", privacy: "device" },
  { kind: "reverse", slug: "reverse-pdf-pages", name: "Reverse pages", h1: "Reverse PDF page order on this device", title: "Reverse PDF Pages Online Free — Private | Bindmark", description: "Put the last PDF page first in your browser. Nothing is uploaded. Free, no sign-up.", privacy: "device" },
  { kind: "compress", slug: "compress-pdf", name: "Compress PDF", h1: "Compress PDF file size", title: "Compress PDF Online Free — Smart DPI | Bindmark", description: "Shrink a PDF on the press with email, balanced, or print DPI. Deleted after download. Free, no watermark.", privacy: "press" },
  { kind: "repair", slug: "repair-pdf", name: "Repair PDF", h1: "Repair a damaged PDF", title: "Repair PDF Online Free — No Account | Bindmark", description: "Rebuild a damaged PDF on the press. The file is deleted after download or within 15 minutes. Free.", privacy: "press" },
  { kind: "ocr", slug: "ocr-searchable-pdf", name: "OCR PDF", h1: "OCR PDF — make scans searchable", title: "OCR PDF Online Free — Searchable Text | Bindmark", description: "OCR a scanned PDF for free. Tesseract writes a text layer. The file is deleted after download. No account.", privacy: "press" },
  { kind: "grayscale", slug: "grayscale-pdf", name: "Grayscale PDF", h1: "Convert a PDF to grayscale", title: "Grayscale PDF Online Free — No Account | Bindmark", description: "Strip color from a PDF on the press. Deleted after download or within 15 minutes. Free, no sign-up.", privacy: "press" },
  { kind: "img2pdf", slug: "jpg-to-pdf", name: "JPG to PDF", h1: "Convert JPG, PNG, or WebP to PDF", title: "JPG to PDF Online Free — Private | Bindmark", description: "Turn images into a PDF in this browser tab. Nothing is uploaded. Free, private, no account.", privacy: "device" },
  { kind: "word2pdf", slug: "word-to-pdf", name: "Word to PDF", h1: "Convert Word to PDF", title: "Word to PDF Online Free — No Account | Bindmark", description: "Convert DOC or DOCX to PDF on the press. Deleted after download or within 15 minutes. Free.", privacy: "press" },
  { kind: "ppt2pdf", slug: "powerpoint-to-pdf", name: "PowerPoint to PDF", h1: "Convert PowerPoint to PDF", title: "PowerPoint to PDF Online Free | Bindmark", description: "Convert PPT or PPTX to PDF on the press. The file is deleted after download. Free, no account.", privacy: "press" },
  { kind: "xls2pdf", slug: "excel-to-pdf", name: "Excel to PDF", h1: "Convert Excel to PDF", title: "Excel to PDF Online Free — No Account | Bindmark", description: "Convert XLS or XLSX to PDF on the press. Deleted after download or within 15 minutes. Free.", privacy: "press" },
  { kind: "html2pdf", slug: "html-to-pdf", name: "HTML to PDF", h1: "Convert a saved HTML file to PDF", title: "HTML to PDF Online Free — File Upload | Bindmark", description: "Convert an .html file you upload to PDF. Public URLs are not fetched. Deleted after download. Free.", privacy: "press" },
  { kind: "images", slug: "pdf-to-jpg", name: "PDF to JPG", h1: "Convert PDF pages to JPG or PNG", title: "PDF to JPG Online Free — No Account | Bindmark", description: "Export PDF pages as JPG or PNG. 150 dpi cap. The file is deleted after download. Free, no sign-up.", privacy: "press" },
  { kind: "docx", slug: "pdf-to-word", name: "PDF to Word", h1: "Convert PDF to Word (DOCX)", title: "PDF to Word Online Free — DOCX | Bindmark", description: "Convert a PDF to Word on the press. Deleted after download or within 15 minutes. Free, no account.", privacy: "press" },
  { kind: "pptx", slug: "pdf-to-powerpoint", name: "PDF to PowerPoint", h1: "Convert PDF to PowerPoint", title: "PDF to PowerPoint Online Free | Bindmark", description: "Turn PDF pages into a PowerPoint of images. Deleted after download. Free, no account.", privacy: "press" },
  { kind: "tables", slug: "pdf-to-excel-tables", name: "PDF to Excel", h1: "Extract PDF tables to Excel and CSV", title: "PDF to Excel Online Free — Tables to CSV | Bindmark", description: "Extract tables from a PDF to Excel and CSV. Deleted after download. Free OCR-class job, no account.", privacy: "press" },
  { kind: "pdfa", slug: "pdf-to-pdfa", name: "PDF to PDF/A", h1: "Convert PDF to PDF/A", title: "PDF to PDF/A Online Free — Archive Copy | Bindmark", description: "Make a PDF/A-2b copy with Ghostscript. Deleted after download or within 15 minutes. Free.", privacy: "press" },
  { kind: "extractimg", slug: "extract-pdf-images", name: "Extract images", h1: "Extract embedded images from a PDF", title: "Extract PDF Images Online Free | Bindmark", description: "Pull embedded pictures from a PDF. Not a photo of each page. Deleted after download. Free.", privacy: "press" },
  { kind: "text", slug: "pdf-to-text", name: "PDF to text", h1: "Extract text from a PDF", title: "PDF to Text Online Free — No Account | Bindmark", description: "Extract plain text and Markdown from a PDF. Deleted after download. Free, no sign-up.", privacy: "press" },
  { kind: "rotate", slug: "rotate-pdf", name: "Rotate PDF", h1: "Rotate PDF pages on this device", title: "Rotate PDF Online Free — Private | Bindmark", description: "Rotate PDF pages in your browser. Nothing is uploaded. Free, private, no account.", privacy: "device" },
  { kind: "numbers", slug: "add-page-numbers", name: "Page numbers", h1: "Add page numbers to a PDF", title: "Add PDF Page Numbers Online Free | Bindmark", description: "Number every PDF page in this tab. Nothing is uploaded. Free and private.", privacy: "device" },
  { kind: "watermark", slug: "add-watermark", name: "Watermark", h1: "Add a watermark to a PDF", title: "Add PDF Watermark Online Free — Private | Bindmark", description: "Stamp text on PDF pages in your browser. Nothing is uploaded. Free, no account.", privacy: "device" },
  { kind: "crop", slug: "crop-pdf", name: "Crop PDF", h1: "Crop PDF margins on this device", title: "Crop PDF Online Free — Private | Bindmark", description: "Trim the same margin from every PDF page in this tab. Nothing is uploaded. Free.", privacy: "device" },
  { kind: "annotate", slug: "add-text-to-pdf", name: "Add text", h1: "Add text to a PDF page", title: "Add Text to PDF Online Free — Private | Bindmark", description: "Add a line of type on the first page in this tab. It does not rewrite existing text. Free.", privacy: "device" },
  { kind: "bates", slug: "bates-numbering", name: "Bates numbering", h1: "Add Bates numbers to a PDF", title: "Bates Numbering PDF Online Free | Bindmark", description: "Stamp serial Bates marks on PDF pages in this browser. Nothing is uploaded. Free.", privacy: "device" },
  { kind: "forms", slug: "add-pdf-form-fields", name: "Add form fields", h1: "Add fillable fields to a PDF", title: "Add PDF Form Fields Online Free | Bindmark", description: "Add a text field on each PDF page in this tab. It does not fill an existing form. Free.", privacy: "device" },
  { kind: "unlock", slug: "unlock-pdf", name: "Unlock PDF", h1: "Open a PDF with your password", title: "Unlock PDF Online Free — Your Password | Bindmark", description: "Open a PDF you already have a password for. Bindmark does not guess. File deleted after download.", privacy: "press" },
  { kind: "protect", slug: "protect-pdf", name: "Protect PDF", h1: "Lock a PDF with a password", title: "Protect PDF Online Free — Password Lock | Bindmark", description: "Encrypt a PDF with a password you set. The password is not kept. File deleted after download.", privacy: "press" },
  { kind: "redact", slug: "redact-pdf", name: "Redact PDF", h1: "Cover PDF pages in black", title: "Redact PDF Online Free — Cover Pages | Bindmark", description: "Cover selected PDF pages in black in this tab. Not a forensic wipe. Nothing is uploaded.", privacy: "device" },
  { kind: "compare", slug: "compare-pdf", name: "Compare PDFs", h1: "Compare two PDFs on this device", title: "Compare PDFs Online Free — Private | Bindmark", description: "Compare page counts and page boxes in this tab. Not a pixel diff. Nothing is uploaded.", privacy: "device" },
  { kind: "sign", slug: "sign-pdf", name: "Sign PDF", h1: "Sign a PDF on this device", title: "Sign PDF Online Free — Draw or Type | Bindmark", description: "Draw or type a mark on a PDF in this tab. Not a certificate signature. Nothing is uploaded.", privacy: "device" },
  { kind: "flatten", slug: "flatten-pdf", name: "Flatten PDF", h1: "Flatten PDF annotations", title: "Flatten PDF Online Free — No Account | Bindmark", description: "Bake comments and form fields into the page. Deleted after download. Free, no sign-up.", privacy: "press" },
];

export const HOME = {
  title: "Bindmark: Free PDF Tools — Private, No Account",
  description:
    "Free PDF tools: merge, split, compress, OCR, Word, and more. Desk jobs stay in the tab. Press files are deleted after download. No AI, no account.",
  h1: "Free PDF tools on this device and on the press",
};

const BY_SLUG = new Map(TOOLS.map((tool) => [tool.slug, tool]));
const BY_KIND = new Map(TOOLS.map((tool) => [tool.kind, tool]));

export function toolBySlug(slug: string): ToolSeo | undefined {
  return BY_SLUG.get(slug.replace(/^\/+|\/+$/g, ""));
}

export function toolByKind(kind: string): ToolSeo | undefined {
  return BY_KIND.get(kind);
}

export function siteUrl(envSite: string, requestUrl: string): string {
  const fromEnv = (envSite || "").replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  return new URL(requestUrl).origin;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function replaceTag(html: string, tag: string, inner: string): string {
  const re = new RegExp(`<${tag}[^>]*>[\\s\\S]*?<\\/${tag}>`, "i");
  if (re.test(html)) return html.replace(re, `<${tag}>${inner}</${tag}>`);
  return html.replace("</head>", `<${tag}>${inner}</${tag}>\n</head>`);
}

function replaceNamedMeta(html: string, attr: "name" | "property", key: string, content: string): string {
  const re = new RegExp(`<meta\\s+${attr}="${key}"\\s+content="[^"]*"\\s*\\/?>`, "i");
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace("</head>", `    ${tag}\n</head>`);
}

function upsertLink(html: string, rel: string, href: string): string {
  const re = new RegExp(`<link\\s+rel="${rel}"[^>]*>`, "i");
  const tag = `<link rel="${rel}" href="${escapeHtml(href)}" />`;
  if (re.test(html)) return html.replace(re, tag);
  return html.replace("</head>", `    ${tag}\n</head>`);
}

export function jsonLdFor(tool: ToolSeo | null, origin: string): string {
  const url = tool ? `${origin}/${tool.slug}` : `${origin}/`;
  const app = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: tool ? `Bindmark ${tool.name}` : "Bindmark",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    url,
    description: tool ? tool.description : HOME.description,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    featureList: TOOLS.map((item) => item.name),
  };
  const blocks: unknown[] = [app];
  if (tool) {
    const faqs = faqsFor(tool);
    blocks.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    });
  }
  return blocks.map((block) => `<script type="application/ld+json">${JSON.stringify(block)}</script>`).join("\n");
}

export function faqHtml(tool: ToolSeo): string {
  const faqs = faqsFor(tool);
  const items = faqs
    .map(
      (faq) =>
        `<details><summary>${escapeHtml(faq.q)}</summary><p>${escapeHtml(faq.a)}</p></details>`,
    )
    .join("");
  return `<section class="seo-faq" aria-labelledby="seo-faq-heading"><h2 id="seo-faq-heading">Questions</h2>${items}</section>`;
}

export function injectSeo(html: string, origin: string, tool: ToolSeo | null): string {
  const title = tool ? tool.title : HOME.title;
  const description = tool ? tool.description : HOME.description;
  const canonical = tool ? `${origin}/${tool.slug}` : `${origin}/`;
  const h1 = tool ? tool.h1 : HOME.h1;
  const ogImage = `${origin}/og.svg`;
  let next = html;
  next = replaceTag(next, "title", escapeHtml(title));
  next = replaceNamedMeta(next, "name", "description", description);
  next = replaceNamedMeta(next, "property", "og:title", title);
  next = replaceNamedMeta(next, "property", "og:description", description);
  next = replaceNamedMeta(next, "property", "og:type", "website");
  next = replaceNamedMeta(next, "property", "og:url", canonical);
  next = replaceNamedMeta(next, "property", "og:image", ogImage);
  next = replaceNamedMeta(next, "name", "twitter:card", "summary_large_image");
  next = replaceNamedMeta(next, "name", "twitter:title", title);
  next = replaceNamedMeta(next, "name", "twitter:description", description);
  next = upsertLink(next, "canonical", canonical);
  next = next.replace("</head>", `    ${jsonLdFor(tool, origin)}\n</head>`);
  next = next.replace(
    /<h1 class="catalog-title">[\s\S]*?<\/h1>/,
    `<h1 class="catalog-title">${escapeHtml(h1)}</h1>`,
  );
  if (tool) {
    next = next.replace("<body>", `<body data-tool="${escapeHtml(tool.kind)}">`);
    if (!next.includes('class="seo-faq"')) {
      next = next.replace("<footer", `${faqHtml(tool)}\n    <footer`);
    }
  }
  return next;
}

export function robotsTxt(origin: string): string {
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /health",
    "",
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n");
}

export const LEGAL_SLUGS = [
  "how-we-handle-your-data",
  "privacy",
  "cookies",
  "credits",
  "editorial-policy",
  "about-packetreef",
  "contact",
  "terms",
  "disclaimer",
  "accessibility",
  "acceptable-use",
  "report-abuse",
] as const;

export function sitemapXml(origin: string): string {
  const urls = [
    { loc: `${origin}/`, priority: "1.0" },
    ...TOOLS.map((tool) => ({ loc: `${origin}/${tool.slug}`, priority: "0.8" })),
    ...LEGAL_SLUGS.map((slug) => ({ loc: `${origin}/${slug}/`, priority: "0.4" })),
    { loc: `${origin}/guides/`, priority: "0.7" },
    { loc: `${origin}/guides/how-desk-and-press-jobs-work/`, priority: "0.7" },
    ...TOOLS.map((tool) => ({ loc: `${origin}/guides/how-to-${tool.slug}/`, priority: "0.6" })),
  ];
  const body = urls
    .map(
      (entry) =>
        `  <url><loc>${entry.loc}</loc><lastmod>${LASTMOD}</lastmod><changefreq>weekly</changefreq><priority>${entry.priority}</priority></url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
