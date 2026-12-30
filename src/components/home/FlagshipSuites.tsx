import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Code2,
  PenTool,
  GraduationCap,
  Check,
  Terminal,
  FileText,
  Minimize2,
  Sliders,
} from 'lucide-react';
import { MagneticButton } from '../common/InteractiveButton';

interface FlagshipSuitesProps {
  onOpenTool: (toolId: string) => void;
}

const STUDENT_WORKFLOW = [
  {
    step: '01',
    id: 'assignment-pdf-maker',
    title: 'Assignment PDF Maker',
    desc: 'Combine handwritten homework photos into an A4 academic PDF with cover banner and page numbers.',
    icon: GraduationCap,
  },
  {
    step: '02',
    id: 'notes-to-pdf',
    title: 'Notes to PDF Scanner',
    desc: 'Boost contrast on notebook shots and lecture whiteboards into crisp, readable study packs.',
    icon: FileText,
  },
  {
    step: '03',
    id: 'pdf-submission-compressor',
    title: 'PDF Portal Compressor',
    desc: 'Reduce heavy assignment PDFs toward 1 MB, 2 MB, or 5 MB university portal limits.',
    icon: Minimize2,
  },
  {
    step: '04',
    id: 'image-submission-compressor',
    title: 'Target KB Photo Size',
    desc: 'Prepare admission, exam, visa, and ID photos for strict 100 KB–500 KB upload forms.',
    icon: Sliders,
  },
];

export const FlagshipSuites: React.FC<FlagshipSuitesProps> = ({ onOpenTool }) => {
  const shouldReduceMotion = useReducedMotion();
  return (
    <motion.section
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-10 sm:space-y-12"
    >
      <div className="space-y-1.5 max-w-2xl">
        <h2 className="tt-display-section font-bold text-[#0F172A] dark:text-[#F8FAFC]">
          Three dedicated workspaces, zero context switching
        </h2>
        <p className="text-sm sm:text-base text-[#475569] dark:text-[#AAB6CC] leading-relaxed">
          Move directly from coding assignments to diagramming ideas and preparing final submission files.
        </p>
      </div>

      {/* 1. COMPILER SUITE — Deep Midnight Editorial Panel */}
      <div className="rounded-3xl bg-[#0B101D] text-white border border-slate-800 overflow-hidden shadow-[0_24px_60px_-28px_rgba(8,11,20,0.65)]">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-300">
                <Code2 className="w-4 h-4 text-indigo-400" />
                <span>01 · ToolTracker Compiler</span>
              </div>
              <h3 className="text-2xl sm:text-[28px] font-bold tracking-tight leading-tight">
                Write &amp; test Python, C, and C++ right in the browser
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Built for coursework, competitive programming, and data analysis. Run C++20, C17, and Python 3.12 with STDIN/STDOUT panels, NumPy/Matplotlib plotting, and local caching for supported offline execution.
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-300 pt-1">
                {[
                  'Dedicated STDIN & test-case comparison panels',
                  'Scientific Python packages with inline chart output',
                  'Offline-ready once runtime cache is downloaded',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <MagneticButton
                onClick={() => onOpenTool('compiler')}
                glyph="compiler"
                glyphSize={20}
                strength={7}
                className="inline-flex items-center px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-[0_10px_24px_-10px_rgba(99,102,241,0.65)] cursor-pointer"
              >
                Open Compiler
              </MagneticButton>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#070B14] border-t lg:border-t-0 lg:border-l border-slate-800/90 p-5 sm:p-7 flex flex-col justify-center gap-4">
            {/* Illustrative C++ Competitive Programming snippet */}
            <div className="rounded-xl border border-slate-800 bg-[#0B1120] overflow-hidden font-mono text-[11px] sm:text-xs">
              <div className="px-3.5 py-2 border-b border-slate-800/90 flex items-center justify-between text-[11px] text-slate-400 bg-[#0F172A]">
                <span className="text-indigo-300">solution.cpp</span>
                <span>C++20 · Illustrative preview</span>
              </div>
              <pre className="p-4 overflow-x-auto leading-[1.68] text-slate-200">
                <code>
                  <span className="text-violet-400">#include</span> <span className="text-emerald-300">&lt;bits/stdc++.h&gt;</span>{'\n'}
                  <span className="text-violet-400">using namespace</span> std;{'\n\n'}
                  <span className="text-sky-300">int</span> main() &#123;{'\n'}
                  {'  '}ios::sync_with_stdio(<span className="text-amber-300">false</span>); cin.tie(<span className="text-amber-300">nullptr</span>);{'\n'}
                  {'  '}<span className="text-sky-300">int</span> n; cin &gt;&gt; n;{'\n'}
                  {'  '}vector&lt;<span className="text-sky-300">long long</span>&gt; a(n);{'\n'}
                  {'  '}<span className="text-violet-400">for</span> (<span className="text-violet-400">auto</span>&amp; x : a) cin &gt;&gt; x;{'\n'}
                  {'  '}sort(a.begin(), a.end());{'\n'}
                  {'  '}cout &lt;&lt; a.back() - a.front() &lt;&lt; <span className="text-emerald-300">&apos;\n&apos;</span>;{'\n'}
                  &#125;
                </code>
              </pre>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px]">
              <div className="rounded-xl border border-slate-800 bg-[#0B1120] p-3">
                <div className="text-slate-500 text-[10px] uppercase tracking-wider mb-1">
                  STDIN
                </div>
                <div className="text-slate-300">5</div>
                <div className="text-slate-300">12 4 19 8 27</div>
              </div>
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3">
                <div className="text-emerald-400 text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Terminal className="w-3 h-3" />
                  STDOUT
                </div>
                <div className="text-emerald-300 font-semibold">23</div>
                <div className="text-slate-400 text-[10px] mt-0.5">Matched expected output</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. WHITEBOARD SUITE — Artistic Canvas Showcase */}
      <div className="rounded-3xl border border-[#E2E8F0] dark:border-[#1F2A3E] bg-white dark:bg-[#101522] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Artistic Flowchart Canvas Left */}
          <div className="lg:col-span-7 bg-[#FAFBFD] dark:bg-[#0B101B] tt-canvas-dots border-b lg:border-b-0 lg:border-r border-[#E2E8F0] dark:border-[#1F2A3E] p-6 sm:p-8 flex flex-col justify-between gap-4 min-h-[290px]">
            <div className="flex items-center justify-between text-[11px] text-[#475569] dark:text-[#AAB6CC]">
              <span className="font-mono">system-flow.board</span>
              <span>Illustrative canvas</span>
            </div>

            <svg
              viewBox="0 0 540 200"
              className="w-full h-auto max-h-[210px]"
              aria-label="Illustrative whiteboard flowchart diagram"
            >
              {/* Connector curves */}
              <path d="M 155 100 C 190 100, 185 58, 218 58" fill="none" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M 155 100 C 190 100, 185 142, 218 142" fill="none" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M 358 58 C 386 58, 386 100, 408 100" fill="none" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M 358 142 C 386 142, 386 100, 408 100" fill="none" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />

              {/* Node 1 */}
              <rect x="16" y="70" width="138" height="60" rx="14" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="2" className="dark:fill-[#171E2E]" />
              <text x="85" y="96" fontSize="13" fontWeight="700" textAnchor="middle" fill="#0F172A" className="dark:fill-[#F8FAFC]" fontFamily="Plus Jakarta Sans, sans-serif">
                Sketch Idea
              </text>
              <text x="85" y="114" fontSize="10" textAnchor="middle" fill="#64748B" className="dark:fill-[#AAB6CC]" fontFamily="Plus Jakarta Sans, sans-serif">
                Freehand &amp; shapes
              </text>

              {/* Node 2A */}
              <rect x="218" y="28" width="140" height="60" rx="14" fill="#F5F3FF" stroke="#8B5CF6" strokeWidth="1.6" className="dark:fill-[#1E1B3A]" />
              <text x="288" y="54" fontSize="12.5" fontWeight="700" textAnchor="middle" fill="#5B21B6" className="dark:fill-violet-300" fontFamily="Plus Jakarta Sans, sans-serif">
                Annotate PDF
              </text>
              <text x="288" y="72" fontSize="10" textAnchor="middle" fill="#7C3AED" className="dark:fill-violet-300/80" fontFamily="Plus Jakarta Sans, sans-serif">
                Lecture slides &amp; notes
              </text>

              {/* Node 2B */}
              <rect x="218" y="112" width="140" height="60" rx="14" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="1.6" className="dark:fill-[#13223E]" />
              <text x="288" y="138" fontSize="12.5" fontWeight="700" textAnchor="middle" fill="#1D4ED8" className="dark:fill-blue-300" fontFamily="Plus Jakarta Sans, sans-serif">
                Structure Flow
              </text>
              <text x="288" y="156" fontSize="10" textAnchor="middle" fill="#2563EB" className="dark:fill-blue-300/80" fontFamily="Plus Jakarta Sans, sans-serif">
                Connectors &amp; layers
              </text>

              {/* Node 3 */}
              <rect x="408" y="70" width="116" height="60" rx="14" fill="#0F172A" className="dark:fill-[#F8FAFC]" />
              <text x="466" y="96" fontSize="13" fontWeight="700" textAnchor="middle" fill="#FFFFFF" className="dark:fill-[#0F172A]" fontFamily="Plus Jakarta Sans, sans-serif">
                Export
              </text>
              <text x="466" y="114" fontSize="10" textAnchor="middle" fill="#CBD5E1" className="dark:fill-[#475569]" fontFamily="JetBrains Mono, monospace">
                PDF · SVG · PNG
              </text>
            </svg>

            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#171E2E] border border-[#E2E8F0] dark:border-[#2E3A54] text-[11px] text-[#475569] dark:text-[#AAB6CC]">
                <span className="w-3 h-3 rounded-full bg-violet-500" />
                <span className="w-3 h-3 rounded-full bg-blue-500" />
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="w-3 h-3 rounded-full bg-amber-400" />
                <span className="ml-1">Infinite board</span>
              </div>
              <span className="text-[11px] font-medium text-violet-600 dark:text-violet-400">
                Works offline
              </span>
            </div>
          </div>

          {/* Editorial Copy Right */}
          <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-medium text-violet-600 dark:text-violet-400">
                <PenTool className="w-4 h-4" />
                <span>02 · Infinite Whiteboard</span>
              </div>
              <h3 className="text-2xl sm:text-[28px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-tight">
                Think visually on a fast, distraction-free canvas
              </h3>
              <p className="text-sm text-[#475569] dark:text-[#AAB6CC] leading-relaxed">
                Sketch equations, build architecture diagrams, present lessons, or mark up imported PDF pages with smooth strokes and local-first auto-saving.
              </p>
              <ul className="space-y-2 text-xs sm:text-sm text-[#475569] dark:text-[#AAB6CC] pt-1">
                {[
                  'Smooth freehand pen, highlighter & smart shapes',
                  'Import PDF slides and images directly onto the board',
                  'Crisp export to PNG, JPG, SVG, PDF, or board JSON',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <MagneticButton
                onClick={() => onOpenTool('whiteboard')}
                glyph="whiteboard"
                glyphSize={20}
                strength={7}
                className="inline-flex items-center px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm shadow-[0_10px_24px_-10px_rgba(124,58,237,0.55)] cursor-pointer"
              >
                Open Whiteboard
              </MagneticButton>
            </div>
          </div>
        </div>
      </div>

      {/* 3. STUDENT SUITE — Warm Amber Academic Workflow */}
      <div
        id="student-suite"
        className="scroll-mt-24 rounded-3xl border border-amber-200/80 dark:border-amber-500/20 bg-gradient-to-br from-amber-50/75 via-white to-[#F8FAFC] dark:from-amber-950/20 dark:via-[#101522] dark:to-[#0D1322] p-6 sm:p-8 lg:p-10 space-y-6"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
              <GraduationCap className="w-4 h-4" />
              <span>03 · Student Suite</span>
            </div>
            <h3 className="text-2xl sm:text-[28px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-tight">
              From notebook photos to portal-ready submissions
            </h3>
            <p className="text-sm text-[#475569] dark:text-[#AAB6CC] leading-relaxed">
              Every tool students reach for before a deadline — clean scans, formatted A4 covers, and strict KB/MB upload sizing.
            </p>
          </div>
          <MagneticButton
            onClick={() => onOpenTool('assignment-pdf-maker')}
            glyph="student"
            glyphSize={20}
            strength={6}
            className="inline-flex items-center px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs sm:text-sm shadow-[0_10px_22px_-10px_rgba(245,158,11,0.6)] cursor-pointer shrink-0 self-start md:self-auto"
          >
            Start Assignment PDF
          </MagneticButton>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {STUDENT_WORKFLOW.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenTool(item.id)}
                className="group rounded-2xl bg-white dark:bg-[#101522] border border-[#E2E8F0] dark:border-[#1F2A3E] hover:border-amber-400/70 dark:hover:border-amber-400/50 p-4.5 text-left flex flex-col justify-between gap-4 transition hover:-translate-y-0.5 hover:shadow-md cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/12 dark:bg-amber-400/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-[11px] font-mono font-medium text-[#475569] dark:text-[#AAB6CC] tabular-nums">
                      {item.step}
                    </span>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-amber-600 dark:group-hover:text-amber-400 transition">
                      {item.title}
                    </h4>
                    <p className="text-xs text-[#475569] dark:text-[#AAB6CC] mt-1 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  Open tool
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
};
