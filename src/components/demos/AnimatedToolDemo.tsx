import React, { Suspense } from 'react';
import type { ToolVisualThemeKey } from '../../lib/toolVisualThemes';

const PdfDemos = React.lazy(() =>
  import('./PdfDemos').then((m) => ({
    default: ({ toolId }: { toolId: string }) => {
      switch (toolId) {
        case 'normalize-pdf-page-size':
          return <m.NormalizePdfDemo />;
        case 'organize-pdf':
          return <m.OrganizePdfDemo />;
        case 'merge-pdf':
          return <m.MergePdfDemo />;
        case 'split-pdf':
          return <m.SplitPdfDemo />;
        case 'rotate-pdf':
          return <m.RotatePdfDemo />;
        case 'compress-pdf':
          return <m.CompressPdfDemo />;
        case 'flatten-pdf':
          return <m.FlattenPdfDemo />;
        case 'clean-pdf':
          return <m.CleanPdfDemo />;
        case 'pdf-edit':
          return <m.PdfEditDemo />;
        case 'pdf-security':
          return <m.PdfSecurityDemo />;
        case 'pdf-inspector':
          return <m.PdfInspectorDemo />;
        case 'pdf-compare':
          return <m.PdfCompareDemo />;
        default:
          return <m.CompressPdfDemo />;
      }
    },
  }))
);

const ConversionDemos = React.lazy(() =>
  import('./ConversionDemos').then((m) => ({
    default: ({ toolId }: { toolId: string }) => {
      switch (toolId) {
        case 'images-to-pdf':
          return <m.ImagesToPdfDemo />;
        case 'word-to-pdf':
          return <m.WordToPdfDemo />;
        case 'excel-to-pdf':
          return <m.ExcelToPdfDemo />;
        case 'text-to-pdf':
          return <m.TextToPdfDemo />;
        case 'pdf-to-images':
          return <m.PdfToImagesDemo />;
        case 'pdf-to-word':
          return <m.PdfToWordDemo />;
        case 'pdf-to-excel':
          return <m.PdfToExcelDemo />;
        case 'pdf-to-text':
          return <m.PdfToTextDemo />;
        default:
          return <m.WordToPdfDemo />;
      }
    },
  }))
);

const ImageDesignDemos = React.lazy(() =>
  import('./ImageDesignDemos').then((m) => ({
    default: ({ toolId }: { toolId: string }) => {
      switch (toolId) {
        case 'image-background-remover':
          return <m.BgRemoverDemo />;
        case 'image-converter':
          return <m.ImageConverterDemo />;
        case 'image-compressor':
          return <m.ImageCompressorDemo />;
        case 'image-resizer':
          return <m.ImageResizerDemo />;
        case 'batch-image-processor':
          return <m.BatchImageDemo />;
        case 'image-metadata-remover':
          return <m.ExifRemoverDemo />;
        case 'image-background-changer':
          return <m.BgChangerDemo />;
        case 'image-cropper':
          return <m.ImageCropperDemo />;
        case 'image-watermark':
          return <m.ImageWatermarkDemo />;
        case 'image-text':
          return <m.ImageTextDemo />;
        case 'image-color-picker':
          return <m.ImageColorPickerDemo />;
        case 'image-info':
          return <m.ImageInfoDemo />;
        default:
          return <m.ImageCompressorDemo />;
      }
    },
  }))
);

const StudentOcrDemos = React.lazy(() =>
  import('./StudentOcrDemos').then((m) => ({
    default: ({ toolId }: { toolId: string }) => {
      switch (toolId) {
        case 'assignment-pdf-maker':
          return <m.AssignmentPdfDemo />;
        case 'notes-to-pdf':
          return <m.NotesToPdfDemo />;
        case 'pdf-submission-compressor':
          return <m.PdfSubmissionDemo />;
        case 'image-submission-compressor':
          return <m.ImageSubmissionDemo />;
        case 'ocr-pdf':
          return <m.OcrPdfDemo />;
        default:
          return <m.OcrPdfDemo />;
      }
    },
  }))
);

const TextQrCalcDemos = React.lazy(() =>
  import('./TextQrCalcDemos').then((m) => ({
    default: ({ toolId }: { toolId: string }) => {
      switch (toolId) {
        case 'text-utilities':
          return <m.TextUtilitiesDemo />;
        case 'word-counter':
          return <m.WordCounterDemo />;
        case 'text-case-converter':
          return <m.TextCaseDemo />;
        case 'text-diff-checker':
          return <m.TextDiffDemo />;
        case 'markdown-editor':
          return <m.MarkdownEditorDemo />;
        case 'qr-code-generator':
          return <m.QrGeneratorDemo />;
        case 'qr-code-scanner':
          return <m.QrScannerDemo />;
        case 'calculator':
          return <m.CalculatorDemo />;
        case 'unit-converter':
          return <m.UnitConverterDemo />;
        case 'percentage-calculator':
          return <m.PercentageCalcDemo />;
        case 'date-calculator':
          return <m.DateCalcDemo />;
        case 'timer-stopwatch':
          return <m.TimerStopwatchDemo />;
        default:
          return <m.WordCounterDemo />;
      }
    },
  }))
);

const DevSecurityCompilerDemos = React.lazy(() =>
  import('./DevSecurityCompilerDemos').then((m) => ({
    default: ({ toolId }: { toolId: string }) => {
      switch (toolId) {
        case 'json-formatter':
          return <m.JsonFormatterDemo />;
        case 'csv-json-converter':
          return <m.CsvJsonDemo />;
        case 'base64-converter':
          return <m.Base64Demo />;
        case 'url-encoder':
          return <m.UrlEncoderDemo />;
        case 'uuid-generator':
          return <m.UuidGeneratorDemo />;
        case 'hash-generator':
          return <m.HashGeneratorDemo />;
        case 'password-generator':
          return <m.PasswordGenDemo />;
        case 'password-strength':
          return <m.PasswordStrengthDemo />;
        case 'random-number-generator':
          return <m.RandomNumberDemo />;
        case 'file-info-inspector':
          return <m.FileInfoDemo />;
        case 'aspect-ratio-calculator':
          return <m.AspectRatioDemo />;
        case 'color-converter':
          return <m.ColorConverterDemo />;
        case 'compiler':
          return <m.CompilerDemo />;
        default:
          return <m.CompilerDemo />;
      }
    },
  }))
);

const PDF_IDS = new Set([
  'normalize-pdf-page-size',
  'organize-pdf',
  'merge-pdf',
  'split-pdf',
  'rotate-pdf',
  'compress-pdf',
  'flatten-pdf',
  'clean-pdf',
  'pdf-edit',
  'pdf-security',
  'pdf-inspector',
  'pdf-compare',
]);

const CONVERSION_IDS = new Set([
  'images-to-pdf',
  'word-to-pdf',
  'excel-to-pdf',
  'text-to-pdf',
  'pdf-to-images',
  'pdf-to-word',
  'pdf-to-excel',
  'pdf-to-text',
]);

const IMAGE_DESIGN_IDS = new Set([
  'image-background-remover',
  'image-converter',
  'image-compressor',
  'image-resizer',
  'batch-image-processor',
  'image-metadata-remover',
  'image-background-changer',
  'image-cropper',
  'image-watermark',
  'image-text',
  'image-color-picker',
  'image-info',
]);

const STUDENT_OCR_IDS = new Set([
  'assignment-pdf-maker',
  'notes-to-pdf',
  'pdf-submission-compressor',
  'image-submission-compressor',
  'ocr-pdf',
]);

const TEXT_QR_CALC_IDS = new Set([
  'text-utilities',
  'word-counter',
  'text-case-converter',
  'text-diff-checker',
  'markdown-editor',
  'qr-code-generator',
  'qr-code-scanner',
  'calculator',
  'unit-converter',
  'percentage-calculator',
  'date-calculator',
  'timer-stopwatch',
]);

const DEV_SEC_COMPILER_IDS = new Set([
  'json-formatter',
  'csv-json-converter',
  'base64-converter',
  'url-encoder',
  'uuid-generator',
  'hash-generator',
  'password-generator',
  'password-strength',
  'random-number-generator',
  'file-info-inspector',
  'aspect-ratio-calculator',
  'color-converter',
  'compiler',
]);

const DemoSkeleton: React.FC = () => (
  <div
    className="w-full h-[380px] rounded-2xl border border-slate-200/80 dark:border-[#1E2A40] bg-white/70 dark:bg-[#0D1322]/70 animate-pulse"
    aria-label="Loading interactive demonstration"
  />
);

export const AnimatedToolDemo: React.FC<{
  toolId: string;
  accentKey?: ToolVisualThemeKey;
}> = ({ toolId }) => {
  const renderChunk = () => {
    if (PDF_IDS.has(toolId)) return <PdfDemos toolId={toolId} />;
    if (CONVERSION_IDS.has(toolId)) return <ConversionDemos toolId={toolId} />;
    if (IMAGE_DESIGN_IDS.has(toolId)) return <ImageDesignDemos toolId={toolId} />;
    if (STUDENT_OCR_IDS.has(toolId)) return <StudentOcrDemos toolId={toolId} />;
    if (TEXT_QR_CALC_IDS.has(toolId)) return <TextQrCalcDemos toolId={toolId} />;
    if (DEV_SEC_COMPILER_IDS.has(toolId)) return <DevSecurityCompilerDemos toolId={toolId} />;
    return <PdfDemos toolId={toolId} />;
  };

  return <Suspense fallback={<DemoSkeleton />}>{renderChunk()}</Suspense>;
};
