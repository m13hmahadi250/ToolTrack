import React from 'react';
import { BookOpen, Check, GraduationCap, ScanText } from 'lucide-react';
import {
  DemoStageShell,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  segmentProgress,
} from './DemoStageShell';

/* 33. Assignment PDF Maker */
export const AssignmentPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="student"
    stages={[
      { label: 'Add pages', caption: 'Upload photos of handwritten homework sheets.' },
      { label: 'Cover banner', caption: 'Fill course title, student name, and ID automatically.' },
      { label: 'Arrange A4', caption: 'Number pages neatly across standard academic A4.' },
      { label: 'Export PDF', caption: 'Download a submission-ready assignment PDF.' },
    ]}
  >
    {({ progress }) => {
      const cover = easeOutCubic(segmentProgress(progress, 0.25, 0.56));
      const pagesReady = progress >= 0.72;
      return (
        <div className="h-[220px] flex items-center justify-center max-w-xl mx-auto w-full gap-5">
          <div className="w-[46%] h-[176px] rounded-xl border border-amber-300/80 dark:border-amber-500/35 bg-[#FFFDF8] dark:bg-[#1A150E] p-4 flex flex-col justify-between shadow-sm">
            <div className="space-y-1.5 border-b border-amber-300/60 dark:border-amber-500/25 pb-2.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                <GraduationCap className="w-3.5 h-3.5" />
                Assignment Cover
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-white" style={{ opacity: 0.25 + cover * 0.75 }}>
                CSE 201 · Lab Report
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400" style={{ opacity: cover }}>
                ID: 2026-0412 · Sec A
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-3/4 rounded bg-amber-900/20 dark:bg-amber-200/20" />
              <div className="h-1.5 w-full rounded bg-amber-900/15 dark:bg-amber-200/15" />
              <div className="h-1.5 w-2/3 rounded bg-amber-900/15 dark:bg-amber-200/15" />
            </div>
            <div className="text-[10px] font-mono text-amber-700 dark:text-amber-400">Page 01 / 04 · A4</div>
          </div>

          <div className="flex-1 space-y-2.5">
            {['Homework p.1', 'Homework p.2', 'Homework p.3'].map((lbl, i) => {
              const show = easeOutCubic(segmentProgress(progress, 0.35 + i * 0.12, 0.6 + i * 0.12));
              return (
                <div
                  key={lbl}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] flex items-center justify-between text-xs"
                  style={{ opacity: 0.3 + show * 0.7, transform: `translateX(${(1 - show) * 12}px)` }}
                >
                  <span className="text-slate-700 dark:text-slate-200">{lbl}</span>
                  {pagesReady ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <span className="font-mono text-[10px] text-slate-400">0{i + 2}</span>}
                </div>
              );
            })}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 34. Notes to PDF Scanner */
export const NotesToPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="student"
    stages={[
      { label: 'Raw photo', caption: 'Snap tilted notebook pages or lecture whiteboards.' },
      { label: 'Deskew page', caption: 'Straighten angle and align paper edges cleanly.' },
      { label: 'Boost contrast', caption: 'Whiten grey shadows while keeping ink sharp.' },
      { label: 'Study PDF', caption: 'Export crisp, high-contrast printable study notes.' },
    ]}
  >
    {({ progress }) => {
      const fix = easeInOutCubic(segmentProgress(progress, 0.3, 0.76));
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-4">
          <div
            className="w-52 h-36 rounded-xl border p-4 flex flex-col justify-between shadow-md transition-colors"
            style={{
              transform: `rotate(${lerp(-6, 0, fix)}deg) scale(${lerp(0.95, 1.03, fix)})`,
              backgroundColor: fix > 0.55 ? '#FFFFFF' : '#E2DDD1',
              borderColor: fix > 0.6 ? '#D97706' : '#A8A29E',
            }}
          >
            <div className="flex items-center justify-between text-[10px] font-semibold text-amber-700">
              <span className="inline-flex items-center gap-1">
                <BookOpen className="w-3 h-3" />
                Lecture Notes
              </span>
              <span className="font-mono">{fix > 0.7 ? 'CLEAN' : 'RAW'}</span>
            </div>
            <div className="space-y-2">
              <div className="h-2 w-4/5 rounded" style={{ backgroundColor: fix > 0.55 ? '#0F172A' : '#57534E' }} />
              <div className="h-1.5 w-full rounded" style={{ backgroundColor: fix > 0.55 ? '#334155' : '#78716C' }} />
              <div className="h-1.5 w-3/4 rounded" style={{ backgroundColor: fix > 0.55 ? '#334155' : '#78716C' }} />
            </div>
            <div className="text-[10px] font-mono text-slate-500">
              Contrast +{Math.round(fix * 45)}%
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 35. PDF Size Reducer for Submission */
export const PdfSubmissionDemo: React.FC = () => (
  <DemoStageShell
    accentKey="student"
    stages={[
      { label: 'Over limit', caption: 'Thesis PDF (8.6 MB) exceeds the 2.0 MB portal cap.' },
      { label: 'Set 2 MB cap', caption: 'Choose your university portal maximum file size.' },
      { label: 'Optimize', caption: 'Shrink heavy scans while preserving crisp formulas.' },
      { label: 'Accepted', caption: 'Final file drops to 1.7 MB and passes upload checks.' },
    ]}
  >
    {({ progress }) => {
      const shrink = easeOutCubic(segmentProgress(progress, 0.28, 0.78));
      const curMb = lerp(8.6, 1.7, shrink);
      const passed = curMb <= 2.0;
      return (
        <div className="h-[220px] flex flex-col justify-center gap-5 max-w-lg mx-auto w-full">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Submission PDF size</div>
              <div className={`text-3xl font-bold font-mono tabular-nums mt-0.5 ${passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {curMb.toFixed(1)} MB
              </div>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              Portal limit: 2.0 MB
            </div>
          </div>

          <div className="relative h-4 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-colors ${passed ? 'bg-emerald-500' : 'bg-amber-500'}`}
              style={{ width: `${Math.max(12, (curMb / 9) * 100)}%` }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-0 w-0.5 bg-slate-900 dark:bg-white"
              style={{ left: `${(2.0 / 9) * 100}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className={passed ? 'text-emerald-600 dark:text-emerald-400 font-semibold inline-flex items-center gap-1.5' : 'text-slate-500 dark:text-slate-400'}>
              {passed && <Check className="w-3.5 h-3.5" />}
              {passed ? 'Fits Moodle, Canvas & Turnitin upload cap' : 'Compressing to clear the 2.0 MB threshold'}
            </span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 36. Image Size for Online Submission */
export const ImageSubmissionDemo: React.FC = () => (
  <DemoStageShell
    accentKey="student"
    stages={[
      { label: 'Large photo', caption: 'Admission photo is 2,400 KB — too large for the form.' },
      { label: 'Target 200 KB', caption: 'Pick exact portal cap (100 KB, 200 KB, or 500 KB).' },
      { label: 'Tune quality', caption: 'Iteratively adjust compression to hit just under target.' },
      { label: 'Portal ready', caption: '184 KB sharp portrait passes exam & visa validation.' },
    ]}
  >
    {({ progress }) => {
      const shrink = easeOutCubic(segmentProgress(progress, 0.28, 0.78));
      const kb = Math.round(lerp(2400, 184, shrink));
      const ok = kb <= 200;
      return (
        <div className="h-[220px] flex items-center justify-center max-w-lg mx-auto w-full gap-6">
          <div className="w-24 h-28 rounded-xl border-2 border-amber-400/70 bg-gradient-to-br from-sky-100 to-blue-200 dark:from-slate-700 dark:to-slate-800 flex items-center justify-center shrink-0">
            <div className="flex flex-col items-center gap-1">
              <div className="w-8 h-8 rounded-full bg-slate-600/70 dark:bg-slate-400/70" />
              <div className="w-12 h-7 rounded-t-xl bg-slate-700/70 dark:bg-slate-400/70" />
            </div>
          </div>

          <div className="flex-1 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className={`text-2xl font-bold font-mono tabular-nums ${ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {kb.toLocaleString()} KB
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">Max 200 KB</span>
            </div>
            <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full ${ok ? 'bg-emerald-500' : 'bg-amber-500'}`}
                style={{ width: `${Math.max(8, (kb / 2400) * 100)}%` }}
              />
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {ok ? 'Passes exam, visa & student ID upload requirements' : 'Optimizing portrait dimensions & quality'}
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 37. OCR Text Recognition */
export const OcrPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="ocr"
    stages={[
      { label: 'Scanned page', caption: 'Upload a scanned PDF or photo (English, Bengali, Arabic).' },
      { label: 'Sweep scan', caption: 'Optical beam scans every line and detects characters.' },
      { label: 'Extract text', caption: 'Editable Unicode text streams into the output pane.' },
      { label: 'Export PDF/TXT', caption: 'Copy text or download a searchable PDF layer.' },
    ]}
  >
    {({ progress }) => {
      const scan = easeInOutCubic(segmentProgress(progress, 0.22, 0.72));
      const extracted = 'Section 2.1\nবাংলা ও English OCR\nReady to copy & search.';
      const chars = Math.round(lerp(0, extracted.length, segmentProgress(progress, 0.3, 0.84)));
      return (
        <div className="h-[220px] flex items-center justify-center max-w-xl mx-auto w-full gap-4">
          <div className="relative flex-1 h-[168px] rounded-xl border border-cyan-200 dark:border-cyan-500/30 bg-slate-100/90 dark:bg-[#0B1620] p-4 overflow-hidden flex flex-col justify-between">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-400">
              <ScanText className="w-3.5 h-3.5" />
              Scanned PDF
            </div>
            <div className="space-y-2.5">
              <div className="h-2.5 w-2/3 rounded bg-slate-400/55 dark:bg-slate-600" />
              <div className="h-2 w-full rounded bg-slate-300 dark:bg-slate-700" />
              <div className="h-2 w-5/6 rounded bg-slate-300 dark:bg-slate-700" />
              <div className="h-2 w-4/5 rounded bg-slate-300 dark:bg-slate-700" />
            </div>
            {progress >= 0.2 && progress <= 0.74 && (
              <div
                className="pointer-events-none absolute inset-x-0 h-8 bg-gradient-to-b from-cyan-400/0 via-cyan-400/25 to-cyan-400/75 border-b-2 border-cyan-400"
                style={{ top: `${lerp(0, 80, scan)}%` }}
              />
            )}
            <span className="text-[10px] font-mono text-slate-500">ben+eng · OCR</span>
          </div>

          <div className="flex-1 h-[168px] rounded-xl border border-cyan-200 dark:border-cyan-500/30 bg-white dark:bg-[#0D1623] p-4 font-mono text-xs leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-wrap flex flex-col justify-between">
            <div>
              <div className="font-sans text-[11px] font-semibold text-cyan-700 dark:text-cyan-400 mb-2">
                Recognized text
              </div>
              {extracted.slice(0, chars)}
              <span className="inline-block w-1.5 h-3.5 bg-cyan-500 ml-0.5 align-middle" />
            </div>
            <span className="font-sans text-[10px] text-emerald-600 dark:text-emerald-400">
              {progress >= 0.8 ? 'Searchable PDF & TXT ready' : 'Processing locally'}
            </span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);
