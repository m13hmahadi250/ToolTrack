import { PDFDocument } from 'pdf-lib';
import { WhiteboardBoard, WhiteboardElement } from '../types/whiteboard';
import { WhiteboardRenderer, getCachedImage } from './whiteboardRenderer';

export type ExportFormat = 'png' | 'jpg' | 'svg' | 'pdf' | 'json';
export type ExportQuality = 'standard' | 'high' | 'ultra';

export interface ExportOptions {
  format: ExportFormat;
  quality?: ExportQuality;
  target?: 'all' | 'selection' | 'frame';
  selectedElements?: WhiteboardElement[];
  frameElement?: WhiteboardElement;
  includeBackground?: boolean;
}

/**
 * Calculates minimal bounding box for target elements with padding
 */
export function calculateExportBounds(
  elements: WhiteboardElement[],
  padding = 32
): { x: number; y: number; width: number; height: number } {
  const bounds = WhiteboardRenderer.getSelectionBounds(elements);
  if (!bounds) {
    return { x: 0, y: 0, width: 1200, height: 800 };
  }

  return {
    x: bounds.x - padding,
    y: bounds.y - padding,
    width: Math.max(bounds.width + padding * 2, 200),
    height: Math.max(bounds.height + padding * 2, 150),
  };
}

/**
 * Preloads all image elements present in the export list so they render immediately
 */
async function preloadImagesForExport(elements: WhiteboardElement[]): Promise<void> {
  const imageElements = elements.filter((el) => el.type === 'image' && el.imageUrl);
  if (imageElements.length === 0) return;

  const loadPromises = imageElements.map((el) => {
    return new Promise<void>((resolve) => {
      const img = getCachedImage(el.imageUrl!);
      if (img && img.complete && img.naturalWidth > 0) {
        resolve();
        return;
      }
      const loader = new Image();
      loader.crossOrigin = 'anonymous';
      loader.onload = () => resolve();
      loader.onerror = () => resolve(); // continue even if an image fails
      loader.src = el.imageUrl!;
    });
  });

  await Promise.race([
    Promise.all(loadPromises),
    new Promise<void>((r) => setTimeout(r, 4000)), // 4s timeout maximum
  ]);
}
export async function exportWhiteboard(
  board: WhiteboardBoard,
  options: ExportOptions
): Promise<{ blob: Blob; fileName: string }> {
  const {
    format,
    quality = 'high',
    target = 'all',
    selectedElements = [],
    frameElement,
    includeBackground = true,
  } = options;

  let elementsToRender = board.elements;
  let bounds: { x: number; y: number; width: number; height: number };

  if (target === 'selection' && selectedElements.length > 0) {
    elementsToRender = selectedElements;
    bounds = calculateExportBounds(selectedElements, 40);
  } else if (target === 'frame' && frameElement) {
    // Elements strictly inside or overlapping the frame
    elementsToRender = board.elements.filter((el) => {
      if (el.id === frameElement.id) return true;
      const elBounds = WhiteboardRenderer.getSelectionBounds([el]);
      if (!elBounds) return false;
      return (
        elBounds.x >= frameElement.x - 20 &&
        elBounds.y >= frameElement.y - 20 &&
        elBounds.x + elBounds.width <= frameElement.x + frameElement.width + 20 &&
        elBounds.y + elBounds.height <= frameElement.y + frameElement.height + 20
      );
    });
    bounds = {
      x: frameElement.x,
      y: frameElement.y,
      width: frameElement.width,
      height: frameElement.height,
    };
  } else {
    bounds = calculateExportBounds(elementsToRender, 60);
  }

  const cleanTitle = (board.title || 'whiteboard').toLowerCase().replace(/[^a-z0-9]/g, '-');

  // JSON Project File Export
  if (format === 'json') {
    const jsonStr = JSON.stringify(board, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    return { blob, fileName: `${cleanTitle}.tooltrack-board` };
  }

  // Determine scale multiplier based on quality
  let scale = 2; // high default
  if (quality === 'standard') scale = 1;
  if (quality === 'ultra') scale = 3;

  // Preload any image elements so they are ready before drawing to canvas
  await preloadImagesForExport(elementsToRender);

  // Offscreen Canvas for rendering
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = Math.round(bounds.width * scale);
  exportCanvas.height = Math.round(bounds.height * scale);

  const ctx = exportCanvas.getContext('2d', { alpha: format === 'png' && !includeBackground });
  if (!ctx) throw new Error('Could not create offscreen canvas');

  // Background
  if (includeBackground || format === 'jpg') {
    ctx.fillStyle = board.backgroundColor || '#0f172a';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
  } else {
    ctx.clearRect(0, 0, exportCanvas.width, exportCanvas.height);
  }

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-bounds.x, -bounds.y);

  // Render elements in order
  const sorted = [...elementsToRender].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
  for (const el of sorted) {
    WhiteboardRenderer.renderElement(ctx, el, true);
  }
  ctx.restore();

  // Helper to safely obtain blob with dataURL fallback
  const canvasToBlobSafe = (canvas: HTMLCanvasElement, mimeType: string, qualityVal?: number): Promise<Blob> => {
    return new Promise<Blob>((resolve, reject) => {
      try {
        canvas.toBlob(
          (b) => {
            if (b) {
              resolve(b);
            } else {
              // Fallback to dataURL if toBlob returns null or is not supported
              try {
                const dataUrl = canvas.toDataURL(mimeType, qualityVal);
                const arr = dataUrl.split(',');
                const mimeMatch = arr[0].match(/:(.*?);/);
                const mime = mimeMatch ? mimeMatch[1] : mimeType;
                const bstr = atob(arr[1]);
                let n = bstr.length;
                const u8arr = new Uint8Array(n);
                while (n--) {
                  u8arr[n] = bstr.charCodeAt(n);
                }
                resolve(new Blob([u8arr], { type: mime }));
              } catch (fallbackErr) {
                reject(fallbackErr || new Error(`${mimeType} export conversion failed`));
              }
            }
          },
          mimeType,
          qualityVal
        );
      } catch (err) {
        // Fallback to dataURL
        try {
          const dataUrl = canvas.toDataURL(mimeType, qualityVal);
          const arr = dataUrl.split(',');
          const mimeMatch = arr[0].match(/:(.*?);/);
          const mime = mimeMatch ? mimeMatch[1] : mimeType;
          const bstr = atob(arr[1]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
          }
          resolve(new Blob([u8arr], { type: mime }));
        } catch (fallbackErr) {
          reject(err || fallbackErr || new Error(`${mimeType} export failed`));
        }
      }
    });
  };

  try {
    // Export raster image formats
    if (format === 'png') {
      const blob = await canvasToBlobSafe(exportCanvas, 'image/png');
      return { blob, fileName: `${cleanTitle}-${quality}.png` };
    }

    if (format === 'jpg') {
      const blob = await canvasToBlobSafe(exportCanvas, 'image/jpeg', 0.92);
      return { blob, fileName: `${cleanTitle}-${quality}.jpg` };
    }

    // Export to PDF using pdf-lib (use JPEG for opaque backgrounds to prevent massive PNG bloat)
    if (format === 'pdf') {
      const pdfDoc = await PDFDocument.create();
      const usePng = !includeBackground;
      const imgDataUrl = usePng
        ? exportCanvas.toDataURL('image/png')
        : exportCanvas.toDataURL('image/jpeg', 0.90);
      const embeddedImg = usePng
        ? await pdfDoc.embedPng(imgDataUrl)
        : await pdfDoc.embedJpg(imgDataUrl);

      // Standard points (72 DPI)
      const pageW = Math.max(bounds.width * 0.75, 400);
      const pageH = Math.max(bounds.height * 0.75, 300);

      const page = pdfDoc.addPage([pageW, pageH]);
      page.drawImage(embeddedImg, {
        x: 0,
        y: 0,
        width: pageW,
        height: pageH,
      });

      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      return { blob, fileName: `${cleanTitle}.pdf` };
    }

    // SVG Export
    if (format === 'svg') {
      const svgContent = generateSvg(sorted, bounds, board.backgroundColor, includeBackground);
      const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
      return { blob, fileName: `${cleanTitle}.svg` };
    }

    throw new Error(`Unsupported format: ${format}`);
  } finally {
    exportCanvas.width = 0;
    exportCanvas.height = 0;
  }
}

/**
 * Generates valid SVG XML string representing elements
 */
function generateSvg(
  elements: WhiteboardElement[],
  bounds: { x: number; y: number; width: number; height: number },
  bgColor: string,
  includeBackground: boolean
): string {
  let innerElements = '';
  const defs: string[] = [];

  if (includeBackground) {
    innerElements += `<rect width="${bounds.width}" height="${bounds.height}" fill="${escapeXml(bgColor)}" />\n`;
  }

  const arrowMarkerIds = new Map<string, { start?: string; end?: string }>();
  const getArrowMarker = (color: string, side: 'start' | 'end'): string => {
    const existing = arrowMarkerIds.get(color) || {};
    if (existing[side]) return existing[side]!;
    const id = `arrow_${side}_${arrowMarkerIds.size}_${color.replace(/[^a-zA-Z0-9]/g, '')}`;
    if (side === 'end') {
      defs.push(
        `<marker id="${id}" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto" markerUnits="strokeWidth">` +
          `<path d="M0,0 L0,6 L9,3 z" fill="${escapeXml(color)}" /></marker>`
      );
    } else {
      defs.push(
        `<marker id="${id}" markerWidth="10" markerHeight="10" refX="1" refY="3" orient="auto" markerUnits="strokeWidth">` +
          `<path d="M9,0 L9,6 L0,3 z" fill="${escapeXml(color)}" /></marker>`
      );
    }
    existing[side] = id;
    arrowMarkerIds.set(color, existing);
    return id;
  };

  for (const el of elements) {
    const relX = el.x - bounds.x;
    const relY = el.y - bounds.y;
    const stroke = el.strokeColor || '#ffffff';
    const strokeEsc = escapeXml(stroke);
    const strokeW = el.strokeWidth || 2;
    const fillEsc = escapeXml(el.fillColor || 'none');
    const opacity = el.opacity ?? 1;

    const isDashed = el.strokeStyle === 'dashed' ? ' stroke-dasharray="8,6"' : el.strokeStyle === 'dotted' ? ' stroke-dasharray="3,5"' : '';

    if (el.type === 'rectangle') {
      innerElements += `<rect x="${relX}" y="${relY}" width="${el.width}" height="${el.height}" stroke="${strokeEsc}" stroke-width="${strokeW}" fill="${fillEsc}" opacity="${opacity}"${isDashed} />\n`;
    } else if (el.type === 'rounded_rectangle') {
      innerElements += `<rect x="${relX}" y="${relY}" width="${el.width}" height="${el.height}" rx="12" ry="12" stroke="${strokeEsc}" stroke-width="${strokeW}" fill="${fillEsc}" opacity="${opacity}"${isDashed} />\n`;
    } else if (el.type === 'circle') {
      const cx = relX + el.width / 2;
      const cy = relY + el.height / 2;
      innerElements += `<ellipse cx="${cx}" cy="${cy}" rx="${Math.abs(el.width / 2)}" ry="${Math.abs(el.height / 2)}" stroke="${strokeEsc}" stroke-width="${strokeW}" fill="${fillEsc}" opacity="${opacity}"${isDashed} />\n`;
    } else if (el.type === 'diamond') {
      const p1 = `${relX + el.width / 2},${relY}`;
      const p2 = `${relX + el.width},${relY + el.height / 2}`;
      const p3 = `${relX + el.width / 2},${relY + el.height}`;
      const p4 = `${relX},${relY + el.height / 2}`;
      innerElements += `<polygon points="${p1} ${p2} ${p3} ${p4}" stroke="${strokeEsc}" stroke-width="${strokeW}" fill="${fillEsc}" opacity="${opacity}"${isDashed} />\n`;
    } else if (el.type === 'triangle') {
      const p1 = `${relX + el.width / 2},${relY}`;
      const p2 = `${relX + el.width},${relY + el.height}`;
      const p3 = `${relX},${relY + el.height}`;
      innerElements += `<polygon points="${p1} ${p2} ${p3}" stroke="${strokeEsc}" stroke-width="${strokeW}" fill="${fillEsc}" opacity="${opacity}"${isDashed} />\n`;
    } else if (el.type === 'line' || el.type === 'arrow' || el.type === 'double_arrow') {
      const mStart = el.type === 'double_arrow' ? ` marker-start="url(#${getArrowMarker(stroke, 'start')})"` : '';
      const mEnd = el.type === 'arrow' || el.type === 'double_arrow' ? ` marker-end="url(#${getArrowMarker(stroke, 'end')})"` : '';
      innerElements += `<line x1="${relX}" y1="${relY}" x2="${relX + el.width}" y2="${relY + el.height}" stroke="${strokeEsc}" stroke-width="${strokeW}" opacity="${opacity}"${isDashed}${mStart}${mEnd} stroke-linecap="round" />\n`;
    } else if (el.type === 'image' && el.imageUrl) {
      innerElements += `<image href="${escapeXml(el.imageUrl)}" x="${relX}" y="${relY}" width="${el.width}" height="${el.height}" opacity="${opacity}" preserveAspectRatio="none" />\n`;
    } else if (el.type === 'sticky') {
      const stickyBg = escapeXml(el.fillColor || '#fef08a');
      innerElements += `<rect x="${relX}" y="${relY}" width="${el.width}" height="${el.height}" rx="6" ry="6" fill="${stickyBg}" stroke="rgba(0,0,0,0.1)" stroke-width="1" opacity="${opacity}" />\n`;
      const lines = (el.text || '').split('\n');
      innerElements += `<text x="${relX + 12}" y="${relY + 24}" fill="#1e293b" font-size="14" font-family="sans-serif">`;
      lines.forEach((line, idx) => {
        innerElements += `<tspan x="${relX + 12}" dy="${idx === 0 ? 0 : 19}">${escapeXml(line)}</tspan>`;
      });
      innerElements += `</text>\n`;
    } else if (el.type === 'text') {
      const fs = el.fontSize || 20;
      const lh = Math.round(fs * 1.3);
      const lines = (el.text || '').split('\n');
      innerElements += `<text x="${relX}" y="${relY + fs}" fill="${strokeEsc}" font-size="${fs}" font-family="sans-serif">`;
      lines.forEach((line, idx) => {
        innerElements += `<tspan x="${relX}" dy="${idx === 0 ? 0 : lh}">${escapeXml(line)}</tspan>`;
      });
      innerElements += `</text>\n`;
    } else if (el.type === 'pencil' || el.type === 'pen' || el.type === 'highlighter') {
      if (el.points && el.points.length > 0) {
        const pathData = el.points
          .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x - bounds.x} ${p.y - bounds.y}`)
          .join(' ');
        const hlOpacity = el.type === 'highlighter' ? 0.35 : opacity;
        innerElements += `<path d="${pathData}" stroke="${strokeEsc}" stroke-width="${strokeW}" fill="none" opacity="${hlOpacity}" stroke-linecap="round" stroke-linejoin="round" />\n`;
      }
    }
  }

  const defsBlock = defs.length > 0 ? `<defs>\n${defs.join('\n')}\n</defs>\n` : '';
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${bounds.width}" height="${bounds.height}" viewBox="0 0 ${bounds.width} ${bounds.height}">
${defsBlock}${innerElements}
</svg>`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Triggers a direct browser file download
 */
export function triggerFileDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    try {
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
      URL.revokeObjectURL(url);
    } catch {
      // ignore cleanup errors
    }
  }, 1000);
}
