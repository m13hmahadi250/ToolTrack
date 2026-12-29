import React from 'react';
import { useToolTrack } from '../../context/ToolTrackContext';
import { CATEGORIES_SEO, TOOLS_SEO, type CategorySeoData } from '../../data/seoRegistry';
import { TOOLS_LIST } from '../../data/toolsList';
import { getIconComponent } from '../common/MegaMenu';
import { getToolVisualTheme } from '../../lib/toolVisualThemes';
import { ToolVisualPreview } from '../common/ToolVisualPreview';
import { ArrowRight, ChevronRight, Home, Layers, ShieldCheck } from 'lucide-react';

interface CategoryLandingPageProps {
  categoryKey: string;
}

export const CategoryLandingPage: React.FC<CategoryLandingPageProps> = ({ categoryKey }) => {
  const { setActiveToolId, setActiveCategoryKey } = useToolTrack();
  const categoryData: CategorySeoData =
    CATEGORIES_SEO[categoryKey] || CATEGORIES_SEO['pdf'];

  const theme = getToolVisualTheme(categoryKey);

  const categoryTools = categoryData.toolIds
    .map((id) => TOOLS_LIST.find((t) => t.id === id))
    .filter((t): t is typeof TOOLS_LIST[number] => Boolean(t));

  const previewToolId = categoryTools[0]?.id;

  return (
    <div className={`space-y-10 animate-fade-in ${theme.scopeClass}`}>
      {/* Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400"
      >
        <button
          onClick={() => {
            setActiveToolId(null);
            if (setActiveCategoryKey) setActiveCategoryKey(null);
          }}
          className={`flex items-center gap-1 transition cursor-pointer hover:underline ${theme.accentText}`}
        >
          <Home className="w-3.5 h-3.5" />
          <span>Home</span>
        </button>
        <ChevronRight className="w-3 h-3 text-slate-400 dark:text-slate-600" />
        <span className="text-[#0F172A] dark:text-[#F8FAFC]">
          {categoryData.name}
        </span>
      </nav>

      {/* Split Hero Header with Homepage-Style Visual Example */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8 border-b border-slate-200/80 dark:border-[#1F2A3E]">
        <div className="lg:col-span-6 space-y-4">
          <div className={`text-xs font-semibold ${theme.accentText}`}>
            {theme.label} · <span className="tabular-nums">{categoryTools.length}</span> tools
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight text-balance">
            {categoryData.h1}
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-[#AAB6CC] max-w-xl leading-relaxed">
            {categoryData.seoDescription}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              In-browser privacy
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Layers className={`w-4 h-4 ${theme.accentText}`} />
              {categoryTools.length} specialized utilities
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <ToolVisualPreview toolId={previewToolId} category={categoryKey} />
        </div>
      </header>

      {/* Grid of Tools in Category */}
      <section className="space-y-4">
        <div className={`flex items-center justify-between pb-3 border-b ${theme.dividerClass}`}>
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC]">
            Available {categoryData.name}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {categoryTools.length} tools
          </span>
        </div>

        <div key={categoryKey} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categoryTools.map((tool, index) => {
            const Icon = getIconComponent(tool.iconName);
            const seo = TOOLS_SEO[tool.id];
            const cleanUrl = seo ? seo.route : `/tools/${tool.id}`;
            const staggerDelayClass = `stagger-delay-${Math.min(index, 15)}`;

            return (
              <a
                key={`${categoryKey}-${tool.id}`}
                href={cleanUrl}
                onClick={(e) => {
                  e.preventDefault();
                  setActiveToolId(tool.id);
                }}
                className={`group p-5 rounded-2xl bg-white/95 dark:bg-[#101522] border border-slate-200/80 dark:border-[#1F2A3E] ${theme.cardAccentClass} hover:shadow-md transition flex flex-col justify-between space-y-4 cursor-pointer tool-card-interactive stagger-card-enter ${staggerDelayClass}`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div
                      className={`w-10 h-10 rounded-xl border ${theme.accentSoftBg} ${theme.accentBorder} ${theme.accentText} transition-colors flex items-center justify-center`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    {tool.badge && (
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {tool.badge}
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC] transition-colors">
                      {tool.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#AAB6CC] mt-1 line-clamp-2 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>
                </div>

                <div className={`pt-2.5 border-t border-slate-100 dark:border-[#1F2A3E] flex items-center justify-between text-xs font-semibold ${theme.accentText}`}>
                  <span>Open Tool</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Explore Other Categories */}
      <section className="p-6 rounded-2xl bg-white/80 dark:bg-[#101522]/80 border border-slate-200/80 dark:border-[#1F2A3E] space-y-3">
        <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Explore other studios
        </h3>
        <div className="flex flex-wrap gap-2">
          {Object.values(CATEGORIES_SEO).map((cat) => {
            const isCurrent = cat.key === categoryKey;
            const catTheme = getToolVisualTheme(cat.key);
            return (
              <a
                key={cat.key}
                href={cat.route}
                onClick={(e) => {
                  e.preventDefault();
                  if (setActiveCategoryKey) setActiveCategoryKey(cat.key);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  isCurrent
                    ? catTheme.accentSolidBg
                    : 'bg-slate-50 dark:bg-[#171E2E] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-[#24314A] hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {cat.name}
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
};
