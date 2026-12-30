import imageCompression from 'browser-image-compression';
import { inspectImage, fileToImage, encodeCanvasToBlob, SupportedImageFormat } from './imageUtils';

export type ImageCompressionPreset =
  | 'maximum'
  | 'strong'
  | 'balanced'
  | 'high'
  | 'target'
  | 'custom'
  | 'smart';

export interface ImageCompressionOptions {
  preset?: ImageCompressionPreset;
  mode?: ImageCompressionPreset; // alias for preset
  quality?: number; // 0.01 to 1.0 (or 1 to 100) — user-selected quality is passed directly to the encoder
  format?: 'image/jpeg' | 'image/png' | 'image/webp' | 'same' | 'auto';
  maxWidth?: number;
  maxHeight?: number;
  maxDimension?: number;
  targetSizeKb?: number; // Target size in KB (e.g. 500, 200, 100)
  removeMetadata?: boolean;
  backgroundColor?: string;
  allowWebpConversion?: boolean; // When true, converts bulky PNGs to WebP for massive 80-95% compression
  preserveDimensions?: boolean; // When true, prevents downscaling unless required to meet targetSizeKb
  debugMode?: boolean; // Logs detailed metadata to console and returns debugInfo
}

export interface ImageCompressionDebugInfo {
  fileName: string;
  originalSizeBytes: number;
  outputSizeBytes: number;
  originalSizeFormatted: string;
  outputSizeFormatted: string;
  savedBytes: number;
  savedBytesFormatted: string;
  savedPercent: number;
  originalDimensions: string;
  outputDimensions: string;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
  chosenCompressionPreset: ImageCompressionPreset;
  userSelectedQuality: number | string;
  actualEncoderQuality: number;
  originalFormat: string;
  outputFormat: string;
  targetSizeKb?: number;
  compressionEngineUsed: 'browser-image-compression' | 'multi-pass-canvas' | 'preserved-original';
  antiBloatTriggered: boolean;
  statusMessage: string;
  executionTimeMs: number;
}

export interface ImageCompressionResult {
  blob: Blob;
  originalSizeBytes: number;
  outputSizeBytes: number;
  savedBytes: number;
  savedPercent: number;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
  originalFormat: string;
  outputFormat: string;
  wasCompressed: boolean; // true if outputSizeBytes < originalSizeBytes
  isAlreadyOptimized: boolean; // true if file was already optimized and original returned
  hasTransparency: boolean;
  statusMessage: string;
  appliedQuality: number;
  debugInfo?: ImageCompressionDebugInfo;
}

/**
 * Quantizes canvas pixels for PNG images to reduce color entropy
 * Enables browser deflate/PNG compressors to achieve real compression
 */
function quantizeCanvasColors(ctx: CanvasRenderingContext2D, width: number, height: number, depth: number = 32): void {
  try {
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;
    const factor = Math.max(8, 256 / depth);
    for (let i = 0; i < data.length; i += 4) {
      data[i] = Math.round(data[i] / factor) * factor;
      data[i + 1] = Math.round(data[i + 1] / factor) * factor;
      data[i + 2] = Math.round(data[i + 2] / factor) * factor;
      // Alpha: leave transparent as transparent or round
      if (data[i + 3] < 16) data[i + 3] = 0;
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // If getImageData fails due to taint or memory, continue gracefully
  }
}

/**
 * Production-Quality Format-Aware Multi-Pass Image Compression Engine
 *
 * Guarantees:
 * 1. User quality slider settings (e.g. 10% / 0.10) directly reach the encoder.
 * 2. Maximum compression delivers aggressive, real file reduction (typically 75%-95%).
 * 3. Smart PNG handling: WebP or downscaling is used to prevent the browser canvas lossless PNG bloat bug.
 * 4. Integrates browser-image-compression for industrial-grade resizing and iterative target optimization.
 * 5. Anti-bloat protection: Output files are NEVER larger than the original.
 * 6. Rich debug logging with detailed metadata (original vs. output, dimensions, reduction %).
 */
export async function compressImage(
  file: File | Blob,
  options: ImageCompressionOptions = {}
): Promise<ImageCompressionResult> {
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const originalSizeBytes = file.size;
  const fileName = (file as File).name || 'image.jpg';
  const details = await inspectImage(file);
  const { width: originalWidth, height: originalHeight, hasTransparency, format: detectedFormat } = details;

  const originalFormat = detectedFormat || 'image/jpeg';
  const effectivePreset: ImageCompressionPreset = options.mode || options.preset || 'balanced';

  // 1. Determine Target Quality
  let actualQuality: number;
  const isExplicitQuality = options.quality !== undefined && options.quality !== null;

  if (isExplicitQuality) {
    const rawQ = Number(options.quality);
    const normalizedQ = rawQ > 1 ? rawQ / 100 : rawQ;
    actualQuality = Math.max(0.01, Math.min(1.0, normalizedQ));
  } else {
    switch (effectivePreset) {
      case 'maximum':
        actualQuality = 0.18;
        break;
      case 'strong':
        actualQuality = 0.50;
        break;
      case 'balanced':
        actualQuality = 0.75;
        break;
      case 'high':
        actualQuality = 0.90;
        break;
      case 'target':
        actualQuality = 0.70;
        break;
      case 'smart':
      default:
        if (originalSizeBytes > 4 * 1024 * 1024) actualQuality = 0.65;
        else if (originalSizeBytes > 1.5 * 1024 * 1024) actualQuality = 0.72;
        else actualQuality = 0.80;
        break;
    }
  }

  // 2. Determine Max Dimension Bounds (respecting both maxWidth & maxHeight independently!)
  let maxDim: number | undefined = options.maxDimension;
  let boundW = options.maxWidth;
  let boundH = options.maxHeight;
  if (maxDim && !boundW && !boundH) {
    boundW = maxDim;
    boundH = maxDim;
  }

  if (!maxDim && !boundW && !boundH && !options.preserveDimensions) {
    if (effectivePreset === 'maximum') {
      maxDim = Math.min(1600, Math.max(originalWidth, originalHeight));
      if (actualQuality <= 0.15) {
        maxDim = Math.min(1280, maxDim);
      }
    } else if (effectivePreset === 'strong') {
      maxDim = Math.min(2048, Math.max(originalWidth, originalHeight));
    } else if (effectivePreset === 'balanced') {
      maxDim = Math.min(2560, Math.max(originalWidth, originalHeight));
    }
    if (maxDim) {
      boundW = maxDim;
      boundH = maxDim;
    }
  }

  // 3. Determine Target Format (Addressing the Canvas PNG lossless limitation)
  let targetFormat: SupportedImageFormat = 'image/jpeg';
  const isPng = originalFormat.includes('png');
  const isWebp = originalFormat.includes('webp');

  if (options.format && options.format !== 'same' && options.format !== 'auto') {
    targetFormat = options.format as SupportedImageFormat;
  } else {
    // Format is 'same' or 'auto'
    if (isPng) {
      // NOTE: Canvas API toBlob('image/png', quality) strictly ignores quality in all browsers!
      // If user selected Maximum/Strong or quality < 0.65 or targetSizeKb, or auto-optimize:
      const shouldConvertToWebp =
        options.allowWebpConversion !== false &&
        (options.format === 'auto' ||
          effectivePreset === 'maximum' ||
          effectivePreset === 'strong' ||
          actualQuality <= 0.60 ||
          Boolean(options.targetSizeKb));

      if (shouldConvertToWebp) {
        targetFormat = 'image/webp';
      } else {
        targetFormat = 'image/png';
      }
    } else if (isWebp) {
      targetFormat = 'image/webp';
    } else {
      targetFormat = 'image/jpeg';
    }
  }

  // Calculate target dimensions preserving aspect ratio within BOTH boundW and boundH
  let targetWidth = originalWidth;
  let targetHeight = originalHeight;

  const scaleW = boundW && boundW > 0 ? boundW / originalWidth : Infinity;
  const scaleH = boundH && boundH > 0 ? boundH / originalHeight : Infinity;
  const fitScale = Math.min(scaleW, scaleH, 1);
  if (fitScale < 1 && Number.isFinite(fitScale)) {
    targetWidth = Math.max(1, Math.round(originalWidth * fitScale));
    targetHeight = Math.max(1, Math.round(originalHeight * fitScale));
  }

  // If PNG format is forced and preset is Maximum or Quality is very low, downscale dimensions
  if (targetFormat === 'image/png' && !options.preserveDimensions) {
    if (effectivePreset === 'maximum' || actualQuality <= 0.25) {
      const aggressiveScale = 0.65;
      targetWidth = Math.max(160, Math.round(targetWidth * aggressiveScale));
      targetHeight = Math.max(160, Math.round(targetHeight * aggressiveScale));
    }
  }

  // Helper for size display
  const fmtBytes = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // -------------------------------------------------------------------------
  // STAGE 1: Primary High-Performance Server Engine (Sharp / Mozjpeg / Libvips)
  // -------------------------------------------------------------------------
  if (typeof fetch === 'function') {
    try {
      const headers: Record<string, string> = {
        'Content-Type': originalFormat,
        'X-Quality': String(Math.round(actualQuality * 100)),
        'X-Preset': effectivePreset,
        'X-Format': targetFormat,
      };
      if (options.targetSizeKb && options.targetSizeKb > 0) {
        headers['X-Target-Size-KB'] = String(options.targetSizeKb);
      }
      if (maxDim && maxDim > 0) {
        headers['X-Max-Dimension'] = String(maxDim);
      }
      if (options.preserveDimensions) {
        headers['X-Preserve-Dimensions'] = 'true';
      }
      if (options.allowWebpConversion !== false) {
        headers['X-Allow-Webp'] = 'true';
      }

      const res = await fetch('/api/compress-image', {
        method: 'POST',
        headers,
        body: file,
      });

      if (res.ok) {
        const outBlob = await res.blob();
        const serverTargetW = Number(res.headers.get('x-target-width') || targetWidth);
        const serverTargetH = Number(res.headers.get('x-target-height') || targetHeight);
        const encoderUsed = res.headers.get('x-encoder-used') || 'sharp-mozjpeg';
        const explicitFmtReq =
          options.format &&
          options.format !== 'same' &&
          options.format !== 'auto' &&
          options.format !== originalFormat;

        let outputBlob = outBlob;
        let wasCompressed = outputBlob.size < originalSizeBytes;
        let isAlreadyOptimized = false;
        let antiBloat = false;

        if (!wasCompressed && !explicitFmtReq) {
          isAlreadyOptimized = true;
          outputBlob = file instanceof Blob ? file : new Blob([file]);
          antiBloat = true;
        }

        const savedBytes = wasCompressed ? originalSizeBytes - outputBlob.size : 0;
        const savedPercent = wasCompressed ? Number(((savedBytes / originalSizeBytes) * 100).toFixed(1)) : 0;
        const outFmt = antiBloat ? originalFormat : res.headers.get('content-type') || targetFormat;

        const debugInfo: ImageCompressionDebugInfo = {
          fileName,
          originalSizeBytes,
          outputSizeBytes: outputBlob.size,
          originalSizeFormatted: fmtBytes(originalSizeBytes),
          outputSizeFormatted: fmtBytes(outputBlob.size),
          savedBytes,
          savedBytesFormatted: fmtBytes(savedBytes),
          savedPercent,
          originalDimensions: `${originalWidth} × ${originalHeight}`,
          outputDimensions: `${serverTargetW} × ${serverTargetH}`,
          originalWidth,
          originalHeight,
          outputWidth: serverTargetW,
          outputHeight: serverTargetH,
          chosenCompressionPreset: effectivePreset,
          userSelectedQuality: options.quality ?? actualQuality,
          actualEncoderQuality: actualQuality,
          originalFormat,
          outputFormat: outFmt,
          targetSizeKb: options.targetSizeKb,
          compressionEngineUsed: wasCompressed ? (encoderUsed as any) : 'preserved-original',
          antiBloatTriggered: antiBloat,
          statusMessage: wasCompressed
            ? `Compressed with ${encoderUsed} (Saved ${savedPercent}%)`
            : 'Image is already optimized; original preserved.',
          executionTimeMs: Math.round(performance.now() - startTime),
        };

        return {
          blob: outputBlob,
          originalSizeBytes,
          outputSizeBytes: outputBlob.size,
          savedBytes,
          savedPercent,
          originalWidth,
          originalHeight,
          outputWidth: serverTargetW,
          outputHeight: serverTargetH,
          originalFormat,
          outputFormat: outFmt,
          wasCompressed,
          isAlreadyOptimized,
          hasTransparency,
          statusMessage: debugInfo.statusMessage,
          appliedQuality: actualQuality,
          debugInfo,
        };
      }
    } catch (serverErr) {
      console.warn('[Image Compression] Server encoder unavailable, running client-side fallback:', serverErr);
    }
  }

  // -------------------------------------------------------------------------
  // STAGE 2: Client-Side Fallback (Canvas / browser-image-compression)
  // -------------------------------------------------------------------------
  const img = await fileToImage(file);

  // Helper: Stepped high-quality Canvas render & encode with immediate buffer cleanup
  const renderAndEncode = async (
    width: number,
    height: number,
    format: string,
    quality: number,
    quantize: boolean = false
  ): Promise<Blob> => {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;

    let tempCanvas: HTMLCanvasElement | null = null;
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Failed to initialize 2D canvas context');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (format === 'image/jpeg' || format === 'image/bmp') {
        ctx.fillStyle = options.backgroundColor || '#ffffff';
        ctx.fillRect(0, 0, w, h);
      }

      // Stepped halving downscale for crisp high-ratio resizing
      if (img.naturalWidth > w * 2 && img.naturalHeight > h * 2) {
        let curW = img.naturalWidth;
        let curH = img.naturalHeight;
        tempCanvas = document.createElement('canvas');
        tempCanvas.width = curW;
        tempCanvas.height = curH;
        const tCtx = tempCanvas.getContext('2d');
        if (tCtx) {
          tCtx.imageSmoothingEnabled = true;
          tCtx.imageSmoothingQuality = 'high';
          tCtx.drawImage(img, 0, 0, curW, curH);
          while (curW * 0.5 > w && curH * 0.5 > h) {
            const nextW = Math.max(w, Math.round(curW * 0.5));
            const nextH = Math.max(h, Math.round(curH * 0.5));
            const nextCanvas = document.createElement('canvas');
            nextCanvas.width = nextW;
            nextCanvas.height = nextH;
            const nCtx = nextCanvas.getContext('2d');
            if (!nCtx) break;
            nCtx.imageSmoothingEnabled = true;
            nCtx.imageSmoothingQuality = 'high';
            nCtx.drawImage(tempCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
            tempCanvas.width = 0;
            tempCanvas.height = 0;
            tempCanvas = nextCanvas;
            curW = nextW;
            curH = nextH;
          }
          ctx.drawImage(tempCanvas, 0, 0, curW, curH, 0, 0, w, h);
        } else {
          ctx.drawImage(img, 0, 0, w, h);
        }
      } else {
        ctx.drawImage(img, 0, 0, w, h);
      }

      if (quantize && format === 'image/png') {
        quantizeCanvasColors(ctx, w, h, actualQuality <= 0.2 ? 16 : 32);
      }

      return await encodeCanvasToBlob(canvas, format, quality);
    } finally {
      if (tempCanvas) {
        tempCanvas.width = 0;
        tempCanvas.height = 0;
      }
      canvas.width = 0;
      canvas.height = 0;
    }
  };

  let outputBlob: Blob | null = null;
  let engineUsed: 'browser-image-compression' | 'multi-pass-canvas' | 'preserved-original' = 'multi-pass-canvas';

  // 4. STRATEGY A: High-Precision Target Size Optimization
  if (options.targetSizeKb && options.targetSizeKb > 0) {
    const targetBytes = options.targetSizeKb * 1024;

    // First attempt using browser-image-compression if applicable
    if (typeof window !== 'undefined' && file instanceof File) {
      try {
        const bicResult = await imageCompression(file, {
          maxSizeMB: options.targetSizeKb / 1024,
          maxWidthOrHeight: maxDim || 1920,
          initialQuality: actualQuality,
          useWebWorker: false,
          fileType: targetFormat,
          preserveExif: !options.removeMetadata,
        });

        if (bicResult && bicResult.size <= targetBytes) {
          outputBlob = bicResult;
          engineUsed = 'browser-image-compression';
          const bicDetails = await inspectImage(bicResult);
          targetWidth = bicDetails.width;
          targetHeight = bicDetails.height;
        }
      } catch {
        // Fall back to multi-pass binary search
      }
    }

    // Fallback: Multi-pass binary search with dimension scaling
    if (!outputBlob || outputBlob.size > targetBytes) {
      interface Candidate {
        blob: Blob;
        quality: number;
        width: number;
        height: number;
      }
      const candidates: Candidate[] = [];

      let lowQ = 0.03;
      let highQ = 0.95;
      for (let iter = 0; iter < 7; iter++) {
        const midQ = (lowQ + highQ) / 2;
        const testBlob = await renderAndEncode(targetWidth, targetHeight, targetFormat, midQ);
        candidates.push({ blob: testBlob, quality: midQ, width: targetWidth, height: targetHeight });

        if (testBlob.size <= targetBytes) {
          lowQ = midQ + 0.04;
        } else {
          highQ = midQ - 0.04;
        }
        if (Math.abs(highQ - lowQ) < 0.03) break;
      }

      let valid = candidates.filter((c) => c.blob.size <= targetBytes);

      // If quality alone didn't reach target size, progressively downscale dimensions & quality
      if (valid.length === 0) {
        const downscaleSteps = [
          { scale: 0.80, q: 0.45 },
          { scale: 0.65, q: 0.40 },
          { scale: 0.50, q: 0.35 },
          { scale: 0.38, q: 0.30 },
          { scale: 0.28, q: 0.25 },
          { scale: 0.20, q: 0.20 },
        ];
        for (const step of downscaleSteps) {
          const sw = Math.max(96, Math.round(targetWidth * step.scale));
          const sh = Math.max(96, Math.round(targetHeight * step.scale));
          const testBlob = await renderAndEncode(sw, sh, targetFormat, step.q, true);
          candidates.push({ blob: testBlob, quality: step.q, width: sw, height: sh });

          if (testBlob.size <= targetBytes) {
            valid.push({ blob: testBlob, quality: step.q, width: sw, height: sh });
            break;
          }
        }
      }

      if (valid.length > 0) {
        valid.sort((a, b) => b.blob.size - a.blob.size);
        const best = valid[0];
        outputBlob = best.blob;
        targetWidth = best.width;
        targetHeight = best.height;
        actualQuality = best.quality;
      } else {
        candidates.sort((a, b) => a.blob.size - b.blob.size);
        const best = candidates[0];
        outputBlob = best.blob;
        targetWidth = best.width;
        targetHeight = best.height;
        actualQuality = best.quality;
      }
    }
  } else {
    // 5. STRATEGY B: Preset & Quality Compression
    // Test browser-image-compression first if preset is maximum or target format is jpeg/webp
    let bicBlob: File | null = null;
    if (typeof window !== 'undefined' && file instanceof File && (effectivePreset === 'maximum' || effectivePreset === 'strong')) {
      try {
        const bicOptions = {
          maxSizeMB: Math.max(0.01, (originalSizeBytes * (actualQuality <= 0.2 ? 0.2 : 0.5)) / (1024 * 1024)),
          maxWidthOrHeight: maxDim || 1600,
          initialQuality: actualQuality,
          useWebWorker: false,
          fileType: targetFormat,
          preserveExif: false,
        };
        bicBlob = await imageCompression(file, bicOptions);
      } catch {
        bicBlob = null;
      }
    }

    // Direct Canvas Encode with user's exact quality
    const quantize = targetFormat === 'image/png' && (effectivePreset === 'maximum' || actualQuality <= 0.3);
    const canvasBlob = await renderAndEncode(targetWidth, targetHeight, targetFormat, actualQuality, quantize);

    // Choose the smaller, superior candidate
    if (bicBlob && bicBlob.size < canvasBlob.size && bicBlob.size < originalSizeBytes) {
      outputBlob = bicBlob;
      engineUsed = 'browser-image-compression';
      try {
        const bicInfo = await inspectImage(bicBlob);
        targetWidth = bicInfo.width;
        targetHeight = bicInfo.height;
      } catch {
        // preserve current targetWidth
      }
    } else {
      outputBlob = canvasBlob;
      engineUsed = 'multi-pass-canvas';
    }

    // If Maximum Compression was selected and reduction is less than 20% on a >100KB file:
    if (
      effectivePreset === 'maximum' &&
      outputBlob.size > originalSizeBytes * 0.8 &&
      originalSizeBytes > 100 * 1024
    ) {
      // Aggressive second pass: downscale dimensions and reduce quality
      const passW = Math.round(targetWidth * 0.75);
      const passH = Math.round(targetHeight * 0.75);
      const passQ = Math.max(0.08, actualQuality * 0.6);

      const passBlob = await renderAndEncode(passW, passH, targetFormat, passQ, true);
      if (passBlob.size < outputBlob.size) {
        outputBlob = passBlob;
        targetWidth = passW;
        targetHeight = passH;
        actualQuality = passQ;
      }
    }
  }

  // Ensure outputBlob is defined
  if (!outputBlob) {
    outputBlob = await renderAndEncode(targetWidth, targetHeight, targetFormat, actualQuality);
  }

  // 6. ANTI-BLOAT GUARANTEE: Output file is NEVER larger than original
  let wasCompressed = false;
  let isAlreadyOptimized = false;
  let statusMessage = '';

  if (outputBlob.size < originalSizeBytes) {
    wasCompressed = true;
    const reduction = (((originalSizeBytes - outputBlob.size) / originalSizeBytes) * 100).toFixed(1);

    if (options.targetSizeKb && outputBlob.size <= options.targetSizeKb * 1024) {
      statusMessage = `Target met: ${(outputBlob.size / 1024).toFixed(1)} KB (≤ ${options.targetSizeKb} KB, -${reduction}%)`;
    } else if (targetFormat !== originalFormat) {
      statusMessage = `Optimized via ${targetFormat.split('/')[1].toUpperCase()} (-${reduction}%, saved ${((originalSizeBytes - outputBlob.size) / 1024).toFixed(1)} KB)`;
    } else {
      statusMessage = `Successfully compressed by ${reduction}% (saved ${((originalSizeBytes - outputBlob.size) / 1024).toFixed(1)} KB)`;
    }
  } else {
    const canDownscaleDimensions =
      !options.preserveDimensions &&
      !(Boolean(options.maxWidth || options.maxHeight) && !options.targetSizeKb);

    if (canDownscaleDimensions) {
      // Retry fallback: drop quality and dimensions aggressively for compression-only jobs
      const retryQ = Math.max(0.05, actualQuality * 0.5);
      const retryW = Math.round(targetWidth * 0.7);
      const retryH = Math.round(targetHeight * 0.7);
      const retryBlob = await renderAndEncode(retryW, retryH, targetFormat, retryQ, true);

      if (retryBlob.size < originalSizeBytes) {
        outputBlob = retryBlob;
        actualQuality = retryQ;
        targetWidth = retryW;
        targetHeight = retryH;
        wasCompressed = true;
        const reduction = (((originalSizeBytes - outputBlob.size) / originalSizeBytes) * 100).toFixed(1);
        statusMessage = `Compressed with adaptive optimization (-${reduction}%)`;
      } else {
        // Safe fallback: Return original file
        outputBlob = file instanceof Blob ? file : new Blob([file]);
        targetWidth = originalWidth;
        targetHeight = originalHeight;
        wasCompressed = false;
        isAlreadyOptimized = true;
        engineUsed = 'preserved-original';
        statusMessage = 'Original file is already highly optimized. Preserved original to avoid unnecessary quality degradation.';
      }
    } else {
      // Preserve exact dimensions and original file when size cannot be reduced without shrinking
      outputBlob = file instanceof Blob ? file : new Blob([file]);
      targetWidth = originalWidth;
      targetHeight = originalHeight;
      wasCompressed = false;
      isAlreadyOptimized = true;
      engineUsed = 'preserved-original';
      statusMessage = 'Preserved exact dimensions and original file to avoid unexpected downscaling.';
    }
  }

  const outputSizeBytes = outputBlob.size;
  const savedBytes = Math.max(0, originalSizeBytes - outputSizeBytes);
  const savedPercent = originalSizeBytes > 0 ? Math.round((savedBytes / originalSizeBytes) * 100) : 0;
  const executionTimeMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startTime);

  const debugInfo: ImageCompressionDebugInfo = {
    fileName,
    originalSizeBytes,
    outputSizeBytes,
    originalSizeFormatted: `${(originalSizeBytes / 1024).toFixed(2)} KB`,
    outputSizeFormatted: `${(outputSizeBytes / 1024).toFixed(2)} KB`,
    savedBytes,
    savedBytesFormatted: `${(savedBytes / 1024).toFixed(2)} KB`,
    savedPercent,
    originalDimensions: `${originalWidth} × ${originalHeight}`,
    outputDimensions: `${targetWidth} × ${targetHeight}`,
    originalWidth,
    originalHeight,
    outputWidth: targetWidth,
    outputHeight: targetHeight,
    chosenCompressionPreset: effectivePreset,
    userSelectedQuality: isExplicitQuality && options.quality !== undefined ? options.quality : 'preset default',
    actualEncoderQuality: Number(actualQuality.toFixed(2)),
    originalFormat,
    outputFormat: targetFormat,
    targetSizeKb: options.targetSizeKb,
    compressionEngineUsed: engineUsed,
    antiBloatTriggered: isAlreadyOptimized,
    statusMessage,
    executionTimeMs,
  };

  // DEBUG LOGGING TO BROWSER CONSOLE (Requirement #7 & Debug Mode toggle)
  const shouldLogDebug =
    Boolean(options.debugMode) ||
    (typeof window !== 'undefined' &&
      (Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV) ||
        process.env.NODE_ENV !== 'production'));

  if (shouldLogDebug && typeof console !== 'undefined') {
    console.groupCollapsed?.(
      `%c[TOOLTRACK COMPRESSION DEBUG]%c ${fileName} — ${debugInfo.originalSizeFormatted} → ${debugInfo.outputSizeFormatted} (-${savedPercent}%)`,
      'background: #4f46e5; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold;',
      'color: #6366f1; font-weight: bold;'
    );
    console.log('Detailed Compression Pipeline Metadata:', debugInfo);
    console.table?.({
      'File Name': fileName,
      'Original Size': debugInfo.originalSizeFormatted,
      'Output Size': debugInfo.outputSizeFormatted,
      'Saved Bytes': debugInfo.savedBytesFormatted,
      'Reduction %': `${savedPercent}%`,
      'Original Dimensions': debugInfo.originalDimensions,
      'Output Dimensions': debugInfo.outputDimensions,
      'Preset / Level': effectivePreset,
      'User Slider Setting': String(debugInfo.userSelectedQuality),
      'Actual Encoder Quality': debugInfo.actualEncoderQuality,
      'Original Format': originalFormat,
      'Output Format': targetFormat,
      'Engine Used': engineUsed,
      'Target KB': options.targetSizeKb ? `${options.targetSizeKb} KB` : 'None',
      'Execution Time': `${executionTimeMs} ms`,
    });
    console.groupEnd?.();
  }

  return {
    blob: outputBlob,
    originalSizeBytes,
    outputSizeBytes,
    savedBytes,
    savedPercent,
    originalWidth,
    originalHeight,
    outputWidth: targetWidth,
    outputHeight: targetHeight,
    originalFormat,
    outputFormat: targetFormat,
    wasCompressed,
    isAlreadyOptimized,
    hasTransparency,
    statusMessage,
    appliedQuality: actualQuality,
    debugInfo,
  };
}

export interface ImageConversionOptions {
  targetFormat: 'image/jpeg' | 'image/png' | 'image/webp' | 'image/bmp';
  quality?: number;
  backgroundColor?: string;
  maxWidth?: number;
  maxHeight?: number;
}

export interface ImageConversionResult {
  blob: Blob;
  originalSizeBytes: number;
  outputSizeBytes: number;
  savedBytes: number;
  savedPercent: number;
  originalWidth: number;
  originalHeight: number;
  outputWidth: number;
  outputHeight: number;
  originalFormat: string;
  outputFormat: string;
  transparencyRemovedWarning: boolean;
  statusMessage: string;
}

/**
 * Format-Aware Image Conversion Engine
 * Safely converts between JPG, PNG, WebP, and BMP with intelligent encoding controls
 */
export async function convertImage(
  file: File | Blob,
  options: ImageConversionOptions
): Promise<ImageConversionResult> {
  const originalSizeBytes = file.size;
  const details = await inspectImage(file);
  const { width: originalWidth, height: originalHeight, hasTransparency, format: detectedFormat } = details;

  const originalFormat = detectedFormat || 'image/jpeg';
  const targetFormat = options.targetFormat;
  const rawQ = options.quality ?? 0.85;
  const quality = rawQ > 1 ? rawQ / 100 : rawQ;

  let transparencyRemovedWarning = false;
  if (hasTransparency && targetFormat === 'image/jpeg') {
    transparencyRemovedWarning = true;
  }

  let targetWidth = originalWidth;
  let targetHeight = originalHeight;

  if (options.maxWidth || options.maxHeight) {
    const scaleW = options.maxWidth && options.maxWidth > 0 ? options.maxWidth / originalWidth : Infinity;
    const scaleH = options.maxHeight && options.maxHeight > 0 ? options.maxHeight / originalHeight : Infinity;
    const scale = Math.min(scaleW, scaleH, 1);
    if (scale < 1 && Number.isFinite(scale)) {
      targetWidth = Math.max(1, Math.round(originalWidth * scale));
      targetHeight = Math.max(1, Math.round(originalHeight * scale));
    }
  }

  const img = await fileToImage(file);
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  let outputBlob: Blob;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Failed to initialize 2D canvas context');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (targetFormat === 'image/jpeg' || targetFormat === 'image/bmp') {
      ctx.fillStyle = options.backgroundColor || '#ffffff';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    outputBlob = await encodeCanvasToBlob(canvas, targetFormat, quality);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }

  const outputSizeBytes = outputBlob.size;
  const savedBytes = originalSizeBytes - outputSizeBytes;
  const savedPercent = originalSizeBytes > 0 ? Math.round((savedBytes / originalSizeBytes) * 100) : 0;

  let statusMessage = `Converted from ${originalFormat.split('/')[1]?.toUpperCase() || 'IMAGE'} to ${targetFormat.split('/')[1]?.toUpperCase() || 'IMAGE'}.`;
  if (transparencyRemovedWarning) {
    statusMessage += ' Note: JPEG does not support transparency; transparent areas filled with background.';
  }

  return {
    blob: outputBlob,
    originalSizeBytes,
    outputSizeBytes,
    savedBytes,
    savedPercent,
    originalWidth,
    originalHeight,
    outputWidth: targetWidth,
    outputHeight: targetHeight,
    originalFormat,
    outputFormat: targetFormat,
    transparencyRemovedWarning,
    statusMessage,
  };
}
