import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Code2,
  PenTool,
  FileText,
  Sliders,
  ArrowUpRight,
  Play,
  MoveHorizontal,
  Check,
} from 'lucide-react';

type PreviewTabId = 'python' | 'whiteboard' | 'pdf' | 'image';

interface HeroShowcaseProps {
  onOpenTool: (toolId: string) => void;
}

const PREVIEW_TABS: {
  id: PreviewTabId;
  label: string;
  toolId: string;
  fileName: string;
  icon: React.FC<{ className?: string }>;
  accentClass: string;
}[] = [
  {
    id: 'python',
    label: 'Python',
    toolId: 'compiler',
    fileName: 'analysis.py',
    icon: Code2,
    accentClass: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'whiteboard',
    label: 'Whiteboard',
    toolId: 'whiteboard',
    fileName: 'lecture-board.tt',
    icon: PenTool,
    accentClass: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'pdf',
    label: 'PDF Studio',
    toolId: 'pdf-to-word',
    fileName: 'proposal.pdf → .docx',
    icon: FileText,
    accentClass: 'text-rose-600 dark:text-rose-400',
  },
  {
    id: 'image',
    label: 'Compress',
    toolId: 'image-compressor',
    fileName: 'landscape.jpg',
    icon: Sliders,
    accentClass: 'text-emerald-600 dark:text-emerald-400',
  },
];

const PythonPreview: React.FC = () => (
  <div className="h-full flex flex-col bg-[#0A0F1D] text-slate-100 rounded-xl overflow-hidden border border-slate-800/90 font-mono text-xs">
    <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#0F172A] border-b border-slate-800/80 text-xs">
      <div className="flex items-center gap-2 text-slate-300">
        <span className="text-indigo-400 font-medium">analysis.py</span>
        <span className="text-slate-600">·</span>
        <span className="text-slate-400">Python 3.12</span>
      </div>
      <span className="inline-flex items-center gap-1.5 text-emerald-400 text-[11px] font-medium">
        <Play className="w-3 h-3 fill-emerald-400" />
        Ran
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
        ].map((line) => (
          <div key={line.n} className="flex items-start gap-3">
            <span className="w-4 text-right text-slate-600 select-none shrink-0 tabular-nums text-[11px] leading-[1.9]">
              {line.n}
            </span>
            <span className="whitespace-nowrap text-slate-200">{line.content}</span>
          </div>
        ))}
      </div>

      {/* Console + Plot Pane */}
      <div className="sm:col-span-5 p-3.5 bg-[#070B14] flex flex-col justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-slate-400 mb-1.5 font-sans font-semibold">
            Output
          </div>
          <div className="text-emerald-400 text-xs font-medium">
            &gt; Peak: 0.779
          </div>
          <div className="text-slate-400 text-[11px] mt-1 tabular-nums">
            Figure rendered · 0 errors
          </div>
        </div>

        {/* Inline SVG Damped Sine Plot */}
        <div className="rounded-lg bg-[#0E1525] border border-slate-800/80 p-2.5">
          <div className="text-[11px] text-slate-300 mb-1 text-center font-sans font-medium">
            Damped Wave
          </div>
          <svg
            viewBox="0 0 220 96"
            className="w-full h-24 overflow-visible"
            aria-label="Illustrative damped sine wave plot"
          >
            <defs>
              <linearGradient id="pyPlotFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {/* Subtle grid lines */}
            <g stroke="#1E293B" strokeWidth="1">
              <line x1="8" y1="16" x2="212" y2="16" />
              <line x1="8" y1="48" x2="212" y2="48" />
              <line x1="8" y1="80" x2="212" y2="80" />
            </g>
            <path
              d="M 8 48 C 24 8, 44 6, 62 48 C 78 82, 98 82, 114 48 C 130 22, 150 22, 166 48 C 180 68, 198 66, 212 48 L 212 88 L 8 88 Z"
              fill="url(#pyPlotFill)"
            />
            <path
              d="M 8 48 C 24 8, 44 6, 62 48 C 78 82, 98 82, 114 48 C 130 22, 150 22, 166 48 C 180 68, 198 66, 212 48"
              fill="none"
              stroke="#60A5FA"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="38" cy="17" r="3.5" fill="#A5B4FC" stroke="#0E1525" strokeWidth="1.5" />
          </svg>
        </div>
      </div>
    </div>
  </div>
);

const WhiteboardPreview: React.FC = () => (
  <div className="h-full min-h-[282px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1F2A3E] bg-[#FDFEFF] dark:bg-[#0D1322] tt-canvas-dots relative p-4 flex flex-col justify-between">
    {/* Mini Canvas Toolbar */}
    <div className="flex items-center justify-between">
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 dark:bg-[#171E2E]/95 border border-[#E2E8F0] dark:border-[#2E3A54] shadow-xs text-[11px] font-medium text-[#475569] dark:text-[#AAB6CC]">
        <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
        <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
        <span className="ml-1 text-[#0F172A] dark:text-[#F8FAFC]">Pen · 2px</span>
      </div>
      <div className="text-[11px] font-mono text-[#475569] dark:text-[#AAB6CC] px-2 py-0.5 rounded bg-white/80 dark:bg-[#171E2E]/80 border border-[#E2E8F0] dark:border-[#2E3A54]">
        100%
      </div>
    </div>

    {/* Vector Math & Geometry Illustration */}
    <svg
      viewBox="0 0 440 245"
      className="w-full h-[220px] my-1 overflow-visible"
      aria-label="Illustrative whiteboard math equations and geometry diagram"
    >
      {/* Coordinate Axes + Parabola */}
      <g transform="translate(14, 18)">
        <line x1="16" y1="156" x2="188" y2="156" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="100" y1="24" x2="100" y2="184" stroke="#64748B" strokeWidth="1.4" strokeLinecap="round" />
        <path
          d="M 32 42 Q 100 220 168 42"
          fill="none"
          stroke="#4F46E5"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Tangent Line */}
        <line
          x1="44"
          y1="148"
          x2="162"
          y2="48"
          stroke="#0EA5E9"
          strokeWidth="1.8"
          strokeDasharray="5 4"
        />
        <circle cx="128" cy="76" r="4.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.5" />
        <text x="137" y="76" fontSize="11.5" fill="#475569" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" className="dark:fill-slate-300">
          P(x₀, y₀)
        </text>
        <text x="18" y="16" fontSize="13.5" fill="#4F46E5" fontWeight="600" fontFamily="Manrope Variable, Inter Variable, sans-serif" className="dark:fill-indigo-400">
          f(x) = ax² + bx + c
        </text>
      </g>

      {/* Right Triangle Annotation */}
      <g transform="translate(238, 102)">
        <polygon
          points="14,90 138,90 138,14"
          fill="rgba(124, 58, 237, 0.08)"
          stroke="#7C3AED"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <rect x="126" y="78" width="12" height="12" fill="none" stroke="#7C3AED" strokeWidth="1.5" />
        <text x="76" y="106" fontSize="12" fill="#64748B" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" textAnchor="middle" className="dark:fill-slate-400">
          a
        </text>
        <text x="148" y="55" fontSize="12" fill="#64748B" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" className="dark:fill-slate-400">
          b
        </text>
        <text x="64" y="42" fontSize="12" fill="#7C3AED" fontWeight="600" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" className="dark:fill-violet-400">
          c
        </text>
        <text x="76" y="128" fontSize="12.5" fill="#0F172A" fontWeight="500" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" textAnchor="middle" className="dark:fill-slate-100">
          a² + b² = c²
        </text>
      </g>

      {/* Handwritten Math Sticky Note */}
      <g transform="translate(248, 14) rotate(2)">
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
      </g>
    </svg>

    <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#AAB6CC]">
      <span>Vector strokes · Infinite pan &amp; zoom</span>
      <span className="font-medium text-violet-600 dark:text-violet-400">SVG / PDF export</span>
    </div>
  </div>
);

const PdfPreview: React.FC = () => (
  <div className="h-full min-h-[282px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1F2A3E] bg-[#F8FAFC] dark:bg-[#0D1322] p-4 flex flex-col justify-between gap-4">
    <div className="flex items-center justify-between">
      <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
        Convert &amp; Standardize Workflow
      </div>
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
        <Check className="w-3.5 h-3.5" />
        Layout preserved
      </span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-11 items-center gap-3 flex-1">
      {/* Source PDF Card */}
      <div className="sm:col-span-5 rounded-xl bg-white dark:bg-[#101522] border border-[#E2E8F0] dark:border-[#1F2A3E] p-3.5 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-rose-600 dark:text-rose-400">PDF Source</span>
          <span className="text-[#475569] dark:text-[#AAB6CC] tabular-nums">12 pages</span>
        </div>
        <div className="space-y-1.5">
          <div className="h-2.5 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
          <div className="h-2 w-full rounded bg-slate-100 dark:bg-slate-800" />
          <div className="h-2 w-5/6 rounded bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="grid grid-cols-3 gap-1 pt-1">
          <div className="h-6 rounded bg-rose-50 dark:bg-rose-500/10 border border-rose-200/70 dark:border-rose-500/20" />
          <div className="h-6 rounded bg-rose-50 dark:bg-rose-500/10 border border-rose-200/70 dark:border-rose-500/20" />
          <div className="h-6 rounded bg-rose-50 dark:bg-rose-500/10 border border-rose-200/70 dark:border-rose-500/20" />
        </div>
        <div className="text-[11px] text-[#475569] dark:text-[#AAB6CC] truncate font-mono">
          research-report.pdf
        </div>
      </div>

      {/* Direction arrow */}
      <div className="sm:col-span-1 flex sm:flex-col items-center justify-center gap-1 text-[#2563EB] dark:text-[#60A5FA]">
        <div className="w-7 h-7 rounded-full bg-[#EEF2FF] dark:bg-[#171E2E] border border-[#2563EB]/25 flex items-center justify-center">
          <ArrowUpRight className="w-3.5 h-3.5 rotate-45 sm:rotate-45" />
        </div>
      </div>

      {/* Output DOCX Card */}
      <div className="sm:col-span-5 rounded-xl bg-white dark:bg-[#101522] border border-blue-200 dark:border-blue-500/30 p-3.5 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-[#2563EB] dark:text-[#60A5FA]">Word (.docx)</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-medium">Editable</span>
        </div>
        <div className="space-y-1.5">
          <div className="h-2.5 w-2/3 rounded bg-blue-200/80 dark:bg-blue-500/30" />
          <div className="h-2 w-full rounded bg-slate-100 dark:bg-slate-800" />
          <div className="h-2 w-11/12 rounded bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <div className="h-6 rounded border border-dashed border-blue-300 dark:border-blue-500/40 bg-blue-50/50 dark:bg-blue-500/10" />
          <div className="h-6 rounded border border-dashed border-blue-300 dark:border-blue-500/40 bg-blue-50/50 dark:bg-blue-500/10" />
        </div>
        <div className="text-[11px] text-[#475569] dark:text-[#AAB6CC] truncate font-mono">
          research-report.docx
        </div>
      </div>
    </div>

    {/* Progress indicator strip */}
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#AAB6CC]">
        <span>Tables, columns &amp; page geometry mapped</span>
        <span className="font-mono font-medium text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">A4 · Ready</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1F2A3E] overflow-hidden">
        <div className="h-full w-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#4F46E5]" />
      </div>
    </div>
  </div>
);

const ImageCompressPreview: React.FC = () => {
  const [split, setSplit] = useState(52);

  return (
    <div className="h-full min-h-[282px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1F2A3E] bg-[#0F172A] p-3 flex flex-col justify-between gap-2.5">
      <div className="relative flex-1 min-h-[210px] rounded-lg overflow-hidden select-none">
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

        {/* Vertical divider line & knob */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_10px_rgba(255,255,255,0.65)]"
          style={{ left: `${split}%` }}
        >
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center border border-slate-200">
            <MoveHorizontal className="w-4 h-4" />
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
  const shouldReduceMotion = useReducedMotion();
  const wrapperRef = useRef<HTMLDivElement>(null);

  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];

  useEffect(() => {
    if (shouldReduceMotion) {
      setTilt({ rotateX: 0, rotateY: 0 });
    }
  }, [shouldReduceMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: Number((-py * 4).toFixed(2)),
      rotateY: Number((px * 4.5).toFixed(2)),
    });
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
        className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#2563EB]/16 via-[#4F46E5]/12 to-sky-400/12 blur-2xl opacity-80 dark:opacity-90"
      />

      <motion.div
        animate={{
          rotateX: tilt.rotateX,
          rotateY: tilt.rotateY,
        }}
        transition={{ type: 'spring', stiffness: 180, damping: 24, mass: 0.6 }}
        className="relative rounded-2xl bg-white/95 dark:bg-[#101522]/95 border border-[#E2E8F0] dark:border-[#1F2A3E] shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_70px_-20px_rgba(0,0,0,0.65)] overflow-hidden"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Top Window Chrome */}
        <div className="px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-[#1F2A3E] bg-[#F8FAFC]/90 dark:bg-[#0B101B]/90 flex items-center justify-between gap-2">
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
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open tool</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Interactive Mode Switcher Tabs */}
        <div className="px-3 pt-2.5 pb-1 bg-white dark:bg-[#101522]">
          <div
            className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#171E2E]"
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
                      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#101522] shadow-xs border border-[#E2E8F0] dark:border-[#2E3A54]"
                    />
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
        <div className="p-3 min-h-[306px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
            >
              {activeTab === 'python' && <PythonPreview />}
              {activeTab === 'whiteboard' && <WhiteboardPreview />}
              {activeTab === 'pdf' && <PdfPreview />}
              {activeTab === 'image' && <ImageCompressPreview />}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      <p className="text-xs text-[#475569] dark:text-[#AAB6CC] text-center sm:text-right mt-2.5 pr-1">
        Illustrative preview · open any tool for live processing.
      </p>
    </div>
  );
};
