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

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
      crc ^= bytes[i];
      for (let bit = 0; bit < 8; bit += 1) {
        crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function concatBytes(parts) {
    const total = parts.reduce((sum, part) => sum + part.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const part of parts) {
      out.set(part, offset);
      offset += part.length;
    }
    return out;
  }

  function le16(n) {
    return new Uint8Array([n & 255, (n >>> 8) & 255]);
  }

  function le32(n) {
    return new Uint8Array([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]);
  }

  function zipStore(files) {
    const encoder = new TextEncoder();
    const chunks = [];
    const centrals = [];
    let offset = 0;
    for (const file of files) {
      const name = encoder.encode(file.name.replace(/\\/g, "/"));
      const data = file.data;
      const crc = crc32(data);
      const local = concatBytes([
        new Uint8Array([0x50, 0x4b, 0x03, 0x04, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
        le32(crc),
        le32(data.length),
        le32(data.length),
        le16(name.length),
        le16(0),
        name,
        data,
      ]);
      const central = concatBytes([
        new Uint8Array([0x50, 0x4b, 0x01, 0x02, 20, 0, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
        le32(crc),
        le32(data.length),
        le32(data.length),
        le16(name.length),
        le16(0),
        le16(0),
        le16(0),
        le16(0),
        le32(0),
        le32(offset),
        name,
      ]);
      chunks.push(local);
      centrals.push(central);
      offset += local.length;
    }
    const centralDir = concatBytes(centrals);
    const end = concatBytes([
      new Uint8Array([0x50, 0x4b, 0x05, 0x06, 0, 0, 0, 0]),
      le16(files.length),
      le16(files.length),
      le32(centralDir.length),
      le32(offset),
      le16(0),
    ]);
    return new Blob([concatBytes([...chunks, centralDir, end])], { type: "application/zip" });
  }

  async function pdfBytes(doc) {
    return doc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      updateFieldAppearances: false,
    });
  }

  async function pagesIn(file) {
    const src = await loadPdf(file);
    return src.getPageCount();
  }

  async function merge(files, options) {
    if (files.length < 2) throw new Error("Merge needs at least two PDFs.");
    let list = Array.from(files);
    const sort = String(options.sort || "");
    if (sort === "az") list = list.slice().sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "za") list = list.slice().sort((a, b) => b.name.localeCompare(a.name));
    const out = await PDFDocument.create();
    for (let i = 0; i < list.length; i += 1) {
      await report(options, i + 1, list.length, "Stacking PDFs");
      const src = await loadPdf(list[i]);
      const copied = await out.copyPages(src, src.getPageIndices());
      copied.forEach((page) => out.addPage(page));
    }
    await report(options, list.length, list.length, "Writing PDF");
    return savePdf(out, "merged.pdf");
  }

  async function split(files, options) {
    const src = await loadPdf(files[0]);
    const count = src.getPageCount();
    const mode = String(options.mode || "range");
    if (mode === "all") {
      const entries = [];
      for (let i = 0; i < count; i += 1) {
        await report(options, i + 1, count, "Splitting pages");
        const doc = await PDFDocument.create();
        const copied = await doc.copyPages(src, [i]);
        copied.forEach((page) => doc.addPage(page));
        entries.push({
          name: `page-${String(i + 1).padStart(3, "0")}.pdf`,
          data: await pdfBytes(doc),
        });
      }
      return {
        blob: zipStore(entries),
        name: "pages.zip",
        warning: `${count} separate PDFs.`,
      };
    }
    if (mode === "every") {
      const every = Math.max(1, Number.parseInt(options.every || "1", 10) || 1);
      const entries = [];
      let part = 1;
      for (let start = 0; start < count; start += every) {
        const slice = [];
        for (let i = start; i < Math.min(count, start + every); i += 1) slice.push(i);
        await report(options, part, Math.ceil(count / every), "Splitting ranges");
        const doc = await PDFDocument.create();
        const copied = await doc.copyPages(src, slice);
        copied.forEach((page) => doc.addPage(page));
        entries.push({
          name: `part-${String(part).padStart(2, "0")}.pdf`,
          data: await pdfBytes(doc),
        });
        part += 1;
      }
      return {
        blob: zipStore(entries),
        name: "split.zip",
        warning: `${entries.length} PDF${entries.length === 1 ? "" : "s"} of ${every} page${every === 1 ? "" : "s"} each.`,
      };
    }
    const keep = parseRanges(options.ranges, count);
    if (!keep.length) throw new Error("No pages were selected.");
    const asZip = String(options.pack || "") === "separate";
    if (asZip) {
      const entries = [];
      for (let i = 0; i < keep.length; i += 1) {
        await report(options, i + 1, keep.length, "Extracting pages");
        const doc = await PDFDocument.create();
        const copied = await doc.copyPages(src, [keep[i]]);
        copied.forEach((page) => doc.addPage(page));
        entries.push({
          name: `page-${String(keep[i] + 1).padStart(3, "0")}.pdf`,
          data: await pdfBytes(doc),
        });
      }
      return { blob: zipStore(entries), name: "extracted.zip", warning: "" };
    }
    await report(options, 1, 2, "Copying pages");
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, keep);
    copied.forEach((page) => out.addPage(page));
    await report(options, 2, 2, "Writing PDF");
    return savePdf(out, keep.length === count ? "copy.pdf" : "extracted.pdf");
  }

  function parseRotateMap(text) {
    const map = new Map();
    String(text || "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((part) => {
        const [page, angle] = part.split(":").map((bit) => Number.parseInt(bit, 10));
        if (Number.isFinite(page) && Number.isFinite(angle)) map.set(page - 1, ((angle % 360) + 360) % 360);
      });
    return map;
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
    const rotateMap = parseRotateMap(options.rotateMap);
    const blanks = Math.max(0, Number.parseInt(options.blank || "0", 10) || 0);
    let order = parseOrder(options.order, count).filter((index) => !drop.has(index));
    if (!order.length) {
      order = Array.from({ length: count }, (_, i) => i).filter((index) => !drop.has(index));
    }
    if (!order.length && !blanks) throw new Error("That would delete every page.");
    await report(options, 1, 2, "Editing pages");
    const out = await PDFDocument.create();
    if (order.length) {
      const copied = await out.copyPages(src, order);
      copied.forEach((page, i) => {
        const sourceIndex = order[i];
        let extra = rotateMap.has(sourceIndex) ? rotateMap.get(sourceIndex) : 0;
        if (rotateBy && (!rotateOn || rotateOn.has(sourceIndex))) extra += rotateBy;
        if (extra) {
          page.setRotation(degrees(((page.getRotation().angle || 0) + extra + 360) % 360));
        }
        out.addPage(page);
      });
    }
    const size = src.getPage(0).getSize();
    for (let i = 0; i < blanks; i += 1) out.addPage([size.width, size.height]);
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

  function gridPoint(code, width, height, tw, th) {
    const col = code.includes("l") ? 0 : code.includes("r") ? 2 : 1;
    const row = code.includes("t") ? 2 : code.includes("b") ? 0 : 1;
    const xPad = 28;
    const yPad = 24;
    const x = col === 0 ? xPad : col === 2 ? width - xPad - tw : (width - tw) / 2;
    const y = row === 0 ? yPad : row === 2 ? height - yPad - th : (height - th) / 2;
    return { x: Math.max(12, x), y: Math.max(12, y) };
  }

  async function stamp(files, options) {
    const src = await loadPdf(files[0]);
    const font = await src.embedFont(StandardFonts.Helvetica);
    const mark = String(options.watermark || "").trim();
    const numbers = !!options.pageNumbers;
    const bates = String(options.bates || "").trim();
    const start = Number.parseInt(options.batesStart || "1", 10) || 1;
    const format = String(options.numberFormat || "Page {n} of {total}");
    const place = String(options.place || "mm");
    const numberPlace = String(options.numberPlace || "bm");
    const angle = Number.parseFloat(options.angle || "32") || 0;
    const opacity = Math.min(1, Math.max(0.05, Number.parseFloat(options.opacity || "0.18") || 0.18));
    const fontSize = Math.max(8, Number.parseInt(options.fontSize || "9", 10) || 9);
    if (!mark && !numbers && !bates) {
      throw new Error("Add a watermark, page numbers, or a Bates prefix.");
    }
    const range = String(options.stampRange || "").trim();
    const all = src.getPages();
    const count = all.length;
    const onPages = range ? new Set(parseRanges(range, count)) : null;
    for (let index = 0; index < count; index += 1) {
      if (onPages && !onPages.has(index)) continue;
      if (index === 0 || index % 8 === 0) {
        await report(options, index + 1, count, "Stamping pages");
      }
      const page = all[index];
      const { width, height } = page.getSize();
      if (mark) {
        const size = mark.length > 24 ? 18 : 28;
        const tw = font.widthOfTextAtSize(mark, size);
        const at = gridPoint(place, width, height, tw, size);
        page.drawText(mark, {
          x: at.x,
          y: at.y,
          size,
          font,
          color: rgb(0.9, 0.2, 0.18),
          opacity,
          rotate: degrees(angle),
        });
      }
      const n = index + 1;
      const bits = [];
      if (numbers) {
        bits.push(
          format
            .replaceAll("{n}", String(n))
            .replaceAll("{total}", String(count)),
        );
      }
      if (bates) bits.push(`${bates}${String(start + index).padStart(4, "0")}`);
      if (bits.length) {
        const line = bits.join("  ·  ");
        const tw = font.widthOfTextAtSize(line, fontSize);
        const at = gridPoint(numberPlace, width, height, tw, fontSize);
        drawLine(page, font, line, at.x, at.y, fontSize);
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
    const paper = String(options.paper || "fit");
    const orientation = String(options.orientation || "portrait");
    const marginKey = String(options.margin || "none");
    const merge = String(options.mergeImages || "1") !== "0";
    const papers = { a4: [595.28, 841.89], letter: [612, 792] };
    const margin = marginKey === "big" ? 72 : marginKey === "small" ? 36 : 0;

    async function oneDoc(list) {
      const out = await PDFDocument.create();
      for (let i = 0; i < list.length; i += 1) {
        await report(options, i + 1, list.length, "Placing images");
        const packed = await imageToPngBytes(list[i]);
        const image =
          packed.kind === "jpg" ? await out.embedJpg(packed.bytes) : await out.embedPng(packed.bytes);
        let pageW = image.width;
        let pageH = image.height;
        if (paper !== "fit" && papers[paper]) {
          pageW = papers[paper][0];
          pageH = papers[paper][1];
          if (orientation === "landscape") [pageW, pageH] = [pageH, pageW];
        } else if (orientation === "landscape" && pageH > pageW) {
          [pageW, pageH] = [pageH, pageW];
        }
        const page = out.addPage([pageW, pageH]);
        const boxW = Math.max(36, pageW - margin * 2);
        const boxH = Math.max(36, pageH - margin * 2);
        const scale = Math.min(boxW / image.width, boxH / image.height);
        const w = image.width * scale;
        const h = image.height * scale;
        page.drawImage(image, {
          x: (pageW - w) / 2,
          y: (pageH - h) / 2,
          width: w,
          height: h,
        });
      }
      return out;
    }

    if (!merge && files.length > 1) {
      const entries = [];
      for (let i = 0; i < files.length; i += 1) {
        const doc = await oneDoc([files[i]]);
        entries.push({
          name: `image-${String(i + 1).padStart(2, "0")}.pdf`,
          data: await pdfBytes(doc),
        });
      }
      return { blob: zipStore(entries), name: "images.zip", warning: "" };
    }
    const out = await oneDoc(files);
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

  async function sign(files, options) {
    const src = await loadPdf(files[0]);
    const raw = String(options.signature || "").trim();
    if (!raw) throw new Error("Draw or type a signature first.");
    let image;
    if (raw.startsWith("data:image")) {
      const bin = atob(raw.split(",")[1] || "");
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      image = await src.embedPng(bytes);
    } else {
      const font = await src.embedFont(StandardFonts.TimesRomanItalic);
      const pages = src.getPages();
      for (const page of pages) {
        const { width } = page.getSize();
        page.drawText(raw.slice(0, 40), {
          x: Math.max(36, width - 220),
          y: 36,
          size: 18,
          font,
          color: rgb(0.12, 0.09, 0.07),
        });
      }
      return savePdf(src, "signed.pdf");
    }
    const pages = src.getPages();
    const lastOnly = String(options.signWhere || "last") === "last";
    const targets = lastOnly ? [pages[pages.length - 1]] : pages;
    for (const page of targets) {
      const { width } = page.getSize();
      const w = 140;
      const h = (image.height / image.width) * w;
      page.drawImage(image, { x: width - w - 36, y: 28, width: w, height: h });
    }
    return savePdf(src, "signed.pdf");
  }

  async function redact(files, options) {
    const src = await loadPdf(files[0]);
    const count = src.getPageCount();
    const pages = String(options.redactPages || "").trim()
      ? parseRanges(options.redactPages, count)
      : Array.from({ length: count }, (_, i) => i);
    if (!pages.length) throw new Error("No pages to cover.");
    await report(options, 1, 2, "Covering pages");
    pages.forEach((index) => {
      const page = src.getPage(index);
      const { width, height } = page.getSize();
      page.drawRectangle({
        x: 0,
        y: 0,
        width,
        height,
        color: rgb(0, 0, 0),
      });
    });
    await report(options, 2, 2, "Writing PDF");
    return {
      ...(await savePdf(src, "redacted.pdf")),
      warning:
        "Black covers the page. This is not a forensic wipe of the original content stream.",
    };
  }

  async function annotate(files, options) {
    const src = await loadPdf(files[0]);
    const note = String(options.note || "").trim();
    if (!note) throw new Error("Add the text to place on the page.");
    const font = await src.embedFont(StandardFonts.Helvetica);
    const page = src.getPage(0);
    const { height } = page.getSize();
    page.drawText(note.slice(0, 120), {
      x: 48,
      y: height - 56,
      size: 14,
      font,
      color: rgb(0.85, 0.2, 0.12),
    });
    return {
      ...(await savePdf(src, "annotated.pdf")),
      warning: "Adds new text on the first page. It does not rewrite existing PDF text.",
    };
  }

  async function forms(files, options) {
    const src = await loadPdf(files[0]);
    const form = src.getForm();
    const font = await src.embedFont(StandardFonts.Helvetica);
    const pages = src.getPages();
    pages.forEach((page, index) => {
      const { width, height } = page.getSize();
      const field = form.createTextField(`bindmark.field.${index + 1}`);
      field.setText("");
      field.addToPage(page, {
        x: 48,
        y: height - 72,
        width: Math.min(280, width - 96),
        height: 22,
        borderWidth: 1,
        borderColor: rgb(0.1, 0.1, 0.1),
      });
      page.drawText(`Field ${index + 1}`, {
        x: 48,
        y: height - 48,
        size: 9,
        font,
        color: rgb(0.2, 0.2, 0.2),
      });
    });
    form.updateFieldAppearances(font);
    return {
      ...(await savePdf(src, "form.pdf")),
      warning: "Adds a text field at the top of each page. It does not detect existing forms.",
    };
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
      if (kind === "sign") return sign(list, opts);
      if (kind === "redact") return redact(list, opts);
      if (kind === "annotate") return annotate(list, opts);
      if (kind === "forms") return forms(list, opts);
      throw new Error("Unknown on-device job.");
    },
  };
})(window);
