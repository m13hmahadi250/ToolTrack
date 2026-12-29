import React, { useState, useRef } from 'react';
import {
  Minimize2,
  GraduationCap,
  Download,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  ShieldCheck,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { compressPdfEngine } from '../../lib/pdfCompressionEngine';
import { FileUploader } from '../common/FileUploader';
import { useToolTrack } from '../../context/ToolTrackContext';
import { PdfProgressIndicator, PdfProgressDetails } from '../common/PdfProgressIndicator';

export const PdfSubmissionCompressor: React.FC = () => {
  const { addJob, updateJob, addRecentActivity } = useToolTrack();

  const [file, setFile] = useState<File | null>(null);
  const [targetLimitMb, setTargetLimitMb] = useState<number>(2);
  const [customKb, setCustomKb] = useState<string>('');

  const [processing, setProcessing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressStatus, setProgressStatus] = useState('');
  const [progressDetails, setProgressDetails] = useState<PdfProgressDetails | undefined>(undefined);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [result, setResult] = useState<{
    originalSize: number;
    outputSize: number;
    savedPercent: number;
    blob: Blob;
    name: string;
    targetKbUsed: number;
  } | null>(null);

  const processingVersionRef = React.useRef(0);

  const handleFileSelect = (files: File[]) => {
    if (files.length === 0) return;
    setFile(files[0]);
    setResult(null);
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    processingVersionRef.current += 1;
    setProcessing(false);
    setProgressPct(0);
    setProgressStatus('');
    setProgressDetails(undefined);
  };

  const handleCompressWithVersion = async (targetVersion: number) => {
    if (!file) return;
    if (processingVersionRef.current !== targetVersion) return;

    setProcessing(true);
    setProgressPct(8);
    setProgressStatus('Initializing compression pipeline...');
    setProgressDetails({ page: 0, totalPages: 1, phase: 'structure' });

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const targetSizeKb = customKb ? Number(customKb) : targetLimitMb * 1024;

    const jobId = addJob({
      fileName: file.name,
      fileSize: file.size,
      toolId: 'pdf-submission-compressor',
      toolName: 'Submission PDF Compressor',
      status: 'processing',
      progress: 0.1,
    });

    try {
      const buffer = await file.arrayBuffer();
      if (processingVersionRef.current !== targetVersion || abortController.signal.aborted) return;

      const engineResult = await compressPdfEngine(buffer, {
        preset: 'target',
        targetSizeKb,
        removeMetadata: true,
        flattenForms: true,
        signal: abortController.signal,
        onProgress: (prog, msg, details) => {
          if (processingVersionRef.current === targetVersion && !abortController.signal.aborted) {
            const currentPct = Math.round(prog * 100);
            setProgressPct(currentPct);
            if (msg) setProgressStatus(msg);
            if (details) setProgressDetails(details);
            updateJob(jobId, { progress: Math.min(0.1 + prog * 0.88, 0.98) });
          }
        },
      });

      if (processingVersionRef.current !== targetVersion || abortController.signal.aborted) return;

      setProgressPct(100);
      setProgressStatus('Compression complete!');

      const outBlob = new Blob([new Uint8Array(engineResult.pdfBytes)], { type: 'application/pdf' });
      const originalSize = engineResult.originalSizeBytes;
      const outputSize = engineResult.outputSizeBytes;
      const savedPercent = engineResult.savedPercent;

      const outName = `${file.name.replace(/\.pdf$/i, '')}-submission.pdf`;

      setResult({
        originalSize,
        outputSize,
        savedPercent,
        blob: outBlob,
        name: outName,
        targetKbUsed: targetSizeKb,
      });

      updateJob(jobId, {
        status: 'completed',
        progress: 1.0,
        outputBlob: outBlob,
        outputFileName: outName,
        outputSize,
      });

      addRecentActivity(
        'pdf-submission-compressor',
        'Submission PDF Compressor',
        file.name,
        'completed'
      );
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      console.error(err);
      if (processingVersionRef.current === targetVersion) {
        updateJob(jobId, { status: 'failed', errorMessage: String(err) });
      }
    } finally {
      if (processingVersionRef.current === targetVersion) {
        setProcessing(false);
      }
    }
  };

  const handleCompress = () => {
    processingVersionRef.current += 1;
    handleCompressWithVersion(processingVersionRef.current);
  };

  // AUTOMATIC REPROCESS ON TARGET LIMIT CHANGE (FROM ORIGINAL PDF)
  React.useEffect(() => {
    if (!file) return;

    // Immediately clear stale result
    setResult(null);
    setProcessing(true);

    processingVersionRef.current += 1;
    const currentVersion = processingVersionRef.current;

    const timer = setTimeout(() => {
      handleCompressWithVersion(currentVersion);
    }, 350);

    return () => {
      clearTimeout(timer);
    };
  }, [file, targetLimitMb, customKb]);

  const downloadFile = () => {
    if (!result) return;
    const url = URL.createObjectURL(result.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = result.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-[#1F2A3E]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            PDF Size Reducer for Student Submission
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Shrink heavy PDFs to fit strict 1 MB, 2 MB, or 5 MB university portal limits (Moodle, Canvas, Blackboard) while keeping text and formulas sharp.
          </p>
        </div>

        {file && (
          <button
            onClick={() => {
              setFile(null);
              setResult(null);
            }}
            className="tt-ws-btn-secondary self-start sm:self-auto px-3.5 py-2 text-xs"
          >
            Select another file
          </button>
        )}
      </div>

      {!file ? (
        <div className="max-w-2xl mx-auto space-y-5">
          <FileUploader
            acceptedFormats={['.pdf']}
            multiple={false}
            maxFiles={1}
            onFilesSelected={handleFileSelect}
            title="Upload PDF for submission optimization"
            description="Drag and drop your assignment, lab report, or thesis PDF."
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="tt-ws-card p-4 space-y-1">
              <span className="font-semibold text-blue-600 dark:text-blue-400 block tabular-nums">2 MB portal preset</span>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">Matches the most common university assignment upload cap.</p>
            </div>
            <div className="tt-ws-card p-4 space-y-1">
              <span className="font-semibold text-slate-900 dark:text-white block">Vector sharpness</span>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">Fonts and mathematical equations stay crisp and readable.</p>
            </div>
            <div className="tt-ws-card p-4 space-y-1">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 block">Processed locally</span>
              <p className="text-slate-500 dark:text-slate-400 leading-relaxed">Documents stay on your device with zero cloud uploads.</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-xl mx-auto space-y-5">
          <div className="tt-ws-card p-6 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200/80 dark:border-[#1F2A3E]">
              <div className="min-w-0">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                  {file.name}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  Current size: {(file.size / (1024 * 1024)).toFixed(2)} MB
                </span>
              </div>
            </div>

            {/* Portal Preset Selector */}
            <div className="space-y-3">
              <label className="font-medium text-xs text-slate-700 dark:text-slate-300 block">
                Target maximum portal limit
              </label>

              <div className="grid grid-cols-4 gap-2 text-xs font-semibold tabular-nums">
                {[1, 2, 5, 10].map((mb) => (
                  <button
                    key={mb}
                    onClick={() => {
                      setTargetLimitMb(mb);
                      setCustomKb('');
                    }}
                    className={`py-2.5 rounded-xl border text-center transition cursor-pointer ${
                      targetLimitMb === mb && !customKb
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-[#1F2A3E] bg-white dark:bg-[#0B101B] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#141B2D]'
                    }`}
                  >
                    {mb} MB
                  </button>
                ))}
              </div>

              <div className="pt-1 flex items-center gap-2.5 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Custom limit (KB)</span>
                <input
                  type="number"
                  placeholder="e.g. 500"
                  value={customKb}
                  onChange={(e) => {
                    setCustomKb(e.target.value);
                  }}
                  className="tt-ws-input w-28 px-3 py-1.5 font-mono tabular-nums"
                />
              </div>
            </div>

            <button
              onClick={handleCompress}
              disabled={processing}
              className="tt-ws-btn-primary w-full py-3 px-5 text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Minimize2 className="w-4 h-4" />
              <span>Compress for submission</span>
            </button>

            {processing && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <PdfProgressIndicator
                  fileName={file.name}
                  fileSize={(file.size / (1024 * 1024)).toFixed(2) + ' MB'}
                  progress={progressPct}
                  statusMessage={
                    progressStatus ||
                    `Optimizing document to meet submission target limit (≤ ${
                      customKb ? `${customKb} KB` : `${targetLimitMb} MB`
                    })...`
                  }
                  details={progressDetails}
                  onCancel={handleCancel}
                />
              </div>
            )}

            {/* Result Box */}
            {result && !processing && (
              <div className="p-5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/90 dark:border-emerald-800/70 space-y-4 animate-in fade-in">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <span className="font-semibold text-sm text-emerald-900 dark:text-emerald-200 block">
                        Optimized successfully
                      </span>
                      <span className="text-xs text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                        Target: ≤ {(result.targetKbUsed / 1024).toFixed(1)} MB ({result.targetKbUsed} KB)
                      </span>
                    </div>
                  </div>
                  {result.savedPercent > 0 && (
                    <span className="font-mono font-semibold text-xs text-emerald-700 dark:text-emerald-300 tabular-nums">
                      −{result.savedPercent}%
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between font-mono text-xs tabular-nums pt-2 border-t border-emerald-200/70 dark:border-emerald-800/60">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block text-[11px] font-sans">Original</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {(result.originalSize / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <div className="text-right">
                    <span className="text-emerald-700 dark:text-emerald-400 block text-[11px] font-sans font-medium">New output</span>
                    <span className="font-semibold text-emerald-800 dark:text-emerald-200">
                      {(result.outputSize / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                </div>

                <button
                  onClick={downloadFile}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download submission PDF</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
