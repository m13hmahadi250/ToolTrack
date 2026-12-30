import React, { useState } from 'react';
import { ArrowRight, Check, Dices, Fingerprint, Hash, KeyRound, Lock, Play, ShieldCheck, Terminal } from 'lucide-react';
import {
  DemoStageShell,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  segmentProgress,
} from './DemoStageShell';

/* 50. JSON Formatter & Validator */
export const JsonFormatterDemo: React.FC = () => (
  <DemoStageShell
    accentKey="dev"
    darkStage
    stages={[
      { label: 'Raw JSON', caption: 'Paste minified or messy single-line JSON payloads.' },
      { label: 'Validate', caption: 'Check brackets, commas, and syntax strictly in-browser.' },
      { label: 'Prettify', caption: 'Indent nested objects and highlight keys cleanly.' },
      { label: 'Copy or export', caption: 'One-click minify, copy, or download as .json.' },
    ]}
  >
    {({ progress }) => {
      const formatted = progress >= 0.45;
      return (
        <div className="h-[220px] flex flex-col justify-center gap-3 max-w-lg mx-auto w-full font-mono text-xs">
          <div className="p-4 rounded-xl border border-slate-800 bg-[#0D1426] text-slate-200 leading-relaxed whitespace-pre overflow-hidden">
            {formatted ? (
              <>
                {'{\n'}
                {'  '}<span className="text-sky-400">&quot;tool&quot;</span>: <span className="text-emerald-400">&quot;ToolTracker&quot;</span>,{'\n'}
                {'  '}<span className="text-sky-400">&quot;offline&quot;</span>: <span className="text-amber-300">true</span>,{'\n'}
                {'  '}<span className="text-sky-400">&quot;tools&quot;</span>: <span className="text-violet-300">62</span>{'\n'}
                {'}'}
              </>
            ) : (
              '{"tool":"ToolTracker","offline":true,"tools":62}'
            )}
          </div>
          <div className="flex items-center justify-between text-[11px] font-sans">
            <span className={formatted ? 'text-emerald-400 inline-flex items-center gap-1.5 font-medium' : 'text-slate-400'}>
              {formatted && <Check className="w-3.5 h-3.5" />}
              {formatted ? 'Valid JSON · 2-space indent applied' : 'Awaiting parse & validation'}
            </span>
            <span className="font-mono text-slate-500">RFC 8259</span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 51. CSV / JSON Converter */
export const CsvJsonDemo: React.FC = () => (
  <DemoStageShell
    accentKey="dev"
    darkStage
    stages={[
      { label: 'CSV rows', caption: 'Paste comma- or tab-separated spreadsheet rows.' },
      { label: 'Parse quotes', caption: 'RFC-4180 parser preserves quoted values safely.' },
      { label: 'Map objects', caption: 'Headers transform into structured JSON property keys.' },
      { label: 'Export JSON', caption: 'Switch directions anytime to convert JSON back to CSV.' },
    ]}
  >
    {({ progress }) => {
      const p = easeOutCubic(segmentProgress(progress, 0.25, 0.78));
      return (
        <div className="h-[220px] flex items-center justify-center max-w-xl mx-auto w-full gap-4 font-mono text-[11px]">
          <div className="flex-1 h-[156px] p-4 rounded-xl border border-slate-800 bg-[#0D1426] text-slate-300 whitespace-pre leading-relaxed">
            <div className="text-slate-500 mb-1.5">data.csv</div>
            {'name,role\nAmina,Designer\nRafi,Engineer'}
          </div>
          <ArrowRight className="w-4 h-4 text-indigo-400 shrink-0" />
          <div className="flex-1 h-[156px] p-4 rounded-xl border border-indigo-500/35 bg-[#0D1426] text-emerald-300 whitespace-pre leading-relaxed" style={{ opacity: 0.3 + p * 0.7 }}>
            <div className="text-indigo-400 mb-1.5">data.json</div>
            {'[\n  { "name": "Amina" },\n  { "name": "Rafi" }\n]'}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 52. Base64 Encoder & Decoder */
export const Base64Demo: React.FC = () => (
  <DemoStageShell
    accentKey="dev"
    darkStage
    stages={[
      { label: 'UTF-8 input', caption: 'Enter text or select a local image/file to encode.' },
      { label: 'Convert bytes', caption: 'Encode binary UTF-8 bytes into URL-safe Base64.' },
      { label: 'Base64 output', caption: 'Generate clean printable ASCII data strings.' },
      { label: 'Round-trip', caption: 'Decode back instantly with zero server uploads.' },
    ]}
  >
    {({ progress }) => {
      const enc = 'VG9vbFRyYWNrIPCfjYA=';
      const chars = Math.round(lerp(0, enc.length, segmentProgress(progress, 0.25, 0.76)));
      return (
        <div className="h-[220px] flex flex-col justify-center gap-3 max-w-lg mx-auto w-full font-mono text-xs">
          <div className="p-3.5 rounded-xl border border-slate-800 bg-[#0D1426] text-slate-300">
            <span className="text-slate-500 mr-2">UTF-8:</span>ToolTracker 🚀
          </div>
          <div className="flex justify-center">
            <ArrowRight className="w-4 h-4 text-indigo-400 rotate-90" />
          </div>
          <div className="p-3.5 rounded-xl border border-indigo-500/40 bg-[#0D1426] text-cyan-300">
            <span className="text-slate-500 mr-2">Base64:</span>
            {enc.slice(0, chars)}
            <span className="inline-block w-1.5 h-3.5 bg-cyan-400 ml-0.5 align-middle" />
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 53. URL Encoder & Decoder */
export const UrlEncoderDemo: React.FC = () => (
  <DemoStageShell
    accentKey="dev"
    darkStage
    stages={[
      { label: 'Raw URL', caption: 'Enter a link with spaces, symbols, or query values.' },
      { label: 'Find unsafe', caption: 'Detect characters that break query parameters.' },
      { label: 'Percent encode', caption: 'Replace spaces & symbols per RFC 3986 standards.' },
      { label: 'Safe URL', caption: 'Copy the valid URL string or decode any query back.' },
    ]}
  >
    {({ progress }) => {
      const encoded = progress >= 0.48;
      return (
        <div className="h-[220px] flex flex-col justify-center gap-4 max-w-lg mx-auto w-full font-mono text-xs">
          <div className="p-4 rounded-xl border border-slate-800 bg-[#0D1426] text-slate-300 break-all leading-relaxed">
            <span className="text-slate-500 block mb-1 font-sans text-[11px]">Input query</span>
            q=PDF Tools &amp; OCR (2026)
          </div>
          <div className="p-4 rounded-xl border border-indigo-500/40 bg-[#0D1426] text-emerald-300 break-all leading-relaxed">
            <span className="text-indigo-400 block mb-1 font-sans text-[11px]">RFC 3986 output</span>
            {encoded ? 'q=PDF%20Tools%20%26%20OCR%20%282026%29' : 'Encoding unsafe characters...'}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 54. UUID & GUID Generator */
export const UuidGeneratorDemo: React.FC = () => (
  <DemoStageShell
    accentKey="dev"
    darkStage
    stages={[
      { label: 'Configure', caption: 'Choose quantity, uppercase format, and hyphen style.' },
      { label: 'Crypto random', caption: 'Seed RFC 4122 v4 identifiers from Web Crypto API.' },
      { label: 'Generate list', caption: 'Emit unique collision-resistant UUIDs instantaneously.' },
      { label: 'Copy bulk', caption: 'Copy individual IDs or the complete list at once.' },
    ]}
  >
    {({ progress }) => {
      const ids = [
        '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
        '1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed',
        'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        '6ba7b810-9dad-41d1-80b4-00c04fd430c8',
      ];
      return (
        <div className="h-[220px] flex flex-col justify-center gap-2 max-w-lg mx-auto w-full font-mono text-[11px]">
          {ids.map((id, i) => {
            const show = easeOutCubic(segmentProgress(progress, 0.14 + i * 0.16, 0.34 + i * 0.16));
            return (
              <div
                key={id}
                className="px-3.5 py-2.5 rounded-xl border border-slate-800 bg-[#0D1426] flex items-center justify-between gap-3"
                style={{ opacity: 0.2 + show * 0.8, transform: `translateX(${(1 - show) * -8}px)` }}
              >
                <span className="inline-flex items-center gap-2 text-cyan-300 truncate">
                  <Fingerprint className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  {id}
                </span>
                <span className="text-slate-500 shrink-0">v4</span>
              </div>
            );
          })}
        </div>
      );
    }}
  </DemoStageShell>
);

/* 55. Hash Generator (SHA & MD5) */
export const HashGeneratorDemo: React.FC = () => (
  <DemoStageShell
    accentKey="dev"
    darkStage
    stages={[
      { label: 'Enter input', caption: 'Type UTF-8 text or drop any local file to hash.' },
      { label: 'Digest engine', caption: 'Compute SHA-256, SHA-512, SHA-1, and MD5 locally.' },
      { label: 'Compare output', caption: 'Even a 1-character change transforms the full digest.' },
      { label: 'Verify sum', caption: 'Copy checksums to verify download integrity.' },
    ]}
  >
    {({ progress }) => {
      const toggled = progress >= 0.55;
      const hash = toggled
        ? 'a8f5f167f44f4964e6c998dee827110c84b9d12e...'
        : 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4...';
      return (
        <div className="h-[220px] flex flex-col justify-center gap-3 max-w-lg mx-auto w-full font-mono text-xs">
          <div className="p-3.5 rounded-xl border border-slate-800 bg-[#0D1426] text-slate-300 flex items-center justify-between">
            <span>Input: <strong className="text-white">&quot;{toggled ? 'ToolTracker!' : 'ToolTracker'}&quot;</strong></span>
            <Hash className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="p-4 rounded-xl border border-cyan-500/35 bg-[#0D1426] space-y-1.5">
            <div className="text-[10px] text-cyan-400">SHA-256 digest (UTF-8)</div>
            <div className="text-emerald-300 break-all">{hash}</div>
          </div>
          <div className="text-[11px] font-sans text-slate-400 text-center">
            {toggled ? 'Avalanche effect: 1 added character changed every hex digit' : 'Change any single character to watch the hash avalanche'}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 56. Secure Password Generator */
export const PasswordGenDemo: React.FC = () => (
  <DemoStageShell
    accentKey="security"
    stages={[
      { label: 'Set rules', caption: 'Enable uppercase, lowercase, digits, and symbols.' },
      { label: 'Sample CSPRNG', caption: 'Unbiased rejection sampling draws crypto-grade characters.' },
      { label: 'Shuffle order', caption: 'Fisher-Yates shuffle guarantees uniform distribution.' },
      { label: 'Strong result', caption: '104-bit entropy password generated locally.' },
    ]}
  >
    {({ progress }) => {
      const target = 'k9#Vp2!xQ7@mL4$z';
      const settled = Math.round(lerp(0, target.length, segmentProgress(progress, 0.2, 0.82)));
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$%';
      const shown = target
        .split('')
        .map((ch, i) => (i < settled ? ch : alphabet[(i * 7 + Math.floor(progress * 60)) % alphabet.length]))
        .join('');
      const bits = Math.round(lerp(24, 104, segmentProgress(progress, 0.15, 0.82)));
      return (
        <div className="h-[220px] flex flex-col justify-center gap-4 max-w-md mx-auto w-full">
          <div className="p-4 rounded-2xl border border-teal-300 dark:border-teal-500/35 bg-white dark:bg-[#131C30] flex items-center justify-between gap-3">
            <span className="font-mono text-lg font-bold tracking-wider text-slate-900 dark:text-white truncate">
              {shown}
            </span>
            <KeyRound className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-mono tabular-nums">
              <span className="font-sans text-slate-500 dark:text-slate-400">Entropy strength</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">{bits} bits</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-teal-500 to-emerald-500" style={{ width: `${Math.min(100, (bits / 104) * 100)}%` }} />
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 57. Password Strength Analyzer */
export const PasswordStrengthDemo: React.FC = () => (
  <DemoStageShell
    accentKey="security"
    stages={[
      { label: 'Weak test', caption: 'Short numeric strings crack in milliseconds.' },
      { label: 'Moderate', caption: 'Adding letters helps but predictable words remain weak.' },
      { label: 'Strong mix', caption: 'Mix symbols, digits, and length for higher entropy.' },
      { label: 'Very strong', caption: 'Estimated brute-force time jumps past centuries.' },
    ]}
  >
    {({ progress }) => {
      const levels = [
        { p: '123456', label: 'Very Weak', time: '< 1 ms', w: 20, cls: 'bg-rose-500' },
        { p: 'Summer26', label: 'Moderate', time: '3 hours', w: 50, cls: 'bg-amber-500' },
        { p: 'Tr@ck!2026_x', label: 'Strong', time: '42 years', w: 78, cls: 'bg-teal-500' },
        { p: 'k9#Vp2!xQ7@mL4$z', label: 'Very Strong', time: '> 1,000 centuries', w: 100, cls: 'bg-emerald-500' },
      ];
      const idx = Math.min(3, Math.floor(progress * 4));
      const cur = levels[idx];
      return (
        <div className="h-[220px] flex flex-col justify-center gap-4 max-w-md mx-auto w-full">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] flex items-center justify-between font-mono text-sm">
            <span className="text-slate-900 dark:text-white">{cur.p}</span>
            <Lock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-900 dark:text-white">{cur.label}</span>
              <span className="font-mono text-slate-500 dark:text-slate-400">{cur.time}</span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-300 ${cur.cls}`} style={{ width: `${cur.w}%` }} />
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 58. Random Number Picker */
export const RandomNumberDemo: React.FC = () => (
  <DemoStageShell
    accentKey="security"
    stages={[
      { label: 'Set range', caption: 'Pick minimum, maximum, quantity, and uniqueness.' },
      { label: 'Roll crypto', caption: 'Rejection sampling prevents modulo bias across values.' },
      { label: 'Sort output', caption: 'Arrange drawn numbers ascending, descending, or random.' },
      { label: 'Copy list', caption: 'Tap any chip or copy the full list in one click.' },
    ]}
  >
    {({ progress }) => {
      const nums = [7, 23, 41, 68, 92];
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-5 max-w-md mx-auto w-full">
          <div className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
            <Dices className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>Range 1–100 · Unique · Sorted ascending</span>
          </div>
          <div className="flex items-center justify-center gap-3">
            {nums.map((n, i) => {
              const pop = easeOutCubic(segmentProgress(progress, 0.16 + i * 0.13, 0.34 + i * 0.13));
              return (
                <div
                  key={n}
                  className="w-12 h-12 rounded-xl border border-teal-300 dark:border-teal-500/35 bg-white dark:bg-[#131C30] flex items-center justify-center font-mono text-base font-bold tabular-nums text-slate-900 dark:text-white shadow-sm"
                  style={{
                    opacity: 0.25 + pop * 0.75,
                    transform: `translateY(${(1 - pop) * 14}px) scale(${0.85 + pop * 0.15})`,
                  }}
                >
                  {pop > 0.3 ? n : '?'}
                </div>
              );
            })}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 59. File Information Inspector */
export const FileInfoDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Select file', caption: 'Drop any document, photo, archive, or binary.' },
      { label: 'Read headers', caption: 'Inspect exact byte size, MIME type, and dimensions.' },
      { label: 'Hash SHA-256', caption: 'Compute cryptographic checksum via Web Crypto API.' },
      { label: 'Report ready', caption: 'Copy the verified hash without leaving your browser.' },
    ]}
  >
    {({ progress }) => {
      const done = progress >= 0.72;
      return (
        <div className="h-[220px] flex flex-col justify-center gap-2.5 max-w-md mx-auto w-full text-xs">
          {[
            { k: 'Exact size', v: '1,482,910 bytes' },
            { k: 'MIME type', v: 'image/png' },
            { k: 'Dimensions', v: '1920 × 1080 px' },
            { k: 'SHA-256', v: done ? '8f434346648f6b96df89dda9...' : 'Computing locally...' },
          ].map((r) => (
            <div key={r.k} className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">{r.k}</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white truncate">{r.v}</span>
            </div>
          ))}
          <div className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 pt-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Zero server uploads · Web Crypto SHA-256</span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 60. Aspect Ratio Calculator */
export const AspectRatioDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Base pixels', caption: 'Enter original width and height (e.g., 1920 × 1080).' },
      { label: 'Simplify GCD', caption: 'Reduce exact mathematical ratio cleanly to 16:9.' },
      { label: 'Scale width', caption: 'Type a new target width such as 1280 px.' },
      { label: 'Exact height', caption: 'Proportional height calculates automatically: 720 px.' },
    ]}
  >
    {({ progress }) => {
      const s = easeInOutCubic(segmentProgress(progress, 0.35, 0.78));
      const w = Math.round(lerp(1920, 1280, s));
      const h = Math.round(lerp(1080, 720, s));
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-4">
          <div
            className="rounded-xl border-2 border-sky-500 bg-sky-500/12 flex flex-col items-center justify-center gap-1 font-mono"
            style={{ width: `${lerp(228, 168, s)}px`, height: `${lerp(128, 95, s)}px` }}
          >
            <span className="text-sm font-bold text-sky-700 dark:text-sky-300 tabular-nums">16:9</span>
            <span className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
              {w} × {h} px
            </span>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Euclidean GCD · Proportional scaling
          </span>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 61. Color Converter & Contrast */
export const ColorConverterDemo: React.FC = () => (
  <DemoStageShell
    accentKey="utility"
    stages={[
      { label: 'Pick color', caption: 'Enter 3-digit or 6-digit hex codes or use the picker.' },
      { label: 'Convert RGB/HSL', caption: 'See exact HEX, RGB, HSL, and CMYK values simultaneously.' },
      { label: 'Check CMYK', caption: 'Ready-to-print ink percentages update live.' },
      { label: 'WCAG contrast', caption: 'Verify AA/AAA readability against white and black.' },
    ]}
  >
    {({ progress }) => {
      const swatches = [
        { hex: '#4F46E5', rgb: '79, 70, 229', cmyk: '66, 69, 0, 10', ratio: '6.29:1 AA' },
        { hex: '#0D9488', rgb: '13, 148, 136', cmyk: '91, 0, 8, 42', ratio: '3.74:1 Large' },
        { hex: '#E11D48', rgb: '225, 29, 72', cmyk: '0, 87, 68, 12', ratio: '4.63:1 AA' },
      ];
      const idx = progress < 0.35 ? 0 : progress < 0.7 ? 1 : 2;
      const cur = swatches[idx];
      return (
        <div className="h-[220px] flex flex-col sm:flex-row items-center justify-center gap-5 max-w-lg mx-auto w-full">
          <div
            className="w-24 h-24 rounded-2xl shadow-lg border-4 border-white dark:border-[#1E2A40] shrink-0 transition-colors duration-500"
            style={{ backgroundColor: cur.hex }}
          />
          <div className="flex-1 w-full grid grid-cols-2 gap-2.5 font-mono text-[11px]">
            {[
              { k: 'HEX', v: cur.hex },
              { k: 'RGB', v: cur.rgb },
              { k: 'CMYK', v: cur.cmyk },
              { k: 'White', v: cur.ratio },
            ].map((item) => (
              <div key={item.k} className="p-2.5 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30]">
                <div className="font-sans text-[10px] text-slate-400">{item.k}</div>
                <div className="font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">{item.v}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 62. Compiler (Multi-function: Python Plot / C++ Console) */
export const CompilerDemo: React.FC = () => {
  const [mode, setMode] = useState<'python' | 'cpp'>('python');

  const pyCode = `import matplotlib.pyplot as plt
x = [1, 2, 3, 4, 5]
y = [2, 5, 4, 8, 9]
plt.plot(x, y, marker="o")
plt.show()`;

  const cppCode = `#include <iostream>
int main() {
  int sum = 0;
  for (int i = 1; i <= 5; i++) sum += i;
  std::cout << "Sum = " << sum;
}`;

  const code = mode === 'python' ? pyCode : cppCode;

  return (
    <DemoStageShell
      accentKey="compiler"
      darkStage
      modes={[
        { id: 'python', label: 'Python + Plot' },
        { id: 'cpp', label: 'C++20 Console' },
      ]}
      activeMode={mode}
      onModeChange={(id) => setMode(id as 'python' | 'cpp')}
      stages={
        mode === 'python'
          ? [
              { label: 'Write Python', caption: 'Author scripts with NumPy, pandas, or Matplotlib.' },
              { label: 'Press Run', caption: 'Execute cleanly via backend Python or browser Pyodide.' },
              { label: 'Stream output', caption: 'Capture STDOUT logs and any runtime errors clearly.' },
              { label: 'Render plot', caption: 'Display generated Matplotlib charts right beside console.' },
            ]
          : [
              { label: 'Write C++20', caption: 'Author modern C or C++ code with full syntax support.' },
              { label: 'Compile', caption: 'Build with GCC/G++ or run via the offline C++ engine.' },
              { label: 'Run binary', caption: 'Pass STDIN interactively and capture real STDOUT.' },
              { label: 'Verify result', caption: 'Inspect output and compiler diagnostics instantaneously.' },
            ]
      }
    >
      {({ progress }) => {
        const typedChars = Math.round(lerp(0, code.length, segmentProgress(progress, 0.04, 0.48)));
        const running = progress >= 0.48 && progress < 0.62;
        const outputShow = easeOutCubic(segmentProgress(progress, 0.56, 0.85));
        const plotDraw = easeInOutCubic(segmentProgress(progress, 0.58, 0.9));

        return (
          <div className="h-[228px] grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
            {/* Code editor pane */}
            <div className="md:col-span-7 rounded-xl border border-slate-800 bg-[#0D1426] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pb-2 border-b border-slate-800/80">
                <span>{mode === 'python' ? 'analysis.py' : 'main.cpp'}</span>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-sans text-[10px] font-semibold transition-colors ${
                    running ? 'bg-indigo-500 text-white' : 'bg-indigo-500/20 text-indigo-300'
                  }`}
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  {running ? 'Running' : 'Run'}
                </span>
              </div>
              <pre className="mt-2.5 text-[11px] font-mono leading-relaxed text-slate-200 whitespace-pre-wrap flex-1 overflow-hidden">
                {code.slice(0, typedChars)}
                <span className="inline-block w-1.5 h-3.5 bg-indigo-400 ml-0.5 align-middle" />
              </pre>
            </div>

            {/* Output / plot pane */}
            <div className="md:col-span-5 rounded-xl border border-slate-800 bg-[#0A101E] p-4 flex flex-col justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 pb-2 border-b border-slate-800/80">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                <span>{mode === 'python' ? 'Plot & Console' : 'STDOUT'}</span>
              </div>

              {mode === 'python' ? (
                <div className="flex-1 flex flex-col justify-between pt-2">
                  <svg viewBox="0 0 200 100" className="w-full h-[98px]">
                    <line x1="20" y1="84" x2="188" y2="84" stroke="#334155" strokeWidth="1" />
                    <line x1="20" y1="12" x2="20" y2="84" stroke="#334155" strokeWidth="1" />
                    <path
                      d="M 28 70 L 66 44 L 104 52 L 142 26 L 180 18"
                      fill="none"
                      stroke="#6366F1"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      pathLength="1"
                      strokeDasharray="1"
                      strokeDashoffset={1 - plotDraw}
                    />
                    {[
                      [28, 70],
                      [66, 44],
                      [104, 52],
                      [142, 26],
                      [180, 18],
                    ].map(([cx, cy], idx) => (
                      <circle
                        key={idx}
                        cx={cx}
                        cy={cy}
                        r="3.2"
                        fill="#38BDF8"
                        opacity={plotDraw > idx * 0.2 ? 1 : 0}
                      />
                    ))}
                  </svg>
                  <div className="text-[11px] font-mono text-emerald-400" style={{ opacity: outputShow }}>
                    ✓ Figure saved (5 points)
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col justify-center font-mono text-xs space-y-2" style={{ opacity: outputShow }}>
                  <div className="text-slate-400">$ g++ -std=c++20 main.cpp</div>
                  <div className="text-emerald-400 text-base font-bold">Sum = 15</div>
                  <div className="text-[10px] text-slate-500">Process exited cleanly (0)</div>
                </div>
              )}
            </div>
          </div>
        );
      }}
    </DemoStageShell>
  );
};
