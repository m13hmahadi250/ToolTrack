import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Download,
  Grid,
  Palette,
  Play,
  HelpCircle,
  Search,
  Plus,
  FolderOpen,
  Copy,
  Trash2,
  Check,
  FileDown,
  FileCode,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowLeft,
  Maximize,
  Minimize,
  Archive,
  Upload,
  HardDrive,
} from 'lucide-react';
import { WhiteboardBoard, GridType } from '../../types/whiteboard';
import { ExportFormat, ExportQuality } from '../../lib/whiteboardExport';
import { AnimatedActionGlyph } from '../common/AnimatedActionGlyphs';
import { MagneticButton } from '../common/InteractiveButton';

interface WhiteboardHeaderProps {
  board: WhiteboardBoard;
  allBoards: WhiteboardBoard[];
  onRenameBoard: (newTitle: string) => void;
  onSelectBoard: (id: string) => void;
  onCreateNewBoard: () => void;
  onDuplicateBoard: () => void;
  onDeleteBoard: () => void;
  onChangeGridType: (type: GridType) => void;
  onToggleGridSnap: () => void;
  onChangeBackgroundColor: (color: string) => void;
  onExport: (format: ExportFormat, quality: ExportQuality, includeBg: boolean) => void;
  onBackupAll?: () => void;
  onRestoreBackup?: () => void;
  storageQuota?: { usage: number; quota: number; percentUsed: number };
  onOpenTemplates: () => void;
  onOpenSearch: () => void;
  onOpenHelp: () => void;
  onTogglePresentationMode: () => void;
  onBackToHome: () => void;
  saveStatus: 'saved' | 'saving' | 'error';
  lastSavedTime: string | null;
  isPresentationMode?: boolean;
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
  isDrawingActive?: boolean;
  hasPdfDocuments?: boolean;
  onExportAnnotatedPdf?: () => void;
}

export const WhiteboardHeader: React.FC<WhiteboardHeaderProps> = ({
  board,
  allBoards,
  onRenameBoard,
  onSelectBoard,
  onCreateNewBoard,
  onDuplicateBoard,
  onDeleteBoard,
  onChangeGridType,
  onToggleGridSnap,
  onChangeBackgroundColor,
  onExport,
  onBackupAll,
  onRestoreBackup,
  storageQuota,
  onOpenTemplates,
  onOpenSearch,
  onOpenHelp,
  onTogglePresentationMode,
  onBackToHome,
  saveStatus,
  lastSavedTime,
  isPresentationMode = false,
  isFocusMode = false,
  onToggleFocusMode,
  isDrawingActive = false,
  hasPdfDocuments = false,
  onExportAnnotatedPdf,
}) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(board.title);
  const [boardsDropdownOpen, setBoardsDropdownOpen] = useState(false);
  const [canvasMenuOpen, setCanvasMenuOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const [exportQuality, setExportQuality] = useState<ExportQuality>('high');
  const [includeBg, setIncludeBg] = useState(true);

  const boardsMenuRef = useRef<HTMLDivElement>(null);
  const canvasMenuRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setTitleInput(board.title);
  }, [board.title]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (boardsMenuRef.current && !boardsMenuRef.current.contains(e.target as Node)) {
        setBoardsDropdownOpen(false);
      }
      if (canvasMenuRef.current && !canvasMenuRef.current.contains(e.target as Node)) {
        setCanvasMenuOpen(false);
      }
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleFinishTitle = () => {
    setIsEditingTitle(false);
    if (titleInput.trim()) {
      onRenameBoard(titleInput.trim());
    } else {
      setTitleInput(board.title);
    }
  };

  if (isPresentationMode) {
    return (
      <header className="fixed top-4 right-4 z-50 flex items-center gap-2">
        <button
          onClick={onTogglePresentationMode}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900/72 text-white font-semibold text-xs border border-white/25 border-t-white/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.32),inset_0_2px_10px_-3px_rgba(186,230,253,0.18),0_20px_50px_-14px_rgba(0,0,0,0.85)] hover:bg-slate-800/82 transition cursor-pointer backdrop-blur-2xl backdrop-saturate-200"
        >
          <span>Exit Presentation Mode</span>
        </button>
      </header>
    );
  }

  return (
    <header
      className={`fixed top-3 left-3 sm:left-4 right-16 sm:right-28 z-40 flex items-center justify-between gap-2 sm:gap-3 pointer-events-none transition-all duration-300 ease-out ${
        isDrawingActive
          ? 'opacity-0 -translate-y-4 pointer-events-none'
          : 'opacity-100 translate-y-0'
      }`}
    >
      {/* Left Block: Back, Title & Board Manager */}
      <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto min-w-0">
        <button
          onClick={onBackToHome}
          className="tt-wb-glass tt-glyph-host flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100/80 dark:hover:bg-white/[0.06] transition cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
          title="Back to ToolTracker"
        >
          <AnimatedActionGlyph name="arrow-left" size={16} />
          <span className="hidden sm:inline">Back</span>
        </button>

        {/* Board Title & Switcher Dropdown */}
        <div className="relative min-w-0" ref={boardsMenuRef}>
          <div className="relative tt-wb-glass flex items-center gap-1 pl-3 pr-1.5 py-1.5 rounded-2xl">
            {isEditingTitle ? (
              <input
                type="text"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                onBlur={handleFinishTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleFinishTitle();
                  if (e.key === 'Escape') {
                    setTitleInput(board.title);
                    setIsEditingTitle(false);
                  }
                }}
                autoFocus
                className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white bg-transparent border-0 outline-none w-36 sm:w-52"
              />
            ) : (
              <button
                onClick={() => setIsEditingTitle(true)}
                className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 max-w-[130px] sm:max-w-[210px] truncate text-left cursor-text"
                title="Click to rename board"
              >
                {board.title}
              </button>
            )}

            <button
              onClick={() => setBoardsDropdownOpen((p) => !p)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition cursor-pointer"
              title="Switch boards"
              aria-label="My Boards"
            >
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${boardsDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Inline Save Status (quiet metadata, no pill box) */}
            <div className="hidden lg:flex items-center pl-2 ml-1 border-l border-slate-200/80 dark:border-white/[0.08] text-[11px] font-medium whitespace-nowrap">
              {saveStatus === 'error' ? (
                <span className="text-rose-600 dark:text-rose-400 flex items-center gap-1" title="Could not save to browser storage">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                  Save issue
                </span>
              ) : saveStatus === 'saving' ? (
                <span className="text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-500" />
                  Saving…
                </span>
              ) : lastSavedTime ? (
                <span
                  className="text-slate-500 dark:text-slate-400 flex items-center gap-1 tabular-nums"
                  title={`Last saved locally at ${lastSavedTime}`}
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  <span>{lastSavedTime}</span>
                </span>
              ) : null}
            </div>
          </div>

          {/* Boards Dropdown */}
          {boardsDropdownOpen && (
            <div className="tt-glass-surface absolute top-full mt-2 left-0 w-68 p-2 rounded-2xl text-xs space-y-2 animate-popover">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/70 dark:border-white/[0.07] px-1.5">
                <span className="font-semibold text-slate-500 dark:text-slate-400 text-[11px] tabular-nums">
                  Boards · {allBoards.length}
                </span>
                <button
                  onClick={() => {
                    onCreateNewBoard();
                    setBoardsDropdownOpen(false);
                  }}
                  className="tt-glyph-host flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 px-2 py-1 rounded-lg transition cursor-pointer"
                >
                  <AnimatedActionGlyph name="plus" size={14} />
                  <span>New</span>
                </button>
              </div>

              <div className="max-h-52 overflow-y-auto space-y-0.5">
                {allBoards.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => {
                      onSelectBoard(b.id);
                      setBoardsDropdownOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left transition cursor-pointer ${
                      b.id === board.id
                        ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.05] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="truncate">{b.title}</span>
                    {b.id === board.id && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.07] flex items-center justify-between px-1.5 text-slate-500 dark:text-slate-400">
                <button
                  onClick={() => {
                    onDuplicateBoard();
                    setBoardsDropdownOpen(false);
                  }}
                  className="tt-glyph-host flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.05] hover:text-slate-800 dark:hover:text-slate-200 transition cursor-pointer"
                  title="Duplicate current board"
                >
                  <AnimatedActionGlyph name="copy" size={14} />
                  <span>Duplicate</span>
                </button>
                {allBoards.length > 1 && (
                  <button
                    onClick={() => {
                      onDeleteBoard();
                      setBoardsDropdownOpen(false);
                    }}
                    className="tt-glyph-host flex items-center gap-1.5 px-2 py-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition cursor-pointer"
                    title="Delete current board"
                  >
                    <AnimatedActionGlyph name="delete" size={14} />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Storage Quota Warning if usage > 85% */}
        {storageQuota && storageQuota.percentUsed >= 85 && (
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-200 font-semibold shadow-sm whitespace-nowrap"
            title={`Browser storage is ${storageQuota.percentUsed}% full (${Math.round(storageQuota.usage / (1024 * 1024))}MB used). Please consider downloading an archive backup.`}
          >
            <HardDrive className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="tabular-nums">Storage {storageQuota.percentUsed}%</span>
          </div>
        )}
      </div>

      {/* Right Block: Compact Utility Cluster, Export & Presentation */}
      <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
        {/* Grouped Secondary Controls Capsule */}
        <div className="relative tt-wb-glass flex items-center gap-0.5 p-1 rounded-2xl">
          <button
            onClick={onOpenTemplates}
            className="tt-glyph-host flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/[0.06] hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer whitespace-nowrap active:scale-95"
            title="Board Templates"
          >
            <AnimatedActionGlyph name="templates" size={15} className="text-indigo-500" />
            <span className="hidden md:inline">Templates</span>
          </button>

          <button
            onClick={onOpenSearch}
            className="tt-glyph-host p-1.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.06] hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer active:scale-95"
            title="Search board text"
            aria-label="Search Board Text"
          >
            <AnimatedActionGlyph name="search" size={16} />
          </button>

          {/* Canvas Options Dropdown (Grid & Background) */}
          <div className="relative" ref={canvasMenuRef}>
            <button
              onClick={() => setCanvasMenuOpen((p) => !p)}
              className={`tt-glyph-host flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer whitespace-nowrap active:scale-95 ${
                canvasMenuOpen
                  ? 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/[0.06]'
              }`}
              title="Grid & Background Options"
            >
              <AnimatedActionGlyph name="grid" size={15} className="text-indigo-500" />
              <span className="hidden sm:inline">Canvas</span>
              <ChevronDown className={`w-3 h-3 text-slate-400 transition-transform duration-150 ${canvasMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {canvasMenuOpen && (
              <div className="tt-glass-surface absolute top-full mt-2.5 right-0 w-64 p-3.5 rounded-2xl text-xs space-y-3.5 animate-popover">
                {/* Grid Types */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-slate-700 dark:text-slate-300 block">Grid Style</label>
                  <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100/80 dark:bg-[#080B14]">
                    {(['none', 'dot', 'square', 'ruled'] as GridType[]).map((gt) => (
                      <button
                        key={gt}
                        onClick={() => onChangeGridType(gt)}
                        className={`py-1.5 rounded-lg text-center capitalize font-medium transition cursor-pointer text-[11px] ${
                          board.gridType === gt
                            ? 'bg-white dark:bg-[#192235] text-indigo-600 dark:text-indigo-300 shadow-sm font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {gt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Snap to grid */}
                <label className="flex items-center justify-between pt-0.5 cursor-pointer">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Snap to Grid</span>
                  <input
                    type="checkbox"
                    checked={board.gridSnap}
                    onChange={onToggleGridSnap}
                    className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                  />
                </label>

                {/* Background Color */}
                <div className="space-y-2 pt-3 border-t border-slate-200/70 dark:border-white/[0.07]">
                  <label className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-slate-400" />
                    <span>Background</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {[
                      { label: 'Dark Slate', value: '#0f172a' },
                      { label: 'Navy Slate', value: '#1e293b' },
                      { label: 'Pure White', value: '#ffffff' },
                      { label: 'Light Slate', value: '#f8fafc' },
                      { label: 'Paper Cream', value: '#fefce8' },
                    ].map((bg) => (
                      <button
                        key={bg.value}
                        onClick={() => onChangeBackgroundColor(bg.value)}
                        className={`w-7 h-7 rounded-xl border transition cursor-pointer ${
                          board.backgroundColor === bg.value
                            ? 'border-indigo-500 ring-2 ring-indigo-500/35 scale-105'
                            : 'border-slate-300 dark:border-slate-600 hover:scale-105'
                        }`}
                        style={{ backgroundColor: bg.value }}
                        title={bg.label}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {onToggleFocusMode && (
            <button
              onClick={onToggleFocusMode}
              className={`tt-glyph-host inline-flex p-1.5 rounded-xl transition cursor-pointer active:scale-95 ${
                isFocusMode
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.06] hover:text-indigo-600 dark:hover:text-indigo-400'
              }`}
              title={isFocusMode ? 'Exit Focus Mode (Shift+F)' : 'Enter Focus Mode (Shift+F)'}
              aria-label={isFocusMode ? 'Exit Focus Mode' : 'Enter Focus Mode'}
            >
              <AnimatedActionGlyph name={isFocusMode ? 'minimize' : 'maximize'} size={16} />
            </button>
          )}

          <button
            onClick={onOpenHelp}
            className="tt-glyph-host p-1.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-white/[0.06] hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer active:scale-95"
            title="Keyboard Shortcuts & Help"
            aria-label="Keyboard Shortcuts"
          >
            <AnimatedActionGlyph name="help" size={16} />
          </button>
        </div>

        {/* Presentation Mode Button */}
        <button
          onClick={onTogglePresentationMode}
          className="tt-wb-glass tt-glyph-host flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer whitespace-nowrap active:scale-95"
          title="Enter Presentation / Teaching Mode"
        >
          <AnimatedActionGlyph name="present" size={15} className="text-indigo-500" />
          <span className="hidden lg:inline">Present</span>
        </button>

        {/* Export Dropdown */}
        <div className="relative" ref={exportMenuRef}>
          <MagneticButton
            onClick={() => setExportMenuOpen((p) => !p)}
            glyph="export"
            glyphSize={15}
            strength={3}
            className="tt-ws-btn-primary flex items-center px-3.5 py-2 rounded-2xl text-xs whitespace-nowrap cursor-pointer"
            title="Export Whiteboard"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="hidden sm:inline">Export</span>
              <ChevronDown className={`w-3 h-3 opacity-80 transition-transform duration-150 ${exportMenuOpen ? 'rotate-180' : ''}`} />
            </span>
          </MagneticButton>

          {exportMenuOpen && (
            <div className="tt-glass-surface absolute top-full mt-2 right-0 w-68 p-3.5 rounded-2xl text-xs space-y-3 animate-popover">
              {/* Quality selector */}
              <div className="space-y-1.5">
                <label className="font-semibold text-slate-700 dark:text-slate-300 block">Export Quality</label>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100/80 dark:bg-[#080B14]">
                  {(['standard', 'high', 'ultra'] as ExportQuality[]).map((q) => (
                    <button
                      key={q}
                      onClick={() => setExportQuality(q)}
                      className={`py-1 rounded-lg text-center capitalize font-medium transition cursor-pointer text-[11px] ${
                        exportQuality === q
                          ? 'bg-white dark:bg-[#192235] text-indigo-600 dark:text-indigo-300 shadow-sm font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Include background checkbox */}
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-600 dark:text-slate-300 font-medium">Include Background</span>
                <input
                  type="checkbox"
                  checked={includeBg}
                  onChange={(e) => setIncludeBg(e.target.checked)}
                  className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                />
              </label>

              {/* Export Formats */}
              <div className="pt-2.5 border-t border-slate-200/70 dark:border-white/[0.07] space-y-0.5">
                <button
                  onClick={() => {
                    onExport('png', exportQuality, includeBg);
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.05] text-slate-800 dark:text-slate-200 transition cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4 text-emerald-500" />
                  <span className="font-medium">PNG Image</span>
                </button>

                <button
                  onClick={() => {
                    onExport('jpg', exportQuality, true);
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.05] text-slate-800 dark:text-slate-200 transition cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-amber-500" />
                  <span className="font-medium">JPG Image</span>
                </button>

                <button
                  onClick={() => {
                    onExport('pdf', exportQuality, includeBg);
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.05] text-slate-800 dark:text-slate-200 transition cursor-pointer"
                >
                  <FileDown className="w-4 h-4 text-rose-500" />
                  <span className="font-medium">PDF Document</span>
                </button>

                {hasPdfDocuments && onExportAnnotatedPdf && (
                  <button
                    onClick={() => {
                      onExportAnnotatedPdf();
                      setExportMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-rose-50/70 dark:bg-rose-500/10 hover:bg-rose-100/80 dark:hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 font-semibold transition cursor-pointer"
                  >
                    <FileDown className="w-4 h-4 text-rose-500" />
                    <span>Export Annotated PDF</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    onExport('svg', exportQuality, includeBg);
                    setExportMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.05] text-slate-800 dark:text-slate-200 transition cursor-pointer"
                >
                  <FileCode className="w-4 h-4 text-cyan-500" />
                  <span className="font-medium">Scalable SVG</span>
                </button>

                <div className="my-1.5 border-t border-slate-200/70 dark:border-white/[0.07]" />

                <button
                  onClick={() => {
                    onExport('json', exportQuality, includeBg);
                    setExportMenuOpen(false);
                  }}
                  className="tt-glyph-host w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.05] text-slate-800 dark:text-slate-200 transition cursor-pointer"
                >
                  <AnimatedActionGlyph name="save" size={16} className="text-indigo-500" />
                  <span className="font-medium">Save Board (.json)</span>
                </button>

                {onBackupAll && (
                  <button
                    onClick={() => {
                      onBackupAll();
                      setExportMenuOpen(false);
                    }}
                    className="tt-glyph-host w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.05] text-slate-800 dark:text-slate-200 transition cursor-pointer"
                  >
                    <AnimatedActionGlyph name="download" size={16} className="text-emerald-500" />
                    <span className="font-medium">Backup All Boards</span>
                  </button>
                )}

                {onRestoreBackup && (
                  <button
                    onClick={() => {
                      onRestoreBackup();
                      setExportMenuOpen(false);
                    }}
                    className="tt-glyph-host w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.05] text-slate-800 dark:text-slate-200 transition cursor-pointer"
                  >
                    <AnimatedActionGlyph name="upload" size={16} className="text-blue-500" />
                    <span className="font-medium">Restore Backup</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
