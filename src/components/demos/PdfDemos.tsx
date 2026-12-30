import React, { useState } from 'react';
import {
  Check,
  FileText,
  Layers,
  Lock,
  RotateCw,
  Scissors,
  ShieldCheck,
  Stamp,
  Unlock,
} from 'lucide-react';
import {
  DemoCursor,
  DemoStageShell,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  segmentProgress,
} from './DemoStageShell';

/* 1. Normalize PDF Page Size */
export const NormalizePdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="pdf"
    stages={[
      { label: 'Mixed sizes', caption: 'Load a PDF containing Letter, Legal, and A5 sheets.' },
      { label: 'Choose A4', caption: 'Select A4 target dimensions with proportional Fit scaling.' },
      { label: 'Standardize', caption: 'Every page rescales smoothly without cropping or distortion.' },
      { label: 'Uniform PDF', caption: 'All sheets match 210 × 297 mm and are ready to print.' },
    ]}
  >
    {({ progress }) => {
      const morph = easeInOutCubic(segmentProgress(progress, 0.34, 0.74));
      const done = progress >= 0.76;
      const pages = [
        { name: 'Letter', w0: 78, h0: 100, x0: 10, color: '#E11D48' },
        { name: 'Legal', w0: 72, h0: 132, x0: 112, color: '#F97316' },
        { name: 'A5', w0: 62, h0: 84, x0: 210, color: '#64748B' },
      ];
      return (
        <div className="relative h-[220px] flex flex-col items-center justify-center">
          <div className="w-full max-w-md flex items-center justify-between text-xs mb-3 text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">
              {done ? 'Target: A4 · 210 × 297 mm' : 'Detected: 3 mixed page sizes'}
            </span>
            <span className="font-medium text-rose-600 dark:text-rose-400">
              {progress < 0.25 ? 'Scanning' : done ? 'Unified' : 'Normalizing'}
            </span>
          </div>
          <svg viewBox="0 0 320 156" className="w-full max-w-md h-[156px]">
            {/* A4 guide outlines */}
            {pages.map((p, i) => {
              const targetX = 24 + i * 100;
              const targetW = 74;
              const targetH = 104;
              const curW = lerp(p.w0, targetW, morph);
              const curH = lerp(p.h0, targetH, morph);
              const curX = lerp(p.x0, targetX, morph);
              const curY = 128 - curH;
              return (
                <g key={p.name}>
                  <rect
                    x={targetX}
                    y={128 - targetH}
                    width={targetW}
                    height={targetH}
                    rx="5"
                    fill="none"
                    stroke="#E11D48"
                    strokeWidth="1.2"
                    strokeDasharray="4 3"
                    opacity={morph * 0.55}
                  />
                  <rect
                    x={curX}
                    y={curY}
                    width={curW}
                    height={curH}
                    rx="5"
                    fill="currentColor"
                    className="text-white dark:text-[#141D31]"
                    stroke={done ? '#E11D48' : p.color}
                    strokeWidth={done ? '1.8' : '1.4'}
                  />
                  <rect
                    x={curX + 10}
                    y={curY + 14}
                    width={Math.max(18, curW * 0.58)}
                    height="5"
                    rx="2"
                    fill={done ? '#E11D48' : p.color}
                    opacity="0.7"
                  />
                  <rect x={curX + 10} y={curY + 26} width={Math.max(20, curW - 20)} height="3.5" rx="1.5" fill="#94A3B8" opacity="0.4" />
                  <rect x={curX + 10} y={curY + 35} width={Math.max(18, curW - 28)} height="3.5" rx="1.5" fill="#94A3B8" opacity="0.32" />
                  <rect x={curX + 10} y={curY + 44} width={Math.max(16, curW - 24)} height="3.5" rx="1.5" fill="#94A3B8" opacity="0.28" />
                  <text
                    x={curX + curW / 2}
                    y="148"
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    fill={done ? '#E11D48' : '#64748B'}
                  >
                    {morph > 0.65 ? 'A4' : p.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 2. Organize & Reorder PDF */
export const OrganizePdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="pdf"
    stages={[
      { label: 'Load pages', caption: 'Thumbnail grid displays every page in current order.' },
      { label: 'Drag page', caption: 'Pick up page 03 and drag it to the front position.' },
      { label: 'Reorder', caption: 'Neighboring pages slide apart smoothly to make room.' },
      { label: 'Save order', caption: 'Updated sequence exports cleanly with vector quality intact.' },
    ]}
  >
    {({ progress }) => {
      const lift = easeInOutCubic(segmentProgress(progress, 0.25, 0.38));
      const move = easeInOutCubic(segmentProgress(progress, 0.36, 0.68));
      const drop = easeInOutCubic(segmentProgress(progress, 0.68, 0.78));
      const lifted = lift * (1 - drop);
      const slotW = 25; // percent per slot
      const positions = [
        lerp(0, 1, move), // page 1 shifts right
        lerp(1, 2, move), // page 2 shifts right
        lerp(2, 0, move), // page 3 dragged to front!
        3, // page 4 stays
      ];
      const labels = ['Intro', 'Charts', 'Cover', 'Summary'];
      const cursorX = lerp(62, 12, move);
      const cursorY = lerp(52, 46 - lifted * 10, lift);
      return (
        <div className="relative h-[220px] flex flex-col justify-center">
          <div className="relative h-[148px] w-full max-w-xl mx-auto">
            {positions.map((pos, idx) => {
              const isDragged = idx === 2;
              const numLabel = isDragged && move > 0.7 ? '01' : `0${idx + 1}`;
              return (
                <div
                  key={labels[idx]}
                  className="absolute top-0 w-[22%] h-[138px] rounded-xl border bg-white dark:bg-[#131C30] p-3 flex flex-col justify-between transition-shadow"
                  style={{
                    left: `${pos * slotW + 1.5}%`,
                    zIndex: isDragged ? 20 : 1,
                    transform: isDragged
                      ? `translateY(${-lifted * 16}px) scale(${1 + lifted * 0.06}) rotate(${lifted * -3}deg)`
                      : 'none',
                    borderColor: isDragged && lifted > 0.1 ? '#E11D48' : undefined,
                    boxShadow:
                      isDragged && lifted > 0.1
                        ? '0 18px 34px -14px rgba(225,29,72,0.35)'
                        : '0 4px 12px -6px rgba(15,23,42,0.12)',
                  }}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                    <span className={isDragged ? 'text-rose-600 dark:text-rose-400 font-bold' : ''}>
                      {numLabel}
                    </span>
                    {progress >= 0.8 && isDragged && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                  </div>
                  <div className="space-y-1.5">
                    <div
                      className={`h-2 rounded ${
                        isDragged ? 'bg-rose-500/75 w-4/5' : 'bg-slate-300 dark:bg-slate-600 w-3/4'
                      }`}
                    />
                    <div className="h-1.5 rounded bg-slate-200 dark:bg-slate-700 w-full" />
                    <div className="h-1.5 rounded bg-slate-200 dark:bg-slate-700 w-2/3" />
                  </div>
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                    {labels[idx]}
                  </span>
                </div>
              );
            })}
            <DemoCursor
              x={cursorX}
              y={cursorY}
              visible={progress >= 0.22 && progress <= 0.84}
              clicking={lifted > 0.25}
              color="#E11D48"
            />
          </div>
          <div className="mt-4 text-center text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {progress < 0.72 ? 'Dragging Cover.pdf to position 01' : 'New sequence: Cover → Intro → Charts → Summary'}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 3. Merge PDF */
export const MergePdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="pdf"
    stages={[
      { label: 'Select files', caption: 'Add cover, main report, and appendix PDFs together.' },
      { label: 'Combine order', caption: 'Documents align smoothly in your chosen sequence.' },
      { label: 'Merge streams', caption: 'All 14 pages unite without re-compressing text or vectors.' },
      { label: 'Final binder', caption: 'One organized PDF ready to download and share.' },
    ]}
  >
    {({ progress }) => {
      const slide = easeInOutCubic(segmentProgress(progress, 0.28, 0.74));
      const merged = progress >= 0.74;
      const pageCount = Math.round(lerp(0, 14, easeOutCubic(segmentProgress(progress, 0.45, 0.78))));
      const files = [
        { name: 'cover.pdf', pgs: '1 pg', offsetY: -46, color: 'text-rose-600 dark:text-rose-400' },
        { name: 'report.pdf', pgs: '10 pgs', offsetY: 0, color: 'text-orange-600 dark:text-orange-400' },
        { name: 'appendix.pdf', pgs: '3 pgs', offsetY: 46, color: 'text-slate-500 dark:text-slate-400' },
      ];
      return (
        <div className="relative h-[220px] flex items-center justify-between gap-4 max-w-xl mx-auto">
          <div className="relative w-1/2 h-[160px] flex items-center justify-center">
            {files.map((f, i) => (
              <div
                key={f.name}
                className="absolute w-full max-w-[205px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] flex items-center justify-between shadow-sm"
                style={{
                  transform: `translate(${lerp(0, 120, slide)}px, ${lerp(f.offsetY, i * 2 - 2, slide)}px) scale(${lerp(1, 0.9, slide)})`,
                  opacity: merged ? 0 : 1 - slide * 0.2,
                }}
              >
                <span className="inline-flex items-center gap-2 text-xs font-mono text-slate-700 dark:text-slate-200 truncate">
                  <FileText className={`w-3.5 h-3.5 shrink-0 ${f.color}`} />
                  {f.name}
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums shrink-0">{f.pgs}</span>
              </div>
            ))}
          </div>

          <div className="w-1/2 flex justify-center">
            <div
              className="w-full max-w-[220px] rounded-2xl border p-4 bg-white dark:bg-[#131C30] transition-all duration-300"
              style={{
                borderColor: merged ? '#E11D48' : 'rgba(148,163,184,0.35)',
                transform: `scale(${merged ? 1.03 : 0.96})`,
                boxShadow: merged ? '0 18px 36px -18px rgba(225,29,72,0.35)' : undefined,
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                  <Layers className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  merged.pdf
                </span>
                <span className="text-[11px] font-mono font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  {pageCount} pgs
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5 mb-3">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className="h-11 rounded border flex items-end justify-center pb-1 text-[9px] font-mono tabular-nums transition-opacity duration-200"
                    style={{
                      opacity: pageCount >= n * 2 - 1 ? 1 : 0.2,
                      borderColor: n === 1 ? '#E11D48' : 'rgba(148,163,184,0.3)',
                      backgroundColor: n === 1 ? 'rgba(225,29,72,0.08)' : undefined,
                    }}
                  >
                    {n}
                  </div>
                ))}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                {merged ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">Combined cleanly</span>
                  </>
                ) : (
                  <span>Waiting to bind documents</span>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 4. Split PDF */
export const SplitPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="pdf"
    stages={[
      { label: 'Load PDF', caption: 'Open a 6-page document to divide into smaller files.' },
      { label: 'Mark cuts', caption: 'Define page ranges: 1–3, 4–5, and page 6.' },
      { label: 'Split pages', caption: 'Selected ranges separate smoothly into distinct PDFs.' },
      { label: 'Download', caption: 'Grab individual PDF files or a single ZIP archive.' },
    ]}
  >
    {({ progress }) => {
      const cut = easeInOutCubic(segmentProgress(progress, 0.3, 0.68));
      const parts = [
        { label: 'part-1.pdf', range: 'Pages 1–3', color: '#E11D48', dx: lerp(0, -108, cut) },
        { label: 'part-2.pdf', range: 'Pages 4–5', color: '#D97706', dx: 0 },
        { label: 'part-3.pdf', range: 'Page 6', color: '#0284C7', dx: lerp(0, 108, cut) },
      ];
      return (
        <div className="relative h-[220px] flex flex-col items-center justify-center">
          <div className="relative w-full max-w-lg h-[156px] flex items-center justify-center">
            {parts.map((p) => (
              <div
                key={p.label}
                className="absolute w-[112px] h-[132px] rounded-xl border bg-white dark:bg-[#131C30] p-3 flex flex-col justify-between shadow-sm"
                style={{
                  transform: `translateX(${p.dx}px)`,
                  borderColor: cut > 0.2 ? p.color : 'rgba(148,163,184,0.4)',
                }}
              >
                <div className="flex items-center justify-between">
                  <FileText className="w-4 h-4" style={{ color: p.color }} />
                  {progress >= 0.78 && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                </div>
                <div className="space-y-1.5">
                  <div className="h-1.5 rounded bg-slate-200 dark:bg-slate-700 w-full" />
                  <div className="h-1.5 rounded bg-slate-200 dark:bg-slate-700 w-3/4" />
                </div>
                <div>
                  <div className="text-[11px] font-mono font-semibold text-slate-800 dark:text-slate-100">
                    {cut > 0.35 ? p.label : 'source.pdf'}
                  </div>
                  <div className="text-[10px] font-mono tabular-nums" style={{ color: p.color }}>
                    {p.range}
                  </div>
                </div>
              </div>
            ))}
            {progress >= 0.22 && progress <= 0.62 && (
              <div
                className="absolute z-20 p-2 rounded-full bg-rose-600 text-white shadow-lg"
                style={{
                  transform: `translateY(${lerp(-64, 64, segmentProgress(progress, 0.24, 0.58))}px)`,
                }}
              >
                <Scissors className="w-4 h-4" />
              </div>
            )}
          </div>
          <div className="mt-2 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {cut > 0.7 ? '3 separate PDFs ready · ZIP available' : 'Splitting 6-page document into custom ranges'}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 5. Rotate PDF */
export const RotatePdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="pdf"
    stages={[
      { label: 'Sideways scan', caption: 'Detect pages saved in the wrong orientation.' },
      { label: 'Choose angle', caption: 'Apply a 90° clockwise turn to selected or all pages.' },
      { label: 'Rotate page', caption: 'Content turns upright cleanly without losing resolution.' },
      { label: 'Saved upright', caption: 'Orientation locks permanently inside the exported PDF.' },
    ]}
  >
    {({ progress }) => {
      const turn = easeInOutCubic(segmentProgress(progress, 0.3, 0.72));
      const deg = Math.round(lerp(0, 90, turn));
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-4">
          <div className="flex items-center gap-8 sm:gap-12">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <div
                className="w-28 h-20 rounded-xl border-2 bg-white dark:bg-[#131C30] p-3 flex flex-col justify-between shadow-sm"
                style={{
                  transform: `rotate(${deg}deg)`,
                  borderColor: deg === 90 ? '#E11D48' : 'rgba(148,163,184,0.55)',
                }}
              >
                <div className="h-2 w-10 rounded bg-rose-500/80" />
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-700" />
                  <div className="h-1.5 w-4/5 rounded bg-slate-200 dark:bg-slate-700" />
                  <div className="h-1.5 w-3/5 rounded bg-slate-200 dark:bg-slate-700" />
                </div>
              </div>
            </div>

            <div className="space-y-2 text-left">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <RotateCw
                  className="w-4 h-4 text-rose-600 dark:text-rose-400"
                  style={{ transform: `rotate(${deg}deg)` }}
                />
                <span className="font-mono tabular-nums">{deg}° clockwise</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-[180px] leading-relaxed">
                {deg === 90 ? 'Permanent upright orientation written to PDF metadata.' : 'Original landscape scan awaiting rotation.'}
              </p>
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 6. Compress PDF */
export const CompressPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="pdf"
    stages={[
      { label: 'Original PDF', caption: 'Inspect a heavy 12.4 MB PDF with high-resolution images.' },
      { label: 'Set target', caption: 'Choose Balanced or Target Size compression strength.' },
      { label: 'Optimize', caption: 'Images recompress and duplicate streams are removed.' },
      { label: 'Smaller file', caption: 'Output shrinks to 1.8 MB while keeping text sharp.' },
    ]}
  >
    {({ progress }) => {
      const shrink = easeOutCubic(segmentProgress(progress, 0.34, 0.78));
      const sizeMb = lerp(12.4, 1.8, shrink);
      const savedPct = Math.round(((12.4 - sizeMb) / 12.4) * 100);
      const barPct = Math.max(15, (sizeMb / 12.4) * 100);
      return (
        <div className="h-[220px] flex flex-col justify-center gap-5 max-w-lg mx-auto">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]">
              <div className="text-xs text-slate-500 dark:text-slate-400">Original PDF</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                12.4 MB
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 mt-3 overflow-hidden">
                <div className="h-full w-full rounded-full bg-slate-400 dark:bg-slate-500" />
              </div>
            </div>

            <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-500/10">
              <div className="text-xs text-rose-700 dark:text-rose-300">Compressed output</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-300 mt-1">
                {sizeMb.toFixed(1)} MB
              </div>
              <div className="h-2 rounded-full bg-rose-200/70 dark:bg-rose-950 mt-3 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-500"
                  style={{ width: `${barPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs border-t border-slate-200/70 dark:border-white/[0.08] pt-3">
            <span className="text-slate-500 dark:text-slate-400">
              {progress >= 0.78 ? 'Searchable text & vectors preserved' : 'Optimizing embedded images and streams'}
            </span>
            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {savedPct > 0 ? `−${savedPct}% smaller` : 'Ready'}
            </span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 7. Flatten PDF */
export const FlattenPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="pdf"
    stages={[
      { label: 'Active layers', caption: 'Form fields, stamps, and signatures float above the page.' },
      { label: 'Prepare bake', caption: 'All interactive annotations line up with the page canvas.' },
      { label: 'Flatten down', caption: 'Editable widgets merge permanently into static graphics.' },
      { label: 'Locked PDF', caption: 'Safe to share without accidental form edits.' },
    ]}
  >
    {({ progress }) => {
      const merge = easeInOutCubic(segmentProgress(progress, 0.34, 0.74));
      const flat = progress >= 0.76;
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-4">
          <div className="relative w-64 h-40">
            {/* Base PDF sheet */}
            <div className="absolute inset-0 rounded-xl border border-slate-300 dark:border-[#2A3754] bg-white dark:bg-[#131C30] p-4 shadow-sm flex flex-col justify-between">
              <div className="h-2 w-24 rounded bg-slate-300 dark:bg-slate-600" />
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-1.5 w-5/6 rounded bg-slate-200 dark:bg-slate-700" />
              </div>
              <div className="h-1.5 w-16 rounded bg-slate-200 dark:bg-slate-700" />
            </div>

            {/* Floating form layer */}
            <div
              className="absolute inset-x-4 top-11 h-9 rounded-lg border px-2.5 flex items-center text-[11px] font-mono"
              style={{
                transform: `translateY(${lerp(-34, 0, merge)}px) translateX(${lerp(20, 0, merge)}px)`,
                borderStyle: flat ? 'solid' : 'dashed',
                borderColor: flat ? 'rgba(148,163,184,0.35)' : '#E11D48',
                backgroundColor: flat ? 'transparent' : 'rgba(225,29,72,0.08)',
              }}
            >
              <span className="text-slate-800 dark:text-slate-100">Approved: March 2026</span>
            </div>

            {/* Floating signature layer */}
            <div
              className="absolute right-5 bottom-4 px-2 py-0.5 rounded text-xs italic font-serif"
              style={{
                transform: `translateY(${lerp(-24, 0, merge)}px) translateX(${lerp(26, 0, merge)}px)`,
                color: flat ? '#475569' : '#2563EB',
                borderBottom: `1.5px solid ${flat ? '#94A3B8' : '#2563EB'}`,
              }}
            >
              A. Rahman
            </div>
          </div>

          <div className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Lock className={`w-3.5 h-3.5 ${flat ? 'text-emerald-500' : 'text-rose-500'}`} />
            <span>{flat ? 'All fields & signatures locked into page graphics' : 'Floating editable layers detected'}</span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 8. Clean & Repair PDF */
export const CleanPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="pdf"
    stages={[
      { label: 'Scan objects', caption: 'Inspect cross-reference table and unused object streams.' },
      { label: 'Spot clutter', caption: 'Highlight dangling references and orphaned metadata.' },
      { label: 'Rebuild xref', caption: 'Prune dead entries and repair document structure.' },
      { label: 'Healthy PDF', caption: 'Clean, compact file ready for every PDF reader.' },
    ]}
  >
    {({ progress }) => {
      const cleaned = easeOutCubic(segmentProgress(progress, 0.48, 0.8));
      const nodes = [
        { id: '01', name: 'Catalog', ok: true },
        { id: '02', name: 'Dead ref', ok: false },
        { id: '03', name: 'Fonts', ok: true },
        { id: '04', name: 'Orphan', ok: false },
        { id: '05', name: 'Pages', ok: true },
        { id: '06', name: 'Old XMP', ok: false },
      ];
      return (
        <div className="h-[220px] flex flex-col justify-center gap-4 max-w-lg mx-auto">
          <div className="grid grid-cols-3 gap-2.5">
            {nodes.map((n) => {
              const removed = !n.ok && cleaned > 0.35;
              return (
                <div
                  key={n.id}
                  className="p-3 rounded-xl border text-xs font-mono flex items-center justify-between transition-all duration-300"
                  style={{
                    opacity: removed ? 0.25 : 1,
                    transform: removed ? 'scale(0.92)' : 'scale(1)',
                    borderColor: !n.ok && progress >= 0.22 ? '#E11D48' : undefined,
                    backgroundColor: !n.ok && progress >= 0.22 ? 'rgba(225,29,72,0.06)' : undefined,
                  }}
                >
                  <span className="truncate text-slate-700 dark:text-slate-200">{n.name}</span>
                  <span className={n.ok ? 'text-emerald-500' : 'text-rose-500'}>
                    {n.ok ? 'OK' : removed ? '×' : '!'}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="text-center text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
            {cleaned > 0.7 ? 'XRef table rebuilt · 3 unused objects removed' : 'Checking internal PDF object references'}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 9. Edit & Annotate PDF (multi-function) */
export const PdfEditDemo: React.FC = () => {
  const [mode, setMode] = useState<'annotate' | 'watermark' | 'redact'>('annotate');

  return (
    <DemoStageShell
      accentKey="pdf"
      modes={[
        { id: 'annotate', label: 'Annotate & Sign' },
        { id: 'watermark', label: 'Watermark' },
        { id: 'redact', label: 'Redact' },
      ]}
      activeMode={mode}
      onModeChange={(id) => setMode(id as 'annotate' | 'watermark' | 'redact')}
      stages={
        mode === 'watermark'
          ? [
              { label: 'Load page', caption: 'Open your document to add protective text overlay.' },
              { label: 'Set angle', caption: 'Adjust diagonal tilt, font weight, and opacity.' },
              { label: 'Apply stamp', caption: 'Watermark sweeps uniformly across every page.' },
              { label: 'Protected', caption: 'Export PDF with clean permanent brand marking.' },
            ]
          : mode === 'redact'
          ? [
              { label: 'Locate data', caption: 'Spot sensitive ID numbers or confidential lines.' },
              { label: 'Draw box', caption: 'Cover the exact region with a solid redaction mask.' },
              { label: 'Burn pixels', caption: 'Underlying text is destroyed, never just hidden.' },
              { label: 'Safe copy', caption: 'Redacted pages export without extractable secrets.' },
            ]
          : [
              { label: 'Open PDF', caption: 'View crisp pages directly inside the annotation canvas.' },
              { label: 'Highlight', caption: 'Mark key sentences with soft yellow highlights.' },
              { label: 'Add signature', caption: 'Place a crisp vector signature in the footer line.' },
              { label: 'Export PDF', caption: 'Download the signed, annotated document instantly.' },
            ]
      }
    >
      {({ progress }) => {
        const action = easeInOutCubic(segmentProgress(progress, 0.28, 0.72));
        return (
          <div className="h-[220px] flex items-center justify-center">
            <div className="relative w-full max-w-sm h-[180px] rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] p-5 flex flex-col justify-between overflow-hidden shadow-sm">
              <div className="space-y-2.5">
                <div className="h-2.5 w-1/2 rounded bg-slate-300 dark:bg-slate-600" />
                <div className="relative text-xs font-mono text-slate-700 dark:text-slate-200 py-1 px-1.5">
                  {mode === 'annotate' && (
                    <span
                      className="absolute inset-y-0 left-0 rounded bg-amber-300/60 dark:bg-amber-400/25"
                      style={{ width: `${action * 100}%` }}
                    />
                  )}
                  {mode === 'redact' && (
                    <span
                      className="absolute inset-y-0 left-0 rounded bg-slate-950 dark:bg-black z-10"
                      style={{ width: `${action * 100}%` }}
                    />
                  )}
                  <span className="relative">
                    {mode === 'redact' ? 'ID: 4920-8831-0042 (Private)' : 'Key clause approved for release'}
                  </span>
                </div>
                <div className="h-2 w-full rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-2 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
              </div>

              {mode === 'watermark' && (
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center select-none"
                  style={{ opacity: lerp(0, 0.32, action) }}
                >
                  <div className="rotate-[-20deg] text-xl font-bold tracking-[0.22em] text-rose-600 dark:text-rose-400">
                    CONFIDENTIAL
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between border-t border-slate-100 dark:border-white/[0.06] pt-2.5 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  {mode === 'watermark' ? <Stamp className="w-3.5 h-3.5 text-rose-500" /> : <Check className="w-3.5 h-3.5 text-emerald-500" />}
                  {mode === 'redact'
                    ? action > 0.8 ? 'Pixels permanently burned' : 'Select area to remove'
                    : mode === 'watermark'
                    ? 'Opacity 32% · −20°'
                    : 'Vector markup layer'}
                </span>
                {mode === 'annotate' && (
                  <span
                    className="italic font-serif text-blue-600 dark:text-blue-400 border-b border-blue-500/60 px-1"
                    style={{ opacity: easeOutCubic(segmentProgress(progress, 0.55, 0.8)) }}
                  >
                    M. Hasan
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      }}
    </DemoStageShell>
  );
};

/* 10. PDF Security & Privacy (multi-function) */
export const PdfSecurityDemo: React.FC = () => {
  const [mode, setMode] = useState<'protect' | 'unlock' | 'clean'>('protect');

  return (
    <DemoStageShell
      accentKey="security"
      modes={[
        { id: 'protect', label: 'Lock & Protect' },
        { id: 'unlock', label: 'Unlock' },
        { id: 'clean', label: 'Strip Metadata' },
      ]}
      activeMode={mode}
      onModeChange={(id) => setMode(id as 'protect' | 'unlock' | 'clean')}
      stages={[
        { label: 'Load PDF', caption: 'Select the PDF document you want to secure or inspect.' },
        { label: 'Configure', caption: mode === 'clean' ? 'Review detected author, creator, and date tags.' : 'Enter your password and access permissions.' },
        { label: 'Process', caption: mode === 'protect' ? 'Apply AES-256 encryption to document streams.' : mode === 'unlock' ? 'Verify credentials and strip password lock.' : 'Erase hidden Info and XMP metadata fields.' },
        { label: 'Complete', caption: mode === 'clean' ? 'Privacy-clean PDF ready to share publicly.' : 'Download the updated PDF immediately.' },
      ]}
    >
      {({ progress }) => {
        const done = progress >= 0.72;
        const pct = easeInOutCubic(segmentProgress(progress, 0.25, 0.72));
        return (
          <div className="h-[220px] flex flex-col items-center justify-center gap-4 max-w-md mx-auto">
            <div className="w-full p-5 rounded-2xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-300"
                style={{
                  backgroundColor: done ? 'rgba(5,150,105,0.14)' : 'rgba(13,148,136,0.12)',
                  color: done ? '#059669' : '#0D9488',
                }}
              >
                {mode === 'clean' ? (
                  <ShieldCheck className="w-6 h-6" />
                ) : mode === 'unlock' ? (
                  done ? <Unlock className="w-6 h-6" /> : <Lock className="w-6 h-6" />
                ) : done ? (
                  <Lock className="w-6 h-6" />
                ) : (
                  <Unlock className="w-6 h-6" />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {mode === 'protect'
                    ? done ? 'Protected with AES-256' : 'Encrypting contract.pdf'
                    : mode === 'unlock'
                    ? done ? 'Password removed' : 'Unlocking encrypted.pdf'
                    : done ? 'Metadata wiped clean' : 'Stripping hidden tags'}
                </div>
                <div className="text-xs font-mono text-teal-700 dark:text-teal-400">
                  {mode === 'clean'
                    ? done ? 'Author: — · GPS: — · Creator: —' : 'Author: J. Karim · Word 365'
                    : '••••••••••••'.slice(0, Math.max(4, Math.round(pct * 12)))}
                </div>
              </div>
            </div>
            <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-500"
                style={{ width: `${Math.round(pct * 100)}%` }}
              />
            </div>
          </div>
        );
      }}
    </DemoStageShell>
  );
};

/* 11. PDF Inspector */
export const PdfInspectorDemo: React.FC = () => (
  <DemoStageShell
    accentKey="pdf"
    stages={[
      { label: 'Load file', caption: 'Open any PDF to read internal headers locally.' },
      { label: 'Scan metadata', caption: 'Parse version, dimensions, font subsets, and flags.' },
      { label: 'Populate table', caption: 'Display exact technical properties cleanly.' },
      { label: 'Audit ready', caption: 'Spot encryption, mixed page sizes, or missing fonts.' },
    ]}
  >
    {({ progress }) => {
      const rows = [
        { k: 'PDF Version', v: '1.7' },
        { k: 'Page Count', v: '18 pages' },
        { k: 'MediaBox', v: '595 × 842 pt' },
        { k: 'Fonts', v: '4 subsets' },
        { k: 'Encryption', v: 'Unlocked' },
        { k: 'Form Fields', v: 'None' },
      ];
      return (
        <div className="h-[220px] flex items-center justify-center max-w-lg mx-auto w-full">
          <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {rows.map((r, i) => {
              const show = easeOutCubic(segmentProgress(progress, 0.14 + i * 0.1, 0.28 + i * 0.1));
              return (
                <div
                  key={r.k}
                  className="p-3 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]"
                  style={{ opacity: 0.25 + show * 0.75, transform: `translateY(${(1 - show) * 6}px)` }}
                >
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{r.k}</div>
                  <div className="text-xs font-mono font-semibold text-slate-900 dark:text-white mt-1 tabular-nums">
                    {show > 0.35 ? r.v : '—'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 12. Compare Two PDFs */
export const PdfCompareDemo: React.FC = () => (
  <DemoStageShell
    accentKey="pdf"
    stages={[
      { label: 'Load both', caption: 'Place draft-v1.pdf beside revised-v2.pdf.' },
      { label: 'Align lines', caption: 'LCS diff matches unchanged clauses accurately.' },
      { label: 'Highlight diff', caption: 'Additions and removals light up side by side.' },
      { label: 'Review ready', caption: 'Verify every change without reading from scratch.' },
    ]}
  >
    {({ progress }) => {
      const scan = easeInOutCubic(segmentProgress(progress, 0.28, 0.74));
      return (
        <div className="h-[220px] flex items-center justify-center max-w-xl mx-auto w-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full font-mono text-xs">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] space-y-2">
              <div className="font-sans text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                draft-v1.pdf
              </div>
              <div className="px-2 py-1 text-slate-600 dark:text-slate-300">Budget: $18,000</div>
              <div
                className="px-2 py-1 rounded transition-colors"
                style={{
                  backgroundColor: scan > 0.4 ? 'rgba(225,29,72,0.14)' : 'transparent',
                  color: scan > 0.4 ? '#E11D48' : undefined,
                  textDecoration: scan > 0.4 ? 'line-through' : 'none',
                }}
              >
                − Delivery: March 14
              </div>
              <div className="px-2 py-1 text-slate-600 dark:text-slate-300">Owner: Operations</div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] space-y-2">
              <div className="font-sans text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                revised-v2.pdf
              </div>
              <div className="px-2 py-1 text-slate-600 dark:text-slate-300">Budget: $18,000</div>
              <div
                className="px-2 py-1 rounded transition-colors"
                style={{
                  backgroundColor: scan > 0.4 ? 'rgba(5,150,105,0.14)' : 'transparent',
                  color: scan > 0.4 ? '#059669' : undefined,
                }}
              >
                + Delivery: March 21
              </div>
              <div className="px-2 py-1 text-slate-600 dark:text-slate-300">Owner: Operations</div>
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);
