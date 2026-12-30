import React, { useState } from 'react';
import { ArrowRight, Check, Clock, QrCode, ScanLine } from 'lucide-react';
import {
  DemoStageShell,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  segmentProgress,
} from './DemoStageShell';

/* Deterministic miniature QR matrix for illustrative demos */
const SAMPLE_QR: number[][] = [
  [1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,1,0,0,1,1,0,1,0,0,0,0,0,1],
  [1,0,1,1,1,0,1,0,1,0,0,0,1,0,1,1,1,0,1],
  [1,0,1,1,1,0,1,0,1,1,0,0,1,0,1,1,1,0,1],
  [1,0,1,1,1,0,1,0,0,0,1,0,1,0,1,1,1,0,1],
  [1,0,0,0,0,0,1,0,1,0,1,0,1,0,0,0,0,0,1],
  [1,1,1,1,1,1,1,0,1,0,1,0,1,1,1,1,1,1,1],
  [0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0],
  [1,0,1,1,0,1,1,1,1,0,1,1,0,1,0,1,1,0,1],
  [0,1,0,0,1,0,0,1,0,1,0,1,1,0,1,0,0,1,0],
  [1,1,0,1,0,1,1,0,1,1,1,0,1,1,0,1,1,0,1],
  [0,0,0,0,0,0,0,0,1,0,0,1,0,1,1,0,1,0,0],
  [1,1,1,1,1,1,1,0,0,1,1,0,1,0,1,1,0,1,1],
  [1,0,0,0,0,0,1,0,1,0,1,1,0,1,0,0,1,0,1],
  [1,0,1,1,1,0,1,0,1,1,0,0,1,1,1,0,1,1,0],
  [1,0,1,1,1,0,1,0,0,1,1,1,0,0,1,1,0,0,1],
  [1,0,1,1,1,0,1,0,1,0,0,1,1,1,0,1,1,0,1],
  [1,0,0,0,0,0,1,0,1,1,0,0,1,0,1,0,1,1,0],
  [1,1,1,1,1,1,1,0,0,1,1,1,0,1,1,0,1,0,1],
];

/* 38. Text Studio & Utilities (multi-function) */
export const TextUtilitiesDemo: React.FC = () => {
  const [mode, setMode] = useState<'count' | 'case' | 'markdown'>('count');
  return (
    <DemoStageShell
      accentKey="utility"
      modes={[
        { id: 'count', label: 'Word Count' },
        { id: 'case', label: 'Case Convert' },
        { id: 'markdown', label: 'Markdown' },
      ]}
      activeMode={mode}
      onModeChange={(id) => setMode(id as 'count' | 'case' | 'markdown')}
      stages={[
        { label: 'Enter text', caption: 'Type or paste plain text or Markdown into the editor.' },
        { label: 'Choose mode', caption: 'Pick word counts, case conversion, diff, or preview.' },
        { label: 'Transform', caption: 'Changes compute immediately inside your browser.' },
        { label: 'Copy output', caption: 'One-click copy or download formatted text.' },
      ]}
    >
      {({ progress }) => {
        if (mode === 'case') {
          const cases = [
            { l: 'UPPERCASE', v: 'HELLO TOOLTRACK STUDIO' },
            { l: 'Title Case', v: 'Hello Tooltrack Studio' },
            { l: 'camelCase', v: 'helloTooltrackStudio' },
            { l: 'snake_case', v: 'hello_tooltrack_studio' },
          ];
          const idx = Math.min(3, Math.floor(progress * 4));
          return (
            <div className="h-[210px] flex flex-col justify-center gap-3 max-w-md mx-auto w-full">
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Active transform: <span className="text-sky-600 dark:text-sky-400 font-semibold">{cases[idx].l}</span>
              </div>
              <div className="p-5 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#131C30] font-mono text-base font-bold text-slate-900 dark:text-white text-center">
                {cases[idx].v}
              </div>
            </div>
          );
        }
        if (mode === 'markdown') {
          const p = easeOutCubic(segmentProgress(progress, 0.2, 0.78));
          return (
            <div className="h-[210px] grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto w-full items-center">
              <div className="h-[150px] p-4 rounded-xl border border-slate-200 dark:border-[#24314A] bg-slate-900 text-slate-200 font-mono text-xs whitespace-pre-wrap">
                {'# Release Notes\n\nFast **offline** tools with `clean` output.'}
              </div>
              <div className="h-[150px] p-4 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#131C30] space-y-2" style={{ opacity: 0.35 + p * 0.65 }}>
                <div className="text-base font-bold text-slate-900 dark:text-white">Release Notes</div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Fast <strong className="text-slate-900 dark:text-white">offline</strong> tools with{' '}
                  <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px]">clean</code> output.
                </p>
              </div>
            </div>
          );
        }
        const words = Math.round(lerp(0, 42, easeOutCubic(segmentProgress(progress, 0.15, 0.78))));
        const chars = Math.round(lerp(0, 268, easeOutCubic(segmentProgress(progress, 0.15, 0.78))));
        return (
          <div className="h-[210px] flex flex-col justify-center gap-4 max-w-lg mx-auto w-full">
            <div className="grid grid-cols-3 gap-3">
              {[
                { k: 'Words', v: words },
                { k: 'Characters', v: chars },
                { k: 'Read time', v: `${Math.max(1, Math.round(words / 3.2))}s` },
              ].map((s) => (
                <div key={s.k} className="p-4 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] text-center">
                  <div className="text-2xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-400">{s.v}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{s.k}</div>
                </div>
              ))}
            </div>
          </div>
        );
      }}
    </DemoStageShell>
  );
};

/* 39. Word & Character Counter */
export const WordCounterDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Type text', caption: 'Paste an essay, caption, or article draft.' },
      { label: 'Live count', caption: 'Count words, characters, sentences, and lines live.' },
      { label: 'Estimate time', caption: 'Compute reading and speaking duration automatically.' },
      { label: 'Copy stats', caption: 'Check exact character caps before publishing.' },
    ]}
  >
    {({ progress }) => {
      const sample = 'ToolTracker processes documents privately inside your browser with crisp precision and zero unnecessary uploads.';
      const shown = Math.round(lerp(0, sample.length, segmentProgress(progress, 0.1, 0.78)));
      const text = sample.slice(0, shown);
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      return (
        <div className="h-[220px] flex flex-col justify-center gap-4 max-w-lg mx-auto w-full">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] text-sm text-slate-700 dark:text-slate-200 min-h-[76px] leading-relaxed">
            {text}
            <span className="inline-block w-0.5 h-4 bg-sky-500 ml-0.5 align-middle" />
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]">
              <div className="text-xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-400">{words}</div>
              <div className="text-[11px] text-slate-500">Words</div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]">
              <div className="text-xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-400">{text.length}</div>
              <div className="text-[11px] text-slate-500">Characters</div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]">
              <div className="text-xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-400">{Math.max(1, Math.ceil(words / 3))}s</div>
              <div className="text-[11px] text-slate-500">Read time</div>
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 40. Text Case Converter */
export const TextCaseDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'UPPERCASE', caption: 'Convert headings and labels to uppercase cleanly.' },
      { label: 'Title Case', caption: 'Capitalize major words for polished article titles.' },
      { label: 'camelCase', caption: 'Format identifiers for JavaScript and TypeScript.' },
      { label: 'kebab-case', caption: 'Generate clean URL slugs and CSS class names.' },
    ]}
  >
    {({ progress }) => {
      const variants = [
        { k: 'UPPERCASE', v: 'CLEAN WEB WORKSPACE' },
        { k: 'Title Case', v: 'Clean Web Workspace' },
        { k: 'camelCase', v: 'cleanWebWorkspace' },
        { k: 'kebab-case', v: 'clean-web-workspace' },
      ];
      const idx = Math.min(3, Math.floor(progress * 4));
      return (
        <div className="h-[220px] flex flex-col justify-center gap-3 max-w-md mx-auto w-full">
          {variants.map((vr, i) => {
            const active = i === idx;
            return (
              <div
                key={vr.k}
                className="px-4 py-2.5 rounded-xl border flex items-center justify-between transition-all duration-300"
                style={{
                  borderColor: active ? '#0284C7' : 'rgba(148,163,184,0.28)',
                  backgroundColor: active ? 'rgba(2,132,199,0.09)' : undefined,
                }}
              >
                <span className="text-xs text-slate-500 dark:text-slate-400">{vr.k}</span>
                <span className={`text-xs font-mono font-semibold ${active ? 'text-sky-700 dark:text-sky-300' : 'text-slate-700 dark:text-slate-200'}`}>
                  {vr.v}
                </span>
              </div>
            );
          })}
        </div>
      );
    }}
  </DemoStageShell>
);

/* 41. Text Difference Checker */
export const TextDiffDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Paste original', caption: 'Drop the first version of your text or code snippet.' },
      { label: 'Paste revised', caption: 'Add the edited draft right next to it.' },
      { label: 'Run LCS diff', caption: 'Compare lines accurately preserving order & duplicates.' },
      { label: 'Spot changes', caption: 'Review exact additions and deletions immediately.' },
    ]}
  >
    {({ progress }) => {
      const hi = progress >= 0.4;
      return (
        <div className="h-[220px] flex items-center justify-center max-w-lg mx-auto w-full">
          <div className="w-full rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] overflow-hidden font-mono text-xs">
            <div className="px-4 py-2.5 border-b border-slate-100 dark:border-white/[0.06] text-slate-600 dark:text-slate-300">
              1  const theme = &quot;light&quot;;
            </div>
            <div className={`px-4 py-2.5 border-b border-slate-100 dark:border-white/[0.06] transition-colors ${hi ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-300'}`}>
              −  const timeout = 3000;
            </div>
            <div className={`px-4 py-2.5 border-b border-slate-100 dark:border-white/[0.06] transition-colors ${hi ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`}>
              +  const timeout = 8000;
            </div>
            <div className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
              4  export default config;
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 42. Markdown Editor & Preview */
export const MarkdownEditorDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Write syntax', caption: 'Type headings, bold phrases, lists, and inline code.' },
      { label: 'Safe parse', caption: 'Code blocks stay protected from accidental formatting.' },
      { label: 'Live preview', caption: 'Rendered typography updates beside the editor.' },
      { label: 'Export', caption: 'Copy clean HTML or download your .md file.' },
    ]}
  >
    {({ progress }) => {
      const src = '# Study Guide\n\n- **Focus** on basics\n- Run `npm test`';
      const chars = Math.round(lerp(0, src.length, segmentProgress(progress, 0.08, 0.72)));
      return (
        <div className="h-[220px] grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-xl mx-auto w-full items-center">
          <div className="h-[164px] p-4 rounded-xl border border-slate-200 dark:border-[#24314A] bg-slate-900 text-slate-200 font-mono text-xs whitespace-pre-wrap leading-relaxed">
            {src.slice(0, chars)}
            <span className="inline-block w-1.5 h-3.5 bg-sky-400 ml-0.5 align-middle" />
          </div>
          <div className="h-[164px] p-4 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-white dark:bg-[#131C30] space-y-2.5">
            {chars > 5 && <div className="text-base font-bold text-slate-900 dark:text-white">Study Guide</div>}
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc list-inside">
              {chars > 25 && (
                <li>
                  <strong className="text-slate-900 dark:text-white">Focus</strong> on basics
                </li>
              )}
              {chars > 42 && (
                <li>
                  Run <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px]">npm test</code>
                </li>
              )}
            </ul>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 43. QR Code Generator */
export const QrGeneratorDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Enter link', caption: 'Type a URL, Wi-Fi password, email, or vCard contact.' },
      { label: 'Encode matrix', caption: 'Data converts into crisp error-corrected QR modules.' },
      { label: 'Build pattern', caption: 'Finder corners and data blocks render progressively.' },
      { label: 'PNG & SVG', caption: 'Download scalable vector SVG or crisp PNG.' },
    ]}
  >
    {({ progress }) => {
      const url = 'https://tooltrack.app';
      const typed = Math.round(lerp(0, url.length, segmentProgress(progress, 0.06, 0.36)));
      const build = easeOutCubic(segmentProgress(progress, 0.28, 0.8));
      const rows = SAMPLE_QR.length;
      return (
        <div className="h-[220px] flex flex-col sm:flex-row items-center justify-center gap-6 max-w-xl mx-auto w-full">
          <div className="flex-1 w-full space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400">
              <QrCode className="w-3.5 h-3.5" />
              Website URL
            </div>
            <div className="p-3 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] font-mono text-xs text-slate-800 dark:text-slate-100">
              {url.slice(0, typed)}
              <span className="inline-block w-0.5 h-3.5 bg-sky-500 ml-0.5 align-middle" />
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {progress >= 0.8 ? 'Scannable on iOS & Android · SVG & PNG ready' : 'Generating matrix modules locally'}
            </div>
          </div>

          <div className="w-[144px] h-[144px] rounded-2xl bg-white p-2.5 border border-slate-200 dark:border-slate-700 shadow-sm shrink-0">
            <svg viewBox={`0 0 ${rows} ${rows}`} className="w-full h-full">
              {SAMPLE_QR.map((row, y) =>
                row.map((cell, x) => {
                  if (!cell) return null;
                  const threshold = (x + y) / (rows * 2);
                  if (build < threshold) return null;
                  return <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" rx="0.18" fill="#0F172A" />;
                })
              )}
            </svg>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 44. QR Code Scanner */
export const QrScannerDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Point camera', caption: 'Use your live camera or drop a screenshot.' },
      { label: 'Scan frame', caption: 'Laser line locates finder patterns in the frame.' },
      { label: 'Decode value', caption: 'Extract embedded URL, Wi-Fi, or text locally.' },
      { label: 'Open or copy', caption: 'Copy decoded content cleanly with zero upload.' },
    ]}
  >
    {({ progress }) => {
      const scan = easeInOutCubic(segmentProgress(progress, 0.2, 0.72));
      const found = progress >= 0.72;
      return (
        <div className="h-[220px] flex flex-col sm:flex-row items-center justify-center gap-6 max-w-xl mx-auto w-full">
          <div className="relative w-[136px] h-[136px] rounded-2xl border-2 border-sky-500/70 bg-white p-3 shrink-0 overflow-hidden">
            <svg viewBox="0 0 19 19" className="w-full h-full opacity-90">
              {SAMPLE_QR.map((row, y) =>
                row.map((cell, x) =>
                  cell ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#0F172A" /> : null
                )
              )}
            </svg>
            {!found && (
              <div
                className="pointer-events-none absolute inset-x-1 h-0.5 bg-sky-500 shadow-[0_0_12px_rgba(14,165,233,0.95)]"
                style={{ top: `${lerp(8, 92, scan)}%` }}
              />
            )}
          </div>

          <div className="flex-1 w-full space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
              <ScanLine className={`w-4 h-4 ${found ? 'text-emerald-500' : 'text-sky-600 dark:text-sky-400'}`} />
              <span>{found ? 'QR decoded successfully' : 'Scanning viewfinder...'}</span>
            </div>
            <div
              className="p-3 rounded-xl border bg-white dark:bg-[#131C30] font-mono text-xs transition-colors"
              style={{ borderColor: found ? '#059669' : 'rgba(148,163,184,0.35)' }}
            >
              {found ? 'https://tooltrack.app' : 'Waiting for finder lock'}
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 45. Standard Calculator */
export const CalculatorDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Enter digits', caption: 'Type numbers via click or full physical keyboard.' },
      { label: 'Pick operator', caption: 'Multiply, divide, add, subtract, or take percentages.' },
      { label: 'Compute', caption: 'Get exact results with divide-by-zero protection.' },
      { label: 'Tape history', caption: 'Review previous calculations instantly.' },
    ]}
  >
    {({ progress }) => {
      const steps = ['24', '24 ×', '24 × 15', '360'];
      const idx = Math.min(3, Math.floor(progress * 4));
      return (
        <div className="h-[220px] flex items-center justify-center max-w-xs mx-auto w-full">
          <div className="w-full rounded-2xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] p-4 shadow-sm space-y-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B101D] text-right font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {steps[idx]}
            </div>
            <div className="grid grid-cols-4 gap-1.5 text-xs font-mono">
              {['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '=', '+'].map((k) => {
                const active = (idx === 0 && k === '4') || (idx === 1 && k === '×') || (idx === 2 && k === '5') || (idx === 3 && k === '=');
                return (
                  <div
                    key={k}
                    className={`py-2 rounded-lg text-center font-semibold transition-colors ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 dark:bg-[#1A2439] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {k}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 46. Universal Unit Converter */
export const UnitConverterDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Select type', caption: 'Choose Length, Weight, Temperature, Area, or Speed.' },
      { label: 'Enter value', caption: 'Type 12.5 km in the source field.' },
      { label: 'Convert live', caption: 'Accurate metric and imperial equivalents update live.' },
      { label: 'Copy value', caption: 'Grab exact precision results for study or work.' },
    ]}
  >
    {({ progress }) => {
      const p = easeOutCubic(segmentProgress(progress, 0.2, 0.72));
      const km = lerp(0, 12.5, p);
      return (
        <div className="h-[220px] flex items-center justify-center max-w-lg mx-auto w-full gap-4">
          <div className="flex-1 p-4 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]">
            <div className="text-[11px] text-slate-500">Kilometers (km)</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
              {km.toFixed(1)}
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
          <div className="flex-1 p-4 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50/50 dark:bg-sky-500/10">
            <div className="text-[11px] text-sky-700 dark:text-sky-400">Miles (mi)</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-300 mt-1">
              {(km * 0.621371).toFixed(2)}
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 47. Percentage Calculator */
export const PercentageCalcDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Base value', caption: 'Start with a $120 item or baseline figure.' },
      { label: 'Apply rate', caption: 'Subtract a 25% discount or add a markup.' },
      { label: 'Break down', caption: 'Visualize exact savings vs remaining amount.' },
      { label: 'Final result', caption: 'Clear $90.00 final total with $30.00 saved.' },
    ]}
  >
    {({ progress }) => {
      const pct = easeOutCubic(segmentProgress(progress, 0.22, 0.74));
      const disc = Math.round(lerp(0, 25, pct));
      const saved = (120 * disc) / 100;
      const finalPrice = 120 - saved;
      return (
        <div className="h-[220px] flex flex-col justify-center gap-4 max-w-md mx-auto w-full">
          <div className="flex items-end justify-between font-mono tabular-nums">
            <div>
              <div className="font-sans text-xs text-slate-500">Final price</div>
              <div className="text-3xl font-bold text-slate-900 dark:text-white">${finalPrice.toFixed(2)}</div>
            </div>
            <div className="text-right">
              <div className="font-sans text-xs text-emerald-600 dark:text-emerald-400">−{disc}% saved</div>
              <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">${saved.toFixed(2)}</div>
            </div>
          </div>
          <div className="h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
            <div className="h-full bg-sky-600" style={{ width: `${100 - disc}%` }} />
            <div className="h-full bg-emerald-500" style={{ width: `${disc}%` }} />
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 48. Date & Days Calculator */
export const DateCalcDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Start date', caption: 'Pick March 04 as your beginning milestone.' },
      { label: 'End date', caption: 'Select April 18 in local timezone math.' },
      { label: 'Count days', caption: 'Compute total calendar days and weekdays accurately.' },
      { label: 'Summary', caption: '45 total days · 33 workdays between dates.' },
    ]}
  >
    {({ progress }) => {
      const p = easeOutCubic(segmentProgress(progress, 0.2, 0.76));
      const days = Math.round(lerp(0, 45, p));
      const workdays = Math.round(lerp(0, 33, p));
      return (
        <div className="h-[220px] flex flex-col justify-center gap-4 max-w-md mx-auto w-full">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="px-3 py-2 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]">Mar 04</span>
            <div className="flex-1 mx-3 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-sky-600" style={{ width: `${Math.round(p * 100)}%` }} />
            </div>
            <span className="px-3 py-2 rounded-xl border border-sky-300 dark:border-sky-500/40 bg-sky-50/60 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300">Apr 18</span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]">
              <div className="text-2xl font-bold font-mono tabular-nums text-sky-700 dark:text-sky-400">{days}</div>
              <div className="text-[11px] text-slate-500">Calendar days</div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]">
              <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">{workdays}</div>
              <div className="text-[11px] text-slate-500">Workdays (Mon–Fri)</div>
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 49. Timer & Stopwatch */
export const TimerStopwatchDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Start clock', caption: 'Launch millisecond-accurate drift-free timing.' },
      { label: 'Track laps', caption: 'Record split laps with a single tap or shortcut.' },
      { label: 'Ring progress', caption: 'Monitor remaining focus time visually.' },
      { label: 'Audio chime', caption: 'Alert sounds softly when the countdown ends.' },
    ]}
  >
    {({ progress }) => {
      const r = 46;
      const circ = 2 * Math.PI * r;
      const secs = (progress * 25).toFixed(1).padStart(4, '0');
      return (
        <div className="h-[220px] flex items-center justify-center max-w-md mx-auto w-full gap-8">
          <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
              <circle cx="56" cy="56" r={r} fill="none" stroke="currentColor" strokeWidth="7" className="text-slate-200 dark:text-slate-800" />
              <circle
                cx="56"
                cy="56"
                r={r}
                fill="none"
                stroke="#0284C7"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={circ * (1 - progress)}
              />
            </svg>
            <span className="absolute font-mono text-sm font-bold tabular-nums text-slate-900 dark:text-white">
              00:{secs}
            </span>
          </div>

          <div className="flex-1 space-y-2 text-xs font-mono tabular-nums">
            <div className="font-sans text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              Recorded laps
            </div>
            {['00:08.4', '00:16.9'].map((lap, i) => (
              <div
                key={lap}
                className="flex justify-between px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]"
                style={{ opacity: progress >= 0.3 + i * 0.3 ? 1 : 0.25 }}
              >
                <span className="text-slate-500">Lap {i + 1}</span>
                <span className="text-slate-900 dark:text-white font-semibold">{lap}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);
