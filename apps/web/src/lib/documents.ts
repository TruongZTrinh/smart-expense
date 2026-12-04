import { parseDocument, type CaptureDraft } from "@expense/core";
export async function readPdf(
  file: File,
  signal: AbortSignal,
  ocr: (canvas: HTMLCanvasElement) => Promise<string>,
  progress: (message: string) => void,
): Promise<CaptureDraft> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf/pdf.worker.min.mjs";
  signal.throwIfAborted();
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-")
    throw Error("Invalid PDF header");
  const task = pdfjs.getDocument({
    data: bytes,
    stopAtErrors: true,
    disableAutoFetch: true,
    disableStream: true,
    verbosity: 0,
    cMapUrl: "/pdf/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdf/standard_fonts/",
    wasmUrl: "/pdf/wasm/",
    maxImageSize: 12000000,
  });
  const stop = () => {
    void task.destroy();
  };
  signal.addEventListener("abort", stop, { once: true });
  let text = "";
  try {
    task.onPassword = () => {
      void task.destroy();
    };
    const doc = await task.promise;
    if (doc.numPages > 12) throw Error("Choose a PDF with at most 12 pages");
    for (let n = 1; n <= doc.numPages; n++) {
      signal.throwIfAborted();
      progress(`Reading PDF page ${n} of ${doc.numPages}`);
      const page = await doc.getPage(n),
        content = await page.getTextContent();
      let pageText = "",
        lastY: number | undefined;
      for (const item of content.items)
        if ("str" in item) {
          const y = item.transform[5];
          if (lastY !== undefined && Math.abs(y - lastY) > 3) pageText += "\n";
          pageText += item.str + (item.hasEOL ? "\n" : " ");
          lastY = y;
        }
      if (pageText.trim().length < 12) {
        const base = page.getViewport({ scale: 1 }),
          scale = Math.min(2, 2200 / Math.max(base.width, base.height));
        const viewport = page.getViewport({ scale }),
          canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        if (canvas.width * canvas.height > 6000000)
          throw Error("PDF page exceeds the pixel limit");
        try {
          await page.render({ canvas, viewport }).promise;
          signal.throwIfAborted();
          pageText = await ocr(canvas);
        } finally {
          canvas.width = 0;
          canvas.height = 0;
        }
      }
      text += pageText + "\n";
      page.cleanup();
      if (text.length > 128000) throw Error("PDF text exceeds the local limit");
    }
    signal.throwIfAborted();
    const draft = parseDocument(text);
    if (doc.numPages > 1)
      draft.warnings.push(
        "Multiple PDF pages were combined. Confirm this is one transaction; import separate documents separately.",
      );
    return draft;
  } finally {
    signal.removeEventListener("abort", stop);
    await task.destroy();
  }
}
