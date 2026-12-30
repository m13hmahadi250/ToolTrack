import './pdfPolyfill';
import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';

// Ensure pdf.js worker is properly configured (uses local bundled worker for 100% offline support)
if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  } catch {
    // Non-blocking fallback
  }
}

export type PdfCompressionPreset = 'maximum' | 'strong' | 'balanced' | 'high' | 'low' | 'smart' | 'target';

export interface PdfCompressionProgressDetails {
  page?: number;
  totalPages?: number;
  phase?: 'structure' | 'pages' | 'finalizing';
}

export interface PdfCompressionOptions {
  preset?: PdfCompressionPreset;
  targetSizeKb?: number;
  removeMetadata?: boolean;
  flattenForms?: boolean;
  signal?: AbortSignal;
  onProgress?: (progress: number, status: string, details?: PdfCompressionProgressDetails) => void;
}

export interface PdfCompressionResult {
  pdfBytes: Uint8Array;
  originalSizeBytes: number;
  outputSizeBytes: number;
  savedBytes: number;
  savedPercent: number;
  pageCount: number;
  wasCompressed: boolean;
  isAlreadyOptimized: boolean;
  statusMessage: string;
}

function formatBytesReadable(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getCompressionSettings(
  preset: PdfCompressionPreset,
  pageCount: number,
  targetSizeKb?: number
): { dpi: number; quality: number } {
  if (targetSizeKb && targetSizeKb > 0) {
    const totalTargetBytes = targetSizeKb * 1024;
    // Allow 8% safety budget for PDF structural overhead (xref, headers, catalogs)
    const budgetPerPage = (totalTargetBytes * 0.92) / Math.max(1, pageCount);

    if (budgetPerPage < 35_000) {
      return { dpi: 85, quality: 0.42 };
    } else if (budgetPerPage < 65_000) {
      return { dpi: 100, quality: 0.50 };
    } else if (budgetPerPage < 120_000) {
      return { dpi: 120, quality: 0.60 };
    } else if (budgetPerPage < 250_000) {
      return { dpi: 140, quality: 0.70 };
    } else {
      return { dpi: 160, quality: 0.78 };
    }
  }

  switch (preset) {
    case 'maximum':
      return { dpi: 90, quality: 0.50 };
    case 'strong':
      return { dpi: 120, quality: 0.62 };
    case 'balanced':
      return { dpi: 144, quality: 0.72 };
    case 'high':
    case 'low':
      return { dpi: 200, quality: 0.85 };
    case 'smart':
      return { dpi: 150, quality: 0.75 };
    case 'target':
      return { dpi: 120, quality: 0.60 };
    default:
      return { dpi: 144, quality: 0.72 };
  }
}

/**
 * Renders a PDF page to high-quality compressed JPEG bytes
 */
async function renderPageToJpeg(
  page: pdfjsLib.PDFPageProxy,
  dpi: number,
  quality: number
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const unscaledViewport = page.getViewport({ scale: 1 });
  const scale = dpi / 72;
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Canvas 2D context not available');
  }

  // Draw clean opaque white background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Render PDF.js page onto canvas
  const renderTask = page.render({
    canvasContext: ctx,
    viewport,
  } as unknown as Parameters<typeof page.render>[0]);
  await renderTask.promise;

  // Convert to JPEG blob
  let jpegBlob: Blob | null = await new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality);
  });

  let bytes: Uint8Array;
  if (jpegBlob && jpegBlob.size > 0) {
    const arrayBuffer = await jpegBlob.arrayBuffer();
    bytes = new Uint8Array(arrayBuffer);
  } else {
    // Fallback if toBlob returns null (e.g. tainted canvas or resource limitation)
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const base64 = dataUrl.split(',')[1] || '';
    const binary = atob(base64);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
  }

  // Free canvas buffer memory immediately
  canvas.width = 0;
  canvas.height = 0;

  return {
    bytes,
    width: unscaledViewport.width,
    height: unscaledViewport.height,
  };
}

/**
 * Safe PDF.js loader with defensive buffer clone
 */
async function loadSafePdfJsDoc(inputBytes: Uint8Array): Promise<pdfjsLib.PDFDocumentProxy> {
  const safeCopy = new Uint8Array(inputBytes.length);
  safeCopy.set(inputBytes);

  const version = (pdfjsLib as { version?: string }).version || '6.3.289';
  const loadingTask = pdfjsLib.getDocument({
    data: safeCopy,
    cMapUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/cmaps/`,
    cMapPacked: true,
  });

  return await loadingTask.promise;
}

/**
 * Format-Aware, Anti-Bloat PDF Compression Engine
 * Dual-stage pipeline:
 *  - Primary: Ghostscript / Libvips Server Stream & Image Downsampling Engine
 *  - Fallback: Pure Client-Side Lossless & Adaptive Raster Pass
 *  - Strict Anti-Bloat: Output size is never permitted to exceed input size.
 */
export async function compressPdfEngine(
  pdfInput: ArrayBuffer | Uint8Array,
  options: PdfCompressionOptions = {}
): Promise<PdfCompressionResult> {
  const inputBytes = pdfInput instanceof Uint8Array ? pdfInput : new Uint8Array(pdfInput);
  const originalSizeBytes = inputBytes.length;
  const preset = options.preset || 'balanced';

  if (options.signal?.aborted) {
    throw new DOMException('PDF compression cancelled by user', 'AbortError');
  }

  if (options.onProgress) {
    options.onProgress(0.1, 'Analyzing document streams & embedded resources...', {
      page: 0,
      totalPages: 1,
      phase: 'structure',
    });
  }

  // -------------------------------------------------------------------------
  // STAGE 1: Primary High-Performance Server Engine (Ghostscript Stream Compaction)
  // -------------------------------------------------------------------------
  if (typeof fetch === 'function') {
    try {
      if (options.onProgress) {
        options.onProgress(0.3, 'Optimizing PDF streams & downsampling embedded images...', {
          page: 0,
          totalPages: 1,
          phase: 'structure',
        });
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/octet-stream',
        'X-Preset': preset,
      };
      if (options.targetSizeKb && options.targetSizeKb > 0) {
        headers['X-Target-Size-KB'] = String(options.targetSizeKb);
      }
      if (options.removeMetadata !== undefined) {
        headers['X-Remove-Metadata'] = String(options.removeMetadata);
      }

      const res = await fetch('/api/compress-pdf', {
        method: 'POST',
        headers,
        body: new Blob([new Uint8Array(inputBytes)]),
        signal: options.signal,
      });

      if (res.ok) {
        const arr = await res.arrayBuffer();
        const serverPdfBytes = new Uint8Array(arr);
        const serverOutputSize = serverPdfBytes.length;

        // Enforce anti-bloat client-side: never trust headers blindly
        const actuallySmaller = serverOutputSize > 0 && serverOutputSize < originalSizeBytes;
        const pdfBytes = actuallySmaller ? serverPdfBytes : inputBytes;
        const outputSizeBytes = pdfBytes.length;
        const wasCompressed = actuallySmaller;
        const isAlreadyOptimized = !actuallySmaller;
        const savedBytes = actuallySmaller ? originalSizeBytes - serverOutputSize : 0;
        const savedPercent = actuallySmaller
          ? Number(((savedBytes / originalSizeBytes) * 100).toFixed(1))
          : 0;

        let statusMessage = '';
        if (wasCompressed) {
          statusMessage = `Optimized file size by ${savedPercent}% (${formatBytesReadable(savedBytes)} saved) while preserving searchable text and vector layouts.`;
        } else {
          statusMessage = 'This PDF is already highly optimized. Original file preserved to prevent size increase.';
        }

        const headerPageCount = Number(res.headers.get('x-page-count') || 0);
        let docPageCount = headerPageCount > 0 ? headerPageCount : 1;
        if (headerPageCount <= 0) {
          try {
            const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
            docPageCount = doc.getPageCount();
          } catch {}
        }

        if (options.onProgress) {
          options.onProgress(1.0, 'Optimization complete!', {
            page: docPageCount,
            totalPages: docPageCount,
            phase: 'finalizing',
          });
        }

        return {
          pdfBytes,
          originalSizeBytes,
          outputSizeBytes,
          savedBytes,
          savedPercent,
          pageCount: docPageCount,
          wasCompressed,
          isAlreadyOptimized,
          statusMessage,
        };
      }
    } catch (serverErr: any) {
      if (serverErr?.name === 'AbortError') throw serverErr;
      console.warn('[PDF Compression] Server engine unavailable, running local client pass:', serverErr);
    }
  }

  // -------------------------------------------------------------------------
  // STAGE 2: Client-Side Fallback (Lossless Vector Compaction & Adaptive Pass)
  // -------------------------------------------------------------------------
  const hasDom =
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    typeof document.createElement === 'function';

  let pass1Doc: PDFDocument;
  let pageCount = 1;
  try {
    pass1Doc = await PDFDocument.load(inputBytes, { ignoreEncryption: true });
    pageCount = pass1Doc.getPageCount();
  } catch (err) {
    throw new Error('Failed to load PDF document: ' + String(err));
  }

  if (options.removeMetadata !== false) {
    pass1Doc.setTitle('');
    pass1Doc.setAuthor('');
    pass1Doc.setSubject('');
    pass1Doc.setKeywords([]);
    pass1Doc.setProducer('ToolTrack PDF Engine');
    pass1Doc.setCreator('ToolTrack');
  }

  if (options.flattenForms) {
    try {
      const form = pass1Doc.getForm();
      form.flatten();
    } catch {
      // PDF may not contain form fields
    }
  }

  let pass1Bytes: Uint8Array | null = null;
  try {
    pass1Bytes = await pass1Doc.save({
      useObjectStreams: true,
      addDefaultPage: false,
      objectsPerTick: 50,
    });
  } catch {
    // If Pass 1 save fails, continue with original input
  }

  if (options.signal?.aborted) {
    throw new DOMException('PDF compression cancelled by user', 'AbortError');
  }

  if (options.onProgress) {
    options.onProgress(0.2, 'Optimizing internal vector streams & fonts...', {
      page: 0,
      totalPages: pageCount,
      phase: 'structure',
    });
  }

  // -------------------------------------------------------------------------
  // PASS 2: Adaptive Raster Re-encoding & Downsampling
  // -------------------------------------------------------------------------
  let rasterBytes: Uint8Array | null = null;

  // Decide if Pass 2 should be executed:
  // - Always if DOM is available AND (preset is maximum/strong/target, or targetSizeKb requested,
  //   or Pass 1 didn't achieve significant reduction > 8%)
  const pass1Saved = pass1Bytes ? originalSizeBytes - pass1Bytes.length : 0;
  const pass1SavedPct = (pass1Saved / originalSizeBytes) * 100;
  const targetBytes = options.targetSizeKb ? options.targetSizeKb * 1024 : 0;
  const pass1ExceedsTarget = targetBytes > 0 && pass1Bytes && pass1Bytes.length > targetBytes;

  const shouldRunPass2 =
    hasDom &&
    (preset === 'maximum' ||
      preset === 'strong' ||
      targetBytes > 0 ||
      pass1SavedPct < 8 ||
      pass1ExceedsTarget);

  if (shouldRunPass2) {
    let pdfJsDoc: pdfjsLib.PDFDocumentProxy | null = null;
    try {
      const { dpi, quality } = getCompressionSettings(preset, pageCount, options.targetSizeKb);
      pdfJsDoc = await loadSafePdfJsDoc(inputBytes);

      const renderDocAt = async (curDpi: number, curQuality: number, progressBase: number, progressSpan: number): Promise<Uint8Array> => {
        const outDoc = await PDFDocument.create();
        for (let i = 1; i <= pageCount; i++) {
          if (options.signal?.aborted) {
            throw new DOMException('PDF compression cancelled by user', 'AbortError');
          }
          if (options.onProgress) {
            options.onProgress(
              progressBase + (i / pageCount) * progressSpan,
              `Compacting and downsampling page ${i} of ${pageCount}...`,
              { page: i, totalPages: pageCount, phase: 'pages' }
            );
          }
          const page = await pdfJsDoc!.getPage(i);
          try {
            const { bytes: jpegData, width: origWidth, height: origHeight } = await renderPageToJpeg(
              page,
              curDpi,
              curQuality
            );
            const embeddedImage = await outDoc.embedJpg(jpegData);
            const newPage = outDoc.addPage([origWidth, origHeight]);
            newPage.drawImage(embeddedImage, {
              x: 0,
              y: 0,
              width: origWidth,
              height: origHeight,
            });
          } finally {
            try {
              page.cleanup();
            } catch {}
          }
        }
        if (options.removeMetadata !== false) {
          outDoc.setProducer('ToolTrack PDF Engine');
          outDoc.setCreator('ToolTrack');
        }
        return await outDoc.save({ useObjectStreams: true });
      };

      rasterBytes = await renderDocAt(dpi, quality, 0.2, 0.55);

      // Iterative target-size calibration ladder (works for any page count)
      if (targetBytes > 0 && rasterBytes.length > targetBytes) {
        const steps = [
          { d: Math.max(72, Math.round(dpi * 0.80)), q: Math.max(0.36, quality * 0.72) },
          { d: Math.max(60, Math.round(dpi * 0.65)), q: Math.max(0.30, quality * 0.58) },
          { d: Math.max(48, Math.round(dpi * 0.50)), q: Math.max(0.24, quality * 0.45) },
        ];
        for (const step of steps) {
          if (rasterBytes.length <= targetBytes) break;
          if (options.onProgress) {
            options.onProgress(0.82, 'Calibrating quality to meet target size limit...', {
              page: pageCount,
              totalPages: pageCount,
              phase: 'pages',
            });
          }
          const cand = await renderDocAt(step.d, step.q, 0.76, 0.14);
          if (cand.length < rasterBytes.length) {
            rasterBytes = cand;
          }
        }
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') throw err;
      console.warn('PDF.js raster compression pass failed, falling back to Pass 1:', err);
    } finally {
      if (pdfJsDoc) {
        try {
          await pdfJsDoc.loadingTask.destroy();
        } catch {}
      }
    }
  }

  if (options.onProgress) {
    options.onProgress(0.95, 'Finalizing output & verifying compression...', {
      page: pageCount,
      totalPages: pageCount,
      phase: 'finalizing',
    });
  }

  // -------------------------------------------------------------------------
  // PASS 3: Candidate Evaluation & Anti-Bloat Selection
  // -------------------------------------------------------------------------
  let finalBytes: Uint8Array = inputBytes;
  let wasCompressed = false;
  let isAlreadyOptimized = false;
  let statusMessage = '';

  // Evaluate candidates
  let selectedCandidate: Uint8Array | null = null;

  if (rasterBytes && pass1Bytes) {
    if (targetBytes > 0) {
      // If target size requested, pick candidate closest to / under target
      const rasterUnder = rasterBytes.length <= targetBytes;
      const pass1Under = pass1Bytes.length <= targetBytes;
      if (rasterUnder && !pass1Under) {
        selectedCandidate = rasterBytes;
      } else if (pass1Under && !rasterUnder) {
        selectedCandidate = pass1Bytes;
      } else {
        selectedCandidate = rasterBytes.length < pass1Bytes.length ? rasterBytes : pass1Bytes;
      }
    } else if (preset === 'maximum' || preset === 'strong') {
      selectedCandidate = rasterBytes.length < pass1Bytes.length ? rasterBytes : pass1Bytes;
    } else if (preset === 'balanced') {
      // Preserve searchable text/vectors unless raster achieves at least 25% extra savings over Pass 1
      if (rasterBytes.length < originalSizeBytes && rasterBytes.length < pass1Bytes.length * 0.75) {
        selectedCandidate = rasterBytes;
      } else if (pass1Bytes.length < originalSizeBytes) {
        selectedCandidate = pass1Bytes;
      } else if (rasterBytes.length < originalSizeBytes) {
        selectedCandidate = rasterBytes;
      } else {
        selectedCandidate = null;
      }
    } else {
      // High preset: prefer pass 1 (keeps vector text crisp) if it achieved any savings
      if (pass1Bytes.length < originalSizeBytes && pass1SavedPct >= 5) {
        selectedCandidate = pass1Bytes;
      } else {
        selectedCandidate = rasterBytes.length < pass1Bytes.length ? rasterBytes : pass1Bytes;
      }
    }
  } else if (rasterBytes) {
    selectedCandidate = rasterBytes;
  } else if (pass1Bytes) {
    selectedCandidate = pass1Bytes;
  }

  // Strictly enforce anti-bloat: Output MUST be smaller than original
  if (selectedCandidate && selectedCandidate.length < originalSizeBytes) {
    finalBytes = selectedCandidate;
    wasCompressed = true;
    const savedBytes = originalSizeBytes - finalBytes.length;
    const savedPercent = Math.round((savedBytes / originalSizeBytes) * 100);
    const beforeStr = formatBytesReadable(originalSizeBytes);
    const afterStr = formatBytesReadable(finalBytes.length);
    const savedStr = formatBytesReadable(savedBytes);

    statusMessage = `Successfully compressed from ${beforeStr} to ${afterStr} (${savedPercent}% saved, ${savedStr} reduction).`;
  } else {
    // If no candidate was smaller than input, preserve original file completely
    finalBytes = inputBytes;
    wasCompressed = false;
    isAlreadyOptimized = true;
    statusMessage = `Your PDF is already fully optimized at ${formatBytesReadable(originalSizeBytes)}. Original document preserved to prevent size increase.`;
  }

  const outputSizeBytes = finalBytes.length;
  const savedBytes = Math.max(0, originalSizeBytes - outputSizeBytes);
  const savedPercent = originalSizeBytes > 0 ? Math.round((savedBytes / originalSizeBytes) * 100) : 0;

  if (options.onProgress) {
    options.onProgress(1.0, 'Complete!');
  }

  return {
    pdfBytes: finalBytes,
    originalSizeBytes,
    outputSizeBytes,
    savedBytes,
    savedPercent,
    pageCount,
    wasCompressed,
    isAlreadyOptimized,
    statusMessage,
  };
}
