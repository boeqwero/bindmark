const form = document.getElementById("job-form");
const ticket = document.getElementById("ticket");
const runButton = document.getElementById("run");
const fileInput = document.getElementById("file");
const fileHint = document.getElementById("file-hint");
const ocrOptions = document.getElementById("ocr-options");
const compressOptions = document.getElementById("compress-options");

const COPY = {
  ocr: {
    run: "Make searchable PDF",
    accept: ".pdf,.png,.jpg,.jpeg,.tif,.tiff,application/pdf,image/png,image/jpeg,image/tiff",
    hint: "PDF, JPEG, PNG, or TIFF. 40 MB cap.",
  },
  tables: {
    run: "Extract tables",
    accept: ".pdf,.png,.jpg,.jpeg,.tif,.tiff,application/pdf,image/png,image/jpeg,image/tiff",
    hint: "PDF or a photo of a table, receipt, or statement. 40 MB cap.",
  },
  compress: {
    run: "Compress this PDF",
    accept: ".pdf,application/pdf",
    hint: "PDF only. 40 MB cap.",
  },
  docx: {
    run: "Convert to Word",
    accept: ".pdf,application/pdf",
    hint: "PDF only. Scanned files should be made searchable first. 40 MB cap.",
  },
};

function selectedKind() {
  const picked = form.querySelector('input[name="kind"]:checked');
  return picked ? picked.value : "ocr";
}

function syncKind() {
  const kind = selectedKind();
  const copy = COPY[kind];
  runButton.textContent = copy.run;
  fileInput.accept = copy.accept;
  fileHint.textContent = copy.hint;
  ocrOptions.hidden = kind !== "ocr" && kind !== "tables";
  document.getElementById("force_ocr").closest("label").hidden = kind !== "ocr";
  compressOptions.hidden = kind !== "compress";
}

function bytes(n) {
  if (!n && n !== 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function setTicket(state, html) {
  ticket.dataset.state = state;
  ticket.innerHTML = html;
}

function emptyTicket() {
  setTicket("empty", "<p class=\"empty\">Drop a file and run a job. The ticket fills in here.</p>");
}

function errorTicket(message) {
  setTicket(
    "error",
    `<p><strong>The job failed.</strong></p><p>${escapeHtml(message)}</p>`,
  );
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function detailMessage(payload) {
  if (!payload) return "Request failed.";
  if (typeof payload.detail === "string") return payload.detail;
  if (payload.detail && payload.detail.error) return payload.detail.error;
  if (payload.error) return payload.error;
  return "Request failed.";
}

async function poll(jobId) {
  const response = await fetch(`/api/jobs/${jobId}`);
  if (response.status === 404) {
    errorTicket("This ticket is gone. The file was deleted.");
    return;
  }
  if (!response.ok) {
    errorTicket(detailMessage(await response.json().catch(() => null)));
    return;
  }
  const job = await response.json();
  if (job.status === "queued" || job.status === "running") {
    setTicket(
      "loading",
      `<p><strong>${job.status === "queued" ? "Queued" : "Running"}</strong></p>
       <div class="progress" aria-hidden="true"><span></span></div>
       <p class="meta">Keep this tab open. ${escapeHtml(job.kind)} · ${bytes(job.bytes_in)}</p>`,
    );
    window.setTimeout(() => poll(jobId), 1500);
    return;
  }
  if (job.status === "error") {
    errorTicket(job.error || "The engine stopped without a file.");
    runButton.disabled = false;
    return;
  }
  const warning = job.warning
    ? `<p>${escapeHtml(job.warning)}</p>`
    : "";
  setTicket(
    "ready",
    `<p><strong>Ready.</strong> Download now. The file is deleted after this.</p>
     ${warning}
     <p class="meta">${bytes(job.bytes_in)} in${job.bytes_out ? ` · ${bytes(job.bytes_out)} out` : ""}</p>
     <p><a class="download" href="/api/jobs/${job.id}/download">${escapeHtml(job.download_name || "Download")}</a></p>`,
  );
  runButton.disabled = false;
}

form.addEventListener("change", (event) => {
  if (event.target.name === "kind") syncKind();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!fileInput.files || !fileInput.files[0]) {
    errorTicket("Choose a file first.");
    return;
  }
  const data = new FormData();
  const kind = selectedKind();
  data.set("kind", kind);
  data.set("file", fileInput.files[0]);
  data.set("lang", document.getElementById("lang").value);
  const preset = form.querySelector('input[name="preset"]:checked');
  if (preset) data.set("preset", preset.value);
  if (kind === "ocr" && document.getElementById("force_ocr").checked) {
    data.set("force_ocr", "1");
  }
  runButton.disabled = true;
  setTicket(
    "loading",
    `<p><strong>Uploading</strong></p><div class="progress" aria-hidden="true"><span></span></div>`,
  );
  try {
    const response = await fetch("/api/jobs", { method: "POST", body: data });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      errorTicket(detailMessage(payload));
      runButton.disabled = false;
      return;
    }
    setTicket(
      "loading",
      `<p><strong>Queued</strong></p><div class="progress" aria-hidden="true"><span></span></div>`,
    );
    poll(payload.id);
  } catch (err) {
    errorTicket("Could not reach the job server.");
    runButton.disabled = false;
  }
});

syncKind();
emptyTicket();
