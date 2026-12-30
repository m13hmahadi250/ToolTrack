import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Search,
  ArrowRight,
  ChevronDown,
  Clock,
  Star,
  Trash2,
  X,
  ShieldCheck,
  WifiOff,
  Zap,
  FileQuestion,
  Code2,
} from 'lucide-react';
import { useToolTrack } from '../../context/ToolTrackContext';
import { TOOLS_LIST } from '../../data/toolsList';
import { getIconComponent } from '../common/MegaMenu';
import { GlobalToolSearch } from '../common/GlobalToolSearch';
import { searchTools, getCategoryLabel } from '../../lib/searchEngine';
import { getToolAccent, getAccentByKey, type CategoryAccentKey } from '../../lib/categoryAccents';
import { useSearchShortcutLabel } from '../../lib/platform';
import { ToolCardSkeletonGrid } from '../common/SkeletonLoader';
import { HeroShowcase } from './HeroShowcase';
import { FeaturedBentoGrid } from './FeaturedBentoGrid';
import { FlagshipSuites } from './FlagshipSuites';
import { MagneticButton } from '../common/InteractiveButton';
import { AnimatedActionGlyph } from '../common/AnimatedActionGlyphs';

const DEFAULT_QUICK_ACCESS_IDS = [
  'compress-pdf',
  'merge-pdf',
  'image-compressor',
  'image-submission-compressor',
  'compiler',
  'whiteboard',
];

export const HomePage: React.FC = () => {
  const {
    setActiveToolId,
    recentToolIds,
    clearRecentTools,
    favoriteToolIds,
    toggleFavoriteTool,
    isFavoriteTool,
    clearFavoriteTools,
  } = useToolTrack();

  const shouldReduceMotion = useReducedMotion();
  const shortcutLabel = useSearchShortcutLabel();
  const heroSpotlightRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [isSwitchingCategory, setIsSwitchingCategory] = useState(false);
  const [directoryFilter, setDirectoryFilter] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const recentTools = useMemo(
    () =>
      (recentToolIds || [])
        .map((id) => TOOLS_LIST.find((t) => t.id === id))
        .filter((t): t is (typeof TOOLS_LIST)[number] => Boolean(t)),
    [recentToolIds]
  );

  const favoriteTools = useMemo(
    () =>
      (favoriteToolIds || [])
        .map((id) => TOOLS_LIST.find((t) => t.id === id))
        .filter((t): t is (typeof TOOLS_LIST)[number] => Boolean(t)),
    [favoriteToolIds]
  );

  const quickAccessTools = useMemo(() => {
    if (recentTools.length >= 4) return recentTools.slice(0, 6);
    const seen = new Set(recentTools.map((t) => t.id));
    const fill = DEFAULT_QUICK_ACCESS_IDS.filter((id) => !seen.has(id))
      .map((id) => TOOLS_LIST.find((t) => t.id === id))
      .filter((t): t is (typeof TOOLS_LIST)[number] => Boolean(t));
    return [...recentTools, ...fill].slice(0, 6);
  }, [recentTools]);

  const handleCategorySelect = (categoryId: string) => {
    if (categoryId === activeCategory) return;
    if (!shouldReduceMotion) {
      setIsSwitchingCategory(true);
      setTimeout(() => setIsSwitchingCategory(false), 120);
    }
    setActiveCategory(categoryId);
  };

  useEffect(() => {
    const handleSelectCategory = (e: Event) => {
      const customEvent = e as CustomEvent<{ categoryId: string }>;
      if (customEvent.detail?.categoryId) {
        setActiveCategory(customEvent.detail.categoryId);
      }
    };
    window.addEventListener('tooltrack:select-category', handleSelectCategory);
    return () => window.removeEventListener('tooltrack:select-category', handleSelectCategory);
  }, []);

  const categories: { id: string; label: string; count: number; accent: CategoryAccentKey }[] = [
    { id: 'all', label: 'All Tools', count: TOOLS_LIST.length, accent: 'default' },
    {
      id: 'pdf',
      label: 'PDF Tools',
      count: TOOLS_LIST.filter((t) =>
        ['page-tools', 'organize', 'optimize', 'security', 'inspector'].includes(t.category)
      ).length,
      accent: 'pdf',
    },
    {
      id: 'convert',
      label: 'Office & Convert',
      count: TOOLS_LIST.filter((t) =>
        ['convert-to-pdf', 'convert-from-pdf'].includes(t.category)
      ).length,
      accent: 'office',
    },
    {
      id: 'image-tools',
      label: 'Image Tools',
      count: TOOLS_LIST.filter((t) => t.category === 'image-tools').length,
      accent: 'image',
    },
    {
      id: 'design-tools',
      label: 'Whiteboard & Design',
      count: TOOLS_LIST.filter((t) => t.category === 'design-tools').length,
      accent: 'whiteboard',
    },
    {
      id: 'student-tools',
      label: 'Student Tools',
      count: TOOLS_LIST.filter((t) => t.category === 'student-tools').length,
      accent: 'student',
    },
    {
      id: 'ocr',
      label: 'OCR',
      count: TOOLS_LIST.filter((t) => t.category === 'ocr').length,
      accent: 'student',
    },
    {
      id: 'utilities',
      label: 'Developer & Utilities',
      count: TOOLS_LIST.filter((t) => t.category === 'utilities').length,
      accent: 'developer',
    },
  ];

  const displayedTools = useMemo(() => {
    let baseList = TOOLS_LIST;

    if (activeCategory !== 'all') {
      if (activeCategory === 'pdf') {
        baseList = TOOLS_LIST.filter((tool) =>
          ['page-tools', 'organize', 'optimize', 'security', 'inspector'].includes(tool.category)
        );
      } else if (activeCategory === 'convert') {
        baseList = TOOLS_LIST.filter((tool) =>
          ['convert-to-pdf', 'convert-from-pdf'].includes(tool.category)
        );
      } else {
        baseList = TOOLS_LIST.filter((tool) => tool.category === activeCategory);
      }
    }

    if (!directoryFilter.trim()) {
      return baseList;
    }

    const scoredResults = searchTools(directoryFilter, 50);
    const scoredIds = new Set(scoredResults.map((s) => s.tool.id));
    return baseList.filter((tool) => scoredIds.has(tool.id));
  }, [directoryFilter, activeCategory]);

  const scrollToDirectory = () => {
    document.getElementById('tools-directory')?.scrollIntoView({ behavior: 'smooth' });
  };

  const faqs = [
    {
      q: 'Do my files stay on my device?',
      a: 'Most ToolTracker utilities — including PDF merging, splitting, compression, OCR, Whiteboard, image utilities, and core browser compiler features — run locally inside your browser. When optional server-assisted routes are used, files are handled transiently and are not permanently stored.',
    },
    {
      q: 'Can I use the Python, C, and C++ Compiler offline?',
      a: 'Yes for supported browser runtimes. Open the Compiler and download the runtime packages you need via the Offline Manager. Once cached locally, Python 3.12 (including NumPy, pandas, Matplotlib, and scikit-learn) runs without an active internet connection.',
    },
    {
      q: 'Do I need an account or subscription?',
      a: 'No sign-up, account, or payment is required to use ToolTracker. Your favorite tools, recent history, searches, and local whiteboard drafts stay saved in your browser storage.',
    },
    {
      q: 'Are the homepage previews real processing outputs?',
      a: 'No. The interactive previews in the hero and flagship showcase sections are lightweight visual examples so the homepage loads instantly without pulling down compiler, PDF, or OCR runtimes. Open any tool for live file processing or code execution.',
    },
    {
      q: 'Does ToolTracker work on phones and tablets?',
      a: 'Yes. Layouts adapt cleanly across desktop monitors, laptops, tablets, and mobile phones, and you can install ToolTracker as a Progressive Web App (PWA) for quick launching.',
    },
  ];

  const heroFade = shouldReduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.32, ease: [0.16, 1, 0.3, 1] as const },
      };

  return (
    <div className="w-full">
      {/* ================================================================= */}
      {/* 1. ASYMMETRIC SPLIT-SCREEN HERO                                   */}
      {/* ================================================================= */}
      <section
        onMouseMove={(e) => {
          if (shouldReduceMotion || !heroSpotlightRef.current) return;
          const rect = e.currentTarget.getBoundingClientRect();
          heroSpotlightRef.current.style.setProperty('--mx', `${(((e.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`);
          heroSpotlightRef.current.style.setProperty('--my', `${(((e.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`);
        }}
        className="relative overflow-x-clip border-b border-[#E2E8F0]/70 dark:border-[#1F2A3E]/70 tt-ambient-hero"
      >
        {/* Cursor-responsive ambient light */}
        <div
          ref={heroSpotlightRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 tt-hero-spotlight transition-opacity duration-300"
        />
        {/* Subtle hairline background pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 tt-subtle-grid [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_25%,transparent_100%)]"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Value Prop + Smart Search + CTAs */}
            <motion.div {...heroFade} className="lg:col-span-5 space-y-6 text-left">
              <div className="space-y-4">
                <p className="text-xs font-semibold tracking-wide text-[#2563EB] dark:text-[#60A5FA]">
                  ToolTracker · Local-first productivity workspace
                </p>

                <h1 className="tt-display-hero font-bold text-[#0F172A] dark:text-[#F8FAFC] text-balance">
                  Create. Convert. Code.
                  <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#2563EB] to-[#4F46E5] dark:from-[#60A5FA] dark:to-[#A5B4FC]">
                    All in one place.
                  </span>
                </h1>

                <p className="text-base sm:text-[17px] text-[#475569] dark:text-[#AAB6CC] leading-relaxed max-w-lg">
                  From everyday file conversions to coding and creative whiteboards, bring your entire workflow together.
                </p>
              </div>

              {/* Intelligent Search Bar */}
              <div className="space-y-2.5 max-w-xl">
                <GlobalToolSearch variant="home" />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#475569] dark:text-[#AAB6CC] pl-0.5">
                  <span>Quick jump:</span>
                  {[
                    { id: 'merge-pdf', label: 'Merge PDF' },
                    { id: 'image-compressor', label: 'Compress Photo' },
                    { id: 'compiler', label: 'Python IDE' },
                    { id: 'whiteboard', label: 'Whiteboard' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveToolId(item.id)}
                      className="font-medium text-[#0F172A] dark:text-[#E2E8F0] hover:text-[#2563EB] dark:hover:text-[#60A5FA] transition cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Primary & Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <MagneticButton
                  onClick={scrollToDirectory}
                  glyph="all-tools"
                  glyphPosition="left"
                  glyphSize={20}
                  strength={7}
                  className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-[14px] sm:text-[15px] shadow-[0_10px_24px_-10px_rgba(37,99,235,0.65)] hover:shadow-[0_14px_30px_-10px_rgba(37,99,235,0.75)] cursor-pointer whitespace-nowrap"
                >
                  Explore all tools
                </MagneticButton>
                <MagneticButton
                  onClick={() => setActiveToolId('compiler')}
                  glyph="compiler"
                  glyphPosition="left"
                  glyphSize={20}
                  strength={6}
                  className="tt-glass-control inline-flex items-center justify-center px-5 py-3 rounded-xl text-[#0F172A] dark:text-[#F8FAFC] font-semibold text-[14px] sm:text-[15px] cursor-pointer whitespace-nowrap"
                >
                  Open Compiler
                </MagneticButton>
              </div>

              {/* Honest Trust Line (no fake stats or pill soup) */}
              <div className="pt-2 text-[13px] text-[#475569] dark:text-[#AAB6CC] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
                <span>Runs locally in your browser</span>
                <span aria-hidden="true">·</span>
                <span>No sign-up required</span>
                <span aria-hidden="true">·</span>
                <span>{TOOLS_LIST.length} built-in utilities</span>
              </div>
            </motion.div>

            {/* Right Column: Interactive 4-Tab Showcase */}
            <motion.div
              {...(shouldReduceMotion
                ? {}
                : {
                    initial: { opacity: 0, y: 18 },
                    animate: { opacity: 1, y: 0 },
                    transition: { duration: 0.38, delay: 0.06, ease: [0.16, 1, 0.3, 1] as const },
                  })}
              className="lg:col-span-7"
            >
              <HeroShowcase onOpenTool={setActiveToolId} />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 space-y-18 sm:space-y-22">
        {/* ================================================================= */}
        {/* 2. QUICK ACCESS, RECENTLY USED & FAVORITES                        */}
        {/* ================================================================= */}
        <motion.section
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {recentTools.length > 0 ? (
                <Clock className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
              ) : (
                <Zap className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
              )}
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                {recentTools.length > 0 ? 'Quick access & recently used' : 'Quick access'}
              </h2>
            </div>

            {recentTools.length > 0 && (
              <button
                type="button"
                onClick={clearRecentTools}
                className="tt-glyph-host text-xs text-[#475569] dark:text-[#AAB6CC] hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <AnimatedActionGlyph name="delete" size={14} />
                <span>Clear history</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {quickAccessTools.map((tool) => {
              const Icon = getIconComponent(tool.iconName);
              const accent = getToolAccent(tool.category, tool.id);
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveToolId(tool.id)}
                  className={`tt-glass-card group p-3.5 rounded-xl ${accent.hoverBorder} text-left flex items-center gap-3 min-h-[60px] transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer`}
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${accent.iconBg} ${accent.iconText}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug line-clamp-2 group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition">
                    {tool.name}
                  </span>
                </button>
              );
            })}
          </div>

          {favoriteTools.length > 0 && (
            <div className="pt-2 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  <span>Pinned favorites</span>
                  <span className="text-[#475569] dark:text-[#AAB6CC] font-normal tabular-nums">
                    · {favoriteTools.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={clearFavoriteTools}
                  className="text-[11px] text-[#475569] dark:text-[#AAB6CC] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {favoriteTools.map((tool) => {
                  const Icon = getIconComponent(tool.iconName);
                  return (
                    <button
                      key={`pin-${tool.id}`}
                      type="button"
                      onClick={() => setActiveToolId(tool.id)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/25 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:border-amber-400 transition cursor-pointer"
                    >
                      <Icon className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                      <span>{tool.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </motion.section>

        {/* ================================================================= */}
        {/* 3. FEATURED TOOLS BENTO GRID                                      */}
        {/* ================================================================= */}
        <FeaturedBentoGrid onOpenTool={setActiveToolId} />

        {/* ================================================================= */}
        {/* 4. FLAGSHIP PRODUCT SHOWCASE (Compiler, Whiteboard, Student Suite)*/}
        {/* ================================================================= */}
        <FlagshipSuites onOpenTool={setActiveToolId} />

        {/* ================================================================= */}
        {/* 5. COMPLETE SEARCHABLE TOOL DIRECTORY                             */}
        {/* ================================================================= */}
        <section id="tools-directory" className="scroll-mt-24 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="tt-display-section font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                All tools directory
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#AAB6CC] tabular-nums">
                Browse all {TOOLS_LIST.length} utilities by category or filter by keyword.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 h-9 px-3 rounded-xl bg-white dark:bg-[#101522] border border-[#E2E8F0] dark:border-[#1F2A3E] focus-within:border-[#2563EB] dark:focus-within:border-[#60A5FA] focus-within:ring-2 focus-within:ring-[#2563EB]/15 w-56 sm:w-64 transition">
                <Search className="w-3.5 h-3.5 text-[#475569] dark:text-[#AAB6CC] shrink-0" />
                <input
                  type="text"
                  value={directoryFilter}
                  onChange={(e) => setDirectoryFilter(e.target.value)}
                  placeholder="Filter tools..."
                  className="flex-1 min-w-0 bg-transparent border-none text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none"
                />
                {directoryFilter && (
                  <button
                    type="button"
                    onClick={() => setDirectoryFilter('')}
                    className="text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                    aria-label="Clear filter"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <span className="text-xs font-medium text-[#475569] dark:text-[#AAB6CC] whitespace-nowrap tabular-nums">
                {displayedTools.length} shown
              </span>
            </div>
          </div>

          {/* Category Filter Tabs with smooth sliding pill */}
          <div
            className="flex items-center gap-1 p-1.5 rounded-2xl tt-glass-track overflow-x-auto scrollbar-none w-fit max-w-full"
            role="tablist"
            aria-label="Tool categories"
          >
            {categories.map((cat) => {
              const active = activeCategory === cat.id;
              const accent = getAccentByKey(cat.accent);
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCategorySelect(cat.id)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[13px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? 'text-white dark:text-[#080B14] font-semibold'
                      : 'text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="home-category-slide"
                      transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.7 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-[#0F172A] dark:bg-[#F8FAFC] shadow-sm"
                    />
                  )}
                  {cat.id !== 'all' && (
                    <span
                      className={`relative z-10 w-1.5 h-1.5 rounded-full ${
                        active ? 'bg-current opacity-85' : accent.dot
                      }`}
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                  <span className="relative z-10 opacity-65 tabular-nums">{cat.count}</span>
                </button>
              );
            })}
          </div>

          {/* Uniform Compact Grid */}
          {isSwitchingCategory ? (
            <ToolCardSkeletonGrid count={8} />
          ) : displayedTools.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-[#101522] border border-[#E2E8F0] dark:border-[#1F2A3E] space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] dark:bg-[#171E2E] text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center mx-auto">
                <FileQuestion className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
                  No tools found for “{directoryFilter}”
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#AAB6CC] max-w-sm mx-auto">
                  Try another keyword or clear your filter to browse all tools.
                </p>
              </div>
              <MagneticButton
                onClick={() => {
                  setDirectoryFilter('');
                  setActiveCategory('all');
                }}
                glyph="all-tools"
                glyphSize={14}
                strength={3}
                className="px-4 py-2 rounded-xl bg-[#2563EB] text-white hover:bg-[#1D4ED8] text-xs font-semibold cursor-pointer"
              >
                Show all tools
              </MagneticButton>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {displayedTools.map((tool) => {
                const Icon = getIconComponent(tool.iconName);
                const accent = getToolAccent(tool.category, tool.id);
                const isFav = isFavoriteTool(tool.id);

                return (
                  <div
                    key={tool.id}
                    onClick={() => setActiveToolId(tool.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveToolId(tool.id);
                      }
                    }}
                    className={`group p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#101522] border border-[#E2E8F0] dark:border-[#1F2A3E] ${accent.hoverBorder} hover:shadow-sm transition-all duration-150 hover:-translate-y-0.5 text-left flex flex-col justify-between min-h-[160px] cursor-pointer`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${accent.iconBg} ${accent.iconText}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <motion.button
                          type="button"
                          whileTap={shouldReduceMotion ? undefined : { scale: 0.78 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFavoriteTool(tool.id);
                          }}
                          className="tt-glyph-host p-1.5 rounded-md text-[#475569]/50 dark:text-[#AAB6CC]/50 hover:text-amber-500 transition cursor-pointer"
                          title={isFav ? 'Remove from favorites' : 'Pin to favorites'}
                          aria-label={isFav ? `Remove ${tool.name} from favorites` : `Add ${tool.name} to favorites`}
                        >
                          <AnimatedActionGlyph
                            name="favorites"
                            size={15}
                            active={isFav}
                            className={isFav ? 'text-amber-500' : ''}
                          />
                        </motion.button>
                      </div>

                      <div>
                        <div className="text-xs font-medium text-[#475569] dark:text-[#AAB6CC] mb-1">
                          {getCategoryLabel(tool.category)}
                        </div>
                        <h3 className="font-semibold text-[15px] text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition leading-snug">
                          {tool.name}
                        </h3>
                        <p className="text-[13px] text-[#475569] dark:text-[#AAB6CC] line-clamp-2 mt-1.5 leading-relaxed">
                          {tool.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ================================================================= */}
        {/* 6. CONCISE PLATFORM BENEFITS (Honest, No Fake Stats)              */}
        {/* ================================================================= */}
        <section className="relative overflow-hidden rounded-3xl tt-glass-card p-6 sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-500/10 dark:bg-blue-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-3xl"
          />
          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]/80 dark:divide-[#1F2A3E]">
            <div className="space-y-2.5 md:pr-6">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Local-first privacy
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#AAB6CC] leading-relaxed">
                Most PDF, image, whiteboard, and developer utilities run inside your browser tab so sensitive files stay on your device.
              </p>
            </div>

            <div className="space-y-2.5 pt-6 md:pt-0 md:px-6">
              <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center">
                <Zap className="w-4.5 h-4.5" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                No sign-up or clutter
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#AAB6CC] leading-relaxed">
                Open any tool directly, save favorites locally in your browser, and jump across tasks with {shortcutLabel} search.
              </p>
            </div>

            <div className="space-y-2.5 pt-6 md:pt-0 md:pl-6">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <WifiOff className="w-4.5 h-4.5" />
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                Offline-capable PWA
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#AAB6CC] leading-relaxed">
                Core utilities, the Whiteboard, and cached Python compiler packages continue working even when your connection drops.
              </p>
            </div>
          </div>
        </section>

        {/* ================================================================= */}
        {/* 7. MODERN FAQ ACCORDION                                           */}
        {/* ================================================================= */}
        <section className="max-w-3xl mx-auto space-y-5">
          <div className="text-center space-y-1.5">
            <h2 className="tt-display-section font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              Frequently asked questions
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#AAB6CC]">
              Straightforward answers about privacy, offline support, and how ToolTracker runs.
            </p>
          </div>

          <div className="divide-y divide-[#E2E8F0]/80 dark:divide-[#1F2A3E] rounded-2xl tt-glass-card overflow-hidden">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F8FAFC] dark:hover:bg-[#171E2E]/60 transition cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#475569] dark:text-[#AAB6CC] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#2563EB] dark:text-[#60A5FA]' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="content"
                        initial={shouldReduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-4 text-xs sm:text-sm text-[#475569] dark:text-[#AAB6CC] leading-relaxed">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
