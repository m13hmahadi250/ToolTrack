import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Clock,
  Menu,
  X,
  Layers,
  PenTool,
  Code2,
  Search,
  Sun,
  Moon,
  Star,
  GraduationCap,
  LayoutGrid,
  Trash2,
  ArrowRight,
  Home,
} from 'lucide-react';
import { useToolTrack } from '../../context/ToolTrackContext';
import { MegaMenu, getIconComponent } from './MegaMenu';
import { CommandPaletteModal, GlobalToolSearch } from './GlobalToolSearch';
import { ToolTrackBrand } from './ToolTrackBrand';
import { PWAInstallButton } from './PWAInstallButton';
import { TOOLS_LIST } from '../../data/toolsList';
import { getToolAccent } from '../../lib/categoryAccents';
import { useSearchShortcutLabel } from '../../lib/platform';
import type { ToolItem } from '../../types';
import { AnimatedActionGlyph, type AnimatedGlyphName } from './AnimatedActionGlyphs';
import { ButtonSurfaceFx } from './ButtonSurfaceFx';

type NavKey = 'home' | 'all-tools' | 'compiler' | 'whiteboard' | 'student';

export const Header: React.FC = () => {
  const {
    activeToolId,
    setActiveToolId,
    setActiveCategoryKey,
    jobs,
    setIsQueueOpen,
    setIsActivityOpen,
    isMegaMenuOpen,
    setIsMegaMenuOpen,
    darkMode,
    setDarkMode,
    favoriteToolIds,
    clearFavoriteTools,
  } = useToolTrack();

  const shouldReduceMotion = useReducedMotion();
  const shortcutLabel = useSearchShortcutLabel();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isFavoritesOpen, setIsFavoritesOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const favoritesRef = useRef<HTMLDivElement>(null);

  const activeJobsCount = jobs.filter(
    (j) => j.status === 'processing' || j.status === 'analyzing'
  ).length;
  const completedJobsCount = jobs.filter((j) => j.status === 'completed').length;

  const favoriteTools = useMemo(
    () =>
      (favoriteToolIds || [])
        .map((id) => TOOLS_LIST.find((t) => t.id === id))
        .filter((t): t is ToolItem => Boolean(t)),
    [favoriteToolIds]
  );

  // Scroll-adaptive glass transparency & floating elevation
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut & custom trigger event
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        e.stopPropagation();
        setIsCommandOpen(true);
        setIsFavoritesOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    const handleTriggerSearch = () => {
      setIsCommandOpen(true);
      setIsFavoritesOpen(false);
    };

    const handleEscape = () => {
      if (isFavoritesOpen) setIsFavoritesOpen(false);
      else if (isMobileMenuOpen) setIsMobileMenuOpen(false);
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener('tooltrack:trigger-search', handleTriggerSearch);
    window.addEventListener('tooltrack:escape', handleEscape);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('tooltrack:trigger-search', handleTriggerSearch);
      window.removeEventListener('tooltrack:escape', handleEscape);
    };
  }, [isFavoritesOpen, isMobileMenuOpen]);

  // Close favorites popover on outside click
  useEffect(() => {
    if (!isFavoritesOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (favoritesRef.current && !favoritesRef.current.contains(e.target as Node)) {
        setIsFavoritesOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [isFavoritesOpen]);

  const goHome = () => {
    setActiveToolId(null);
    setActiveCategoryKey(null);
    setIsMobileMenuOpen(false);
    setIsFavoritesOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goStudentTools = () => {
    setIsMobileMenuOpen(false);
    setIsFavoritesOpen(false);
    if (!activeToolId) {
      const suite = document.getElementById('student-suite');
      if (suite) {
        suite.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    setActiveToolId(null);
    setActiveCategoryKey(null);
    setTimeout(() => {
      const suite = document.getElementById('student-suite');
      if (suite) {
        suite.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.dispatchEvent(
          new CustomEvent('tooltrack:select-category', {
            detail: { categoryId: 'student-tools' },
          })
        );
        document.getElementById('tools-directory')?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 60);
  };

  const activeNavKey: NavKey | null = isMegaMenuOpen
    ? 'all-tools'
    : activeToolId === 'compiler'
    ? 'compiler'
    : activeToolId === 'whiteboard'
    ? 'whiteboard'
    : activeToolId === 'assignment-pdf-maker' ||
      activeToolId === 'notes-to-pdf' ||
      activeToolId === 'pdf-submission-compressor' ||
      activeToolId === 'image-submission-compressor'
    ? 'student'
    : activeToolId === null
    ? 'home'
    : null;

  const navItems: {
    key: NavKey;
    label: string;
    glyph: AnimatedGlyphName;
    iconClass: string;
    onClick: () => void;
    ariaExpanded?: boolean;
    ariaHasPopup?: 'dialog';
  }[] = [
    {
      key: 'home',
      label: 'Home',
      glyph: 'home',
      iconClass: 'text-[#2563EB] dark:text-[#60A5FA]',
      onClick: goHome,
    },
    {
      key: 'all-tools',
      label: 'All Tools',
      glyph: 'all-tools',
      iconClass: 'text-slate-700 dark:text-slate-200',
      onClick: () => {
        setIsFavoritesOpen(false);
        setIsMegaMenuOpen((prev) => !prev);
      },
      ariaExpanded: isMegaMenuOpen,
      ariaHasPopup: 'dialog',
    },
    {
      key: 'compiler',
      label: 'Compiler',
      glyph: 'compiler',
      iconClass: 'text-indigo-500 dark:text-indigo-400',
      onClick: () => {
        setIsFavoritesOpen(false);
        setActiveToolId('compiler');
      },
    },
    {
      key: 'whiteboard',
      label: 'Whiteboard',
      glyph: 'whiteboard',
      iconClass: 'text-violet-500 dark:text-violet-400',
      onClick: () => {
        setIsFavoritesOpen(false);
        setActiveToolId('whiteboard');
      },
    },
    {
      key: 'student',
      label: 'Student',
      glyph: 'student',
      iconClass: 'text-amber-500 dark:text-amber-400',
      onClick: goStudentTools,
    },
  ];

  return (
    <>
      {/* Outer floating wrapper — stays sticky in flow with subtle top breathing room */}
      <header
        className={`sticky top-0 z-40 w-full px-3 sm:px-5 lg:px-6 transition-[padding] duration-300 ease-out pointer-events-none ${
          isScrolled ? 'pt-2 pb-1' : 'pt-2.5 sm:pt-3.5 pb-1.5'
        }`}
      >
        <div
          className={`pointer-events-auto relative max-w-[1280px] mx-auto rounded-2xl transition-all duration-300 ease-out ${
            isScrolled
              ? 'tt-glass-nav-scrolled h-[54px] sm:h-[58px]'
              : 'tt-glass-nav h-[58px] sm:h-[64px]'
          } px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3`}
        >
          {/* Left: Redesigned Brand Lockup */}
          <button
            type="button"
            onClick={goHome}
            className="group text-left cursor-pointer rounded-xl px-1 py-1 focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:outline-none shrink-0 whitespace-nowrap"
            aria-label="ToolTracker Home"
          >
            <ToolTrackBrand
              iconClassName={
                isScrolled
                  ? 'w-7 h-7 sm:w-8 sm:h-8 transition-all duration-300'
                  : 'w-8 h-8 sm:w-[34px] sm:h-[34px] transition-all duration-300'
              }
            />
          </button>

          {/* Center: Frosted Segmented Navigation Track with sliding active pill */}
          <nav
            className="hidden lg:flex items-center p-1 rounded-xl tt-glass-track shrink-0"
            aria-label="Main Navigation"
          >
            {navItems.map((item) => {
              const isActive = activeNavKey === item.key;

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={item.onClick}
                  aria-expanded={item.ariaExpanded}
                  aria-haspopup={item.ariaHasPopup}
                  data-tt-action={item.glyph}
                  className={`tt-nav-btn-fx tt-glyph-host group/nav relative flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-[13px] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    isActive
                      ? 'text-[#0F172A] dark:text-[#F8FAFC] font-semibold'
                      : 'text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] font-medium'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="tt-nav-active-pill"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }
                      }
                      className="absolute inset-0 rounded-[10px] tt-glass-active-pill"
                      aria-hidden="true"
                    />
                  )}
                  <ButtonSurfaceFx action={item.glyph} />
                  <span aria-hidden="true" className="tt-btn-sweep pointer-events-none" />
                  <span aria-hidden="true" className="tt-btn-border-trace pointer-events-none" />
                  <AnimatedActionGlyph
                    name={item.glyph}
                    size={17}
                    className={`relative z-10 ${
                      isActive ? item.iconClass : 'opacity-85 group-hover/nav:opacity-100'
                    }`}
                  />
                  <span className="tt-btn-text relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Frosted Glass Utility Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Search Pill Trigger */}
            <button
              type="button"
              onClick={() => {
                setIsFavoritesOpen(false);
                setIsCommandOpen(true);
              }}
              data-tt-action="search"
              className="tt-nav-btn-fx tt-glyph-host hidden sm:flex items-center gap-2 h-9 px-3 rounded-xl tt-glass-control text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer shrink-0 whitespace-nowrap"
              aria-label="Open search command palette"
            >
              <ButtonSurfaceFx action="search" />
              <span aria-hidden="true" className="tt-btn-sweep pointer-events-none" />
              <span aria-hidden="true" className="tt-btn-border-trace pointer-events-none" />
              <AnimatedActionGlyph name="search" size={17} className="relative z-10" />
              <span className="tt-btn-text relative z-10 text-xs font-medium pr-1 hidden xl:inline">Search tools...</span>
              <span className="tt-btn-text relative z-10 text-xs font-medium xl:hidden">Search</span>
              <kbd className="relative z-10 inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-black/[0.04] dark:bg-white/[0.06] border border-black/[0.07] dark:border-white/[0.1] text-[#475569] dark:text-[#CBD5E1]">
                {shortcutLabel}
              </kbd>
            </button>

            {/* Mobile Search Icon */}
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              className="tt-glyph-host sm:hidden h-9 w-9 rounded-xl flex items-center justify-center tt-glass-control text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
              aria-label="Search tools"
            >
              <AnimatedActionGlyph name="search" size={16} className="relative z-10" />
            </button>

            {/* Favorites Quick Popover */}
            <div ref={favoritesRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setIsFavoritesOpen((prev) => !prev)}
                className={`tt-glyph-host h-9 w-9 rounded-xl flex items-center justify-center tt-glass-control cursor-pointer relative ${
                  isFavoritesOpen
                    ? 'text-amber-500 border-amber-400/50 dark:border-amber-400/40'
                    : 'text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                }`}
                title="Favorite Tools"
                aria-label="Favorite Tools"
                aria-expanded={isFavoritesOpen}
              >
                <AnimatedActionGlyph
                  name="favorites"
                  size={16}
                  active={favoriteTools.length > 0}
                  className={`relative z-10 ${favoriteTools.length > 0 ? 'text-amber-500' : ''}`}
                />
                {favoriteTools.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-amber-500 z-10" />
                )}
              </button>

              <AnimatePresence>
                {isFavoritesOpen && (
                  <motion.div
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 mt-2.5 w-76 rounded-2xl tt-glass-surface overflow-hidden z-50 origin-top-right"
                  >
                    <div className="px-4 py-3 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        Favorites
                        {favoriteTools.length > 0 && (
                          <span className="text-[#475569] dark:text-[#AAB6CC] font-normal tabular-nums">
                            · {favoriteTools.length}
                          </span>
                        )}
                      </span>
                      {favoriteTools.length > 0 && (
                        <button
                          type="button"
                          onClick={clearFavoriteTools}
                          className="text-[11px] text-[#475569] dark:text-[#AAB6CC] hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 cursor-pointer transition"
                        >
                          <Trash2 className="w-3 h-3" />
                          Clear
                        </button>
                      )}
                    </div>

                    <div className="p-2 max-h-72 overflow-y-auto">
                      {favoriteTools.length === 0 ? (
                        <div className="py-7 px-4 text-center text-xs text-[#475569] dark:text-[#AAB6CC] leading-relaxed">
                          Star any tool in the directory to pin it here for one-click access.
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {favoriteTools.map((tool) => {
                            const Icon = getIconComponent(tool.iconName);
                            const accent = getToolAccent(tool.category, tool.id);
                            return (
                              <button
                                key={tool.id}
                                type="button"
                                onClick={() => {
                                  setActiveToolId(tool.id);
                                  setIsFavoritesOpen(false);
                                }}
                                className="w-full flex items-center gap-2.5 p-2 rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition text-left cursor-pointer group"
                              >
                                <div
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${accent.iconBg} ${accent.iconText}`}
                                >
                                  <Icon className="w-4 h-4" />
                                </div>
                                <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate flex-1 group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition">
                                  {tool.name}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#475569] dark:text-[#AAB6CC] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition" />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* PWA Install Button */}
            <PWAInstallButton className="hidden xl:flex" />

            {/* Theme Switcher with smooth sun <-> moon morph */}
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="tt-glyph-host h-9 w-9 rounded-xl flex items-center justify-center tt-glass-control text-[#475569] dark:text-amber-300 hover:text-[#0F172A] dark:hover:text-amber-200 cursor-pointer overflow-hidden"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              <AnimatedActionGlyph
                name="theme"
                size={17}
                active={darkMode}
                className="relative z-10"
              />
            </button>

            {/* Queue Button */}
            <button
              type="button"
              onClick={() => {
                setIsFavoritesOpen(false);
                setIsQueueOpen(true);
              }}
              className="tt-glyph-host relative h-9 w-9 rounded-xl hidden sm:flex items-center justify-center tt-glass-control text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
              title="Processing Queue"
              aria-label="Processing Queue"
            >
              <AnimatedActionGlyph name="layers" size={16} className="relative z-10" />
              {activeJobsCount > 0 ? (
                <span className="absolute -top-1 -right-1 z-20 inline-flex rounded-full h-4 min-w-4 px-1 bg-[#2563EB] text-white text-[10px] font-bold tabular-nums items-center justify-center shadow-sm">
                  {activeJobsCount}
                </span>
              ) : completedJobsCount > 0 ? (
                <span className="absolute -top-1 -right-1 z-20 inline-flex rounded-full h-4 min-w-4 px-1 bg-emerald-500 text-white text-[10px] font-bold tabular-nums items-center justify-center shadow-sm">
                  {completedJobsCount}
                </span>
              ) : null}
            </button>

            {/* Recent Activity Button */}
            <button
              type="button"
              onClick={() => {
                setIsFavoritesOpen(false);
                setIsActivityOpen(true);
              }}
              className="tt-glyph-host h-9 w-9 rounded-xl hidden sm:flex items-center justify-center tt-glass-control text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
              title="Recent Activity"
              aria-label="Recent Activity"
            >
              <AnimatedActionGlyph name="clock" size={16} className="relative z-10" />
            </button>

            {/* Mobile Drawer Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="h-9 w-9 rounded-xl flex items-center justify-center lg:hidden tt-glass-control text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-[#F8FAFC] cursor-pointer"
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
            </button>
          </div>
        </div>

        {/* Floating Mobile Glass Navigation Drawer */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="pointer-events-auto fixed inset-0 z-30 bg-[#080B14]/45 backdrop-blur-xs lg:hidden"
                onClick={() => setIsMobileMenuOpen(false)}
              />
              <motion.div
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-auto relative z-40 lg:hidden max-w-[1280px] mx-auto mt-2 rounded-2xl tt-glass-surface px-4 py-4 space-y-3 max-h-[80vh] overflow-y-auto origin-top"
              >
                <GlobalToolSearch
                  variant="mobile"
                  placeholder="Search tools or tasks..."
                  onSelectTool={(toolId) => {
                    setActiveToolId(toolId);
                    setIsMobileMenuOpen(false);
                  }}
                />

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={goHome}
                    data-tt-action="home"
                    className={`tt-nav-btn-fx tt-glyph-host p-3 rounded-xl border text-left text-xs font-semibold flex items-center gap-2 cursor-pointer ${
                      activeNavKey === 'home'
                        ? 'bg-[#2563EB]/10 border-[#2563EB]/35 text-[#2563EB] dark:text-[#60A5FA]'
                        : 'border-black/[0.07] dark:border-white/[0.09] bg-black/[0.025] dark:bg-white/[0.04] text-[#0F172A] dark:text-[#F8FAFC]'
                    }`}
                  >
                    <ButtonSurfaceFx action="home" />
                    <span aria-hidden="true" className="tt-btn-sweep pointer-events-none" />
                    <span aria-hidden="true" className="tt-btn-border-trace pointer-events-none" />
                    <AnimatedActionGlyph name="home" size={18} className="relative z-10" />
                    <span className="tt-btn-text relative z-10">Home</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMegaMenuOpen(true);
                      setIsMobileMenuOpen(false);
                    }}
                    data-tt-action="all-tools"
                    className="tt-nav-btn-fx tt-glyph-host p-3 rounded-xl border border-black/[0.07] dark:border-white/[0.09] bg-black/[0.025] dark:bg-white/[0.04] text-left text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center justify-between cursor-pointer"
                  >
                    <ButtonSurfaceFx action="all-tools" />
                    <span aria-hidden="true" className="tt-btn-sweep pointer-events-none" />
                    <span aria-hidden="true" className="tt-btn-border-trace pointer-events-none" />
                    <span className="relative z-10 flex items-center gap-2">
                      <AnimatedActionGlyph name="all-tools" size={18} />
                      <span className="tt-btn-text">All Tools</span>
                    </span>
                    <span className="relative z-10 text-[#2563EB] dark:text-[#60A5FA] tabular-nums">
                      {TOOLS_LIST.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveToolId('compiler');
                      setIsMobileMenuOpen(false);
                    }}
                    data-tt-action="compiler"
                    className="tt-nav-btn-fx tt-glyph-host p-3 rounded-xl border border-indigo-400/25 bg-indigo-500/10 text-left text-xs font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-2 cursor-pointer"
                  >
                    <ButtonSurfaceFx action="compiler" />
                    <span aria-hidden="true" className="tt-btn-sweep pointer-events-none" />
                    <span aria-hidden="true" className="tt-btn-border-trace pointer-events-none" />
                    <AnimatedActionGlyph name="compiler" size={18} className="relative z-10" />
                    <span className="tt-btn-text relative z-10">Compiler</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveToolId('whiteboard');
                      setIsMobileMenuOpen(false);
                    }}
                    data-tt-action="whiteboard"
                    className="tt-nav-btn-fx tt-glyph-host p-3 rounded-xl border border-violet-400/25 bg-violet-500/10 text-left text-xs font-semibold text-violet-700 dark:text-violet-300 flex items-center gap-2 cursor-pointer"
                  >
                    <ButtonSurfaceFx action="whiteboard" />
                    <span aria-hidden="true" className="tt-btn-sweep pointer-events-none" />
                    <span aria-hidden="true" className="tt-btn-border-trace pointer-events-none" />
                    <AnimatedActionGlyph name="whiteboard" size={18} className="relative z-10" />
                    <span className="tt-btn-text relative z-10">Whiteboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={goStudentTools}
                    data-tt-action="student"
                    className="tt-nav-btn-fx tt-glyph-host p-3 rounded-xl border border-amber-400/30 bg-amber-500/10 text-left text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-2 cursor-pointer col-span-2"
                  >
                    <ButtonSurfaceFx action="student" />
                    <span aria-hidden="true" className="tt-btn-sweep pointer-events-none" />
                    <span aria-hidden="true" className="tt-btn-border-trace pointer-events-none" />
                    <AnimatedActionGlyph name="student" size={18} className="relative z-10" />
                    <span className="tt-btn-text relative z-10">Student Suite &amp; Portal Size Tools</span>
                  </button>
                </div>

                {favoriteTools.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#AAB6CC] flex items-center gap-1.5 px-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      Favorites
                    </div>
                    <div className="grid grid-cols-1 gap-1">
                      {favoriteTools.slice(0, 5).map((tool) => {
                        const Icon = getIconComponent(tool.iconName);
                        const accent = getToolAccent(tool.category, tool.id);
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            onClick={() => {
                              setActiveToolId(tool.id);
                              setIsMobileMenuOpen(false);
                            }}
                            className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] text-left text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer"
                          >
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center ${accent.iconBg} ${accent.iconText}`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <span className="truncate">{tool.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => {
                      setIsActivityOpen(true);
                      setIsMobileMenuOpen(false);
                    }}
                    className="p-2.5 rounded-xl tt-glass-control text-xs font-medium text-[#475569] dark:text-[#AAB6CC] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Activity
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsQueueOpen(true);
                      setIsMobileMenuOpen(false);
                    }}
                    className="p-2.5 rounded-xl tt-glass-control text-xs font-medium text-[#475569] dark:text-[#AAB6CC] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Queue
                  </button>
                </div>

                <PWAInstallButton variant="full" className="w-full justify-center py-2" />
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </header>

      <MegaMenu isOpen={isMegaMenuOpen} onClose={() => setIsMegaMenuOpen(false)} />
      <CommandPaletteModal isOpen={isCommandOpen} onClose={() => setIsCommandOpen(false)} />
    </>
  );
};
