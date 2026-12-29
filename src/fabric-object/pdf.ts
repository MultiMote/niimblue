import * as fabric from "fabric";
import type { PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { LabelProps } from "$/types";
import { OBJECT_DEFAULTS } from "$/defaults";
import { FileUtils } from "$/utils/file_utils";
import { LabelPropsUtils } from "$/utils/label_props_utils";

type PdfJsModule = typeof import("pdfjs-dist/legacy/build/pdf.mjs");

export interface PdfPreviewSource {
  objectIndex: number;
  pdf: PdfImage;
}

let pdfjsPromise: Promise<PdfJsModule> | undefined;

async function getPdfjs(): Promise<PdfJsModule> {
  if (pdfjsPromise === undefined) {
    pdfjsPromise = import("pdfjs-dist/legacy/build/pdf.mjs").then((pdfjsLib) => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/legacy/build/pdf.worker.mjs",
        import.meta.url,
      ).href;
      return pdfjsLib;
    });
  }
  return await pdfjsPromise;
}

async function renderDocumentPage(
  pdf: PDFDocumentProxy,
  pageIndex: number,
  targetWidth: number,
): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(pageIndex + 1);
  const baseViewport = page.getViewport({ scale: 1 });
  const pdfScale = targetWidth / baseViewport.width;
  const viewport = page.getViewport({ scale: pdfScale });

  const canvas: HTMLCanvasElement = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));

  await page.render({
    canvas,
    viewport,
  }).promise;

  return canvas;
}

/**
 * Canvas image backed by a PDF document kept in memory.
 * Serializes only the currently displayed page image; the PDF document and page
 * metadata are intentionally not included in canvas JSON.
 */
export class PdfImage extends fabric.FabricImage {
  static override type = "PdfImage";

  private pdfDocument?: PDFDocumentProxy;
  private pdfPage: number = 0;
  private pdfPageCount: number = 1;
  private pdfRenderWidth: number = 1;

  static async fromPdfFile(file: File, labelProps: LabelProps): Promise<PdfImage> {
    const pdfjsLib = await getPdfjs();
    const url = await FileUtils.blobToDataUrl(file);
    const loadingTask = pdfjsLib.getDocument({ url });
    const pdf = await loadingTask.promise;

    const renderWidth = LabelPropsUtils.sizeToPx(labelProps).width;
    const canvas = await renderDocumentPage(pdf, 0, renderWidth);

    const image = new this(canvas, {
      ...OBJECT_DEFAULTS,
      left: 0,
      top: 0,
    });

    image.pdfDocument = pdf;
    image.pdfPage = 0;
    image.pdfPageCount = pdf.numPages;
    image.pdfRenderWidth = renderWidth;

    return image;
  }

  hasPdfDocument(): boolean {
    return this.pdfDocument !== undefined;
  }

  getPdfPage(): number {
    return this.pdfPage;
  }

  getPdfPageCount(): number {
    return this.pdfPageCount;
  }

  async renderPage(pageIndex: number): Promise<HTMLCanvasElement | null> {
    if (
      this.pdfDocument === undefined ||
      pageIndex < 0 ||
      pageIndex >= this.pdfPageCount
    ) {
      return null;
    }

    return await renderDocumentPage(this.pdfDocument, pageIndex, this.pdfRenderWidth);
  }

  async setPdfPage(pageIndex: number): Promise<boolean> {
    const canvas = await this.renderPage(pageIndex);

    if (canvas === null) {
      return false;
    }

    this.setElement(canvas);
    this.pdfPage = pageIndex;
    this.setCoords();
    this.dirty = true;
    return true;
  }
}

fabric.classRegistry.setClass(PdfImage, "PdfImage");

export default PdfImage;
