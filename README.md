# Bindmark

Zero-paywall PDF jobs. Display name is Bindmark. The GitHub repository, Cloudflare Worker, Compose project, and VM path stay `pdf-paywall-free` / `pdfpaywallfree` so existing routing does not break.

On this device (no upload):

1. **Merge, split, reverse, crop, compare** PDFs.
2. **Rotate, reorder, delete** pages.
3. **Watermark, page numbers, Bates** stamp.
4. **Images to PDF** (JPEG, PNG, WebP) with page size, orientation, and margins.
5. **Office to PDF** (Word, PowerPoint, Excel via LibreOffice).
6. **PDF to PowerPoint** (one image slide per page).

On the press (queued, then deleted):

1. **Searchable PDF**: scanned PDF or photo to a PDF with a text layer (OCRmyPDF + Tesseract).
2. **Tables to Excel and CSV**: receipts, statements, and scanned tables (Docling, then pandas/openpyxl).
3. **Smart compression**: Ghostscript presets (email / balanced / print). No watermark.
4. **PDF to Word**: pdf2docx, with an honest status when the file looks scanned.
5. **PDF to images**: Poppler page export, 72–150 dpi, zip.
6. **Extract images** and **PDF to text**: Poppler `pdfimages` / `pdftotext`.
7. **Repair** (qpdf, Ghostscript fallback), **PDF/A-2b**, and **grayscale**.
8. **Open with password** / **Protect PDF**: qpdf decrypts or encrypts only with the password you supply. Bindmark does not guess or crack.
9. **Flatten annotations**: qpdf, Ghostscript fallback.

Not in this release: Word/PowerPoint/Excel to PDF (LibreOffice is too heavy for this host), HTML to PDF, e-sign, fillable forms, a full page editor, AI summarize/translate.

Press files are deleted on download or after 15 minutes. Recent job kinds stay in this browser only.

## Layout

```
apps/web            static workbench (pdf-lib for desk jobs)
apps/api            FastAPI jobs API, rate limits, purge, /health
workers/pdf-engine  OCRmyPDF, Ghostscript, Docling, pdf2docx, qpdf, Poppler
deploy/             compose, resource caps, cloudflared example
```

## Limits

- Upload cap: 40 MB
- Page cap: 200 (press PDFs)
- Queue depth: 8
- Per-IP: 8 press jobs per hour, 1 running job
- Job timeouts: OCR/tables 5 min, Word 2 min, compress/images/flatten/pdfa/grayscale/extractimg 90 s, unlock/repair/text/protect 60 s
- Light kinds (compress, images, unlock, flatten, repair, pdfa, grayscale, extractimg, text, protect) retry once
- OCR uses 4 Tesseract jobs and skips extra PDF optimize so the text layer lands sooner
- On-device jobs yield to the tab while they run and save with object streams
- Bind: `127.0.0.1:8088` (raw ports stay closed)
- Worker concurrency: 1 (8 GB / 4 CPU cap on Ubuntu 20.04 cgroup v1)

## Run on the host

Ubuntu 20.04.6 LTS is EOL. Do not add unverified PPAs. Docker is installed from Ubuntu `docker.io` / `docker-compose-v2`.

```bash
git clone https://github.com/boeqwero/pdf-paywall-free.git ~/apps/pdf-paywall-free
cd ~/apps/pdf-paywall-free
sudo docker compose -f deploy/docker-compose.yml up -d --build
```

Rebuild API and worker without touching a running tunnel:

```bash
sudo docker compose -f deploy/docker-compose.yml up -d --build api worker
```

First worker build pulls a CPU PyTorch wheel and OS packages. First Docling job then downloads layout/OCR models into the `models` volume (often 1–2 minutes and several hundred MB). Later jobs reuse the volume.

## Verification

From the VM, or through `ssh -L 8088:127.0.0.1:8088`:

```bash
# Health (redis, queue_depth, workers, disk, kinds)
curl -sS http://127.0.0.1:8088/health

# Oversized file must be 413
dd if=/dev/zero of=/tmp/too-big.pdf bs=1M count=41 status=none
printf '%%PDF-1.4\n' | dd of=/tmp/too-big.pdf conv=notrunc status=none
curl -sS -o /tmp/oversize.json -w '%{http_code}\n' \
  -F 'kind=compress' -F 'file=@/tmp/too-big.pdf;type=application/pdf' \
  http://127.0.0.1:8088/api/jobs
# expect 413 and {"error":"file too large",...}
rm -f /tmp/too-big.pdf

# Corrupt PDF must be 400
printf 'not a pdf' > /tmp/corrupt.pdf
curl -sS -o /tmp/corrupt.json -w '%{http_code}\n' \
  -F 'kind=compress' -F 'file=@/tmp/corrupt.pdf;type=application/pdf' \
  http://127.0.0.1:8088/api/jobs
rm -f /tmp/corrupt.pdf
```

TTL purge (no download): wait 15 minutes after `done`, or 10 minutes after `error`, then:

```bash
sudo docker compose -f deploy/docker-compose.yml exec api ls /data/jobs
```

## Cloudflare Workers

The public host is a Wrangler Worker with static assets from `apps/web`. `/api` and `/health` proxy to the VM origin. OCRmyPDF, Tesseract, Ghostscript, and Docling stay in Docker on the host; they cannot run in the Workers isolate.

```bash
npm install
npx wrangler deploy --no-autoconfig
```

Live: https://pdf-paywall-free.bytebridge.workers.dev

`ORIGIN_URL` in `wrangler.jsonc` is the current quick-tunnel hostname. When that URL rotates, update the var and redeploy. Do not create a Pages project or public DNS for this app.

## Cloudflare Tunnel

This account currently has **no zones and no named tunnels**. Do not invent a public DNS name. `deploy/cloudflared-config.example.yml` is the ingress template for when a domain exists.

A **quick tunnel** (`cloudflared tunnel --url http://127.0.0.1:8088`) publishes a temporary `*.trycloudflare.com` URL without touching DNS. It is ephemeral. A named tunnel plus a hostname needs `cloudflared tunnel login` (browser) and a zone.

Caddy on `:80` is the Ubuntu default file server. This app does not change that file.

## Ubuntu 20.04 EOL

Standard support ended April 2025. The VM should be upgraded to 22.04 or 24.04 when you can. Until then: Ubuntu archive packages only, no extra PPAs, pin container images, keep Docker memory caps on (cgroup v1, no host swap).

## License

MIT. Publisher: Philimon Qwero.
