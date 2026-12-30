import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  FileText,
  Sparkles,
  Maximize2,
  Sliders,
  ScanText,
  Combine,
  Minimize2,
  QrCode,
  FileCode,
} from 'lucide-react';
import { getAccentByKey } from '../../lib/categoryAccents';

interface FeaturedBentoGridProps {
  onOpenTool: (toolId: string) => void;
}

export const FeaturedBentoGrid: React.FC<FeaturedBentoGridProps> = ({ onOpenTool }) => {
  const shouldReduceMotion = useReducedMotion();
  const pdf = getAccentByKey('pdf');
  const office = getAccentByKey('office');
  const image = getAccentByKey('image');
  const student = getAccentByKey('student');
  const dev = getAccentByKey('developer');

  const cardBase =
    'group relative rounded-2xl border border-[#E2E8F0] dark:border-white/[0.08] bg-white dark:bg-[#101522] p-5 sm:p-6 text-left flex flex-col justify-between overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_-18px_rgba(15,23,42,0.18)] dark:hover:shadow-[0_18px_44px_-18px_rgba(0,0,0,0.7)] cursor-pointer';

  return (
    <motion.section
      initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1.5">
          <h2 className="tt-display-section font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Built for everyday precision
          </h2>
          <p className="text-sm text-[#475569] dark:text-[#AAB6CC] max-w-xl">
            High-impact tools arranged by workflow, so common tasks take seconds instead of extra software.
          </p>
        </div>
        <span className="text-xs font-medium text-[#475569] dark:text-[#AAB6CC]">
          Selected highlights
        </span>
      </div>

      {/* Asymmetric Bento Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4">
        {/* 1. Large Featured: PDF to Word (7 cols) */}
        <button
          type="button"
          onClick={() => onOpenTool('pdf-to-word')}
          className={`${cardBase} md:col-span-2 lg:col-span-7 ${office.hoverBorder} min-h-[228px]`}
        >
          <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${office.softGradient} opacity-80`} />
          <div className="relative grid grid-cols-1 sm:grid-cols-12 gap-5 items-center h-full">
            <div className="sm:col-span-7 space-y-3">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${office.iconBg} ${office.iconText}`}>
                  <FileText className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-medium text-[#475569] dark:text-[#AAB6CC]">
                  Office &amp; Convert
                </span>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition">
                PDF to Word (.docx)
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#AAB6CC] leading-relaxed">
                Reconstruct editable documents while keeping headings, tables, borders, and page proportions aligned.
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 pt-1">
                Convert a PDF
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </span>
            </div>

            {/* Micro-visual: structured layout blocks */}
            <div className="sm:col-span-5 hidden sm:flex items-center justify-center">
              <div className="w-full max-w-[200px] rounded-xl border border-[#E2E8F0] dark:border-[#2E3A54] bg-[#F8FAFC] dark:bg-[#0B101B] p-3.5 space-y-2.5 shadow-2xs group-hover:scale-[1.02] transition-transform">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-rose-500">PDF</span>
                  <span className="text-[#475569] dark:text-[#AAB6CC]">→</span>
                  <span className="text-blue-500 font-semibold">DOCX</span>
                </div>
                <div className="h-2.5 w-4/5 rounded bg-blue-500/25" />
                <div className="space-y-1.5">
                  <div className="h-1.5 w-full rounded bg-slate-300/70 dark:bg-slate-700" />
                  <div className="h-1.5 w-11/12 rounded bg-slate-300/70 dark:bg-slate-700" />
                  <div className="h-1.5 w-3/4 rounded bg-slate-300/70 dark:bg-slate-700" />
                </div>
                <div className="grid grid-cols-3 gap-1 pt-0.5">
                  <div className="h-5 rounded bg-blue-500/12 border border-blue-500/20" />
                  <div className="h-5 rounded bg-blue-500/12 border border-blue-500/20" />
                  <div className="h-5 rounded bg-blue-500/12 border border-blue-500/20" />
                </div>
              </div>
            </div>
          </div>
        </button>

        {/* 2. Medium Visual: Remove Background (5 cols) */}
        <button
          type="button"
          onClick={() => onOpenTool('image-background-remover')}
          className={`${cardBase} md:col-span-2 lg:col-span-5 ${image.hoverBorder} min-h-[228px]`}
        >
          <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${image.softGradient} opacity-80`} />
          <div className="relative space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2.5 flex-1">
                <div className="flex items-center gap-2.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${image.iconBg} ${image.iconText}`}>
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-medium text-[#475569] dark:text-[#AAB6CC]">
                    Image Studio
                  </span>
                </div>
                <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                  Remove Background
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] dark:text-[#AAB6CC] leading-relaxed">
                  Clean cutouts exported with true alpha transparency in PNG or WEBP.
                </p>
              </div>

              {/* Alpha Checkerboard Preview */}
              <div className="w-20 h-20 rounded-xl tt-checkerboard border border-[#E2E8F0] dark:border-[#2E3A54] shrink-0 flex items-center justify-center overflow-hidden">
                <svg viewBox="0 0 64 64" className="w-14 h-14 drop-shadow-md" aria-hidden="true">
                  <circle cx="32" cy="21" r="11" fill="#10B981" />
                  <path d="M13 54 C13 40, 21 34, 32 34 C43 34, 51 40, 51 54 Z" fill="#059669" />
                </svg>
              </div>
            </div>
          </div>
          <span className="relative inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 pt-4">
            Open cutout tool
            <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </span>
        </button>

        {/* 3. Normalize PDF Page Size (4 cols) */}
        <button
          type="button"
          onClick={() => onOpenTool('normalize-pdf-page-size')}
          className={`${cardBase} lg:col-span-4 ${pdf.hoverBorder} min-h-[192px]`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${pdf.iconBg} ${pdf.iconText}`}>
                <Maximize2 className="w-4.5 h-4.5" />
              </div>
              <div className="flex items-end gap-1" aria-hidden="true">
                <span className="w-3 h-5 rounded-xs border border-rose-400/50 bg-rose-500/10" />
                <span className="w-4 h-3.5 rounded-xs border border-rose-400/50 bg-rose-500/10" />
                <span className="text-[10px] text-[#475569] dark:text-[#AAB6CC] px-0.5">→</span>
                <span className="w-3.5 h-5 rounded-xs border border-rose-500 bg-rose-500/20" />
                <span className="w-3.5 h-5 rounded-xs border border-rose-500 bg-rose-500/20" />
              </div>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-rose-600 dark:group-hover:text-rose-400 transition">
                Normalize PDF Page Size
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#AAB6CC] mt-1 leading-relaxed">
                Standardize mixed dimensions to uniform A4 or Letter without distortion.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 pt-3">
            Standardize pages
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </button>

        {/* 4. Image Compressor (4 cols) */}
        <button
          type="button"
          onClick={() => onOpenTool('image-compressor')}
          className={`${cardBase} lg:col-span-4 ${image.hoverBorder} min-h-[192px]`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${image.iconBg} ${image.iconText}`}>
                <Sliders className="w-4.5 h-4.5" />
              </div>
              <div className="w-24 space-y-1" aria-hidden="true">
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700" />
                <div className="h-1.5 w-2/5 rounded-full bg-emerald-500" />
              </div>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                Image Compressor
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#AAB6CC] mt-1 leading-relaxed">
                Shrink JPG, PNG, and WEBP files with quality control and target KB/MB sizing.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 pt-3">
            Compress images
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </button>

        {/* 5. OCR Text Recognition (4 cols) */}
        <button
          type="button"
          onClick={() => onOpenTool('ocr-pdf')}
          className={`${cardBase} lg:col-span-4 ${student.hoverBorder} min-h-[192px]`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${student.iconBg} ${student.iconText}`}>
                <ScanText className="w-4.5 h-4.5" />
              </div>
              <span className="text-[10px] font-mono text-[#475569] dark:text-[#AAB6CC]">
                EN · BN · AR
              </span>
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-amber-600 dark:group-hover:text-amber-400 transition">
                OCR Text Recognition
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#AAB6CC] mt-1 leading-relaxed">
                Extract selectable text from scanned PDFs and photos in English, Bengali, and Arabic.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400 pt-3">
            Scan document
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </button>

        {/* Compact Bottom Row (4 x 3 cols) */}
        {[
          {
            id: 'merge-pdf',
            title: 'Merge PDF',
            note: 'Combine files in custom order',
            icon: Combine,
            accent: pdf,
          },
          {
            id: 'compress-pdf',
            title: 'Compress PDF',
            note: 'Balanced & maximum presets',
            icon: Minimize2,
            accent: pdf,
          },
          {
            id: 'qr-code-generator',
            title: 'QR Code Generator',
            note: 'URLs, Wi-Fi, vCards & SVG',
            icon: QrCode,
            accent: dev,
          },
          {
            id: 'json-formatter',
            title: 'JSON Formatter',
            note: 'Validate, prettify & minify',
            icon: FileCode,
            accent: dev,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onOpenTool(item.id)}
              className={`group rounded-2xl border border-[#E2E8F0] dark:border-[#1F2A3E] bg-white dark:bg-[#101522] p-4 text-left flex items-center gap-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${item.accent.hoverBorder} cursor-pointer lg:col-span-3`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.accent.iconBg} ${item.accent.iconText}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition">
                  {item.title}
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#AAB6CC] truncate">
                  {item.note}
                </div>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#475569] dark:text-[#AAB6CC] opacity-0 group-hover:opacity-100 transition shrink-0" />
            </button>
          );
        })}
      </div>
    </motion.section>
  );
};
