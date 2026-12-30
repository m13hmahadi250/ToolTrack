import React from 'react';
import { ArrowRight, Check, FileSpreadsheet, FileText, Image as ImageIcon } from 'lucide-react';
import {
  DemoStageShell,
  easeInOutCubic,
  easeOutCubic,
  lerp,
  segmentProgress,
} from './DemoStageShell';

/* 13. Images to PDF */
export const ImagesToPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="office"
    stages={[
      { label: 'Select photos', caption: 'Add JPG, PNG, WebP, or BMP images in any order.' },
      { label: 'Arrange pages', caption: 'Each photo centers cleanly inside an A4 frame.' },
      { label: 'Bind PDF', caption: 'Images combine into one compact multi-page PDF.' },
      { label: 'Download', caption: 'Save your ready-to-share document immediately.' },
    ]}
  >
    {({ progress }) => {
      const bind = easeInOutCubic(segmentProgress(progress, 0.34, 0.76));
      const shots = [
        { label: 'photo-1.jpg', grad: 'from-sky-400 to-blue-600', dx: -94, rot: -6 },
        { label: 'scan-2.png', grad: 'from-emerald-400 to-teal-600', dx: 0, rot: 0 },
        { label: 'slide-3.webp', grad: 'from-indigo-400 to-violet-600', dx: 94, rot: 6 },
      ];
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-4">
          <div className="relative w-full max-w-md h-[142px] flex items-center justify-center">
            {shots.map((s, i) => (
              <div
                key={s.label}
                className="absolute w-[92px] h-[122px] rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] p-2 shadow-sm flex flex-col justify-between"
                style={{
                  transform: `translate(${lerp(s.dx, i * 4 - 4, bind)}px, ${lerp(0, i * -3, bind)}px) rotate(${lerp(s.rot, 0, bind)}deg)`,
                  zIndex: 10 - i,
                }}
              >
                <div className={`flex-1 rounded-lg bg-gradient-to-br ${s.grad}`} />
                <span className="text-[9px] font-mono text-slate-500 dark:text-slate-400 mt-1.5 truncate text-center">
                  {bind > 0.72 && i === 0 ? 'album.pdf' : s.label}
                </span>
              </div>
            ))}
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            <ImageIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>{progress >= 0.78 ? '3 photos bound → album.pdf (3 pages)' : 'Centering photos onto A4 sheets'}</span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 14. Word to PDF */
export const WordToPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="office"
    stages={[
      { label: 'Upload DOCX', caption: 'Load your formatted Microsoft Word document.' },
      { label: 'Preserve layout', caption: 'Keep headings, fonts, tables, and margins intact.' },
      { label: 'Render PDF', caption: 'Convert editable pages into fixed print-ready PDF.' },
      { label: 'Ready', caption: 'Identical appearance on every device and OS.' },
    ]}
  >
    {({ progress }) => {
      const flow = easeInOutCubic(segmentProgress(progress, 0.3, 0.74));
      return (
        <div className="h-[220px] flex items-center justify-center max-w-xl mx-auto w-full gap-4">
          <div className="flex-1 rounded-xl border border-blue-200 dark:border-blue-500/30 bg-white dark:bg-[#131C30] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-blue-600 dark:text-blue-400">
              <span>DOCX</span>
              <span className="font-mono text-[10px] text-slate-400">report.docx</span>
            </div>
            <div className="h-2.5 w-3/4 rounded bg-blue-500/60" />
            <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-700" />
            <div className="grid grid-cols-3 gap-1 pt-1">
              <div className="h-5 rounded bg-blue-50 dark:bg-blue-500/15" />
              <div className="h-5 rounded bg-blue-50 dark:bg-blue-500/15" />
              <div className="h-5 rounded bg-blue-50 dark:bg-blue-500/15" />
            </div>
          </div>

          <div className="shrink-0 flex flex-col items-center gap-1.5">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <ArrowRight className="w-4 h-4" />
            </div>
            <div className="w-12 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-blue-600" style={{ width: `${Math.round(flow * 100)}%` }} />
            </div>
          </div>

          <div
            className="flex-1 rounded-xl border p-4 space-y-2.5 bg-white dark:bg-[#131C30] transition-colors"
            style={{
              borderColor: flow > 0.7 ? '#E11D48' : 'rgba(148,163,184,0.35)',
              opacity: 0.45 + flow * 0.55,
            }}
          >
            <div className="flex items-center justify-between text-xs font-semibold text-rose-600 dark:text-rose-400">
              <span>PDF</span>
              {flow > 0.78 ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <span className="font-mono text-[10px] text-slate-400">Rendering</span>}
            </div>
            <div className="h-2.5 w-3/4 rounded bg-rose-500/60" />
            <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-700" />
            <div className="grid grid-cols-3 gap-1 pt-1">
              <div className="h-5 rounded border border-rose-200 dark:border-rose-500/30" />
              <div className="h-5 rounded border border-rose-200 dark:border-rose-500/30" />
              <div className="h-5 rounded border border-rose-200 dark:border-rose-500/30" />
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 15. Excel to PDF */
export const ExcelToPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="office"
    stages={[
      { label: 'Load workbook', caption: 'Import XLSX, XLS, or CSV spreadsheets with all sheets.' },
      { label: 'Auto-fit cols', caption: 'Pick Landscape layout automatically for wide tables.' },
      { label: 'Format grid', caption: 'Add shaded headers, crisp borders, and page breaks.' },
      { label: 'Export PDF', caption: 'Download a clean, printable multi-sheet table PDF.' },
    ]}
  >
    {({ progress }) => {
      const done = progress >= 0.72;
      const fill = easeOutCubic(segmentProgress(progress, 0.2, 0.74));
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-3 max-w-lg mx-auto w-full">
          <div className="w-full rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] overflow-hidden shadow-sm">
            <div className="grid grid-cols-4 bg-blue-600/10 dark:bg-blue-500/15 text-[11px] font-semibold text-blue-700 dark:text-blue-300 px-3 py-2">
              <span>Item</span>
              <span className="text-right">Qty</span>
              <span className="text-right">Rate</span>
              <span className="text-right">Total</span>
            </div>
            {[
              ['Notebook', '12', '$4.50', '$54.00'],
              ['Markers', '8', '$2.25', '$18.00'],
              ['Binders', '5', '$6.00', '$30.00'],
            ].map((row, idx) => (
              <div
                key={row[0]}
                className="grid grid-cols-4 text-xs font-mono px-3 py-2 border-t border-slate-100 dark:border-white/[0.06] tabular-nums"
                style={{ opacity: fill > idx * 0.28 ? 1 : 0.2 }}
              >
                <span className="font-sans text-slate-700 dark:text-slate-200">{row[0]}</span>
                <span className="text-right text-slate-500 dark:text-slate-400">{row[1]}</span>
                <span className="text-right text-slate-500 dark:text-slate-400">{row[2]}</span>
                <span className="text-right font-semibold text-slate-900 dark:text-white">{row[3]}</span>
              </div>
            ))}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>{done ? 'All sheets rendered as crisp printable PDF' : 'Formatting columns & repeating headers'}</span>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 16. Text to PDF */
export const TextToPdfDemo: React.FC = () => (
  <DemoStageShell
    accentKey="office"
    stages={[
      { label: 'Paste or upload', caption: 'Bring plain .txt notes including Unicode or Bengali text.' },
      { label: 'Set margins', caption: 'Configure page size, font scale, and line wrapping.' },
      { label: 'Typeset', caption: 'Lines wrap neatly onto balanced A4 document pages.' },
      { label: 'Export PDF', caption: 'Clean readable PDF ready to submit or archive.' },
    ]}
  >
    {({ progress }) => {
      const typeset = easeInOutCubic(segmentProgress(progress, 0.3, 0.76));
      return (
        <div className="h-[220px] flex items-center justify-center max-w-xl mx-auto w-full gap-4">
          <div className="flex-1 rounded-xl border border-slate-200 dark:border-[#24314A] bg-slate-900 text-slate-200 p-4 font-mono text-[11px] leading-relaxed h-[156px] overflow-hidden">
            <div className="text-slate-500 mb-1.5">notes.txt</div>
            <p className="opacity-85">Project summary: clean typography and safe Unicode rendering for every script.</p>
          </div>

          <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />

          <div
            className="flex-1 rounded-xl border bg-white dark:bg-[#131C30] p-5 h-[156px] flex flex-col justify-between shadow-sm"
            style={{ borderColor: typeset > 0.7 ? '#2563EB' : 'rgba(148,163,184,0.35)' }}
          >
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">Project Summary</div>
              <div className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300" style={{ opacity: 0.35 + typeset * 0.65 }}>
                Clean typography and safe Unicode rendering across neat A4 margins.
              </div>
            </div>
            <div className="text-[10px] font-mono text-slate-400 flex justify-between">
              <span>Page 1 of 1</span>
              <span>A4</span>
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 17. PDF to JPG / PNG */
export const PdfToImagesDemo: React.FC = () => (
  <DemoStageShell
    accentKey="office"
    stages={[
      { label: 'Load PDF', caption: 'Inspect page count and pick JPG or PNG output.' },
      { label: 'Set quality', caption: 'Choose crisp resolution for slides, print, or web.' },
      { label: 'Fan out', caption: 'Every page renders cleanly into an individual image.' },
      { label: 'Save ZIP', caption: 'Download single images or the entire set as ZIP.' },
    ]}
  >
    {({ progress }) => {
      const fan = easeInOutCubic(segmentProgress(progress, 0.3, 0.74));
      const imgs = [
        { name: 'page-1.png', rot: lerp(0, -14, fan), dx: lerp(0, -96, fan) },
        { name: 'page-2.png', rot: 0, dx: 0 },
        { name: 'page-3.png', rot: lerp(0, 14, fan), dx: lerp(0, 96, fan) },
      ];
      return (
        <div className="h-[220px] flex flex-col items-center justify-center gap-4">
          <div className="relative w-full max-w-md h-[142px] flex items-center justify-center">
            {imgs.map((img, i) => (
              <div
                key={img.name}
                className="absolute w-[98px] h-[126px] rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] p-2.5 shadow-sm flex flex-col justify-between"
                style={{
                  transform: `translateX(${img.dx}px) rotate(${img.rot}deg)`,
                  zIndex: i === 1 ? 10 : 5,
                }}
              >
                <div className="flex-1 rounded-md bg-gradient-to-br from-blue-500/15 to-sky-500/20 border border-blue-200/60 dark:border-blue-500/25 p-2 flex flex-col gap-1">
                  <div className="h-1.5 w-2/3 rounded bg-blue-500/60" />
                  <div className="h-1 w-full rounded bg-slate-300 dark:bg-slate-600" />
                  <div className="h-1 w-4/5 rounded bg-slate-300 dark:bg-slate-600" />
                </div>
                <span className="text-[10px] font-mono text-slate-600 dark:text-slate-300 mt-1.5 text-center">
                  {fan > 0.65 ? img.name : 'slides.pdf'}
                </span>
              </div>
            ))}
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {progress >= 0.78 ? '3 high-res PNG images ready · ZIP export' : 'Rendering PDF pages to images'}
          </span>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 18. PDF to Word (.docx) */
export const PdfToWordDemo: React.FC = () => (
  <DemoStageShell
    accentKey="office"
    stages={[
      { label: 'Upload PDF', caption: 'Load a formatted report containing tables and headings.' },
      { label: 'Analyze layout', caption: 'Detect text columns, borders, and visual structure.' },
      { label: 'Reconstruct', caption: 'Rebuild editable paragraphs and tables in DOCX format.' },
      { label: 'Editable Word', caption: 'Open directly in Microsoft Word or Google Docs.' },
    ]}
  >
    {({ progress }) => {
      const scan = easeInOutCubic(segmentProgress(progress, 0.25, 0.66));
      const done = progress >= 0.72;
      return (
        <div className="h-[220px] flex items-center justify-center max-w-xl mx-auto w-full gap-4">
          <div className="relative flex-1 rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] p-4 h-[160px] overflow-hidden">
            <div className="text-[10px] font-mono text-rose-600 dark:text-rose-400 mb-2">report.pdf</div>
            <div className="space-y-2">
              <div className="h-3 w-3/4 rounded bg-slate-300 dark:bg-slate-600" />
              <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-12 rounded border border-dashed border-blue-400/70 bg-blue-500/5 p-1.5 grid grid-cols-2 gap-1">
                <div className="rounded bg-blue-500/15" />
                <div className="rounded bg-blue-500/15" />
              </div>
            </div>
            {progress >= 0.22 && progress <= 0.68 && (
              <div
                className="pointer-events-none absolute inset-x-0 h-6 bg-gradient-to-b from-blue-400/0 via-blue-400/20 to-blue-500/60 border-b border-blue-500"
                style={{ top: `${lerp(0, 82, scan)}%` }}
              />
            )}
          </div>

          <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />

          <div
            className="flex-1 rounded-xl border bg-white dark:bg-[#131C30] p-4 h-[160px] flex flex-col justify-between"
            style={{ borderColor: done ? '#2563EB' : 'rgba(148,163,184,0.35)', opacity: 0.4 + scan * 0.6 }}
          >
            <div className="flex items-center justify-between text-[10px] font-mono text-blue-600 dark:text-blue-400">
              <span>report.docx</span>
              {done && <Check className="w-3.5 h-3.5 text-emerald-500" />}
            </div>
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              Editable heading<span className="inline-block w-0.5 h-3.5 bg-blue-600 ml-0.5 align-middle" />
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono text-slate-500">
              <div className="p-1.5 rounded border border-blue-200 dark:border-blue-500/30">Row A</div>
              <div className="p-1.5 rounded border border-blue-200 dark:border-blue-500/30">100%</div>
            </div>
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 19. PDF to Excel (.xlsx) */
export const PdfToExcelDemo: React.FC = () => (
  <DemoStageShell
    accentKey="office"
    stages={[
      { label: 'Upload PDF', caption: 'Select a PDF invoice, statement, or report with tables.' },
      { label: 'Detect cells', caption: 'Spot aligned columns and row boundaries automatically.' },
      { label: 'Extract rows', caption: 'Stream structured data into clean worksheet sheets.' },
      { label: 'Download XLSX', caption: 'Edit formulas and filter rows in Excel or Sheets.' },
    ]}
  >
    {({ progress }) => {
      const reveal = easeOutCubic(segmentProgress(progress, 0.34, 0.8));
      const rows = [
        ['Month', 'Units', 'Revenue'],
        ['January', '124', '$6,200'],
        ['February', '148', '$7,400'],
        ['March', '165', '$8,250'],
      ];
      return (
        <div className="h-[220px] flex items-center justify-center max-w-xl mx-auto w-full gap-4">
          <div className="w-[34%] h-[152px] rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] p-3 flex flex-col justify-between">
            <span className="text-[10px] font-mono text-rose-600 dark:text-rose-400">table.pdf</span>
            <div className="space-y-1.5">
              {[1, 2, 3, 4].map((r) => (
                <div key={r} className="grid grid-cols-3 gap-1">
                  <div className="h-3 rounded bg-slate-200 dark:bg-slate-700" />
                  <div className="h-3 rounded bg-slate-200 dark:bg-slate-700" />
                  <div className="h-3 rounded bg-blue-400/35" />
                </div>
              ))}
            </div>
            <span className="text-[10px] text-slate-400">Detected grid</span>
          </div>

          <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />

          <div className="flex-1 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-white dark:bg-[#131C30] overflow-hidden">
            {rows.map((r, i) => (
              <div
                key={r[0]}
                className={`grid grid-cols-3 text-xs px-3 py-2 border-b last:border-b-0 border-slate-100 dark:border-white/[0.06] ${
                  i === 0 ? 'bg-emerald-500/10 font-semibold text-emerald-700 dark:text-emerald-300' : 'font-mono text-slate-700 dark:text-slate-200 tabular-nums'
                }`}
                style={{ opacity: reveal > i * 0.22 ? 1 : 0.15 }}
              >
                <span className={i > 0 ? 'font-sans' : ''}>{r[0]}</span>
                <span className="text-right">{r[1]}</span>
                <span className="text-right">{r[2]}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);

/* 20. PDF to Text */
export const PdfToTextDemo: React.FC = () => (
  <DemoStageShell
    accentKey="office"
    stages={[
      { label: 'Load PDF', caption: 'Select any text-based PDF document locally.' },
      { label: 'Read layer', caption: 'Scan embedded text streams across every page.' },
      { label: 'Stream output', caption: 'Extract clean selectable plain text instantly.' },
      { label: 'Copy or save', caption: 'Copy to clipboard or download as a .txt file.' },
    ]}
  >
    {({ progress }) => {
      const sample = 'Extracted summary:\nAll embedded text is copied cleanly in reading order with page breaks preserved.';
      const chars = Math.round(lerp(0, sample.length, segmentProgress(progress, 0.28, 0.8)));
      return (
        <div className="h-[220px] flex items-center justify-center max-w-xl mx-auto w-full gap-4">
          <div className="w-[38%] h-[156px] rounded-xl border border-slate-200 dark:border-[#24314A] bg-white dark:bg-[#131C30] p-3.5 flex flex-col justify-between">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-rose-600 dark:text-rose-400">
              <FileText className="w-3.5 h-3.5" />
              document.pdf
            </div>
            <div className="space-y-2">
              {[0, 1, 2, 3].map((l) => (
                <div
                  key={l}
                  className="h-2 rounded transition-colors"
                  style={{
                    width: `${[85, 100, 72, 92][l]}%`,
                    backgroundColor: progress >= 0.22 + l * 0.14 ? 'rgba(37,99,235,0.45)' : 'rgba(148,163,184,0.3)',
                  }}
                />
              ))}
            </div>
            <span className="text-[10px] text-slate-400">Embedded text layer</span>
          </div>

          <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />

          <div className="flex-1 h-[156px] rounded-xl border border-slate-200 dark:border-[#24314A] bg-slate-900 text-slate-200 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap">
            <div className="text-[10px] text-sky-400 mb-1.5">output.txt</div>
            {sample.slice(0, chars)}
            <span className="inline-block w-1.5 h-3.5 bg-sky-400 ml-0.5 align-middle" />
          </div>
        </div>
      );
    }}
  </DemoStageShell>
);
