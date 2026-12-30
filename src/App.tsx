import React, { Suspense, lazy, useEffect, useState, useRef } from 'react';
import { ToolTrackProvider, useToolTrack } from './context/ToolTrackContext';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { ProcessingQueueModal } from './components/common/ProcessingQueueModal';
import { RecentActivityModal } from './components/common/RecentActivityModal';
import { HomePage } from './components/home/HomePage';
import { ToolGuideSection } from './components/common/ToolGuideSection';
import { NotFoundPage } from './components/common/NotFoundPage';
import { CategoryLandingPage } from './components/category/CategoryLandingPage';
import { CATEGORIES_SEO, TOOLS_SEO, SITE_CONFIG } from './data/seoRegistry';
import { ToolContentSkeleton } from './components/common/SkeletonLoader';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { ChevronRight, Home, Star, Wifi, Cloud, Download, Eye } from 'lucide-react';
import { TOOLS_LIST, getToolOfflineCapability } from './data/toolsList';
import { inspectCompilerCache, type CacheCheckStatus } from './lib/offlineCompilerCache';
import { getToolVisualTheme } from './lib/toolVisualThemes';
import { getUniqueToolBackgroundStyle } from './lib/uniqueToolBackgrounds';
import { initGlobalButtonEffects } from './lib/globalButtonEffects';
import { AnimatedActionGlyph } from './components/common/AnimatedActionGlyphs';

function lazyNamed<P extends object, K extends string>(
  loader: () => Promise<Record<K, React.ComponentType<P>>>,
  exportName: K
): React.LazyExoticComponent<React.ComponentType<P>> {
  return lazy(() => loader().then((mod) => ({ default: mod[exportName] })));
}

// Specialized tool components (code-split per tool workspace)
const PageSizeNormalizer = lazyNamed(() => import('./components/tools/PageSizeNormalizer'), 'PageSizeNormalizer');
const MergePdfTool = lazyNamed(() => import('./components/tools/MergePdfTool'), 'MergePdfTool');
const SplitPdfTool = lazyNamed(() => import('./components/tools/SplitPdfTool'), 'SplitPdfTool');
const OrganizePdfTool = lazyNamed(() => import('./components/tools/OrganizePdfTool'), 'OrganizePdfTool');
const CompressPdfTool = lazyNamed(() => import('./components/tools/CompressPdfTool'), 'CompressPdfTool');
const ConvertToPdfTool = lazyNamed(() => import('./components/tools/ConvertToPdfTool'), 'ConvertToPdfTool');
const ConvertFromPdfTool = lazyNamed(() => import('./components/tools/ConvertFromPdfTool'), 'ConvertFromPdfTool');
const PdfToWordTool = lazyNamed(() => import('./components/tools/PdfToWordTool'), 'PdfToWordTool');
const ImageTools = lazyNamed(() => import('./components/tools/ImageTools'), 'ImageTools');
const BackgroundRemoverTool = lazyNamed(() => import('./components/tools/BackgroundRemoverTool'), 'BackgroundRemoverTool');
const BackgroundChangerTool = lazyNamed(() => import('./components/tools/BackgroundChangerTool'), 'BackgroundChangerTool');
const ImageFormatConverterTool = lazyNamed(() => import('./components/tools/ImageFormatConverterTool'), 'ImageFormatConverterTool');
const ImageWatermarkTool = lazyNamed(() => import('./components/tools/ImageWatermarkTool'), 'ImageWatermarkTool');
const ImageTextTool = lazyNamed(() => import('./components/tools/ImageTextTool'), 'ImageTextTool');
const ImageCropResizeTool = lazyNamed(() => import('./components/tools/ImageCropResizeTool'), 'ImageCropResizeTool');
const ColorPickerTool = lazyNamed(() => import('./components/tools/ColorPickerTool'), 'ColorPickerTool');
const ImageInfoTool = lazyNamed(() => import('./components/tools/ImageInfoTool'), 'ImageInfoTool');
const BatchImageProcessor = lazyNamed(() => import('./components/tools/BatchImageProcessor'), 'BatchImageProcessor');
const AssignmentPdfMaker = lazyNamed(() => import('./components/tools/AssignmentPdfMaker'), 'AssignmentPdfMaker');
const NotesToPdfTool = lazyNamed(() => import('./components/tools/NotesToPdfTool'), 'NotesToPdfTool');
const PdfSubmissionCompressor = lazyNamed(() => import('./components/tools/PdfSubmissionCompressor'), 'PdfSubmissionCompressor');
const ImageSubmissionCompressor = lazyNamed(() => import('./components/tools/ImageSubmissionCompressor'), 'ImageSubmissionCompressor');
const PdfEditTool = lazyNamed(() => import('./components/tools/PdfEditTool'), 'PdfEditTool');
const PdfSecurityTool = lazyNamed(() => import('./components/tools/PdfSecurityTool'), 'PdfSecurityTool');
const OcrPdfTool = lazyNamed(() => import('./components/tools/OcrPdfTool'), 'OcrPdfTool');
const PdfInspectorTool = lazyNamed(() => import('./components/tools/PdfInspectorTool'), 'PdfInspectorTool');
const PdfCompareTool = lazyNamed(() => import('./components/tools/PdfCompareTool'), 'PdfCompareTool');
const WhiteboardView = lazyNamed(() => import('./components/whiteboard/WhiteboardView'), 'WhiteboardView');
const CompilerTool = lazyNamed(() => import('./components/tools/CompilerTool'), 'CompilerTool');
const BatchProcessingDashboard = lazyNamed(() => import('./components/batch/BatchProcessingDashboard'), 'BatchProcessingDashboard');
const TextUtilitiesTool = lazyNamed(() => import('./components/tools/TextUtilitiesTool'), 'TextUtilitiesTool');
const QrCodeTool = lazyNamed(() => import('./components/tools/QrCodeTool'), 'QrCodeTool');
const CalculatorTool = lazyNamed(() => import('./components/tools/CalculatorTool'), 'CalculatorTool');
const DevDataUtilitiesTool = lazyNamed(() => import('./components/tools/DevDataUtilitiesTool'), 'DevDataUtilitiesTool');
const SecurityUtilitiesTool = lazyNamed(() => import('./components/tools/SecurityUtilitiesTool'), 'SecurityUtilitiesTool');
const ProductivityUtilitiesTool = lazyNamed(() => import('./components/tools/ProductivityUtilitiesTool'), 'ProductivityUtilitiesTool');

function MainContent() {
  const {
    activeToolId,
    setActiveToolId,
    activeCategoryKey,
    setActiveCategoryKey,
    toggleFavoriteTool,
    isFavoriteTool,
    darkMode,
  } = useToolTrack();

  const currentTool = activeToolId
    ? TOOLS_LIST.find((t) => t.id === activeToolId) ||
      // Handle aliases
      (activeToolId === 'remove-background' ? TOOLS_LIST.find((t) => t.id === 'image-background-remover') : null) ||
      (activeToolId === 'convert-to-pdf' ? TOOLS_LIST.find((t) => t.id === 'images-to-pdf') : null) ||
      (activeToolId === 'convert-from-pdf' ? TOOLS_LIST.find((t) => t.id === 'pdf-to-word') : null) ||
      (activeToolId === 'image-tools' ? TOOLS_LIST.find((t) => t.id === 'image-compressor') : null)
    : null;

  const activeVisualTheme = currentTool
    ? getToolVisualTheme(currentTool.category, currentTool.id)
    : activeCategoryKey
    ? getToolVisualTheme(activeCategoryKey)
    : null;

  const uniqueToolBgStyle =
    currentTool && currentTool.id !== 'whiteboard'
      ? getUniqueToolBackgroundStyle(currentTool.id, darkMode)
      : undefined;

  const [toolTransitioning, setToolTransitioning] = useState(false);
  const [compilerCacheStatus, setCompilerCacheStatus] = useState<CacheCheckStatus | null>(null);
  const prevToolIdRef = useRef<string | null>(activeToolId);

  useEffect(() => {
    if (currentTool?.id !== 'compiler') return;
    let active = true;
    inspectCompilerCache()
      .then((status) => {
        if (active) setCompilerCacheStatus(status);
      })
      .catch(() => {
        if (active) setCompilerCacheStatus(null);
      });
    return () => {
      active = false;
    };
  }, [currentTool?.id]);

  useEffect(() => {
    if (activeToolId && activeToolId !== prevToolIdRef.current && activeToolId !== 'whiteboard') {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReducedMotion) {
        setToolTransitioning(true);
        const timer = setTimeout(() => {
          setToolTransitioning(false);
        }, 140);
        prevToolIdRef.current = activeToolId;
        return () => clearTimeout(timer);
      }
    }
    prevToolIdRef.current = activeToolId;
  }, [activeToolId]);

  // Dynamic document title and meta tag update for SEO and browser tabs
  useEffect(() => {
    if (currentTool) {
      const seoDef = TOOLS_SEO[currentTool.id];
      document.title = seoDef ? seoDef.seoTitle : `${currentTool.name} | ToolTracker`;
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else if (activeCategoryKey && CATEGORIES_SEO[activeCategoryKey]) {
      document.title = CATEGORIES_SEO[activeCategoryKey].seoTitle;
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      document.title = SITE_CONFIG.defaultTitle;
    }
  }, [activeToolId, currentTool, activeCategoryKey]);

  const renderActiveTool = () => {
    if (!activeToolId) {
      if (activeCategoryKey) {
        return <CategoryLandingPage categoryKey={activeCategoryKey} />;
      }
      return <HomePage />;
    }

    let toolComponent: React.ReactNode = null;

    switch (activeToolId) {
      case 'normalize-pdf-page-size':
        toolComponent = <PageSizeNormalizer />;
        break;
      case 'merge-pdf':
        toolComponent = <MergePdfTool />;
        break;
      case 'split-pdf':
        toolComponent = <SplitPdfTool />;
        break;
      case 'organize-pdf':
      case 'rotate-pdf':
        toolComponent = <OrganizePdfTool />;
        break;
      case 'compress-pdf':
      case 'flatten-pdf':
      case 'clean-pdf':
        toolComponent = <CompressPdfTool />;
        break;
      case 'images-to-pdf':
      case 'word-to-pdf':
      case 'excel-to-pdf':
      case 'text-to-pdf':
      case 'convert-to-pdf':
        toolComponent = <ConvertToPdfTool />;
        break;
      case 'pdf-to-word':
        toolComponent = <PdfToWordTool />;
        break;
      case 'pdf-to-images':
      case 'pdf-to-excel':
      case 'pdf-to-text':
      case 'convert-from-pdf':
        toolComponent = <ConvertFromPdfTool />;
        break;
      case 'image-background-remover':
      case 'remove-background':
        toolComponent = <BackgroundRemoverTool />;
        break;
      case 'image-background-changer':
        toolComponent = <BackgroundChangerTool />;
        break;
      case 'image-converter':
        toolComponent = <ImageFormatConverterTool />;
        break;
      case 'image-watermark':
        toolComponent = <ImageWatermarkTool />;
        break;
      case 'image-text':
        toolComponent = <ImageTextTool />;
        break;
      case 'image-cropper':
        toolComponent = <ImageCropResizeTool />;
        break;
      case 'image-color-picker':
        toolComponent = <ColorPickerTool />;
        break;
      case 'image-info':
        toolComponent = <ImageInfoTool />;
        break;
      case 'batch-image-processor':
        toolComponent = <BatchImageProcessor />;
        break;
      case 'assignment-pdf-maker':
        toolComponent = <AssignmentPdfMaker />;
        break;
      case 'notes-to-pdf':
        toolComponent = <NotesToPdfTool />;
        break;
      case 'pdf-submission-compressor':
        toolComponent = <PdfSubmissionCompressor />;
        break;
      case 'image-submission-compressor':
        toolComponent = <ImageSubmissionCompressor />;
        break;
      case 'image-compressor':
      case 'image-resizer':
      case 'image-metadata-remover':
      case 'image-tools':
        toolComponent = <ImageTools />;
        break;
      case 'pdf-edit':
        toolComponent = <PdfEditTool />;
        break;
      case 'pdf-security':
        toolComponent = <PdfSecurityTool />;
        break;
      case 'ocr-pdf':
        toolComponent = <OcrPdfTool />;
        break;
      case 'pdf-inspector':
        toolComponent = <PdfInspectorTool />;
        break;
      case 'pdf-compare':
        toolComponent = <PdfCompareTool />;
        break;
      case 'whiteboard':
        toolComponent = <WhiteboardView />;
        break;
      case 'compiler':
        toolComponent = <CompilerTool />;
        break;
      // Everyday Utilities Routing
      case 'text-utilities':
        toolComponent = <TextUtilitiesTool />;
        break;
      case 'word-counter':
      case 'character-counter':
        toolComponent = <TextUtilitiesTool initialTab="counter" />;
        break;
      case 'text-case-converter':
        toolComponent = <TextUtilitiesTool initialTab="case" />;
        break;
      case 'text-diff-checker':
        toolComponent = <TextUtilitiesTool initialTab="diff" />;
        break;
      case 'markdown-editor':
        toolComponent = <TextUtilitiesTool initialTab="markdown" />;
        break;
      case 'url-slug-generator':
        toolComponent = <TextUtilitiesTool initialTab="slug" />;
        break;
      case 'qr-code-generator':
        toolComponent = <QrCodeTool initialTab="generator" />;
        break;
      case 'qr-code-scanner':
        toolComponent = <QrCodeTool initialTab="scanner" />;
        break;
      case 'calculator':
        toolComponent = <CalculatorTool initialTab="calc" />;
        break;
      case 'unit-converter':
        toolComponent = <CalculatorTool initialTab="unit" />;
        break;
      case 'percentage-calculator':
        toolComponent = <CalculatorTool initialTab="percent" />;
        break;
      case 'date-calculator':
        toolComponent = <CalculatorTool initialTab="date" />;
        break;
      case 'timer-stopwatch':
        toolComponent = <CalculatorTool initialTab="stopwatch" />;
        break;
      case 'json-formatter':
        toolComponent = <DevDataUtilitiesTool initialTab="json" />;
        break;
      case 'csv-json-converter':
        toolComponent = <DevDataUtilitiesTool initialTab="csv-json" />;
        break;
      case 'base64-converter':
        toolComponent = <DevDataUtilitiesTool initialTab="base64" />;
        break;
      case 'url-encoder':
        toolComponent = <DevDataUtilitiesTool initialTab="url" />;
        break;
      case 'uuid-generator':
        toolComponent = <DevDataUtilitiesTool initialTab="uuid" />;
        break;
      case 'hash-generator':
        toolComponent = <DevDataUtilitiesTool initialTab="hash" />;
        break;
      case 'password-generator':
        toolComponent = <SecurityUtilitiesTool initialTab="password" />;
        break;
      case 'password-strength':
        toolComponent = <SecurityUtilitiesTool initialTab="strength" />;
        break;
      case 'random-number-generator':
        toolComponent = <SecurityUtilitiesTool initialTab="random" />;
        break;
      case 'file-info-inspector':
        toolComponent = <ProductivityUtilitiesTool initialTab="file-info" />;
        break;
      case 'aspect-ratio-calculator':
        toolComponent = <ProductivityUtilitiesTool initialTab="aspect-ratio" />;
        break;
      case 'color-converter':
        toolComponent = <ProductivityUtilitiesTool initialTab="color-converter" />;
        break;
      case 'batch-dashboard':
      case 'batch-processing':
      case 'queue':
        return (
          <div className="max-w-5xl mx-auto py-4 px-3 sm:px-6">
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden min-h-[600px] bg-white dark:bg-slate-900">
              <Suspense
                fallback={
                  <ToolContentSkeleton
                    toolName={currentTool?.name || 'Batch Processing'}
                    categoryName={currentTool?.category}
                  />
                }
              >
                <BatchProcessingDashboard isModal={false} />
              </Suspense>
            </div>
          </div>
        );
      default:
        return <NotFoundPage />;
    }

    if (toolTransitioning) {
      return (
        <ToolContentSkeleton
          toolName={currentTool?.name}
          categoryName={currentTool?.category}
        />
      );
    }

    return (
      <div className={`tt-workspace-canvas ${activeVisualTheme?.scopeClass || ''} space-y-6 animate-fade-in`}>
        <Suspense
          fallback={
            <ToolContentSkeleton
              toolName={currentTool?.name}
              categoryName={currentTool?.category}
            />
          }
        >
          {toolComponent}
        </Suspense>
        {currentTool && (
          <ToolGuideSection
            toolId={currentTool.id}
            toolName={currentTool.name}
            category={currentTool.category}
          />
        )}
      </div>
    );
  };

  // Whiteboard requires full-viewport immersive canvas experience (no site header or outer margins)
  if (activeToolId === 'whiteboard') {
    return (
      <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-[#F8FAFC] dark:bg-[#080B14] text-[#0F172A] dark:text-[#F8FAFC] z-50">
        <Suspense fallback={<ToolContentSkeleton toolName="Whiteboard" categoryName="whiteboard" />}>
          <WhiteboardView />
        </Suspense>
      </div>
    );
  }

  return (
    <div
      style={uniqueToolBgStyle}
      className={`min-h-screen flex flex-col text-[#0F172A] dark:text-[#F8FAFC] transition-colors duration-300 ${
        uniqueToolBgStyle
          ? ''
          : activeVisualTheme
          ? activeVisualTheme.bgClass
          : 'bg-[#F8FAFC] dark:bg-[#080B14]'
      }`}
    >
      <Header />

      <main
        className={
          activeToolId === 'compiler'
            ? 'flex-1 max-w-[1920px] w-full mx-auto px-2 sm:px-3.5 py-2'
            : !activeToolId && !activeCategoryKey
            ? 'flex-1 w-full'
            : 'flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7'
        }
      >
        {/* Breadcrumb navigation for category page */}
        {!activeToolId && activeCategoryKey && (
          <nav className="flex items-center gap-2 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] mb-6 pb-3 border-b border-[#E2E8F0] dark:border-[#1F2A3E]">
            <button
              onClick={() => {
                setActiveCategoryKey(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="tt-glyph-host flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#101522] hover:bg-slate-50 dark:hover:bg-[#171E2E] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#1F2A3E] transition cursor-pointer"
            >
              <AnimatedActionGlyph name="home" size={14} className="text-[#2563EB] dark:text-[#60A5FA]" />
              <span>All Tools</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8]" />
            <span className="text-[#0F172A] dark:text-[#F8FAFC] font-bold">
              {CATEGORIES_SEO[activeCategoryKey]?.name || activeCategoryKey}
            </span>
          </nav>
        )}

        {/* Breadcrumb navigation if on tool page */}
        {activeToolId && currentTool && (
          <nav
            className={`relative flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8] ${
              activeToolId === 'compiler'
                ? 'mb-2 px-2.5 py-1.5 rounded-xl tt-ws-toolbar'
                : 'mb-5 px-3 py-2 rounded-2xl tt-ws-toolbar'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <button
                onClick={() => {
                  setActiveToolId(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="tt-glyph-host flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/90 dark:bg-[#171E2E] hover:bg-slate-200/80 dark:hover:bg-[#1F2A3E] text-[#0F172A] dark:text-[#F8FAFC] border border-slate-200/80 dark:border-[#24314A] transition cursor-pointer shrink-0"
              >
                <AnimatedActionGlyph name="home" size={14} className="text-[#2563EB] dark:text-[#60A5FA]" />
                <span>All Tools</span>
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600 shrink-0" />
              {activeToolId === 'compiler' ? (
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
                  <h1 className="text-xs sm:text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                    Online &amp; Offline Python, C &amp; C++ Compiler
                  </h1>
                  <span className="hidden lg:inline text-[11px] font-normal text-[#64748B] dark:text-[#94A3B8]">
                    Run Python 3.12 (NumPy, pandas, Matplotlib), C17 &amp; C++20 in your browser — works offline once runtimes are cached locally.
                  </span>
                </div>
              ) : (
                <>
                  {activeVisualTheme && (
                    <>
                      <span className={`${activeVisualTheme.accentText} font-semibold`}>
                        {activeVisualTheme.label}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
                    </>
                  )}
                  <span className="text-[#0F172A] dark:text-[#F8FAFC] font-bold truncate max-w-xs sm:max-w-md">
                    {currentTool.name}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3">
              {(() => {
                if (currentTool.id === 'compiler') {
                  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
                  if (compilerCacheStatus?.hasCore) {
                    return (
                      <span
                        className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#16A34A] dark:text-emerald-400 font-medium"
                        title={`Pyodide ${compilerCacheStatus.runtimeVersion} core runtime is cached locally for offline use`}
                      >
                        <Wifi className="w-3 h-3 text-emerald-500" />
                        <span>Offline Ready</span>
                      </span>
                    );
                  }
                  if (compilerCacheStatus && compilerCacheStatus.cachedPackages.length > 0) {
                    return (
                      <span
                        className="hidden sm:inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium"
                        title="Some packages are cached, but the core Python runtime has not finished caching for offline use"
                      >
                        <Download className="w-3 h-3 text-amber-500" />
                        <span>Partially Cached</span>
                      </span>
                    );
                  }
                  return (
                    <span
                      className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#475569] dark:text-[#B6C2D4] font-medium"
                      title={
                        isOnline
                          ? 'Cache the runtime inside the Compiler Offline Manager to run Python without internet'
                          : 'Offline — core runtime is not cached yet'
                      }
                    >
                      <Cloud className="w-3 h-3 text-[#2563EB] dark:text-[#60A5FA]" />
                      <span>{isOnline ? 'Download Required' : 'Not Cached'}</span>
                    </span>
                  );
                }

                const capability = getToolOfflineCapability(currentTool);
                if (capability === 'offline') {
                  return (
                    <span
                      className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#16A34A] dark:text-emerald-400 font-medium"
                      title="This tool runs locally in your browser and works offline"
                    >
                      <Wifi className="w-3 h-3 text-emerald-500" />
                      <span>Works Offline</span>
                    </span>
                  );
                }
                if (capability === 'partial') {
                  return (
                    <span
                      className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#2563EB] dark:text-[#60A5FA] font-medium"
                      title="Core browser tools work offline; optional server-assisted routes need internet"
                    >
                      <Wifi className="w-3 h-3 text-[#2563EB] dark:text-[#60A5FA]" />
                      <span>Hybrid Mode</span>
                    </span>
                  );
                }
                return (
                  <span
                    className="hidden sm:inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium"
                    title="This tool requires an active internet connection"
                  >
                    <Cloud className="w-3 h-3 text-amber-500" />
                    <span>Internet Required</span>
                  </span>
                );
              })()}

              {currentTool.id !== 'compiler' && (
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById('tool-guide-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="tt-glyph-host hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-[#1A2235] transition cursor-pointer"
                  title="Jump to visual example and workflow guide"
                >
                  <AnimatedActionGlyph name="eye" size={14} className={activeVisualTheme?.accentText || ''} />
                  <span>Example</span>
                </button>
              )}

              <button
                onClick={() => toggleFavoriteTool(currentTool.id)}
                className={`tt-glyph-host flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer border active:scale-95 ${
                  isFavoriteTool(currentTool.id)
                    ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-700/60'
                    : 'bg-white dark:bg-[#111827] text-[#64748B] dark:text-[#94A3B8] border-[#E2E8F0] dark:border-[#1E293B] hover:text-amber-500 hover:border-amber-300'
                }`}
                title={isFavoriteTool(currentTool.id) ? 'Remove from favorites' : 'Add to favorites'}
                aria-label={isFavoriteTool(currentTool.id) ? 'Remove from favorites' : 'Add to favorites'}
              >
                <AnimatedActionGlyph
                  name="favorites"
                  size={14}
                  active={isFavoriteTool(currentTool.id)}
                  className={isFavoriteTool(currentTool.id) ? 'text-amber-500' : ''}
                />
                <span className="hidden sm:inline">
                  {isFavoriteTool(currentTool.id) ? 'Favorited' : 'Favorite'}
                </span>
              </button>
            </div>
          </nav>
        )}

        {renderActiveTool()}
      </main>

      <Footer />
      <ProcessingQueueModal />
      <RecentActivityModal />
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  useEffect(() => {
    return initGlobalButtonEffects();
  }, []);

  return (
    <ToolTrackProvider>
      <MainContent />
    </ToolTrackProvider>
  );
}
