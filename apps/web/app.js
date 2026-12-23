const form = document.getElementById("job-form");
const ticketPanel = document.getElementById("ticket-panel");
const ticket = document.getElementById("ticket");
const ticketRef = document.getElementById("ticket-ref");
const announcer = document.getElementById("announcer");
const runButton = document.getElementById("run");
const fileInput = document.getElementById("file");
const fileHint = document.getElementById("file-hint");
const fileError = document.getElementById("file-error");
const dropzone = document.getElementById("dropzone");
const dropzonePick = document.getElementById("dropzone-pick");
const fileCard = document.getElementById("file-card");
const fileBadge = document.getElementById("file-badge");
const fileName = document.getElementById("file-name");
const fileMeta = document.getElementById("file-meta");
const fileRemove = document.getElementById("file-remove");
const ocrOptions = document.getElementById("ocr-options");
const compressOptions = document.getElementById("compress-options");
const forceOcrLabel = document.getElementById("force-ocr-label");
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
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

const DEFAULT_MAX_BYTES = 40 * 1024 * 1024;
const DEFAULT_TTL_SECONDS = 900;
const THEME_KEY = "pdfpaywallfree-theme";

const JOBS = {
  ocr: {
    name: "Searchable PDF",
    run: "Make searchable PDF",
    result: "A PDF with a selectable, searchable text layer",
    accepts: "PDF, JPEG, PNG or TIFF",
    hint: "PDF, JPEG, PNG, or TIFF.",
    accept:
      ".pdf,.png,.jpg,.jpeg,.tif,.tiff,application/pdf,image/png,image/jpeg,image/tiff",
    extensions: [".pdf", ".png", ".jpg", ".jpeg", ".tif", ".tiff"],
    limitText: "Up to 5 minutes",
  },
  tables: {
    name: "Tables to Excel and CSV",
    run: "Extract tables",
    result: "A zip with Excel (.xlsx) and CSV files for each table",
    accepts: "PDF, JPEG, PNG or TIFF",
    hint: "PDF or a photo of a table, receipt, or statement.",
    accept:
      ".pdf,.png,.jpg,.jpeg,.tif,.tiff,application/pdf,image/png,image/jpeg,image/tiff",
    extensions: [".pdf", ".png", ".jpg", ".jpeg", ".tif", ".tiff"],
    limitText: "Up to 5 minutes",
  },
  compress: {
    name: "Smart compression",
    run: "Compress this PDF",
    result: "A smaller PDF, no watermark",
    accepts: "PDF only",
    hint: "PDF only.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 90 seconds",
  },
  docx: {
    name: "PDF to Word",
    run: "Convert to Word",
    result: "A Word document (.docx)",
    accepts: "PDF only",
    hint: "PDF only. Scanned files should be made searchable first.",
    accept: ".pdf,application/pdf",
    extensions: [".pdf"],
    limitText: "Up to 2 minutes",
  },
};

const BUSY_PHASES = new Set(["uploading", "queued", "running", "downloading"]);
const BUSY_LABEL = {
  uploading: "Uploading…",
  queued: "Queued…",
  running: "Working…",
  downloading: "Downloading…",
};

const STAGES = ["Upload", "Queue", "Press", "Ready"];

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
  file: null,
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
};

/* ---------- small helpers ---------- */

function readStoredTheme() {
  try {
    const value = window.localStorage.getItem(THEME_KEY);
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
    if (event.key === THEME_KEY) {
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
  return ext.toUpperCase();
}

function typeLabel(name) {
  const ext = extensionOf(name);
  if (ext === ".pdf") return "PDF document";
  if (ext === ".png") return "PNG image";
  if (ext === ".jpg" || ext === ".jpeg") return "JPEG image";
  if (ext === ".tif" || ext === ".tiff") return "TIFF image";
  return "File";
}

function validateFile(file, kind) {
  if (!file) return "Choose a file first.";
  if (file.size <= 0) return "That file is empty.";
  if (file.size > state.maxBytes) {
    return `This file is ${bytes(file.size)}. The cap is ${bytes(state.maxBytes)}.`;
  }
  const allowed = JOBS[kind].extensions;
  if (!allowed.includes(extensionOf(file.name))) {
    if (kind === "compress" || kind === "docx") {
      return "This job needs a PDF.";
    }
    return "Use a PDF, JPEG, PNG, or TIFF for this job.";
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

/* ---------- ticket painting ---------- */

function paint(stateName, html) {
  ticket.dataset.state = stateName;
  ticket.innerHTML = html;
}

function setTicketRef(job) {
  if (job && job.id) {
    ticketRef.hidden = false;
    ticketRef.textContent = `No. ${String(job.id).slice(0, 8)}`;
  } else {
    ticketRef.hidden = true;
    ticketRef.textContent = "";
  }
}

function stagesHtml(activeIndex, complete = false) {
  const items = STAGES.map((label, index) => {
    let cls = "stage";
    let current = "";
    if (complete || index < activeIndex) {
      cls += " is-done";
    } else if (index === activeIndex) {
      cls += " is-active";
      current = ' aria-current="step"';
    }
    return `<li class="${cls}"${current}><span class="stage-bar" aria-hidden="true"></span><span class="stage-label">${label}</span></li>`;
  }).join("");
  return `<ol class="stages" aria-label="Ticket progress">${items}</ol>`;
}

function statHtml(label, value, extra = "") {
  return `<div class="stat${extra ? ` ${extra}` : ""}"><span class="stat-label">${escapeHtml(label)}</span><span class="stat-value">${escapeHtml(value)}</span></div>`;
}

function renderEmpty() {
  const job = JOBS[selectedKind()];
  let lead = "Nothing on the bench yet. Attach a file to open a ticket.";
  if (state.file && state.fileError) {
    lead = `${state.file.name} is attached, but this job cannot use it yet. Check the note under the file.`;
  } else if (state.file) {
    lead = `${state.file.name} is attached. Press “${job.run}” to open a ticket.`;
  }
  paint(
    "empty",
    `<div class="brief">
      <p class="brief-lead">${escapeHtml(lead)}</p>
      <dl class="facts">
        <div><dt>Job</dt><dd>${escapeHtml(job.name)}</dd></div>
        <div><dt>You get</dt><dd>${escapeHtml(job.result)}</dd></div>
        <div><dt>Accepts</dt><dd>${escapeHtml(job.accepts)}, up to ${escapeHtml(bytes(state.maxBytes))}</dd></div>
        <div><dt>Time limit</dt><dd>${escapeHtml(job.limitText)}</dd></div>
      </dl>
      <p class="brief-foot">No account. The file is deleted on download or within ${escapeHtml(ttlText())}.</p>
    </div>`,
  );
}

function renderUploading(pct) {
  const kind = selectedKind();
  const job = JOBS[kind];
  const file = state.file;
  paint(
    "uploading",
    `${stagesHtml(0)}
    <p class="ticket-status">
      <strong>Uploading</strong>
      <span class="ticket-sub" data-upload-pct>${pct}%</span>
    </p>
    <div class="progress" role="progressbar" aria-label="Upload progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" data-upload-bar>
      <span class="progress-fill" data-upload-fill></span>
    </div>
    <dl class="facts">
      <div><dt>Job</dt><dd>${escapeHtml(job.name)}</dd></div>
      <div><dt>File</dt><dd>${escapeHtml(file ? file.name : "")} · ${escapeHtml(bytes(file ? file.size : 0))}</dd></div>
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
    default:
      return "Working on your file.";
  }
}

function renderActive(status, job) {
  const running = status === "running";
  const refocusCancel =
    document.activeElement && document.activeElement.id === "cancel-btn";
  const elapsed = formatElapsed(performance.now() - state.startedAt);
  const fileLine = state.file
    ? `${state.file.name} · ${bytes(job.bytes_in || state.file.size)}`
    : bytes(job.bytes_in || 0);
  paint(
    status,
    `${stagesHtml(running ? 2 : 1)}
    <p class="ticket-status">
      <strong>${running ? "Working on it" : "Queued"}</strong>
      <span class="ticket-sub">Elapsed <span data-elapsed>${elapsed}</span></span>
    </p>
    <p class="ticket-line">${escapeHtml(
      running
        ? runningLine(job)
        : "Waiting for a free press. The job starts by itself.",
    )}</p>
    <div class="progress progress--indeterminate" aria-hidden="true"><span class="progress-fill"></span></div>
    <dl class="facts">
      <div><dt>Job</dt><dd>${escapeHtml(jobName(job.kind))}</dd></div>
      <div><dt>File</dt><dd>${escapeHtml(fileLine)}</dd></div>
      <div><dt>Limit</dt><dd>${escapeHtml(
        JOBS[job.kind] ? JOBS[job.kind].limitText : "A few minutes",
      )}</dd></div>
    </dl>
    <p class="ticket-keep">Keep this tab open. The ticket updates on its own.</p>
    <div class="ticket-actions">
      <button type="button" class="ghost" id="cancel-btn">Cancel and delete file</button>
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
    return "The limit is eight jobs per hour per address. Wait for the hour to roll over, then try again.";
  }
  if (text.includes("already running")) {
    return "Only one job runs at a time per address. Wait for it to finish, then try again.";
  }
  if (text.includes("too large")) {
    return `The upload cap is ${bytes(state.maxBytes)}.`;
  }
  if (text.includes("needs a pdf")) {
    return "Compression and PDF to Word accept PDF files only.";
  }
  if (text.includes("unsupported file type")) {
    return "OCR and tables take PDF, JPEG, PNG, or TIFF. Compression and Word take PDF only.";
  }
  if (text.includes("not a pdf or a still image")) {
    return "The file looks damaged or is not really a PDF or image.";
  }
  return "";
}

function renderError(message) {
  const retryOk = !!state.file && !state.fileError;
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
  paint(
    "ready",
    `${stagesHtml(3, true)}
    <div class="stamp-row">
      <div>
        <p class="ticket-status"><strong>Ready to download</strong></p>
        <p class="ticket-line">The file is deleted the moment the download finishes.</p>
      </div>
      <p class="stamp" aria-hidden="true">Ready</p>
    </div>
    ${notice ? `<p class="notice" role="alert">${escapeHtml(notice)}</p>` : ""}
    ${job.warning ? `<p class="notice">${escapeHtml(job.warning)}</p>` : ""}
    ${stats.length ? `<div class="stats">${stats.join("")}</div>` : ""}
    <p class="out-file" title="${escapeHtml(fileLabel)}">${escapeHtml(fileLabel)}</p>
    <div class="ticket-actions">
      <button type="button" class="download" id="download-btn">
        <span class="download-arrow" aria-hidden="true">↓</span> Download and delete file
      </button>
      <button type="button" class="ghost" id="discard-btn">Discard</button>
    </div>
    <p class="ticket-fine">If you close this tab, the file is deleted automatically within ${escapeHtml(ttlText())}.</p>`,
  );
  if (refocusDownload) {
    const next = ticket.querySelector("#download-btn");
    if (next) next.focus();
  }
}

function renderDownloading(job) {
  paint(
    "downloading",
    `${stagesHtml(3, true)}
    <p class="ticket-status"><strong>Preparing download</strong></p>
    <p class="ticket-line">Fetching ${escapeHtml(job.download_name || "your file")} from the server.</p>
    <div class="progress progress--indeterminate" aria-hidden="true"><span class="progress-fill"></span></div>
    <p class="ticket-keep">The file is removed from the server once it has been sent.</p>`,
  );
}

function renderCollected(job) {
  paint(
    "collected",
    `${stagesHtml(3, true)}
    <div class="stamp-row">
      <div>
        <p class="ticket-status"><strong>Download complete</strong></p>
        <p class="ticket-line">${escapeHtml(job.download_name || "Your file")} was sent to your device and deleted from the server. This ticket is closed.</p>
      </div>
      <p class="stamp stamp--ready" aria-hidden="true">Collected</p>
    </div>
    <div class="ticket-actions">
      <button type="button" class="run run--compact" id="again-btn">Run another job</button>
    </div>
    <p class="ticket-fine">No copy is kept here. Uploading again opens a new ticket.</p>`,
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
  runButton.disabled = busy || !state.file || !!state.fileError;
  runButton.textContent = busy ? BUSY_LABEL[state.phase] : JOBS[kind].run;
  fileInput.disabled = busy;
  fileRemove.disabled = busy;
  dropzone.classList.toggle("is-busy", busy);
  ticket.setAttribute("aria-busy", String(busy));
}

function syncFileUI() {
  const hasFile = !!state.file;
  dropzone.dataset.state = hasFile
    ? state.fileError
      ? "invalid"
      : "attached"
    : "empty";
  dropzonePick.hidden = hasFile;
  fileCard.hidden = !hasFile;
  if (hasFile) {
    fileName.textContent = state.file.name;
    fileName.title = state.file.name;
    fileBadge.textContent = badgeFor(state.file.name);
    fileMeta.textContent = `${bytes(state.file.size)} · ${typeLabel(state.file.name)}`;
  }
  fileError.hidden = !state.fileError;
  fileError.textContent = state.fileError || "";
  if (state.phase === "error") {
    const retry = ticket.querySelector("#retry-btn");
    if (retry) retry.disabled = !state.file || !!state.fileError;
  }
  updateRunState();
}

function syncKind() {
  const kind = selectedKind();
  const job = JOBS[kind];
  fileInput.accept = job.accept;
  fileHint.textContent = `${job.hint} ${bytes(state.maxBytes)} cap.`;
  ocrOptions.hidden = kind !== "ocr" && kind !== "tables";
  forceOcrLabel.hidden = kind !== "ocr";
  compressOptions.hidden = kind !== "compress";
  if (state.file) state.fileError = validateFile(state.file, kind);
  syncFileUI();
  if (state.phase === "empty") renderEmpty();
  updateRunState();
}

function settleClosedTicket() {
  if (state.phase === "cancelled" || state.phase === "collected") {
    state.phase = "empty";
    state.job = null;
    state.lastStatus = "";
    setTicketRef(null);
  }
}

function setFile(file) {
  state.file = file || null;
  state.fileError = state.file
    ? validateFile(state.file, selectedKind())
    : "";
  settleClosedTicket();
  syncFileUI();
  if (state.phase === "empty") renderEmpty();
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

function startJob() {
  if (BUSY_PHASES.has(state.phase)) return;
  const kind = selectedKind();
  if (!state.file) {
    state.fileError = "Choose a file first.";
    syncFileUI();
    announce("Choose a file first.");
    return;
  }
  state.fileError = validateFile(state.file, kind);
  if (state.fileError) {
    syncFileUI();
    announce(state.fileError);
    return;
  }

  const data = new FormData();
  data.set("kind", kind);
  data.set("file", state.file, state.file.name);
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
      announce("Job queued.");
      schedulePoll(token, 1100);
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

function schedulePoll(token, delay = 1400) {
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
    schedulePoll(token);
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
    schedulePoll(token);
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
  if (state.job && state.job.id) {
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
  if (phase === "uploading") {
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
    finishCancelled("The upload was stopped. Nothing was kept.");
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
  if (jobId) {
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
  const jobId = state.job.id;
  const token = ++state.token;
  stopTimers();
  try {
    await fetch(`/api/jobs/${encodeURIComponent(jobId)}`, { method: "DELETE" });
  } catch {
    /* the TTL sweep still clears it */
  }
  if (token !== state.token) return;
  resetForm();
  announce("File discarded and deleted from the server.");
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
  state.file = null;
  state.fileError = "";
  fileInput.value = "";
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
  if (!state.file || state.fileError) return;
  startJob();
}

/* ---------- events ---------- */

form.addEventListener("change", (event) => {
  if (event.target.name === "kind") syncKind();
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
  const picked = fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
  if (!picked) return;
  setFile(picked);
});

fileRemove.addEventListener("click", () => {
  if (BUSY_PHASES.has(state.phase)) return;
  fileInput.value = "";
  state.file = null;
  state.fileError = "";
  settleClosedTicket();
  syncFileUI();
  if (state.phase === "empty") renderEmpty();
  fileInput.focus();
});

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
  const dropped = event.dataTransfer.files && event.dataTransfer.files[0];
  if (dropped) setFile(dropped);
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
    if (state.file) state.fileError = validateFile(state.file, selectedKind());
    syncKind();
  } catch {
    /* defaults stand */
  }
}

initTheme();
initInfoDialog();
syncLimitsCopy();
syncKind();
renderEmpty();
loadLimits();
