import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import JSZip from 'jszip';
import { extractTextFromPdf } from './pdfRenderer';
import { analyzePdfLayout, type DocumentLayoutAnalysis } from './pdfLayoutAnalyzer';
import { buildHighFidelityDocx, type DocxBuildOptions } from './docxLayoutBuilder';
import { sanitizePdfText, safeDrawText, safeWidthOfTextAtSize } from './pdfTextSanitizer';
import { convertWordToPdf } from './wordToPdf';

function hasNonWinAnsiScript(text: string): boolean {
  // Detect characters outside printable ASCII + Latin-1 (e.g. Bengali, Arabic, Devanagari, CJK)
  return /[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/.test(text);
}

/**
 * Renders Unicode text (Bengali, Arabic, etc.) onto crisp A4 canvas pages embedded as JPEG in PDF
 * so non-WinAnsi scripts are never stripped when no TTF subset font is bundled.
 */
async function renderUnicodeTextToPdf(textContent: string, title: string): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const pageWidthPt = 595.28;
  const pageHeightPt = 841.89;
  const scale = 2; // 144 DPI crisp readable text
  const cw = Math.round(pageWidthPt * scale);
  const ch = Math.round(pageHeightPt * scale);
  const margin = 48 * scale;
  const usableW = cw - margin * 2;
  const fontSize = 12 * scale;
  const titleSize = 16 * scale;
  const lineH = 19 * scale;
  const fontFamily = `'Hind Siliguri', 'Noto Sans Bengali', 'Noto Sans Arabic', 'Inter', system-ui, sans-serif`;

  const wrapParagraph = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] => {
    if (!text) return [''];
    const words = text.split(/\s+/);
    const out: string[] = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxW && cur) {
        out.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) out.push(cur);
    return out;
  };

  const makePage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D context unavailable for Unicode PDF rendering');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#18181b';
    ctx.textBaseline = 'top';
    return { canvas, ctx };
  };

  const flushPage = async (canvas: HTMLCanvasElement) => {
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.90);
      const img = await pdfDoc.embedJpg(dataUrl);
      const page = pdfDoc.addPage([pageWidthPt, pageHeightPt]);
      page.drawImage(img, { x: 0, y: 0, width: pageWidthPt, height: pageHeightPt });
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  };

  let { canvas, ctx } = makePage();
  let y = margin;

  if (title.trim()) {
    ctx.font = `bold ${titleSize}px ${fontFamily}`;
    ctx.fillStyle = '#0f172a';
    const titleLines = wrapParagraph(ctx, title, usableW);
    for (const tl of titleLines) {
      ctx.fillText(tl, margin, y);
      y += Math.round(titleSize * 1.45);
    }
    y += 14 * scale;
  }

  ctx.font = `${fontSize}px ${fontFamily}`;
  ctx.fillStyle = '#1e293b';

  const rawLines = textContent.split(/\r?\n/);
  for (const rawLine of rawLines) {
    const wrapped = wrapParagraph(ctx, rawLine, usableW);
    for (const line of wrapped) {
      if (y + lineH > ch - margin) {
        await flushPage(canvas);
        ({ canvas, ctx } = makePage());
        ctx.font = `${fontSize}px ${fontFamily}`;
        ctx.fillStyle = '#1e293b';
        y = margin;
      }
      if (line) {
        ctx.fillText(line, margin, y);
      }
      y += lineH;
    }
  }

  await flushPage(canvas);
  return await pdfDoc.save({ useObjectStreams: true });
}

export async function textToPdf(textContent: string, title = 'Document'): Promise<Uint8Array> {
  const hasDom = typeof document !== 'undefined' && typeof document.createElement === 'function';
  if (hasDom && (hasNonWinAnsiScript(textContent) || hasNonWinAnsiScript(title))) {
    return await renderUnicodeTextToPdf(textContent, title);
  }

  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4 pt
  const pageHeight = 841.89;
  const margin = 50;
  const usableWidth = pageWidth - margin * 2;
  const fontSize = 11;
  const lineHeight = 16;

  // Clean and sanitize text to prevent WinAnsi cannot encode errors (e.g. 0x1f4de 📞)
  const cleanContent = sanitizePdfText(textContent);
  const cleanTitle = sanitizePdfText(title);

  const lines = cleanContent.split(/\r?\n/);
  let currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
  let currentY = pageHeight - margin;

  // Title
  if (cleanTitle) {
    safeDrawText(currentPage, cleanTitle, {
      x: margin,
      y: currentY - 14,
      size: 16,
      font: boldFont,
      color: rgb(0.1, 0.1, 0.2),
    });
    currentY -= 36;
  }

  for (const rawLine of lines) {
    // Word wrap line to fit usableWidth
    const words = rawLine.split(' ');
    let currentLine = '';

    for (let i = 0; i < words.length; i++) {
      const testLine = currentLine ? `${currentLine} ${words[i]}` : words[i];
      const textWidth = safeWidthOfTextAtSize(font, testLine, fontSize);

      if (textWidth > usableWidth && currentLine) {
        if (currentY - lineHeight < margin) {
          currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
          currentY = pageHeight - margin;
        }
        safeDrawText(currentPage, currentLine, {
          x: margin,
          y: currentY,
          size: fontSize,
          font,
          color: rgb(0.15, 0.15, 0.15),
        });
        currentY -= lineHeight;
        currentLine = words[i];
      } else {
        currentLine = testLine;
      }
    }

    if (currentLine || rawLine === '') {
      if (currentY - lineHeight < margin) {
        currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
        currentY = pageHeight - margin;
      }
      safeDrawText(currentPage, currentLine, {
        x: margin,
        y: currentY,
        size: fontSize,
        font,
        color: rgb(0.15, 0.15, 0.15),
      });
      currentY -= lineHeight;
    }
  }

  return await pdfDoc.save({ useObjectStreams: true });
}

export async function excelToPdf(fileBuffer: ArrayBuffer, fileName = 'spreadsheet.xlsx'): Promise<Uint8Array> {
  // 1. Primary: Server Calc endpoint (LibreOffice headless or pure-Node XLSX+pdf-lib fallback)
  try {
    const response = await fetch('/api/convert-excel-to-pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-File-Name': encodeURIComponent(fileName),
      },
      body: fileBuffer,
    });
    if (response.ok) {
      const arr = await response.arrayBuffer();
      if (arr.byteLength > 100) {
        return new Uint8Array(arr);
      }
    }
  } catch (netErr) {
    console.warn('[ExcelToPdf] Server Calc endpoint unavailable, utilizing client-side fallback:', netErr);
  }

  // 2. Client-side Offline Fallback: SheetJS + PDF-Lib (renders ALL sheets cleanly)
  const workbook = XLSX.read(fileBuffer, { type: 'array' });
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 841.89;
  const pageHeight = 595.28;
  const margin = 36;
  const usableWidth = pageWidth - margin * 2;
  const rowHeight = 20;
  const fontSize = 8.5;

  const truncateCell = (text: string, f: typeof font, maxW: number): string => {
    if (!text) return '';
    if (safeWidthOfTextAtSize(f, text, fontSize) <= maxW) return text;
    let clipped = text;
    while (clipped.length > 0 && safeWidthOfTextAtSize(f, clipped + '...', fontSize) > maxW) {
      clipped = clipped.slice(0, -1);
    }
    return clipped ? clipped + '...' : '';
  };

  const sheetNames = workbook.SheetNames.length > 0 ? workbook.SheetNames : ['Sheet1'];
  for (const sheetName of sheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rawData: (string | number | boolean | null | undefined)[][] = sheet
      ? XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })
      : [];
    const data = rawData.filter((r) => Array.isArray(r) && r.some((c) => String(c ?? '').trim() !== ''));

    let currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
    let currentY = pageHeight - margin;

    const drawSheetTitle = (cont: boolean) => {
      safeDrawText(currentPage, `Sheet: ${sanitizePdfText(sheetName)}${cont ? ' (cont.)' : ''}`, {
        x: margin,
        y: currentY - 12,
        size: 13,
        font: boldFont,
        color: rgb(0.1, 0.2, 0.4),
      });
      currentY -= 26;
    };

    drawSheetTitle(false);

    if (data.length === 0) {
      safeDrawText(currentPage, '(Empty worksheet)', { x: margin, y: currentY, size: 10, font });
      continue;
    }

    const maxCols = Math.max(1, Math.min(16, Math.max(1, ...data.map((r) => (Array.isArray(r) ? r.length : 0)))));
    const colWidth = usableWidth / maxCols;

    const drawRow = (row: (string | number | boolean | null | undefined)[], isHeader: boolean) => {
      if (isHeader) {
        currentPage.drawRectangle({
          x: margin,
          y: currentY - rowHeight + 4,
          width: usableWidth,
          height: rowHeight,
          color: rgb(0.9, 0.93, 0.98),
        });
      }

      for (let c = 0; c < maxCols; c++) {
        const rawCellVal = row[c] !== undefined && row[c] !== null ? String(row[c]) : '';
        const cellVal = sanitizePdfText(rawCellVal);
        const f = isHeader ? boldFont : font;
        const truncated = truncateCell(cellVal, f, Math.max(8, colWidth - 8));
        safeDrawText(currentPage, truncated, {
          x: margin + c * colWidth + 4,
          y: currentY - 11,
          size: fontSize,
          font: f,
          color: isHeader ? rgb(0.1, 0.2, 0.5) : rgb(0.15, 0.15, 0.15),
        });
      }

      currentPage.drawLine({
        start: { x: margin, y: currentY - rowHeight + 4 },
        end: { x: margin + usableWidth, y: currentY - rowHeight + 4 },
        thickness: 0.4,
        color: rgb(0.84, 0.86, 0.9),
      });

      currentY -= rowHeight;
    };

    const headerRow = data[0];
    drawRow(headerRow, true);

    for (let rowIdx = 1; rowIdx < data.length; rowIdx++) {
      if (currentY - rowHeight < margin) {
        currentPage = pdfDoc.addPage([pageWidth, pageHeight]);
        currentY = pageHeight - margin;
        drawSheetTitle(true);
        drawRow(headerRow, true);
      }
      drawRow(data[rowIdx], false);
    }
  }

  return await pdfDoc.save({ useObjectStreams: true });
}

export async function docxToPdf(
  fileBuffer: ArrayBuffer,
  fileName = 'document.docx',
  onProgress?: (progress: number, stage: string) => void
): Promise<Uint8Array> {
  const result = await convertWordToPdf(fileBuffer, { fileName, onProgress });
  return result.pdfBytes;
}

/**
 * PDF to authentic Word (.docx) generator using advanced page-by-page
 * layout analysis, preserving boxes, tables, typography, and page geometry.
 */
export async function pdfToDocx(
  pdfBuffer: ArrayBuffer,
  options?: DocxBuildOptions
): Promise<{ blob: Blob; analysis: DocumentLayoutAnalysis }> {
  // Step 1: Deep page-by-page layout and vector structure analysis
  const analysis = await analyzePdfLayout(pdfBuffer);

  // Step 2: Build authentic OpenXML document with geometry and styles
  const blob = await buildHighFidelityDocx(analysis, options || {
    mode: 'layout-preserved',
    preserveBoxes: true,
    preserveFonts: true,
    reconstructTables: true,
  });

  return { blob, analysis };
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface PdfToExcelResult {
  blob: Blob;
  rows: string[][];
  previewRows: string[][];
  totalRows: number;
  totalCols: number;
}

export async function pdfToExcel(pdfBuffer: ArrayBuffer): Promise<PdfToExcelResult> {
  const sheets: { name: string; rows: string[][] }[] = [];
  const allRows: string[][] = [];

  try {
    const analysis = await analyzePdfLayout(pdfBuffer);
    analysis.pages.forEach((page, pIdx) => {
      const pageRows: string[][] = [];
      let tableCount = 0;

      page.visualBlocks.forEach((block) => {
        if (block.type === 'table' && block.tableData && block.tableData.rows.length > 0) {
          const tableRows: string[][] = [];
          block.tableData.rows.forEach((r) => {
            const rowCells = r.cells.map((c) => c.text.trim());
            if (rowCells.some((c) => c.length > 0)) {
              tableRows.push(rowCells);
            }
          });
          if (tableRows.length > 0) {
            tableCount++;
            sheets.push({
              name: `Page ${pIdx + 1} Table ${tableCount}`.slice(0, 31),
              rows: tableRows,
            });
            allRows.push(...tableRows);
          }
        }
      });

      if (tableCount === 0) {
        page.visualBlocks.forEach((block) => {
          if (block.lines && block.lines.length > 0) {
            block.lines.forEach((line) => {
              const cols = line.text.split(/\t|\s{2,}/).map((c: string) => c.trim()).filter(Boolean);
              if (cols.length > 0) {
                pageRows.push(cols);
              }
            });
          }
        });
        if (pageRows.length > 0) {
          sheets.push({
            name: `Page ${pIdx + 1}`.slice(0, 31),
            rows: pageRows,
          });
          allRows.push(...pageRows);
        }
      }
    });
  } catch (err) {
    console.warn('[PdfToExcel] Layout analysis fallback:', err);
    const { pages } = await extractTextFromPdf(pdfBuffer);
    pages.forEach((pageText, pIdx) => {
      const pageRows: string[][] = [];
      const lines = pageText.split('\n');
      lines.forEach((line) => {
        const cols = line.split(/\t|\s{2,}/).map((c) => c.trim()).filter(Boolean);
        if (cols.length > 0) {
          pageRows.push(cols);
        }
      });
      if (pageRows.length > 0) {
        sheets.push({
          name: `Page ${pIdx + 1}`.slice(0, 31),
          rows: pageRows,
        });
        allRows.push(...pageRows);
      }
    });
  }

  if (sheets.length === 0) {
    const emptyMsg = [['No tabular data detected in PDF document']];
    sheets.push({ name: 'Extracted Data', rows: emptyMsg });
    allRows.push(...emptyMsg);
  }

  const wb = XLSX.utils.book_new();
  const usedNames = new Set<string>();
  for (const s of sheets) {
    let sheetName = s.name.replace(/[:\\/?*[\]]/g, '').slice(0, 31) || 'Sheet';
    let suffix = 1;
    while (usedNames.has(sheetName)) {
      const tag = `_${suffix++}`;
      sheetName = s.name.slice(0, 31 - tag.length) + tag;
    }
    usedNames.add(sheetName);
    const ws = XLSX.utils.aoa_to_sheet(s.rows);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  }

  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const previewRows = allRows.slice(0, 20);
  const maxCols = Math.max(...allRows.map((r) => r.length), 1);

  return {
    blob,
    rows: allRows,
    previewRows,
    totalRows: allRows.length,
    totalCols: maxCols,
  };
}
