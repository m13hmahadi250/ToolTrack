import React from 'react';
import { ChevronUp, ArrowUpRight, Search } from 'lucide-react';
import { useToolTrack } from '../../context/ToolTrackContext';
import { InfoModal } from './InfoModal';
import { ToolTrackBrand } from './ToolTrackBrand';
import { TOOLS_LIST } from '../../data/toolsList';
import { AnimatedActionGlyph } from './AnimatedActionGlyphs';

export const Footer: React.FC = () => {
  const {
    activeToolId,
    setActiveToolId,
    activeInfoModal,
    setActiveInfoModal,
    triggerSearch,
  } = useToolTrack();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToDirectory = () => {
    setActiveToolId(null);
    setTimeout(() => {
      document.getElementById('tools-directory')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const renderToolLink = (toolId: string, label: string) => {
    const isActive = activeToolId === toolId;
    return (
      <li>
        <button
          type="button"
          onClick={() => {
            setActiveToolId(toolId);
            scrollToTop();
          }}
          className={`text-left text-xs transition cursor-pointer py-0.5 ${
            isActive
              ? 'text-[#60A5FA] font-semibold'
              : 'text-[#AAB6CC] hover:text-white'
          }`}
        >
          {label}
        </button>
      </li>
    );
  };

  const renderModalLink = (
    modalType: 'about' | 'privacy' | 'terms' | 'contact' | 'faq',
    label: string
  ) => {
    const isActive = activeInfoModal === modalType;
    return (
      <li>
        <button
          type="button"
          onClick={() => setActiveInfoModal(modalType)}
          className={`text-left text-xs transition cursor-pointer py-0.5 ${
            isActive
              ? 'text-[#60A5FA] font-semibold'
              : 'text-[#AAB6CC] hover:text-white'
          }`}
        >
          {label}
        </button>
      </li>
    );
  };

  return (
    <footer className="w-full bg-[#080B14] text-[#F8FAFC] border-t border-[#1F2A3E] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        {/* Main Directory Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-12 gap-8 lg:gap-10 pb-12 border-b border-[#1F2A3E]">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-3 lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => {
                setActiveToolId(null);
                scrollToTop();
              }}
              className="group text-left cursor-pointer focus-visible:outline-none"
              aria-label="ToolTracker Home"
            >
              <ToolTrackBrand iconClassName="w-9 h-9" showTextOnMobile={true} inverted={true} />
            </button>

            <p className="text-xs sm:text-sm text-[#AAB6CC] leading-relaxed max-w-sm">
              All-in-one browser workspace for PDFs, Office conversions, images, an online and offline Python/C/C++ compiler, Whiteboard, and student tools.
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={triggerSearch}
                className="tt-glyph-host inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#101522] hover:bg-[#171E2E] border border-[#1F2A3E] text-xs text-[#AAB6CC] hover:text-white transition cursor-pointer active:scale-95"
              >
                <AnimatedActionGlyph name="search" size={14} className="text-[#60A5FA]" />
                <span>Quick search</span>
                <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#171E2E] border border-[#2E3A54] text-[#CBD5E1]">
                  ⌘K
                </kbd>
              </button>
              <span className="text-[11px] text-[#94A3B8] tabular-nums">
                {TOOLS_LIST.length} tools · Local-first
              </span>
            </div>
          </div>

          {/* PDF & Office */}
          <div className="col-span-1 lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold text-white tracking-wide">
              PDF &amp; Office
            </h4>
            <ul className="space-y-2">
              {renderToolLink('normalize-pdf-page-size', 'Normalize Page Size')}
              {renderToolLink('merge-pdf', 'Merge PDF')}
              {renderToolLink('split-pdf', 'Split PDF')}
              {renderToolLink('compress-pdf', 'Compress PDF')}
              {renderToolLink('pdf-to-word', 'PDF to Word')}
              {renderToolLink('word-to-pdf', 'Word to PDF')}
              {renderToolLink('excel-to-pdf', 'Excel to PDF')}
            </ul>
          </div>

          {/* Image & Design */}
          <div className="col-span-1 lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold text-white tracking-wide">
              Image &amp; Design
            </h4>
            <ul className="space-y-2">
              {renderToolLink('image-compressor', 'Image Compressor')}
              {renderToolLink('image-background-remover', 'Remove Background')}
              {renderToolLink('image-background-changer', 'Change Background')}
              {renderToolLink('image-converter', 'Image Converter')}
              {renderToolLink('image-resizer', 'Image Resizer')}
              {renderToolLink('image-cropper', 'Crop & Geometry')}
              {renderToolLink('image-watermark', 'Image Watermark')}
            </ul>
          </div>

          {/* Workspaces */}
          <div className="col-span-1 lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold text-white tracking-wide">
              Workspaces
            </h4>
            <ul className="space-y-2">
              {renderToolLink('compiler', 'Python / C / C++ IDE')}
              {renderToolLink('whiteboard', 'Infinite Whiteboard')}
              {renderToolLink('ocr-pdf', 'OCR Text Recognition')}
              {renderToolLink('assignment-pdf-maker', 'Assignment PDF Maker')}
              {renderToolLink('notes-to-pdf', 'Notes to PDF')}
              {renderToolLink('pdf-submission-compressor', 'PDF Portal Reducer')}
              {renderToolLink('image-submission-compressor', 'Target KB Photo')}
            </ul>
          </div>

          {/* Platform */}
          <div className="col-span-1 lg:col-span-2 space-y-3">
            <h4 className="text-xs font-semibold text-white tracking-wide">
              Platform
            </h4>
            <ul className="space-y-2">
              {renderModalLink('about', 'About ToolTracker')}
              {renderModalLink('privacy', 'Privacy Policy')}
              {renderModalLink('terms', 'Terms of Service')}
              {renderModalLink('contact', 'Contact & Feedback')}
              {renderModalLink('faq', 'FAQ')}
              <li>
                <button
                  type="button"
                  onClick={navigateToDirectory}
                  className="text-left text-xs text-[#AAB6CC] hover:text-white transition cursor-pointer py-0.5 tabular-nums"
                >
                  All {TOOLS_LIST.length} Tools
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Sub-bar with exact creator attribution */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <p className="text-center md:text-left">
            © {new Date().getFullYear()} ToolTracker. Most tools run locally in your browser without permanent file storage.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#101522] border border-[#1F2A3E] hover:border-[#2563EB]/60 transition text-xs">
              <span className="text-[#94A3B8] font-medium">Build and Design by</span>
              <a
                href="https://www.facebook.com/m13hmahadi250/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Mohammad Mahadi Hossain on Facebook"
                className="group/dev inline-flex items-center gap-1 font-bold text-[#60A5FA] hover:text-[#93C5FD] transition-colors cursor-pointer"
              >
                <span className="tracking-tight group-hover/dev:underline underline-offset-4 decoration-[#60A5FA]/70">
                  Mohammad Mahadi Hossain
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#60A5FA] group-hover/dev:translate-x-0.5 group-hover/dev:-translate-y-0.5 transition-transform shrink-0" />
              </a>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              className="tt-glyph-host inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#101522] hover:bg-[#171E2E] border border-[#1F2A3E] text-[#CBD5E1] hover:text-white transition cursor-pointer text-xs font-medium active:scale-95"
              aria-label="Scroll back to top"
            >
              <span>Top</span>
              <AnimatedActionGlyph name="arrow-up" size={14} />
            </button>
          </div>
        </div>
      </div>

      <InfoModal type={activeInfoModal} onClose={() => setActiveInfoModal(null)} />
    </footer>
  );
};
