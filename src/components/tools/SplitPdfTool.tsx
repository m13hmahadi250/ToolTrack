import React, { useState } from 'react';
import { Split, Download, Archive, CheckCircle2, RotateCcw } from 'lucide-react';
import JSZip from 'jszip';
import { FileUploader } from '../common/FileUploader';
import { splitEveryPage, splitPdfByRanges } from '../../lib/pdfUtils';
import { getPdfPagesInfo } from '../../lib/pdfRenderer';
import { useToolTrack } from '../../context/ToolTrackContext';

export const SplitPdfTool: React.FC = () => {
  const { addJob, updateJob, addRecentActivity } = useToolTrack();

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [splitMode, setSplitMode] = useState<'every' | 'ranges'>('ranges');
  const [rangeInput, setRangeInput] = useState('');

  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<{ name: string; bytes: Uint8Array }[]>([]);
  const [zipBlob, setZipBlob] = useState<Blob | null>(null);

  const processingVersionRef = React.useRef(0);
  const hasSplitOnceRef = React.useRef(false);

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const f = files[0];
    setFile(f);
    setResults([]);
    setZipBlob(null);
    hasSplitOnceRef.current = false;

    try {
      const buffer = await f.arrayBuffer();
      const info = await getPdfPagesInfo(buffer);
      setPageCount(info.length);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSplitWithVersion = async (targetVersion: number) => {
    if (!file) return;
    if (processingVersionRef.current !== targetVersion) return;

    setProcessing(true);

    const jobId = addJob({
      fileName: file.name,
      fileSize: file.size,
      toolId: 'split-pdf',
      toolName: 'Split PDF',
      status: 'processing',
      progress: 0.2,
      outputFileName: `${file.name.replace(/\.[^/.]+$/, '')}-split.zip`,
    });

    try {
      const buffer = await file.arrayBuffer();
      if (processingVersionRef.current !== targetVersion) return;

      let generated: { name: string; bytes: Uint8Array }[] = [];

      if (splitMode === 'every') {
        generated = await splitEveryPage(buffer);
      } else {
        if (!rangeInput.trim()) {
          setProcessing(false);
          updateJob(jobId, {
            status: 'failed',
            errorMessage: 'Please enter page ranges to extract (e.g. 1-3, 5-8)',
          });
          return;
        }
        generated = await splitPdfByRanges(buffer, rangeInput);
      }

      if (processingVersionRef.current !== targetVersion) return;

      setResults(generated);

      if (generated.length > 1) {
        const zip = new JSZip();
        generated.forEach((item) => {
          zip.file(item.name, item.bytes);
        });
        const zBlob = await zip.generateAsync({ type: 'blob' });
        if (processingVersionRef.current === targetVersion) {
          setZipBlob(zBlob);

          updateJob(jobId, {
            status: 'completed',
            progress: 1.0,
            outputBlob: zBlob,
            outputSize: zBlob.size,
          });
        }
      } else if (generated.length === 1) {
        const singleBlob = new Blob([new Uint8Array(generated[0].bytes)], { type: 'application/pdf' });
        updateJob(jobId, {
          status: 'completed',
          progress: 1.0,
          outputBlob: singleBlob,
          outputSize: singleBlob.size,
        });
      }

      addRecentActivity('split-pdf', 'Split PDF', file.name, 'completed');
    } catch (err: unknown) {
      console.error(err);
      if (processingVersionRef.current === targetVersion) {
        updateJob(jobId, {
          status: 'failed',
          errorMessage: 'Splitting failed: ' + String(err),
        });
        addRecentActivity('split-pdf', 'Split PDF', file.name, 'failed');
      }
    } finally {
      if (processingVersionRef.current === targetVersion) {
        setProcessing(false);
      }
    }
  };

  const handleSplit = () => {
    hasSplitOnceRef.current = true;
    processingVersionRef.current += 1;
    handleSplitWithVersion(processingVersionRef.current);
  };

  // AUTOMATIC REPROCESSING ON SETTINGS CHANGE (FROM ORIGINAL PDF)
  React.useEffect(() => {
    if (!file || !hasSplitOnceRef.current) return;

    // Invalidate stale result immediately
    setResults([]);
    setZipBlob(null);
    setProcessing(true);

    processingVersionRef.current += 1;
    const currentVersion = processingVersionRef.current;

    const timer = setTimeout(() => {
      handleSplitWithVersion(currentVersion);
    }, 400);

    return () => {
      clearTimeout(timer);
    };
  }, [splitMode, rangeInput]);

  const downloadSingle = (item: { name: string; bytes: Uint8Array }) => {
    const blob = new Blob([new Uint8Array(item.bytes)], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadZip = () => {
    if (!zipBlob) return;
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${file?.name.replace(/\.[^/.]+$/, '')}-split.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-300">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Split PDF Document
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Separate a PDF into individual page files or extract custom page ranges into a ZIP package.
        </p>
      </div>

      {!file ? (
        <FileUploader
          acceptedFormats={['.pdf']}
          multiple={false}
          onFilesSelected={handleFilesSelected}
          title="Select PDF to split"
          description="Choose whether to split every page or extract specific ranges"
        />
      ) : (
        <div className="space-y-6">
          <div className="tt-ws-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100 dark:border-[#1F2A3E]">
              <div className="min-w-0">
                <span className="font-semibold text-sm text-slate-900 dark:text-white truncate block sm:inline">
                  {file.name}
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500 sm:ml-2 tabular-nums">
                  {pageCount} {pageCount === 1 ? 'page' : 'pages'}
                </span>
              </div>
              <button
                onClick={() => {
                  setFile(null);
                  setResults([]);
                  setZipBlob(null);
                }}
                className="tt-ws-btn-secondary text-xs font-medium px-3 py-1.5 cursor-pointer"
              >
                Change file
              </button>
            </div>

            {/* Split options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => setSplitMode('ranges')}
                className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                  splitMode === 'ranges'
                    ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/20'
                    : 'border-slate-200 dark:border-[#1F2A3E] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#141B2D]'
                }`}
              >
                <div className="text-sm font-semibold">Split by page ranges</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  e.g. 1-3, 4-6, or custom page lists
                </div>
              </button>

              <button
                onClick={() => setSplitMode('every')}
                className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                  splitMode === 'every'
                    ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/20'
                    : 'border-slate-200 dark:border-[#1F2A3E] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#141B2D]'
                }`}
              >
                <div className="text-sm font-semibold">Split every single page</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  Generate {pageCount} separate 1-page PDF files
                </div>
              </button>
            </div>

            {splitMode === 'ranges' && (
              <div className="space-y-2 pt-1">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Page ranges (comma separated)
                </label>
                <input
                  type="text"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                  placeholder="e.g. 1-3, 5, 7-10"
                  className="tt-ws-input w-full px-3.5 py-2.5 text-sm font-mono tabular-nums"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Valid page range: 1 to {pageCount}. Each section generates a separate PDF.
                </p>
              </div>
            )}
          </div>

          {/* Results list */}
          {results.length > 0 && (
            <div className="tt-ws-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2 tabular-nums">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Split complete · {results.length} {results.length === 1 ? 'file' : 'files'} generated</span>
                </h4>
                {zipBlob && (
                  <button
                    onClick={downloadZip}
                    className="tt-ws-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Download all (ZIP)</span>
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-[#1F2A3E] max-h-60 overflow-y-auto">
                {results.map((item, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between text-xs gap-3">
                    <span className="font-medium text-slate-700 dark:text-slate-300 truncate">{item.name}</span>
                    <button
                      onClick={() => downloadSingle(item)}
                      className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold hover:underline shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Button */}
          {results.length === 0 && (
            <div className="tt-ws-card p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="font-semibold text-base text-slate-900 dark:text-white">
                  Ready to split
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Processes locally inside your browser with full vector fidelity.
                </p>
              </div>

              <button
                onClick={handleSplit}
                disabled={processing}
                className="tt-ws-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 font-semibold text-sm cursor-pointer"
              >
                {processing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Splitting...</span>
                  </>
                ) : (
                  <>
                    <Split className="w-4 h-4" />
                    <span>Split PDF now</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
