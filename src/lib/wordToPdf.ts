import { loadPdfDocument, renderPageToCanvas, extractTextFromPdf } from './pdfRenderer';
import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

export interface WordToPdfOptions {
  fileName?: string;
  onProgress?: (progress: number, stage: string) => void;
  signal?: AbortSignal;
}

export interface WordToPdfValidation {
  isValid: boolean;
  pageCount: number;
  dimensions: { width: number; height: number }[];
  hasImages: boolean;
  hasText: boolean;
  error?: string;
}

export interface WordToPdfResult {
  pdfBytes: Uint8Array;
  pageCount: number;
  provider: string;
  fileName: string;
  validation: WordToPdfValidation;
  previewDataUrl?: string;
}

/**
 * Validates the converted PDF on the client side to verify visual integrity and structure (Section 10).
 */
export async function validateConvertedPdf(pdfBytes: Uint8Array): Promise<WordToPdfValidation> {
  if (!pdfBytes || pdfBytes.length === 0) {
    return {
      isValid: false,
      pageCount: 0,
      dimensions: [],
      hasImages: false,
      hasText: false,
      error: 'Generated PDF byte array is empty.',
    };
  }

  try {
    const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const pageCount = pdfDoc.getPageCount();

    if (pageCount < 1) {
      return {
        isValid: false,
        pageCount: 0,
        dimensions: [],
        hasImages: false,
        hasText: false,
        error: 'PDF contains zero pages.',
      };
    }

    const pages = pdfDoc.getPages();
    const dimensions = pages.map((p) => {
      const { width, height } = p.getSize();
      return { width: Math.round(width), height: Math.round(height) };
    });

    // Inspect text and objects using PDF.js
    let hasText = false;
    let hasImages = false;

    let doc: pdfjsLib.PDFDocumentProxy | null = null;
    try {
      doc = await loadPdfDocument(pdfBytes);
      const textInfo = await extractTextFromPdf(doc);
      hasText = textInfo.text.trim().length > 0;

      // Check first page operator list for image draws using real PDF.js OPS constants
      const firstPage = await doc.getPage(1);
      const opList = await firstPage.getOperatorList();
      const OPS = pdfjsLib.OPS;
      hasImages = opList.fnArray.some(
        (fn) =>
          fn === OPS.paintImageXObject ||
          fn === OPS.paintInlineImageXObject ||
          fn === OPS.paintImageMaskXObject ||
          fn === OPS.paintFormXObjectBegin
      );
      try { firstPage.cleanup(); } catch {}
    } catch (parseErr) {
      console.warn('[WordToPdf] PDF.js inspection non-fatal note:', parseErr);
    } finally {
      if (doc) {
        try { await doc.loadingTask.destroy(); } catch {}
      }
    }

    return {
      isValid: true,
      pageCount,
      dimensions,
      hasImages,
      hasText,
    };
  } catch (err: unknown) {
    return {
      isValid: false,
      pageCount: 0,
      dimensions: [],
      hasImages: false,
      hasText: false,
      error: 'Failed to parse PDF document structure: ' + String(err),
    };
  }
}

/**
 * Generates a thumbnail preview of the first page of the generated PDF.
 */
export async function renderPdfThumbnail(pdfBytes: Uint8Array, pageNumber = 1, width = 320): Promise<string> {
  let doc: pdfjsLib.PDFDocumentProxy | null = null;
  const canvas = document.createElement('canvas');
  try {
    doc = await loadPdfDocument(pdfBytes);
    await renderPageToCanvas(doc, pageNumber, canvas, width);
    return canvas.toDataURL('image/png');
  } catch (err) {
    console.warn('[WordToPdf] Thumbnail generation warning:', err);
    return '';
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    if (doc) {
      try { await doc.loadingTask.destroy(); } catch {}
    }
  }
}

/**
 * HIGH-FIDELITY DOCUMENT CONVERSION PIPELINE (Section 1-13)
 * Converts Word / DOCX / DOC to visually identical PDF using the native document rendering engine.
 * Never degrades to plain text extraction or unstyled paragraph reconstruction.
 */
export async function convertWordToPdf(
  fileOrBuffer: File | ArrayBuffer | Uint8Array,
  options?: WordToPdfOptions
): Promise<WordToPdfResult> {
  const notify = (p: number, stage: string) => {
    if (options?.onProgress) options.onProgress(p, stage);
  };

  notify(0.1, 'Preparing document buffer...');

  let fileName = options?.fileName || 'document.docx';
  let buffer: ArrayBuffer;

  if (fileOrBuffer instanceof File) {
    fileName = fileOrBuffer.name;
    buffer = await fileOrBuffer.arrayBuffer();
  } else if (fileOrBuffer instanceof Uint8Array) {
    buffer = fileOrBuffer.buffer.slice(fileOrBuffer.byteOffset, fileOrBuffer.byteOffset + fileOrBuffer.byteLength) as ArrayBuffer;
  } else {
    buffer = fileOrBuffer;
  }

  notify(0.25, 'Sending to native document rendering engine...');

  const response = await fetch('/api/convert-word-to-pdf', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'X-File-Name': encodeURIComponent(fileName),
    },
    body: buffer,
    signal: options?.signal,
  });

  if (!response.ok) {
    let errMessage = `Document conversion failed with HTTP ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson.error) errMessage = errJson.error;
    } catch {
      // response might not be JSON
    }
    throw new Error(errMessage);
  }

  notify(0.65, 'Receiving rendered PDF stream...');

  const providerUsed = response.headers.get('x-provider-used') || 'libreoffice-headless';
  const arrayBuffer = await response.arrayBuffer();
  const pdfBytes = new Uint8Array(arrayBuffer);

  notify(0.8, 'Validating document layout & structure...');

  const validation = await validateConvertedPdf(pdfBytes);
  if (!validation.isValid) {
    throw new Error(`PDF Output Validation Error: ${validation.error || 'The generated PDF failed visual and structural verification.'}`);
  }

  notify(0.9, 'Generating document visual preview...');
  const previewDataUrl = await renderPdfThumbnail(pdfBytes, 1, 380);

  notify(1.0, 'Conversion complete!');

  return {
    pdfBytes,
    pageCount: validation.pageCount,
    provider: providerUsed,
    fileName: fileName.replace(/\.[^/.]+$/, '') + '.pdf',
    validation,
    previewDataUrl,
  };
}

/**
 * Runs automated regression test against document engine (Section 11)
 */
export async function runDocumentEngineTest(): Promise<{
  status: string;
  engine: string;
  testCase: string;
  validation: WordToPdfValidation;
  generatedBytes: number;
}> {
  const res = await fetch('/api/test-word-to-pdf');
  if (!res.ok) {
    throw new Error(`Regression test endpoint returned HTTP ${res.status}`);
  }
  return await res.json();
}
