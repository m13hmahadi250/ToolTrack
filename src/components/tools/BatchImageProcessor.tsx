import React, { useState } from 'react';
import {
  Layers,
  Archive,
  Download,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sliders,
  Move,
  Type,
  ShieldCheck
} from 'lucide-react';
import JSZip from 'jszip';
import { FileUploader } from '../common/FileUploader';
import { applyWatermarkToImage, inspectImage, SupportedImageFormat } from '../../lib/imageUtils';
import { compressImage, convertImage } from '../../lib/compressionEngine';
import { useToolTrack } from '../../context/ToolTrackContext';

interface BatchFileItem {
  id: string;
  file: File;
  status: 'waiting' | 'processing' | 'completed' | 'failed';
  originalSize: number;
  outputSize?: number;
  outputBlob?: Blob;
  outputName?: string;
  errorMessage?: string;
}

export const BatchImageProcessor: React.FC = () => {
  const { addJob, updateJob, addRecentActivity } = useToolTrack();

  const [items, setItems] = useState<BatchFileItem[]>([]);
  const [batchAction, setBatchAction] = useState<'compress' | 'resize' | 'convert' | 'watermark' | 'exif'>('compress');

  // Operation parameters
  const [quality, setQuality] = useState<number>(0.85);
  const [resizePercent, setResizePercent] = useState<number>(75);
  const [targetFormat, setTargetFormat] = useState<SupportedImageFormat>('image/webp');
  const [watermarkText, setWatermarkText] = useState('');

  const [processing, setProcessing] = useState(false);
  const [zipBlob, setZipBlob] = useState<Blob | null>(null);

  const processingVersionRef = React.useRef(0);
  const hasProcessedOnceRef = React.useRef(false);

  const handleFiles = (files: File[]) => {
    const list: BatchFileItem[] = files.map((f, i) => ({
      id: `${Date.now()}-${i}-${f.name}`,
      file: f,
      status: 'waiting',
      originalSize: f.size,
    }));
    setItems(list);
    setZipBlob(null);
    hasProcessedOnceRef.current = false;
  };

  const runBatchProcessingWithVersion = async (targetVersion: number) => {
    if (items.length === 0) return;
    if (processingVersionRef.current !== targetVersion) return;

    setProcessing(true);

    const totalSize = items.reduce((acc, it) => acc + it.file.size, 0);
    const jobId = addJob({
      fileName: `${items.length} Batch Images`,
      fileSize: totalSize,
      toolId: 'batch-image-processor',
      toolName: `Batch ${batchAction.toUpperCase()}`,
      status: 'processing',
      progress: 0.1,
    });

    const zip = new JSZip();
    const updated: BatchFileItem[] = items.map((it) => ({ ...it, status: 'waiting' }));
    setItems([...updated]);

    for (let i = 0; i < updated.length; i++) {
      if (processingVersionRef.current !== targetVersion) return;

      const item = updated[i];
      item.status = 'processing';
      setItems([...updated]);

      try {
        let outBlob: Blob;
        let ext = item.file.type.split('/')[1] || 'jpg';
        if (ext === 'jpeg') ext = 'jpg';

        if (batchAction === 'compress') {
          const res = await compressImage(item.file, {
            quality,
            format: 'auto',
            debugMode: true,
          });
          outBlob = res.blob;
          ext = res.outputFormat.includes('png')
            ? 'png'
            : res.outputFormat.includes('webp')
              ? 'webp'
              : 'jpg';
        } else if (batchAction === 'resize') {
          const details = await inspectImage(item.file);
          const targetW = Math.max(1, Math.round(details.width * (resizePercent / 100)));
          const targetH = Math.max(1, Math.round(details.height * (resizePercent / 100)));

          const res = await compressImage(item.file, {
            maxWidth: targetW,
            maxHeight: targetH,
            quality: 0.92,
            format: 'same',
            debugMode: true,
          });
          outBlob = res.blob;
        } else if (batchAction === 'convert') {
          ext = targetFormat.split('/')[1];
          if (ext === 'jpeg') ext = 'jpg';
          const res = await convertImage(item.file, {
            targetFormat: targetFormat as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/bmp',
            quality: 0.92,
          });
          outBlob = res.blob;
        } else if (batchAction === 'watermark') {
          outBlob = await applyWatermarkToImage(item.file, {
            type: 'text',
            text: watermarkText,
            position: 'tile',
            opacity: 0.45,
            rotation: -25,
            fontSize: 36,
          });
          ext = 'png';
        } else {
          // EXIF removal
          const res = await compressImage(item.file, {
            format: 'same',
            removeMetadata: true,
            quality: 0.95,
          });
          outBlob = res.blob;
        }

        if (processingVersionRef.current !== targetVersion) return;

        const outName = `${item.file.name.replace(/\.[^/.]+$/, '')}-${batchAction}.${ext}`;
        item.status = 'completed';
        item.outputBlob = outBlob;
        item.outputSize = outBlob.size;
        item.outputName = outName;

        zip.file(outName, outBlob);
      } catch (err) {
        console.error(err);
        item.status = 'failed';
        item.errorMessage = String(err);
      }

      if (processingVersionRef.current !== targetVersion) return;
      setItems([...updated]);
      updateJob(jobId, { progress: (i + 1) / updated.length });
    }

    try {
      const z = await zip.generateAsync({ type: 'blob' });
      if (processingVersionRef.current === targetVersion) {
        setZipBlob(z);

        updateJob(jobId, {
          status: 'completed',
          progress: 1.0,
          outputBlob: z,
          outputFileName: `batch-${batchAction}-images.zip`,
          outputSize: z.size,
        });

        addRecentActivity(
          'batch-image-processor',
          `Batch ${batchAction.toUpperCase()}`,
          `${items.length} images`,
          'completed'
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (processingVersionRef.current === targetVersion) {
        setProcessing(false);
      }
    }
  };

  const runBatchProcessing = () => {
    hasProcessedOnceRef.current = true;
    processingVersionRef.current += 1;
    runBatchProcessingWithVersion(processingVersionRef.current);
  };

  // AUTOMATIC REPROCESSING ON SETTINGS CHANGE (FROM ORIGINAL FILES)
  React.useEffect(() => {
    if (!hasProcessedOnceRef.current || items.length === 0) return;

    // Immediately invalidate old result so stale metrics are never shown
    setZipBlob(null);
    setProcessing(true);
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        status: 'waiting',
        outputBlob: undefined,
        outputSize: undefined,
        outputName: undefined,
      }))
    );

    processingVersionRef.current += 1;
    const currentVersion = processingVersionRef.current;

    const timer = setTimeout(() => {
      runBatchProcessingWithVersion(currentVersion);
    }, 450);

    return () => {
      clearTimeout(timer);
    };
  }, [batchAction, quality, resizePercent, targetFormat, watermarkText]);

  const downloadFile = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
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
            Batch Image Processor
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Compress, resize, convert, watermark, or strip EXIF metadata from dozens of images at once with single-click ZIP export.
          </p>
        </div>

        {items.length > 0 && (
          <button
            onClick={() => {
              setItems([]);
              setZipBlob(null);
            }}
            className="tt-ws-btn-secondary self-start sm:self-auto px-3.5 py-2 text-xs"
          >
            Clear queue
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="max-w-2xl mx-auto">
          <FileUploader
            acceptedFormats={['.png', '.jpg', '.jpeg', '.webp', '.bmp']}
            multiple={true}
            maxFiles={50}
            onFilesSelected={handleFiles}
            title="Upload multiple images for batch processing"
            description="Supports PNG, JPG, WEBP, and BMP. Batch convert, compress, or watermark."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Operations & Settings Sidebar */}
          <div className="lg:col-span-4 lg:sticky lg:top-[84px] space-y-4">
            <div className="tt-ws-card p-5 space-y-4 text-xs">
              <h3 className="font-semibold text-sm text-slate-900 dark:text-white">Batch operation</h3>

              <div className="space-y-1.5">
                {[
                  { id: 'compress', label: 'Compress', icon: Sliders, desc: 'Reduce file size with quality slider' },
                  { id: 'resize', label: 'Resize', icon: Move, desc: 'Scale dimensions by percentage' },
                  { id: 'convert', label: 'Convert format', icon: RefreshCw, desc: 'Switch to PNG, WEBP, or JPG' },
                  { id: 'watermark', label: 'Watermark', icon: Type, desc: 'Tile copyright text across all images' },
                  { id: 'exif', label: 'Strip EXIF metadata', icon: ShieldCheck, desc: 'Remove camera and GPS tracking data' },
                ].map((op) => {
                  const Icon = op.icon;
                  return (
                    <button
                      key={op.id}
                      onClick={() => setBatchAction(op.id as any)}
                      className={`w-full p-2.5 rounded-xl border text-left transition cursor-pointer flex items-start gap-2.5 ${
                        batchAction === op.id
                          ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200'
                          : 'border-slate-200 dark:border-[#1F2A3E] bg-white dark:bg-[#0B101B] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#141B2D]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                      <div>
                        <div className="font-semibold">{op.label}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{op.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Action-specific controls */}
              {batchAction === 'compress' && (
                <div className="pt-3 border-t border-slate-200/80 dark:border-[#1F2A3E] space-y-2">
                  <div className="flex items-center justify-between font-medium text-slate-700 dark:text-slate-300">
                    <span>Quality level</span>
                    <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="1.0"
                    step="0.05"
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              )}

              {batchAction === 'resize' && (
                <div className="pt-3 border-t border-slate-200/80 dark:border-[#1F2A3E] space-y-2">
                  <div className="flex items-center justify-between font-medium text-slate-700 dark:text-slate-300">
                    <span>Scale percentage</span>
                    <span className="font-mono tabular-nums">{resizePercent}%</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="150"
                    step="5"
                    value={resizePercent}
                    onChange={(e) => setResizePercent(Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              )}

              {batchAction === 'convert' && (
                <div className="pt-3 border-t border-slate-200/80 dark:border-[#1F2A3E] space-y-1.5">
                  <label className="font-medium text-slate-700 dark:text-slate-300 block">Target format</label>
                  <select
                    value={targetFormat}
                    onChange={(e) => setTargetFormat(e.target.value as any)}
                    className="tt-ws-input w-full px-3 py-2 text-xs font-medium"
                  >
                    <option value="image/webp">WEBP (compact modern web)</option>
                    <option value="image/png">PNG (lossless & alpha)</option>
                    <option value="image/jpeg">JPG (standard photo)</option>
                  </select>
                </div>
              )}

              {batchAction === 'watermark' && (
                <div className="pt-3 border-t border-slate-200/80 dark:border-[#1F2A3E] space-y-1.5">
                  <label className="font-medium text-slate-700 dark:text-slate-300 block">Watermark text</label>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    placeholder="e.g. COPYRIGHT, DRAFT"
                    className="tt-ws-input w-full px-3 py-2 text-xs"
                  />
                </div>
              )}

              <button
                onClick={runBatchProcessing}
                disabled={processing}
                className="tt-ws-btn-primary w-full py-3 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${processing ? 'animate-spin' : ''}`} />
                <span className="tabular-nums">Process {items.length} file{items.length === 1 ? '' : 's'}</span>
              </button>
            </div>
          </div>

          {/* Files Queue */}
          <div className="lg:col-span-8 space-y-4">
            <div className="tt-ws-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-[#1F2A3E]">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white tabular-nums">
                  Queue ({items.length} file{items.length === 1 ? '' : 's'})
                </h3>

                {zipBlob && (
                  <button
                    onClick={() => downloadFile(zipBlob, `batch-${batchAction}-results.zip`)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Download all (ZIP)</span>
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-200/70 dark:divide-[#1F2A3E] text-xs">
                {items.map((it) => (
                  <div key={it.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="font-medium text-slate-900 dark:text-white truncate">
                        {it.file.name}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        <span>{(it.originalSize / 1024).toFixed(1)} KB</span>
                        {it.outputSize && (
                          <>
                            <span>→</span>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              {(it.outputSize / 1024).toFixed(1)} KB
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {it.status === 'completed' && (
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium text-xs">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Done</span>
                          </span>
                          {it.outputBlob && it.outputName && (
                            <button
                              onClick={() => downloadFile(it.outputBlob!, it.outputName!)}
                              className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition cursor-pointer"
                              title="Download file"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}

                      {it.status === 'processing' && (
                        <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium text-xs">
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Processing</span>
                        </span>
                      )}

                      {it.status === 'failed' && (
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium text-xs">
                          <AlertCircle className="w-4 h-4" />
                          <span>Failed</span>
                        </span>
                      )}

                      {it.status === 'waiting' && (
                        <span className="text-slate-400 font-medium text-xs">Queued</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
