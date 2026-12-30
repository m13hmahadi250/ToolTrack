import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Code2,
  PenTool,
  Layers,
  Sliders,
  ArrowUpRight,
  Play,
  MoveHorizontal,
  Check,
  ArrowRight,
  GripVertical,
} from 'lucide-react';

type PreviewTabId = 'python' | 'whiteboard' | 'pdf' | 'image';

interface HeroShowcaseProps {
  onOpenTool: (toolId: string) => void;
}

const PREVIEW_TABS: {
  id: PreviewTabId;
  label: string;
  toolId: string;
  ctaLabel: string;
  fileName: string;
  icon: React.FC<{ className?: string }>;
  accentClass: string;
}[] = [
  {
    id: 'python',
    label: 'Python',
    toolId: 'compiler',
    ctaLabel: 'Open Compiler',
    fileName: 'analysis.py',
    icon: Code2,
    accentClass: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'whiteboard',
    label: 'Whiteboard',
    toolId: 'whiteboard',
    ctaLabel: 'Open Board',
    fileName: 'lecture-board.tt',
    icon: PenTool,
    accentClass: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'pdf',
    label: 'PDF Studio',
    toolId: 'organize-pdf',
    ctaLabel: 'Open Organizer',
    fileName: 'merged-deck.pdf',
    icon: Layers,
    accentClass: 'text-rose-600 dark:text-rose-400',
  },
  {
    id: 'image',
    label: 'Compress',
    toolId: 'image-compressor',
    ctaLabel: 'Open Compressor',
    fileName: 'landscape.jpg',
    icon: Sliders,
    accentClass: 'text-emerald-600 dark:text-emerald-400',
  },
];

/* Compute real damped sine coordinates matching the displayed Python snippet:
   x = np.linspace(0, 6, 60)
   y = np.sin(x) * np.exp(-x * 0.2)
*/
function computeDampedWave() {
  const count = 60;
  const minX = 0;
  const maxX = 6;
  const svgLeft = 10;
  const svgRight = 210;
  const svgTop = 14;
  const svgBottom = 84;
  const yMin = -0.8;
  const yMax = 0.9;

  const toSvgX = (x: number) => svgLeft + ((x - minX) / (maxX - minX)) * (svgRight - svgLeft);
  const toSvgY = (y: number) => svgBottom - ((y - yMin) / (yMax - yMin)) * (svgBottom - svgTop);
  const zeroY = toSvgY(0);

  let peak = { x: 0, y: -Infinity, sx: svgLeft, sy: zeroY };
  const pts: { x: number; y: number; sx: number; sy: number }[] = [];

  for (let i = 0; i < count; i++) {
    const x = minX + (i / (count - 1)) * (maxX - minX);
    const y = Math.sin(x) * Math.exp(-x * 0.2);
    const sx = Number(toSvgX(x).toFixed(2));
    const sy = Number(toSvgY(y).toFixed(2));
    pts.push({ x, y, sx, sy });
    if (y > peak.y) {
      peak = { x, y, sx, sy };
    }
  }

  const linePath = pts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.sx} ${p.sy}`)
    .join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].sx} ${zeroY.toFixed(2)} L ${pts[0].sx} ${zeroY.toFixed(2)} Z`;

  return { linePath, areaPath, zeroY, peak };
}

const PythonPreview: React.FC<{ reduceMotion: boolean }> = ({ reduceMotion }) => {
  const wave = useMemo(() => computeDampedWave(), []);
  const [phase, setPhase] = useState<'running' | 'done'>(reduceMotion ? 'done' : 'running');

  useEffect(() => {
    if (reduceMotion) {
      setPhase('done');
      return;
    }
    setPhase('running');
    const timer = window.setTimeout(() => setPhase('done'), 420);
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  return (
    <div className="h-full flex flex-col bg-[#080D1B] text-slate-100 rounded-xl overflow-hidden border border-slate-800/90 font-mono text-xs shadow-inner">
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#0D1426] border-b border-slate-800/80 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="text-indigo-400 font-medium">analysis.py</span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-400">Python 3.12</span>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-medium transition-colors duration-200 ${
            phase === 'done' ? 'text-emerald-400' : 'text-blue-400'
          }`}
        >
          <Play className={`w-3 h-3 fill-current ${phase === 'running' ? 'animate-pulse' : ''}`} />
          {phase === 'done' ? 'Executed' : 'Running...'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 flex-1 min-h-[260px]">
        {/* Code Pane */}
        <div className="sm:col-span-7 p-3.5 leading-[1.75] text-[12px] sm:text-[12.5px] overflow-x-auto border-b sm:border-b-0 sm:border-r border-slate-800/80">
          {[
            { n: 1, content: <><span className="text-violet-400">import</span> <span className="text-sky-300">numpy</span> <span className="text-violet-400">as</span> <span className="text-sky-300">np</span></> },
            { n: 2, content: <><span className="text-violet-400">import</span> <span className="text-sky-300">matplotlib.pyplot</span> <span className="text-violet-400">as</span> <span className="text-sky-300">plt</span></> },
            { n: 3, content: <span className="text-slate-600">&nbsp;</span> },
            { n: 4, content: <>x = np.linspace(<span className="text-amber-300">0</span>, <span className="text-amber-300">6</span>, <span className="text-amber-300">60</span>)</> },
            { n: 5, content: <>y = np.sin(x) * np.exp(-x * <span className="text-amber-300">0.2</span>)</> },
            { n: 6, content: <span className="text-slate-600">&nbsp;</span> },
            { n: 7, content: <>plt.plot(x, y, color=<span className="text-emerald-300">&quot;#60A5FA&quot;</span>)</> },
            { n: 8, content: <>plt.title(<span className="text-emerald-300">&quot;Damped Wave&quot;</span>)</> },
            { n: 9, content: <><span className="text-sky-300">print</span>(<span className="text-emerald-300">f&quot;Peak: </span>&#123;y.max():.3f&#125;<span className="text-emerald-300">&quot;</span>)</> },
          ].map((line, i) => (
            <motion.div
              key={line.n}
              initial={reduceMotion ? false : { opacity: 0.45, x: -3 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.22, delay: i * 0.028 }}
              className="flex items-start gap-3"
            >
              <span className="w-4 text-right text-slate-600 select-none shrink-0 tabular-nums text-[11px] leading-[1.9]">
                {line.n}
              </span>
              <span className="whitespace-nowrap text-slate-200">{line.content}</span>
            </motion.div>
          ))}
        </div>

        {/* Console + Computed Plot Pane */}
        <div className="sm:col-span-5 p-3.5 bg-[#060A14] flex flex-col justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400 mb-1.5 font-sans font-semibold">
              Output
            </div>
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: phase === 'done' ? 1 : 0.25, y: phase === 'done' ? 0 : 4 }}
              transition={{ duration: 0.25 }}
              className="space-y-1"
            >
              <div className="text-emerald-400 text-xs font-medium tabular-nums">
                &gt; Peak: {wave.peak.y.toFixed(3)}
              </div>
              <div className="text-slate-400 text-[11px] tabular-nums">
                at x = {wave.peak.x.toFixed(2)} · 60 pts plotted
              </div>
            </motion.div>
          </div>

          {/* Exact mathematically computed damped sine plot */}
          <div className="rounded-lg bg-[#0C1324] border border-slate-800/80 p-2.5">
            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1 font-sans">
              <span className="font-medium text-slate-300">Damped Wave</span>
              <span className="font-mono tabular-nums text-sky-400">sin(x)·e⁻⁰·²ˣ</span>
            </div>
            <svg
              viewBox="0 0 220 96"
              className="w-full h-24 overflow-visible"
              aria-label="Mathematically computed damped sine wave plot"
            >
              <defs>
                <linearGradient id="pyPlotFillExact" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {/* Grid lines */}
              <g stroke="#1E293B" strokeWidth="0.9">
                <line x1="10" y1="18" x2="210" y2="18" strokeDasharray="2 3" />
                <line x1="10" y1={wave.zeroY} x2="210" y2={wave.zeroY} stroke="#334155" />
                <line x1="10" y1="80" x2="210" y2="80" strokeDasharray="2 3" />
              </g>
              {/* Animated area fill */}
              <motion.path
                d={wave.areaPath}
                fill="url(#pyPlotFillExact)"
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: phase === 'done' ? 1 : 0 }}
                transition={{ duration: 0.45, delay: 0.2 }}
              />
              {/* Animated curve drawn accurately from formula */}
              <motion.path
                d={wave.linePath}
                fill="none"
                stroke="#60A5FA"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: phase === 'done' ? 1 : 0.08 }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />
              {/* True peak marker */}
              <motion.g
                initial={reduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
                animate={{
                  opacity: phase === 'done' ? 1 : 0,
                  scale: phase === 'done' ? 1 : 0.4,
                }}
                transition={{ duration: 0.26, delay: 0.45 }}
                style={{ transformOrigin: `${wave.peak.sx}px ${wave.peak.sy}px` }}
              >
                <circle
                  cx={wave.peak.sx}
                  cy={wave.peak.sy}
                  r="6"
                  fill="#60A5FA"
                  opacity="0.22"
                />
                <circle
                  cx={wave.peak.sx}
                  cy={wave.peak.sy}
                  r="3.4"
                  fill="#A5B4FC"
                  stroke="#0C1324"
                  strokeWidth="1.5"
                />
              </motion.g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

const WhiteboardPreview: React.FC<{ reduceMotion: boolean }> = ({ reduceMotion }) => (
  <div className="h-full min-h-[282px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1F2A3E] bg-[#FDFEFF] dark:bg-[#0B1120] tt-canvas-dots relative p-4 flex flex-col justify-between">
    {/* Mini Glass Canvas Toolbar */}
    <div className="flex items-center justify-between">
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 dark:bg-[#171E2E]/90 border border-[#E2E8F0] dark:border-white/10 shadow-xs text-[11px] font-medium text-[#475569] dark:text-[#AAB6CC] backdrop-blur-md">
        <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
        <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
        <span className="ml-1 text-[#0F172A] dark:text-[#F8FAFC]">Pen · Smart Ink</span>
      </div>
      <div className="text-[11px] font-mono text-[#475569] dark:text-[#AAB6CC] px-2 py-0.5 rounded bg-white/80 dark:bg-[#171E2E]/80 border border-[#E2E8F0] dark:border-white/10 tabular-nums">
        100%
      </div>
    </div>

    {/* Animated Vector Math & Geometry Illustration */}
    <svg
      viewBox="0 0 440 245"
      className="w-full h-[220px] my-1 overflow-visible"
      aria-label="Illustrative whiteboard math equations and geometry diagram"
    >
      {/* Coordinate Axes + Animated Parabola */}
      <g transform="translate(14, 18)">
        <line x1="16" y1="156" x2="188" y2="156" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        <line x1="100" y1="24" x2="100" y2="184" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" opacity="0.65" />
        <motion.path
          d="M 32 42 Q 100 220 168 42"
          fill="none"
          stroke="#4F46E5"
          strokeWidth="2.6"
          strokeLinecap="round"
          initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
        />
        {/* Animated Tangent Line */}
        <motion.line
          x1="44"
          y1="148"
          x2="162"
          y2="48"
          stroke="#38BDF8"
          strokeWidth="1.9"
          strokeDasharray="5 4"
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.42 }}
        />
        <motion.g
          initial={reduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.3 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25, delay: 0.55 }}
          style={{ transformOrigin: '128px 76px' }}
        >
          <circle cx="128" cy="76" r="4.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5" />
          <text x="137" y="76" fontSize="11.5" fill="#475569" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" className="dark:fill-slate-300">
            P(x₀, y₀)
          </text>
        </motion.g>
        <text x="18" y="16" fontSize="13.5" fill="#4F46E5" fontWeight="600" fontFamily="Manrope Variable, Inter Variable, sans-serif" className="dark:fill-indigo-400">
          f(x) = ax² + bx + c
        </text>
      </g>

      {/* Animated Right Triangle Shape Creation */}
      <motion.g
        transform="translate(238, 102)"
        initial={reduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.38, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
      >
        <motion.polygon
          points="14,90 138,90 138,14"
          fill="rgba(124, 58, 237, 0.09)"
          stroke="#7C3AED"
          strokeWidth="2.2"
          strokeLinejoin="round"
          initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.65, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
        />
        <rect x="126" y="78" width="12" height="12" fill="none" stroke="#7C3AED" strokeWidth="1.5" />
        <text x="76" y="106" fontSize="12" fill="#64748B" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" textAnchor="middle" className="dark:fill-slate-400">
          a
        </text>
        <text x="148" y="55" fontSize="12" fill="#64748B" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" textAnchor="middle" className="dark:fill-slate-400">
          b
        </text>
        <text x="64" y="42" fontSize="12" fill="#7C3AED" fontWeight="600" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" className="dark:fill-violet-400">
          c
        </text>
        <text x="76" y="128" fontSize="12.5" fill="#0F172A" fontWeight="500" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" textAnchor="middle" className="dark:fill-slate-100">
          a² + b² = c²
        </text>
      </motion.g>

      {/* Smoothly Positioned Sticky Note */}
      <motion.g
        initial={reduceMotion ? { opacity: 1, x: 248, y: 14, rotate: 2 } : { opacity: 0, x: 266, y: 2, rotate: 5 }}
        animate={{ opacity: 1, x: 248, y: 14, rotate: 2 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22, delay: 0.35 }}
      >
        <rect
          width="168"
          height="68"
          rx="10"
          fill="#FEF3C7"
          stroke="#F59E0B"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <text x="14" y="24" fontSize="11" fill="#92400E" fontWeight="600" fontFamily="Manrope Variable, Inter Variable, sans-serif">
          Calculus Note
        </text>
        <text x="14" y="48" fontSize="14" fill="#78350F" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" fontWeight="500">
          ∫ e⁻ˣ² dx = √π
        </text>
      </motion.g>
    </svg>

    <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#AAB6CC]">
      <span>Instant ink · Smart snapping guides</span>
      <span className="font-medium text-violet-600 dark:text-violet-400">SVG / PDF export</span>
    </div>
  </div>
);

const INITIAL_PAGES = [
  { id: 'cover', num: '01', title: 'Cover', accent: 'bg-blue-500/20 border-blue-400/50 text-blue-600 dark:text-blue-300' },
  { id: 'body', num: '02', title: 'Analysis', accent: 'bg-rose-500/18 border-rose-400/50 text-rose-600 dark:text-rose-300' },
  { id: 'appendix', num: '03', title: 'Charts', accent: 'bg-indigo-500/18 border-indigo-400/50 text-indigo-600 dark:text-indigo-300' },
];

const PdfPreview: React.FC<{ reduceMotion: boolean }> = ({ reduceMotion }) => {
  const [arranged, setArranged] = useState(false);

  useEffect(() => {
    if (reduceMotion) {
      setArranged(true);
      return;
    }
    const timer = window.setInterval(() => {
      setArranged((v) => !v);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const orderedPages = arranged
    ? [INITIAL_PAGES[0], INITIAL_PAGES[2], INITIAL_PAGES[1]]
    : INITIAL_PAGES;

  return (
    <div className="h-full min-h-[282px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1F2A3E] bg-[#F8FAFC] dark:bg-[#0B1120] p-4 flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
          Organize, Reorder &amp; Merge
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
          <Check className="w-3.5 h-3.5" />
          Vector quality
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 flex-1">
        {/* Animated Reordering Page Strip */}
        <div className="sm:col-span-7 grid grid-cols-3 gap-2">
          {orderedPages.map((pg, idx) => (
            <motion.div
              key={pg.id}
              layout
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="rounded-xl bg-white dark:bg-[#111829] border border-[#E2E8F0] dark:border-[#24314A] p-2.5 flex flex-col justify-between gap-3 shadow-xs"
            >
              <div className="flex items-center justify-between text-[10px] font-mono text-[#475569] dark:text-[#AAB6CC]">
                <span className="tabular-nums font-semibold">P{idx + 1}</span>
                <GripVertical className="w-3 h-3 opacity-50" />
              </div>
              <div className={`h-14 rounded-lg border p-1.5 flex flex-col justify-center gap-1 ${pg.accent}`}>
                <div className="h-1.5 w-3/4 rounded bg-current opacity-60" />
                <div className="h-1 w-full rounded bg-current opacity-30" />
                <div className="h-1 w-2/3 rounded bg-current opacity-30" />
              </div>
              <span className="text-[11px] font-medium text-[#0F172A] dark:text-[#F8FAFC] truncate">
                {pg.title}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Continuous Flow Arrow */}
        <div className="sm:col-span-1 flex justify-center text-[#2563EB] dark:text-[#60A5FA]">
          <div className="w-7 h-7 rounded-full bg-[#EEF2FF] dark:bg-[#172138] border border-[#2563EB]/30 flex items-center justify-center">
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Merged Binder Stack */}
        <div className="sm:col-span-4 rounded-xl bg-white dark:bg-[#111829] border border-blue-200/90 dark:border-blue-500/35 p-3.5 flex flex-col justify-between gap-3 shadow-sm relative">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#2563EB] dark:text-[#60A5FA]">Merged PDF</span>
            <span className="font-mono text-[#475569] dark:text-[#AAB6CC] tabular-nums">3 pgs</span>
          </div>
          <div className="relative h-14 flex items-center justify-center">
            <div className="w-11 h-14 rounded-md bg-indigo-500/15 border border-indigo-400/35 -translate-x-2 rotate-[-6deg]" />
            <div className="w-11 h-14 rounded-md bg-rose-500/15 border border-rose-400/35 translate-x-2 rotate-[6deg] absolute" />
            <div className="w-11 h-14 rounded-md bg-white dark:bg-[#19233A] border border-blue-500/60 shadow-sm absolute flex flex-col justify-center gap-1 p-1.5">
              <div className="h-1.5 w-3/4 rounded bg-blue-500/60" />
              <div className="h-1 w-full rounded bg-slate-300 dark:bg-slate-600" />
              <div className="h-1 w-2/3 rounded bg-slate-300 dark:bg-slate-600" />
            </div>
          </div>
          <div className="text-[10px] font-mono text-[#475569] dark:text-[#AAB6CC] truncate">
            final-deck.pdf · A4
          </div>
        </div>
      </div>

      {/* Signature continuous blue progress bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#AAB6CC]">
          <span>Click &amp; drag thumbnails to reorder pages</span>
          <span className="font-mono font-medium text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
            {arranged ? '01 → 03 → 02' : '01 → 02 → 03'}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1F2A3E] overflow-hidden">
          <div className="h-full w-full rounded-full tt-signature-stroke" />
        </div>
      </div>
    </div>
  );
};

const ImageCompressPreview: React.FC = () => {
  const [split, setSplit] = useState(52);

  return (
    <div className="h-full min-h-[282px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1F2A3E] bg-[#0B101D] p-3 flex flex-col justify-between gap-2.5">
      <div className="relative flex-1 min-h-[210px] rounded-lg overflow-hidden select-none group">
        {/* Base Layer: Original Crisp Scene */}
        <svg
          viewBox="0 0 440 220"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
          aria-label="Original landscape illustration preview"
        >
          <defs>
            <linearGradient id="skyOrig" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="52%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <radialGradient id="sunGlow" cx="68%" cy="44%" r="28%">
              <stop offset="0%" stopColor="#FEF3C7" stopOpacity="1" />
              <stop offset="60%" stopColor="#FBBF24" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="440" height="220" fill="url(#skyOrig)" />
          <circle cx="300" cy="96" r="76" fill="url(#sunGlow)" />
          <circle cx="300" cy="96" r="24" fill="#FEF3C7" />
          <path d="M0 158 L78 96 L154 148 L228 84 L322 146 L392 104 L440 138 L440 220 L0 220 Z" fill="#1E293B" />
          <path d="M0 176 L98 124 L196 174 L288 128 L374 172 L440 146 L440 220 L0 220 Z" fill="#0F172A" />
          <rect y="182" width="440" height="38" fill="#091124" opacity="0.72" />
          <ellipse cx="300" cy="198" rx="68" ry="4" fill="#FDE68A" opacity="0.28" />
        </svg>

        {/* Top Clipped Layer: Optimized Version */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 0 0 ${split}%)` }}
        >
          <svg
            viewBox="0 0 440 220"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full"
            aria-label="Optimized landscape illustration preview"
          >
            <defs>
              <linearGradient id="skyOpt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1D4ED8" />
                <stop offset="55%" stopColor="#4338CA" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            <rect width="440" height="220" fill="url(#skyOpt)" />
            <circle cx="300" cy="96" r="24" fill="#FDE68A" />
            <path d="M0 158 L78 96 L154 148 L228 84 L322 146 L392 104 L440 138 L440 220 L0 220 Z" fill="#1E293B" />
            <path d="M0 176 L98 124 L196 174 L288 128 L374 172 L440 146 L440 220 L0 220 Z" fill="#0F172A" />
            <rect y="182" width="440" height="38" fill="#091124" opacity="0.72" />
            <ellipse cx="300" cy="198" rx="60" ry="3.5" fill="#FDE68A" opacity="0.22" />
          </svg>
        </div>

        {/* Corner labels */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-950/80 text-white text-[11px] font-mono tabular-nums backdrop-blur-xs">
          Original · 2.4 MB
        </div>
        <div className="pointer-events-none absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md bg-emerald-600/90 text-white text-[11px] font-mono tabular-nums backdrop-blur-xs">
          Optimized · 286 KB
        </div>

        {/* Vertical divider line & electric-blue ringed knob */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_12px_rgba(96,165,250,0.85)]"
          style={{ left: `${split}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center border border-blue-400/50 transition-transform duration-150 group-hover:scale-110">
            <MoveHorizontal className="w-4 h-4 text-blue-600" />
          </div>
        </div>

        {/* Accessible range control */}
        <input
          type="range"
          min={12}
          max={88}
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          aria-label="Drag to compare original and optimized image preview"
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        />
      </div>

      <div className="flex items-center justify-between px-1 text-[11px] text-slate-300">
        <span>Drag slider to compare</span>
        <span className="font-mono text-emerald-400 tabular-nums">−88% file size</span>
      </div>
    </div>
  );
};

export const HeroShowcase: React.FC<HeroShowcaseProps> = ({ onOpenTool }) => {
  const [activeTab, setActiveTab] = useState<PreviewTabId>('python');
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const shouldReduceMotion = useReducedMotion() ?? false;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];

  useEffect(() => {
    if (shouldReduceMotion) {
      setTilt({ rotateX: 0, rotateY: 0 });
    }
  }, [shouldReduceMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: Number((-(ry - 0.5) * 3.5).toFixed(2)),
      rotateY: Number(((rx - 0.5) * 4).toFixed(2)),
    });
    if (glowRef.current) {
      glowRef.current.style.setProperty('--mx', `${(rx * 100).toFixed(1)}%`);
      glowRef.current.style.setProperty('--my', `${(ry * 100).toFixed(1)}%`);
    }
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <div
      ref={wrapperRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full"
      style={{ perspective: '1200px' }}
    >
      {/* Subtle atmospheric glow behind showcase */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#2563EB]/20 via-[#4F46E5]/14 to-sky-400/14 blur-2xl opacity-85 dark:opacity-100"
      />

      <motion.div
        animate={{
          rotateX: tilt.rotateX,
          rotateY: tilt.rotateY,
        }}
        transition={{ type: 'spring', stiffness: 190, damping: 24, mass: 0.6 }}
        className="relative rounded-2xl bg-white/95 dark:bg-[#101522]/92 border border-[#E2E8F0] dark:border-white/[0.11] shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] dark:shadow-[0_26px_72px_-18px_rgba(0,0,0,0.72)] overflow-hidden"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Cursor-responsive spotlight overlay inside card */}
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 tt-hero-spotlight opacity-70 mix-blend-screen dark:opacity-55"
        />

        {/* Signature continuous animated blue stroke along top edge */}
        <div aria-hidden="true" className="h-[2px] w-full tt-signature-stroke relative z-30" />

        {/* Top Window Chrome */}
        <div className="relative z-10 px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC]/90 dark:bg-[#0B101B]/90 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
            </div>
            <span className="text-xs font-mono text-[#475569] dark:text-[#AAB6CC] truncate ml-1">
              {currentTab.fileName}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpenTool(currentTab.toolId)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-85"
          >
            <span>{currentTab.ctaLabel}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Interactive Mode Switcher Tabs with continuous blue bottom accent */}
        <div className="relative z-10 px-3 pt-2.5 pb-1 bg-white dark:bg-[#101522]">
          <div
            className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#171E2E] border border-transparent dark:border-white/[0.06]"
            role="tablist"
            aria-label="Product showcase previews"
          >
            {PREVIEW_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] sm:text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-[#0F172A] dark:text-[#F8FAFC]'
                      : 'text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="hero-showcase-tab"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#101522] shadow-xs border border-[#E2E8F0] dark:border-blue-400/35 overflow-hidden"
                    >
                      <span className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-[#2563EB] via-[#60A5FA] to-[#6366F1]" />
                    </motion.span>
                  )}
                  <Icon className={`w-3.5 h-3.5 relative z-10 shrink-0 ${isActive ? tab.accentClass : ''}`} />
                  <span className="relative z-10 hidden sm:inline">{tab.label}</span>
                  <span className="relative z-10 sm:hidden">
                    {tab.label.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Preview Body */}
        <div className="relative z-10 p-3 min-h-[306px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              {activeTab === 'python' && <PythonPreview reduceMotion={shouldReduceMotion} />}
              {activeTab === 'whiteboard' && <WhiteboardPreview reduceMotion={shouldReduceMotion} />}
              {activeTab === 'pdf' && <PdfPreview reduceMotion={shouldReduceMotion} />}
              {activeTab === 'image' && <ImageCompressPreview />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      <p className="text-xs text-[#475569] dark:text-[#AAB6CC] text-center sm:text-right mt-2.5 pr-1">
        Interactive preview · open any workspace for live processing.
      </p>
    </div>
  );
};
