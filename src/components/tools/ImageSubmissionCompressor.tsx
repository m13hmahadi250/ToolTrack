import React, { useState } from 'react';
import {
  Minimize2,
  GraduationCap,
  Download,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  FileCheck
} from 'lucide-react';
import { FileUploader } from '../common/FileUploader';
import { inspectImage, ImageDetails } from '../../lib/imageUtils';
import { compressImage } from '../../lib/compressionEngine';
import { useToolTrack } from '../../context/ToolTrackContext';

export const ImageSubmissionCompressor: React.FC = () => {
  const { addJob, updateJob, addRecentActivity } = useToolTrack();

  const [file, setFile] = useState<File | null>(null);
  const [details, setDetails] = useState<ImageDetails | null>(null);
  const [targetKb, setTargetKb] = useState<number>(200);
  const [customKb, setCustomKb] = useState<string>('');

  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{
    originalSize: number;
    outputSize: number;
    savedPercent: number;
    blob: Blob;
    width: number;
    height: number;
    name: string;
    targetKbUsed: number;
  } | null>(null);

  const processingVersionRef = React.useRef(0);

  const handleFileSelect = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setFile(selected);
    setResult(null);

    const info = await inspectImage(selected);
    setDetails(info);
  };

  const handleCompressWithVersion = async (targetVersion: number) => {
    if (!file) return;
    if (processingVersionRef.current !== targetVersion) return;

    setProcessing(true);

    const finalTargetKb = customKb ? Number(customKb) : targetKb;

    const jobId = addJob({
      fileName: file.name,
      fileSize: file.size,
      toolId: 'image-submission-compressor',
      toolName: 'Submission Image Compressor',
      status: 'processing',
      progress: 0.2,
    });

    try {
      const compResult = await compressImage(file, {
        format: 'auto',
        targetSizeKb: finalTargetKb,
        quality: 0.85,
        debugMode: true,
      });

      if (processingVersionRef.current !== targetVersion) return;

      const ext = compResult.outputFormat.includes('png')
        ? 'png'
        : compResult.outputFormat.includes('webp')
          ? 'webp'
          : 'jpg';
      const outName = `${file.name.replace(/\.[^/.]+$/, '')}-target${finalTargetKb}kb.${ext}`;

      const originalSize = compResult.originalSizeBytes;
      const outputSize = compResult.outputSizeBytes;
      const savedPercent = compResult.savedPercent;

      setResult({
        originalSize,
        outputSize,
        savedPercent,
        blob: compResult.blob,
        width: compResult.outputWidth,
        height: compResult.outputHeight,
        name: outName,
        targetKbUsed: finalTargetKb,
      });

      updateJob(jobId, {
        status: 'completed',
        progress: 1.0,
        outputBlob: compResult.blob,
        outputFileName: outName,
        outputSize,
      });

      addRecentActivity(
        'image-submission-compressor',
        'Submission Image Compressor',
        file.name,
        'completed'
      );
    } catch (err: unknown) {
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

  // AUTOMATIC REPROCESS ON TARGET KB CHANGE (FROM ORIGINAL FILE)
  React.useEffect(() => {
    if (!file) return;

    // Immediately clear previous result to prevent showing stale file size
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
  }, [file, targetKb, customKb]);

  const downloadImage = () => {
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
            Image Size for Online Submission
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Meet strict online upload limits (100 KB, 200 KB, 500 KB, 1 MB) for admissions, exams, visa forms, and student IDs without losing clarity.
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
            Select another image
          </button>
        )}
      </div>

      {!file ? (
        <div className="max-w-2xl mx-auto">
          <FileUploader
            acceptedFormats={['.png', '.jpg', '.jpeg', '.webp']}
            multiple={false}
            maxFiles={1}
            onFilesSelected={handleFileSelect}
            title="Upload photo for online portal compression"
            description="Passport photos, signature scans, student IDs, or assignment images."
          />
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
                  Original: {(file.size / 1024).toFixed(1)} KB ({details?.width} × {details?.height} px)
                </span>
              </div>
            </div>

            {/* Target KB Presets */}
            <div className="space-y-3">
              <label className="font-medium text-xs text-slate-700 dark:text-slate-300 block">
                Target maximum size
              </label>

              <div className="grid grid-cols-4 gap-2 text-xs font-semibold tabular-nums">
                {[100, 200, 500, 1000].map((kb) => (
                  <button
                    key={kb}
                    onClick={() => {
                      setTargetKb(kb);
                      setCustomKb('');
                    }}
                    className={`py-2.5 rounded-xl border text-center transition cursor-pointer ${
                      targetKb === kb && !customKb
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-[#1F2A3E] bg-white dark:bg-[#0B101B] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#141B2D]'
                    }`}
                  >
                    {kb >= 1000 ? `${kb / 1000} MB` : `${kb} KB`}
                  </button>
                ))}
              </div>

              <div className="pt-1 flex items-center gap-2.5 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Custom target (KB)</span>
                <input
                  type="number"
                  placeholder="e.g. 150"
                  value={customKb}
                  onChange={(e) => setCustomKb(e.target.value)}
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
              <span>Compress image to target size</span>
            </button>

            {processing && (
              <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center gap-2.5 text-blue-700 dark:text-blue-300 animate-in fade-in duration-200">
                <div className="w-4 h-4 border-2 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                <span className="font-medium text-xs">Optimizing image to target size...</span>
              </div>
            )}

            {/* Results */}
            {result && !processing && (() => {
              const targetMet = result.outputSize <= result.targetKbUsed * 1024;
              return (
                <div
                  className={`p-5 rounded-xl border space-y-4 animate-in fade-in ${
                    targetMet
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200/90 dark:border-emerald-800/70'
                      : 'bg-amber-50/70 dark:bg-amber-950/35 border-amber-300/80 dark:border-amber-800/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2
                        className={`w-5 h-5 shrink-0 ${
                          targetMet ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                      <div>
                        <span
                          className={`font-semibold text-sm block ${
                            targetMet
                              ? 'text-emerald-900 dark:text-emerald-200'
                              : 'text-amber-900 dark:text-amber-200'
                          }`}
                        >
                          {targetMet
                            ? 'Target met successfully'
                            : 'Target size not reached'}
                        </span>
                        <span
                          className={`text-xs font-mono tabular-nums ${
                            targetMet
                              ? 'text-emerald-700 dark:text-emerald-300'
                              : 'text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {targetMet
                            ? `Within ≤ ${result.targetKbUsed} KB · ${result.width}×${result.height}px`
                            : `Closest result: ${(result.outputSize / 1024).toFixed(1)} KB vs ${result.targetKbUsed} KB · ${result.width}×${result.height}px`}
                        </span>
                      </div>
                    </div>
                    {result.savedPercent > 0 && (
                      <span
                        className={`font-mono font-semibold text-xs tabular-nums ${
                          targetMet
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        −{result.savedPercent}%
                      </span>
                    )}
                  </div>

                  {!targetMet && (
                    <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                      This image could not be compressed under {result.targetKbUsed} KB without severe quality loss. Try increasing the limit slightly or resizing the image dimensions first.
                    </p>
                  )}

                  <div className={`flex items-center justify-between font-mono text-xs tabular-nums pt-2 border-t ${targetMet ? 'border-emerald-200/70 dark:border-emerald-800/60' : 'border-amber-200/70 dark:border-amber-800/60'}`}>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block text-[11px] font-sans">Original</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {(result.originalSize / 1024).toFixed(1)} KB
                      </span>
                    </div>
                    <ArrowRight
                      className={`w-4 h-4 ${
                        targetMet ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                      }`}
                    />
                    <div className="text-right">
                      <span
                        className={`block text-[11px] font-sans font-medium ${
                          targetMet ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        Compressed result
                      </span>
                      <span
                        className={`font-semibold ${
                          targetMet
                            ? 'text-emerald-800 dark:text-emerald-200'
                            : 'text-amber-800 dark:text-amber-200'
                        }`}
                      >
                        {(result.outputSize / 1024).toFixed(1)} KB
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={downloadImage}
                    className={`w-full py-2.5 px-4 rounded-xl text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition ${
                      targetMet
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-amber-600 hover:bg-amber-700'
                    }`}
                  >
                    <Download className="w-4 h-4" />
                    <span>{targetMet ? 'Download submission image' : 'Download best result'}</span>
                  </button>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
