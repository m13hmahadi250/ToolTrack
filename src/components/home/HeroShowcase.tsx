import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Code2,
  PenTool,
  Layers,
  Sliders,
  ArrowUpRight,
  Play,
  Pause,
  MoveHorizontal,
  Check,
  ArrowRight,
  GripVertical,
  Sparkles,
  FileText,
} from 'lucide-react';

type PreviewTabId = 'python' | 'whiteboard' | 'pdf' | 'image';

interface HeroShowcaseProps {
  onOpenTool: (toolId: string) => void;
}

const AUTO_SWITCH_MS = 6400;

const PREVIEW_TABS: {
  id: PreviewTabId;
  label: string;
  toolId: string;
  ctaLabel: string;
  fileName: string;
  icon: React.FC<{ className?: string }>;
  accentClass: string;
  progressGradient: string;
  auraGradient: string;
  dotColor: string;
}[] = [
  {
    id: 'python',
    label: 'Python',
    toolId: 'compiler',
    ctaLabel: 'Open Compiler',
    fileName: 'analysis.py',
    icon: Code2,
    accentClass: 'text-indigo-600 dark:text-indigo-400',
    progressGradient: 'from-indigo-500 via-blue-500 to-sky-400',
    auraGradient: 'from-indigo-500/28 via-blue-500/20 to-sky-400/18',
    dotColor: 'bg-indigo-500',
  },
  {
    id: 'whiteboard',
    label: 'Whiteboard',
    toolId: 'whiteboard',
    ctaLabel: 'Open Board',
    fileName: 'lecture-board.tt',
    icon: PenTool,
    accentClass: 'text-violet-600 dark:text-violet-400',
    progressGradient: 'from-violet-500 via-purple-500 to-fuchsia-400',
    auraGradient: 'from-violet-500/28 via-purple-500/20 to-indigo-400/18',
    dotColor: 'bg-violet-500',
  },
  {
    id: 'pdf',
    label: 'PDF Studio',
    toolId: 'organize-pdf',
    ctaLabel: 'Open Organizer',
    fileName: 'merged-deck.pdf',
    icon: Layers,
    accentClass: 'text-rose-600 dark:text-rose-400',
    progressGradient: 'from-rose-500 via-pink-500 to-indigo-500',
    auraGradient: 'from-rose-500/24 via-indigo-500/18 to-amber-400/16',
    dotColor: 'bg-rose-500',
  },
  {
    id: 'image',
    label: 'Compress',
    toolId: 'image-compressor',
    ctaLabel: 'Open Compressor',
    fileName: 'landscape.jpg',
    icon: Sliders,
    accentClass: 'text-emerald-600 dark:text-emerald-400',
    progressGradient: 'from-emerald-500 via-teal-500 to-cyan-400',
    auraGradient: 'from-emerald-500/24 via-cyan-500/18 to-blue-400/16',
    dotColor: 'bg-emerald-500',
  },
];

/* Real damped sine coordinates matching the displayed Python snippet:
   x = np.linspace(0, 6, 60)
   y = np.sin(x) * np.exp(-x * 0.2)
*/
function computeDampedWave() {
  const count = 60;
  const minX = 0;
  const maxX = 6;
  const svgLeft = 12;
  const svgRight = 208;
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

  const linePath = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.sx} ${p.sy}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].sx} ${zeroY.toFixed(2)} L ${pts[0].sx} ${zeroY.toFixed(2)} Z`;

  return { linePath, areaPath, zeroY, peak, pts };
}

/* Smooth animated numeric count-up helper */
function useCountValue(target: number, start: number, active: boolean, durationMs: number, reduceMotion: boolean) {
  const [val, setVal] = useState(reduceMotion ? target : start);

  useEffect(() => {
    if (reduceMotion) {
      setVal(target);
      return;
    }
    if (!active) {
      setVal(start);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(start + (target - start) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, durationMs, reduceMotion, start, target]);

  return val;
}

/* ========================================================================= */
/* 1. PYTHON COMPILER — Live Typing → Scan Execution → Animated Wave Plot    */
/* ========================================================================= */
const PYTHON_LINES = [
  { n: 1, content: <><span className="text-violet-400">import</span> <span className="text-sky-300">numpy</span> <span className="text-violet-400">as</span> <span className="text-sky-300">np</span></> },
  { n: 2, content: <><span className="text-violet-400">import</span> <span className="text-sky-300">matplotlib.pyplot</span> <span className="text-violet-400">as</span> <span className="text-sky-300">plt</span></> },
  { n: 3, content: <span className="text-slate-600">&nbsp;</span> },
  { n: 4, content: <>x = np.linspace(<span className="text-amber-300">0</span>, <span className="text-amber-300">6</span>, <span className="text-amber-300">60</span>)</> },
  { n: 5, content: <>y = np.sin(x) * np.exp(-x * <span className="text-amber-300">0.2</span>)</> },
  { n: 6, content: <span className="text-slate-600">&nbsp;</span> },
  { n: 7, content: <>plt.plot(x, y, color=<span className="text-emerald-300">&quot;#60A5FA&quot;</span>)</> },
  { n: 8, content: <>plt.title(<span className="text-emerald-300">&quot;Damped Wave&quot;</span>)</> },
  { n: 9, content: <><span className="text-sky-300">print</span>(<span className="text-emerald-300">f&quot;Peak: </span>&#123;y.max():.3f&#125;<span className="text-emerald-300">&quot;</span>)</> },
];

const PythonPreview: React.FC<{ reduceMotion: boolean; onStageChange: (stage: string) => void }> = ({
  reduceMotion,
  onStageChange,
}) => {
  const wave = useMemo(() => computeDampedWave(), []);
  const [visibleLines, setVisibleLines] = useState(reduceMotion ? PYTHON_LINES.length : 1);
  const [phase, setPhase] = useState<'typing' | 'running' | 'done'>(reduceMotion ? 'done' : 'typing');
  const peakDisplay = useCountValue(wave.peak.y, 0, phase === 'done', 900, reduceMotion);
  const ptsDisplay = useCountValue(60, 0, phase === 'done', 850, reduceMotion);

  useEffect(() => {
    if (reduceMotion) {
      setVisibleLines(PYTHON_LINES.length);
      setPhase('done');
      onStageChange('Executed');
      return;
    }

    onStageChange('Typing code…');
    setVisibleLines(1);
    setPhase('typing');

    const timers: number[] = [];
    for (let i = 2; i <= PYTHON_LINES.length; i++) {
      timers.push(window.setTimeout(() => setVisibleLines(i), (i - 1) * 195));
    }
    const runAt = PYTHON_LINES.length * 195 + 140;
    timers.push(
      window.setTimeout(() => {
        setPhase('running');
        onStageChange('Executing…');
      }, runAt)
    );
    timers.push(
      window.setTimeout(() => {
        setPhase('done');
        onStageChange('Plot ready');
      }, runAt + 950)
    );

    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [onStageChange, reduceMotion]);

  return (
    <div className="h-full flex flex-col bg-[#080D1B] text-slate-100 rounded-xl overflow-hidden border border-slate-800/90 font-mono text-xs shadow-inner relative">
      {/* Subtle Top Bar */}
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#0D1426] border-b border-slate-800/80 text-xs">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
          <span className="text-indigo-400 font-medium">analysis.py</span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-400">Python 3.12</span>
        </div>
        <motion.span
          key={phase}
          initial={reduceMotion ? false : { opacity: 0, y: -4, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25 }}
          className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
            phase === 'done'
              ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
              : phase === 'running'
              ? 'text-sky-400 bg-sky-500/10 border-sky-500/30'
              : 'text-indigo-300 bg-indigo-500/10 border-indigo-500/30'
          }`}
        >
          {phase === 'done' ? (
            <Check className="w-3 h-3" />
          ) : phase === 'running' ? (
            <span className="w-2.5 h-2.5 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
          ) : (
            <Play className="w-2.5 h-2.5 fill-current" />
          )}
          {phase === 'done' ? 'Executed' : phase === 'running' ? 'Running…' : 'Writing…'}
        </motion.span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 flex-1 min-h-[268px]">
        {/* Code Pane with live line reveal, active gutter bar & execution scan */}
        <div className="sm:col-span-7 p-3.5 leading-[1.78] text-[12px] sm:text-[12.5px] overflow-x-auto border-b sm:border-b-0 sm:border-r border-slate-800/80 relative">
          {/* Execution scanline sweeping down during 'running' */}
          <AnimatePresence>
            {phase === 'running' && !reduceMotion && (
              <motion.div
                initial={{ top: '0%', opacity: 0.95 }}
                animate={{ top: '100%', opacity: 0.2 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.88, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-x-0 h-10 bg-gradient-to-b from-transparent via-indigo-400/25 to-sky-400/10 border-b border-sky-400/60 z-10"
              />
            )}
          </AnimatePresence>

          {PYTHON_LINES.map((line, i) => {
            const isShown = i < visibleLines;
            const isActiveLine = phase === 'typing' && i === visibleLines - 1;
            return (
              <motion.div
                key={line.n}
                initial={reduceMotion ? false : { opacity: 0, x: -6 }}
                animate={{
                  opacity: isShown ? 1 : 0,
                  x: isShown ? 0 : -6,
                }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className={`flex items-start gap-3 px-1.5 -mx-1.5 rounded-md transition-colors duration-200 ${
                  isActiveLine
                    ? 'bg-indigo-500/15 ring-1 ring-indigo-500/25'
                    : phase === 'done' && line.n === 9
                    ? 'bg-emerald-500/10'
                    : ''
                }`}
              >
                <span className="w-4 text-right text-slate-600 select-none shrink-0 tabular-nums text-[11px] leading-[1.95]">
                  {line.n}
                </span>
                <span className="whitespace-nowrap text-slate-200 relative inline-flex items-center">
                  {line.content}
                  {isActiveLine && !reduceMotion && (
                    <motion.span
                      animate={{ opacity: [1, 0, 1] }}
                      transition={{ duration: 0.65, repeat: Infinity }}
                      className="inline-block w-[2px] h-3.5 bg-sky-400 ml-1 rounded-full align-middle"
                    />
                  )}
                </span>
              </motion.div>
            );
          })}
        </div>

        {/* Console + Live Computed Plot Pane */}
        <div className="sm:col-span-5 p-3.5 bg-[#060A14] flex flex-col justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 font-sans font-semibold">
              <span>STDOUT</span>
              {phase === 'done' && (
                <motion.span
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-emerald-400 font-mono lowercase tracking-normal"
                >
                  exit 0 · 42ms
                </motion.span>
              )}
            </div>

            <div className="rounded-lg bg-[#0C1324]/80 border border-slate-800/80 p-2.5 space-y-1 min-h-[62px]">
              <div className="text-[11px] text-slate-500 font-mono">
                $ python analysis.py
              </div>
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{
                  opacity: phase === 'done' ? 1 : phase === 'running' ? 0.5 : 0,
                  y: phase === 'done' ? 0 : 4,
                }}
                transition={{ duration: 0.28 }}
                className="text-emerald-400 text-xs font-semibold tabular-nums"
              >
                {phase === 'running' ? '> Computing linspace…' : `> Peak: ${peakDisplay.toFixed(3)}`}
              </motion.div>
              <motion.div
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: phase === 'done' ? 1 : 0 }}
                transition={{ duration: 0.35, delay: 0.15 }}
                className="text-slate-400 text-[10.5px] tabular-nums"
              >
                at x = {wave.peak.x.toFixed(2)} · {Math.round(ptsDisplay)} pts plotted
              </motion.div>
            </div>
          </div>

          {/* Exact mathematically computed damped sine plot */}
          <div className="rounded-lg bg-[#0C1324] border border-slate-800/80 p-2.5 relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1 font-sans">
              <span className="font-medium text-slate-300">Damped Wave</span>
              <span className="font-mono tabular-nums text-sky-400">sin(x)·e⁻⁰·²ˣ</span>
            </div>
            <svg
              viewBox="0 0 220 96"
              className="w-full h-24 overflow-visible"
              aria-label="Animated damped sine wave plot"
            >
              <defs>
                <linearGradient id="pyPlotFillLive" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.02" />
                </linearGradient>
                <filter id="pyLineGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Animated Grid lines */}
              <g stroke="#1E293B" strokeWidth="0.9">
                <line x1="12" y1="18" x2="208" y2="18" strokeDasharray="2 3" />
                <line x1="12" y1={wave.zeroY} x2="208" y2={wave.zeroY} stroke="#334155" />
                <line x1="12" y1="80" x2="208" y2="80" strokeDasharray="2 3" />
              </g>

              {/* Area fill bloom */}
              <motion.path
                d={wave.areaPath}
                fill="url(#pyPlotFillLive)"
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: phase === 'done' ? 1 : 0 }}
                transition={{ duration: 0.7, delay: 0.25 }}
              />

              {/* Curve drawing smoothly from formula */}
              <motion.path
                d={wave.linePath}
                fill="none"
                stroke="#60A5FA"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#pyLineGlow)"
                initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: phase === 'done' ? 1 : phase === 'running' ? 0.14 : 0 }}
                transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
              />

              {/* True peak marker with live concentric ping + tooltip */}
              <motion.g
                initial={reduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.3 }}
                animate={{
                  opacity: phase === 'done' ? 1 : 0,
                  scale: phase === 'done' ? 1 : 0.3,
                }}
                transition={{ type: 'spring', stiffness: 320, damping: 20, delay: 0.55 }}
                style={{ transformOrigin: `${wave.peak.sx}px ${wave.peak.sy}px` }}
              >
                {!reduceMotion && (
                  <motion.circle
                    cx={wave.peak.sx}
                    cy={wave.peak.sy}
                    r="4"
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth="1.5"
                    animate={{ r: [4, 15], opacity: [0.85, 0] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
                  />
                )}
                <circle
                  cx={wave.peak.sx}
                  cy={wave.peak.sy}
                  r="4"
                  fill="#A5B4FC"
                  stroke="#0C1324"
                  strokeWidth="1.6"
                />
                <g transform={`translate(${wave.peak.sx + 10}, ${Math.max(4, wave.peak.sy - 14)})`}>
                  <rect width="74" height="16" rx="4" fill="#1E293B" stroke="#3B82F6" strokeOpacity="0.45" strokeWidth="0.8" />
                  <text x="37" y="11" textAnchor="middle" fill="#BAE6FD" fontSize="8.5" fontFamily="JetBrains Mono, monospace">
                    peak {wave.peak.y.toFixed(2)}
                  </text>
                </g>
              </motion.g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 2. WHITEBOARD — Animated Pen Drawing → Tangent → Triangle → Sticky Note   */
/* ========================================================================= */
const PARABOLA_PATH = 'M 32 42 Q 100 220 168 42';

const WhiteboardPreview: React.FC<{ reduceMotion: boolean; onStageChange: (stage: string) => void }> = ({
  reduceMotion,
  onStageChange,
}) => {
  const [step, setStep] = useState(reduceMotion ? 4 : 1);
  const [activeSwatch, setActiveSwatch] = useState(0);
  const zoomVal = useCountValue(100, 92, step >= 4, 800, reduceMotion);

  useEffect(() => {
    if (reduceMotion) {
      setStep(4);
      onStageChange('Complete');
      return;
    }
    onStageChange('Drawing curve…');
    setStep(1);
    setActiveSwatch(0);

    const timers = [
      window.setTimeout(() => {
        setStep(2);
        setActiveSwatch(1);
        onStageChange('Snapping tangent…');
      }, 1500),
      window.setTimeout(() => {
        setStep(3);
        setActiveSwatch(2);
        onStageChange('Smart triangle…');
      }, 2800),
      window.setTimeout(() => {
        setStep(4);
        onStageChange('Note pinned');
      }, 4200),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [onStageChange, reduceMotion]);

  const swatches = ['bg-violet-500', 'bg-blue-500', 'bg-emerald-500'];

  return (
    <div className="h-full min-h-[290px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1F2A3E] bg-[#FDFEFF] dark:bg-[#0B1120] tt-canvas-dots relative p-4 flex flex-col justify-between">
      {/* Animated Mini Glass Canvas Toolbar */}
      <div className="flex items-center justify-between relative z-10">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/92 dark:bg-[#171E2E]/92 border border-[#E2E8F0] dark:border-white/10 shadow-xs text-[11px] font-medium text-[#475569] dark:text-[#AAB6CC] backdrop-blur-md">
          {swatches.map((color, idx) => (
            <motion.span
              key={color}
              animate={{
                scale: activeSwatch === idx ? 1.35 : 1,
                opacity: activeSwatch === idx ? 1 : 0.45,
              }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className={`w-2.5 h-2.5 rounded-full ${color} ${
                activeSwatch === idx ? 'ring-2 ring-offset-1 ring-current/30' : ''
              }`}
            />
          ))}
          <motion.span
            key={step}
            initial={reduceMotion ? false : { opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            className="ml-1.5 text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {step === 1 ? 'Pen · Freehand' : step === 2 ? 'Smart Snap' : step === 3 ? 'Shape Engine' : 'Sticky Note'}
          </motion.span>
        </div>
        <div className="text-[11px] font-mono text-[#475569] dark:text-[#AAB6CC] px-2 py-0.5 rounded bg-white/85 dark:bg-[#171E2E]/85 border border-[#E2E8F0] dark:border-white/10 tabular-nums">
          {Math.round(zoomVal)}%
        </div>
      </div>

      {/* Animated Vector Math & Geometry Illustration */}
      <svg
        viewBox="0 0 440 245"
        className="w-full h-[222px] my-1 overflow-visible"
        aria-label="Animated whiteboard math equations and geometry diagram"
      >
        <defs>
          <filter id="wbGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Coordinate Axes + Animated Parabola + Traveling Pen Tip */}
        <g transform="translate(14, 18)">
          <motion.line
            x1="16"
            y1="156"
            x2="188"
            y2="156"
            stroke="#64748B"
            strokeWidth="1.4"
            strokeLinecap="round"
            initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            opacity="0.65"
          />
          <motion.line
            x1="100"
            y1="24"
            x2="100"
            y2="184"
            stroke="#64748B"
            strokeWidth="1.4"
            strokeLinecap="round"
            initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
            opacity="0.65"
          />

          <motion.path
            d={PARABOLA_PATH}
            fill="none"
            stroke="#4F46E5"
            strokeWidth="2.8"
            strokeLinecap="round"
            filter="url(#wbGlow)"
            initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* Live animated pen tip riding along parabola */}
          {!reduceMotion && step === 1 && (
            <motion.circle
              r="4.5"
              fill="#6366F1"
              stroke="#FFFFFF"
              strokeWidth="1.8"
              style={{
                offsetPath: `path('${PARABOLA_PATH}')`,
              }}
              initial={{ offsetDistance: '0%', opacity: 1 }}
              animate={{ offsetDistance: '100%', opacity: [1, 1, 0] }}
              transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
            />
          )}

          {/* Animated Tangent Line */}
          <motion.line
            x1="44"
            y1="148"
            x2="162"
            y2="48"
            stroke="#0EA5E9"
            strokeWidth="2"
            strokeDasharray="5 4"
            initial={reduceMotion ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
            animate={{ pathLength: step >= 2 ? 1 : 0, opacity: step >= 2 ? 1 : 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          />

          {/* Snapped Point P(x0, y0) with pulse ring */}
          <motion.g
            initial={reduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.3 }}
            animate={{ opacity: step >= 2 ? 1 : 0, scale: step >= 2 ? 1 : 0.3 }}
            transition={{ type: 'spring', stiffness: 360, damping: 20, delay: 0.15 }}
            style={{ transformOrigin: '128px 76px' }}
          >
            {!reduceMotion && step >= 2 && (
              <motion.circle
                cx="128"
                cy="76"
                r="5"
                fill="none"
                stroke="#2563EB"
                strokeWidth="1.6"
                animate={{ r: [5, 16], opacity: [0.8, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
              />
            )}
            <circle cx="128" cy="76" r="4.8" fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.6" />
            <text
              x="137"
              y="76"
              fontSize="11.5"
              fill="#475569"
              fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace"
              className="dark:fill-slate-300"
            >
              P(x₀, y₀)
            </text>
          </motion.g>

          <motion.text
            x="18"
            y="16"
            fontSize="13.5"
            fill="#4F46E5"
            fontWeight="600"
            fontFamily="Manrope Variable, Inter Variable, sans-serif"
            className="dark:fill-indigo-400"
            initial={reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.25 }}
          >
            f(x) = ax² + bx + c
          </motion.text>
        </g>

        {/* Animated Right Triangle Shape Creation */}
        <motion.g
          transform="translate(238, 102)"
          initial={reduceMotion ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: step >= 3 ? 1 : 0, scale: step >= 3 ? 1 : 0.9 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        >
          <motion.polygon
            points="14,90 138,90 138,14"
            fill="rgba(124, 58, 237, 0.12)"
            stroke="#7C3AED"
            strokeWidth="2.4"
            strokeLinejoin="round"
            initial={reduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: step >= 3 ? 1 : 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.rect
            x="126"
            y="78"
            width="12"
            height="12"
            fill="rgba(124, 58, 237, 0.16)"
            stroke="#7C3AED"
            strokeWidth="1.6"
            initial={reduceMotion ? { scale: 1 } : { scale: 0 }}
            animate={{ scale: step >= 3 ? 1 : 0 }}
            transition={{ delay: 0.35, type: 'spring', stiffness: 400, damping: 18 }}
          />
          <motion.text
            x="76"
            y="106"
            fontSize="12"
            fill="#64748B"
            fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace"
            textAnchor="middle"
            className="dark:fill-slate-400"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: step >= 3 ? 1 : 0 }}
            transition={{ delay: 0.2 }}
          >
            a
          </motion.text>
          <motion.text
            x="148"
            y="55"
            fontSize="12"
            fill="#64748B"
            fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace"
            textAnchor="middle"
            className="dark:fill-slate-400"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: step >= 3 ? 1 : 0 }}
            transition={{ delay: 0.32 }}
          >
            b
          </motion.text>
          <motion.text
            x="64"
            y="42"
            fontSize="12"
            fill="#7C3AED"
            fontWeight="600"
            fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace"
            className="dark:fill-violet-400"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: step >= 3 ? 1 : 0 }}
            transition={{ delay: 0.44 }}
          >
            c
          </motion.text>
          <motion.text
            x="76"
            y="128"
            fontSize="12.5"
            fill="#0F172A"
            fontWeight="600"
            fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace"
            textAnchor="middle"
            className="dark:fill-slate-100"
            initial={reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
            animate={{ opacity: step >= 3 ? 1 : 0, y: step >= 3 ? 0 : 6 }}
            transition={{ delay: 0.55, duration: 0.35 }}
          >
            a² + b² = c²
          </motion.text>
        </motion.g>

        {/* Smoothly Dropped Sticky Note with Spring Bounce */}
        <motion.g
          initial={reduceMotion ? { opacity: 1, x: 248, y: 14, rotate: 2 } : { opacity: 0, x: 274, y: -14, rotate: 9, scale: 0.85 }}
          animate={{
            opacity: step >= 4 ? 1 : 0,
            x: 248,
            y: step >= 4 ? 14 : -14,
            rotate: step >= 4 ? 2 : 9,
            scale: step >= 4 ? 1 : 0.85,
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        >
          <rect
            width="170"
            height="70"
            rx="11"
            fill="#FEF3C7"
            stroke="#F59E0B"
            strokeOpacity="0.55"
            strokeWidth="1.4"
          />
          <circle cx="85" cy="2" r="4" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.5" />
          <text x="14" y="25" fontSize="11" fill="#92400E" fontWeight="700" fontFamily="Manrope Variable, Inter Variable, sans-serif">
            Calculus Note
          </text>
          <text x="14" y="50" fontSize="14.5" fill="#78350F" fontFamily="JetBrains Mono Variable, JetBrains Mono, monospace" fontWeight="600">
            ∫ e⁻ˣ² dx = √π
          </text>
        </motion.g>
      </svg>

      <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#AAB6CC] relative z-10">
        <span>Auto-detected contrast ink · Smart snapping guides</span>
        <span className="font-medium text-violet-600 dark:text-violet-400">SVG / PDF export</span>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 3. PDF STUDIO — Animated Reorder → Transfer Packets → Merge → Optimize    */
/* ========================================================================= */
const INITIAL_PAGES = [
  { id: 'cover', num: '01', title: 'Cover', accent: 'bg-blue-500/20 border-blue-400/50 text-blue-600 dark:text-blue-300', dot: 'bg-blue-500' },
  { id: 'body', num: '02', title: 'Analysis', accent: 'bg-rose-500/18 border-rose-400/50 text-rose-600 dark:text-rose-300', dot: 'bg-rose-500' },
  { id: 'appendix', num: '03', title: 'Charts', accent: 'bg-indigo-500/18 border-indigo-400/50 text-indigo-600 dark:text-indigo-300', dot: 'bg-indigo-500' },
];

const PdfPreview: React.FC<{ reduceMotion: boolean; onStageChange: (stage: string) => void }> = ({
  reduceMotion,
  onStageChange,
}) => {
  const [stage, setStage] = useState<'sort' | 'transfer' | 'merged'>(reduceMotion ? 'merged' : 'sort');
  const [arranged, setArranged] = useState(reduceMotion);
  const sizeKb = useCountValue(612, 4800, stage === 'merged', 950, reduceMotion);

  useEffect(() => {
    if (reduceMotion) {
      setArranged(true);
      setStage('merged');
      onStageChange('Merged · −87%');
      return;
    }

    onStageChange('Reordering pages…');
    setArranged(false);
    setStage('sort');

    const timers = [
      window.setTimeout(() => setArranged(true), 850),
      window.setTimeout(() => {
        setStage('transfer');
        onStageChange('Merging stream…');
      }, 2100),
      window.setTimeout(() => {
        setStage('merged');
        onStageChange('Merged · −87%');
      }, 3600),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [onStageChange, reduceMotion]);

  const orderedPages = arranged
    ? [INITIAL_PAGES[0], INITIAL_PAGES[2], INITIAL_PAGES[1]]
    : INITIAL_PAGES;

  return (
    <div className="h-full min-h-[290px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1F2A3E] bg-[#F8FAFC] dark:bg-[#0B1120] p-4 flex flex-col justify-between gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
          <FileText className="w-3.5 h-3.5 text-rose-500" />
          <span>Organize, Merge &amp; Optimize</span>
        </div>
        <motion.span
          key={stage}
          initial={reduceMotion ? false : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
            stage === 'merged'
              ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
              : 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/25'
          }`}
        >
          {stage === 'merged' ? <Check className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
          {stage === 'merged' ? 'Vector intact' : stage === 'transfer' ? 'Merging…' : 'Sorting'}
        </motion.span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3 flex-1">
        {/* Animated Reordering Page Strip */}
        <div className="sm:col-span-7 grid grid-cols-3 gap-2">
          {orderedPages.map((pg, idx) => {
            const isHighlighted = !reduceMotion && stage === 'sort' && pg.id === 'appendix';
            return (
              <motion.div
                key={pg.id}
                layout
                animate={{
                  y: isHighlighted ? -7 : stage === 'transfer' ? [0, -3, 0] : 0,
                  scale: isHighlighted ? 1.06 : 1,
                  rotate: isHighlighted ? -2 : 0,
                }}
                transition={{
                  layout: { type: 'spring', stiffness: 300, damping: 24 },
                  y: { duration: 0.45, delay: stage === 'transfer' ? idx * 0.12 : 0 },
                  scale: { type: 'spring', stiffness: 320, damping: 22 },
                }}
                className={`rounded-xl bg-white dark:bg-[#111829] border p-2.5 flex flex-col justify-between gap-3 transition-shadow ${
                  isHighlighted
                    ? 'border-indigo-400 dark:border-indigo-400 shadow-[0_12px_28px_-10px_rgba(99,102,241,0.45)] ring-2 ring-indigo-500/20'
                    : 'border-[#E2E8F0] dark:border-[#24314A] shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-[#475569] dark:text-[#AAB6CC]">
                  <span className="tabular-nums font-semibold">P{idx + 1}</span>
                  <GripVertical className="w-3 h-3 opacity-60" />
                </div>
                <div className={`h-14 rounded-lg border p-1.5 flex flex-col justify-center gap-1 ${pg.accent}`}>
                  <div className="h-1.5 w-3/4 rounded bg-current opacity-70" />
                  <div className="h-1 w-full rounded bg-current opacity-35" />
                  <div className="h-1 w-2/3 rounded bg-current opacity-35" />
                </div>
                <span className="text-[11px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  {pg.title}
                </span>
              </motion.div>
            );
          })}
        </div>

        {/* Continuous Flow Arrow with Traveling Data Packets */}
        <div className="sm:col-span-1 flex justify-center relative">
          <div className="w-7 h-7 rounded-full bg-[#EEF2FF] dark:bg-[#172138] border border-[#2563EB]/35 flex items-center justify-center text-[#2563EB] dark:text-[#60A5FA] relative z-10">
            <motion.div
              animate={!reduceMotion && stage === 'transfer' ? { x: [-2, 3, -2] } : { x: 0 }}
              transition={{ duration: 0.55, repeat: stage === 'transfer' ? Infinity : 0 }}
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.div>
          </div>
          {!reduceMotion && stage === 'transfer' && (
            <>
              {[0, 0.25, 0.5].map((delay, i) => (
                <motion.span
                  key={i}
                  initial={{ x: -24, opacity: 0, scale: 0.6 }}
                  animate={{ x: 26, opacity: [0, 1, 0], scale: [0.6, 1.15, 0.6] }}
                  transition={{ duration: 0.75, delay, repeat: Infinity, ease: 'easeInOut' }}
                  className={`absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full pointer-events-none ${INITIAL_PAGES[i].dot}`}
                />
              ))}
            </>
          )}
        </div>

        {/* Merged Binder Stack with Live Size Counter */}
        <motion.div
          animate={{
            scale: stage === 'merged' && !reduceMotion ? [1, 1.045, 1] : 1,
          }}
          transition={{ duration: 0.45 }}
          className={`sm:col-span-4 rounded-xl bg-white dark:bg-[#111829] border p-3.5 flex flex-col justify-between gap-2.5 shadow-sm relative overflow-hidden ${
            stage === 'merged'
              ? 'border-emerald-400/70 dark:border-emerald-500/45 shadow-[0_12px_30px_-14px_rgba(16,185,129,0.4)]'
              : 'border-blue-200/90 dark:border-blue-500/35'
          }`}
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#2563EB] dark:text-[#60A5FA]">Merged PDF</span>
            <span className="font-mono text-[#475569] dark:text-[#AAB6CC] tabular-nums">3 pgs</span>
          </div>

          <div className="relative h-14 flex items-center justify-center">
            <motion.div
              animate={{
                x: stage === 'merged' ? -3 : -12,
                rotate: stage === 'merged' ? -3 : -10,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="w-11 h-14 rounded-md bg-indigo-500/18 border border-indigo-400/40 absolute"
            />
            <motion.div
              animate={{
                x: stage === 'merged' ? 3 : 12,
                rotate: stage === 'merged' ? 3 : 10,
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="w-11 h-14 rounded-md bg-rose-500/18 border border-rose-400/40 absolute"
            />
            <motion.div
              animate={{
                scale: stage === 'merged' ? 1 : 0.94,
                y: stage === 'merged' ? 0 : -2,
              }}
              transition={{ type: 'spring', stiffness: 300, damping: 22 }}
              className="w-11 h-14 rounded-md bg-white dark:bg-[#19233A] border border-blue-500/65 shadow-sm absolute flex flex-col justify-center gap-1 p-1.5"
            >
              <div className="h-1.5 w-3/4 rounded bg-blue-500/70" />
              <div className="h-1 w-full rounded bg-slate-300 dark:bg-slate-600" />
              <div className="h-1 w-2/3 rounded bg-slate-300 dark:bg-slate-600" />
              {stage === 'merged' && (
                <motion.div
                  initial={reduceMotion ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs"
                >
                  <Check className="w-2.5 h-2.5" strokeWidth={3} />
                </motion.div>
              )}
            </motion.div>
          </div>

          <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
            <span className="text-[#475569] dark:text-[#AAB6CC] truncate">final-deck.pdf</span>
            <span
              className={`font-semibold ${
                stage === 'merged' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {sizeKb >= 1000 ? `${(sizeKb / 1000).toFixed(1)} MB` : `${Math.round(sizeKb)} KB`}
            </span>
          </div>
        </motion.div>
      </div>

      {/* Live Progress Track */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#AAB6CC]">
          <span>
            {stage === 'sort'
              ? 'Swapping page sequence automatically…'
              : stage === 'transfer'
              ? 'Bundling vector streams & fonts…'
              : 'Saved 87% size with crisp text intact'}
          </span>
          <span className="font-mono font-semibold text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
            {arranged ? '01 → 03 → 02' : '01 → 02 → 03'}
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1F2A3E] overflow-hidden">
          <motion.div
            initial={reduceMotion ? { width: '100%' } : { width: '18%' }}
            animate={{
              width: stage === 'sort' ? '34%' : stage === 'transfer' ? '72%' : '100%',
            }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full bg-gradient-to-r from-rose-500 via-indigo-500 to-emerald-500"
          />
        </div>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* 4. IMAGE COMPRESS — Auto-Sweep Scanner + Shimmering Landscape + Savings   */
/* ========================================================================= */
const ImageCompressPreview: React.FC<{ reduceMotion: boolean; onStageChange: (stage: string) => void }> = ({
  reduceMotion,
  onStageChange,
}) => {
  const [split, setSplit] = useState(50);
  const [userDragging, setUserDragging] = useState(false);
  const kbDisplay = useCountValue(286, 2400, true, 1800, reduceMotion);
  const pctDisplay = useCountValue(88, 0, true, 1800, reduceMotion);

  // Smooth auto-sweep back and forth until user manually drags
  useEffect(() => {
    if (reduceMotion || userDragging) {
      onStageChange(userDragging ? 'Manual compare' : 'Saved −88%');
      return;
    }

    onStageChange('Scanning pixels…');
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const elapsed = (now - t0) / 1000;
      // Smooth sine sweep between 20% and 80%
      const pos = 50 + Math.sin(elapsed * 1.15 - Math.PI / 2) * 30;
      setSplit(pos);
      if (elapsed > 2.2) {
        onStageChange('Saved −88%');
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onStageChange, reduceMotion, userDragging]);

  return (
    <div className="h-full min-h-[290px] rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-[#1F2A3E] bg-[#0B101D] p-3 flex flex-col justify-between gap-2.5">
      <div className="relative flex-1 min-h-[214px] rounded-lg overflow-hidden select-none group">
        {/* Base Layer: Original Crisp Scene with subtle living stars & sun shimmer */}
        <svg
          viewBox="0 0 440 220"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full"
          aria-label="Original landscape illustration preview"
        >
          <defs>
            <linearGradient id="skyOrigLive" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="52%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <radialGradient id="sunGlowLive" cx="68%" cy="44%" r="30%">
              <stop offset="0%" stopColor="#FEF3C7" stopOpacity="1" />
              <stop offset="60%" stopColor="#FBBF24" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="440" height="220" fill="url(#skyOrigLive)" />
          {/* Gentle twinkling sky stars */}
          {!reduceMotion && [
            [48, 36, 1.3, 0],
            [112, 24, 1.6, 0.4],
            [168, 52, 1.1, 0.8],
            [236, 28, 1.5, 0.2],
            [382, 42, 1.4, 0.6],
          ].map(([cx, cy, r, delay], i) => (
            <motion.circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill="#FEF3C7"
              animate={{ opacity: [0.25, 0.95, 0.25], scale: [0.85, 1.25, 0.85] }}
              transition={{ duration: 2.2, delay, repeat: Infinity, ease: 'easeInOut' }}
            />
          ))}
          <motion.circle
            cx="300"
            cy="96"
            r="76"
            fill="url(#sunGlowLive)"
            animate={reduceMotion ? undefined : { r: [72, 82, 72] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <circle cx="300" cy="96" r="24" fill="#FEF3C7" />
          <path d="M0 158 L78 96 L154 148 L228 84 L322 146 L392 104 L440 138 L440 220 L0 220 Z" fill="#1E293B" />
          <path d="M0 176 L98 124 L196 174 L288 128 L374 172 L440 146 L440 220 L0 220 Z" fill="#0F172A" />
          <rect y="182" width="440" height="38" fill="#091124" opacity="0.72" />
          <motion.ellipse
            cx="300"
            cy="198"
            rx="68"
            ry="4"
            fill="#FDE68A"
            opacity="0.32"
            animate={reduceMotion ? undefined : { rx: [58, 76, 58], opacity: [0.2, 0.42, 0.2] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          />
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
              <linearGradient id="skyOptLive" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1D4ED8" />
                <stop offset="55%" stopColor="#4338CA" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
            </defs>
            <rect width="440" height="220" fill="url(#skyOptLive)" />
            <circle cx="300" cy="96" r="24" fill="#FDE68A" />
            <path d="M0 158 L78 96 L154 148 L228 84 L322 146 L392 104 L440 138 L440 220 L0 220 Z" fill="#1E293B" />
            <path d="M0 176 L98 124 L196 174 L288 128 L374 172 L440 146 L440 220 L0 220 Z" fill="#0F172A" />
            <rect y="182" width="440" height="38" fill="#091124" opacity="0.72" />
            <ellipse cx="300" cy="198" rx="60" ry="3.5" fill="#FDE68A" opacity="0.22" />
          </svg>
        </div>

        {/* Corner Live Badges */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md bg-slate-950/80 text-white text-[11px] font-mono tabular-nums backdrop-blur-xs border border-white/10">
          Original · 2.4 MB
        </div>
        <div className="pointer-events-none absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md bg-emerald-600/92 text-white text-[11px] font-mono tabular-nums backdrop-blur-xs border border-emerald-300/35 shadow-sm">
          Optimized · {kbDisplay >= 1000 ? `${(kbDisplay / 1000).toFixed(2)} MB` : `${Math.round(kbDisplay)} KB`}
        </div>

        {/* Glowing Vertical Divider & Scanner Handle */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_16px_rgba(52,211,153,0.95)]"
          style={{ left: `${split}%` }}
        >
          <div className="absolute inset-y-0 -left-5 w-10 bg-gradient-to-r from-transparent via-emerald-300/20 to-transparent" />
          <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center border border-emerald-400/70 transition-transform duration-150 group-hover:scale-110">
            <MoveHorizontal className="w-4 h-4 text-emerald-600" />
          </div>
        </div>

        {/* Accessible Range Control */}
        <input
          type="range"
          min={12}
          max={88}
          value={split}
          onPointerDown={() => setUserDragging(true)}
          onChange={(e) => {
            setUserDragging(true);
            setSplit(Number(e.target.value));
          }}
          aria-label="Drag to compare original and optimized image preview"
          className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        />
      </div>

      {/* Live Savings Bar */}
      <div className="space-y-1.5 px-1">
        <div className="flex items-center justify-between text-[11px] text-slate-300">
          <span>{userDragging ? 'Manual compare active' : 'Auto-comparing · drag slider anytime'}</span>
          <span className="font-mono font-semibold text-emerald-400 tabular-nums">
            −{Math.round(pctDisplay)}% file size
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <motion.div
            initial={reduceMotion ? { width: '12%' } : { width: '100%' }}
            animate={{ width: '12%' }}
            transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
          />
        </div>
      </div>
    </div>
  );
};

/* ========================================================================= */
/* MAIN HERO SHOWCASE — Auto-Cycling 4-Tab Interactive Preview Stage         */
/* ========================================================================= */
export const HeroShowcase: React.FC<HeroShowcaseProps> = ({ onOpenTool }) => {
  const [activeTab, setActiveTab] = useState<PreviewTabId>('python');
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [stageText, setStageText] = useState('Typing code…');
  const [cycleKey, setCycleKey] = useState(0);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const shouldReduceMotion = useReducedMotion() ?? false;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) || PREVIEW_TABS[0];
  const autoRunning = !shouldReduceMotion && !isPaused && !isHovered;

  const handleStageChange = useCallback((stage: string) => {
    setStageText(stage);
  }, []);

  // Auto-advance through all 4 tabs smoothly
  useEffect(() => {
    if (!autoRunning) return;
    const timer = window.setTimeout(() => {
      setActiveTab((prev) => {
        const idx = PREVIEW_TABS.findIndex((t) => t.id === prev);
        return PREVIEW_TABS[(idx + 1) % PREVIEW_TABS.length].id;
      });
      setCycleKey((k) => k + 1);
    }, AUTO_SWITCH_MS);
    return () => window.clearTimeout(timer);
  }, [activeTab, autoRunning, cycleKey]);

  useEffect(() => {
    if (shouldReduceMotion) {
      setTilt({ rotateX: 0, rotateY: 0 });
    }
  }, [shouldReduceMotion]);

  const handleSelectTab = (id: PreviewTabId) => {
    setActiveTab(id);
    setCycleKey((k) => k + 1);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !wrapperRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: Number((-(ry - 0.5) * 4).toFixed(2)),
      rotateY: Number(((rx - 0.5) * 4.5).toFixed(2)),
    });
    if (glowRef.current) {
      glowRef.current.style.setProperty('--mx', `${(rx * 100).toFixed(1)}%`);
      glowRef.current.style.setProperty('--my', `${(ry * 100).toFixed(1)}%`);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <div
      ref={wrapperRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full"
      style={{ perspective: '1200px' }}
    >
      {/* Dynamic color-matched atmospheric glow that smoothly crossfades per active tab */}
      <motion.div
        key={`aura-${activeTab}`}
        aria-hidden="true"
        initial={shouldReduceMotion ? { opacity: 0.9 } : { opacity: 0.45, scale: 0.96 }}
        animate={{ opacity: 0.95, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className={`pointer-events-none absolute -inset-5 rounded-[30px] bg-gradient-to-tr ${currentTab.auraGradient} blur-2xl`}
      />

      <motion.div
        animate={{
          rotateX: tilt.rotateX,
          rotateY: tilt.rotateY,
        }}
        transition={{ type: 'spring', stiffness: 180, damping: 22, mass: 0.65 }}
        className="relative rounded-2xl bg-white/95 dark:bg-[#101522]/94 border border-[#E2E8F0] dark:border-white/[0.12] shadow-[0_26px_64px_-20px_rgba(15,23,42,0.22)] dark:shadow-[0_28px_78px_-18px_rgba(0,0,0,0.78)] overflow-hidden"
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* Cursor-responsive spotlight overlay inside card */}
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 tt-hero-spotlight opacity-75 mix-blend-screen dark:opacity-60"
        />

        {/* Signature animated top gradient accent bar */}
        <div aria-hidden="true" className="h-[2.5px] w-full tt-signature-stroke relative z-30" />

        {/* Top Window Chrome with Live Stage & Play/Pause Auto-Cycle Toggle */}
        <div className="relative z-10 px-3.5 py-2.5 border-b border-[#E2E8F0] dark:border-white/[0.08] bg-[#F8FAFC]/92 dark:bg-[#0B101B]/92 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400/85" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/85" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/85" />
            </div>

            <AnimatePresence mode="wait">
              <motion.span
                key={currentTab.fileName}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: 0.22 }}
                className="text-xs font-mono text-[#0F172A] dark:text-[#E2E8F0] font-medium truncate ml-1"
              >
                {currentTab.fileName}
              </motion.span>
            </AnimatePresence>

            <span className="hidden md:inline-flex items-center gap-1.5 text-[10.5px] font-medium text-[#475569] dark:text-[#94A3B8] pl-1.5 border-l border-[#CBD5E1] dark:border-white/10 truncate">
              <span className={`w-1.5 h-1.5 rounded-full ${currentTab.dotColor} ${autoRunning ? 'animate-pulse' : ''}`} />
              <AnimatePresence mode="wait">
                <motion.span
                  key={stageText}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 2 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -2 }}
                  transition={{ duration: 0.18 }}
                  className="truncate"
                >
                  {stageText}
                </motion.span>
              </AnimatePresence>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!shouldReduceMotion && (
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                title={isPaused ? 'Resume auto preview' : 'Pause auto preview'}
                aria-label={isPaused ? 'Resume auto preview' : 'Pause auto preview'}
                className="w-6.5 h-6.5 rounded-lg flex items-center justify-center text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition cursor-pointer"
              >
                {isPaused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenTool(currentTab.toolId)}
              className="group inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:opacity-85 whitespace-nowrap cursor-pointer transition"
            >
              <span>{currentTab.ctaLabel}</span>
              <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>

        {/* Interactive Mode Switcher Tabs with Animated Progress Bar */}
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
                  onClick={() => handleSelectTab(tab.id)}
                  className={`relative flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] sm:text-xs font-medium transition cursor-pointer whitespace-nowrap overflow-hidden ${
                    isActive
                      ? 'text-[#0F172A] dark:text-[#F8FAFC]'
                      : 'text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="hero-showcase-tab"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#101522] shadow-xs border border-[#E2E8F0] dark:border-white/15 overflow-hidden"
                    >
                      {/* Animated auto-switch progress bar */}
                      <span className="absolute inset-x-0 bottom-0 h-[2.5px] bg-black/[0.05] dark:bg-white/[0.08]">
                        {autoRunning ? (
                          <motion.span
                            key={`prog-${activeTab}-${cycleKey}`}
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{ duration: AUTO_SWITCH_MS / 1000, ease: 'linear' }}
                            className={`block h-full origin-left bg-gradient-to-r ${tab.progressGradient}`}
                          />
                        ) : (
                          <span className={`block h-full w-full bg-gradient-to-r ${tab.progressGradient} opacity-80`} />
                        )}
                      </span>
                    </motion.span>
                  )}
                  <motion.span
                    animate={isActive && !shouldReduceMotion ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                    transition={{ duration: 0.4 }}
                    className="relative z-10 inline-flex"
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? tab.accentClass : ''}`} />
                  </motion.span>
                  <span className="relative z-10 hidden sm:inline">{tab.label}</span>
                  <span className="relative z-10 sm:hidden">{tab.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Animated Preview Stage */}
        <div className="relative z-10 p-3 min-h-[314px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${cycleKey}`}
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.985 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              className="h-full"
            >
              {activeTab === 'python' && (
                <PythonPreview reduceMotion={shouldReduceMotion} onStageChange={handleStageChange} />
              )}
              {activeTab === 'whiteboard' && (
                <WhiteboardPreview reduceMotion={shouldReduceMotion} onStageChange={handleStageChange} />
              )}
              {activeTab === 'pdf' && (
                <PdfPreview reduceMotion={shouldReduceMotion} onStageChange={handleStageChange} />
              )}
              {activeTab === 'image' && (
                <ImageCompressPreview reduceMotion={shouldReduceMotion} onStageChange={handleStageChange} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Bottom caption with subtle live auto-play indicator */}
      <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#AAB6CC] mt-2.5 px-1">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              autoRunning ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
            }`}
          />
          {shouldReduceMotion
            ? 'Static preview (reduced motion)'
            : isHovered
            ? 'Paused while exploring'
            : isPaused
            ? 'Auto-switch paused'
            : 'Auto-playing live workflow previews'}
        </span>
        <span className="hidden sm:inline">Interactive preview · open any tool for live work.</span>
      </div>
    </div>
  );
};
