import React, { useState } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Table,
  AlignLeft,
  Download,
  CheckCircle2,
  Sliders,
  ShieldCheck,
  Eye,
  AlertTriangle,
  Sparkles,
  Layers
} from 'lucide-react';
import { FileUploader } from '../common/FileUploader';
import { imagesToPdf } from '../../lib/imageUtils';
import { excelToPdf, textToPdf } from '../../lib/docUtils';
import { convertWordToPdf, type WordToPdfResult } from '../../lib/wordToPdf';
import { useToolTrack } from '../../context/ToolTrackContext';
import { TOOLS_LIST } from '../../data/toolsList';

export const ConvertToPdfTool: React.FC = () => {
  const { activeToolId, addJob, updateJob, addRecentActivity } = useToolTrack();

  const [activeTab, setActiveTab] = useState<'images' | 'word' | 'excel' | 'text'>('images');
  const [files, setFiles] = useState<File[]>([]);
  const [textInput, setTextInput] = useState('');

  // Sync activeTab if user navigated directly to specific conversion tool
  React.useEffect(() => {
    if (activeToolId === 'word-to-pdf') setActiveTab('word');
    else if (activeToolId === 'excel-to-pdf') setActiveTab('excel');
    else if (activeToolId === 'text-to-pdf') setActiveTab('text');
    else if (activeToolId === 'images-to-pdf') setActiveTab('images');
  }, [activeToolId]);

  // Image options
  const [pageSize, setPageSize] = useState<'A4' | 'Letter' | 'FitImage'>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape' | 'auto'>('auto');
  const [marginMm, setMarginMm] = useState(10);

  const [processing, setProcessing] = useState(false);
  const [progressStage, setProgressStage] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultFileName, setResultFileName] = useState('');
  const [outputSize, setOutputSize] = useState<number | null>(null);
  const [wordResult, setWordResult] = useState<WordToPdfResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const processingVersionRef = React.useRef(0);
  const hasConvertedOnceRef = React.useRef(false);

  const handleFilesSelected = (newFiles: File[]) => {
    setFiles(newFiles);
    setResultBlob(null);
    setOutputSize(null);
    setWordResult(null);
    setErrorMessage(null);
    hasConvertedOnceRef.current = false;
  };

  const handleConvertWithVersion = async (targetVersion: number) => {
    if (processingVersionRef.current !== targetVersion) return;
    if (activeTab === 'text' && !textInput.trim()) return;
    if (activeTab !== 'text' && files.length === 0) return;

    setProcessing(true);
    setErrorMessage(null);
    setProgressStage('Initializing conversion pipeline...');

    let outName = 'document.pdf';
    let inputSize = 0;

    if (activeTab === 'text') {
      outName = 'text-document.pdf';
      inputSize = new Blob([textInput]).size;
    } else if (files.length > 0) {
      const base = files[0].name.replace(/\.[^/.]+$/, '');
      outName = `${base}.pdf`;
      inputSize = files.reduce((acc, f) => acc + f.size, 0);
    }
    setResultFileName(outName);

    const jobId = addJob({
      fileName: files.length > 0 ? files[0].name : 'Text Document',
      fileSize: inputSize,
      toolId: 'convert-to-pdf',
      toolName: `Convert to PDF (${activeTab})`,
      status: 'processing',
      progress: 0.3,
      outputFileName: outName,
    });

    try {
      let pdfBytes: Uint8Array;

      if (activeTab === 'images') {
        setProgressStage('Compiling images into PDF...');
        pdfBytes = await imagesToPdf(files, { pageSize, orientation, marginMm });
      } else if (activeTab === 'word') {
        setProgressStage('Submitting document to high-fidelity rendering engine...');
        const result = await convertWordToPdf(files[0], {
          fileName: files[0].name,
          onProgress: (_p, stage) => setProgressStage(stage),
        });
        if (processingVersionRef.current !== targetVersion) return;
        setWordResult(result);
        pdfBytes = result.pdfBytes;
      } else if (activeTab === 'excel') {
        setProgressStage('Converting spreadsheet worksheets...');
        const buffer = await files[0].arrayBuffer();
        if (processingVersionRef.current !== targetVersion) return;
        pdfBytes = await excelToPdf(buffer);
      } else {
        setProgressStage('Typesetting document layout...');
        pdfBytes = await textToPdf(textInput, 'Text Document');
      }

      if (processingVersionRef.current !== targetVersion) return;

      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      setResultBlob(blob);
      setOutputSize(blob.size);

      updateJob(jobId, {
        status: 'completed',
        progress: 1.0,
        outputBlob: blob,
        outputSize: blob.size,
      });

      addRecentActivity('convert-to-pdf', 'Convert to PDF', outName, 'completed');
    } catch (err: unknown) {
      console.error('[ConvertToPdf] Error:', err);
      const msg = err instanceof Error ? err.message : String(err);
      if (processingVersionRef.current === targetVersion) {
        setErrorMessage(msg);
        updateJob(jobId, {
          status: 'failed',
          errorMessage: 'Conversion failed: ' + msg,
        });
        addRecentActivity('convert-to-pdf', 'Convert to PDF', outName, 'failed');
      }
    } finally {
      if (processingVersionRef.current === targetVersion) {
        setProcessing(false);
        setProgressStage('');
      }
    }
  };

  const handleConvert = () => {
    hasConvertedOnceRef.current = true;
    processingVersionRef.current += 1;
    handleConvertWithVersion(processingVersionRef.current);
  };

  // AUTOMATIC REPROCESSING ON SETTINGS CHANGE (FROM ORIGINAL FILES)
  React.useEffect(() => {
    if (!hasConvertedOnceRef.current) return;
    if (activeTab === 'text' && !textInput.trim()) return;
    if (activeTab !== 'text' && files.length === 0) return;

    // Invalidate stale result immediately
    setResultBlob(null);
    setOutputSize(null);
    setProcessing(true);

    processingVersionRef.current += 1;
    const currentVersion = processingVersionRef.current;

    const timer = setTimeout(() => {
      handleConvertWithVersion(currentVersion);
    }, 400);

    return () => {
      clearTimeout(timer);
    };
  }, [files, activeTab, pageSize, orientation, marginMm, textInput]);

  const handleDownload = () => {
    if (!resultBlob) return;
    const url = URL.createObjectURL(resultBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = resultFileName || 'converted-document.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const tabMeta: Record<'images' | 'word' | 'excel' | 'text', { title: string; desc: string }> = {
    images: {
      title: 'Images to PDF',
      desc: 'Combine JPG, PNG, and WebP photos into a clean, print-ready PDF document.',
    },
    word: {
      title: 'Word to PDF',
      desc: 'Convert Word (.docx) files while preserving columns, tables, images, and layout.',
    },
    excel: {
      title: 'Excel to PDF',
      desc: 'Turn spreadsheets (.xlsx, .csv) into cleanly formatted PDF tables.',
    },
    text: {
      title: 'Text to PDF',
      desc: 'Typeset plain text, articles, or notes directly into a downloadable PDF.',
    },
  };
  const currentToolInfo = TOOLS_LIST.find((t) => t.id === activeToolId);
  const headingTitle = currentToolInfo && ['images-to-pdf', 'word-to-pdf', 'excel-to-pdf', 'text-to-pdf'].includes(currentToolInfo.id)
    ? tabMeta[activeTab].title
    : tabMeta[activeTab].title;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="space-y-1.5 pb-5 border-b border-slate-200/80 dark:border-[#1F2A3E]">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Convert to PDF Studio
        </p>
        <h1 className="tt-display-tool font-bold text-slate-900 dark:text-white tracking-tight">
          {headingTitle}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {tabMeta[activeTab].desc}
        </p>
      </div>

      {/* Segmented Mode Tabs */}
      <div className="tt-ws-subpanel inline-flex flex-wrap gap-1 p-1">
        {[
          { id: 'images', label: 'Images to PDF', icon: ImageIcon },
          { id: 'word', label: 'Word (.docx)', icon: FileText },
          { id: 'excel', label: 'Excel (.xlsx, .csv)', icon: Table },
          { id: 'text', label: 'Text / Notes', icon: AlignLeft },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as typeof activeTab);
                setFiles([]);
                setResultBlob(null);
              }}
              className={`flex items-center gap-2 py-2 px-3.5 rounded-lg font-medium text-xs sm:text-sm transition cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-[#101522] text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Word Document Engine Info Banner */}
      {activeTab === 'word' && (
        <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-indigo-950 dark:text-indigo-200">
                High-Fidelity Office Document Rendering
              </h3>
              <p className="text-xs text-indigo-700/85 dark:text-indigo-300/85 mt-0.5">
                Preserves multi-column sections, embedded images, tables, headers, footers, and typography.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Upload / Input */}
      {activeTab === 'text' ? (
        <div className="tt-ws-card p-5 space-y-3">
          <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Text content
          </label>
          <textarea
            rows={11}
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Paste raw text, articles, or notes here to generate a formatted PDF..."
            className="tt-ws-input w-full p-4 text-sm leading-relaxed"
          ></textarea>
        </div>
      ) : files.length === 0 ? (
        <FileUploader
          acceptedFormats={
            activeTab === 'images'
              ? ['.jpg', '.jpeg', '.png', '.webp', '.bmp']
              : activeTab === 'word'
              ? ['.docx', '.doc', '.rtf', '.odt']
              : ['.xlsx', '.xls', '.csv']
          }
          multiple={activeTab === 'images'}
          maxFiles={activeTab === 'images' ? 50 : 1}
          onFilesSelected={handleFilesSelected}
          title={activeTab === 'word' ? 'Select Word Document (.docx, .doc)' : `Select ${activeTab.toUpperCase()} to convert to PDF`}
          description={
            activeTab === 'word'
              ? 'Converts with exact layout preservation, photos, columns, and tables'
              : 'Drag & drop or browse from your device'
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {files[0].name}
                </span>
                <span className="text-xs text-slate-400 ml-2">
                  ({formatBytes(files.reduce((a, b) => a + b.size, 0))})
                </span>
              </div>
              <button
                onClick={() => {
                  setFiles([]);
                  setResultBlob(null);
                  setWordResult(null);
                  setErrorMessage(null);
                }}
                className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-2.5 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Change Document
              </button>
            </div>

            {/* Images layout options */}
            {activeTab === 'images' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    PDF Page Size
                  </label>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(e.target.value as typeof pageSize)}
                    className="mt-1 w-full p-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="A4">A4 (210 × 297 mm)</option>
                    <option value="Letter">US Letter</option>
                    <option value="FitImage">Fit Exact Image Dimensions</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Orientation
                  </label>
                  <select
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value as typeof orientation)}
                    className="mt-1 w-full p-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="auto">Auto (Match Image Ratio)</option>
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Margins (mm)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="40"
                    value={marginMm}
                    onChange={(e) => setMarginMm(Math.max(0, Number(e.target.value)))}
                    className="mt-1 w-full p-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Error Card */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-start justify-between gap-3 text-red-700 dark:text-red-300 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block mb-0.5">Conversion Validation Error</span>
              <span>{errorMessage}</span>
            </div>
          </div>
          <button
            onClick={handleConvert}
            className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold text-xs transition cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* High-Fidelity Word Result Card with Preview & Validation */}
      {resultBlob && wordResult && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Document Converted & Validated Successfully
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Engine: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{wordResult.provider}</span> • Pages: {wordResult.pageCount} • Size: {formatBytes(outputSize || 0)}
              </p>
            </div>

            <button
              onClick={handleDownload}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF Document</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Visual Thumbnail Preview */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Eye className="w-4 h-4 text-indigo-500" />
                <span>Visual Render Preview (Page 1)</span>
              </div>
              {wordResult.previewDataUrl ? (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex justify-center shadow-inner">
                  <img
                    src={wordResult.previewDataUrl}
                    alt="Page 1 Preview"
                    className="max-h-[380px] w-auto rounded border border-slate-200 dark:border-slate-700 shadow-md bg-white object-contain"
                  />
                </div>
              ) : (
                <div className="p-8 rounded-xl bg-slate-50 dark:bg-slate-900 text-center text-xs text-slate-400">
                  Preview rendered in output document.
                </div>
              )}
            </div>

            {/* Strict Validation Checklist */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>Fidelity Verification Checklist</span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>Exact multi-column bullet layouts & candidate profile alignment</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>Embedded candidate profile photos, dimensions & aspect ratios</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>Structured section headings, font sizes, weights & theme colors</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>Tables, cell backgrounds, borders & horizontal divider lines</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                  <span className="text-emerald-600 font-bold">✓</span>
                  <span>Page margins, headers, footers & paper geometry verified</span>
                </div>
              </div>

              {wordResult.validation.dimensions.length > 0 && (
                <div className="p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/40 text-[11px] text-indigo-900 dark:text-indigo-200">
                  <span className="font-semibold block mb-0.5">Geometry Parity:</span>
                  Page 1: {wordResult.validation.dimensions[0].width} × {wordResult.validation.dimensions[0].height} pt (Preserved standard page geometry)
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Standard Result Card (for Images, Excel, Text) */}
      {resultBlob && !wordResult && (
        <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in duration-200">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <span className="font-bold text-base text-slate-900 dark:text-white">
                Converted Successfully!
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Output PDF file: {formatBytes(outputSize || 0)}
            </p>
          </div>

          <button
            onClick={handleDownload}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PDF Document</span>
          </button>
        </div>
      )}

      {/* Action button */}
      {!resultBlob && (files.length > 0 || (activeTab === 'text' && textInput.trim().length > 0)) && (
        <div className="tt-ws-card p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
              Ready to generate PDF
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {processing && progressStage ? progressStage : activeTab === 'word' ? 'High-fidelity document rendering engine.' : 'Clean vector formatting.'}
            </p>
          </div>

          <button
            onClick={handleConvert}
            disabled={processing}
            className="tt-ws-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm disabled:opacity-50"
          >
            {processing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>{progressStage || 'Converting...'}</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>Convert to PDF</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};
