import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Lock,
  Unlock,
  MoveHorizontal,
  ScanText,
  FileText,
  Layers,
  Scissors,
  ShieldCheck,
  Sparkles,
  Code2,
  QrCode,
  Calculator,
  BookOpen,
  RotateCw,
  Crop,
  Type,
  Palette,
  Diff,
} from 'lucide-react';
import { getToolVisualTheme, type ToolVisualThemeKey } from '../../lib/toolVisualThemes';

interface ToolVisualPreviewProps {
  toolId?: string;
  category?: string;
  toolName?: string;
  className?: string;
}

const WindowFrame: React.FC<{
  title: string;
  hint?: string;
  chromeClass?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, hint, chromeClass = 'bg-slate-50/90 dark:bg-[#0B101B]/90', rightSlot, children }) => (
  <div className="rounded-2xl overflow-hidden border border-slate-200/90 dark:border-[#1F2A3E] bg-white dark:bg-[#101522] shadow-[0_18px_42px_-24px_rgba(15,23,42,0.2)] dark:shadow-[0_20px_50px_-24px_rgba(0,0,0,0.65)]">
    <div
      className={`px-3.5 py-2 border-b border-slate-200/80 dark:border-[#1F2A3E] flex items-center justify-between gap-2 ${chromeClass}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-rose-400/75" />
          <span className="w-2 h-2 rounded-full bg-amber-400/75" />
          <span className="w-2 h-2 rounded-full bg-emerald-400/75" />
        </div>
        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate ml-1">
          {title}
        </span>
      </div>
      {rightSlot || (
        <span className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
          {hint || 'Visual example'}
        </span>
      )}
    </div>
    <div className="p-4">{children}</div>
  </div>
);

/* -------------------------------------------------------------------------- */
/* 1. PDF & Page Studio Previews                                              */
/* -------------------------------------------------------------------------- */

const NormalizePdfPreview: React.FC = () => {
  const [mode, setMode] = useState<'fit' | 'fill'>('fit');

  return (
    <WindowFrame
      title="Page Size Normalizer · Letter / A5 → A4"
      rightSlot={
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-[#1A2235]">
          {(['fit', 'fill'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition cursor-pointer ${
                mode === m
                  ? 'bg-white dark:bg-[#101522] text-rose-600 dark:text-rose-400 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {m === 'fit' ? 'Fit' : 'Fill'}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-4 min-h-[172px]">
        {/* Mixed input pages */}
        <div className="sm:col-span-5 flex items-end justify-center gap-2.5">
          {[
            { label: 'Letter', w: 'w-12', h: 'h-16', tone: 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30' },
            { label: 'Legal', w: 'w-11', h: 'h-24', tone: 'bg-orange-50 dark:bg-orange-500/10 border-orange-200 dark:border-orange-500/30' },
            { label: 'A5', w: 'w-10', h: 'h-14', tone: 'bg-slate-50 dark:bg-slate-800/70 border-slate-300 dark:border-slate-700' },
          ].map((p) => (
            <div key={p.label} className="flex flex-col items-center gap-1.5">
              <div className={`${p.w} ${p.h} rounded-md border ${p.tone} p-1.5 flex flex-col gap-1`}>
                <div className="h-1.5 w-3/4 rounded bg-rose-300/60 dark:bg-rose-400/30" />
                <div className="h-1 w-full rounded bg-slate-200 dark:bg-slate-700" />
                <div className="h-1 w-4/5 rounded bg-slate-200 dark:bg-slate-700" />
              </div>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">{p.label}</span>
            </div>
          ))}
        </div>

        <div className="sm:col-span-1 flex justify-center">
          <div className="w-7 h-7 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400">
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Uniform A4 output */}
        <div className="sm:col-span-5 flex items-end justify-center gap-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="flex flex-col items-center gap-1.5">
              <div className="w-12 h-20 rounded-md border border-rose-400/70 dark:border-rose-400/50 bg-white dark:bg-[#171E2E] p-1 flex flex-col justify-between overflow-hidden shadow-xs">
                <div
                  className={`w-full rounded-sm bg-rose-500/12 dark:bg-rose-400/15 border border-dashed border-rose-300/70 dark:border-rose-400/40 flex flex-col gap-1 p-1 transition-all duration-200 ${
                    mode === 'fill' ? 'h-full' : 'h-4/5 my-auto'
                  }`}
                >
                  <div className="h-1.5 w-3/4 rounded bg-rose-400/60" />
                  <div className="h-1 w-full rounded bg-slate-300/80 dark:bg-slate-600" />
                  <div className="h-1 w-2/3 rounded bg-slate-300/80 dark:bg-slate-600" />
                </div>
              </div>
              <span className="text-[10px] font-mono text-rose-600 dark:text-rose-400 font-medium">A4</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-[#1F2A3E] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span>{mode === 'fit' ? 'Preserves margins without cropping content' : 'Edge-to-edge scaling to fill every sheet'}</span>
        <span className="font-mono text-rose-600 dark:text-rose-400 tabular-nums">210 × 297 mm</span>
      </div>
    </WindowFrame>
  );
};

const MergePdfPreview: React.FC = () => (
  <WindowFrame title="Combine PDFs · 3 Files → 1 Binder" hint="Visual example">
    <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-3 min-h-[168px]">
      <div className="sm:col-span-5 space-y-2">
        {[
          { name: 'cover-page.pdf', pages: '1 pg', color: 'text-rose-600 dark:text-rose-400' },
          { name: 'report-body.pdf', pages: '10 pgs', color: 'text-orange-600 dark:text-orange-400' },
          { name: 'appendix.pdf', pages: '3 pgs', color: 'text-slate-600 dark:text-slate-300' },
        ].map((doc, idx) => (
          <div
            key={doc.name}
            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/80 dark:border-[#1F2A3E]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className={`font-mono text-[10px] font-bold tabular-nums ${doc.color}`}>0{idx + 1}</span>
              <FileText className={`w-3.5 h-3.5 shrink-0 ${doc.color}`} />
              <span className="text-[11px] font-mono text-slate-700 dark:text-slate-200 truncate">{doc.name}</span>
            </div>
            <span className="text-[10px] text-slate-400 tabular-nums shrink-0">{doc.pages}</span>
          </div>
        ))}
      </div>

      <div className="sm:col-span-1 flex justify-center">
        <div className="w-7 h-7 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 flex items-center justify-center text-rose-600 dark:text-rose-400">
          <ArrowRight className="w-3.5 h-3.5" />
        </div>
      </div>

      <div className="sm:col-span-5 rounded-xl bg-rose-50/50 dark:bg-[#17111A] border border-rose-200/80 dark:border-rose-500/25 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
            <Layers className="w-3.5 h-3.5" />
            final-binder.pdf
          </span>
          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">14 pgs</span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className={`h-12 rounded border flex items-end justify-center pb-1 text-[9px] font-mono tabular-nums ${
                n === 1
                  ? 'bg-rose-100/80 dark:bg-rose-500/20 border-rose-300 dark:border-rose-400/40 text-rose-700 dark:text-rose-300'
                  : 'bg-white dark:bg-[#101522] border-slate-200 dark:border-[#24314A] text-slate-400'
              }`}
            >
              {n}
            </div>
          ))}
        </div>
        <div className="text-[10px] text-slate-500 dark:text-slate-400">
          Continuous order · Bookmarks &amp; fonts preserved
        </div>
      </div>
    </div>
  </WindowFrame>
);

const SplitPdfPreview: React.FC = () => (
  <WindowFrame title="Extract & Split Ranges · 1-3, 4-5, 6" hint="Visual example">
    <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-3 min-h-[168px]">
      <div className="sm:col-span-4 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/80 dark:border-[#1F2A3E] p-3 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-medium text-slate-500 dark:text-slate-400">
          <span>source.pdf</span>
          <span className="font-mono tabular-nums">6 pages</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((p) => (
            <div
              key={p}
              className={`h-10 rounded border flex items-center justify-center text-[10px] font-mono font-semibold tabular-nums ${
                p <= 3
                  ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-400'
                  : p <= 5
                  ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-400'
                  : 'bg-sky-50 dark:bg-sky-500/15 border-sky-300 dark:border-sky-500/40 text-sky-700 dark:text-sky-400'
              }`}
            >
              {p}
            </div>
          ))}
        </div>
      </div>

      <div className="sm:col-span-1 flex justify-center">
        <Scissors className="w-4 h-4 text-rose-500" />
      </div>

      <div className="sm:col-span-6 grid grid-cols-3 gap-2">
        {[
          { label: 'Part A', range: 'Pages 1–3', cls: 'border-rose-200 dark:border-rose-500/30 bg-rose-50/60 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300' },
          { label: 'Part B', range: 'Pages 4–5', cls: 'border-amber-200 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300' },
          { label: 'Part C', range: 'Page 6', cls: 'border-sky-200 dark:border-sky-500/30 bg-sky-50/60 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300' },
        ].map((out) => (
          <div key={out.label} className={`rounded-xl border p-2.5 flex flex-col justify-between gap-3 ${out.cls}`}>
            <FileText className="w-4 h-4 opacity-80" />
            <div>
              <div className="text-[11px] font-semibold">{out.label}</div>
              <div className="text-[10px] font-mono opacity-80 tabular-nums">{out.range}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </WindowFrame>
);

const CompressPdfPreview: React.FC = () => {
  const [level, setLevel] = useState(68);
  const simulatedMb = Math.max(0.9, Number((12.4 * (1 - level / 100)).toFixed(1)));
  const reduction = Math.round(((12.4 - simulatedMb) / 12.4) * 100);

  return (
    <WindowFrame title="PDF Compression · Balance Quality & Size" hint="Drag slider">
      <div className="space-y-4 min-h-[168px] flex flex-col justify-between">
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/80 dark:border-[#1F2A3E]">
            <div className="text-[10px] text-slate-500 dark:text-slate-400">Original PDF</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white font-mono tabular-nums mt-0.5">
              12.4 MB
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 mt-2">
              <div className="h-full w-full rounded-full bg-slate-400 dark:bg-slate-500" />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-rose-50/60 dark:bg-rose-500/10 border border-rose-200/80 dark:border-rose-500/25">
            <div className="text-[10px] text-rose-600 dark:text-rose-400">Estimated Output</div>
            <div className="text-xl font-bold text-rose-600 dark:text-rose-300 font-mono tabular-nums mt-0.5">
              {simulatedMb} MB
            </div>
            <div className="h-1.5 w-full rounded-full bg-rose-200/60 dark:bg-rose-500/20 mt-2 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-500 transition-all duration-150"
                style={{ width: `${Math.max(10, 100 - reduction)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-500 dark:text-slate-400">Compression strength</span>
            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              −{reduction}% smaller
            </span>
          </div>
          <input
            type="range"
            min={20}
            max={88}
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
            aria-label="Preview compression strength"
            className="w-full accent-rose-600 cursor-pointer"
          />
        </div>
      </div>
    </WindowFrame>
  );
};

const PdfComparePreview: React.FC = () => (
  <WindowFrame title="Document Diff & Inspection · v1 vs v2" hint="Visual example">
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] font-mono min-h-[168px]">
      <div className="rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/80 dark:border-[#1F2A3E] p-3 space-y-2">
        <div className="text-[10px] font-sans font-semibold text-slate-500 dark:text-slate-400">
          Original · draft-v1.pdf
        </div>
        <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
          <div className="px-2 py-1 rounded">Budget cap: $18,000</div>
          <div className="px-2 py-1 rounded bg-rose-100/80 dark:bg-rose-500/18 text-rose-700 dark:text-rose-300 line-through">
            − Delivery: March 14
          </div>
          <div className="px-2 py-1 rounded">Owner: Operations</div>
        </div>
      </div>

      <div className="rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-emerald-200/80 dark:border-emerald-500/25 p-3 space-y-2">
        <div className="text-[10px] font-sans font-semibold text-emerald-600 dark:text-emerald-400">
          Revised · final-v2.pdf
        </div>
        <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
          <div className="px-2 py-1 rounded">Budget cap: $18,000</div>
          <div className="px-2 py-1 rounded bg-emerald-100/80 dark:bg-emerald-500/18 text-emerald-700 dark:text-emerald-300">
            + Delivery: March 21
          </div>
          <div className="px-2 py-1 rounded">Owner: Operations</div>
        </div>
      </div>
    </div>
  </WindowFrame>
);

const OrganizeRotatePreview: React.FC = () => (
  <WindowFrame title="Visual Page Desk · Reorder & Rotate" hint="Visual example">
    <div className="grid grid-cols-4 gap-2.5 items-center min-h-[168px]">
      {[
        { p: '01', note: 'Cover', rotated: false },
        { p: '02', note: 'Chart (90°)', rotated: true },
        { p: '03', note: 'Tables', rotated: false },
        { p: '04', note: 'Summary', rotated: false },
      ].map((page) => (
        <div
          key={page.p}
          className={`rounded-xl border p-2.5 flex flex-col justify-between gap-3 transition ${
            page.rotated
              ? 'border-rose-300 dark:border-rose-500/40 bg-rose-50/50 dark:bg-rose-500/10'
              : 'border-slate-200/80 dark:border-[#1F2A3E] bg-slate-50/70 dark:bg-[#0C111E]'
          }`}
        >
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">{page.p}</span>
            {page.rotated && <RotateCw className="w-3 h-3 text-rose-500" />}
          </div>
          <div className="h-14 rounded-md bg-white dark:bg-[#141B2D] border border-slate-200/70 dark:border-[#24314A] flex flex-col justify-center gap-1 p-1.5">
            <div className={`h-1.5 rounded ${page.rotated ? 'w-1/2 bg-rose-400/70' : 'w-3/4 bg-slate-300 dark:bg-slate-600'}`} />
            <div className="h-1 w-full rounded bg-slate-200 dark:bg-slate-700" />
            <div className="h-1 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
          </div>
          <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300 truncate">{page.note}</span>
        </div>
      ))}
    </div>
  </WindowFrame>
);

/* -------------------------------------------------------------------------- */
/* 2. Office & Conversion Previews                                            */
/* -------------------------------------------------------------------------- */

const ConversionBridgePreview: React.FC<{ fromLabel: string; toLabel: string; subtitle: string }> = ({
  fromLabel,
  toLabel,
  subtitle,
}) => (
  <WindowFrame
    title={`Conversion Flow · ${fromLabel} → ${toLabel}`}
    chromeClass="bg-sky-50/80 dark:bg-[#0D1424]"
  >
    <div className="space-y-4 min-h-[168px] flex flex-col justify-between">
      <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-3">
        <div className="sm:col-span-5 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/80 dark:border-[#1F2A3E] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-rose-600 dark:text-rose-400">{fromLabel}</span>
            <span className="text-slate-400">Source</span>
          </div>
          <div className="space-y-1.5">
            <div className="h-2.5 w-3/4 rounded bg-slate-300/80 dark:bg-slate-700" />
            <div className="h-2 w-full rounded bg-slate-200/80 dark:bg-slate-800" />
            <div className="h-2 w-5/6 rounded bg-slate-200/80 dark:bg-slate-800" />
          </div>
          <div className="grid grid-cols-3 gap-1.5 pt-0.5">
            <div className="h-5 rounded bg-rose-100/70 dark:bg-rose-500/15" />
            <div className="h-5 rounded bg-rose-100/70 dark:bg-rose-500/15" />
            <div className="h-5 rounded bg-rose-100/70 dark:bg-rose-500/15" />
          </div>
        </div>

        <div className="sm:col-span-1 flex justify-center">
          <div className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        <div className="sm:col-span-5 rounded-xl bg-white dark:bg-[#12192B] border border-blue-200/90 dark:border-blue-500/35 p-3.5 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between text-[10px]">
            <span className="font-semibold text-blue-600 dark:text-blue-400">{toLabel}</span>
            <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-medium">
              <Check className="w-3 h-3" />
              Ready
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="h-2.5 w-2/3 rounded bg-blue-300/80 dark:bg-blue-500/35" />
            <div className="h-2 w-full rounded bg-slate-200/80 dark:bg-slate-800" />
            <div className="h-2 w-11/12 rounded bg-slate-200/80 dark:bg-slate-800" />
          </div>
          <div className="grid grid-cols-2 gap-1.5 pt-0.5">
            <div className="h-5 rounded border border-dashed border-blue-300 dark:border-blue-500/40 bg-blue-50/50 dark:bg-blue-500/10" />
            <div className="h-5 rounded border border-dashed border-blue-300 dark:border-blue-500/40 bg-blue-50/50 dark:bg-blue-500/10" />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>{subtitle}</span>
          <span className="font-mono text-blue-600 dark:text-blue-400">Lossless structure</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-200/80 dark:bg-[#1F2A3E] overflow-hidden">
          <div className="h-full w-full rounded-full bg-gradient-to-r from-blue-600 to-sky-500" />
        </div>
      </div>
    </div>
  </WindowFrame>
);

/* -------------------------------------------------------------------------- */
/* 3. Image & Media Lab Previews                                              */
/* -------------------------------------------------------------------------- */

const ImageComparePreview: React.FC = () => {
  const [split, setSplit] = useState(50);

  return (
    <WindowFrame
      title="Before / After Preview · Interactive Slider"
      chromeClass="bg-emerald-50/70 dark:bg-[#0B1716]"
      hint="Drag line"
    >
      <div className="space-y-2.5">
        <div className="relative h-44 rounded-xl overflow-hidden select-none border border-slate-200/60 dark:border-[#1F2A3E]">
          {/* Original Layer */}
          <svg
            viewBox="0 0 440 200"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full"
            aria-label="Original image example"
          >
            <defs>
              <linearGradient id="ttImgOrig" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0F766E" />
                <stop offset="55%" stopColor="#1D4ED8" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>
            <rect width="440" height="200" fill="url(#ttImgOrig)" />
            <circle cx="310" cy="76" r="28" fill="#FEF3C7" opacity="0.95" />
            <path d="M0 148 L88 86 L168 134 L250 72 L344 132 L440 94 L440 200 L0 200 Z" fill="#0F172A" opacity="0.72" />
            <path d="M0 168 L112 118 L216 164 L318 118 L440 156 L440 200 L0 200 Z" fill="#020617" opacity="0.92" />
          </svg>

          {/* Optimized Clipped Layer */}
          <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 0 0 ${split}%)` }}>
            <svg
              viewBox="0 0 440 200"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 w-full h-full"
              aria-label="Optimized image example"
            >
              <defs>
                <linearGradient id="ttImgOpt" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0D9488" />
                  <stop offset="55%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#D97706" />
                </linearGradient>
              </defs>
              <rect width="440" height="200" fill="url(#ttImgOpt)" />
              <circle cx="310" cy="76" r="28" fill="#FDE68A" opacity="0.92" />
              <path d="M0 148 L88 86 L168 134 L250 72 L344 132 L440 94 L440 200 L0 200 Z" fill="#0F172A" opacity="0.72" />
              <path d="M0 168 L112 118 L216 164 L318 118 L440 156 L440 200 L0 200 Z" fill="#020617" opacity="0.92" />
            </svg>
          </div>

          <span className="pointer-events-none absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-slate-950/75 text-white text-[10px] font-mono tabular-nums">
            Original · 2.4 MB
          </span>
          <span className="pointer-events-none absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-emerald-600/90 text-white text-[10px] font-mono tabular-nums">
            WebP · 240 KB
          </span>

          <div
            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            style={{ left: `${split}%` }}
          >
            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white text-slate-900 shadow-md flex items-center justify-center border border-slate-200">
              <MoveHorizontal className="w-3.5 h-3.5" />
            </div>
          </div>

          <input
            type="range"
            min={12}
            max={88}
            value={split}
            onChange={(e) => setSplit(Number(e.target.value))}
            aria-label="Drag slider to compare original and optimized image"
            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Slide left or right to inspect visual sharpness</span>
          <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">−90% size</span>
        </div>
      </div>
    </WindowFrame>
  );
};

const BackgroundCutoutPreview: React.FC = () => {
  const [bg, setBg] = useState<'alpha' | 'studio' | 'warm'>('alpha');

  return (
    <WindowFrame
      title="Subject Cutout · Background Swap Preview"
      chromeClass="bg-emerald-50/70 dark:bg-[#0B1716]"
      rightSlot={
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-[#1A2235]">
          {([
            { id: 'alpha', label: 'Alpha' },
            { id: 'studio', label: 'Blue' },
            { id: 'warm', label: 'Warm' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBg(opt.id)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition cursor-pointer ${
                bg === opt.id
                  ? 'bg-white dark:bg-[#101522] text-emerald-600 dark:text-emerald-400 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      }
    >
      <div
        className={`h-44 rounded-xl border border-slate-200/80 dark:border-[#1F2A3E] flex items-center justify-center relative overflow-hidden transition-colors duration-200 ${
          bg === 'alpha'
            ? 'tt-checkerboard bg-white dark:bg-[#0C111E]'
            : bg === 'studio'
            ? 'bg-gradient-to-br from-blue-600 to-indigo-700'
            : 'bg-gradient-to-br from-amber-200 to-orange-300'
        }`}
      >
        {/* Minimalist studio product silhouette */}
        <svg viewBox="0 0 180 140" className="w-40 h-32 drop-shadow-md" aria-label="Isolated subject example">
          <ellipse cx="90" cy="122" rx="44" ry="8" fill="#0F172A" opacity="0.22" />
          <rect x="64" y="42" width="52" height="74" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="74" y="24" width="32" height="18" rx="5" fill="#1E293B" />
          <rect x="72" y="64" width="36" height="24" rx="4" fill="#0F172A" opacity="0.08" />
          <circle cx="90" cy="76" r="6" fill="#10B981" opacity="0.85" />
        </svg>
        <span className="absolute bottom-2.5 right-3 text-[10px] font-medium px-2 py-0.5 rounded bg-slate-950/65 text-white">
          {bg === 'alpha' ? 'Transparent PNG' : bg === 'studio' ? 'Studio backdrop' : 'Warm backdrop'}
        </span>
      </div>
    </WindowFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Design Atelier Preview                                                  */
/* -------------------------------------------------------------------------- */

const DesignCropPreview: React.FC = () => {
  const [ratio, setRatio] = useState<'16:9' | '1:1' | '4:5'>('16:9');
  const boxCls =
    ratio === '16:9' ? 'w-56 h-32' : ratio === '1:1' ? 'w-32 h-32' : 'w-28 h-36';

  return (
    <WindowFrame
      title="Canvas Geometry · Ratio & Alignment"
      chromeClass="bg-violet-50/70 dark:bg-[#131022]"
      rightSlot={
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-[#1A2235]">
          {(['16:9', '1:1', '4:5'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRatio(r)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold transition cursor-pointer ${
                ratio === r
                  ? 'bg-white dark:bg-[#101522] text-violet-600 dark:text-violet-400 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      }
    >
      <div className="h-44 rounded-xl bg-slate-50 dark:bg-[#0D0A1A] tt-canvas-dots border border-slate-200/80 dark:border-[#221D3A] flex items-center justify-center relative">
        <div
          className={`${boxCls} rounded-lg border-2 border-violet-500 bg-gradient-to-br from-violet-500/20 via-indigo-500/15 to-sky-400/20 transition-all duration-200 relative grid grid-cols-3 grid-rows-3`}
        >
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="border border-violet-400/25" />
          ))}
          <span className="absolute -top-2.5 left-2 px-1.5 py-0.2 rounded bg-violet-600 text-white text-[9px] font-mono tabular-nums">
            {ratio}
          </span>
        </div>
        <div className="absolute bottom-2.5 left-3 inline-flex items-center gap-3 text-[10px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1"><Crop className="w-3 h-3 text-violet-500" />Rule of thirds</span>
          <span className="inline-flex items-center gap-1"><Palette className="w-3 h-3 text-violet-500" />Color safe</span>
          <span className="inline-flex items-center gap-1"><Type className="w-3 h-3 text-violet-500" />Sharp text</span>
        </div>
      </div>
    </WindowFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Student & Academic Desk Preview                                         */
/* -------------------------------------------------------------------------- */

const StudentNotebookPreview: React.FC = () => (
  <WindowFrame
    title="Assignment & Notes → Clean Printable PDF"
    chromeClass="bg-amber-50/80 dark:bg-[#1A150E]"
    hint="Visual example"
  >
    <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-3 min-h-[168px]">
      {/* Handwritten/phone photo note */}
      <div className="sm:col-span-5 rounded-xl bg-amber-50/75 dark:bg-[#1D170E] border border-amber-200/90 dark:border-amber-500/25 p-3.5 space-y-2 -rotate-1">
        <div className="flex items-center justify-between text-[10px] text-amber-800 dark:text-amber-300 font-semibold">
          <span className="inline-flex items-center gap-1"><BookOpen className="w-3 h-3" />Lecture Note</span>
          <span className="font-mono opacity-75">RAW</span>
        </div>
        <div className="space-y-2 pt-1">
          <div className="h-1.5 w-3/4 rounded bg-amber-900/25 dark:bg-amber-200/30" />
          <div className="h-1.5 w-full rounded bg-amber-900/15 dark:bg-amber-200/20" />
          <div className="h-1.5 w-5/6 rounded bg-amber-900/15 dark:bg-amber-200/20" />
          <div className="h-1.5 w-2/3 rounded bg-amber-900/15 dark:bg-amber-200/20" />
        </div>
      </div>

      <div className="sm:col-span-1 flex justify-center">
        <div className="w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center text-amber-700 dark:text-amber-400">
          <ArrowRight className="w-3.5 h-3.5" />
        </div>
      </div>

      {/* Crisp A4 submission sheet */}
      <div className="sm:col-span-5 rounded-xl bg-white dark:bg-[#141720] border border-slate-200/90 dark:border-[#24314A] p-3.5 space-y-2 shadow-xs">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-semibold text-slate-800 dark:text-slate-100">Assignment Cover · A4</span>
          <span className="font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">&lt; 1 MB</span>
        </div>
        <div className="border-b border-amber-400/50 pb-1.5">
          <div className="h-2 w-1/2 rounded bg-slate-800 dark:bg-slate-200" />
          <div className="h-1.5 w-1/3 rounded bg-amber-500/70 mt-1" />
        </div>
        <div className="space-y-1.5">
          <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-1.5 w-11/12 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-1.5 w-4/5 rounded bg-slate-200 dark:bg-slate-700" />
        </div>
        <div className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
          Portal-ready · Deskewed &amp; crisp
        </div>
      </div>
    </div>
  </WindowFrame>
);

/* -------------------------------------------------------------------------- */
/* 6. OCR Scanner Lab Preview                                                 */
/* -------------------------------------------------------------------------- */

const OcrScanPreview: React.FC = () => (
  <WindowFrame
    title="Optical Text Recognition · Scan → Editable Text"
    chromeClass="bg-cyan-50/80 dark:bg-[#0A161F]"
    hint="Visual example"
  >
    <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-3 min-h-[168px]">
      <div className="sm:col-span-5 h-36 rounded-xl bg-slate-100 dark:bg-[#0B1620] border border-cyan-200/80 dark:border-cyan-500/30 p-3 relative overflow-hidden flex flex-col justify-between">
        <div className="flex items-center justify-between text-[10px] text-cyan-700 dark:text-cyan-400">
          <span className="inline-flex items-center gap-1 font-semibold"><ScanText className="w-3.5 h-3.5" />Scanned PDF</span>
          <span className="font-mono">IMG</span>
        </div>
        <div className="space-y-2 relative z-0">
          <div className="h-2 w-4/5 rounded bg-slate-400/50 dark:bg-slate-600/80" />
          <div className="h-2 w-full rounded bg-slate-300/80 dark:bg-slate-700" />
          <div className="h-2 w-3/4 rounded bg-slate-300/80 dark:bg-slate-700" />
          <div className="h-2 w-5/6 rounded bg-slate-300/80 dark:bg-slate-700" />
        </div>
        {/* Animated cyan scan beam */}
        <div
          aria-hidden="true"
          className="tt-scan-beam pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-cyan-400/0 via-cyan-400/25 to-cyan-400/70 border-b border-cyan-400"
        />
      </div>

      <div className="sm:col-span-1 flex justify-center">
        <div className="w-7 h-7 rounded-full bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-700 dark:text-cyan-400">
          <ArrowRight className="w-3.5 h-3.5" />
        </div>
      </div>

      <div className="sm:col-span-5 h-36 rounded-xl bg-white dark:bg-[#0C1420] border border-cyan-200/80 dark:border-cyan-500/25 p-3 flex flex-col justify-between font-mono text-[10px]">
        <div className="flex items-center justify-between font-sans text-[10px]">
          <span className="font-semibold text-cyan-700 dark:text-cyan-400">Extracted Text</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-medium">Copyable</span>
        </div>
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
          &ldquo;Section 2.1 — Local browser processing keeps sensitive records on your device.&rdquo;
        </p>
        <div className="text-[10px] font-sans text-slate-400">Searchable PDF · TXT output</div>
      </div>
    </div>
  </WindowFrame>
);

/* -------------------------------------------------------------------------- */
/* 7. Security Vault Preview                                                  */
/* -------------------------------------------------------------------------- */

const SecurityVaultPreview: React.FC = () => {
  const [locked, setLocked] = useState(true);

  return (
    <WindowFrame
      title="Privacy Vault · Local Client-Side Protection"
      chromeClass="bg-teal-50/75 dark:bg-[#0B1718]"
      rightSlot={
        <button
          type="button"
          onClick={() => setLocked((v) => !v)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-teal-600 text-white cursor-pointer hover:bg-teal-700 transition"
        >
          {locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
          {locked ? 'Protected' : 'Preview'}
        </button>
      }
    >
      <div className="space-y-3 min-h-[168px] flex flex-col justify-between">
        <div className="flex items-center gap-3.5 p-3.5 rounded-xl bg-teal-50/60 dark:bg-teal-500/10 border border-teal-200/80 dark:border-teal-500/25">
          <div className="w-11 h-11 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            {locked ? <ShieldCheck className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              {locked ? 'Encrypted & Metadata Cleared' : 'Unprotected Draft Document'}
            </div>
            <div className="text-[11px] font-mono text-teal-700 dark:text-teal-300 mt-0.5 truncate">
              {locked ? '•••••••••••• · AES-256 local' : 'confidential-contract.pdf'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-[10px]">
          {[
            { label: 'Zero Upload', val: 'In-browser' },
            { label: 'Entropy', val: locked ? 'Strong' : 'Low' },
            { label: 'Metadata', val: locked ? 'Stripped' : 'Visible' },
          ].map((item) => (
            <div key={item.label} className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/80 dark:border-[#1F2A3E]">
              <div className="text-slate-400">{item.label}</div>
              <div className="font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{item.val}</div>
            </div>
          ))}
        </div>
      </div>
    </WindowFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. Developer Workbench Preview                                             */
/* -------------------------------------------------------------------------- */

const DevWorkbenchPreview: React.FC = () => {
  const [pretty, setPretty] = useState(true);

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-800/90 bg-[#0A0F1D] text-slate-100 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.65)]">
      <div className="px-3.5 py-2 border-b border-slate-800/90 bg-[#0F172A] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300">
          <Code2 className="w-3.5 h-3.5 text-indigo-400" />
          <span>payload.json</span>
        </div>
        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-800/90">
          <button
            type="button"
            onClick={() => setPretty(false)}
            className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer transition ${
              !pretty ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Raw
          </button>
          <button
            type="button"
            onClick={() => setPretty(true)}
            className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer transition ${
              pretty ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Pretty
          </button>
        </div>
      </div>

      <pre className="p-4 text-[11px] font-mono leading-relaxed overflow-x-auto min-h-[168px] flex items-center">
        {pretty ? (
          <code>
            <span className="text-slate-500">{'{'}</span>
            {'\n  '}
            <span className="text-sky-300">&quot;workspace&quot;</span>: <span className="text-emerald-300">&quot;ToolTrack&quot;</span>,
            {'\n  '}
            <span className="text-sky-300">&quot;localOnly&quot;</span>: <span className="text-amber-300">true</span>,
            {'\n  '}
            <span className="text-sky-300">&quot;formats&quot;</span>: [<span className="text-emerald-300">&quot;JSON&quot;</span>, <span className="text-emerald-300">&quot;CSV&quot;</span>, <span className="text-emerald-300">&quot;Base64&quot;</span>],
            {'\n  '}
            <span className="text-sky-300">&quot;valid&quot;</span>: <span className="text-amber-300">true</span>
            {'\n'}
            <span className="text-slate-500">{'}'}</span>
          </code>
        ) : (
          <code className="text-slate-300 break-all whitespace-pre-wrap">
            {`{"workspace":"ToolTrack","localOnly":true,"formats":["JSON","CSV","Base64"],"valid":true}`}
          </code>
        )}
      </pre>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 9. Utility & Everyday Preview                                              */
/* -------------------------------------------------------------------------- */

const UtilityPreview: React.FC<{ toolId?: string }> = ({ toolId }) => {
  if (toolId === 'qr-code-generator' || toolId === 'qr-code-scanner') {
    return (
      <WindowFrame title="QR Code Vector & Scan Preview" chromeClass="bg-sky-50/70 dark:bg-[#0D1322]">
        <div className="flex items-center justify-center gap-6 min-h-[168px]">
          <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-xs">
            <QrCode className="w-24 h-24 text-slate-900" strokeWidth={1.6} />
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="font-semibold text-slate-900 dark:text-white">Crisp SVG / PNG Export</div>
            <p className="text-slate-500 dark:text-slate-400 max-w-[180px] leading-relaxed">
              Generate high-contrast codes for links, Wi-Fi, or text — ready for print.
            </p>
          </div>
        </div>
      </WindowFrame>
    );
  }

  if (toolId === 'text-diff-checker' || toolId === 'markdown-editor' || toolId === 'word-counter' || toolId === 'text-utilities') {
    return (
      <WindowFrame title="Editorial Text & Diff Preview" chromeClass="bg-sky-50/70 dark:bg-[#0D1322]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-h-[168px] text-[11px]">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/80 dark:border-[#1F2A3E] font-mono space-y-1.5 text-slate-600 dark:text-slate-300">
            <div className="text-sky-600 dark:text-sky-400"># Heading</div>
            <div>Write clean **Markdown**</div>
            <div className="text-rose-500">- old draft line</div>
            <div className="text-emerald-600 dark:text-emerald-400">+ polished final line</div>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-[#12192B] border border-slate-200/80 dark:border-[#1F2A3E] flex flex-col justify-between">
            <div className="space-y-1">
              <div className="text-sm font-bold text-slate-900 dark:text-white">Heading</div>
              <p className="text-slate-500 dark:text-slate-400">
                Write clean <strong className="text-slate-800 dark:text-slate-100">Markdown</strong>
              </p>
            </div>
            <div className="inline-flex items-center gap-1.5 text-[10px] text-sky-700 dark:text-sky-400 font-medium">
              <Diff className="w-3.5 h-3.5" />
              Live counts · Instant diff
            </div>
          </div>
        </div>
      </WindowFrame>
    );
  }

  return (
    <WindowFrame title="Quick Instrument · Instant Readout" chromeClass="bg-sky-50/70 dark:bg-[#0D1322]">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 min-h-[168px] items-stretch">
        <div className="sm:col-span-2 p-4 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/80 dark:border-[#1F2A3E] flex flex-col justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700 dark:text-sky-400">
            <Calculator className="w-4 h-4" />
            <span>Zero-latency calculations</span>
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            1,248.50
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Tabular alignment · Copy result in one click
          </div>
        </div>
        <div className="p-4 rounded-xl bg-sky-50/70 dark:bg-sky-500/10 border border-sky-200/80 dark:border-sky-500/25 flex flex-col justify-between">
          <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
            Private &amp; Local
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            Runs instantly in your browser.
          </div>
        </div>
      </div>
    </WindowFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* Main Dispatcher                                                            */
/* -------------------------------------------------------------------------- */

export const ToolVisualPreview: React.FC<ToolVisualPreviewProps> = ({
  toolId,
  category,
  className = '',
}) => {
  const theme = getToolVisualTheme(category, toolId);

  const renderPreview = () => {
    // Specific flagship tool previews
    switch (toolId) {
      case 'normalize-pdf-page-size':
        return <NormalizePdfPreview />;
      case 'merge-pdf':
        return <MergePdfPreview />;
      case 'split-pdf':
        return <SplitPdfPreview />;
      case 'compress-pdf':
      case 'flatten-pdf':
      case 'clean-pdf':
      case 'pdf-submission-compressor':
        return <CompressPdfPreview />;
      case 'pdf-compare':
      case 'pdf-inspector':
        return <PdfComparePreview />;
      case 'organize-pdf':
      case 'rotate-pdf':
      case 'pdf-edit':
        return <OrganizeRotatePreview />;
      case 'word-to-pdf':
        return <ConversionBridgePreview fromLabel="Word (.docx)" toLabel="PDF" subtitle="Fonts, headings & page breaks preserved" />;
      case 'excel-to-pdf':
        return <ConversionBridgePreview fromLabel="Excel (.xlsx)" toLabel="PDF" subtitle="Spreadsheets formatted cleanly to tables" />;
      case 'images-to-pdf':
        return <ConversionBridgePreview fromLabel="JPG / PNG" toLabel="PDF" subtitle="Stitched into a crisp multi-page document" />;
      case 'text-to-pdf':
        return <ConversionBridgePreview fromLabel="Plain Text" toLabel="PDF" subtitle="Clean margins & readable typography" />;
      case 'pdf-to-word':
        return <ConversionBridgePreview fromLabel="PDF" toLabel="Word (.docx)" subtitle="Tables, columns & paragraphs kept editable" />;
      case 'pdf-to-excel':
        return <ConversionBridgePreview fromLabel="PDF" toLabel="Excel (.xlsx)" subtitle="Rows & columns structured into cells" />;
      case 'pdf-to-images':
        return <ConversionBridgePreview fromLabel="PDF" toLabel="JPG / PNG" subtitle="High-DPI page images exported cleanly" />;
      case 'pdf-to-text':
        return <ConversionBridgePreview fromLabel="PDF" toLabel="Plain Text" subtitle="Clean copyable text extracted locally" />;
      case 'image-background-remover':
      case 'image-background-changer':
        return <BackgroundCutoutPreview />;
      case 'image-cropper':
      case 'aspect-ratio-calculator':
        return <DesignCropPreview />;
    }

    // Fallback by visual theme key
    const key: ToolVisualThemeKey = theme.key;
    switch (key) {
      case 'pdf':
        return <NormalizePdfPreview />;
      case 'office':
        return <ConversionBridgePreview fromLabel="PDF Source" toLabel="Office Format" subtitle="Layout & page structure mapped seamlessly" />;
      case 'image':
        return <ImageComparePreview />;
      case 'design':
        return <DesignCropPreview />;
      case 'student':
        return <StudentNotebookPreview />;
      case 'ocr':
        return <OcrScanPreview />;
      case 'security':
        return <SecurityVaultPreview />;
      case 'dev':
      case 'compiler':
        return <DevWorkbenchPreview />;
      case 'utility':
      default:
        return <UtilityPreview toolId={toolId} />;
    }
  };

  return <div className={className}>{renderPreview()}</div>;
};
