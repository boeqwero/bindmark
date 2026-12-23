# PDFPaywallFree

Zero-paywall, privacy-first PDF jobs that commercial sites keep behind a subscription.

This MVP does four things only:

1. **Searchable PDF**: scanned PDF or photo to a PDF with a text layer (OCRmyPDF + Tesseract).
2. **Tables to Excel and CSV**: receipts, statements, and scanned tables (Docling, then pandas/openpyxl).
3. **Smart compression**: Ghostscript presets (email / balanced / print). No watermark.
4. **PDF to Word**: pdf2docx, with an honest status when the file looks scanned.

No merge, split, or rotate. Files are not kept: they are deleted on download or after 15 minutes.

## Layout

```
apps/web            static workbench
apps/api            FastAPI jobs API, rate limits, purge
workers/pdf-engine  OCRmyPDF, Ghostscript, Docling, pdf2docx
deploy/             compose, resource caps, cloudflared example
```

## Limits (MVP)

- Upload cap: 40 MB
- Per-IP: 8 jobs per hour, 1 running job
- Job timeouts: OCR/tables 5 min, Word 2 min, compress 90 s
- Bind: `127.0.0.1:8088` (raw ports stay closed)

## Run on the host

Ubuntu 20.04.6 LTS is EOL. Do not add unverified PPAs. Docker is installed from Ubuntu `docker.io` / `docker-compose-v2`.

```bash
git clone https://github.com/boeqwero/pdf-paywall-free.git ~/apps/pdf-paywall-free
cd ~/apps/pdf-paywall-free
sudo docker compose -f deploy/docker-compose.yml up -d --build
```

First worker build pulls a CPU PyTorch wheel and OS packages. First Docling job then downloads layout/OCR models into the `models` volume (often 1–2 minutes and several hundred MB). Later jobs reuse the volume.

## Verification

From the VM, or through `ssh -L 8088:127.0.0.1:8088`:

```bash
# Health
curl -sS http://127.0.0.1:8088/health

# Oversized file must be 413
dd if=/dev/zero of=/tmp/too-big.pdf bs=1M count=41 status=none
printf '%%PDF-1.4\n' | dd of=/tmp/too-big.pdf conv=notrunc status=none
curl -sS -o /tmp/oversize.json -w '%{http_code}\n' \
  -F 'kind=compress' -F 'file=@/tmp/too-big.pdf;type=application/pdf' \
  http://127.0.0.1:8088/api/jobs
# expect 413 and {"error":"file too large",...}
rm -f /tmp/too-big.pdf

# Temp-file deletion after download
# (use a real small PDF for kind=compress, then)
# JOB=...
# curl -sS -O -J http://127.0.0.1:8088/api/jobs/$JOB/download
# sudo docker compose -f deploy/docker-compose.yml exec api ls /data/jobs/$JOB
# expect: ls: cannot access ... No such file or directory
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
