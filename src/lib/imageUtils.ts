import { PDFDocument } from 'pdf-lib';
import { MM_TO_PT, STANDARD_SIZES_MM } from './pdfRenderer';

export type SupportedImageFormat = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/bmp';

export interface ImageProcessOptions {
  format?: SupportedImageFormat;
  quality?: number; // 0.1 to 1.0
  maxWidth?: number;
  maxHeight?: number;
  width?: number;
  height?: number;
  targetSizeKb?: number;
  removeExif?: boolean;
  backgroundColor?: string; // used when converting transparent to JPG
}

export interface ImageDetails {
  fileName: string;
  width: number;
  height: number;
  aspectRatio: string;
  aspectRatioValue: number;
  sizeBytes: number;
  format: string;
  megapixels: number;
  dominantColors: string[];
  estimatedDpi: number;
  hasTransparency: boolean;
}

export async function fileToImage(file: File | Blob | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = typeof file === 'string' ? file : URL.createObjectURL(file);
    img.onload = () => {
      if (typeof file !== 'string') URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      if (typeof file !== 'string') URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * Calculates human-readable aspect ratio (e.g., 16:9, 4:3, 1:1)
 */
export function getSimplifiedAspectRatio(width: number, height: number): string {
  if (!width || !height) return '1:1';
  const divisor = gcd(Math.round(width), Math.round(height));
  const w = Math.round(width / divisor);
  const h = Math.round(height / divisor);

  // Common approximation checks
  const ratio = width / height;
  if (Math.abs(ratio - 16 / 9) < 0.02) return '16:9';
  if (Math.abs(ratio - 4 / 3) < 0.02) return '4:3';
  if (Math.abs(ratio - 3 / 2) < 0.02) return '3:2';
  if (Math.abs(ratio - 1) < 0.01) return '1:1';
  if (Math.abs(ratio - 9 / 16) < 0.02) return '9:16';
  if (Math.abs(ratio - 3 / 4) < 0.02) return '3:4';
  if (Math.abs(ratio - 2 / 3) < 0.02) return '2:3';
  if (Math.abs(ratio - 1 / 1.4142) < 0.03) return 'A4 (1:√2)';

  if (w <= 20 && h <= 20) return `${w}:${h}`;
  return `${ratio.toFixed(2)}:1`;
}

/**
 * Inspect image details, dimensions, transparency, and dominant colors
 */
export async function inspectImage(file: File | Blob): Promise<ImageDetails> {
  const img = await fileToImage(file);
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  const sizeBytes = file.size;
  const fileName = (file as File).name || 'image';
  const format = file.type || 'image/jpeg';
  const megapixels = Number(((width * height) / 1000000).toFixed(2));
  const aspectRatioValue = width / height;
  const aspectRatio = getSimplifiedAspectRatio(width, height);

  // Extract color samples & transparency check
  const canvas = document.createElement('canvas');
  // Use small canvas for fast color extraction
  const sampleW = Math.min(width, 100);
  const sampleH = Math.min(height, 100);
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let hasTransparency = false;
  const dominantColors: string[] = [];

  if (ctx) {
    ctx.drawImage(img, 0, 0, sampleW, sampleH);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

    // Check transparency
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 240) {
        hasTransparency = true;
        break;
      }
    }

    // Color histogram
    const colorMap = new Map<string, number>();
    for (let i = 0; i < data.length; i += 16) {
      if (data[i + 3] > 50) {
        // quantize to 16 steps and clamp to 0..255 (avoid invalid 7-char hex #1000000)
        const r = Math.min(255, Math.round(data[i] / 16) * 16);
        const g = Math.min(255, Math.round(data[i + 1] / 16) * 16);
        const b = Math.min(255, Math.round(data[i + 2] / 16) * 16);
        const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
        colorMap.set(hex, (colorMap.get(hex) || 0) + 1);
      }
    }

    const sortedColors = Array.from(colorMap.entries()).sort((a, b) => b[1] - a[1]);
    dominantColors.push(...sortedColors.slice(0, 6).map((c) => c[0]));
  }

  // Free sample canvas buffer immediately
  canvas.width = 0;
  canvas.height = 0;

  // Estimated standard web/print DPI
  const estimatedDpi = Math.min(width, height) > 2000 ? 300 : Math.min(width, height) > 1000 ? 150 : 72;

  return {
    fileName,
    width,
    height,
    aspectRatio,
    aspectRatioValue,
    sizeBytes,
    format,
    megapixels,
    dominantColors,
    estimatedDpi,
    hasTransparency,
  };
}

/**
 * Encodes an HTMLCanvasElement as a true uncompressed 24-bit Windows BMP Blob.
 * (Browsers silently output PNG if passed 'image/bmp' to canvas.toBlob.)
 */
export function encodeCanvasToBmpBlob(canvas: HTMLCanvasElement): Blob {
  const width = Math.max(1, Math.floor(canvas.width));
  const height = Math.max(1, Math.floor(canvas.height));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable for BMP encoding');

  const rgba = ctx.getImageData(0, 0, width, height).data;
  const rowSize = Math.floor((width * 3 + 3) / 4) * 4;
  const pixelDataSize = rowSize * height;
  const fileSize = 54 + pixelDataSize;
  const buffer = new ArrayBuffer(fileSize);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // BITMAPFILEHEADER (14 bytes)
  bytes[0] = 0x42; // 'B'
  bytes[1] = 0x4d; // 'M'
  view.setUint32(2, fileSize, true);
  view.setUint32(10, 54, true);

  // BITMAPINFOHEADER (40 bytes)
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true);
  view.setUint16(26, 1, true); // color planes
  view.setUint16(28, 24, true); // bits per pixel
  view.setUint32(34, pixelDataSize, true);
  view.setInt32(38, 2835, true); // ~72 DPI
  view.setInt32(42, 2835, true);

  // Bottom-up BGR rows with alpha composited onto white
  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * width * 4;
    const dstRow = 54 + y * rowSize;
    for (let x = 0; x < width; x++) {
      const s = srcRow + x * 4;
      const d = dstRow + x * 3;
      const a = rgba[s + 3] / 255;
      bytes[d] = Math.round(rgba[s + 2] * a + 255 * (1 - a)); // B
      bytes[d + 1] = Math.round(rgba[s + 1] * a + 255 * (1 - a)); // G
      bytes[d + 2] = Math.round(rgba[s] * a + 255 * (1 - a)); // R
    }
  }

  return new Blob([buffer], { type: 'image/bmp' });
}

/**
 * Reliable canvas encoder that honors BMP natively and rejects if toBlob returns null.
 */
export async function encodeCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: string,
  quality: number
): Promise<Blob> {
  if (format === 'image/bmp') {
    return encodeCanvasToBmpBlob(canvas);
  }
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b && b.size > 0) {
          resolve(b);
        } else {
          reject(new Error(`Failed to encode image as ${format}`));
        }
      },
      format,
      quality
    );
  });
}

/**
 * Core image processing & format conversion
 */
export async function processImage(
  imageFile: File | Blob,
  options: ImageProcessOptions = {}
): Promise<{ blob: Blob; width: number; height: number; savedBytes: number }> {
  const { compressImage, convertImage } = await import('./compressionEngine');
  if (options.format === 'image/bmp') {
    const conv = await convertImage(imageFile, {
      targetFormat: 'image/bmp',
      quality: options.quality,
      maxWidth: options.maxWidth || options.width,
      maxHeight: options.maxHeight || options.height,
      backgroundColor: options.backgroundColor,
    });
    return {
      blob: conv.blob,
      width: conv.outputWidth,
      height: conv.outputHeight,
      savedBytes: conv.savedBytes,
    };
  }

  const result = await compressImage(imageFile, {
    format: options.format,
    quality: options.quality,
    maxWidth: options.maxWidth || options.width,
    maxHeight: options.maxHeight || options.height,
    targetSizeKb: options.targetSizeKb,
    backgroundColor: options.backgroundColor,
    removeMetadata: options.removeExif,
  });

  return {
    blob: result.blob,
    width: result.outputWidth,
    height: result.outputHeight,
    savedBytes: result.savedBytes,
  };
}

/**
 * Image Crop & Resize with Rotate & Flip
 */
export interface CropResizeOptions {
  cropArea?: { x: number; y: number; width: number; height: number };
  targetWidth?: number;
  targetHeight?: number;
  rotation?: number; // 0, 90, 180, 270
  flipH?: boolean;
  flipV?: boolean;
  format?: SupportedImageFormat;
  quality?: number;
  backgroundColor?: string;
  sharpen?: 'none' | 'mild' | 'medium' | 'strong';
  dpi?: number;
}

/**
 * Applies a 3x3 convolution sharpening filter to canvas context
 */
function applySharpening(ctx: CanvasRenderingContext2D, width: number, height: number, level: 'mild' | 'medium' | 'strong') {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const copy = new Uint8ClampedArray(data);

  let kernel: number[];
  if (level === 'mild') {
    kernel = [0, -0.25, 0, -0.25, 2.0, -0.25, 0, -0.25, 0];
  } else if (level === 'strong') {
    kernel = [-1, -1, -1, -1, 9, -1, -1, -1, -1];
  } else {
    // medium
    kernel = [0, -0.6, 0, -0.6, 3.4, -0.6, 0, -0.6, 0];
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) {
        let val = 0;
        let kIdx = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const pIdx = ((y + ky) * width + (x + kx)) * 4 + c;
            val += copy[pIdx] * kernel[kIdx++];
          }
        }
        data[idx + c] = Math.min(255, Math.max(0, val));
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export async function cropAndTransformImage(
  imageFile: File | Blob,
  options: CropResizeOptions
): Promise<{ blob: Blob; width: number; height: number }> {
  const img = await fileToImage(imageFile);
  const origW = img.naturalWidth;
  const origH = img.naturalHeight;

  const rawCrop = options.cropArea || { x: 0, y: 0, width: origW, height: origH };
  const cropX = Math.max(0, Math.min(origW - 1, Math.round(rawCrop.x)));
  const cropY = Math.max(0, Math.min(origH - 1, Math.round(rawCrop.y)));
  const cropW = Math.max(1, Math.min(origW - cropX, Math.round(rawCrop.width)));
  const cropH = Math.max(1, Math.min(origH - cropY, Math.round(rawCrop.height)));

  const outW = Math.max(1, Math.round(options.targetWidth || cropW));
  const outH = Math.max(1, Math.round(options.targetHeight || cropH));

  const canvas = document.createElement('canvas');
  const rot = (((options.rotation || 0) % 360) + 360) % 360;
  const isRotated90or270 = rot === 90 || rot === 270;

  canvas.width = isRotated90or270 ? outH : outW;
  canvas.height = isRotated90or270 ? outW : outH;
  const finalW = canvas.width;
  const finalH = canvas.height;

  try {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Could not get canvas 2D context');

    // Fill background for non-transparent formats
    if (options.format === 'image/jpeg' || options.format === 'image/bmp') {
      ctx.fillStyle = options.backgroundColor || '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Stepped halving downscale when shrinking by >2x for sharper anti-aliased output
    let src: CanvasImageSource = img;
    let srcX = cropX;
    let srcY = cropY;
    let srcW = cropW;
    let srcH = cropH;
    let tempCanvas: HTMLCanvasElement | null = null;

    if (cropW > outW * 2 && cropH > outH * 2) {
      let curW = cropW;
      let curH = cropH;
      tempCanvas = document.createElement('canvas');
      tempCanvas.width = curW;
      tempCanvas.height = curH;
      const tCtx = tempCanvas.getContext('2d');
      if (tCtx) {
        tCtx.imageSmoothingEnabled = true;
        tCtx.imageSmoothingQuality = 'high';
        tCtx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, curW, curH);
        while (curW * 0.5 > outW && curH * 0.5 > outH) {
          const nextW = Math.max(outW, Math.round(curW * 0.5));
          const nextH = Math.max(outH, Math.round(curH * 0.5));
          const stepCanvas = document.createElement('canvas');
          stepCanvas.width = nextW;
          stepCanvas.height = nextH;
          const sCtx = stepCanvas.getContext('2d');
          if (!sCtx) break;
          sCtx.imageSmoothingEnabled = true;
          sCtx.imageSmoothingQuality = 'high';
          sCtx.drawImage(tempCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
          tempCanvas.width = 0;
          tempCanvas.height = 0;
          tempCanvas = stepCanvas;
          curW = nextW;
          curH = nextH;
        }
        src = tempCanvas;
        srcX = 0;
        srcY = 0;
        srcW = curW;
        srcH = curH;
      }
    }

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(options.flipH ? -1 : 1, options.flipV ? -1 : 1);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(
      src,
      srcX,
      srcY,
      srcW,
      srcH,
      -outW / 2,
      -outH / 2,
      outW,
      outH
    );
    ctx.restore();

    if (tempCanvas) {
      tempCanvas.width = 0;
      tempCanvas.height = 0;
    }

    // Apply optional sharpening
    if (options.sharpen && options.sharpen !== 'none') {
      applySharpening(ctx, canvas.width, canvas.height, options.sharpen);
    }

    const format = options.format || 'image/png';
    const quality = options.quality ?? 0.92;
    const blob = await encodeCanvasToBlob(canvas, format, quality);

    return {
      blob,
      width: finalW,
      height: finalH,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Watermark Settings
 */
export interface WatermarkOptions {
  type: 'text' | 'image';
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  textColor?: string;
  opacity?: number; // 0 to 1
  rotation?: number; // degrees
  position: 'top-left' | 'top-center' | 'top-right' | 'center' | 'bottom-left' | 'bottom-center' | 'bottom-right' | 'tile';
  margin?: number; // px
  watermarkImage?: HTMLImageElement;
  watermarkScale?: number; // 0.1 to 1
  format?: SupportedImageFormat;
  quality?: number;
}

export async function applyWatermarkToImage(
  imageFile: File | Blob,
  options: WatermarkOptions
): Promise<Blob> {
  const img = await fileToImage(imageFile);
  const width = img.naturalWidth;
  const height = img.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  ctx.drawImage(img, 0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, options.opacity ?? 0.5));

  if (options.type === 'text' && options.text) {
    const fontSize = options.fontSize || Math.max(20, Math.round(width * 0.04));
    ctx.font = `bold ${fontSize}px ${options.fontFamily || 'Inter, sans-serif'}`;
    ctx.fillStyle = options.textColor || '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Shadow for high contrast readability over any background
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;

    if (options.position === 'tile') {
      const stepX = fontSize * 12;
      const stepY = fontSize * 6;
      ctx.rotate(((options.rotation || -30) * Math.PI) / 180);
      for (let y = -height; y < height * 2; y += stepY) {
        for (let x = -width; x < width * 2; x += stepX) {
          ctx.fillText(options.text, x, y);
        }
      }
    } else {
      const margin = options.margin ?? 30;
      const measuredW = ctx.measureText(options.text).width;
      const halfW = measuredW / 2;
      const halfH = fontSize / 2;
      let x = width / 2;
      let y = height / 2;

      switch (options.position) {
        case 'top-left': x = margin + halfW; y = margin + halfH; break;
        case 'top-center': x = width / 2; y = margin + halfH; break;
        case 'top-right': x = width - margin - halfW; y = margin + halfH; break;
        case 'center': x = width / 2; y = height / 2; break;
        case 'bottom-left': x = margin + halfW; y = height - margin - halfH; break;
        case 'bottom-center': x = width / 2; y = height - margin - halfH; break;
        case 'bottom-right': x = width - margin - halfW; y = height - margin - halfH; break;
      }

      ctx.translate(x, y);
      ctx.rotate(((options.rotation || 0) * Math.PI) / 180);
      ctx.fillText(options.text, 0, 0);
    }
  } else if (options.type === 'image' && options.watermarkImage) {
    const wmImg = options.watermarkImage;
    const scale = options.watermarkScale || 0.2;
    const wmWidth = Math.round(width * scale);
    const wmHeight = Math.round((wmImg.naturalHeight / wmImg.naturalWidth) * wmWidth);
    const margin = options.margin ?? 30;

    let x = (width - wmWidth) / 2;
    let y = (height - wmHeight) / 2;

    switch (options.position) {
      case 'top-left': x = margin; y = margin; break;
      case 'top-center': x = (width - wmWidth) / 2; y = margin; break;
      case 'top-right': x = width - wmWidth - margin; y = margin; break;
      case 'center': x = (width - wmWidth) / 2; y = (height - wmHeight) / 2; break;
      case 'bottom-left': x = margin; y = height - wmHeight - margin; break;
      case 'bottom-center': x = (width - wmWidth) / 2; y = height - wmHeight - margin; break;
      case 'bottom-right': x = width - wmWidth - margin; y = height - wmHeight - margin; break;
      case 'tile': {
        const stepX = wmWidth * 2;
        const stepY = wmHeight * 2;
        for (let py = 0; py < height; py += stepY) {
          for (let px = 0; px < width; px += stepX) {
            ctx.drawImage(wmImg, px, py, wmWidth, wmHeight);
          }
        }
        break;
      }
    }

    if (options.position !== 'tile') {
      ctx.translate(x + wmWidth / 2, y + wmHeight / 2);
      ctx.rotate(((options.rotation || 0) * Math.PI) / 180);
      ctx.drawImage(wmImg, -wmWidth / 2, -wmHeight / 2, wmWidth, wmHeight);
    }
  }

  ctx.restore();

  const format = options.format || 'image/png';
  const quality = options.quality ?? 0.92;

  try {
    return await encodeCanvasToBlob(canvas, format, quality);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Text Layer on Image
 */
export interface TextLayerOptions {
  text: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  bold: boolean;
  italic: boolean;
  alignment: 'left' | 'center' | 'right';
  xPercent: number; // 0 to 100
  yPercent: number; // 0 to 100
  opacity: number;
  hasShadow: boolean;
  shadowColor?: string;
  hasBackgroundBox?: boolean;
  backgroundColor?: string;
}

export async function addTextToImage(
  imageFile: File | Blob,
  textLayers: TextLayerOptions[],
  format: SupportedImageFormat = 'image/png',
  quality: number = 0.92
): Promise<Blob> {
  const img = await fileToImage(imageFile);
  const width = img.naturalWidth;
  const height = img.naturalHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  ctx.drawImage(img, 0, 0, width, height);

  for (const layer of textLayers) {
    if (!layer.text.trim()) continue;

    ctx.save();
    ctx.globalAlpha = layer.opacity;

    const fontStyle = `${layer.italic ? 'italic ' : ''}${layer.bold ? 'bold ' : ''}${layer.fontSize}px ${layer.fontFamily}`;
    ctx.font = fontStyle;
    ctx.textAlign = layer.alignment;
    ctx.textBaseline = 'middle';

    const posX = (layer.xPercent / 100) * width;
    const posY = (layer.yPercent / 100) * height;

    const lines = layer.text.split('\n');
    const lineHeight = layer.fontSize * 1.3;

    if (layer.hasBackgroundBox) {
      let maxLineWidth = 0;
      for (const line of lines) {
        const m = ctx.measureText(line);
        if (m.width > maxLineWidth) maxLineWidth = m.width;
      }
      const padX = layer.fontSize * 0.5;
      const padY = layer.fontSize * 0.4;
      const totalH = lines.length * lineHeight;

      ctx.fillStyle = layer.backgroundColor || 'rgba(0,0,0,0.6)';
      let boxX = posX - maxLineWidth / 2 - padX;
      if (layer.alignment === 'left') boxX = posX - padX;
      if (layer.alignment === 'right') boxX = posX - maxLineWidth - padX;

      const boxY = posY - totalH / 2 - padY;
      ctx.fillRect(boxX, boxY, maxLineWidth + padX * 2, totalH + padY * 2);
    }

    if (layer.hasShadow) {
      ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 3;
    }

    ctx.fillStyle = layer.color;
    const startY = posY - ((lines.length - 1) * lineHeight) / 2;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], posX, startY + i * lineHeight);
    }

    ctx.restore();
  }

  try {
    return await encodeCanvasToBlob(canvas, format, quality);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export interface ImagesToPdfOptions {
  pageSize: 'A4' | 'Letter' | 'FitImage';
  orientation: 'portrait' | 'landscape' | 'auto';
  marginMm: number;
  quality?: number;
}

export async function imagesToPdf(
  files: (File | Blob)[],
  options: ImagesToPdfOptions = { pageSize: 'A4', orientation: 'auto', marginMm: 10 }
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const compressionQuality = options.quality !== undefined ? options.quality : 0.88;

  for (const file of files) {
    const arrayBuffer = await file.arrayBuffer();
    const type = file.type || '';

    let embeddedImage;
    if ((type === 'image/jpeg' || type === 'image/jpg') && (!options.quality || options.quality >= 0.9)) {
      // Direct pass-through for existing JPEGs when high quality requested
      embeddedImage = await pdfDoc.embedJpg(arrayBuffer);
    } else if (type === 'image/png' && (!options.quality || options.quality >= 0.9)) {
      // Direct pass-through for PNGs
      embeddedImage = await pdfDoc.embedPng(arrayBuffer);
    } else {
      // Decode and check transparency to avoid massive PNG bloat
      const img = await fileToImage(file);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) continue;
      ctx.drawImage(img, 0, 0);

      try {
        // Inspect transparency if PNG or WebP
        let hasAlpha = false;
        if (type.includes('png') || type.includes('webp')) {
          try {
            const sampleData = ctx.getImageData(0, 0, Math.min(canvas.width, 200), Math.min(canvas.height, 200)).data;
            for (let i = 3; i < sampleData.length; i += 4) {
              if (sampleData[i] < 250) {
                hasAlpha = true;
                break;
              }
            }
          } catch {}
        }

        if (hasAlpha) {
          const pngBlob = await encodeCanvasToBlob(canvas, 'image/png', 1);
          const pngBuf = await pngBlob.arrayBuffer();
          embeddedImage = await pdfDoc.embedPng(pngBuf);
        } else {
          // Encode as JPEG with optimal quality to avoid huge file bloat
          const jpgBlob = await encodeCanvasToBlob(canvas, 'image/jpeg', compressionQuality);
          const jpgBuf = await jpgBlob.arrayBuffer();
          embeddedImage = await pdfDoc.embedJpg(jpgBuf);
        }
      } finally {
        canvas.width = 0;
        canvas.height = 0;
      }
    }

    const imgDims = embeddedImage.scale(1);
    const mPt = options.marginMm * MM_TO_PT;

    let pageW = imgDims.width + mPt * 2;
    let pageH = imgDims.height + mPt * 2;

    if (options.pageSize !== 'FitImage') {
      const standard = STANDARD_SIZES_MM[options.pageSize] || STANDARD_SIZES_MM.A4;
      const stdW = standard.width * MM_TO_PT;
      const stdH = standard.height * MM_TO_PT;

      if (options.orientation === 'portrait') {
        pageW = Math.min(stdW, stdH);
        pageH = Math.max(stdW, stdH);
      } else if (options.orientation === 'landscape') {
        pageW = Math.max(stdW, stdH);
        pageH = Math.min(stdW, stdH);
      } else {
        if (imgDims.width > imgDims.height) {
          pageW = Math.max(stdW, stdH);
          pageH = Math.min(stdW, stdH);
        } else {
          pageW = Math.min(stdW, stdH);
          pageH = Math.max(stdW, stdH);
        }
      }
    }

    const page = pdfDoc.addPage([pageW, pageH]);
    const usableW = pageW - mPt * 2;
    const usableH = pageH - mPt * 2;

    const scaleFactor = Math.min(usableW / imgDims.width, usableH / imgDims.height, 1);
    const drawW = imgDims.width * scaleFactor;
    const drawH = imgDims.height * scaleFactor;

    const drawX = (pageW - drawW) / 2;
    const drawY = (pageH - drawH) / 2;

    page.drawImage(embeddedImage, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });
  }

  return await pdfDoc.save({ useObjectStreams: true });
}
