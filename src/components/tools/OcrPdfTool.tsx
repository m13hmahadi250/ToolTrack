import React, { useState } from 'react';
import { ScanText, Download, CheckCircle2, Globe, FileText, AlertCircle } from 'lucide-react';
import { FileUploader } from '../common/FileUploader';
import { performOcr, OCR_LANGUAGES, type OcrLanguage } from '../../lib/ocrUtils';
import { useToolTrack } from '../../context/ToolTrackContext';

export const OcrPdfTool: React.FC = () => {
  const { addJob, updateJob, addRecentActivity } = useToolTrack();

  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<OcrLanguage>('eng');

  const [processing, setProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [extractedText, setExtractedText] = useState('');
  const [confidence, setConfidence] = useState<number | undefined>(undefined);
  const [searchablePdfBlob, setSearchablePdfBlob] = useState<Blob | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFilesSelected = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
    setExtractedText('');
    setSearchablePdfBlob(null);
    setErrorMessage(null);
  };

  const handleStartOcr = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(0.1);
    setStatusMessage('Initializing OCR engine worker...');
    setErrorMessage(null);

    const jobId = addJob({
      fileName: file.name,
      fileSize: file.size,
      toolId: 'ocr-pdf',
      toolName: `OCR (${language})`,
      status: 'processing',
      progress: 0.1,
    });

    try {
      const result = await performOcr(file, language, (p) => {
        setStatusMessage(p.status);
        setProgress(p.progress);
        updateJob(jobId, { progress: p.progress });
      });

      setExtractedText(result.text);
      setConfidence(result.confidence);
      setSearchablePdfBlob(result.searchablePdfBlob || null);

      updateJob(jobId, {
        status: 'completed',
        progress: 1.0,
        outputBlob: result.searchablePdfBlob,
        outputFileName: `${file.name.replace(/\.[^/.]+$/, '')}-ocr.pdf`,
        outputSize: result.searchablePdfBlob?.size,
      });

      addRecentActivity('ocr-pdf', `OCR (${language.toUpperCase()})`, file.name, 'completed');
    } catch (err: unknown) {
      console.error(err);
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      const msg = isOffline
        ? `OCR language model (${language.toUpperCase()}) is not yet cached offline. Please connect to the internet once to load the language pack into your browser.`
        : 'OCR recognition failed: ' + String(err);
      setErrorMessage(msg);
      updateJob(jobId, {
        status: 'failed',
        errorMessage: msg,
      });
      addRecentActivity('ocr-pdf', `OCR (${language.toUpperCase()})`, file.name, 'failed');
    } finally {
      setProcessing(false);
    }
  };

  const downloadText = () => {
    if (!extractedText) return;
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file?.name.replace(/\.[^/.]+$/, '')}-ocr.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadPdf = () => {
    if (!searchablePdfBlob) return;
    const url = URL.createObjectURL(searchablePdfBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file?.name.replace(/\.[^/.]+$/, '')}-searchable.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="space-y-1.5 pb-5 border-b border-slate-200/80 dark:border-[#1F2A3E]">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Optical Character Recognition (OCR)
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Recognize scanned documents and raster images into searchable text in your browser. Supports English, Bengali, Bengali + English, and Arabic.
        </p>
      </div>

      {!file ? (
        <FileUploader
          acceptedFormats={['.pdf', '.jpg', '.jpeg', '.png', '.webp']}
          multiple={false}
          onFilesSelected={handleFilesSelected}
          title="Select scanned PDF or image for OCR"
          description="High-precision OCR processed locally in your browser"
        />
      ) : (
        <div className="space-y-5">
          <div className="tt-ws-card p-5 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80 dark:border-[#1F2A3E]">
              <div className="min-w-0">
                <span className="font-semibold text-sm text-slate-900 dark:text-white truncate block">
                  {file.name}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {(file.size / 1024).toFixed(1)} KB
                </span>
              </div>
              <button
                onClick={() => {
                  setFile(null);
                  setExtractedText('');
                  setSearchablePdfBlob(null);
                }}
                className="tt-ws-btn-secondary shrink-0 px-3 py-1.5 text-xs"
              >
                Change file
              </button>
            </div>

            {/* Language Selector */}
            <div className="space-y-2.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>Document language</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {OCR_LANGUAGES.map((langItem) => (
                  <button
                    key={langItem.id}
                    onClick={() => setLanguage(langItem.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      language === langItem.id
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-[#1F2A3E] bg-white dark:bg-[#0B101B] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#141B2D]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{langItem.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{langItem.nativeName}</div>
                  </button>
                ))}
              </div>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/70 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>

          {/* Progress Banner */}
          {processing && (
            <div className="tt-ws-card p-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>{statusMessage || 'Recognizing text...'}</span>
                <span className="tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                  {Math.round(progress * 100)}%
                </span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-[#1F2A3E] rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-blue-600 h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Extracted Text Result Box */}
          {extractedText && (
            <div className="tt-ws-card p-5 space-y-4 animate-in fade-in duration-200">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80 dark:border-[#1F2A3E]">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span className="font-semibold text-sm text-slate-900 dark:text-white">
                    Recognition complete
                  </span>
                  {confidence !== undefined && (
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                      · {confidence}% confidence
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={downloadText}
                    className="tt-ws-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Download .txt</span>
                  </button>

                  {searchablePdfBlob && (
                    <button
                      onClick={downloadPdf}
                      className="tt-ws-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download searchable PDF</span>
                    </button>
                  )}
                </div>
              </div>

              <textarea
                readOnly
                rows={11}
                value={extractedText}
                className="tt-ws-input w-full p-4 font-mono text-xs leading-relaxed"
              ></textarea>
            </div>
          )}

          {/* Action bar */}
          {!extractedText && !processing && (
            <div className="tt-ws-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                  Ready to run OCR
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  Language pack: {language.toUpperCase()}
                </p>
              </div>

              <button
                onClick={handleStartOcr}
                disabled={processing}
                className="tt-ws-btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm"
              >
                <ScanText className="w-4 h-4" />
                <span>Start text recognition</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
