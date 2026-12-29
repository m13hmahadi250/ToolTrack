import React, { useState } from 'react';
import {
  ShieldCheck,
  FileCheck2,
  ArrowRight,
  Info,
  CheckCircle2,
  HelpCircle,
  ChevronDown,
} from 'lucide-react';
import { getToolGuide } from '../../data/toolGuides';
import { TOOLS_LIST } from '../../data/toolsList';
import { TOOLS_SEO } from '../../data/seoRegistry';
import { useToolTrack } from '../../context/ToolTrackContext';
import { getIconComponent } from './MegaMenu';
import { getToolAccent } from '../../lib/categoryAccents';
import { getToolVisualTheme } from '../../lib/toolVisualThemes';
import { ToolVisualPreview } from './ToolVisualPreview';

interface ToolGuideSectionProps {
  toolId: string;
  toolName: string;
  category: string;
}

export const ToolGuideSection: React.FC<ToolGuideSectionProps> = ({
  toolId,
  toolName,
  category,
}) => {
  const { setActiveToolId } = useToolTrack();
  const guide = getToolGuide(toolId, category, toolName);
  const toolSeo = TOOLS_SEO[toolId];
  const theme = getToolVisualTheme(category, toolId);

  const [specsOpen, setSpecsOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);

  const steps = toolSeo?.howTo || guide.howItWorks;
  const features = toolSeo?.features || guide.goodToKnow;

  const relatedTools = (toolSeo?.relatedToolIds || guide.relatedToolIds)
    .map((id) => TOOLS_LIST.find((t) => t.id === id))
    .filter((t): t is typeof TOOLS_LIST[number] => Boolean(t))
    .slice(0, 4);

  const handleSelectRelatedTool = (id: string) => {
    setActiveToolId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /* ------------------------------------------------------------------------ */
  /* Category-Specific Layout Variants (6 distinct structures)                */
  /* ------------------------------------------------------------------------ */

  const renderShowcaseAndSteps = () => {
    // 1. PDF Studio — Visual Example on top + connected horizontal Timeline Stepper
    if (theme.guideLayout === 'timeline') {
      return (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <div className={`text-xs font-semibold ${theme.accentText}`}>
                {theme.label} · Overview
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight text-balance">
                How {toolName} works
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#AAB6CC] leading-relaxed">
                {theme.tagline} Follow the clean step-by-step flow below — everything stays private inside your browser.
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>Local processing</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{steps.length} quick steps</span>
                <span aria-hidden="true">·</span>
                <span>Original layout intact</span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ToolVisualPreview toolId={toolId} category={category} toolName={toolName} />
            </div>
          </div>

          <div className="relative pt-4">
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-[30px] left-6 right-6 h-px bg-rose-200/80 dark:bg-rose-500/20"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
              {steps.map((step) => (
                <div key={step.step} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-mono text-xs font-bold tabular-nums border ${theme.accentSoftBg} ${theme.accentBorder} ${theme.accentText} shadow-2xs relative z-10`}
                    >
                      0{step.step}
                    </span>
                    <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 lg:hidden">
                      Step {step.step}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#AAB6CC] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // 2. Image Lab & Design Atelier — Asymmetric Bento Split (Visual Dominant)
    if (theme.guideLayout === 'bento') {
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="space-y-1.5">
              <div className={`text-xs font-semibold ${theme.accentText}`}>
                {theme.label} · Interactive example
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight text-balance">
                See {toolName} in action
              </h2>
            </div>
            <ToolVisualPreview toolId={toolId} category={category} toolName={toolName} />
          </div>

          <div className="lg:col-span-5 flex flex-col justify-center">
            <div className="divide-y divide-slate-200/80 dark:divide-[#1F2A3E]">
              {steps.map((step) => (
                <div key={step.step} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                  <span
                    className={`font-mono text-sm font-bold tabular-nums shrink-0 mt-0.5 ${theme.accentText}`}
                  >
                    0{step.step}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3 className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#AAB6CC] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // 3. Office & Document Conversion — Editorial Magazine Layout (Zero card boxes)
    if (theme.guideLayout === 'editorial') {
      return (
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-blue-200/70 dark:border-blue-500/20">
            <div className="space-y-1.5 max-w-xl">
              <div className={`text-xs font-semibold ${theme.accentText}`}>
                {theme.label}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                Clean conversion workflow
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-[#AAB6CC] max-w-xs md:text-right leading-relaxed">
              {theme.tagline}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((step) => (
              <div key={step.step} className="space-y-2">
                <div className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${theme.accentText}`}>
                  {step.step < 10 ? `0${step.step}` : step.step}.
                </div>
                <h3 className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  {step.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#AAB6CC] leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="max-w-3xl">
            <ToolVisualPreview toolId={toolId} category={category} toolName={toolName} />
          </div>
        </div>
      );
    }

    // 4. Student & Academic Desk — Warm Notebook Sheet
    if (theme.guideLayout === 'notebook') {
      return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-6 p-6 rounded-2xl bg-[#FFFDF8] dark:bg-[#17120B] border border-amber-200/80 dark:border-amber-500/20 space-y-5">
            <div className="space-y-1">
              <div className={`text-xs font-semibold ${theme.accentText}`}>
                {theme.label} · Quick checklist
              </div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                How to prepare with {toolName}
              </h2>
            </div>

            <ol className="space-y-3.5">
              {steps.map((step) => (
                <li
                  key={step.step}
                  className="flex items-start gap-3 pb-3.5 border-b border-amber-200/60 dark:border-amber-500/15 last:border-b-0 last:pb-0"
                >
                  <span className="w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-mono text-xs font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                    {step.step}
                  </span>
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-[#AAB6CC] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-6 flex flex-col justify-center">
            <ToolVisualPreview toolId={toolId} category={category} toolName={toolName} />
          </div>
        </div>
      );
    }

    // 5. Developer Workbench / Security Vault / Compiler — Technical Pipeline
    if (theme.guideLayout === 'pipeline') {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-2.5">
              <div className={`text-xs font-semibold ${theme.accentText}`}>
                {theme.label}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                Pipeline overview
              </h2>
              <p className="text-sm text-slate-600 dark:text-[#AAB6CC] leading-relaxed">
                {theme.tagline}
              </p>
            </div>
            <div className="lg:col-span-7">
              <ToolVisualPreview toolId={toolId} category={category} toolName={toolName} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {steps.map((step, idx) => (
              <div
                key={step.step}
                className="relative p-4 rounded-xl bg-white/90 dark:bg-[#0D1322] border border-slate-200/80 dark:border-[#1F2A3E] flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={`font-bold tabular-nums ${theme.accentText}`}>0{step.step}</span>
                  {idx < steps.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 hidden lg:block" />
                  )}
                </div>
                <div className="space-y-1">
                  <h3 className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                    {step.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#AAB6CC] leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 6. OCR Scanner Lab & Utilities — Blueprint Split Grid
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-1">
            <div className={`text-xs font-semibold ${theme.accentText}`}>
              {theme.label} · Example
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Using {toolName}
            </h2>
          </div>
          <ToolVisualPreview toolId={toolId} category={category} toolName={toolName} />
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5 lg:pt-11">
          {steps.map((step) => (
            <div
              key={step.step}
              className="p-4 rounded-xl bg-white/90 dark:bg-[#0D1422] border border-slate-200/80 dark:border-[#1F2A3E] space-y-2"
            >
              <span className={`inline-block font-mono text-xs font-bold tabular-nums ${theme.accentText}`}>
                Step 0{step.step}
              </span>
              <h3 className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                {step.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-[#AAB6CC] leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <section
      id="tool-guide-section"
      className={`w-full mt-14 pt-10 border-t ${theme.dividerClass} space-y-10 animate-fade-in`}
    >
      {/* 1. Category-Distinct Visual Example & Workflow Steps */}
      {renderShowcaseAndSteps()}

      {/* 2. Collapsible Technical Specs & FAQ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="rounded-2xl bg-white/95 dark:bg-[#101522] border border-slate-200/80 dark:border-[#1F2A3E] overflow-hidden">
          <button
            type="button"
            onClick={() => setSpecsOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-[#171E2E]/60 transition-colors cursor-pointer"
            aria-expanded={specsOpen}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <FileCheck2 className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
              <span className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC] truncate">
                Technical specs &amp; supported formats
              </span>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                specsOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {specsOpen && (
            <div className="px-4 pb-4 pt-1 border-t border-slate-100 dark:border-[#1F2A3E] space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/70 dark:border-[#1C263B] space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Input formats</span>
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {toolSeo ? toolSeo.supportedFormats.input.join(', ') : guide.specs.supportedFormats}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/70 dark:border-[#1C263B] space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Output format</span>
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {toolSeo ? toolSeo.supportedFormats.output.join(', ') : guide.specs.outputFormat}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/70 dark:border-[#1C263B] space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Size limit</span>
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                    {guide.specs.maxLimit}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/70 dark:border-[#1C263B] space-y-0.5">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Engine</span>
                  <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {guide.specs.processingType}
                  </p>
                </div>
              </div>

              {features.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <Info className={`w-3.5 h-3.5 ${theme.accentText}`} />
                    <span>Key capabilities</span>
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600 dark:text-[#AAB6CC]">
                    {features.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${theme.accentText}`} />
                        <span className="leading-relaxed">{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200/70 dark:border-emerald-900/50 flex items-start gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>{guide.specs.privacyNote}</span>
              </div>
            </div>
          )}
        </div>

        {toolSeo && toolSeo.faq && toolSeo.faq.length > 0 ? (
          <div className="rounded-2xl bg-white/95 dark:bg-[#101522] border border-slate-200/80 dark:border-[#1F2A3E] overflow-hidden">
            <button
              type="button"
              onClick={() => setFaqOpen((v) => !v)}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-[#171E2E]/60 transition-colors cursor-pointer"
              aria-expanded={faqOpen}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <HelpCircle className={`w-4 h-4 shrink-0 ${theme.accentText}`} />
                <span className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC] truncate">
                  Frequently asked questions ({toolSeo.faq.length})
                </span>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                  faqOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {faqOpen && (
              <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-[#1F2A3E] space-y-2.5 animate-fade-in">
                {toolSeo.faq.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-[#0C111E] border border-slate-200/70 dark:border-[#1C263B] space-y-1 text-xs"
                  >
                    <h3 className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {item.question}
                    </h3>
                    <p className="text-slate-600 dark:text-[#AAB6CC] leading-relaxed">
                      {item.answer}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-white/95 dark:bg-[#101522] border border-slate-200/80 dark:border-[#1F2A3E] p-4 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/60 dark:border-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <p className="text-xs text-slate-600 dark:text-[#AAB6CC] leading-relaxed">
              {guide.specs.privacyNote}
            </p>
          </div>
        )}
      </div>

      {/* 3. Related Tools */}
      {relatedTools.length > 0 && (
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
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
                  className="group text-left p-4 rounded-2xl bg-white/95 dark:bg-[#101522] border border-slate-200/80 dark:border-[#1F2A3E] hover:border-slate-300 dark:hover:border-[#2E3A54] hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`p-2 rounded-xl border ${relAccent.iconBg} border-slate-200/60 dark:border-[#1F2A3E] ${relAccent.iconText}`}
                    >
                      <IconComp className="w-4 h-4" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-slate-700 dark:group-hover:text-slate-200 group-hover:translate-x-0.5 transition-all" />
                  </div>

                  <div>
                    <h3 className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {relTool.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#AAB6CC] mt-1 line-clamp-2 leading-relaxed">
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
