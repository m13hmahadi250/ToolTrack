import { createWorker } from 'tesseract.js';
import { loadPdfDocument, renderPageToImageDataUrl } from './pdfRenderer';
import { textToPdf } from './docUtils';

export type OcrLanguage = 'eng' | 'ben' | 'ben+eng' | 'ara';

export const OCR_LANGUAGES: { id: OcrLanguage; name: string; nativeName: string }[] = [
  { id: 'eng', name: 'English', nativeName: 'English' },
  { id: 'ben', name: 'Bengali', nativeName: 'বাংলা' },
  { id: 'ben+eng', name: 'Bengali + English', nativeName: 'বাংলা + English' },
  { id: 'ara', name: 'Arabic', nativeName: 'العربية' },
];

export interface OcrProgress {
  status: string;
  progress: number; // 0 to 1
  currentPage: number;
  totalPages: number;
}

export async function performOcr(
  file: File | Blob,
  language: OcrLanguage = 'eng',
  onProgress?: (progress: OcrProgress) => void
): Promise<{ text: string; confidence?: number; searchablePdfBlob?: Blob }> {
  const isPdf =
    file.type === 'application/pdf' ||
    ('name' in file && typeof file.name === 'string' && file.name.toLowerCase().endsWith('.pdf'));

  let activePage = 1;
  let totalPages = 1;

  const worker = await createWorker(language, 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        const overall = (activePage - 1 + (m.progress || 0)) / Math.max(1, totalPages);
        onProgress({
          status:
            totalPages > 1
              ? `Recognizing page ${activePage} of ${totalPages}...`
              : 'Recognizing text...',
          progress: Math.min(0.98, overall),
          currentPage: activePage,
          totalPages,
        });
      }
    },
  });

  try {
    let fullText = '';
    let totalConfidence = 0;
    let confidenceCount = 0;

    if (isPdf) {
      const buffer = await file.arrayBuffer();
      const pdf = await loadPdfDocument(buffer);
      try {
        totalPages = pdf.numPages;

        for (let p = 1; p <= totalPages; p++) {
          activePage = p;
          if (onProgress) {
            onProgress({
              status: `Rendering page ${p} of ${totalPages}...`,
              progress: (p - 1) / totalPages,
              currentPage: p,
              totalPages,
            });
          }

          const dataUrl = await renderPageToImageDataUrl(pdf, p, 1600);
          const { data } = await worker.recognize(dataUrl);

          fullText += `\n--- Page ${p} ---\n` + data.text + '\n';
          if (typeof data.confidence === 'number') {
            totalConfidence += data.confidence;
            confidenceCount++;
          }
        }
      } finally {
        try { await pdf.loadingTask.destroy(); } catch {}
      }
    } else {
      if (onProgress) {
        onProgress({
          status: 'Analyzing image...',
          progress: 0.2,
          currentPage: 1,
          totalPages: 1,
        });
      }

      const { data } = await worker.recognize(file);
      fullText = data.text;
      if (typeof data.confidence === 'number') {
        totalConfidence = data.confidence;
        confidenceCount = 1;
      }
    }

    const avgConfidence = confidenceCount > 0 ? Math.round(totalConfidence / confidenceCount) : undefined;
    const pdfBytes = await textToPdf(fullText.trim(), 'OCR Extracted Document');
    const searchablePdfBlob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });

    return {
      text: fullText.trim(),
      confidence: avgConfidence,
      searchablePdfBlob,
    };
  } finally {
    await worker.terminate();
  }
}
