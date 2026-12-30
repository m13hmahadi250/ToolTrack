import React, { useState, useRef, useEffect } from 'react';
import {
  Crop,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  Download,
  Lock,
  Unlock,
  Move,
  CheckCircle2,
  Sliders,
  Maximize2,
  Sparkles,
  Zap,
  Printer,
  Check,
  RefreshCw,
  Palette
} from 'lucide-react';
import { FileUploader } from '../common/FileUploader';
import { cropAndTransformImage, inspectImage, ImageDetails, SupportedImageFormat } from '../../lib/imageUtils';
import { useToolTrack } from '../../context/ToolTrackContext';

export const ImageCropResizeTool: React.FC = () => {
  const { addJob, updateJob, addRecentActivity } = useToolTrack();

  const [file, setFile] = useState<File | null>(null);
  const [details, setDetails] = useState<ImageDetails | null>(null);

  // Active sub-mode
  const [activeMode, setActiveMode] = useState<'resize' | 'crop' | 'transform'>('resize');

  // Resize Settings
  const [aspectLocked, setAspectLocked] = useState(true);
  const [targetWidth, setTargetWidth] = useState<number>(0);
  const [targetHeight, setTargetHeight] = useState<number>(0);
  const [scalePercent, setScalePercent] = useState<number>(100);
  const [dpi, setDpi] = useState<number>(300);

  // Crop Preset & Coordinates
  const [cropPreset, setCropPreset] = useState<string>('free');
  const [cropBox, setCropBox] = useState<{ x: number; y: number; width: number; height: number }>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });

  // Transformations
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [sharpen, setSharpen] = useState<'none' | 'mild' | 'medium' | 'strong'>('none');

  // Export Settings
  const [exportFormat, setExportFormat] = useState<SupportedImageFormat>('image/png');
  const [exportQuality, setExportQuality] = useState(0.92);
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');

  // Result & Preview State
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [outputSize, setOutputSize] = useState<number | null>(null);
  const [actualDimensions, setActualDimensions] = useState<{ width: number; height: number } | null>(null);
  const [processing, setProcessing] = useState(false);

  const processingVersionRef = useRef(0);

  const handleFileSelect = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setFile(selected);
    setOutputBlob(null);
    setOutputSize(null);
    setActualDimensions(null);

    const info = await inspectImage(selected);
    setDetails(info);
    setTargetWidth(info.width);
    setTargetHeight(info.height);
    setScalePercent(100);
    setRotation(0);
    setFlipH(false);
    setFlipV(false);
    setCropPreset('free');
    setCropBox({ x: 0, y: 0, width: info.width, height: info.height });

    // Detect format default
    if (info.format.includes('png')) setExportFormat('image/png');
    else if (info.format.includes('webp')) setExportFormat('image/webp');
    else setExportFormat('image/jpeg');
  };

  const handleWidthChange = (val: number) => {
    setTargetWidth(val);
    if (aspectLocked && details && details.aspectRatioValue > 0) {
      setTargetHeight(Math.max(1, Math.round(val / details.aspectRatioValue)));
    }
  };

  const handleHeightChange = (val: number) => {
    setTargetHeight(val);
    if (aspectLocked && details && details.aspectRatioValue > 0) {
      setTargetWidth(Math.max(1, Math.round(val * details.aspectRatioValue)));
    }
  };

  const handlePercentPreset = (pct: number) => {
    if (!details) return;
    setScalePercent(pct);
    const w = Math.max(1, Math.round((details.width * pct) / 100));
    const h = Math.max(1, Math.round((details.height * pct) / 100));
    setTargetWidth(w);
    setTargetHeight(h);
  };

  const handleDimensionPreset = (w: number, h?: number) => {
    if (!details) return;
    if (h) {
      setTargetWidth(w);
      setTargetHeight(h);
    } else {
      setTargetWidth(w);
      if (aspectLocked) {
        setTargetHeight(Math.max(1, Math.round(w / details.aspectRatioValue)));
      }
    }
  };

  const applyCropPreset = (preset: string) => {
    if (!details) return;
    setCropPreset(preset);

    let targetRatio = details.aspectRatioValue;
    if (preset === '1:1') targetRatio = 1;
    else if (preset === '4:3') targetRatio = 4 / 3;
    else if (preset === '16:9') targetRatio = 16 / 9;
    else if (preset === '3:4') targetRatio = 3 / 4;
    else if (preset === '9:16') targetRatio = 9 / 16;
    else if (preset === '3:2') targetRatio = 3 / 2;
    else if (preset === '2:3') targetRatio = 2 / 3;
    else if (preset === 'a4') targetRatio = 1 / 1.4142;
    else if (preset === 'youtube-thumb') targetRatio = 16 / 9;
    else if (preset === 'ig-story') targetRatio = 9 / 16;
    else if (preset === 'fb-cover') targetRatio = 820 / 312;

    if (preset !== 'free') {
      const origW = details.width;
      const origH = details.height;
      let newW = origW;
      let newH = Math.round(origW / targetRatio);

      if (newH > origH) {
        newH = origH;
        newW = Math.round(origH * targetRatio);
      }

      const x = Math.round((origW - newW) / 2);
      const y = Math.round((origH - newH) / 2);

      setCropBox({ x, y, width: newW, height: newH });
      setTargetWidth(newW);
      setTargetHeight(newH);
    } else {
      setCropBox({ x: 0, y: 0, width: details.width, height: details.height });
      setTargetWidth(details.width);
      setTargetHeight(details.height);
    }
  };

  // Reprocess from original file whenever any parameter changes
  useEffect(() => {
    if (!file || targetWidth <= 0 || targetHeight <= 0) return;

    setProcessing(true);
    processingVersionRef.current += 1;
    const currentVersion = processingVersionRef.current;

    const timer = setTimeout(async () => {
      try {
        const { blob, width, height } = await cropAndTransformImage(file, {
          cropArea: cropBox.width > 0 ? cropBox : undefined,
          targetWidth,
          targetHeight,
          rotation,
          flipH,
          flipV,
          sharpen,
          dpi,
          format: exportFormat,
          quality: exportQuality,
          backgroundColor,
        });

        if (processingVersionRef.current === currentVersion) {
          const newUrl = URL.createObjectURL(blob);
          setPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return newUrl;
          });
          setOutputBlob(blob);
          setOutputSize(blob.size);
          setActualDimensions({ width, height });
          setProcessing(false);
        }
      } catch (err) {
        console.error(err);
        if (processingVersionRef.current === currentVersion) {
          setProcessing(false);
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [
    file,
    targetWidth,
    targetHeight,
    cropBox,
    rotation,
    flipH,
    flipV,
    sharpen,
    dpi,
    exportFormat,
    exportQuality,
    backgroundColor,
  ]);

  const handleDownload = () => {
    if (!file || !outputBlob) return;

    let ext = 'png';
    if (exportFormat === 'image/jpeg') ext = 'jpg';
    if (exportFormat === 'image/webp') ext = 'webp';
    if (exportFormat === 'image/bmp') ext = 'bmp';

    const width = actualDimensions?.width || targetWidth;
    const height = actualDimensions?.height || targetHeight;
    const fileName = `${file.name.replace(/\.[^/.]+$/, '')}-${width}x${height}.${ext}`;

    const url = URL.createObjectURL(outputBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    addRecentActivity('image-cropper', 'Crop & Resize Image', file.name, 'completed');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-[#1F2A3E]">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Image Crop & Resize Studio
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            Resize by exact pixels, percentage, or social presets with locked aspect ratio. Crop, rotate, flip, sharpen, and export to PNG, JPEG, or WebP.
          </p>
        </div>

        {file && (
          <button
            onClick={() => {
              setFile(null);
              setPreviewUrl((prev) => {
                if (prev) URL.revokeObjectURL(prev);
                return null;
              });
              setOutputBlob(null);
            }}
            className="tt-ws-btn-secondary self-start sm:self-auto px-4 py-2 text-xs font-medium cursor-pointer"
          >
            Change image
          </button>
        )}
      </div>

      {!file ? (
        <FileUploader
          acceptedFormats={['.png', '.jpg', '.jpeg', '.webp', '.bmp']}
          maxFiles={1}
          onFilesSelected={handleFileSelect}
          title="Drop image here to crop & resize"
          description="Supports PNG, JPG, JPEG, WebP, BMP"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Dominant Left Live Preview Stage */}
          <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-[84px]">
            <div className="tt-ws-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span className="font-semibold text-slate-900 dark:text-white">Live preview</span>
                  <span>·</span>
                  <span>
                    {actualDimensions ? `${actualDimensions.width} × ${actualDimensions.height}` : `${targetWidth} × ${targetHeight}`} px
                  </span>
                </div>
                {processing && (
                  <span className="text-xs text-blue-600 dark:text-blue-400 flex items-center gap-1.5 font-medium">
                    <span className="w-3.5 h-3.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    Updating...
                  </span>
                )}
              </div>

              {/* Opaque Preview Canvas with checkerboard for alpha */}
              <div className="tt-ws-preview tt-checkerboard w-full min-h-[340px] sm:min-h-[420px] max-h-[540px] flex items-center justify-center p-4 relative overflow-hidden">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Processed Preview"
                    className="max-w-full max-h-[480px] object-contain rounded-lg shadow-lg transition-all duration-200"
                  />
                ) : (
                  <div className="text-center text-slate-400 text-xs">Rendering preview...</div>
                )}
              </div>

              {/* Clean Stats Row */}
              <div className="grid grid-cols-2 gap-4 px-4 py-3 tt-ws-subpanel text-xs tabular-nums">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Original</span>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {details?.width} × {details?.height} px
                    {details ? ` · ${(details.sizeBytes / 1024).toFixed(1)} KB` : ''}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Output</span>
                  <p className="font-semibold text-blue-600 dark:text-blue-400">
                    {actualDimensions ? `${actualDimensions.width} × ${actualDimensions.height} px` : `${targetWidth} × ${targetHeight} px`}
                    {outputSize ? ` · ${(outputSize / 1024).toFixed(1)} KB` : ''}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Contextual Controls Inspector */}
          <div className="lg:col-span-5 tt-ws-card p-5 space-y-5">
            {/* Sub-mode Segmented Navigation */}
            <div className="flex p-1 bg-slate-100 dark:bg-[#080B14] border border-slate-200/80 dark:border-[#1F2A3E] rounded-xl">
              {[
                { id: 'resize', label: 'Resize' },
                { id: 'crop', label: 'Crop' },
                { id: 'transform', label: 'Transform' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveMode(tab.id as typeof activeMode)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-lg transition cursor-pointer ${
                    activeMode === tab.id
                      ? 'bg-white dark:bg-[#171E2E] text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Mode 1: Resize & Scaling */}
            {activeMode === 'resize' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Target dimensions
                  </span>
                  <button
                    onClick={() => setAspectLocked(!aspectLocked)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                      aspectLocked
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400'
                        : 'bg-slate-100 dark:bg-[#171E2E] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {aspectLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    <span>{aspectLocked ? 'Ratio locked' : 'Unlocked'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Width (px)</label>
                    <input
                      type="number"
                      value={targetWidth || ''}
                      onChange={(e) => handleWidthChange(parseInt(e.target.value) || 0)}
                      className="tt-ws-input w-full px-3 py-2 text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Height (px)</label>
                    <input
                      type="number"
                      value={targetHeight || ''}
                      onChange={(e) => handleHeightChange(parseInt(e.target.value) || 0)}
                      className="tt-ws-input w-full px-3 py-2 text-sm font-semibold tabular-nums"
                    />
                  </div>
                </div>

                {/* Percentage Quick Scaling */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2 tabular-nums">
                    Percentage scale · {scalePercent}%
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[25, 50, 75, 100, 150].map((pct) => (
                      <button
                        key={pct}
                        onClick={() => handlePercentPreset(pct)}
                        className={`py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer tabular-nums ${
                          scalePercent === pct
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-50 dark:hover:bg-[#171E2E] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>

                {/* Standard Dimension Presets */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                    Quick presets
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5">
                    {[
                      { label: 'HD 720p', w: 1280, h: 720 },
                      { label: 'FHD 1080p', w: 1920, h: 1080 },
                      { label: '2K 1440p', w: 2560, h: 1440 },
                      { label: '4K UHD', w: 3840, h: 2160 },
                      { label: 'Avatar 500px', w: 500, h: 500 },
                      { label: 'Thumb 640px', w: 640 },
                      { label: 'Web 1080px', w: 1080 },
                      { label: 'Print 2048px', w: 2048 },
                    ].map((p, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleDimensionPreset(p.w, p.h)}
                        className="py-1.5 px-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-50 dark:hover:bg-[#171E2E] text-slate-700 dark:text-slate-300 truncate text-center cursor-pointer transition"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Mode 2: Crop & Presets */}
            {activeMode === 'crop' && (
              <div className="space-y-4">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Aspect ratio presets
                </span>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'free', label: 'Free' },
                    { id: '1:1', label: '1:1' },
                    { id: '16:9', label: '16:9' },
                    { id: '4:3', label: '4:3' },
                    { id: '3:2', label: '3:2' },
                    { id: '9:16', label: '9:16' },
                    { id: '3:4', label: '3:4' },
                    { id: 'a4', label: 'A4' },
                    { id: 'youtube-thumb', label: 'YouTube' },
                  ].map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => applyCropPreset(preset.id)}
                      className={`py-2 px-2.5 text-xs font-semibold rounded-xl border text-center transition cursor-pointer ${
                        cropPreset === preset.id
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-50 dark:hover:bg-[#171E2E] text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="tt-ws-subpanel p-3 text-xs text-slate-600 dark:text-slate-400 flex justify-between tabular-nums">
                  <span>Crop box</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {cropBox.width} × {cropBox.height} px · ({cropBox.x}, {cropBox.y})
                  </span>
                </div>
              </div>
            )}

            {/* Mode 3: Transform & Filters */}
            {activeMode === 'transform' && (
              <div className="space-y-4">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Orientation
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="py-2.5 rounded-xl border border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-50 dark:hover:bg-[#171E2E] flex items-center justify-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer transition"
                  >
                    <RotateCw className="w-4 h-4 text-blue-500" />
                    <span>Rotate 90°</span>
                  </button>

                  <button
                    onClick={() => setRotation((r) => (r + 180) % 360)}
                    className="py-2.5 rounded-xl border border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-50 dark:hover:bg-[#171E2E] flex items-center justify-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer transition"
                  >
                    <RefreshCw className="w-4 h-4 text-blue-500" />
                    <span>Rotate 180°</span>
                  </button>

                  <button
                    onClick={() => setFlipH(!flipH)}
                    className={`py-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-medium transition cursor-pointer ${
                      flipH
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-600 dark:text-blue-400'
                        : 'border-slate-200 dark:border-[#1F2A3E] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#171E2E]'
                    }`}
                  >
                    <FlipHorizontal className="w-4 h-4" />
                    <span>Flip H</span>
                  </button>

                  <button
                    onClick={() => setFlipV(!flipV)}
                    className={`py-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-medium transition cursor-pointer ${
                      flipV
                        ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-500 text-blue-600 dark:text-blue-400'
                        : 'border-slate-200 dark:border-[#1F2A3E] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#171E2E]'
                    }`}
                  >
                    <FlipVertical className="w-4 h-4" />
                    <span>Flip V</span>
                  </button>
                </div>

                {/* Sharpening */}
                <div className="pt-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                    Sharpening
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['none', 'mild', 'medium', 'strong'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        onClick={() => setSharpen(lvl)}
                        className={`py-1.5 text-xs font-semibold rounded-lg border capitalize transition cursor-pointer ${
                          sharpen === lvl
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-50 dark:hover:bg-[#171E2E] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* DPI Setting */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                    Print DPI metadata
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[72, 96, 150, 300].map((d) => (
                      <button
                        key={d}
                        onClick={() => setDpi(d)}
                        className={`py-1.5 text-xs font-semibold rounded-lg border transition cursor-pointer tabular-nums ${
                          dpi === d
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-50 dark:hover:bg-[#171E2E] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Export Format & Quality */}
            <div className="pt-4 border-t border-slate-100 dark:border-[#1F2A3E] space-y-3.5">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Export format
              </span>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'image/png', label: 'PNG' },
                  { id: 'image/jpeg', label: 'JPEG' },
                  { id: 'image/webp', label: 'WebP' },
                ].map((fmt) => (
                  <button
                    key={fmt.id}
                    onClick={() => setExportFormat(fmt.id as SupportedImageFormat)}
                    className={`py-2 px-3 text-xs font-semibold rounded-xl border text-center transition cursor-pointer ${
                      exportFormat === fmt.id
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-50 dark:hover:bg-[#171E2E] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>

              {exportFormat !== 'image/png' && (
                <div>
                  <div className="flex justify-between text-xs mb-1.5 tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">Quality</span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">
                      {Math.round(exportQuality * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="1.0"
                    step="0.05"
                    value={exportQuality}
                    onChange={(e) => setExportQuality(parseFloat(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>
              )}

              {exportFormat === 'image/jpeg' && details?.hasTransparency && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 space-y-2 text-xs">
                  <p className="text-amber-800 dark:text-amber-300 font-medium">
                    Select matte color for transparent areas:
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={backgroundColor}
                      onChange={(e) => setBackgroundColor(e.target.value)}
                      className="w-8 h-8 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                    />
                    <span className="text-slate-600 dark:text-slate-400 font-mono">{backgroundColor}</span>
                  </div>
                </div>
              )}

              <button
                onClick={handleDownload}
                disabled={processing || !outputBlob}
                className="tt-ws-btn-primary w-full py-3 font-semibold flex items-center justify-center gap-2 cursor-pointer text-sm mt-1"
              >
                <Download className="w-4 h-4" />
                <span>Download processed image</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
