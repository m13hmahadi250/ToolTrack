import React from 'react';
import { Check, Crop, Eye, Layers, Move, Pipette, ShieldCheck, Stamp } from 'lucide-react';
import {
  DemoCursor,
  DemoStageShell,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  segmentProgress,
} from './DemoStageShell';

/* 21. Remove Background */
export const BgRemoverDemo: React.FC = () => (
  <DemoStageShell
    accentKey="image"
    stages={[
      { label: 'Upload photo', caption: 'Load a portrait, product, or object photo to isolate.' },
      { label: 'Scan subject', caption: 'A scanning beam traces edges and separates foreground.' },
      { label: 'Remove backdrop', caption: 'Original background dissolves into true alpha transparency.' },
      { label: 'Clean PNG', caption: 'Download a sharp transparent PNG ready for any design.' },
    ]}
  >
    {({ progress }) => {
      const scan = easeInOutCubic(segmentProgress(progress, 0.22, 0.78));
      const revealPct = Math.round(scan * 100);
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-3">
          <div className="relative w-full max-w-md h-[176px] rounded-2xl overflow-hidden border border-slate-200 dark:border-[#24314A] tt-checkerboard bg-white dark:bg-[#0D1322]">
            {/* Original backdrop (clipped out as scan moves right) */}
            <div
              className="absolute inset-0 bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700"
              style={{ clipPath: `inset(0 0 0 ${revealPct}%)` }}
            >
              <div className="absolute right-6 top-6 w-20 h-20 rounded-full bg-white/15" />
              <div className="absolute right-12 bottom-5 w-32 h-10 rounded-full bg-indigo-950/30" />
            </div>

            {/* Crisp foreground subject kept visible across the entire sweep */}
            <svg viewBox="0 0 360 176" className="relative z-10 w-full h-full">
              <ellipse cx="180" cy="148" rx="44" ry="8" fill="#0F172A" opacity={lerp(0.28, 0.14, scan)} />
              <rect x="148" y="64" width="64" height="80" rx="16" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
              <rect x="160" y="38" width="40" height="28" rx="8" fill="#1E293B" />
              <circle cx="180" cy="102" r="9" fill="#059669" />
              <rect x="164" y="120" width="32" height="5" rx="2.5" fill="#94A3B8" opacity="0.55" />
            </svg>

            {/* Scanning beam */}
            {progress >= 0.2 && progress <= 0.8 && (
              <div
                className="pointer-events-none absolute inset-y-0 w-0.5 bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.95)] z-20"
                style={{ left: `${revealPct}%` }}
              />
            )}

            <span className="absolute top-3 left-3 z-20 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950/75 text-white">
              Transparent PNG
            </span>
            <span
              className="absolute top-3 right-3 z-20 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950/60 text-white"
              style={{ opacity: revealPct > 84 ? 0 : 1 }}
            >
              Original
            </span>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {revealPct >= 96 ? 'True alpha channel extracted · Ready to download' : `Isolating subject · ${revealPct}%`}
          </span>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 22. Image Format Converter */
export const ImageConverterDemo: React.FC = () => (
  <DemoStageShell
    accentKey="image"
    stages={[
      { label: 'Load image', caption: 'Add PNG, JPG, WebP, BMP, or SVG source files.' },
      { label: 'Pick format', caption: 'Select target output: WebP, JPG, PNG, or true 24-bit BMP.' },
      { label: 'Re-encode', caption: 'Convert pixel data cleanly with accurate headers.' },
      { label: 'Export ready', caption: 'Download converted files with preserved visual clarity.' },
    ]}
  >
    {({ progress }) => {
      const fmts = ['PNG', 'WebP', 'JPG', 'BMP'];
      const activeIdx = Math.min(3, Math.floor(progress * 4));
      const sizes = ['2.8 MB', '410 KB', '680 KB', '3.6 MB'];
      const notes = ['Lossless alpha', 'Smallest web size', 'Universal photo', 'Uncompressed 24-bit'];
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-5 max-w-lg mx-auto w-full">
          <div className="grid grid-cols-4 gap-2.5 w-full">
            {fmts.map((fmt, i) => {
              const active = i === activeIdx;
              return (
                <div
                  key={fmt}
                  className="p-3.5 rounded-xl border text-center transition-all duration-300"
                  style={{
                    borderColor: active ? '#059669' : 'rgba(148,163,184,0.3)',
                    backgroundColor: active ? 'rgba(5,150,105,0.09)' : undefined,
                    transform: active ? 'translateY(-4px) scale(1.03)' : 'none',
                  }}
                >
                  <div className={`text-sm font-bold font-mono ${active ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-200'}`}>
                    .{fmt.toLowerCase()}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                    {sizes[i]}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
            <Check className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              {fmts[activeIdx]}: <span className="font-medium">{notes[activeIdx]}</span>
            </span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 23. Image Compressor */
export const ImageCompressorDemo: React.FC = () => (
  <DemoStageShell
    accentKey="image"
    stages={[
      { label: 'Original photo', caption: 'Inspect a crisp 4.2 MB high-resolution image.' },
      { label: 'Sweep compare', caption: 'Before-and-after curtain reveals identical visual detail.' },
      { label: 'Optimize bytes', caption: 'Chroma subsampling and quality tuning shrink payload.' },
      { label: '90% smaller', caption: '420 KB optimized output ready for web or uploads.' },
    ]}
  >
    {({ progress }) => {
      const sweep = easeInOutCubic(segmentProgress(progress, 0.2, 0.8));
      const splitPct = lerp(85, 18, sweep);
      const sizeKb = Math.round(lerp(4200, 420, easeOutCubic(segmentProgress(progress, 0.25, 0.82))));
      const saved = Math.round(((4200 - sizeKb) / 4200) * 100);
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-3">
          <div className="relative w-full max-w-md h-[168px] rounded-2xl overflow-hidden border border-slate-200 dark:border-[#24314A]">
            <svg viewBox="0 0 440 190" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
              <defs>
                <linearGradient id="ttCompGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0F766E" />
                  <stop offset="55%" stopColor="#1D4ED8" />
                  <stop offset="100%" stopColor="#F59E0B" />
                </linearGradient>
              </defs>
              <rect width="440" height="190" fill="url(#ttCompGrad)" />
              <circle cx="316" cy="64" r="26" fill="#FEF3C7" />
              <path d="M0 144 L92 84 L176 128 L260 70 L348 126 L440 88 L440 190 L0 190 Z" fill="#0F172A" opacity="0.72" />
              <path d="M0 162 L114 114 L218 158 L322 114 L440 150 L440 190 L0 190 Z" fill="#020617" opacity="0.92" />
            </svg>
            <div className="absolute inset-0 bg-emerald-950/10" style={{ clipPath: `inset(0 0 0 ${splitPct}%)` }} />
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-md" style={{ left: `${splitPct}%` }} />
            <span className="absolute top-3 left-3 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950/75 text-white tabular-nums">
              Original · 4.2 MB
            </span>
            <span className="absolute top-3 right-3 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-600 text-white tabular-nums">
              Compressed · {sizeKb >= 1000 ? `${(sizeKb / 1000).toFixed(1)} MB` : `${sizeKb} KB`}
            </span>
          </div>
          <div className="w-full max-w-md flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="font-sans text-slate-500 dark:text-slate-400">Same visual sharpness</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">−{saved}% smaller</span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 24. Image Resizer */
export const ImageResizerDemo: React.FC = () => (
  <DemoStageShell
    accentKey="image"
    stages={[
      { label: 'Original frame', caption: 'Load a 4000 × 3000 px photograph.' },
      { label: 'Lock ratio', caption: 'Aspect ratio lock keeps 4:3 proportions exact.' },
      { label: 'Pull handles', caption: 'Resize handles scale dimensions smoothly without stretching.' },
      { label: 'Crisp output', caption: 'Stepped downscaling outputs a sharp 1600 × 1200 image.' },
    ]}
  >
    {({ progress }) => {
      const pull = easeInOutCubic(segmentProgress(progress, 0.28, 0.76));
      const w = Math.round(lerp(4000, 1600, pull));
      const h = Math.round(lerp(3000, 1200, pull));
      const boxW = lerp(240, 148, pull);
      const boxH = lerp(164, 108, pull);
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-3">
          <div className="relative flex items-center justify-center h-[176px] w-full">
            <div className="absolute w-[240px] h-[164px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700" />
            <div
              className="relative rounded-xl border-2 border-emerald-500 bg-gradient-to-br from-emerald-500/20 to-teal-500/15 flex items-center justify-center"
              style={{ width: `${boxW}px`, height: `${boxH}px` }}
            >
              <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {w} × {h}
              </span>
              {/* Corner handles */}
              {['-top-1.5 -left-1.5', '-top-1.5 -right-1.5', '-bottom-1.5 -left-1.5', '-bottom-1.5 -right-1.5'].map((pos) => (
                <span key={pos} className={`absolute ${pos} w-3 h-3 rounded-sm bg-white border-2 border-emerald-600 shadow-xs`} />
              ))}
            </div>
            <DemoCursor
              x={50 + (boxW / 600) * 50}
              y={50 + (boxH / 220) * 50}
              visible={progress >= 0.22 && progress <= 0.8}
              clicking={pull > 0.05 && pull < 0.95}
              color="#059669"
            />
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            <Move className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Aspect ratio locked · 4:3</span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 25. Batch Image Processor */
export const BatchImageDemo: React.FC = () => (
  <DemoStageShell
    accentKey="image"
    stages={[
      { label: 'Drop folder', caption: 'Queue multiple photos to optimize in a single pass.' },
      { label: 'Set rule', caption: 'Choose compress, resize, convert, watermark, or EXIF strip.' },
      { label: 'Run batch', caption: 'Every file processes simultaneously with clear progress.' },
      { label: 'Export ZIP', caption: 'Download all finished images packed in one archive.' },
    ]}
  >
    {({ progress }) => {
      const files = ['img_01.jpg', 'img_02.png', 'img_03.webp', 'img_04.jpg', 'img_05.png', 'img_06.jpg'];
      return (
        <div className="h-[220px] flex flex-col justify-center gap-4 max-w-lg mx-auto w-full">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {files.map((f, i) => {
              const p = easeOutCubic(segmentProgress(progress, 0.16 + i * 0.1, 0.36 + i * 0.1));
              const done = p >= 0.98;
              return (
                <div key={f} className="p-3 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="truncate text-slate-700 dark:text-slate-200">{f}</span>
                    {done && <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.round(p * 100)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-center text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums inline-flex items-center justify-center gap-2">
            <Layers className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{progress >= 0.8 ? '6 / 6 complete · images-batch.zip ready' : 'Processing queue locally'}</span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 26. Remove Image EXIF Metadata */
export const ExifRemoverDemo: React.FC = () => (
  <DemoStageShell
    accentKey="security"
    stages={[
      { label: 'Inspect photo', caption: 'Detect hidden GPS coordinates and camera hardware tags.' },
      { label: 'Flag privacy', caption: 'Highlight sensitive location, lens, and timestamp fields.' },
      { label: 'Strip EXIF', caption: 'Scrub metadata blocks while keeping image pixels untouched.' },
      { label: 'Safe to share', caption: 'Export clean photo with zero embedded personal data.' },
    ]}
  >
    {({ progress }) => {
      const tags = [
        { k: 'GPS Location', v: '23.8103° N, 90.4125° E' },
        { k: 'Camera Model', v: 'Sony A7 IV' },
        { k: 'Capture Time', v: '2026-03-18 14:22' },
        { k: 'Software', v: 'Photo Editor 4.2' },
      ];
      return (
        <div className="h-[220px] flex flex-col justify-center gap-3 max-w-md mx-auto w-full">
          {tags.map((t, i) => {
            const stripped = progress >= 0.42 + i * 0.09;
            return (
              <div
                key={t.k}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] flex items-center justify-between text-xs"
              >
                <span className="text-slate-500 dark:text-slate-400">{t.k}</span>
                <span
                  className={`font-mono transition-colors ${
                    stripped ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {stripped ? 'Removed' : t.v}
                </span>
              </div>
            );
          })}
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>{progress >= 0.78 ? 'Pixels identical · Metadata cleared' : 'Scanning image EXIF headers'}</span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 27. Change Background */
export const BgChangerDemo: React.FC = () => (
  <DemoStageShell
    accentKey="design"
    stages={[
      { label: 'Cutout ready', caption: 'Isolate subject cleanly on a transparent backdrop.' },
      { label: 'Studio navy', caption: 'Preview crisp dark studio tones behind the subject.' },
      { label: 'Warm sunset', caption: 'Test soft editorial gradients for product cards.' },
      { label: 'Export PNG', caption: 'Save your final composite with natural edge blending.' },
    ]}
  >
    {({ progress }) => {
      const stageIdx = progress < 0.25 ? 0 : progress < 0.52 ? 1 : progress < 0.78 ? 2 : 3;
      const bgs = [
        'tt-checkerboard bg-white dark:bg-[#0D1322]',
        'bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900',
        'bg-gradient-to-br from-amber-300 via-orange-300 to-rose-300',
        'bg-gradient-to-br from-violet-600 to-indigo-700',
      ];
      const names = ['Transparent Alpha', 'Studio Navy', 'Warm Editorial', 'Violet Studio'];
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-3">
          <div className={`relative w-full max-w-md h-[176px] rounded-2xl border border-slate-200 dark:border-[#24314A] flex items-center justify-center transition-all duration-500 ${bgs[stageIdx]}`}>
            <svg viewBox="0 0 180 140" className="w-40 h-32 drop-shadow-lg">
              <ellipse cx="90" cy="122" rx="44" ry="8" fill="#0F172A" opacity="0.22" />
              <rect x="64" y="42" width="52" height="74" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
              <rect x="74" y="24" width="32" height="18" rx="5" fill="#1E293B" />
              <circle cx="90" cy="76" r="7" fill="#7C3AED" />
            </svg>
            <span className="absolute bottom-3 right-3 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950/70 text-white">
              {names[stageIdx]}
            </span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 28. Image Cropper & Geometry */
export const ImageCropperDemo: React.FC = () => (
  <DemoStageShell
    accentKey="design"
    stages={[
      { label: 'Wide canvas', caption: 'Start with a landscape image inside the crop grid.' },
      { label: 'Preset 16:9', caption: 'Align subject along rule-of-thirds guides.' },
      { label: 'Square 1:1', caption: 'Switch smoothly to 1:1 for avatars and feeds.' },
      { label: 'Portrait 4:5', caption: 'Export crisp cropped frames with zero stretching.' },
    ]}
  >
    {({ progress }) => {
      const target = progress < 0.25 ? { w: 224, h: 140, label: 'Original' } : progress < 0.52 ? { w: 230, h: 129, label: '16:9' } : progress < 0.78 ? { w: 136, h: 136, label: '1:1' } : { w: 118, h: 148, label: '4:5' };
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-3">
          <div className="w-full max-w-md h-[176px] rounded-2xl border border-slate-200 dark:border-[#24314A] tt-canvas-dots bg-slate-50 dark:bg-[#0B101D] flex items-center justify-center relative">
            <div
              className="rounded-lg border-2 border-violet-500 bg-violet-500/15 grid grid-cols-3 grid-rows-3 transition-all duration-500 relative"
              style={{ width: `${target.w}px`, height: `${target.h}px` }}
            >
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="border border-violet-400/25" />
              ))}
              <span className="absolute -top-3 left-2 px-1.5 py-0.5 rounded bg-violet-600 text-white text-[10px] font-mono tabular-nums">
                {target.label}
              </span>
            </div>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <Crop className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
            <span>Rule-of-thirds overlay &amp; 90° rotation</span>
          </span>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 29. Image Watermark */
export const ImageWatermarkDemo: React.FC = () => (
  <DemoStageShell
    accentKey="design"
    stages={[
      { label: 'Select photo', caption: 'Load single or batch photos to protect.' },
      { label: 'Type mark', caption: 'Set custom text or upload your brand logo.' },
      { label: 'Tune opacity', caption: 'Adjust angle, spacing, opacity, and tile repeat.' },
      { label: 'Export safe', caption: 'Download watermarked images at original sharpness.' },
    ]}
  >
    {({ progress }) => {
      const opacity = lerp(0, 0.36, easeInOutCubic(segmentProgress(progress, 0.25, 0.72)));
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-3">
          <div className="relative w-full max-w-md h-[176px] rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-950 overflow-hidden flex items-center justify-center border border-white/10">
            <div className="grid grid-cols-2 gap-6 rotate-[-18deg] select-none" style={{ opacity }}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="text-white text-sm font-bold tracking-[0.18em] whitespace-nowrap">
                  TOOLTRACK ©
                </div>
              ))}
            </div>
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 text-[11px] font-mono text-white/85">
              <Stamp className="w-3.5 h-3.5 text-violet-300" />
              Opacity {Math.round((opacity / 0.36) * 35)}%
            </span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 30. Add Text Over Image */
export const ImageTextDemo: React.FC = () => (
  <DemoStageShell
    accentKey="design"
    stages={[
      { label: 'Choose photo', caption: 'Open any cover photo or social graphic.' },
      { label: 'Type caption', caption: 'Place headlines and subtitles directly over the image.' },
      { label: 'Style type', caption: 'Customize weight, shadow contrast, and alignment.' },
      { label: 'Save graphic', caption: 'Export crisp PNG or JPG ready to publish.' },
    ]}
  >
    {({ progress }) => {
      const headline = 'Design Better.';
      const chars = Math.round(lerp(0, headline.length, segmentProgress(progress, 0.22, 0.62)));
      const subShow = easeOutCubic(segmentProgress(progress, 0.62, 0.8));
      return (
        <div className="h-[220px] flex items-center justify-center">
          <div className="relative w-full max-w-md h-[176px] rounded-2xl bg-gradient-to-tr from-indigo-900 via-violet-800 to-sky-700 overflow-hidden flex flex-col items-center justify-center text-center p-6 border border-white/10">
            <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight drop-shadow-md">
              {headline.slice(0, chars)}
              <span className="inline-block w-0.5 h-7 bg-violet-300 ml-0.5 align-middle" />
            </div>
            <div
              className="text-xs text-white/85 mt-2 tracking-wide"
              style={{ opacity: subShow, transform: `translateY(${(1 - subShow) * 6}px)` }}
            >
              Crisp typography layered over your photography
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 31. Image Color Picker */
export const ImageColorPickerDemo: React.FC = () => (
  <DemoStageShell
    accentKey="design"
    stages={[
      { label: 'Load artwork', caption: 'Drop any image to inspect exact pixel colors.' },
      { label: 'Move loupe', caption: '5× magnifying glass glides across the image surface.' },
      { label: 'Sample pixel', caption: 'Extract exact HEX, RGB, and HSL codes instantly.' },
      { label: 'Copy palette', caption: 'Build a reusable color strip with one click.' },
    ]}
  >
    {({ progress }) => {
      const palette = [
        { hex: '#2563EB', x: 22, y: 40 },
        { hex: '#7C3AED', x: 50, y: 52 },
        { hex: '#059669', x: 76, y: 44 },
      ];
      const idx = progress < 0.33 ? 0 : progress < 0.66 ? 1 : 2;
      const cur = palette[idx];
      return (
        <div className="h-[220px] flex flex-col justify-center gap-4 max-w-md mx-auto w-full">
          <div className="relative h-32 rounded-2xl bg-gradient-to-r from-blue-600 via-violet-600 to-emerald-500 border border-white/20 overflow-hidden">
            <div
              className="absolute w-11 h-11 rounded-full border-[3px] border-white shadow-xl transition-all duration-500 flex items-center justify-center"
              style={{
                left: `${cur.x}%`,
                top: `${cur.y}%`,
                transform: 'translate(-50%, -50%)',
                backgroundColor: cur.hex,
              }}
            >
              <Pipette className="w-4 h-4 text-white drop-shadow" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {palette.map((sw, i) => (
              <div
                key={sw.hex}
                className="p-2.5 rounded-xl border bg-white dark:bg-[#131C30] flex items-center gap-2.5 transition-all"
                style={{ borderColor: i === idx ? sw.hex : 'rgba(148,163,184,0.3)' }}
              >
                <span className="w-6 h-6 rounded-md shrink-0" style={{ backgroundColor: sw.hex }} />
                <span className="text-[11px] font-mono text-slate-700 dark:text-slate-200">{sw.hex}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 32. Image Dimension & DPI Checker */
export const ImageInfoDemo: React.FC = () => (
  <DemoStageShell
    accentKey="design"
    stages={[
      { label: 'Drop image', caption: 'Inspect any JPG, PNG, WebP, BMP, or SVG file.' },
      { label: 'Measure px', caption: 'Read natural width, height, and megapixels.' },
      { label: 'Check ratio', caption: 'Simplify aspect ratio and calculate 300 DPI print size.' },
      { label: 'Full specs', caption: 'Verify transparency, format, and scaling dimensions.' },
    ]}
  >
    {({ progress }) => {
      const items = [
        { k: 'Dimensions', v: '4000 × 3000 px' },
        { k: 'Megapixels', v: '12.0 MP' },
        { k: 'Aspect Ratio', v: '4:3' },
        { k: 'Print @ 300 DPI', v: '13.3 × 10 in' },
      ];
      return (
        <div className="h-[220px] flex flex-col justify-center gap-3 max-w-lg mx-auto w-full">
          <div className="grid grid-cols-2 gap-3">
            {items.map((it, i) => {
              const show = easeOutCubic(segmentProgress(progress, 0.16 + i * 0.14, 0.34 + i * 0.14));
              return (
                <div
                  key={it.k}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]"
                  style={{ opacity: 0.3 + show * 0.7 }}
                >
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{it.k}</div>
                  <div className="text-base font-bold font-mono tabular-nums text-violet-700 dark:text-violet-300 mt-0.5">
                    {show > 0.35 ? it.v : '—'}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Eye className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
            <span>Read locally in browser memory</span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);
