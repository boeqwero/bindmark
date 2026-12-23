const form = document.getElementById("job-form");
const ticketPanel = document.getElementById("ticket-panel");
const ticket = document.getElementById("ticket");
const ticketRef = document.getElementById("ticket-ref");
const announcer = document.getElementById("announcer");
const runButton = document.getElementById("run");
const runNote = document.getElementById("run-note");
const fileInput = document.getElementById("file");
const fileHint = document.getElementById("file-hint");
const fileError = document.getElementById("file-error");
const dropzone = document.getElementById("dropzone");
const dropzonePick = document.getElementById("dropzone-pick");
const dropzoneLead = document.getElementById("dropzone-lead");
const fileCard = document.getElementById("file-card");
const fileBadge = document.getElementById("file-badge");
const fileName = document.getElementById("file-name");
const fileMeta = document.getElementById("file-meta");
const fileRemove = document.getElementById("file-remove");
const fileHeading = document.getElementById("file-heading");
const fileReplace = document.getElementById("file-replace");
const ocrOptions = document.getElementById("ocr-options");
const compressOptions = document.getElementById("compress-options");
const splitOptions = document.getElementById("split-options");
const pagesOptions = document.getElementById("pages-options");
const stampOptions = document.getElementById("stamp-options");
const rasterOptions = document.getElementById("raster-options");
const unlockOptions = document.getElementById("unlock-options");
const forceOcrLabel = document.getElementById("force-ocr-label");
const accuracyNote = document.getElementById("accuracy-note");
const langSelect = document.getElementById("lang");
const forceOcr = document.getElementById("force_ocr");
const themeToggle = document.getElementById("theme-toggle");
const themeToggleText = document.getElementById("theme-toggle-text");
const themeColorLight = document.getElementById("theme-color-light");
const themeColorDark = document.getElementById("theme-color-dark");
const infoDialog = document.getElementById("info-dialog");
const infoTitle = document.getElementById("info-title");
const infoBody = document.getElementById("info-body");
const infoClose = document.getElementById("info-close");
const historyList = document.getElementById("history-list");
const historyEmpty = document.getElementById("history-empty");
const historyClear = document.getElementById("history-clear");
const jobCaption = document.getElementById("job-caption");
const fileList = document.getElementById("file-list");
const fileMore = document.getElementById("file-more");
const fileClear = document.getElementById("file-clear");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

const DEFAULT_MAX_BYTES = 40 * 1024 * 1024;
const DEFAULT_TTL_SECONDS = 900;
const THEME_KEY = "bindmark-theme";
const THEME_KEY_LEGACY = "pdfpaywallfree-theme";
const HISTORY_KEY = "bindmark-history";
const HISTORY_LIMIT = 8;
const DESK_NOTE = "This stays in this tab. Nothing is uploaded. No account.";

const JOBS = {
  merge: {
    name: "Merge PDFs",
    blurb: "Stack PDFs in order",
    run: "Merge these PDFs",
    result: "One PDF in the order you attached",
    accepts: "Two or more PDFs",
    hint: "PDF only. Attach at least two.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    multiple: true,
    heading: "Attach PDFs",
    lead: "Drop PDFs here",
  },
  split: {
    name: "Split or extract",
    blurb: "Keep chosen pages only",
    run: "Extract pages",
    result: "A PDF with only the pages you keep",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
  },
  pages: {
    name: "Rotate, reorder, delete",
    blurb: "Rotate reorder or delete",
    run: "Edit pages",
    result: "A PDF with the pages rotated, reordered, or removed",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    catalog: false,
  },
  stamp: {
    name: "Watermark, numbers, Bates",
    blurb: "Mark pages with type",
    station: "bindery",
    run: "Stamp this PDF",
    result: "A PDF with watermark, page numbers, or Bates marks",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    catalog: false,
  },
  img2pdf: {
    name: "Images to PDF",
    blurb: "Photos become one PDF",
    run: "Make a PDF",
    result: "One PDF, one page per image",
    accepts: "JPEG, PNG, or WebP",
    hint: "JPEG, PNG, or WebP. Attach one or more.",
    accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
    extensions: [".jpg", ".jpeg", ".png", ".webp"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "convert",
    multiple: true,
    heading: "Attach images",
    lead: "Drop images here",
  },
  reverse: {
    name: "Reverse pages",
    blurb: "Last page comes first",
    run: "Reverse this PDF",
    result: "The same PDF with pages in reverse order",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
  },
  crop: {
    name: "Crop margins",
    blurb: "Trim every page evenly",
    run: "Crop this PDF",
    result: "A PDF with tighter crop boxes",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
  },
  compare: {
    name: "Compare PDFs",
    blurb: "Count pages and boxes",
    run: "Compare these PDFs",
    result: "A one-page ticket with counts and box mismatches",
    accepts: "Two PDFs",
    hint: "PDF only. Attach two files.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    multiple: true,
    heading: "Attach two PDFs",
    lead: "Drop two PDFs here",
  },
  ocr: {
    name: "OCR PDF",
    blurb: "Make scans searchable",
    run: "Make searchable PDF",
    result: "A PDF with a selectable, searchable text layer",
    accepts: "PDF, JPEG, PNG or TIFF",
    hint: "PDF, JPEG, PNG, or TIFF.",
    accept:
      ".pdf,.png,.jpg,.jpeg,.tif,.tiff,application/pdf,image/png,image/jpeg,image/tiff",
    extensions: [".pdf", ".png", ".jpg", ".jpeg", ".tif", ".tiff"],
    limitText: "Up to 5 minutes",
    berth: "press",
    station: "press",
    disclaimer:
      "Tesseract can misread names, numbers, and layout. Check the text layer before you rely on it.",
  },
  tables: {
    name: "PDF to Excel",
    blurb: "Tables to Excel CSV",
    run: "Extract tables",
    result: "A zip with Excel (.xlsx) and CSV files for each table",
    accepts: "PDF, JPEG, PNG or TIFF",
    hint: "PDF or a photo of a table, receipt, or statement.",
    accept:
      ".pdf,.png,.jpg,.jpeg,.tif,.tiff,application/pdf,image/png,image/jpeg,image/tiff",
    extensions: [".pdf", ".png", ".jpg", ".jpeg", ".tif", ".tiff"],
    limitText: "Up to 5 minutes",
    berth: "press",
    station: "convert",
    disclaimer:
      "Docling can miss cells or invent structure on messy scans. Check the spreadsheet against the page.",
  },
  compress: {
    name: "Smart compression",
    blurb: "Shrink without watermark",
    run: "Compress this PDF",
    result: "A smaller PDF, no watermark",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 90 seconds",
    berth: "press",
    station: "press",
  },
  docx: {
    name: "PDF to Word",
    blurb: "PDF becomes Word file",
    run: "Convert to Word",
    result: "A Word document (.docx)",
    accepts: "PDF only",
    hint: "PDF only. Scanned files should be made searchable first.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 2 minutes",
    berth: "press",
    station: "convert",
  },
  images: {
    name: "PDF to JPG",
    blurb: "Pages as image zip",
    run: "Export page images",
    result: "A zip of PNG or JPEG pages, 150 dpi cap",
    accepts: "PDF only",
    hint: "PDF only. 200 page cap.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 90 seconds",
    berth: "press",
    station: "convert",
  },
  unlock: {
    name: "Open with password",
    blurb: "Open with your password",
    run: "Open this PDF",
    result: "A PDF without owner restrictions, if the password is correct",
    accepts: "PDF only",
    hint: "PDF only. Bindmark will not guess the password.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 60 seconds",
    berth: "press",
    station: "vault",
  },
  flatten: {
    name: "Flatten annotations",
    blurb: "Bake marks into pages",
    run: "Flatten this PDF",
    result: "A PDF with comments and form fields baked into the page",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 90 seconds",
    berth: "press",
    station: "vault",
  },
  repair: {
    name: "Repair PDF",
    blurb: "Rebuild a damaged PDF",
    run: "Repair this PDF",
    result: "A rewritten PDF, if the objects can be recovered",
    accepts: "PDF only",
    hint: "PDF only. Check the pages after.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 60 seconds",
    berth: "press",
    station: "press",
  },
  pdfa: {
    name: "PDF to PDF/A",
    blurb: "Archive-ready PDF copy",
    run: "Make PDF/A",
    result: "A PDF/A-2b file from Ghostscript",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 90 seconds",
    berth: "press",
    station: "convert",
  },
  grayscale: {
    name: "Grayscale",
    blurb: "Strip color to gray",
    station: "press",
    run: "Make grayscale",
    result: "A gray PDF",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 90 seconds",
    berth: "press",
  },
  extractimg: {
    name: "Extract images",
    blurb: "Pull embedded pictures",
    run: "Extract images",
    result: "A zip of embedded images",
    accepts: "PDF only",
    hint: "PDF only. Vector-only pages yield nothing.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 90 seconds",
    berth: "press",
    station: "convert",
  },
  text: {
    name: "PDF to text",
    blurb: "Plain text from PDF",
    run: "Extract text",
    result: "A zip with document.txt and document.md",
    accepts: "PDF only",
    hint: "PDF only. Scanned files should be made searchable first.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 60 seconds",
    berth: "press",
    station: "convert",
  },
  protect: {
    name: "Protect PDF",
    blurb: "Lock with a password",
    run: "Lock this PDF",
    result: "An encrypted PDF that needs that password to open",
    accepts: "PDF only",
    hint: "PDF only. You must set a password.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 60 seconds",
    berth: "press",
    station: "vault",
  },
  office: {
    name: "Office to PDF",
    blurb: "Office file to PDF",
    run: "Convert to PDF",
    result: "A PDF from the office file",
    accepts: "DOC, DOCX, PPT, PPTX, XLS, XLSX",
    hint: "Office files only.",
    accept: ".doc,.docx,.ppt,.pptx,.xls,.xlsx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    extensions: [".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx"],
    limitText: "Up to 2 minutes",
    berth: "press",
    station: "convert",
    catalog: false,
  },
  pptx: {
    name: "PDF to PowerPoint",
    blurb: "Pages as image slides",
    run: "Make a PowerPoint",
    result: "A .pptx of page images",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 90 seconds",
    berth: "press",
    station: "convert",
  },
  watermark: {
    name: "Watermark",
    blurb: "Stamp text on pages",
    run: "Stamp this PDF",
    result: "A PDF with watermark text",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    engine: "stamp",
  },
  numbers: {
    name: "Page numbers",
    blurb: "Number every page",
    run: "Number this PDF",
    result: "A PDF with page numbers",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    engine: "stamp",
  },
  rotate: {
    name: "Rotate PDF",
    blurb: "Turn pages in place",
    run: "Rotate this PDF",
    result: "A PDF with rotated pages",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    engine: "pages",
  },
  remove: {
    name: "Remove pages",
    blurb: "Drop pages you click",
    run: "Remove pages",
    result: "A PDF without the dropped pages",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    engine: "pages",
  },
  extract: {
    name: "Extract pages",
    blurb: "Keep only selected pages",
    run: "Extract pages",
    result: "A PDF or zip of kept pages",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    engine: "split",
  },
  organize: {
    name: "Organize PDF",
    blurb: "Reorder rotate and fill",
    run: "Write this PDF",
    result: "A reordered PDF",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    engine: "pages",
  },
  scan: {
    name: "Scan to PDF",
    blurb: "Camera page to PDF",
    run: "Make a PDF",
    result: "One PDF from the scan",
    accepts: "JPEG, PNG, or WebP",
    hint: "Use the camera or a photo.",
    accept: ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp",
    extensions: [".jpg", ".jpeg", ".png", ".webp"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    engine: "img2pdf",
    multiple: true,
    heading: "Attach scans",
    lead: "Drop scans here",
  },
  word2pdf: {
    name: "Word to PDF",
    blurb: "DOCX becomes a PDF",
    run: "Convert to PDF",
    result: "A PDF from the Word file",
    accepts: "DOC or DOCX",
    hint: "Word files only.",
    accept: ".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    extensions: [".doc", ".docx"],
    limitText: "Up to 2 minutes",
    berth: "press",
    station: "convert",
    apiKind: "office",
  },
  ppt2pdf: {
    name: "PowerPoint to PDF",
    blurb: "Slides become a PDF",
    run: "Convert to PDF",
    result: "A PDF from the deck",
    accepts: "PPT or PPTX",
    hint: "PowerPoint files only.",
    accept: ".ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation",
    extensions: [".ppt", ".pptx"],
    limitText: "Up to 2 minutes",
    berth: "press",
    station: "convert",
    apiKind: "office",
  },
  xls2pdf: {
    name: "Excel to PDF",
    blurb: "Sheet becomes a PDF",
    run: "Convert to PDF",
    result: "A PDF from the spreadsheet",
    accepts: "XLS or XLSX",
    hint: "Excel files only.",
    accept: ".xls,.xlsx,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    extensions: [".xls", ".xlsx"],
    limitText: "Up to 2 minutes",
    berth: "press",
    station: "convert",
    apiKind: "office",
  },
  html2pdf: {
    name: "HTML to PDF",
    blurb: "Saved page to PDF",
    run: "Convert to PDF",
    result: "A PDF from the HTML file",
    accepts: "HTML",
    hint: "Upload an .html file. Public URLs are not fetched.",
    accept: ".html,.htm,text/html",
    extensions: [".html", ".htm"],
    limitText: "Up to 2 minutes",
    berth: "press",
    station: "convert",
    apiKind: "office",
  },
  sign: {
    name: "Sign PDF",
    blurb: "Draw or type a mark",
    run: "Sign this PDF",
    result: "A PDF with your mark on it",
    accepts: "PDF only",
    hint: "PDF only. Self-sign in this tab.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "vault",
  },
  redact: {
    name: "Redact PDF",
    blurb: "Cover selected pages",
    run: "Cover pages",
    result: "A PDF with blacked-out pages",
    accepts: "PDF only",
    hint: "PDF only. Cover is not a forensic wipe.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "vault",
  },
  annotate: {
    name: "Add text",
    blurb: "Type on the first page",
    run: "Add this text",
    result: "A PDF with new text on the first page",
    accepts: "PDF only",
    hint: "PDF only. Adds new type. It does not rewrite existing text.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
  },
  forms: {
    name: "Add form fields",
    blurb: "Put a field per page",
    run: "Add form fields",
    result: "A PDF with a text field on each page",
    accepts: "PDF only",
    hint: "PDF only. Adds new fields. It does not fill an existing form.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
  },
  bates: {
    name: "Bates numbering",
    blurb: "Serial marks on pages",
    run: "Number this PDF",
    result: "A PDF with Bates marks",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Runs in this tab",
    berth: "device",
    station: "bindery",
    engine: "stamp",
  },
};

const CATALOG_ORDER = [
  "merge",
  "split",
  "remove",
  "extract",
  "organize",
  "scan",
  "reverse",
  "compress",
  "repair",
  "ocr",
  "grayscale",
  "img2pdf",
  "word2pdf",
  "ppt2pdf",
  "xls2pdf",
  "html2pdf",
  "images",
  "docx",
  "pptx",
  "tables",
  "pdfa",
  "extractimg",
  "text",
  "rotate",
  "numbers",
  "watermark",
  "crop",
  "annotate",
  "bates",
  "forms",
  "unlock",
  "protect",
  "redact",
  "compare",
  "sign",
  "flatten",
];

const BUSY_PHASES = new Set(["uploading", "queued", "running", "downloading"]);
const BUSY_LABEL = {
  uploading: "Uploading…",
  queued: "Queued…",
  running: "Working…",
  downloading: "Downloading…",
};

const LANG_NAMES = {
  eng: "English",
  fra: "French",
  deu: "German",
  spa: "Spanish",
  por: "Portuguese",
  ita: "Italian",
};

const PRESET_NAMES = {
  email: "Email (72 dpi)",
  balanced: "Balanced (150 dpi)",
  print: "Print (300 dpi)",
};

const state = {
  maxBytes: DEFAULT_MAX_BYTES,
  ttlSeconds: DEFAULT_TTL_SECONDS,
  files: [],
  fileError: "",
  job: null,
  phase: "empty",
  token: 0,
  xhr: null,
  pollTimer: 0,
  tickTimer: 0,
  announceTimer: 0,
  startedAt: 0,
  pollFailures: 0,
  lastStatus: "",
  pdfLibReady: false,
  inspectToken: 0,
  pageCounts: [],
  signDirty: false,
};

/* ---------- small helpers ---------- */

function readStoredTheme() {
  try {
    const value =
      window.localStorage.getItem(THEME_KEY) ||
      window.localStorage.getItem(THEME_KEY_LEGACY);
    return value === "light" || value === "dark" ? value : "";
  } catch {
    return "";
  }
}

function systemTheme() {
  return darkQuery.matches ? "dark" : "light";
}

function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function applyTheme(theme, persist = false) {
  const next = theme === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  if (themeColorLight) themeColorLight.media = next === "light" ? "all" : "not all";
  if (themeColorDark) themeColorDark.media = next === "dark" ? "all" : "not all";
  const label = next === "dark" ? "Switch to light theme" : "Switch to dark theme";
  if (themeToggle) {
    themeToggle.setAttribute("aria-label", label);
    themeToggle.title = label;
  }
  if (themeToggleText) {
    themeToggleText.textContent = next === "dark" ? "Light" : "Dark";
  }
  if (persist) {
    try {
      window.localStorage.setItem(THEME_KEY, next);
      window.localStorage.removeItem(THEME_KEY_LEGACY);
    } catch {
      /* storage unavailable: the choice still applies for this visit */
    }
  }
}

function initTheme() {
  applyTheme(readStoredTheme() || systemTheme());
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      applyTheme(currentTheme() === "dark" ? "light" : "dark", true);
    });
  }
  const onSystemChange = (event) => {
    if (!readStoredTheme()) applyTheme(event.matches ? "dark" : "light");
  };
  if (typeof darkQuery.addEventListener === "function") {
    darkQuery.addEventListener("change", onSystemChange);
  } else if (typeof darkQuery.addListener === "function") {
    darkQuery.addListener(onSystemChange);
  }
  window.addEventListener("storage", (event) => {
    if (event.key === THEME_KEY || event.key === THEME_KEY_LEGACY) {
      applyTheme(readStoredTheme() || systemTheme());
    }
  });
}

let activeInfoSlug = "";

function findInfoPanel(slug) {
  if (!infoBody) return null;
  return (
    Array.from(infoBody.querySelectorAll("[data-info]")).find(
      (panel) => panel.dataset.info === slug,
    ) || null
  );
}

function openInfo(slug) {
  if (!infoDialog || !infoBody || !infoTitle) return false;
  const panel = findInfoPanel(slug);
  if (!panel) return false;
  infoBody.querySelectorAll("[data-info]").forEach((item) => {
    item.hidden = item !== panel;
  });
  activeInfoSlug = slug;
  infoTitle.textContent = panel.dataset.title || "Site information";
  if (!infoDialog.open) {
    if (typeof infoDialog.showModal === "function") {
      infoDialog.showModal();
    } else {
      infoDialog.setAttribute("open", "");
    }
    document.documentElement.classList.add("dialog-open");
  }
  return true;
}

function closeInfo() {
  if (!infoDialog) return;
  if (infoDialog.open) {
    if (typeof infoDialog.close === "function") infoDialog.close();
    else infoDialog.removeAttribute("open");
  }
  document.documentElement.classList.remove("dialog-open");
}

function handleInfoClosed() {
  document.documentElement.classList.remove("dialog-open");
  if (activeInfoSlug && window.location.hash === `#${activeInfoSlug}`) {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  activeInfoSlug = "";
}

function initInfoDialog() {
  if (!infoDialog) return;
  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const link = target ? target.closest("[data-info-link]") : null;
    if (!link) return;
    const slug = link.dataset.infoLink || "";
    if (!findInfoPanel(slug)) return;
    event.preventDefault();
    openInfo(slug);
  });
  if (infoClose) infoClose.addEventListener("click", closeInfo);
  infoDialog.addEventListener("click", (event) => {
    if (event.target === infoDialog) closeInfo();
  });
  infoDialog.addEventListener("close", handleInfoClosed);
  const openFromHash = () => {
    let slug = "";
    try {
      slug = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    } catch {
      slug = "";
    }
    if (slug && findInfoPanel(slug)) openInfo(slug);
  };
  window.addEventListener("hashchange", openFromHash);
  if (window.location.hash) openFromHash();
}

function selectedKind() {
  const picked = form.querySelector('input[name="kind"]:checked');
  return picked && JOBS[picked.value] ? picked.value : "ocr";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function trimNumber(value) {
  if (value >= 100) return String(Math.round(value));
  return value.toFixed(1).replace(/\.0$/, "");
}

function bytes(n) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "";
  const value = Number(n);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${trimNumber(value / 1024)} KB`;
  return `${trimNumber(value / (1024 * 1024))} MB`;
}

function ttlText() {
  const seconds = state.ttlSeconds;
  if (seconds % 60 === 0) {
    const minutes = seconds / 60;
    return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  }
  return `${seconds} seconds`;
}

function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const seconds = total % 60;
  const minutes = Math.floor(total / 60) % 60;
  const hours = Math.floor(total / 3600);
  const pad = (n) => String(n).padStart(2, "0");
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${minutes}:${pad(seconds)}`;
}

function sentence(text) {
  const value = String(text || "").trim();
  if (!value) return "Request failed.";
  const capped = value.charAt(0).toUpperCase() + value.slice(1);
  return /[.!?]$/.test(capped) ? capped : `${capped}.`;
}

function detailMessage(payload, status) {
  if (payload) {
    if (typeof payload.detail === "string") return payload.detail;
    if (payload.detail && typeof payload.detail.error === "string") {
      return payload.detail.error;
    }
    if (typeof payload.error === "string") return payload.error;
  }
  if (status === 413) return "file too large";
  if (status === 429) return "too many jobs from this address";
  if (status === 502 || status === 503 || status === 504) {
    return "The job server is not answering right now. Try again in a moment.";
  }
  return status ? `The server answered with status ${status}.` : "Request failed.";
}

function jobName(kind) {
  return JOBS[kind] ? JOBS[kind].name : "PDF job";
}

function langLabel(code) {
  return String(code || "eng")
    .split("+")
    .map((part) => LANG_NAMES[part] || part)
    .join(" + ");
}

function presetLabel(preset) {
  return PRESET_NAMES[preset] || "Balanced (150 dpi)";
}

function extensionOf(name) {
  const value = String(name || "");
  const dot = value.lastIndexOf(".");
  return dot >= 0 ? value.slice(dot).toLowerCase() : "";
}

function badgeFor(name) {
  const ext = extensionOf(name).replace(".", "");
  if (!ext) return "FILE";
  if (ext === "jpeg") return "JPG";
  if (ext === "tiff") return "TIF";
  if (ext === "webp") return "WEBP";
  return ext.toUpperCase();
}

function typeLabel(name) {
  const ext = extensionOf(name);
  if (ext === ".pdf") return "PDF document";
  if (ext === ".png") return "PNG image";
  if (ext === ".jpg" || ext === ".jpeg") return "JPEG image";
  if (ext === ".tif" || ext === ".tiff") return "TIFF image";
  if (ext === ".webp") return "WebP image";
  if (ext === ".html" || ext === ".htm") return "HTML file";
  if (ext === ".doc" || ext === ".docx") return "Word document";
  if (ext === ".ppt" || ext === ".pptx") return "PowerPoint deck";
  if (ext === ".xls" || ext === ".xlsx") return "Excel workbook";
  return "File";
}

function filesTotal() {
  return state.files.reduce((sum, file) => sum + (file.size || 0), 0);
}

function primaryFile() {
  return state.files[0] || null;
}

function pdfNeeded(kind) {
  const job = JOBS[kind];
  return !!(job && job.extensions && job.extensions.length === 1 && job.extensions[0] === ".pdf");
}

function validateFiles(files, kind) {
  const job = JOBS[kind];
  if (!files.length) return "Choose a file first.";
  if (job.multiple) {
    if (kind === "merge" && files.length < 2) return "Merge needs at least two PDFs.";
    if (kind === "compare" && files.length < 2) return "Compare needs two PDFs.";
  } else if (files.length > 1) {
    return "This job takes one file.";
  }
  const allowed = job.extensions;
  let total = 0;
  for (const file of files) {
    if (file.size <= 0) return `${file.name} is empty.`;
    total += file.size;
    if (!allowed.includes(extensionOf(file.name))) {
      if (pdfNeeded(kind)) return "This job needs a PDF.";
      if (kind === "img2pdf" || kind === "scan") return "Use JPEG, PNG, or WebP for this job.";
      if (kind === "html2pdf") return "Use an .html file saved on this device.";
      if (kind === "office" || kind === "word2pdf" || kind === "ppt2pdf" || kind === "xls2pdf") {
        return "Use a Word, PowerPoint, or Excel file.";
      }
      return "Use a file this job accepts.";
    }
  }
  if (total > state.maxBytes) {
    return `These files are ${bytes(total)}. The cap is ${bytes(state.maxBytes)}.`;
  }
  return "";
}

function announce(message) {
  window.clearTimeout(state.announceTimer);
  announcer.textContent = "";
  state.announceTimer = window.setTimeout(() => {
    announcer.textContent = message;
  }, 40);
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-bindmark-src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === "1") {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Could not load the on-device PDF library.")), {
        once: true,
      });
      return;
    }
    const el = document.createElement("script");
    el.src = src;
    el.async = false;
    el.dataset.bindmarkSrc = src;
    el.addEventListener("load", () => {
      el.dataset.loaded = "1";
      resolve();
    });
    el.addEventListener("error", () =>
      reject(new Error("Could not load the on-device PDF library.")),
    );
    document.head.appendChild(el);
  });
}

async function ensurePdfLib() {
  if (window.BindmarkPdf && window.PDFLib) {
    state.pdfLibReady = true;
    return;
  }
  await loadScript("/vendor/pdf-lib.min.js");
  await loadScript("/client-pdf.js");
  if (!window.BindmarkPdf) {
    throw new Error("The on-device PDF library did not load. Refresh and try again.");
  }
  state.pdfLibReady = true;
}

function prefetchPdfLib() {
  if (state.pdfLibReady) return;
  ensurePdfLib().catch(() => {
    /* run path reports the error */
  });
}

function idlePrefetchPdfLib() {
  const start = () => prefetchPdfLib();
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(start, { timeout: 1200 });
  } else {
    window.setTimeout(start, 280);
  }
}

function readHistory() {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeHistory(items) {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, HISTORY_LIMIT)));
  } catch {
    /* storage full or blocked */
  }
}

function rememberSession(kind) {
  const job = JOBS[kind];
  if (!job) return;
  const items = readHistory().filter((item) => item && item.kind !== kind);
  items.unshift({
    kind,
    name: job.name,
    berth: job.berth,
    at: Date.now(),
  });
  writeHistory(items);
  renderHistory();
}

function renderHistory() {
  if (!historyList) return;
  const items = readHistory().filter((item) => item && JOBS[item.kind]);
  historyList.replaceChildren();
  if (historyEmpty) historyEmpty.hidden = items.length > 0;
  if (historyClear) historyClear.hidden = items.length === 0;
  items.forEach((item) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "history-item";
    button.dataset.kind = item.kind;
    const when = item.at ? new Date(item.at).toLocaleString() : "";
    button.innerHTML = `<strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(
      item.berth === "device" ? "This device" : "Press",
    )}${when ? ` · ${escapeHtml(when)}` : ""}</span>`;
    li.appendChild(button);
    historyList.appendChild(li);
  });
}

/* ---------- ticket painting ---------- */

function paint(stateName, html) {
  ticket.dataset.state = stateName;
  ticket.innerHTML = html;
}

function setTicketRef(job) {
  if (job && job.id && job.id !== "local") {
    ticketRef.hidden = false;
    ticketRef.textContent = `No. ${String(job.id).slice(0, 8)}`;
  } else {
    ticketRef.hidden = true;
    ticketRef.textContent = "";
  }
}

function stagesFor(kind) {
  return JOBS[kind] && JOBS[kind].berth === "device"
    ? ["Attach", "Desk", "Ready"]
    : ["Upload", "Queue", "Press", "Ready"];
}

function stagesHtml(activeIndex, complete = false, kind = selectedKind()) {
  const labels = stagesFor(kind);
  const items = labels
    .map((label, index) => {
      let cls = "stage";
      let current = "";
      if (complete || index < activeIndex) {
        cls += " is-done";
      } else if (index === activeIndex) {
        cls += " is-active";
        current = ' aria-current="step"';
      }
      return `<li class="${cls}"${current}><span class="stage-bar" aria-hidden="true"></span><span class="stage-label">${label}</span></li>`;
    })
    .join("");
  return `<ol class="stages stages--${labels.length}" aria-label="Ticket progress">${items}</ol>`;
}

function statHtml(label, value, extra = "") {
  return `<div class="stat${extra ? ` ${extra}` : ""}"><span class="stat-label">${escapeHtml(label)}</span><span class="stat-value">${escapeHtml(value)}</span></div>`;
}

function filesLine() {
  if (!state.files.length) return "";
  if (state.files.length === 1) {
    return `${state.files[0].name} · ${bytes(state.files[0].size)}`;
  }
  return `${state.files.length} files · ${bytes(filesTotal())}`;
}

function renderEmpty() {
  const job = JOBS[selectedKind()];
  let lead = "Nothing on the bench yet. Attach a file to open a ticket.";
  if (state.files.length && state.fileError) {
    lead = `Files are attached, but this job cannot use them yet. Check the note under the file.`;
  } else if (state.files.length) {
    lead = `${filesLine()} attached. Press “${job.run}” to open a ticket.`;
  }
  const foot =
    job.berth === "device"
      ? "This stays in this tab."
      : `Deleted on download or within ${escapeHtml(ttlText())}.`;
  const disclaimer = job.disclaimer
    ? `<p class="disclaimer">${escapeHtml(job.disclaimer)}</p>`
    : "";
  paint(
    "empty",
    `<div class="brief">
      <p class="brief-lead">${escapeHtml(lead)}</p>
      <dl class="facts">
        <div><dt>Job</dt><dd>${escapeHtml(job.name)}</dd></div>
        <div><dt>Where</dt><dd>${job.berth === "device" ? "This device" : "The press"}</dd></div>
        <div><dt>You get</dt><dd>${escapeHtml(job.result)}</dd></div>
        <div><dt>Accepts</dt><dd>${escapeHtml(job.accepts)}, up to ${escapeHtml(bytes(state.maxBytes))}</dd></div>
        <div><dt>Time limit</dt><dd>${escapeHtml(job.limitText)}</dd></div>
      </dl>
      ${disclaimer}
      <p class="brief-foot">${foot}</p>
    </div>`,
  );
}

function renderUploading(pct) {
  const kind = selectedKind();
  const job = JOBS[kind];
  paint(
    "uploading",
    `${stagesHtml(0, false, kind)}
    <p class="ticket-status">
      <strong>Uploading</strong>
      <span class="ticket-sub" data-upload-pct>${pct}%</span>
    </p>
    <div class="progress" role="progressbar" aria-label="Upload progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" data-upload-bar>
      <span class="progress-fill" data-upload-fill></span>
    </div>
    <dl class="facts">
      <div><dt>Job</dt><dd>${escapeHtml(job.name)}</dd></div>
      <div><dt>File</dt><dd>${escapeHtml(filesLine())}</dd></div>
    </dl>
    <div class="ticket-actions">
      <button type="button" class="ghost" id="cancel-btn">Cancel upload</button>
    </div>`,
  );
  updateUploadProgress(pct);
}

function updateUploadProgress(pct) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  const fill = ticket.querySelector("[data-upload-fill]");
  if (fill) fill.style.setProperty("--value", String(clamped / 100));
  const bar = ticket.querySelector("[data-upload-bar]");
  if (bar) {
    bar.setAttribute("aria-valuenow", String(clamped));
    bar.setAttribute("aria-valuetext", `${clamped} percent uploaded`);
  }
  const label = ticket.querySelector("[data-upload-pct]");
  if (label) label.textContent = `${clamped}%`;
}

function runningLine(job) {
  const lang = langLabel(job.languages || "eng");
  switch (job.kind) {
    case "ocr":
      return `Reading the pages with Tesseract in ${lang}.`;
    case "tables":
      return `Finding tables with Docling in ${lang}.`;
    case "compress":
      return `Recompressing with Ghostscript at ${presetLabel(job.preset)}.`;
    case "docx":
      return "Rebuilding the layout as a Word document.";
    case "images":
      return "Rendering pages with Poppler. 150 dpi cap.";
    case "unlock":
      return "Opening the PDF with the password you supplied.";
    case "flatten":
      return "Baking annotations and form fields into the page.";
    case "merge":
      return "Stacking the PDFs in this tab.";
    case "split":
      return "Copying the pages you asked to keep.";
    case "pages":
    case "rotate":
    case "remove":
    case "organize":
      return "Rotating, reordering, or dropping pages in this tab.";
    case "stamp":
    case "watermark":
    case "numbers":
    case "bates":
      return "Drawing the stamp on each page.";
    case "img2pdf":
    case "scan":
      return "Placing each image on its own page.";
    case "sign":
      return "Placing your mark on the page.";
    case "redact":
      return "Covering the selected pages.";
    case "annotate":
      return "Adding text on the first page.";
    case "forms":
      return "Adding a text field on each page.";
    case "word2pdf":
    case "ppt2pdf":
    case "xls2pdf":
    case "html2pdf":
      return "LibreOffice is writing a PDF.";
    case "reverse":
      return "Reversing page order in this tab.";
    case "crop":
      return "Tightening crop boxes on each page.";
    case "compare":
      return "Comparing page counts and page boxes.";
    case "repair":
      return "Rewriting the PDF with qpdf.";
    case "pdfa":
      return "Writing PDF/A-2b with Ghostscript.";
    case "grayscale":
      return "Converting color to gray with Ghostscript.";
    case "extractimg":
      return "Pulling embedded images with Poppler.";
    case "text":
      return "Extracting text with Poppler.";
    case "protect":
      return "Encrypting the PDF with the password you set.";
    case "office":
      return "LibreOffice is writing a PDF.";
    case "pptx":
      return "Rendering pages into PowerPoint slides.";
    default:
      return "Working on your file.";
  }
}

function renderActive(status, job) {
  const running = status === "running";
  const refocusCancel =
    document.activeElement && document.activeElement.id === "cancel-btn";
  const elapsed = formatElapsed(performance.now() - state.startedAt);
  const desk = JOBS[job.kind] && JOBS[job.kind].berth === "device";
  const fileLine = filesLine() || bytes(job.bytes_in || 0);
  const waiting = desk
    ? "Working in this tab. Keep it open."
    : "Waiting for a free press. The job starts by itself.";
  paint(
    status,
    `${stagesHtml(running ? (desk ? 1 : 2) : 1, false, job.kind)}
    <p class="ticket-status">
      <strong>${running ? "Working on it" : "Queued"}</strong>
      <span class="ticket-sub">Elapsed <span data-elapsed>${elapsed}</span></span>
    </p>
    <p class="ticket-line">${escapeHtml(running ? runningLine(job) : waiting)}</p>
    <div class="progress progress--indeterminate" aria-hidden="true"><span class="progress-fill"></span></div>
    <dl class="facts">
      <div><dt>Job</dt><dd>${escapeHtml(jobName(job.kind))}</dd></div>
      <div><dt>File</dt><dd>${escapeHtml(fileLine)}</dd></div>
      <div><dt>Limit</dt><dd>${escapeHtml(
        JOBS[job.kind] ? JOBS[job.kind].limitText : "A few minutes",
      )}</dd></div>
    </dl>
    <p class="ticket-keep">${desk ? "Nothing is uploaded." : "Keep this tab open. The ticket updates on its own."}</p>
    <div class="ticket-actions">
      <button type="button" class="ghost" id="cancel-btn">${desk ? "Cancel" : "Cancel and delete file"}</button>
    </div>`,
  );
  if (refocusCancel) {
    const next = ticket.querySelector("#cancel-btn");
    if (next) next.focus();
  }
}

function errorHint(message) {
  const text = String(message || "").toLowerCase();
  if (text.includes("too many jobs")) {
    return "The limit is eight press jobs per hour per address. Wait for the hour to roll over, then try again.";
  }
  if (text.includes("already running")) {
    return "Only one press job runs at a time per address. Wait for it to finish, then try again.";
  }
  if (text.includes("queue is full") || text.includes("short on disk")) {
    return "The press is busy. Wait for a ticket to finish, then try again.";
  }
  if (text.includes("too large")) {
    return `The upload cap is ${bytes(state.maxBytes)}.`;
  }
  if (text.includes("needs a pdf")) {
    return "This job accepts PDF files only.";
  }
  if (text.includes("unsupported file type")) {
    return "Check the file types listed under Attach.";
  }
  if (text.includes("not a pdf or a still image")) {
    return "The file looks damaged or is not really a PDF or image.";
  }
  if (text.includes("encrypted") || text.includes("password")) {
    return "Use Open with password if you already have the password. Bindmark will not guess it.";
  }
  return "";
}

function renderError(message) {
  const retryOk = state.files.length > 0 && !state.fileError;
  const hint = errorHint(message);
  paint(
    "error",
    `<div class="stamp-row">
      <div>
        <p class="ticket-status"><strong>The job did not finish</strong></p>
        <p class="ticket-line">Nothing was returned. Read the note, adjust if needed, and run it again.</p>
      </div>
      <p class="stamp stamp--error" aria-hidden="true">Void</p>
    </div>
    <p class="error-message">${escapeHtml(sentence(message))}</p>
    ${hint ? `<p class="ticket-line">${escapeHtml(hint)}</p>` : ""}
    <div class="ticket-actions">
      <button type="button" class="run run--compact" id="retry-btn"${retryOk ? "" : " disabled"}>Try again</button>
      <button type="button" class="ghost" id="clear-btn">Clear ticket</button>
    </div>`,
  );
}

function renderReady(job, notice = "") {
  const refocusDownload =
    document.activeElement && document.activeElement.id === "cancel-btn";
  const inBytes = Number(job.bytes_in) || 0;
  const outBytes = Number(job.bytes_out) || 0;
  const desk = JOBS[job.kind] && JOBS[job.kind].berth === "device";
  const stats = [];
  if (inBytes) stats.push(statHtml("In", bytes(inBytes)));
  if (outBytes) stats.push(statHtml("Out", bytes(outBytes)));
  if (job.kind === "compress" && inBytes > 0 && outBytes > 0) {
    if (outBytes < inBytes) {
      const saved = Math.round((1 - outBytes / inBytes) * 100);
      stats.push(statHtml("Saved", saved === 0 ? "<1%" : `${saved}%`, "stat--win"));
    } else {
      stats.push(statHtml("Saved", "None", "stat--flat"));
    }
  }
  const fileLabel = job.download_name || "your file";
  const fine = desk
    ? "The file never left this tab."
    : `If you close this tab, the file is deleted automatically within ${escapeHtml(ttlText())}.`;
  paint(
    "ready",
    `${stagesHtml(desk ? 2 : 3, true, job.kind)}
    <div class="stamp-row">
      <div>
        <p class="ticket-status"><strong>Ready to download</strong></p>
        <p class="ticket-line">${desk ? "Save it from this tab." : "The file is deleted the moment the download finishes."}</p>
      </div>
      <p class="stamp" aria-hidden="true">Ready</p>
    </div>
    ${notice ? `<p class="notice" role="alert">${escapeHtml(notice)}</p>` : ""}
    ${job.warning ? `<p class="notice">${escapeHtml(job.warning)}</p>` : ""}
    ${stats.length ? `<div class="stats">${stats.join("")}</div>` : ""}
    <p class="out-file" title="${escapeHtml(fileLabel)}">${escapeHtml(fileLabel)}</p>
    <div class="ticket-actions">
      <button type="button" class="download" id="download-btn">
        <span class="download-arrow" aria-hidden="true">↓</span> ${desk ? "Download" : "Download and delete file"}
      </button>
      <button type="button" class="ghost" id="discard-btn">${desk ? "Discard" : "Discard"}</button>
    </div>
    <p class="ticket-fine">${fine}</p>`,
  );
  if (refocusDownload) {
    const next = ticket.querySelector("#download-btn");
    if (next) next.focus();
  }
}

function renderDownloading(job) {
  paint(
    "downloading",
    `${stagesHtml(3, true, job.kind)}
    <p class="ticket-status"><strong>Preparing download</strong></p>
    <p class="ticket-line">Fetching ${escapeHtml(job.download_name || "your file")} from the server.</p>
    <div class="progress progress--indeterminate" aria-hidden="true"><span class="progress-fill"></span></div>
    <p class="ticket-keep">The file is removed from the server once it has been sent.</p>`,
  );
}

function renderCollected(job) {
  const desk = JOBS[job.kind] && JOBS[job.kind].berth === "device";
  paint(
    "collected",
    `${stagesHtml(desk ? 2 : 3, true, job.kind)}
    <div class="stamp-row">
      <div>
        <p class="ticket-status"><strong>Download complete</strong></p>
        <p class="ticket-line">${escapeHtml(job.download_name || "Your file")} ${
          desk
            ? "was saved from this tab. This ticket is closed."
            : "was sent to your device and deleted from the server. This ticket is closed."
        }</p>
      </div>
      <p class="stamp stamp--ready" aria-hidden="true">Collected</p>
    </div>
    <div class="ticket-actions">
      <button type="button" class="run run--compact" id="again-btn">Run another job</button>
    </div>
    <p class="ticket-fine">${desk ? "Nothing was uploaded." : "No copy is kept here. Uploading again opens a new ticket."}</p>`,
  );
}

function renderCancelled(message) {
  paint(
    "cancelled",
    `<p class="ticket-status"><strong>Cancelled</strong></p>
    <p class="ticket-line">${escapeHtml(message)}</p>
    <div class="ticket-actions">
      <button type="button" class="run run--compact" id="again-btn">Start a new ticket</button>
    </div>`,
  );
}

/* ---------- form + file state ---------- */

function syncLimitsCopy() {
  document.querySelectorAll("[data-cap]").forEach((el) => {
    el.textContent = bytes(state.maxBytes);
  });
  document.querySelectorAll("[data-ttl]").forEach((el) => {
    el.textContent = ttlText();
  });
}

function updateRunState() {
  const busy = BUSY_PHASES.has(state.phase);
  const kind = selectedKind();
  const job = JOBS[kind];
  runButton.disabled = busy || !state.files.length || !!state.fileError;
  runButton.textContent = busy ? BUSY_LABEL[state.phase] : job.run;
  runButton.classList.toggle("run--desk", job.berth === "device");
  fileInput.disabled = busy;
  fileRemove.disabled = busy;
  if (fileClear) fileClear.disabled = busy;
  if (fileList) {
    fileList.querySelectorAll("button").forEach((button) => {
      button.disabled = busy;
    });
  }
  dropzone.classList.toggle("is-busy", busy);
  ticket.setAttribute("aria-busy", String(busy));
}

function fileMetaLine(file, index) {
  const parts = [`${bytes(file.size)} · ${typeLabel(file.name)}`];
  const pages = state.pageCounts[index];
  if (Number.isFinite(pages) && pages > 0) {
    parts.push(`${pages} page${pages === 1 ? "" : "s"}`);
  }
  return parts.join(" · ");
}

function renderFileList() {
  if (!fileList) return;
  fileList.replaceChildren();
  state.files.forEach((file, index) => {
    const li = document.createElement("li");
    li.className = "file-row";
    const badge = document.createElement("span");
    badge.className = "file-badge";
    badge.textContent = badgeFor(file.name);
    badge.setAttribute("aria-hidden", "true");
    const info = document.createElement("span");
    info.className = "file-info";
    const name = document.createElement("strong");
    name.className = "file-name";
    name.textContent = file.name;
    name.title = file.name;
    const meta = document.createElement("span");
    meta.className = "file-meta";
    meta.textContent = fileMetaLine(file, index);
    info.append(name, meta);
    const actions = document.createElement("span");
    actions.className = "file-actions";
    if (index > 0) {
      const up = document.createElement("button");
      up.type = "button";
      up.className = "file-action";
      up.dataset.move = String(index);
      up.dataset.dir = "-1";
      up.setAttribute("aria-label", `Move ${file.name} up`);
      up.textContent = "Up";
      actions.appendChild(up);
    }
    if (index < state.files.length - 1) {
      const down = document.createElement("button");
      down.type = "button";
      down.className = "file-action";
      down.dataset.move = String(index);
      down.dataset.dir = "1";
      down.setAttribute("aria-label", `Move ${file.name} down`);
      down.textContent = "Down";
      actions.appendChild(down);
    }
    const drop = document.createElement("button");
    drop.type = "button";
    drop.className = "file-action file-action--quiet";
    drop.dataset.drop = String(index);
    drop.setAttribute("aria-label", `Remove ${file.name}`);
    drop.textContent = "Remove";
    actions.appendChild(drop);
    li.append(badge, info, actions);
    fileList.appendChild(li);
  });
}

function syncFileUI() {
  const hasFile = state.files.length > 0;
  const many = state.files.length > 1;
  const job = JOBS[selectedKind()];
  dropzone.dataset.state = hasFile
    ? state.fileError
      ? "invalid"
      : "attached"
    : "empty";
  dropzonePick.hidden = hasFile;
  fileCard.hidden = !hasFile || many;
  if (fileList) fileList.hidden = !many;
  if (fileMore) fileMore.hidden = !many;
  if (hasFile && !many) {
    const first = state.files[0];
    fileName.textContent = first.name;
    fileName.title = first.name;
    fileBadge.textContent = badgeFor(first.name);
    fileMeta.textContent = fileMetaLine(first, 0);
  }
  if (many) renderFileList();
  if (fileReplace) fileReplace.textContent = job.multiple ? "Add or replace" : "Replace";
  fileError.hidden = !state.fileError;
  fileError.textContent = state.fileError || "";
  if (state.phase === "error") {
    const retry = ticket.querySelector("#retry-btn");
    if (retry) retry.disabled = !state.files.length || !!state.fileError;
  }
  updateRunState();
}

function syncKind() {
  const kind = selectedKind();
  const job = JOBS[kind];
  fileInput.accept = job.accept;
  fileInput.multiple = !!job.multiple;
  fileHint.textContent = `${job.hint} ${bytes(state.maxBytes)} cap.`;
  if (fileHeading) fileHeading.textContent = job.heading || (job.multiple ? "Attach files" : "Attach a file");
  if (dropzoneLead) dropzoneLead.textContent = job.lead || (job.multiple ? "Drop files here" : "Drop a file here");
  if (fileReplace) fileReplace.textContent = job.multiple ? "Add or replace" : "Replace";
  const stampKind = ["stamp", "watermark", "numbers", "bates"].includes(kind);
  const pagesKind = ["pages", "rotate", "remove", "organize"].includes(kind);
  ocrOptions.hidden = kind !== "ocr" && kind !== "tables";
  forceOcrLabel.hidden = kind !== "ocr";
  compressOptions.hidden = kind !== "compress";
  splitOptions.hidden = kind !== "split" && kind !== "extract";
  pagesOptions.hidden = !pagesKind;
  stampOptions.hidden = !stampKind;
  rasterOptions.hidden = kind !== "images";
  unlockOptions.hidden = kind !== "unlock" && kind !== "protect";
  const cropOptions = document.getElementById("crop-options");
  if (cropOptions) cropOptions.hidden = kind !== "crop";
  const img2pdfOptions = document.getElementById("img2pdf-options");
  if (img2pdfOptions) img2pdfOptions.hidden = kind !== "img2pdf" && kind !== "scan";
  const pdfaOptions = document.getElementById("pdfa-options");
  if (pdfaOptions) pdfaOptions.hidden = kind !== "pdfa";
  const mergeOptions = document.getElementById("merge-options");
  if (mergeOptions) mergeOptions.hidden = kind !== "merge";
  const protectFlags = document.getElementById("protect-flags");
  if (protectFlags) protectFlags.hidden = kind !== "protect";
  const signOptions = document.getElementById("sign-options");
  if (signOptions) signOptions.hidden = kind !== "sign";
  const redactOptions = document.getElementById("redact-options");
  if (redactOptions) redactOptions.hidden = kind !== "redact";
  const annotateOptions = document.getElementById("annotate-options");
  if (annotateOptions) annotateOptions.hidden = kind !== "annotate";
  const stampWm = document.getElementById("stamp-wm");
  const stampNum = document.getElementById("stamp-num");
  const stampBates = document.getElementById("stamp-bates");
  if (stampWm) stampWm.hidden = kind === "numbers" || kind === "bates";
  if (stampNum) stampNum.hidden = kind === "watermark" || kind === "bates";
  if (stampBates) stampBates.hidden = kind === "watermark" || kind === "numbers";
  const rotateBlock = document.getElementById("rotate-presets");
  const rotatePagesField = document.getElementById("rotate-pages") && document.getElementById("rotate-pages").closest(".field");
  const removeField = document.getElementById("remove-pages") && document.getElementById("remove-pages").closest(".field");
  const orderField = document.getElementById("page-order") && document.getElementById("page-order").closest(".field");
  if (rotateBlock) rotateBlock.hidden = kind === "remove";
  if (rotatePagesField) rotatePagesField.hidden = kind === "remove";
  if (removeField) removeField.hidden = kind === "rotate";
  if (orderField) orderField.hidden = kind === "rotate" || kind === "remove";
  if (kind === "numbers") {
    const box = document.getElementById("page-numbers");
    if (box) box.checked = true;
  }
  const camera = document.getElementById("img-camera");
  if (kind === "scan" && camera) {
    camera.checked = true;
    fileInput.setAttribute("capture", "environment");
  }
  const wsTitle = document.getElementById("ws-title");
  if (wsTitle) wsTitle.textContent = job.name;
  const wsFile = document.getElementById("ws-file");
  if (wsFile) wsFile.textContent = filesLine();
  const wsMark = document.getElementById("ws-mark");
  if (wsMark) wsMark.innerHTML = toolIcon(kind);
  updateLivePreview();
  const passwordLabel = document.getElementById("password-heading");
  const passwordHint = document.getElementById("password-hint");
  if (passwordLabel) {
    passwordLabel.textContent = kind === "protect" ? "New password" : "PDF password";
  }
  if (passwordHint) {
    passwordHint.textContent =
      kind === "protect"
        ? "Used once on the press to lock the file, then deleted. Keep a copy. Bindmark cannot recover it."
        : "Used once on the press, written to a short-lived file next to the job, then deleted. Bindmark will not try other passwords.";
  }
  if (accuracyNote) {
    accuracyNote.textContent = job.disclaimer || "";
    accuracyNote.hidden = !job.disclaimer;
  }
  if (runNote) runNote.hidden = true;
  if (ticketPanel) ticketPanel.dataset.berth = job.berth;
  if (jobCaption) {
    jobCaption.textContent = job.blurb || job.hint;
    jobCaption.dataset.berth = job.berth;
  }
  if (state.files.length) state.fileError = validateFiles(state.files, kind);
  syncFileUI();
  if (state.phase === "empty") renderEmpty();
  updateRunState();
  if (job.berth === "device") prefetchPdfLib();
  renderPageGrid();
}

function settleClosedTicket() {
  if (state.phase === "cancelled" || state.phase === "collected") {
    state.phase = "empty";
    state.job = null;
    state.lastStatus = "";
    setTicketRef(null);
  }
}

function setFiles(list) {
  const files = Array.from(list || []).filter(Boolean);
  state.files = files;
  state.pageCounts = [];
  state.fileError = files.length ? validateFiles(files, selectedKind()) : "";
  settleClosedTicket();
  syncFileUI();
  if (state.phase === "empty") renderEmpty();
  inspectAttachedPdfs();
  renderPageGrid();
}

function moveFile(index, dir) {
  const next = index + dir;
  if (next < 0 || next >= state.files.length) return;
  const files = state.files.slice();
  const counts = state.pageCounts.slice();
  const [file] = files.splice(index, 1);
  const [count] = counts.splice(index, 1);
  files.splice(next, 0, file);
  counts.splice(next, 0, count);
  state.files = files;
  state.pageCounts = counts;
  settleClosedTicket();
  syncFileUI();
  if (state.phase === "empty") renderEmpty();
}

function dropFile(index) {
  state.files = state.files.filter((_, i) => i !== index);
  state.pageCounts = state.pageCounts.filter((_, i) => i !== index);
  state.fileError = state.files.length ? validateFiles(state.files, selectedKind()) : "";
  if (!state.files.length) fileInput.value = "";
  settleClosedTicket();
  syncFileUI();
  if (state.phase === "empty") renderEmpty();
}

async function inspectAttachedPdfs() {
  const token = ++state.inspectToken;
  const files = state.files.slice();
  const job = JOBS[selectedKind()];
  if (!files.length || !job || job.berth !== "device") return;
  if (filesTotal() > 12 * 1024 * 1024) return;
  const needsPdf = files.some((file) => extensionOf(file.name) === ".pdf");
  if (!needsPdf) return;
  try {
    await ensurePdfLib();
    if (token !== state.inspectToken || !window.BindmarkPdf || !window.BindmarkPdf.pagesIn) return;
    const counts = [];
    for (const file of files) {
      if (extensionOf(file.name) !== ".pdf") {
        counts.push(0);
        continue;
      }
      try {
        counts.push(await window.BindmarkPdf.pagesIn(file));
      } catch {
        counts.push(0);
      }
      if (token !== state.inspectToken) return;
    }
    if (token !== state.inspectToken) return;
    state.pageCounts = counts;
    syncFileUI();
  } catch {
    /* page counts are extra; attach still works */
  }
}

/* ---------- timers ---------- */

function updateElapsed() {
  const text = formatElapsed(performance.now() - state.startedAt);
  ticket.querySelectorAll("[data-elapsed]").forEach((el) => {
    el.textContent = text;
  });
}

function startTick() {
  stopTick();
  state.tickTimer = window.setInterval(updateElapsed, 500);
}

function stopTick() {
  if (state.tickTimer) {
    window.clearInterval(state.tickTimer);
    state.tickTimer = 0;
  }
}

function stopPoll() {
  if (state.pollTimer) {
    window.clearTimeout(state.pollTimer);
    state.pollTimer = 0;
  }
}

function stopTimers() {
  stopTick();
  stopPoll();
}

/* ---------- job lifecycle ---------- */

function revealTicket() {
  if (!window.matchMedia("(max-width: 55.99rem)").matches) return;
  ticketPanel.scrollIntoView({
    behavior: reduceMotion.matches ? "auto" : "smooth",
    block: "start",
  });
}

function deviceOptions(kind) {
  if (kind === "pages" || kind === "rotate" || kind === "remove" || kind === "organize") {
    const rotate = form.querySelector('input[name="rotate"]:checked');
    return {
      rotate: rotate ? rotate.value : "0",
      rotatePages: document.getElementById("rotate-pages").value,
      remove: kind === "rotate" ? "" : document.getElementById("remove-pages").value,
      order: kind === "rotate" || kind === "remove" ? "" : document.getElementById("page-order").value,
      rotateMap: state.rotateMap || "",
    };
  }
  if (kind === "crop") {
    const margin = form.querySelector('input[name="margin"]:checked');
    return { margin: margin ? margin.value : "0" };
  }
  if (kind === "merge") {
    return { sort: state.mergeSort || "" };
  }
  if (kind === "split" || kind === "extract") {
    const mode = form.querySelector('input[name="split_mode"]:checked');
    const pack = document.getElementById("split-separate");
    return {
      mode: mode ? mode.value : "range",
      every: document.getElementById("split-every").value,
      ranges: document.getElementById("ranges").value,
      pack: pack && pack.checked ? "separate" : "",
    };
  }
  if (kind === "img2pdf" || kind === "scan") {
    return {
      paper: document.getElementById("img-paper").value,
      orientation: document.getElementById("img-orient").value,
      margin: document.getElementById("img-margin").value,
      mergeImages: document.getElementById("img-merge").checked ? "1" : "0",
    };
  }
  if (kind === "stamp" || kind === "watermark" || kind === "numbers" || kind === "bates") {
    const wm = document.querySelector("#wm-place .place.is-on");
    const np = document.querySelector("#num-place .place.is-on");
    let watermark = document.getElementById("watermark").value;
    let pageNumbers = document.getElementById("page-numbers").checked;
    let bates = document.getElementById("bates").value;
    if (kind === "watermark") {
      pageNumbers = false;
      bates = "";
      if (!String(watermark).trim()) watermark = "CONFIDENTIAL";
    }
    if (kind === "numbers") {
      watermark = "";
      bates = "";
      pageNumbers = true;
    }
    if (kind === "bates") {
      watermark = "";
      pageNumbers = false;
      if (!String(bates).trim()) bates = "EXHIBIT-";
    }
    return {
      watermark,
      pageNumbers,
      bates,
      batesStart: document.getElementById("bates-start").value,
      place: wm ? wm.dataset.place : "mm",
      numberPlace: np ? np.dataset.nplace : "bm",
      angle: document.getElementById("wm-angle").value,
      opacity: String((Number(document.getElementById("wm-opacity").value) || 18) / 100),
      numberFormat: document.getElementById("number-format").value,
    };
  }
  if (kind === "sign") {
    const canvas = document.getElementById("sign-pad");
    let signature = (document.getElementById("sign-text") || {}).value || "";
    if (canvas && state.signDirty) signature = canvas.toDataURL("image/png");
    return {
      signature,
      signWhere: (document.querySelector('input[name="sign_where"]:checked') || {}).value || "last",
    };
  }
  if (kind === "redact") {
    return { redactPages: (document.getElementById("redact-pages") || {}).value || "" };
  }
  if (kind === "annotate") {
    return { note: (document.getElementById("annotate-text") || {}).value || "" };
  }
  return {};
}

async function startDeviceJob(kind) {
  const token = ++state.token;
  stopTimers();
  if (state.xhr) {
    try {
      state.xhr.abort();
    } catch {
      /* ignore */
    }
    state.xhr = null;
  }
  state.job = { kind, bytes_in: filesTotal() };
  state.lastStatus = "running";
  state.startedAt = performance.now();
  state.pollFailures = 0;
  state.phase = "running";
  state.fileError = "";
  setTicketRef(null);
  renderActive("running", state.job);
  syncFileUI();
  startTick();
  revealTicket();
  announce("Working in this tab.");
  try {
    await ensurePdfLib();
    const jobDef = JOBS[kind] || {};
    const mapped =
      jobDef.engine === "img2pdf" || kind === "img2pdf" || kind === "scan"
        ? "images"
        : jobDef.engine || kind;
    const options = deviceOptions(kind);
    options.onProgress = (done, total, label) => {
      if (token !== state.token) return;
      const line = ticket.querySelector(".ticket-line");
      if (line && total) {
        line.textContent = `${label || "Working"} (${done} of ${total}).`;
      }
    };
    const result = await window.BindmarkPdf.run(mapped, state.files, options);
    if (token !== state.token) return;
    state.job = {
      id: "local",
      kind,
      status: "done",
      download_name: result.name,
      bytes_in: filesTotal(),
      bytes_out: result.blob.size,
      warning: result.warning,
      blob: result.blob,
    };
    state.lastStatus = "done";
    state.phase = "ready";
    stopTimers();
    renderReady(state.job);
    updateRunState();
    rememberSession(kind);
    announce("Ready to download. Nothing was uploaded.");
  } catch (error) {
    if (token !== state.token) return;
    failJob(error && error.message ? error.message : "The on-device job failed.");
  }
}

function startJob() {
  if (BUSY_PHASES.has(state.phase)) return;
  const kind = selectedKind();
  if (!state.files.length) {
    state.fileError = "Choose a file first.";
    syncFileUI();
    announce("Choose a file first.");
    return;
  }
  state.fileError = validateFiles(state.files, kind);
  if (state.fileError) {
    syncFileUI();
    announce(state.fileError);
    return;
  }

  if (kind === "protect") {
    const secret = document.getElementById("pdf-password");
    if (!secret || !secret.value.trim()) {
      state.fileError = "Set a password to lock this PDF.";
      syncFileUI();
      announce(state.fileError);
      return;
    }
  }

  if (JOBS[kind].berth === "device") {
    startDeviceJob(kind);
    return;
  }

  const data = new FormData();
  data.set("kind", (JOBS[kind] && JOBS[kind].apiKind) || kind);
  data.set("file", state.files[0], state.files[0].name);
  if (kind === "ocr" || kind === "tables") {
    data.set("lang", langSelect.value);
  }
  if (kind === "compress") {
    const preset = form.querySelector('input[name="preset"]:checked');
    data.set("preset", preset ? preset.value : "balanced");
  }
  if (kind === "ocr" && forceOcr.checked) {
    data.set("force_ocr", "1");
  }
  if (kind === "images") {
    const dpi = form.querySelector('input[name="dpi"]:checked');
    data.set("dpi", dpi ? dpi.value : "110");
    data.set("fmt", document.getElementById("img-fmt").value || "png");
  }
  if (kind === "unlock" || kind === "protect") {
    data.set("password", document.getElementById("pdf-password").value || "");
  }
  if (kind === "protect") {
    data.set("deny_print", document.getElementById("deny-print").checked ? "1" : "0");
    data.set("deny_modify", document.getElementById("deny-modify").checked ? "1" : "0");
    data.set("deny_extract", document.getElementById("deny-extract").checked ? "1" : "0");
  }
  if (kind === "pdfa") {
    const level = form.querySelector('input[name="pdfa"]:checked');
    data.set("pdfa", level ? level.value : "2");
  }
  if (kind === "images" && document.getElementById("extract-embedded") && document.getElementById("extract-embedded").checked) {
    data.set("kind", "extractimg");
  }

  const token = ++state.token;
  stopTimers();
  if (state.xhr) {
    try {
      state.xhr.abort();
    } catch {
      /* ignore */
    }
    state.xhr = null;
  }
  state.job = null;
  state.lastStatus = "";
  state.startedAt = performance.now();
  state.pollFailures = 0;
  state.phase = "uploading";
  state.fileError = "";
  setTicketRef(null);
  renderUploading(0);
  syncFileUI();
  startTick();
  revealTicket();
  announce("Uploading file.");

  const xhr = new XMLHttpRequest();
  state.xhr = xhr;
  xhr.open("POST", "/api/jobs");
  xhr.upload.addEventListener("progress", (event) => {
    if (token !== state.token) return;
    if (!event.lengthComputable || !event.total) return;
    const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
    updateUploadProgress(pct);
  });
  xhr.addEventListener("load", () => {
    if (token !== state.token) return;
    state.xhr = null;
    let payload = null;
    try {
      payload = JSON.parse(xhr.responseText);
    } catch {
      payload = null;
    }
    if (xhr.status >= 200 && xhr.status < 300 && payload && payload.id) {
      state.job = payload;
      state.lastStatus = "queued";
      state.phase = "queued";
      setTicketRef(payload);
      renderActive("queued", payload);
      updateRunState();
      rememberSession(kind);
      announce("Job queued.");
      schedulePoll(token, 700);
    } else {
      failJob(detailMessage(payload, xhr.status));
    }
  });
  xhr.addEventListener("error", () => {
    if (token !== state.token) return;
    state.xhr = null;
    failJob("Could not reach the job server. Check your connection and try again.");
  });
  xhr.addEventListener("abort", () => {
    if (state.xhr === xhr) state.xhr = null;
  });
  xhr.send(data);
}

function schedulePoll(token, delay = 800) {
  stopPoll();
  state.pollTimer = window.setTimeout(() => pollJob(token), delay);
}

async function pollJob(token) {
  if (token !== state.token || !state.job) return;
  const jobId = state.job.id;
  let response;
  try {
    response = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  } catch {
    if (token !== state.token) return;
    state.pollFailures += 1;
    if (state.pollFailures <= 4) {
      schedulePoll(token, 1500 * state.pollFailures);
      return;
    }
    failJob("Lost contact with the job server. Check your connection and try again.");
    return;
  }
  if (token !== state.token) return;
  state.pollFailures = 0;

  if (response.status === 404) {
    failJob("This ticket is gone. The file was deleted.");
    return;
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    failJob(detailMessage(payload, response.status));
    return;
  }
  if (token !== state.token || !payload) return;
  state.job = payload;

  if (payload.status === "queued") {
    if (state.lastStatus !== "queued") {
      state.lastStatus = "queued";
      state.phase = "queued";
      renderActive("queued", payload);
      updateRunState();
    }
    schedulePoll(token, 900);
    return;
  }
  if (payload.status === "running") {
    if (state.lastStatus !== "running") {
      state.lastStatus = "running";
      state.phase = "running";
      renderActive("running", payload);
      updateRunState();
      announce("Job running.");
    }
    schedulePoll(token, 650);
    return;
  }
  if (payload.status === "error") {
    failJob(payload.error || "The engine stopped without a file.");
    return;
  }
  if (payload.status === "done") {
    state.lastStatus = "done";
    state.phase = "ready";
    stopTimers();
    renderReady(payload);
    updateRunState();
    announce("Ready to download. The file is deleted after download.");
    return;
  }
  schedulePoll(token);
}

function failJob(message) {
  stopTimers();
  state.xhr = null;
  state.phase = "error";
  state.lastStatus = "error";
  if (state.job && state.job.id && state.job.id !== "local") {
    setTicketRef(state.job);
  } else {
    setTicketRef(null);
  }
  state.job = null;
  renderError(message);
  updateRunState();
  announce(`Job failed. ${sentence(message)}`);
}

function finishCancelled(message) {
  stopTimers();
  state.phase = "cancelled";
  state.lastStatus = "";
  state.job = null;
  setTicketRef(null);
  renderCancelled(message);
  updateRunState();
  announce("Job cancelled.");
}

async function cancelJob() {
  const phase = state.phase;
  if (phase === "uploading" || (phase === "running" && state.job && state.job.id === "local")) {
    state.token += 1;
    stopTimers();
    if (state.xhr) {
      try {
        state.xhr.abort();
      } catch {
        /* ignore */
      }
      state.xhr = null;
    }
    finishCancelled(
      phase === "uploading"
        ? "The upload was stopped. Nothing was kept."
        : "The on-device job was cancelled. Nothing was uploaded.",
    );
    return;
  }
  if (phase !== "queued" && phase !== "running") return;
  const jobId = state.job && state.job.id;
  const token = ++state.token;
  stopTimers();
  const cancelBtn = ticket.querySelector("#cancel-btn");
  if (cancelBtn) {
    cancelBtn.disabled = true;
    cancelBtn.textContent = "Cancelling…";
  }
  let cleared = false;
  if (jobId && jobId !== "local") {
    try {
      const response = await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, {
        method: "DELETE",
      });
      cleared = response.ok || response.status === 404;
    } catch {
      cleared = false;
    }
  }
  if (token !== state.token) return;
  finishCancelled(
    cleared
      ? "The job was cancelled and the file was deleted from the server."
      : "The job was cancelled here. The server clears the file on its own.",
  );
}

function triggerSave(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  link.hidden = true;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function downloadFile() {
  if (state.phase !== "ready" || !state.job) return;
  const job = state.job;
  if (job.blob) {
    triggerSave(job.blob, job.download_name || "download.pdf");
    state.phase = "collected";
    state.lastStatus = "collected";
    state.job = null;
    stopTimers();
    setTicketRef(null);
    renderCollected(job);
    updateRunState();
    announce("Download complete. Nothing was uploaded.");
    return;
  }
  const token = state.token;
  state.phase = "downloading";
  renderDownloading(job);
  updateRunState();
  announce("Downloading file.");

  let response;
  try {
    response = await fetch(
      `/api/jobs/${encodeURIComponent(job.id)}/download`,
      { cache: "no-store" },
    );
  } catch {
    if (token !== state.token) return;
    state.phase = "ready";
    renderReady(
      job,
      "Could not reach the server. Check your connection, then download again.",
    );
    updateRunState();
    return;
  }
  if (token !== state.token) return;

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    if (response.status === 404 || response.status === 410) {
      failJob(
        response.status === 410
          ? "The file was already deleted. It expired or was downloaded already."
          : "This ticket is gone. The file was deleted.",
      );
      return;
    }
    state.phase = "ready";
    renderReady(job, detailMessage(payload, response.status));
    updateRunState();
    return;
  }

  let blob;
  try {
    blob = await response.blob();
  } catch {
    if (token !== state.token) return;
    state.phase = "ready";
    renderReady(
      job,
      "The download was interrupted. Check your connection, then download again.",
    );
    updateRunState();
    return;
  }
  if (token !== state.token) return;

  triggerSave(blob, job.download_name || "download");
  state.phase = "collected";
  state.lastStatus = "collected";
  state.job = null;
  stopTimers();
  setTicketRef(null);
  renderCollected(job);
  updateRunState();
  announce("Download complete. The file was deleted from the server.");
}

async function discardJob() {
  if (state.phase !== "ready" || !state.job) return;
  const job = state.job;
  const token = ++state.token;
  stopTimers();
  if (job.id && job.id !== "local") {
    try {
      await fetch(`/api/jobs/${encodeURIComponent(job.id)}`, { method: "DELETE" });
    } catch {
      /* the TTL sweep still clears it */
    }
  }
  if (token !== state.token) return;
  resetForm();
  announce(
    job.blob
      ? "File discarded. Nothing was uploaded."
      : "File discarded and deleted from the server.",
  );
}

function resetForm() {
  state.token += 1;
  stopTimers();
  if (state.xhr) {
    try {
      state.xhr.abort();
    } catch {
      /* ignore */
    }
    state.xhr = null;
  }
  state.phase = "empty";
  state.job = null;
  state.lastStatus = "";
  state.files = [];
  state.fileError = "";
  fileInput.value = "";
  const password = document.getElementById("pdf-password");
  if (password) password.value = "";
  setTicketRef(null);
  syncKind();
  if (window.matchMedia("(max-width: 55.99rem)").matches) {
    form.scrollIntoView({
      behavior: reduceMotion.matches ? "auto" : "smooth",
      block: "start",
    });
  }
  const checked = form.querySelector('input[name="kind"]:checked');
  if (checked) checked.focus({ preventScroll: true });
}

function clearTicket() {
  if (BUSY_PHASES.has(state.phase)) return;
  state.token += 1;
  stopTimers();
  state.phase = "empty";
  state.job = null;
  state.lastStatus = "";
  setTicketRef(null);
  renderEmpty();
  updateRunState();
  announce("Ticket cleared.");
}

function retryJob() {
  if (BUSY_PHASES.has(state.phase)) return;
  if (!state.files.length || state.fileError) return;
  startJob();
}

function pickKind(kind) {
  const radio = form.querySelector(`input[name="kind"][value="${kind}"]`);
  if (!radio) return;
  radio.checked = true;
  syncKind();
  radio.focus({ preventScroll: true });
}

/* ---------- events ---------- */

form.addEventListener("change", (event) => {
  if (event.target.name === "kind") syncKind();
  else updateLivePreview();
  if (event.target.id === "img-camera") {
    fileInput.setAttribute("capture", event.target.checked ? "environment" : "");
    if (!event.target.checked) fileInput.removeAttribute("capture");
  }
});

document.querySelectorAll("#sort-az, #sort-za").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.mergeSort = btn.id === "sort-az" ? "az" : "za";
    const files = state.files.slice().sort((a, b) =>
      btn.id === "sort-az" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name),
    );
    setFiles(files);
  });
});

document.addEventListener("click", (event) => {
  const place = event.target.closest(".place");
  if (!place) return;
  const grid = place.parentElement;
  if (!grid) return;
  grid.querySelectorAll(".place").forEach((el) => el.classList.remove("is-on"));
  place.classList.add("is-on");
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  startJob();
});

form.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    if (!runButton.disabled) form.requestSubmit();
  }
});

fileInput.addEventListener("change", () => {
  if (BUSY_PHASES.has(state.phase)) return;
  const picked = fileInput.files ? Array.from(fileInput.files) : [];
  if (!picked.length) return;
  const job = JOBS[selectedKind()];
  if (job.multiple && state.files.length) {
    setFiles(state.files.concat(picked));
  } else {
    setFiles(picked);
  }
});

fileRemove.addEventListener("click", () => {
  if (BUSY_PHASES.has(state.phase)) return;
  fileInput.value = "";
  setFiles([]);
  fileInput.focus();
});

if (fileList) {
  fileList.addEventListener("click", (event) => {
    if (BUSY_PHASES.has(state.phase)) return;
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (!button) return;
    if (button.dataset.move != null && button.dataset.dir != null) {
      moveFile(Number.parseInt(button.dataset.move, 10), Number.parseInt(button.dataset.dir, 10));
      return;
    }
    if (button.dataset.drop != null) {
      dropFile(Number.parseInt(button.dataset.drop, 10));
    }
  });
}

if (fileClear) {
  fileClear.addEventListener("click", () => {
    if (BUSY_PHASES.has(state.phase)) return;
    fileInput.value = "";
    setFiles([]);
    fileInput.focus();
  });
}

document.querySelectorAll("[data-stamp]").forEach((chip) => {
  chip.addEventListener("click", () => {
    const field = document.getElementById("watermark");
    if (!field) return;
    field.value = chip.dataset.stamp || "";
    document.querySelectorAll("[data-stamp]").forEach((el) => {
      el.classList.toggle("is-on", el === chip);
    });
    field.focus();
  });
});

const watermarkField = document.getElementById("watermark");
if (watermarkField) {
  watermarkField.addEventListener("input", () => {
    const value = watermarkField.value.trim();
    document.querySelectorAll("[data-stamp]").forEach((el) => {
      el.classList.toggle("is-on", el.dataset.stamp === value);
    });
  });
}

if (historyList) {
  historyList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-kind]");
    if (!button || BUSY_PHASES.has(state.phase)) return;
    pickKind(button.dataset.kind);
  });
}

if (historyClear) {
  historyClear.addEventListener("click", () => {
    writeHistory([]);
    renderHistory();
    announce("Recent list cleared.");
  });
}

ticket.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  switch (button.id) {
    case "download-btn":
      downloadFile();
      break;
    case "discard-btn":
      discardJob();
      break;
    case "cancel-btn":
      cancelJob();
      break;
    case "retry-btn":
      retryJob();
      break;
    case "clear-btn":
      clearTicket();
      break;
    case "again-btn":
      resetForm();
      break;
    default:
      break;
  }
});

function draggingFiles(event) {
  const transfer = event.dataTransfer;
  if (!transfer) return false;
  if (transfer.types && Array.from(transfer.types).includes("Files")) return true;
  return false;
}

let dragDepth = 0;

dropzone.addEventListener("dragenter", (event) => {
  if (BUSY_PHASES.has(state.phase) || !draggingFiles(event)) return;
  event.preventDefault();
  dragDepth += 1;
  dropzone.classList.add("is-dragging");
});

dropzone.addEventListener("dragover", (event) => {
  if (BUSY_PHASES.has(state.phase) || !draggingFiles(event)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
});

dropzone.addEventListener("dragleave", (event) => {
  if (!draggingFiles(event)) return;
  dragDepth = Math.max(0, dragDepth - 1);
  if (dragDepth === 0) dropzone.classList.remove("is-dragging");
});

dropzone.addEventListener("drop", (event) => {
  if (!draggingFiles(event)) return;
  event.preventDefault();
  dragDepth = 0;
  dropzone.classList.remove("is-dragging");
  if (BUSY_PHASES.has(state.phase)) return;
  const dropped = event.dataTransfer.files ? Array.from(event.dataTransfer.files) : [];
  if (!dropped.length) return;
  const job = JOBS[selectedKind()];
  if (job.multiple && state.files.length) {
    setFiles(state.files.concat(dropped));
  } else {
    setFiles(job.multiple ? dropped : dropped.slice(0, 1));
  }
});

["dragover", "drop"].forEach((type) => {
  window.addEventListener(type, (event) => {
    if (draggingFiles(event)) event.preventDefault();
  });
});

async function loadLimits() {
  try {
    const response = await fetch("/health", {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return;
    const info = await response.json();
    if (Number.isFinite(info.max_upload_bytes) && info.max_upload_bytes > 0) {
      state.maxBytes = info.max_upload_bytes;
    }
    if (Number.isFinite(info.job_ttl_seconds) && info.job_ttl_seconds > 0) {
      state.ttlSeconds = info.job_ttl_seconds;
    }
    syncLimitsCopy();
    if (state.files.length) state.fileError = validateFiles(state.files, selectedKind());
    syncKind();
  } catch {
    /* defaults stand */
  }
}

function updateLivePreview() {
  const box = document.getElementById("live-preview");
  const svg = document.getElementById("preview-svg");
  if (!box || !svg) return;
  const kind = selectedKind();
  if (!["crop", "stamp", "watermark", "numbers", "pages", "rotate"].includes(kind)) {
    box.hidden = true;
    svg.replaceChildren();
    return;
  }
  box.hidden = false;
  const ns = "http://www.w3.org/2000/svg";
  const el = (name, attrs) => {
    const node = document.createElementNS(ns, name);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  };
  svg.replaceChildren();
  const page = el("rect", {
    x: "20",
    y: "16",
    width: "120",
    height: "168",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.5",
  });
  svg.appendChild(page);
  if (kind === "crop") {
    const margin = Number((form.querySelector('input[name="margin"]:checked') || {}).value || 0);
    const inset = Math.min(36, 8 + margin / 3);
    svg.appendChild(
      el("rect", {
        x: String(20 + inset),
        y: String(16 + inset),
        width: String(120 - inset * 2),
        height: String(168 - inset * 2),
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "1",
        "stroke-dasharray": "3 3",
      }),
    );
  }
  if (kind === "pages" || kind === "rotate") {
    const rotate = Number((form.querySelector('input[name="rotate"]:checked') || {}).value || 0);
    page.setAttribute("transform", `rotate(${rotate} 80 100)`);
  }
  if (kind === "stamp" || kind === "watermark" || kind === "numbers") {
    const mark = (document.getElementById("watermark") || {}).value || "MARK";
    const angle = Number((document.getElementById("wm-angle") || {}).value || 32);
    const opacity = (Number((document.getElementById("wm-opacity") || {}).value || 18) / 100).toFixed(2);
    const text = el("text", {
      x: "80",
      y: "108",
      "text-anchor": "middle",
      "font-size": "14",
      fill: "currentColor",
      opacity,
      transform: `rotate(${angle} 80 100)`,
    });
    text.textContent = String(mark).slice(0, 18) || "MARK";
    svg.appendChild(text);
    if (document.getElementById("page-numbers") && document.getElementById("page-numbers").checked) {
      const nums = el("text", {
        x: "80",
        y: "172",
        "text-anchor": "middle",
        "font-size": "8",
        fill: "currentColor",
      });
      nums.textContent = "Page 1 of n";
      svg.appendChild(nums);
    }
  }
}

function applyStation(station) {
  const next = station || "all";
  document.querySelectorAll("[data-station-tab]").forEach((btn) => {
    const on = btn.dataset.stationTab === next;
    btn.setAttribute("aria-selected", on ? "true" : "false");
    btn.classList.toggle("is-active", on);
  });
  document.querySelectorAll(".job").forEach((row) => {
    const input = row.querySelector('input[name="kind"]');
    const job = input && JOBS[input.value];
    row.hidden = !job || !stationMatch(job, next);
  });
  document.querySelectorAll(".jobs").forEach((group) => {
    group.hidden = ![...group.querySelectorAll(".job")].some((row) => !row.hidden);
  });
  document.querySelectorAll(".tool-card").forEach((card) => {
    const job = JOBS[card.dataset.kind];
    card.hidden = !job || !stationMatch(job, next);
  });
}

function stationMatch(job, next) {
  if (next === "all") return true;
  if (next === "device") return job.berth === "device";
  return job.station === next;
}

const TOOL_SLUGS = {
  merge: "merge-pdf",
  split: "split-pdf",
  remove: "remove-pdf-pages",
  extract: "extract-pdf-pages",
  organize: "organize-pdf",
  scan: "scan-to-pdf",
  reverse: "reverse-pdf-pages",
  compress: "compress-pdf",
  repair: "repair-pdf",
  ocr: "ocr-searchable-pdf",
  grayscale: "grayscale-pdf",
  img2pdf: "jpg-to-pdf",
  word2pdf: "word-to-pdf",
  ppt2pdf: "powerpoint-to-pdf",
  xls2pdf: "excel-to-pdf",
  html2pdf: "html-to-pdf",
  images: "pdf-to-jpg",
  docx: "pdf-to-word",
  pptx: "pdf-to-powerpoint",
  tables: "pdf-to-excel-tables",
  pdfa: "pdf-to-pdfa",
  extractimg: "extract-pdf-images",
  text: "pdf-to-text",
  rotate: "rotate-pdf",
  numbers: "add-page-numbers",
  watermark: "add-watermark",
  crop: "crop-pdf",
  annotate: "add-text-to-pdf",
  bates: "bates-numbering",
  forms: "add-pdf-form-fields",
  unlock: "unlock-pdf",
  protect: "protect-pdf",
  redact: "redact-pdf",
  compare: "compare-pdf",
  sign: "sign-pdf",
  flatten: "flatten-pdf",
};

const SLUG_TO_KIND = Object.fromEntries(
  Object.entries(TOOL_SLUGS).map(([kind, slug]) => [slug, kind]),
);

function kindFromLocation() {
  const slug = location.pathname.replace(/^\/+|\/+$/g, "");
  if (slug && SLUG_TO_KIND[slug]) return SLUG_TO_KIND[slug];
  const hash = location.hash.replace(/^#\/?/, "");
  if (hash && JOBS[hash]) return hash;
  if (document.body.dataset.tool && JOBS[document.body.dataset.tool]) {
    return document.body.dataset.tool;
  }
  return "";
}

function toolHref(kind) {
  const slug = TOOL_SLUGS[kind];
  return slug ? `/${slug}` : "/";
}

function showCatalog() {
  const catalog = document.getElementById("catalog");
  const work = document.getElementById("work");
  if (catalog) catalog.hidden = false;
  if (work) work.hidden = true;
  const faq = document.querySelector(".seo-faq");
  if (faq) faq.hidden = false;
  if (location.pathname !== "/" || location.hash) {
    history.replaceState(null, "", "/");
  }
}

function showWorkspace(kind) {
  const catalog = document.getElementById("catalog");
  const work = document.getElementById("work");
  if (catalog) catalog.hidden = true;
  if (work) work.hidden = false;
  const faq = document.querySelector(".seo-faq");
  if (faq) faq.hidden = true;
  const radio = form.querySelector(`input[name="kind"][value="${kind}"]`);
  if (radio) {
    radio.checked = true;
    syncKind();
  }
  const href = toolHref(kind);
  if (href !== "/" && location.pathname.replace(/\/$/, "") !== href) {
    history.replaceState(null, "", href);
  }
  work.scrollIntoView({ block: "start" });
}

const TOOL_ICONS = {
  merge:
    '<rect x="5" y="6" width="12" height="16" rx="1"/><rect x="15" y="10" width="12" height="16" rx="1"/><path d="M11 14h8"/>',
  split:
    '<rect x="6" y="6" width="20" height="20" rx="1"/><path d="M16 6v20M10 16h12"/>',
  pages:
    '<rect x="7" y="5" width="13" height="17" rx="1"/><path d="M11 10h5M11 14h5M20 11l4 4-4 4"/>',
  reverse:
    '<path d="M8 10h16M8 16h16M8 22h10"/><path d="M22 19l4 3-4 3"/>',
  crop:
    '<path d="M8 4v16h16"/><path d="M4 8h16v16"/><rect x="8" y="8" width="12" height="12"/>',
  compare:
    '<rect x="4" y="7" width="11" height="18" rx="1"/><rect x="17" y="7" width="11" height="18" rx="1"/><path d="M15 16h2"/>',
  stamp:
    '<rect x="6" y="8" width="20" height="16" rx="1"/><path d="M10 16h12M10 20h8" transform="rotate(-18 16 16)"/>',
  img2pdf:
    '<rect x="5" y="8" width="14" height="14" rx="1"/><path d="M8 18l3-4 3 3 2-2 3 4"/><rect x="16" y="5" width="11" height="14" rx="1"/>',
  ocr:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><path d="M11 11h10M11 16h10M11 21h6"/>',
  tables:
    '<rect x="6" y="7" width="20" height="18" rx="1"/><path d="M6 13h20M6 19h20M13 7v18M19 7v18"/>',
  compress:
    '<rect x="8" y="5" width="16" height="22" rx="1"/><path d="M12 14h8M16 10v8"/>',
  docx:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><path d="M11 12h10M11 16h8M11 20h6"/>',
  images:
    '<rect x="5" y="8" width="22" height="16" rx="1"/><circle cx="12" cy="14" r="2"/><path d="M8 20l5-5 4 4 3-3 4 4"/>',
  extractimg:
    '<rect x="6" y="8" width="14" height="14" rx="1"/><path d="M18 12h8v12H10v-4"/><path d="M22 16l4 4-4 4"/>',
  text:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><path d="M11 11h10M11 16h10M11 21h7"/>',
  repair:
    '<rect x="7" y="6" width="18" height="20" rx="1"/><path d="M12 16l3 3 6-7"/>',
  pdfa:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><path d="M11 22V10h4a3 3 0 0 1 0 6h-4"/>',
  grayscale:
    '<circle cx="12" cy="16" r="6"/><circle cx="20" cy="16" r="6" fill="currentColor" opacity=".35"/>',
  unlock:
    '<rect x="9" y="14" width="14" height="10" rx="1"/><path d="M12 14V10a4 4 0 0 1 8 0"/>',
  protect:
    '<rect x="9" y="14" width="14" height="10" rx="1"/><path d="M12 14V10a4 4 0 0 1 8 0v4"/>',
  flatten:
    '<rect x="6" y="8" width="20" height="6" rx="1"/><rect x="6" y="16" width="20" height="8" rx="1"/>',
  office:
    '<rect x="6" y="7" width="20" height="18" rx="1"/><path d="M10 12h12M10 16h12M10 20h8"/>',
  pptx:
    '<rect x="5" y="8" width="22" height="14" rx="1"/><path d="M12 12l8 3-8 3z"/>',
  watermark:
    '<rect x="6" y="8" width="20" height="16" rx="1"/><path d="M9 20l14-10"/>',
  numbers:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><path d="M12 12h8M12 17h5"/><path d="M11 22h4"/>',
  rotate:
    '<rect x="8" y="7" width="14" height="18" rx="1"/><path d="M22 9a8 8 0 1 1-3-5"/><path d="M22 4v5h-5"/>',
  remove:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><path d="M11 12l10 10M21 12L11 22"/>',
  extract:
    '<rect x="5" y="7" width="13" height="18" rx="1"/><rect x="14" y="10" width="13" height="15" rx="1"/>',
  organize:
    '<rect x="5" y="8" width="10" height="14" rx="1"/><rect x="17" y="8" width="10" height="14" rx="1"/><path d="M10 26h12"/>',
  scan:
    '<rect x="6" y="8" width="20" height="16" rx="1"/><path d="M10 16h12M6 12h20"/>',
  word2pdf:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><path d="M11 12h10M11 16h8"/>',
  ppt2pdf:
    '<rect x="5" y="8" width="22" height="14" rx="1"/><path d="M12 12l7 3-7 3z"/>',
  xls2pdf:
    '<rect x="6" y="7" width="20" height="18" rx="1"/><path d="M6 13h20M6 19h20M13 7v18"/>',
  html2pdf:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><path d="M12 12l3 8 3-8"/>',
  sign:
    '<path d="M6 22c4-8 8-4 10 0 3-8 7-10 10-6"/><path d="M6 26h20"/>',
  redact:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><rect x="10" y="12" width="12" height="8" fill="currentColor"/>',
  annotate:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><path d="M11 12h10M11 17h6"/>',
  forms:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><rect x="11" y="12" width="10" height="5"/><rect x="11" y="19" width="10" height="5"/>',
  bates:
    '<rect x="7" y="5" width="18" height="22" rx="1"/><path d="M11 22V11h3a3 3 0 0 1 0 6h-3"/>',
};

function toolIcon(kind) {
  const inner = TOOL_ICONS[kind] || TOOL_ICONS.ocr;
  return `<svg viewBox="0 0 32 32" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

function catalogKinds() {
  const seen = new Set();
  const keys = [];
  CATALOG_ORDER.forEach((kind) => {
    const job = JOBS[kind];
    if (!job || job.catalog === false || seen.has(kind)) return;
    seen.add(kind);
    keys.push(kind);
  });
  Object.keys(JOBS).forEach((kind) => {
    if (JOBS[kind].catalog === false || seen.has(kind)) return;
    keys.push(kind);
  });
  return keys;
}

function renderCatalog() {
  const grid = document.getElementById("tool-grid");
  if (!grid) return;
  grid.innerHTML = "";
  catalogKinds().forEach((kind) => {
    const job = JOBS[kind];
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tool-card";
    btn.dataset.kind = kind;
    btn.dataset.berth = job.berth;
    const where = job.berth === "device" ? "Local" : "Press";
    btn.innerHTML = `<span class="tool-mark" aria-hidden="true">${toolIcon(kind)}</span><span class="tool-card-copy"><strong>${escapeHtml(job.name)}</strong><span>${escapeHtml(job.blurb)}</span><span class="exec-badge is-${job.berth === "device" ? "local" : "edge"}">${where}</span></span>`;
    btn.addEventListener("click", () => {
      showWorkspace(kind);
    });
    grid.appendChild(btn);
  });
}

function ensureJobRadios() {
  const desk = document.querySelector(".jobs--desk");
  const press = document.querySelector(".jobs--press");
  if (!desk || !press) return;
  Object.keys(JOBS).forEach((kind) => {
    if (form.querySelector(`input[name="kind"][value="${kind}"]`)) return;
    const job = JOBS[kind];
    const label = document.createElement("label");
    label.className = "job";
    label.dataset.berth = job.berth;
    label.innerHTML = `<input type="radio" name="kind" value="${escapeHtml(kind)}" /><span class="job-body"><strong>${escapeHtml(job.name)}</strong></span>`;
    (job.berth === "device" ? desk : press).appendChild(label);
  });
}

function decorateJobIcons() {
  document.querySelectorAll(".job").forEach((row) => {
    const input = row.querySelector('input[name="kind"]');
    if (!input || row.querySelector(".tool-mark")) return;
    const mark = document.createElement("span");
    mark.className = "tool-mark job-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.innerHTML = toolIcon(input.value);
    row.insertBefore(mark, row.querySelector(".job-body"));
  });
}

function initCatalog() {
  ensureJobRadios();
  renderCatalog();
  decorateJobIcons();
  const back = document.getElementById("ws-back");
  if (back) back.addEventListener("click", showCatalog);
  const brand = document.getElementById("brand-home");
  if (brand) {
    brand.addEventListener("click", (event) => {
      event.preventDefault();
      applyStation("all");
      showCatalog();
    });
  }
  document.querySelectorAll(".mast-nav [data-station-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyStation(btn.dataset.stationTab);
      showCatalog();
    });
  });
  const boot = kindFromLocation();
  if (boot) showWorkspace(boot);
  else showCatalog();
  window.addEventListener("popstate", () => {
    const next = kindFromLocation();
    if (next) showWorkspace(next);
    else showCatalog();
  });
}

function initCmdk() {
  const overlay = document.getElementById("cmdk");
  const input = document.getElementById("cmdk-input");
  const list = document.getElementById("cmdk-list");
  const openBtn = document.getElementById("cmdk-open");
  if (!overlay || !input || !list) return;
  let active = 0;
  function items() {
    const q = input.value.trim().toLowerCase();
    return catalogKinds().filter((kind) => {
      const job = JOBS[kind];
      const hay = `${job.name} ${job.blurb} ${kind}`.toLowerCase();
      return !q || hay.includes(q);
    });
  }
  function paint() {
    const keys = items();
    if (active >= keys.length) active = 0;
    list.innerHTML = keys
      .map(
        (kind, i) =>
          `<li><button type="button" class="${i === active ? "is-active" : ""}" data-kind="${kind}"><span class="tool-mark">${toolIcon(kind)}</span>${escapeHtml(JOBS[kind].name)}</button></li>`,
      )
      .join("");
  }
  function open() {
    overlay.hidden = false;
    input.value = "";
    active = 0;
    paint();
    input.focus();
  }
  function close() {
    overlay.hidden = true;
  }
  function choose(kind) {
    close();
    showWorkspace(kind);
  }
  if (openBtn) openBtn.addEventListener("click", open);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  list.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-kind]");
    if (btn) choose(btn.dataset.kind);
  });
  input.addEventListener("input", () => {
    active = 0;
    paint();
  });
  input.addEventListener("keydown", (event) => {
    const keys = items();
    if (event.key === "ArrowDown") {
      event.preventDefault();
      active = (active + 1) % Math.max(keys.length, 1);
      paint();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      active = (active - 1 + keys.length) % Math.max(keys.length, 1);
      paint();
    } else if (event.key === "Enter" && keys[active]) {
      event.preventDefault();
      choose(keys[active]);
    } else if (event.key === "Escape") {
      close();
    }
  });
  window.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (overlay.hidden) open();
      else close();
    }
  });
}

async function ensurePdfJs() {
  if (window.pdfjsLib) return window.pdfjsLib;
  await loadScript("/vendor/pdf.min.js");
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.min.js";
  }
  return window.pdfjsLib;
}

async function renderPageGrid() {
  const grid = document.getElementById("page-grid");
  if (!grid) return;
  const kind = selectedKind();
  const file = state.files[0];
  const want =
    ["pages", "split", "extract", "remove", "organize"].includes(kind) &&
    file &&
    extensionOf(file.name) === ".pdf";
  if (!want) {
    grid.hidden = true;
    grid.innerHTML = "";
    return;
  }
  try {
    const pdfjs = await ensurePdfJs();
    if (!pdfjs) return;
    const data = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data }).promise;
    grid.innerHTML = "";
    grid.hidden = false;
    const max = Math.min(pdf.numPages, 40);
    for (let n = 1; n <= max; n += 1) {
      const page = await pdf.getPage(n);
      const viewport = page.getViewport({ scale: 0.28 });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "page-tile";
      btn.dataset.page = String(n);
      btn.appendChild(canvas);
      const label = document.createElement("span");
      label.className = "page-n";
      label.textContent = String(n);
      btn.appendChild(label);
      btn.addEventListener("click", () => {
        btn.classList.toggle("is-off");
        const off = [...grid.querySelectorAll(".page-tile.is-off")].map((el) => el.dataset.page);
        const on = [...grid.querySelectorAll(".page-tile")].filter((el) => !el.classList.contains("is-off"));
        if (kind === "pages" || kind === "remove" || kind === "organize") {
          document.getElementById("remove-pages").value = off.join(",");
        } else if (kind !== "merge") {
          document.getElementById("ranges").value = on.map((el) => el.dataset.page).join(",");
        }
      });
      li.appendChild(btn);
      grid.appendChild(li);
    }
  } catch {
    grid.hidden = true;
  }
}

function initSignPad() {
  const canvas = document.getElementById("sign-pad");
  const clear = document.getElementById("sign-clear");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.strokeStyle = "#18181b";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  let drawing = false;
  const point = (event) => {
    const rect = canvas.getBoundingClientRect();
    const touch = event.touches && event.touches[0];
    const src = touch || event;
    return {
      x: ((src.clientX - rect.left) / rect.width) * canvas.width,
      y: ((src.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  const start = (event) => {
    event.preventDefault();
    drawing = true;
    const at = point(event);
    ctx.beginPath();
    ctx.moveTo(at.x, at.y);
  };
  const move = (event) => {
    if (!drawing) return;
    event.preventDefault();
    const at = point(event);
    ctx.lineTo(at.x, at.y);
    ctx.stroke();
    state.signDirty = true;
  };
  const end = () => {
    drawing = false;
  };
  canvas.addEventListener("pointerdown", start);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointerleave", end);
  if (clear) {
    clear.addEventListener("click", () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      state.signDirty = false;
    });
  }
}

function initStations() {
  const nav = document.getElementById("stations");
  if (!nav) return;
  nav.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-station-tab]");
    if (!btn) return;
    applyStation(btn.dataset.stationTab);
  });
  applyStation("all");
}

initTheme();
initStations();
initSignPad();
initCatalog();
initCmdk();
initInfoDialog();
syncLimitsCopy();
syncKind();
renderEmpty();
renderHistory();
loadLimits();
idlePrefetchPdfLib();
