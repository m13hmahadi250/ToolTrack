import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { ToolVisualThemeKey } from '../../lib/toolVisualThemes';

export interface DemoStageItem {
  label: string;
  caption: string;
}

export interface DemoAccentPalette {
  primary: string;
  secondary: string;
  softBg: string;
  border: string;
  textClass: string;
  barClass: string;
  dotBgClass: string;
  activeTabClass: string;
  subtleWashClass: string;
}

export const DEMO_ACCENTS: Record<ToolVisualThemeKey, DemoAccentPalette> = {
  pdf: {
    primary: '#E11D48',
    secondary: '#F97316',
    softBg: 'rgba(225, 29, 72, 0.10)',
    border: 'rgba(225, 29, 72, 0.28)',
    textClass: 'text-rose-600 dark:text-rose-400',
    barClass: 'bg-rose-600 dark:bg-rose-400',
    dotBgClass: 'bg-rose-600 dark:bg-rose-400',
    activeTabClass: 'bg-white dark:bg-[#141C2F] text-rose-600 dark:text-rose-400 shadow-xs',
    subtleWashClass: 'from-rose-500/[0.06] via-transparent to-orange-500/[0.04]',
  },
  office: {
    primary: '#2563EB',
    secondary: '#0EA5E9',
    softBg: 'rgba(37, 99, 235, 0.10)',
    border: 'rgba(37, 99, 235, 0.28)',
    textClass: 'text-blue-600 dark:text-blue-400',
    barClass: 'bg-blue-600 dark:bg-blue-400',
    dotBgClass: 'bg-blue-600 dark:bg-blue-400',
    activeTabClass: 'bg-white dark:bg-[#141C2F] text-blue-600 dark:text-blue-400 shadow-xs',
    subtleWashClass: 'from-blue-500/[0.06] via-transparent to-sky-500/[0.04]',
  },
  image: {
    primary: '#059669',
    secondary: '#14B8A6',
    softBg: 'rgba(5, 150, 105, 0.10)',
    border: 'rgba(5, 150, 105, 0.28)',
    textClass: 'text-emerald-600 dark:text-emerald-400',
    barClass: 'bg-emerald-600 dark:bg-emerald-400',
    dotBgClass: 'bg-emerald-600 dark:bg-emerald-400',
    activeTabClass: 'bg-white dark:bg-[#141C2F] text-emerald-600 dark:text-emerald-400 shadow-xs',
    subtleWashClass: 'from-emerald-500/[0.06] via-transparent to-teal-500/[0.04]',
  },
  design: {
    primary: '#7C3AED',
    secondary: '#6366F1',
    softBg: 'rgba(124, 58, 237, 0.10)',
    border: 'rgba(124, 58, 237, 0.28)',
    textClass: 'text-violet-600 dark:text-violet-400',
    barClass: 'bg-violet-600 dark:bg-violet-400',
    dotBgClass: 'bg-violet-600 dark:bg-violet-400',
    activeTabClass: 'bg-white dark:bg-[#141C2F] text-violet-600 dark:text-violet-400 shadow-xs',
    subtleWashClass: 'from-violet-500/[0.06] via-transparent to-indigo-500/[0.04]',
  },
  student: {
    primary: '#D97706',
    secondary: '#EA580C',
    softBg: 'rgba(217, 119, 6, 0.11)',
    border: 'rgba(217, 119, 6, 0.30)',
    textClass: 'text-amber-700 dark:text-amber-400',
    barClass: 'bg-amber-600 dark:bg-amber-400',
    dotBgClass: 'bg-amber-600 dark:bg-amber-400',
    activeTabClass: 'bg-white dark:bg-[#141C2F] text-amber-700 dark:text-amber-400 shadow-xs',
    subtleWashClass: 'from-amber-500/[0.07] via-transparent to-orange-500/[0.04]',
  },
  ocr: {
    primary: '#0891B2',
    secondary: '#2563EB',
    softBg: 'rgba(8, 145, 178, 0.10)',
    border: 'rgba(8, 145, 178, 0.28)',
    textClass: 'text-cyan-700 dark:text-cyan-400',
    barClass: 'bg-cyan-600 dark:bg-cyan-400',
    dotBgClass: 'bg-cyan-600 dark:bg-cyan-400',
    activeTabClass: 'bg-white dark:bg-[#141C2F] text-cyan-700 dark:text-cyan-400 shadow-xs',
    subtleWashClass: 'from-cyan-500/[0.06] via-transparent to-blue-500/[0.04]',
  },
  security: {
    primary: '#0D9488',
    secondary: '#059669',
    softBg: 'rgba(13, 148, 136, 0.10)',
    border: 'rgba(13, 148, 136, 0.28)',
    textClass: 'text-teal-700 dark:text-teal-400',
    barClass: 'bg-teal-600 dark:bg-teal-400',
    dotBgClass: 'bg-teal-600 dark:bg-teal-400',
    activeTabClass: 'bg-white dark:bg-[#141C2F] text-teal-700 dark:text-teal-400 shadow-xs',
    subtleWashClass: 'from-teal-500/[0.06] via-transparent to-emerald-500/[0.04]',
  },
  dev: {
    primary: '#4F46E5',
    secondary: '#06B6D4',
    softBg: 'rgba(79, 70, 229, 0.10)',
    border: 'rgba(79, 70, 229, 0.28)',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    barClass: 'bg-indigo-600 dark:bg-indigo-400',
    dotBgClass: 'bg-indigo-600 dark:bg-indigo-400',
    activeTabClass: 'bg-white dark:bg-[#141C2F] text-indigo-600 dark:text-indigo-400 shadow-xs',
    subtleWashClass: 'from-indigo-500/[0.07] via-transparent to-cyan-500/[0.04]',
  },
  utility: {
    primary: '#0284C7',
    secondary: '#4F46E5',
    softBg: 'rgba(2, 132, 199, 0.10)',
    border: 'rgba(2, 132, 199, 0.28)',
    textClass: 'text-sky-700 dark:text-sky-400',
    barClass: 'bg-sky-600 dark:bg-sky-400',
    dotBgClass: 'bg-sky-600 dark:bg-sky-400',
    activeTabClass: 'bg-white dark:bg-[#141C2F] text-sky-700 dark:text-sky-400 shadow-xs',
    subtleWashClass: 'from-sky-500/[0.06] via-transparent to-indigo-500/[0.04]',
  },
  compiler: {
    primary: '#4F46E5',
    secondary: '#2563EB',
    softBg: 'rgba(79, 70, 229, 0.12)',
    border: 'rgba(79, 70, 229, 0.30)',
    textClass: 'text-indigo-600 dark:text-indigo-400',
    barClass: 'bg-indigo-600 dark:bg-indigo-400',
    dotBgClass: 'bg-indigo-600 dark:bg-indigo-400',
    activeTabClass: 'bg-white dark:bg-[#141C2F] text-indigo-600 dark:text-indigo-400 shadow-xs',
    subtleWashClass: 'from-indigo-500/[0.08] via-transparent to-blue-500/[0.04]',
  },
};

export interface DemoModeOption {
  id: string;
  label: string;
}

interface DemoStageShellProps {
  accentKey: ToolVisualThemeKey;
  stages: [DemoStageItem, DemoStageItem, DemoStageItem, DemoStageItem];
  durationMs?: number;
  modes?: DemoModeOption[];
  activeMode?: string;
  onModeChange?: (modeId: string) => void;
  sampleLabel?: string;
  darkStage?: boolean;
  children: (ctx: {
    progress: number; // 0..1 continuous timeline progress
    stage: 0 | 1 | 2 | 3; // discrete active stage
    stageProgress: number; // 0..1 inside active stage
    isPlaying: boolean;
    reducedMotion: boolean;
    accent: DemoAccentPalette;
    mode: string;
  }) => React.ReactNode;
}

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function segmentProgress(p: number, start: number, end: number): number {
  if (p <= start) return 0;
  if (p >= end) return 1;
  return (p - start) / (end - start);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

export const DemoCursor: React.FC<{
  x: number; // percent 0..100
  y: number; // percent 0..100
  visible?: boolean;
  clicking?: boolean;
  color?: string;
}> = ({ x, y, visible = true, clicking = false, color = '#0F172A' }) => {
  if (!visible) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute z-30 transition-opacity duration-300"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        opacity: visible ? 1 : 0,
        transform: `translate(-2px, -2px) scale(${clicking ? 0.86 : 1})`,
      }}
    >
      {clicking && (
        <span
          className="absolute -left-2 -top-2 w-6 h-6 rounded-full border-2 opacity-60"
          style={{ borderColor: color }}
        />
      )}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="drop-shadow-md">
        <path
          d="M5 3L19 12L12.5 13.5L9.5 20L5 3Z"
          fill={color}
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

export const DemoStageShell: React.FC<DemoStageShellProps> = ({
  accentKey,
  stages,
  durationMs = 8800,
  modes,
  activeMode,
  onModeChange,
  sampleLabel = 'Illustrative walkthrough',
  darkStage = false,
  children,
}) => {
  const accent = DEMO_ACCENTS[accentKey] || DEMO_ACCENTS.utility;
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const userPausedRef = useRef(false);

  const [inView, setInView] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setIsPlaying(false);
        progressRef.current = 0.92;
        setProgress(0.92);
      }
    };
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, []);

  // Auto-play when visible in viewport, pause when scrolled away
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visible = Boolean(entry?.isIntersecting);
        setInView(visible);
        if (visible && !userPausedRef.current && !reducedMotion) {
          setIsPlaying(true);
        } else if (!visible) {
          setIsPlaying(false);
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  // Reset timeline smoothly when switching mode tabs
  useEffect(() => {
    if (reducedMotion) {
      progressRef.current = 0.92;
      setProgress(0.92);
      return;
    }
    progressRef.current = 0;
    setProgress(0);
    lastFrameRef.current = null;
    if (inView && !userPausedRef.current) {
      setIsPlaying(true);
    }
  }, [activeMode, inView, reducedMotion]);

  // Smooth requestAnimationFrame driver
  useEffect(() => {
    if (!isPlaying || !inView) {
      lastFrameRef.current = null;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = Math.min(80, now - lastFrameRef.current);
      lastFrameRef.current = now;
      const next = progressRef.current + delta / durationMs;
      progressRef.current = next >= 1 ? 0 : next;
      setProgress(progressRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameRef.current = null;
    };
  }, [isPlaying, inView, durationMs]);

  const stage = useMemo<0 | 1 | 2 | 3>(() => {
    if (progress < 0.25) return 0;
    if (progress < 0.52) return 1;
    if (progress < 0.78) return 2;
    return 3;
  }, [progress]);

  const stageProgress = useMemo(() => {
    const bounds: [number, number][] = [
      [0, 0.25],
      [0.25, 0.52],
      [0.52, 0.78],
      [0.78, 1],
    ];
    const [s, e] = bounds[stage];
    return segmentProgress(progress, s, e);
  }, [progress, stage]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      userPausedRef.current = true;
      setIsPlaying(false);
    } else {
      userPausedRef.current = false;
      if (progressRef.current >= 0.99) {
        progressRef.current = 0;
        setProgress(0);
      }
      lastFrameRef.current = null;
      setIsPlaying(true);
    }
  };

  const handleReplay = () => {
    userPausedRef.current = false;
    progressRef.current = 0;
    setProgress(0);
    lastFrameRef.current = null;
    setIsPlaying(true);
  };

  const handleJumpStage = (idx: 0 | 1 | 2 | 3) => {
    const starts = [0.06, 0.34, 0.62, 0.88];
    progressRef.current = starts[idx];
    setProgress(starts[idx]);
    lastFrameRef.current = null;
  };

  const currentStage = stages[stage];

  return (
    <div
      ref={containerRef}
      className={`rounded-2xl overflow-hidden border transition-colors ${
        darkStage
          ? 'bg-[#090E1A] border-slate-800/90 shadow-[0_24px_56px_-28px_rgba(2,6,23,0.72)]'
          : 'bg-white/90 dark:bg-[#0D1322]/90 border-slate-200/80 dark:border-[#1E2A40] backdrop-blur-md shadow-[0_20px_50px_-28px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_56px_-28px_rgba(0,0,0,0.65)]'
      }`}
    >
      {/* Clean top bar (only mode tabs when multi-function + quiet caption controls) */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b ${
          darkStage
            ? 'border-slate-800/80 bg-[#0B1120]'
            : 'border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-[#0B101D]/70'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {modes && modes.length > 1 && onModeChange ? (
            <div
              role="tablist"
              aria-label="Demonstration mode"
              className={`inline-flex items-center gap-1 p-1 rounded-lg ${
                darkStage ? 'bg-slate-800/70' : 'bg-slate-200/65 dark:bg-[#172033]'
              }`}
            >
              {modes.map((m) => {
                const active = activeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onModeChange(m.id)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? accent.activeTabClass
                        : darkStage
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <span
              className={`text-xs font-medium whitespace-nowrap ${
                darkStage ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {sampleLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              darkStage
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1A2439]'
            }`}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay animation"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              darkStage
                ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1A2439]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Replay</span>
          </button>
        </div>
      </div>

      {/* Main animated canvas stage */}
      <div
        className={`relative min-h-[260px] sm:min-h-[290px] px-4 sm:px-8 py-6 sm:py-8 flex items-center justify-center overflow-hidden bg-gradient-to-br ${accent.subtleWashClass}`}
      >
        <div className="w-full max-w-3xl relative">
          {children({
            progress,
            stage,
            stageProgress,
            isPlaying,
            reducedMotion,
            accent,
            mode: activeMode || modes?.[0]?.id || 'default',
          })}
        </div>
      </div>

      {/* Caption & 4-stage interactive progress track */}
      <div
        className={`px-4 sm:px-6 pt-3.5 pb-4 border-t space-y-3 ${
          darkStage
            ? 'border-slate-800/80 bg-[#0B1120]'
            : 'border-slate-200/70 dark:border-white/[0.07] bg-slate-50/50 dark:bg-[#0B101D]/55'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-h-[24px]">
          <p
            className={`text-xs sm:text-sm leading-relaxed transition-opacity duration-200 ${
              darkStage ? 'text-slate-200' : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            <span className={`font-semibold mr-2 tabular-nums ${accent.textClass}`}>
              0{stage + 1}. {currentStage.label}
            </span>
            <span className={darkStage ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}>
              {currentStage.caption}
            </span>
          </p>
        </div>

        {/* 4-segment clickable progress indicators */}
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Animation steps">
          {stages.map((st, idx) => {
            const bounds: [number, number][] = [
              [0, 0.25],
              [0.25, 0.52],
              [0.52, 0.78],
              [0.78, 1],
            ];
            const [s, e] = bounds[idx];
            const fillPct = progress >= e ? 100 : progress <= s ? 0 : ((progress - s) / (e - s)) * 100;
            const active = stage === idx;

            return (
              <button
                key={st.label}
                type="button"
                onClick={() => handleJumpStage(idx as 0 | 1 | 2 | 3)}
                className="group text-left space-y-1.5 cursor-pointer focus-visible:outline-none"
                aria-label={`Jump to step ${idx + 1}: ${st.label}`}
              >
                <div
                  className={`h-1 rounded-full overflow-hidden ${
                    darkStage ? 'bg-slate-800' : 'bg-slate-200/90 dark:bg-slate-800'
                  }`}
                >
                  <div
                    className={`h-full rounded-full ${accent.barClass}`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
                <span
                  className={`block text-[11px] truncate transition-colors ${
                    active
                      ? darkStage
                        ? 'text-slate-100 font-medium'
                        : 'text-slate-900 dark:text-slate-100 font-medium'
                      : darkStage
                      ? 'text-slate-500 group-hover:text-slate-300'
                      : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300'
                  }`}
                >
                  {st.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
