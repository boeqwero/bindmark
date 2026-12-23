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

  async function reverse(files, options) {
    const src = await loadPdf(files[0]);
    const count = src.getPageCount();
    if (count < 2) throw new Error("This PDF has only one page.");
    await report(options, 1, 2, "Reversing pages");
    const out = await PDFDocument.create();
    const order = Array.from({ length: count }, (_, i) => count - 1 - i);
    const copied = await out.copyPages(src, order);
    copied.forEach((page) => out.addPage(page));
    await report(options, 2, 2, "Writing PDF");
    return savePdf(out, "reversed.pdf");
  }

  async function crop(files, options) {
    const src = await loadPdf(files[0]);
    const margin = Math.max(0, Number.parseFloat(options.margin || "0") || 0);
    const pagesInDoc = src.getPages();
    if (!pagesInDoc.length) throw new Error("This PDF has no pages.");
    await report(options, 1, 2, "Cropping pages");
    for (const page of pagesInDoc) {
      const box = page.getCropBox ? page.getCropBox() : page.getSize();
      const width = box.width != null ? box.width : page.getSize().width;
      const height = box.height != null ? box.height : page.getSize().height;
      const x = box.x || 0;
      const y = box.y || 0;
      const nextW = width - margin * 2;
      const nextH = height - margin * 2;
      if (nextW < 36 || nextH < 36) {
        throw new Error("That crop would leave a page smaller than half an inch.");
      }
      page.setCropBox(x + margin, y + margin, nextW, nextH);
    }
    await report(options, 2, 2, "Writing PDF");
    return savePdf(src, margin ? "cropped.pdf" : "copy.pdf");
  }

  function sizeLine(page) {
    const { width, height } = page.getSize();
    return `${Math.round(width)}×${Math.round(height)} pt`;
  }

  async function compare(files, options) {
    if (files.length < 2) throw new Error("Compare needs two PDFs.");
    await report(options, 1, 3, "Reading first PDF");
    const left = await loadPdf(files[0]);
    await report(options, 2, 3, "Reading second PDF");
    const right = await loadPdf(files[1]);
    const leftPages = left.getPages();
    const rightPages = right.getPages();
    const out = await PDFDocument.create();
    const page = out.addPage([612, 792]);
    const font = await out.embedFont(StandardFonts.Helvetica);
    const bold = await out.embedFont(StandardFonts.HelveticaBold);
    let y = 740;
    const write = (text, face, size) => {
      page.drawText(text, { x: 48, y, size, font: face, color: rgb(0.12, 0.09, 0.07) });
      y -= size + 8;
    };
    write("Bindmark compare ticket", bold, 18);
    write("On this device. Nothing was uploaded.", font, 10);
    y -= 8;
    write(`A  ${files[0].name}`, bold, 11);
    write(`    ${leftPages.length} page${leftPages.length === 1 ? "" : "s"}  ·  ${sizeLine(leftPages[0] || { getSize: () => ({ width: 0, height: 0 }) })}`, font, 10);
    write(`B  ${files[1].name}`, bold, 11);
    write(`    ${rightPages.length} page${rightPages.length === 1 ? "" : "s"}  ·  ${sizeLine(rightPages[0] || { getSize: () => ({ width: 0, height: 0 }) })}`, font, 10);
    y -= 6;
    if (leftPages.length !== rightPages.length) {
      write(`Page counts differ by ${Math.abs(leftPages.length - rightPages.length)}.`, font, 11);
    } else {
      write("Page counts match.", font, 11);
    }
    const n = Math.min(leftPages.length, rightPages.length, 24);
    let mismatch = 0;
    for (let i = 0; i < n; i += 1) {
      const a = leftPages[i].getSize();
      const b = rightPages[i].getSize();
      if (Math.abs(a.width - b.width) > 1 || Math.abs(a.height - b.height) > 1) mismatch += 1;
    }
    write(
      mismatch
        ? `${mismatch} of the first ${n} pages have different page boxes.`
        : `The first ${n} page boxes match.`,
      font,
      11,
    );
    write("This is a box and count check, not a pixel or text diff.", font, 10);
    await report(options, 3, 3, "Writing report");
    return savePdf(out, "compare.pdf");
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
      if (kind === "reverse") return reverse(list, opts);
      if (kind === "crop") return crop(list, opts);
      if (kind === "compare") return compare(list, opts);
      throw new Error("Unknown on-device job.");
    },
  };
})(window);
