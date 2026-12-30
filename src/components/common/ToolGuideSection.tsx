import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Download,
  FileText,
  HelpCircle,
  Info,
  Play,
  ScanText,
  Settings2,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { getToolGuide } from '../../data/toolGuides';
import { TOOLS_LIST } from '../../data/toolsList';
import { TOOLS_SEO } from '../../data/seoRegistry';
import { useToolTrack } from '../../context/ToolTrackContext';
import { getIconComponent } from './MegaMenu';
import { getToolAccent } from '../../lib/categoryAccents';
import { getToolVisualTheme } from '../../lib/toolVisualThemes';
import { AnimatedToolDemo } from '../demos/AnimatedToolDemo';

interface ToolGuideSectionProps {
  toolId: string;
  toolName: string;
  category: string;
}

function getStepIcon(title: string, idx: number, total: number) {
  const lower = title.toLowerCase();
  if (lower.includes('upload') || lower.includes('select') || lower.includes('add') || lower.includes('drop') || lower.includes('import') || lower.includes('paste')) {
    return Upload;
  }
  if (lower.includes('download') || lower.includes('export') || lower.includes('save') || lower.includes('copy')) {
    return Download;
  }
  if (lower.includes('scan') || lower.includes('ocr') || lower.includes('inspect') || lower.includes('detect')) {
    return ScanText;
  }
  if (lower.includes('run') || lower.includes('compile') || lower.includes('start') || lower.includes('execute')) {
    return Play;
  }
  if (lower.includes('choose') || lower.includes('set') || lower.includes('configure') || lower.includes('pick') || lower.includes('adjust') || lower.includes('arrange') || lower.includes('reorder')) {
    return Settings2;
  }
  if (idx === 0) return FileText;
  if (idx === total - 1) return Download;
  return Sparkles;
}

export const ToolGuideSection: React.FC<ToolGuideSectionProps> = ({
  toolId,
  toolName,
  category,
}) => {
  const { setActiveToolId } = useToolTrack();
  const [moreOpen, setMoreOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);

  // Exclude Whiteboard completely as a safety guard
  if (toolId === 'whiteboard') return null;

  const guide = getToolGuide(toolId, category, toolName);
  const toolSeo = TOOLS_SEO[toolId];
  const theme = getToolVisualTheme(category, toolId);

  const steps = (toolSeo?.howTo || guide.howItWorks).slice(0, 4);
  const tips = (toolSeo?.features || guide.goodToKnow).slice(0, 4);
  const faqs = toolSeo?.faq || [];

  const relatedTools = (toolSeo?.relatedToolIds || guide.relatedToolIds)
    .filter((id) => id !== toolId)
    .map((id) => TOOLS_LIST.find((t) => t.id === id))
    .filter((t): t is (typeof TOOLS_LIST)[number] => Boolean(t))
    .slice(0, 4);

  const handleSelectRelatedTool = (id: string) => {
    setActiveToolId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const inputFormats = toolSeo ? toolSeo.supportedFormats.input.join(', ') : guide.specs.supportedFormats;
  const outputFormats = toolSeo ? toolSeo.supportedFormats.output.join(', ') : guide.specs.outputFormat;

  return (
    <section
      id="tool-guide-section"
      className={`w-full max-w-5xl mx-auto mt-16 pt-12 pb-8 border-t ${theme.dividerClass} space-y-16`}
    >
      {/* SECTION A — See How It Works */}
      <div className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className={`text-xs font-semibold tracking-wide ${theme.accentText}`}>
            {theme.label}
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight text-balance">
            See how it works
          </h2>
          <p className="text-sm text-slate-600 dark:text-[#AAB6CC] leading-relaxed">
            A quick visual walkthrough of {toolName} from input to finished result.
          </p>
        </div>

        <AnimatedToolDemo toolId={toolId} accentKey={theme.key} />
      </div>

      {/* SECTION B — How to Use */}
      <div className="space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
            How to use {toolName}
          </h2>
          <p className="text-sm text-slate-500 dark:text-[#AAB6CC]">
            Complete your task in {steps.length} straightforward steps.
          </p>
        </div>

        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            steps.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
          } gap-6 sm:gap-8`}
        >
          {steps.map((step, idx) => {
            const StepIcon = getStepIcon(step.title, idx, steps.length);
            return (
              <div key={step.step} className="space-y-3 pt-4 border-t border-slate-200/80 dark:border-[#1E2A40]">
                <div className="flex items-center justify-between">
                  <span className={`font-mono text-xs font-bold tabular-nums ${theme.accentText}`}>
                    0{idx + 1}
                  </span>
                  <StepIcon className={`w-4 h-4 ${theme.accentText} opacity-85`} />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-slate-600 dark:text-[#AAB6CC] leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION C — Helpful Information */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-[#1E2A40]">
          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
            Helpful information
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {inputFormats} <span aria-hidden="true">→</span> {outputFormats}
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{guide.specs.maxLimit}</span>
          </p>
        </div>

        {/* Concise privacy + essential note */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
            <div className="space-y-1">
              <h3 className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                Privacy &amp; processing
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-600 dark:text-[#AAB6CC] leading-relaxed">
                {guide.specs.privacyNote}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Info className={`w-4 h-4 shrink-0 mt-1 ${theme.accentText}`} />
            <div className="space-y-1">
              <h3 className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                Key note
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-600 dark:text-[#AAB6CC] leading-relaxed">
                {tips[0] || `Processed using ${guide.specs.processingType}.`}
              </p>
            </div>
          </div>
        </div>

        {/* Clean collapsible details */}
        <div className="divide-y divide-slate-200/80 dark:divide-[#1E2A40] border-t border-b border-slate-200/80 dark:border-[#1E2A40]">
          <div>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className="w-full flex items-center justify-between gap-3 py-3.5 text-left text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
            >
              <span>Tips, supported formats &amp; engine details</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  moreOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {moreOpen && (
              <div className="pb-5 space-y-4 text-xs sm:text-[13px] text-slate-600 dark:text-[#AAB6CC]">
                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
                  <div>
                    <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Input</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">{inputFormats}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Output</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">{outputFormats}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Limit</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5 tabular-nums">{guide.specs.maxLimit}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Engine</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">{guide.specs.processingType}</dd>
                  </div>
                </dl>

                {tips.length > 1 && (
                  <ul className="space-y-1.5 list-disc list-inside text-slate-600 dark:text-[#AAB6CC]">
                    {tips.slice(1).map((tip, i) => (
                      <li key={i} className="leading-relaxed">
                        {tip}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {faqs.length > 0 && (
            <div>
              <button
                type="button"
                onClick={() => setFaqOpen((v) => !v)}
                aria-expanded={faqOpen}
                className="w-full flex items-center justify-between gap-3 py-3.5 text-left text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-slate-400" />
                  Common questions ({faqs.length})
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                    faqOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {faqOpen && (
                <div className="pb-5 space-y-4 pt-1">
                  {faqs.map((item, idx) => (
                    <div key={idx} className="space-y-1">
                      <h3 className="text-xs sm:text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {item.question}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-slate-600 dark:text-[#AAB6CC] leading-relaxed">
                        {item.answer}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* SECTION D — Related Tools */}
      {relatedTools.length > 0 && (
        <div className="space-y-5">
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Related tools
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Continue your workflow
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {relatedTools.map((relTool) => {
              const IconComp = getIconComponent(relTool.iconName);
              const relAccent = getToolAccent(relTool.category, relTool.id);
              const relSeo = TOOLS_SEO[relTool.id];
              const cleanHref = relSeo ? relSeo.route : `/tools/${relTool.id}`;

              return (
                <a
                  key={relTool.id}
                  href={cleanHref}
                  onClick={(e) => {
                    e.preventDefault();
                    handleSelectRelatedTool(relTool.id);
                  }}
                  className="group rounded-xl border border-slate-200/80 dark:border-[#1E2A40] bg-white/85 dark:bg-[#0D1322]/85 p-4 hover:border-slate-300 dark:hover:border-[#2F3F5E] transition-colors flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <div className={`p-2 rounded-lg ${relAccent.iconBg} ${relAccent.iconText}`}>
                      <IconComp className="w-4 h-4" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {relTool.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#AAB6CC] line-clamp-2 leading-relaxed">
                      {relTool.description}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
