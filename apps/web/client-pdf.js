/* Bindmark on-device PDF jobs. Files stay in this tab. */
(function (root) {
  const lib = root.PDFLib;
  if (!lib) {
    root.BindmarkPdf = {
      async run() {
        throw new Error("The on-device PDF library did not load. Refresh and try again.");
      },
      async pagesIn() {
        throw new Error("The on-device PDF library did not load. Refresh and try again.");
      },
    };
    return;
  }

  const { PDFDocument, StandardFonts, rgb, degrees } = lib;

  function yieldToPaint() {
    return new Promise((resolve) => {
      if (typeof root.requestAnimationFrame === "function") {
        root.requestAnimationFrame(() => root.setTimeout(resolve, 0));
      } else {
        root.setTimeout(resolve, 0);
      }
    });
  }

  async function report(options, done, total, label) {
    if (options && typeof options.onProgress === "function") {
      options.onProgress(done, total, label);
    }
    await yieldToPaint();
  }

  function parseRanges(text, pageCount) {
    const selected = new Set();
    const raw = String(text || "").trim();
    if (!raw) {
      for (let i = 0; i < pageCount; i += 1) selected.add(i);
      return [...selected];
    }
    for (const part of raw.split(",")) {
      const chunk = part.trim();
      if (!chunk) continue;
      const span = chunk.split("-").map((bit) => Number.parseInt(bit.trim(), 10));
      if (span.some((n) => !Number.isFinite(n))) {
        throw new Error(`Could not read page range “${chunk}”. Use numbers like 1-3,5.`);
      }
      let start = span[0];
      let end = span.length > 1 ? span[1] : span[0];
      if (start > end) [start, end] = [end, start];
      if (start < 1 || end > pageCount) {
        throw new Error(`Pages run from 1 to ${pageCount}. “${chunk}” is outside that.`);
      }
      for (let n = start; n <= end; n += 1) selected.add(n - 1);
    }
    return [...selected].sort((a, b) => a - b);
  }

  function parseOrder(text, pageCount) {
    const raw = String(text || "").trim();
    if (!raw) return Array.from({ length: pageCount }, (_, i) => i);
    const parts = raw.split(/[,\s]+/).filter(Boolean);
    const order = parts.map((bit) => Number.parseInt(bit, 10));
    if (order.some((n) => !Number.isFinite(n) || n < 1 || n > pageCount)) {
      throw new Error(`Reorder list must use page numbers from 1 to ${pageCount}.`);
    }
    return order.map((n) => n - 1);
  }

  async function loadPdf(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    try {
      return await PDFDocument.load(bytes, {
        ignoreEncryption: false,
        updateMetadata: false,
      });
    } catch (error) {
      const message = error && error.message ? String(error.message) : "";
      if (/encrypt/i.test(message)) {
        throw new Error(
          "This PDF is encrypted. Open it on the press first if you have the password.",
        );
      }
      throw new Error("That file is not a readable PDF.");
    }
  }

  async function savePdf(doc, name) {
    const bytes = await doc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      updateFieldAppearances: false,
    });
    return {
      blob: new Blob([bytes], { type: "application/pdf" }),
      name,
      warning: "",
    };
  }

  async function pagesIn(file) {
    const src = await loadPdf(file);
    return src.getPageCount();
  }

  async function merge(files, options) {
    if (files.length < 2) throw new Error("Merge needs at least two PDFs.");
    const out = await PDFDocument.create();
    for (let i = 0; i < files.length; i += 1) {
      await report(options, i + 1, files.length, "Stacking PDFs");
      const src = await loadPdf(files[i]);
      const copied = await out.copyPages(src, src.getPageIndices());
      copied.forEach((page) => out.addPage(page));
    }
    await report(options, files.length, files.length, "Writing PDF");
    return savePdf(out, "merged.pdf");
  }

  async function split(files, options) {
    const src = await loadPdf(files[0]);
    const count = src.getPageCount();
    const keep = parseRanges(options.ranges, count);
    if (!keep.length) throw new Error("No pages were selected.");
    await report(options, 1, 2, "Copying pages");
    const out = await PDFDocument.create();
    const pages = await out.copyPages(src, keep);
    pages.forEach((page) => out.addPage(page));
    await report(options, 2, 2, "Writing PDF");
    return savePdf(out, keep.length === count ? "copy.pdf" : "extracted.pdf");
  }

  async function pages(files, options) {
    const src = await loadPdf(files[0]);
    const count = src.getPageCount();
    const drop = new Set();
    const removeText = String(options.remove || "").trim();
    if (removeText) {
      for (const index of parseRanges(removeText, count)) drop.add(index);
    }
    const rotateBy = Number.parseInt(options.rotate || "0", 10) || 0;
    const rotateOn = String(options.rotatePages || "").trim()
      ? new Set(parseRanges(options.rotatePages, count))
      : null;
    let order = parseOrder(options.order, count).filter((index) => !drop.has(index));
    if (!order.length) {
      order = Array.from({ length: count }, (_, i) => i).filter((index) => !drop.has(index));
    }
    if (!order.length) throw new Error("That would delete every page.");
    await report(options, 1, 2, "Editing pages");
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, order);
    copied.forEach((page, i) => {
      const sourceIndex = order[i];
      if (rotateBy && (!rotateOn || rotateOn.has(sourceIndex))) {
        page.setRotation(degrees(((page.getRotation().angle || 0) + rotateBy + 360) % 360));
      }
      out.addPage(page);
    });
    await report(options, 2, 2, "Writing PDF");
    return savePdf(out, "pages.pdf");
  }

  function drawLine(page, font, text, x, y, size) {
    page.drawText(text, {
      x,
      y,
      size,
      font,
      color: rgb(0.12, 0.09, 0.07),
    });
  }

  async function stamp(files, options) {
    const src = await loadPdf(files[0]);
    const font = await src.embedFont(StandardFonts.Helvetica);
    const mark = String(options.watermark || "").trim();
    const numbers = !!options.pageNumbers;
    const bates = String(options.bates || "").trim();
    const start = Number.parseInt(options.batesStart || "1", 10) || 1;
    if (!mark && !numbers && !bates) {
      throw new Error("Add a watermark, page numbers, or a Bates prefix.");
    }
    const all = src.getPages();
    const count = all.length;
    for (let index = 0; index < count; index += 1) {
      if (index === 0 || index % 8 === 0) {
        await report(options, index + 1, count, "Stamping pages");
      }
      const page = all[index];
      const { width, height } = page.getSize();
      if (mark) {
        const size = mark.length > 24 ? 18 : 28;
        page.drawText(mark, {
          x: Math.max(24, width / 2 - font.widthOfTextAtSize(mark, size) / 2),
          y: height / 2,
          size,
          font,
          color: rgb(0.62, 0.18, 0.09),
          opacity: 0.18,
          rotate: degrees(32),
        });
      }
      const bits = [];
      if (numbers) bits.push(`Page ${index + 1} of ${count}`);
      if (bates) bits.push(`${bates}${String(start + index).padStart(4, "0")}`);
      if (bits.length) {
        const line = bits.join("  ·  ");
        const size = 9;
        const textWidth = font.widthOfTextAtSize(line, size);
        drawLine(page, font, line, Math.max(24, (width - textWidth) / 2), 18, size);
      }
    }
    await report(options, count, count, "Writing PDF");
    return savePdf(src, "stamped.pdf");
  }

  async function imageToPngBytes(file) {
    const type = file.type || "";
    if (type === "image/jpeg" || type === "image/jpg" || /\.jpe?g$/i.test(file.name)) {
      return { kind: "jpg", bytes: new Uint8Array(await file.arrayBuffer()) };
    }
    if (type === "image/png" || /\.png$/i.test(file.name)) {
      return { kind: "png", bytes: new Uint8Array(await file.arrayBuffer()) };
    }
    const bitmap = await root.createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bitmap, 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Could not read that image.");
      return { kind: "png", bytes: new Uint8Array(await blob.arrayBuffer()) };
    } finally {
      if (typeof bitmap.close === "function") bitmap.close();
    }
  }

  async function imagesToPdf(files, options) {
    if (!files.length) throw new Error("Choose at least one image.");
    const out = await PDFDocument.create();
    for (let i = 0; i < files.length; i += 1) {
      await report(options, i + 1, files.length, "Placing images");
      const packed = await imageToPngBytes(files[i]);
      const image =
        packed.kind === "jpg" ? await out.embedJpg(packed.bytes) : await out.embedPng(packed.bytes);
      const page = out.addPage([image.width, image.height]);
      page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
    }
    await report(options, files.length, files.length, "Writing PDF");
    return savePdf(out, "images.pdf");
  }

  root.BindmarkPdf = {
    pagesIn,
    async run(kind, files, options) {
      const list = Array.from(files || []).filter(Boolean);
      if (!list.length) throw new Error("Choose a file first.");
      const opts = options || {};
      if (kind === "merge") return merge(list, opts);
      if (kind === "split") return split(list, opts);
      if (kind === "pages") return pages(list, opts);
      if (kind === "stamp") return stamp(list, opts);
      if (kind === "images" || kind === "img2pdf") return imagesToPdf(list, opts);
      throw new Error("Unknown on-device job.");
    },
  };
})(window);
