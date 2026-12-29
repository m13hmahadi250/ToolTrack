import React, { useState, useRef, useEffect } from 'react';
import {
  Pipette,
  Copy,
  Check,
  Palette,
  Sparkles,
  Layers,
  ZoomIn
} from 'lucide-react';
import { FileUploader } from '../common/FileUploader';
import { inspectImage, ImageDetails } from '../../lib/imageUtils';

export const ColorPickerTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [details, setDetails] = useState<ImageDetails | null>(null);

  const [currentColor, setCurrentColor] = useState<{
    hex: string;
    rgb: string;
    hsl: string;
    r: number;
    g: number;
    b: number;
  }>({
    hex: '#4F46E5',
    rgb: 'rgb(79, 70, 229)',
    hsl: 'hsl(243, 75%, 59%)',
    r: 79,
    g: 70,
    b: 229,
  });

  const [pickedHistory, setPickedHistory] = useState<string[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Loupe magnifier state
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [isHovering, setIsHovering] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loupeCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const handleFileSelect = async (files: File[]) => {
    if (files.length === 0) return;
    const selected = files[0];
    setFile(selected);
    const info = await inspectImage(selected);
    setDetails(info);

    const img = new Image();
    const objUrl = URL.createObjectURL(selected);
    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) ctx.drawImage(img, 0, 0);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
    };
    img.src = objUrl;
  };

  const rgbToHsl = (r: number, g: number, b: number) => {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }

    return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
  };

  const sampleColorAt = (e: React.MouseEvent<HTMLCanvasElement>, saveToHistory = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const px = Math.floor((e.clientX - rect.left) * scaleX);
    const py = Math.floor((e.clientY - rect.top) * scaleY);

    if (px < 0 || px >= canvas.width || py < 0 || py >= canvas.height) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const pixel = ctx.getImageData(px, py, 1, 1).data;
    const r = pixel[0];
    const g = pixel[1];
    const b = pixel[2];

    const hex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
    const rgb = `rgb(${r}, ${g}, ${b})`;
    const hsl = rgbToHsl(r, g, b);

    setCurrentColor({ hex, rgb, hsl, r, g, b });

    if (saveToHistory) {
      setPickedHistory((prev) => [hex, ...prev.filter((c) => c !== hex).slice(0, 11)]);
    }

    // Update 5x Loupe Magnifier
    const loupe = loupeCanvasRef.current;
    if (loupe) {
      loupe.width = 120;
      loupe.height = 120;
      const lCtx = loupe.getContext('2d');
      if (lCtx) {
        lCtx.imageSmoothingEnabled = false;
        lCtx.clearRect(0, 0, 120, 120);

        // Draw 15x15 pixel region scaled up
        const sampleSize = 15;
        lCtx.drawImage(
          canvas,
          px - Math.floor(sampleSize / 2),
          py - Math.floor(sampleSize / 2),
          sampleSize,
          sampleSize,
          0,
          0,
          120,
          120
        );

        // Center reticle
        lCtx.strokeStyle = '#ffffff';
        lCtx.lineWidth = 2;
        lCtx.strokeRect(56, 56, 8, 8);
        lCtx.strokeStyle = '#000000';
        lCtx.lineWidth = 1;
        lCtx.strokeRect(55, 55, 10, 10);
      }
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-[#1F2A3E]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Image Color Picker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Sample exact pixel colors with a live 5x pixel loupe. Click any swatch or value to copy HEX, RGB, or HSL codes.
          </p>
        </div>

        {file && (
          <button
            onClick={() => {
              setFile(null);
              setPickedHistory([]);
            }}
            className="tt-ws-btn-secondary self-start sm:self-auto px-3.5 py-2 text-xs"
          >
            Change image
          </button>
        )}
      </div>

      {!file ? (
        <div className="max-w-2xl mx-auto">
          <FileUploader
            acceptedFormats={['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.svg']}
            multiple={false}
            maxFiles={1}
            onFilesSelected={handleFileSelect}
            title="Upload photo to pick colors"
            description="Hover and click any pixel to sample its color code."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Interactive Image Viewport */}
          <div className="lg:col-span-8 space-y-3">
            <div className="tt-ws-card px-4 py-3 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <Pipette className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Move cursor to sample, click to save swatch</span>
              </span>
              {details && (
                <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {details.width} × {details.height} px
                </span>
              )}
            </div>

            <div className="tt-ws-preview tt-checkerboard relative min-h-[440px] max-h-[640px] overflow-auto flex items-center justify-center p-4">
              <canvas
                ref={canvasRef}
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                onMouseMove={(e) => {
                  setCursorPos({ x: e.clientX, y: e.clientY });
                  sampleColorAt(e, false);
                }}
                onClick={(e) => sampleColorAt(e, true)}
                className="max-w-full h-auto block cursor-crosshair rounded-lg shadow-lg"
              />
            </div>
          </div>

          {/* Right: Color Inspector & Palette */}
          <div className="lg:col-span-4 lg:sticky lg:top-[84px] space-y-4">
            {/* Color Swatch Card */}
            <div className="tt-ws-card p-5 space-y-4">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-14 h-14 rounded-xl shadow-xs border border-slate-200 dark:border-[#1F2A3E] shrink-0"
                  style={{ backgroundColor: currentColor.hex }}
                />
                <div className="min-w-0">
                  <h3 className="text-xl font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                    {currentColor.hex}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Active sample</p>
                </div>
              </div>

              {/* 5x Magnifier Loupe */}
              <div className="tt-ws-subpanel flex items-center gap-3 p-3">
                <canvas
                  ref={loupeCanvasRef}
                  className="w-20 h-20 rounded-lg border border-slate-300 dark:border-[#2A3852] block shrink-0 bg-slate-950"
                />
                <div className="text-xs space-y-1">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <ZoomIn className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>5x pixel loupe</span>
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Zoomed pixel grid around the pointer for exact sampling.
                  </p>
                </div>
              </div>

              {/* Format copy list */}
              <div className="space-y-2 text-xs">
                {[
                  { key: 'hex', label: 'HEX', val: currentColor.hex },
                  { key: 'rgb', label: 'RGB', val: currentColor.rgb },
                  { key: 'hsl', label: 'HSL', val: currentColor.hsl },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => copyToClipboard(item.val, item.key)}
                    className="tt-ws-subpanel w-full px-3.5 py-2.5 flex items-center justify-between text-left group hover:border-blue-500 dark:hover:border-blue-500 cursor-pointer transition"
                  >
                    <div>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">{item.label}</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-white text-sm tabular-nums">
                        {item.val}
                      </span>
                    </div>
                    <span className="p-1.5 rounded-lg text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                      {copiedKey === item.key ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Dominant Image Palette */}
            {details && details.dominantColors.length > 0 && (
              <div className="tt-ws-card p-5 space-y-3">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Palette className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Dominant colors</span>
                </h3>
                <div className="grid grid-cols-6 gap-2">
                  {details.dominantColors.map((color, i) => (
                    <button
                      key={i}
                      onClick={() => copyToClipboard(color, `dom-${i}`)}
                      className="h-9 rounded-lg border border-slate-200 dark:border-[#1F2A3E] hover:scale-105 transition cursor-pointer"
                      style={{ backgroundColor: color }}
                      title={`Click to copy ${color}`}
                    >
                      <span className="sr-only">{color}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Clicked History */}
            {pickedHistory.length > 0 && (
              <div className="tt-ws-card p-5 space-y-3">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white tabular-nums">
                  Picked history ({pickedHistory.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {pickedHistory.map((col, idx) => (
                    <button
                      key={idx}
                      onClick={() => copyToClipboard(col, `hist-${idx}`)}
                      className="tt-ws-subpanel flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-medium hover:border-blue-500 cursor-pointer transition"
                    >
                      <span className="w-3 h-3 rounded-sm border border-black/15" style={{ backgroundColor: col }} />
                      <span>{col}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
