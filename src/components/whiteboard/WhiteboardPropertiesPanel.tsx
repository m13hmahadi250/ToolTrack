import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  WhiteboardElement,
  WhiteboardTool,
  StrokeStyle,
  PenStyle,
  SmoothingMode,
  PenCursorChoice,
} from '../../types/whiteboard';
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Copy,
  Trash2,
  Lock,
  Unlock,
  ChevronsUp,
  ChevronUp,
  ChevronDown,
  ChevronsDown,
  Layers,
  Sparkles,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  Feather,
  PenTool,
  Pencil,
  Highlighter,
  Minus,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  FileText,
  Download,
  ArrowUp,
  ArrowDown,
  FlipHorizontal,
  FlipVertical,
  Maximize2,
  RefreshCw,
  Image as ImageIcon,
  AlertTriangle,
  Link2,
  Unlink2,
} from 'lucide-react';

interface WhiteboardPropertiesPanelProps {
  activeTool: WhiteboardTool;
  onSelectTool?: (tool: WhiteboardTool) => void;
  selectedElements: WhiteboardElement[];
  onUpdateSelected: (updates: Partial<WhiteboardElement>) => void;
  // Defaults for new drawing
  currentStrokeColor: string;
  onChangeStrokeColor: (color: string) => void;
  currentFillColor: string;
  onChangeFillColor: (color: string) => void;
  currentStrokeWidth: number;
  onChangeStrokeWidth: (width: number) => void;
  currentStrokeStyle: StrokeStyle;
  onChangeStrokeStyle: (style: StrokeStyle) => void;
  currentOpacity: number;
  onChangeOpacity: (opacity: number) => void;
  // Pen-specific properties
  currentPenStyle?: PenStyle;
  onChangePenStyle?: (style: PenStyle) => void;
  penCursorChoice?: PenCursorChoice;
  onChangePenCursorChoice?: (choice: PenCursorChoice) => void;
  smoothingMode?: SmoothingMode;
  onChangeSmoothingMode?: (mode: SmoothingMode) => void;
  isBeautifyEnabled?: boolean;
  onToggleBeautify?: () => void;
  isSmartShapeEnabled?: boolean;
  onToggleSmartShape?: () => void;
  // Actions
  onDuplicate: () => void;
  onDelete: () => void;
  onLockToggle: () => void;
  onLayerChange: (action: 'front' | 'forward' | 'backward' | 'back') => void;
  onGroupToggle: () => void;
  onAlign: (alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => void;
  onDistribute: (axis: 'h' | 'v') => void;
  // Eraser properties
  eraserSize?: number;
  onChangeEraserSize?: (size: number) => void;
  eraserMode?: 'precision' | 'stroke';
  onChangeEraserMode?: (mode: 'precision' | 'stroke') => void;
  onClearAllInk?: () => void;
  isDrawingActive?: boolean;
  // PDF-specific actions
  onRotatePdfPage?: (pageEl: WhiteboardElement) => void;
  onDuplicatePdfPage?: (pageEl: WhiteboardElement) => void;
  onDeletePdfPage?: (pageEl: WhiteboardElement) => void;
  onMovePdfPage?: (pageEl: WhiteboardElement, direction: 'up' | 'down') => void;
  onNavigatePdfPage?: (docId: string, currentNum: number, dir: 'prev' | 'next') => void;
  onRemovePdfDocument?: (docId: string) => void;
  onExportAnnotatedPdf?: (docId: string) => void;
  // Image-specific actions
  backgroundColor?: string;
  onReplaceImage?: (el: WhiteboardElement) => void;
  onFitImageToViewport?: (el: WhiteboardElement) => void;
  onRestoreImageOriginalSize?: (el: WhiteboardElement) => void;
  onSetImageAsBackground?: (el: WhiteboardElement) => void;
  onClearCanvas?: () => void;
  // Smart Auto Ink preferences
  autoInkEnabled?: boolean;
  onToggleAutoInk?: () => void;
  onResetAutoInk?: () => void;
  recentColors?: string[];
  activeSurfaceLabel?: string;
}

const COLOR_SWATCHES = [
  { label: 'Black', value: '#0f172a' },
  { label: 'White', value: '#ffffff' },
  { label: 'Slate', value: '#94a3b8' },
  { label: 'Red', value: '#ef4444' },
  { label: 'Orange', value: '#f97316' },
  { label: 'Amber', value: '#f59e0b' },
  { label: 'Yellow', value: '#eab308' },
  { label: 'Green', value: '#10b981' },
  { label: 'Cyan', value: '#06b6d4' },
  { label: 'Blue', value: '#3b82f6' },
  { label: 'Indigo', value: '#6366f1' },
  { label: 'Purple', value: '#8b5cf6' },
  { label: 'Pink', value: '#ec4899' },
];

const STICKY_COLORS = [
  { label: 'Yellow', value: '#fef08a' },
  { label: 'Sky Blue', value: '#bae6fd' },
  { label: 'Mint Green', value: '#bbf7d0' },
  { label: 'Peach Orange', value: '#fed7aa' },
  { label: 'Pink', value: '#fbcfe8' },
  { label: 'Lavender', value: '#e9d5ff' },
];

const STROKE_WIDTHS = [1, 2, 4, 8, 12, 20];

export const WhiteboardPropertiesPanel: React.FC<WhiteboardPropertiesPanelProps> = ({
  activeTool,
  onSelectTool,
  selectedElements,
  onUpdateSelected,
  currentStrokeColor,
  onChangeStrokeColor,
  currentFillColor,
  onChangeFillColor,
  currentStrokeWidth,
  onChangeStrokeWidth,
  currentStrokeStyle,
  onChangeStrokeStyle,
  currentOpacity,
  onChangeOpacity,
  currentPenStyle = 'fountain',
  onChangePenStyle,
  penCursorChoice = 'auto',
  onChangePenCursorChoice,
  smoothingMode = 'smooth',
  onChangeSmoothingMode,
  isBeautifyEnabled = false,
  onToggleBeautify,
  isSmartShapeEnabled = false,
  onToggleSmartShape,
  onDuplicate,
  onDelete,
  onLockToggle,
  onLayerChange,
  onGroupToggle,
  onAlign,
  onDistribute,
  eraserSize = 24,
  onChangeEraserSize,
  eraserMode = 'precision',
  onChangeEraserMode,
  onClearAllInk,
  isDrawingActive = false,
  onRotatePdfPage,
  onDuplicatePdfPage,
  onDeletePdfPage,
  onMovePdfPage,
  onNavigatePdfPage,
  onRemovePdfDocument,
  onExportAnnotatedPdf,
  backgroundColor = '#0f172a',
  onReplaceImage,
  onFitImageToViewport,
  onRestoreImageOriginalSize,
  onSetImageAsBackground,
  onClearCanvas,
  autoInkEnabled = true,
  onToggleAutoInk,
  onResetAutoInk,
  recentColors = [],
  activeSurfaceLabel,
}) => {
  const hasSelection = selectedElements.length > 0;
  const singleElement = hasSelection && selectedElements.length === 1 ? selectedElements[0] : null;

  // Active values based on selection or fallback to current state
  const strokeColor = singleElement ? singleElement.strokeColor : currentStrokeColor;
  const strokeWidth = singleElement ? singleElement.strokeWidth : currentStrokeWidth;
  const strokeStyle = singleElement ? (singleElement.strokeStyle || 'solid') : currentStrokeStyle;
  const fillColor = singleElement ? (singleElement.fillColor || 'transparent') : currentFillColor;
  const opacity = singleElement ? (singleElement.opacity ?? 1) : currentOpacity;
  const isLocked = singleElement?.locked || false;
  const [isCollapsed, setIsCollapsed] = React.useState<boolean>(() => {
    try {
      return localStorage.getItem('tooltrack_whiteboard_panel_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const lastToggleTimeRef = React.useRef(0);
  const toggleCollapsed = () => {
    const now = Date.now();
    if (now - lastToggleTimeRef.current < 260) return; // Prevent double transition
    lastToggleTimeRef.current = now;
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tooltrack_whiteboard_panel_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const isTextElement = singleElement?.type === 'text' || (!hasSelection && activeTool === 'text');
  const isStickyElement = singleElement?.type === 'sticky';
  const isImageElement = singleElement?.type === 'image' && !singleElement?.pdfDocumentId;
  const isPdfElement = singleElement?.type === 'image' && Boolean(singleElement?.pdfDocumentId);
  const isMediaElement = isImageElement || isPdfElement;
  const isFreehandElement =
    (singleElement && ['pencil', 'pen', 'highlighter'].includes(singleElement.type)) ||
    (!hasSelection && ['pencil', 'pen', 'highlighter'].includes(activeTool));

  // Detect low-contrast ink against current canvas background (suggest without overwriting user choice)
  const getRelativeLum = (hex: string): number => {
    if (!hex || !hex.startsWith('#')) return 0.5;
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return 0.5;
    const r = ((num >> 16) & 255) / 255;
    const g = ((num >> 8) & 255) / 255;
    const b = (num & 255) / 255;
    const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const lumBg = getRelativeLum(backgroundColor);
  const lumInk = getRelativeLum(strokeColor);
  const contrastRatio = (Math.max(lumBg, lumInk) + 0.05) / (Math.min(lumBg, lumInk) + 0.05);
  const isLowContrastInk =
    !isMediaElement &&
    !isStickyElement &&
    strokeColor !== 'transparent' &&
    contrastRatio < 2.2 &&
    (['pencil', 'pen', 'text'].includes(activeTool) || (singleElement && ['pencil', 'pen', 'text'].includes(singleElement.type)));
  const suggestedContrastColor = lumBg < 0.4 ? '#FFFFFF' : '#0F172A';
  const isShapeOrLine =
    singleElement &&
    [
      'rectangle',
      'rounded_rectangle',
      'circle',
      'diamond',
      'triangle',
      'polygon',
      'star',
      'line',
      'arrow',
      'double_arrow',
      'connector',
    ].includes(singleElement.type);

  // If no elements are selected and active tool is select, lasso, hand, or laser, hide property panel to keep screen minimal
  if (!hasSelection && ['select', 'lasso', 'hand', 'laser'].includes(activeTool)) {
    return null;
  }

  const handleColorChange = (newColor: string) => {
    if (hasSelection) {
      onUpdateSelected({ strokeColor: newColor });
    }
    onChangeStrokeColor(newColor);
  };

  const handleFillChange = (newFill: string) => {
    if (hasSelection) {
      onUpdateSelected({ fillColor: newFill });
    }
    onChangeFillColor(newFill);
  };

  const handleWidthChange = (w: number) => {
    if (hasSelection) {
      onUpdateSelected({ strokeWidth: w });
    }
    onChangeStrokeWidth(w);
  };

  const handleStyleChange = (s: StrokeStyle) => {
    if (hasSelection) {
      onUpdateSelected({ strokeStyle: s });
    }
    onChangeStrokeStyle(s);
  };

  const handleOpacityChange = (val: number) => {
    if (hasSelection) {
      onUpdateSelected({ opacity: val });
    }
    onChangeOpacity(val);
  };

  return (
    <motion.aside
      layout
      transition={{
        layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] },
      }}
      aria-label="Whiteboard Control Panel"
      className={`tt-wb-glass fixed top-16 sm:top-20 z-30 select-none overflow-hidden transition-opacity duration-200 ${
        isDrawingActive
          ? 'opacity-0 pointer-events-none'
          : 'opacity-100 pointer-events-auto'
      } ${
        isCollapsed
          ? 'left-0 rounded-r-2xl border-l-0'
          : 'left-3 sm:left-4 rounded-2xl w-64 sm:w-[272px] max-h-[82vh]'
      }`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isCollapsed ? (
          <motion.button
            key="collapsed"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            type="button"
            onClick={toggleCollapsed}
            className="flex items-center gap-2 h-9 pl-2.5 pr-3 rounded-r-2xl text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100/70 dark:hover:bg-white/[0.06] active:scale-95 cursor-pointer group select-none whitespace-nowrap"
            title="Expand inspector"
            aria-label="Expand Whiteboard control panel"
          >
            <span
              className="w-2.5 h-2.5 rounded-full border border-black/15 dark:border-white/25 shrink-0"
              style={{ backgroundColor: strokeColor !== 'transparent' ? strokeColor : '#6366f1' }}
            />
            <span className="text-xs font-semibold capitalize text-slate-800 dark:text-slate-100 truncate max-w-[90px]">
              {hasSelection
                ? selectedElements.length > 1
                  ? `${selectedElements.length} items`
                  : `${singleElement?.type?.replace('_', ' ') || 'Object'}`
                : `${activeTool.replace('_', ' ')}`}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 transition-transform group-hover:translate-x-0.5 shrink-0" />
          </motion.button>
        ) : (
          <motion.div
            key="expanded"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="p-3.5 space-y-4 text-xs max-h-[82vh] overflow-y-auto"
          >
            {/* Header bar / Title */}
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200/70 dark:border-white/[0.08]">
              <span className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5 text-xs capitalize truncate">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span className="truncate">
                  {hasSelection
                    ? selectedElements.length > 1
                      ? `${selectedElements.length} selected`
                      : `${singleElement?.type?.replace('_', ' ') || 'Object'}`
                    : `${activeTool.replace('_', ' ')}`}
                </span>
              </span>

              <div className="flex items-center gap-0.5 shrink-0">
                {hasSelection && (
                  <>
                    <button
                      onClick={onLockToggle}
                      className={`p-1.5 rounded-lg transition cursor-pointer ${
                        isLocked
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.06] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                      title={isLocked ? 'Unlock Object' : 'Lock Object'}
                    >
                      {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={onDuplicate}
                      className="p-1.5 rounded-lg hover:bg-slate-100/80 dark:hover:bg-white/[0.06] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
                      title="Duplicate (Ctrl+D)"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={onDelete}
                      className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-500 transition cursor-pointer"
                      title="Delete (Backspace)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={toggleCollapsed}
                  className="p-1.5 rounded-lg hover:bg-slate-100/80 dark:hover:bg-white/[0.06] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
                  title="Collapse panel"
                  aria-label="Minimize control panel"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

      <>
          {/* PDF Document & Page Controls */}
          {singleElement?.type === 'image' && Boolean(singleElement.pdfDocumentId) && (
            <div className="space-y-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 truncate max-w-[150px]">
                  <FileText className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  <span className="truncate">{singleElement.pdfDocTitle || 'PDF Document'}</span>
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  Page {singleElement.pdfPageNumber} of {singleElement.pdfTotalPages}
                </span>
              </div>

              {/* Page Navigation */}
              {onNavigatePdfPage && singleElement.pdfDocumentId && (
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => onNavigatePdfPage(singleElement.pdfDocumentId!, singleElement.pdfPageNumber || 1, 'prev')}
                    disabled={(singleElement.pdfPageNumber || 1) <= 1}
                    className="flex-1 py-1.5 px-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center gap-1 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer text-[11px]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev Page</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigatePdfPage(singleElement.pdfDocumentId!, singleElement.pdfPageNumber || 1, 'next')}
                    disabled={(singleElement.pdfPageNumber || 1) >= (singleElement.pdfTotalPages || 1)}
                    className="flex-1 py-1.5 px-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center gap-1 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer text-[11px]"
                  >
                    <span>Next Page</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Individual Page Actions */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                  Page Actions
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {onRotatePdfPage && (
                    <button
                      type="button"
                      onClick={() => onRotatePdfPage(singleElement)}
                      className="py-1.5 px-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium cursor-pointer text-[11px]"
                      title="Rotate Page 90° Clockwise"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Rotate 90°</span>
                    </button>
                  )}
                  {onDuplicatePdfPage && (
                    <button
                      type="button"
                      onClick={() => onDuplicatePdfPage(singleElement)}
                      className="py-1.5 px-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium cursor-pointer text-[11px]"
                      title="Duplicate Page"
                    >
                      <Copy className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Duplicate</span>
                    </button>
                  )}
                </div>
                {onMovePdfPage && (
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onMovePdfPage(singleElement, 'up')}
                      disabled={(singleElement.pdfPageNumber || 1) <= 1}
                      className="py-1.5 px-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium cursor-pointer text-[11px]"
                      title="Move Page Up in Document"
                    >
                      <ArrowUp className="w-3.5 h-3.5 text-sky-500" />
                      <span>Move Up</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onMovePdfPage(singleElement, 'down')}
                      disabled={(singleElement.pdfPageNumber || 1) >= (singleElement.pdfTotalPages || 1)}
                      className="py-1.5 px-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium cursor-pointer text-[11px]"
                      title="Move Page Down in Document"
                    >
                      <ArrowDown className="w-3.5 h-3.5 text-sky-500" />
                      <span>Move Down</span>
                    </button>
                  </div>
                )}
                {onDeletePdfPage && (
                  <button
                    type="button"
                    onClick={() => onDeletePdfPage(singleElement)}
                    className="w-full mt-1 py-1.5 px-2 rounded-xl border border-rose-200 dark:border-rose-900/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-medium flex items-center justify-center gap-1.5 cursor-pointer text-[11px]"
                    title="Delete Page from Document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Page</span>
                  </button>
                )}
              </div>

              {/* Document Actions */}
              <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">
                  Document Actions
                </span>
                {onExportAnnotatedPdf && (
                  <button
                    type="button"
                    onClick={() => onExportAnnotatedPdf(singleElement.pdfDocumentId!)}
                    className="w-full py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold flex items-center justify-center gap-2 shadow-xs cursor-pointer text-xs transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Annotated PDF</span>
                  </button>
                )}
                {onRemovePdfDocument && (
                  <button
                    type="button"
                    onClick={() => onRemovePdfDocument(singleElement.pdfDocumentId!)}
                    className="w-full py-1.5 px-2 rounded-xl hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 font-medium flex items-center justify-center gap-1.5 cursor-pointer text-[11px] transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Entire PDF</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Dedicated Eraser Tool Controls */}
          {activeTool === 'eraser' && !hasSelection && (
            <div className="space-y-4">
              {/* Eraser Size Preset Buttons */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700 dark:text-slate-300">Eraser Size</label>
                  <span className="font-mono text-rose-600 dark:text-rose-400 font-bold">{eraserSize}px</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: 'Small', size: 12 },
                    { label: 'Medium', size: 24 },
                    { label: 'Large', size: 48 },
                  ].map((p) => (
                    <button
                      key={p.size}
                      onClick={() => onChangeEraserSize && onChangeEraserSize(p.size)}
                      className={`py-1.5 px-2 rounded-xl border text-center font-medium transition cursor-pointer ${
                        eraserSize === p.size
                          ? 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-400 font-bold ring-1 ring-rose-500/30'
                          : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* Slider */}
                <div className="pt-1.5">
                  <input
                    type="range"
                    min="6"
                    max="80"
                    step="2"
                    value={eraserSize}
                    onChange={(e) => onChangeEraserSize && onChangeEraserSize(parseInt(e.target.value, 10))}
                    className="w-full accent-rose-600 cursor-pointer"
                  />
                </div>

                {/* Live Size Preview Circle */}
                <div className="flex items-center justify-center p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800">
                  <div
                    className="rounded-full border-2 border-rose-500 bg-rose-500/15 transition-all duration-100"
                    style={{ width: `${Math.max(8, eraserSize)}px`, height: `${Math.max(8, eraserSize)}px` }}
                  />
                </div>
              </div>

              {/* Eraser Mode Selection */}
              <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
                <label className="font-semibold text-slate-700 dark:text-slate-300 block">Eraser Precision</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeEraserMode && onChangeEraserMode('precision')}
                    className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                      eraserMode === 'precision'
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-700 dark:text-indigo-300 font-bold ring-1 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-[11px] font-bold">Split & Trim</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal leading-tight mt-0.5">
                      Erases crossed ink only
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeEraserMode && onChangeEraserMode('stroke')}
                    className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                      eraserMode === 'stroke'
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-500 text-indigo-700 dark:text-indigo-300 font-bold ring-1 ring-indigo-500/20'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-[11px] font-bold">Whole Stroke</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-normal leading-tight mt-0.5">
                      Removes touched stroke
                    </div>
                  </button>
                </div>
              </div>

              {/* Protection Notice */}
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                <span className="font-bold text-xs mt-0.5">🛡️</span>
                <div>
                  <span className="font-bold block">Images & Objects Protected</span>
                  <span className="text-[10px] opacity-90 leading-tight block mt-0.5">
                    The ink eraser only removes freehand drawings. Uploaded images, text, and shapes will never be deleted.
                  </span>
                </div>
              </div>

              {/* Clear All Ink & Clear Canvas Actions */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                {onClearAllInk && (
                  <button
                    type="button"
                    onClick={onClearAllInk}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-semibold transition cursor-pointer text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Ink Annotations</span>
                  </button>
                )}
                {onClearCanvas && (
                  <button
                    type="button"
                    onClick={onClearCanvas}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 dark:hover:text-rose-400 text-slate-600 dark:text-slate-300 font-medium transition cursor-pointer text-[11px]"
                  >
                    <span>Clear Entire Canvas...</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Dedicated Image Properties Panel (no irrelevant stroke controls!) */}
          {isImageElement && singleElement && (
            <div className="space-y-3.5">
              {/* Dimensions & Aspect Lock */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
                    <span>Dimensions (px)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSelected({ aspectLocked: singleElement.aspectLocked === false ? true : false })
                    }
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border transition cursor-pointer ${
                      singleElement.aspectLocked !== false
                        ? 'border-[#2563EB]/40 bg-[#EFF6FF] dark:bg-[#1E293B] text-[#2563EB] dark:text-[#60A5FA]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-500'
                    }`}
                    title={singleElement.aspectLocked !== false ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                  >
                    {singleElement.aspectLocked !== false ? (
                      <>
                        <Link2 className="w-3 h-3" />
                        <span>Locked</span>
                      </>
                    ) : (
                      <>
                        <Unlink2 className="w-3 h-3" />
                        <span>Free</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-0.5">Width</label>
                    <input
                      type="number"
                      min={20}
                      value={Math.round(singleElement.width)}
                      onChange={(e) => {
                        const newW = Math.max(20, parseInt(e.target.value, 10) || 20);
                        if (singleElement.aspectLocked !== false && singleElement.width > 0) {
                          const ratio =
                            singleElement.naturalWidth && singleElement.naturalHeight
                              ? singleElement.naturalHeight / singleElement.naturalWidth
                              : singleElement.height / singleElement.width;
                          onUpdateSelected({ width: newW, height: Math.max(20, Math.round(newW * ratio)) });
                        } else {
                          onUpdateSelected({ width: newW });
                        }
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500 block mb-0.5">Height</label>
                    <input
                      type="number"
                      min={20}
                      value={Math.round(singleElement.height)}
                      onChange={(e) => {
                        const newH = Math.max(20, parseInt(e.target.value, 10) || 20);
                        if (singleElement.aspectLocked !== false && singleElement.height > 0) {
                          const ratio =
                            singleElement.naturalWidth && singleElement.naturalHeight
                              ? singleElement.naturalWidth / singleElement.naturalHeight
                              : singleElement.width / singleElement.height;
                          onUpdateSelected({ height: newH, width: Math.max(20, Math.round(newH * ratio)) });
                        } else {
                          onUpdateSelected({ height: newH });
                        }
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs tabular-nums"
                    />
                  </div>
                </div>

                {singleElement.naturalWidth && singleElement.naturalHeight && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    Original asset: {singleElement.naturalWidth} × {singleElement.naturalHeight} px
                  </p>
                )}
              </div>

              {/* Position X / Y */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500 block mb-0.5">Position X</label>
                  <input
                    type="number"
                    value={Math.round(singleElement.x)}
                    onChange={(e) => onUpdateSelected({ x: parseInt(e.target.value, 10) || 0 })}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-500 block mb-0.5">Position Y</label>
                  <input
                    type="number"
                    value={Math.round(singleElement.y)}
                    onChange={(e) => onUpdateSelected({ y: parseInt(e.target.value, 10) || 0 })}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>

              {/* Rotation & Flip */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-600 dark:text-slate-300">Rotation</label>
                  <span className="font-mono text-slate-500 tabular-nums">{Math.round(singleElement.rotation || 0)}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={Math.round(singleElement.rotation || 0)}
                  onChange={(e) => onUpdateSelected({ rotation: parseInt(e.target.value, 10) })}
                  className="w-full accent-[#2563EB] cursor-pointer"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateSelected({ rotation: ((singleElement.rotation || 0) + 90) % 360 })}
                    className="py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>+90°</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSelected({ flipH: !singleElement.flipH })}
                    className={`py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer ${
                      singleElement.flipH
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <FlipHorizontal className="w-3.5 h-3.5" />
                    <span>Flip H</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSelected({ flipV: !singleElement.flipV })}
                    className={`py-1.5 px-2 rounded-lg border flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer ${
                      singleElement.flipV
                        ? 'bg-[#2563EB] text-white border-[#2563EB]'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <FlipVertical className="w-3.5 h-3.5" />
                    <span>Flip V</span>
                  </button>
                </div>
              </div>

              {/* Opacity */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-600 dark:text-slate-300">Opacity</label>
                  <span className="font-mono text-slate-500 tabular-nums">{Math.round(opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={opacity}
                  onChange={(e) => handleOpacityChange(parseFloat(e.target.value))}
                  className="w-full accent-[#2563EB] cursor-pointer"
                />
              </div>

              {/* Image Quick Actions */}
              <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-1.5">
                  {onFitImageToViewport && (
                    <button
                      type="button"
                      onClick={() => onFitImageToViewport(singleElement)}
                      className="py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" />
                      <span>Fit View</span>
                    </button>
                  )}
                  {onRestoreImageOriginalSize && (
                    <button
                      type="button"
                      onClick={() => onRestoreImageOriginalSize(singleElement)}
                      className="py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1 text-[11px] font-medium cursor-pointer"
                    >
                      <span>Original Size</span>
                    </button>
                  )}
                </div>

                {onReplaceImage && (
                  <button
                    type="button"
                    onClick={() => onReplaceImage(singleElement)}
                    className="w-full py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 text-[11px] font-medium cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Replace Image</span>
                  </button>
                )}

                {onSetImageAsBackground && (
                  <button
                    type="button"
                    onClick={() => onSetImageAsBackground(singleElement)}
                    className="w-full py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5 text-[11px] font-medium cursor-pointer"
                  >
                    <Layers className="w-3 h-3" />
                    <span>Set as Background (Lock Behind)</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Standard Element / Creation Property Controls (Hidden for Images, PDFs & Eraser) */}
          {!(activeTool === 'eraser' && !hasSelection) && !isMediaElement && (
            <>
          {/* Sticky Note Color Palette */}
      {isStickyElement && (
        <div className="space-y-1.5">
          <label className="font-semibold text-slate-600 dark:text-slate-400">Sticky Color</label>
          <div className="flex flex-wrap gap-1.5">
            {STICKY_COLORS.map((c) => (
              <button
                key={c.value}
                onClick={() => onUpdateSelected({ stickyColor: c.value })}
                className={`w-7 h-7 rounded-xl border transition cursor-pointer ${
                  singleElement?.stickyColor === c.value
                    ? 'border-indigo-500 ring-2 ring-indigo-500/40 scale-110'
                    : 'border-black/20 hover:scale-105'
                }`}
                style={{ backgroundColor: c.value }}
                title={c.label}
              />
            ))}
          </div>
        </div>
      )}

      {/* Low-Contrast Ink Suggestion (non-destructive) */}
      {isLowContrastInk && (
        <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-[11px] text-amber-800 dark:text-amber-200 flex items-start justify-between gap-2">
          <div className="flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span className="leading-snug">Low contrast on this background.</span>
          </div>
          <button
            type="button"
            onClick={() => handleColorChange(suggestedContrastColor)}
            className="px-2 py-0.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-semibold shrink-0 cursor-pointer"
          >
            Use {suggestedContrastColor === '#FFFFFF' ? 'White' : 'Dark'}
          </button>
        </div>
      )}

      {/* Stroke Color Palette */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="font-semibold text-slate-600 dark:text-slate-400">
            {isTextElement ? 'Text Color' : 'Stroke Color'}
          </label>
          <input
            type="color"
            value={strokeColor.startsWith('#') ? strokeColor : '#6366f1'}
            onChange={(e) => handleColorChange(e.target.value)}
            className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
            title="Custom Color Picker"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {COLOR_SWATCHES.map((swatch) => (
            <button
              key={swatch.value}
              onClick={() => handleColorChange(swatch.value)}
              className={`w-5 h-5 rounded-lg border transition cursor-pointer ${
                strokeColor === swatch.value
                  ? 'border-indigo-500 ring-2 ring-indigo-500/40 scale-115'
                  : 'border-slate-300 dark:border-slate-700 hover:scale-105'
              }`}
              style={{ backgroundColor: swatch.value }}
              title={swatch.label}
            />
          ))}
        </div>

        {/* Recent Colors */}
        {!isTextElement && recentColors.length > 0 && (
          <div className="pt-1 flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mr-0.5">
              Recent
            </span>
            {recentColors.slice(0, 6).map((col) => (
              <button
                key={`prop_rec_${col}`}
                type="button"
                onClick={() => handleColorChange(col)}
                className={`w-4.5 h-4.5 rounded-full border transition cursor-pointer ${
                  strokeColor.toLowerCase() === col.toLowerCase()
                    ? 'border-blue-500 ring-2 ring-blue-500/40 scale-110'
                    : 'border-slate-300 dark:border-white/25 hover:scale-110'
                }`}
                style={{ backgroundColor: col }}
                title={`Recent: ${col}`}
              />
            ))}
          </div>
        )}

        {/* Smart Automatic Ink Color Controls */}
        {!isTextElement && !isStickyElement && (onToggleAutoInk || onResetAutoInk) && (
          <div className="pt-2 border-t border-slate-200/70 dark:border-white/10 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Auto Ink Color
              </span>
              {onToggleAutoInk && (
                <button
                  type="button"
                  onClick={onToggleAutoInk}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition cursor-pointer ${
                    autoInkEnabled
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {autoInkEnabled ? 'ON' : 'OFF'}
                </button>
              )}
            </div>
            {onResetAutoInk && (
              <button
                type="button"
                onClick={onResetAutoInk}
                className="w-full py-1 px-2 rounded-lg text-[10px] font-semibold border border-slate-200/90 dark:border-white/12 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
              >
                Reset{activeSurfaceLabel ? ` ${activeSurfaceLabel}` : ''} to Automatic
              </button>
            )}
          </div>
        )}
      </div>

      {/* Fill Color Palette (for shapes) */}
      {(isShapeOrLine || ['rectangle', 'circle', 'diamond', 'triangle', 'polygon', 'star'].includes(activeTool)) && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="font-semibold text-slate-600 dark:text-slate-400">Fill Color</label>
            <button
              onClick={() => handleFillChange('transparent')}
              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded cursor-pointer ${
                fillColor === 'transparent'
                  ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              None
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COLOR_SWATCHES.slice(1, 11).map((swatch) => (
              <button
                key={swatch.value}
                onClick={() => handleFillChange(swatch.value + '33')} // 20% alpha fill
                className={`w-5 h-5 rounded-lg border transition cursor-pointer ${
                  fillColor.includes(swatch.value)
                    ? 'border-indigo-500 ring-2 ring-indigo-500/40 scale-115'
                    : 'border-slate-300 dark:border-slate-700 hover:scale-105'
                }`}
                style={{ backgroundColor: swatch.value + '55' }}
                title={`Filled ${swatch.label}`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Pen Style & Ink Controls for Freehand Strokes */}
      {isFreehandElement && (
        <div className="space-y-2 pt-1 border-t border-slate-200 dark:border-slate-800">
          <label className="font-semibold text-slate-600 dark:text-slate-400 block text-[11px] uppercase tracking-wider">
            Pen & Ink Style
          </label>
          <div className="grid grid-cols-3 gap-1">
            {[
              { id: 'fountain', label: 'Fountain', tool: 'pen', icon: <Feather className="w-3.5 h-3.5" /> },
              { id: 'ballpoint', label: 'Ballpoint', tool: 'pen', icon: <PenTool className="w-3.5 h-3.5" /> },
              { id: 'marker', label: 'Marker', tool: 'pen', icon: <PenTool className="w-3.5 h-3.5" /> },
              { id: 'pencil', label: 'Pencil', tool: 'pencil', icon: <Pencil className="w-3.5 h-3.5" /> },
              { id: 'fine', label: 'Fine', tool: 'pen', icon: <Minus className="w-3.5 h-3.5" /> },
              { id: 'highlighter', label: 'Highlight', tool: 'highlighter', icon: <Highlighter className="w-3.5 h-3.5" /> },
            ].map((pStyle) => {
              const activeStyle = singleElement
                ? singleElement.penStyle || 'fountain'
                : activeTool === 'highlighter'
                ? 'highlighter'
                : activeTool === 'pencil'
                ? 'pencil'
                : currentPenStyle;
              const isSelected = activeStyle === pStyle.id;
              return (
                <button
                  key={pStyle.id}
                  onClick={() => {
                    if (hasSelection) {
                      onUpdateSelected({ penStyle: pStyle.id as PenStyle });
                    } else if (onSelectTool) {
                      onSelectTool(pStyle.tool as WhiteboardTool);
                    }
                    if (onChangePenStyle) onChangePenStyle(pStyle.id as PenStyle);
                  }}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {pStyle.icon}
                  <span>{pStyle.label}</span>
                </button>
              );
            })}
          </div>

          {/* Beautify Ink Toggle */}
          {onToggleBeautify && (
            <button
              onClick={() => {
                if (hasSelection) {
                  onUpdateSelected({ beautify: !singleElement?.beautify });
                }
                onToggleBeautify();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer border ${
                (singleElement ? singleElement.beautify : isBeautifyEnabled)
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-300 dark:border-indigo-700'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>Beautify Ink</span>
              </span>
              <span className="text-[10px] font-bold">
                {(singleElement ? singleElement.beautify : isBeautifyEnabled) ? 'ON' : 'OFF'}
              </span>
            </button>
          )}

          {/* Smart Shape Recognition Toggle */}
          {onToggleSmartShape && !hasSelection && (
            <button
              onClick={onToggleSmartShape}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer border ${
                isSmartShapeEnabled
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border-indigo-300 dark:border-indigo-700'
                  : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>Smart Shape Hold</span>
              </span>
              <span className="text-[10px] font-bold">
                {isSmartShapeEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          )}

          {/* Expandable Advanced Ink Options (Smoothing & Cursor Style) */}
          {(onChangeSmoothingMode || (onChangePenCursorChoice && !hasSelection)) && (
            <details className="group pt-1 border-t border-slate-200/70 dark:border-slate-800/80">
              <summary className="flex items-center justify-between py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer list-none select-none hover:text-slate-900 dark:hover:text-white">
                <span>Advanced pen settings</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 transition-transform group-open:rotate-180" />
              </summary>
              <div className="space-y-2.5 pt-1.5 pb-0.5">
                {/* Smoothing Level Selector */}
                {onChangeSmoothingMode && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block">
                      Smoothing Level
                    </label>
                    <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-[11px]">
                      {(['off', 'low', 'medium', 'high'] as SmoothingMode[]).map((mode) => {
                        const currentMode = singleElement ? singleElement.smoothingMode || 'smooth' : smoothingMode;
                        const isActive =
                          currentMode === mode ||
                          (mode === 'low' && currentMode === 'natural') ||
                          (mode === 'medium' && currentMode === 'smooth') ||
                          (mode === 'high' && currentMode === 'beautify');
                        return (
                          <button
                            key={mode}
                            onClick={() => {
                              if (hasSelection) {
                                onUpdateSelected({ smoothingMode: mode });
                              }
                              onChangeSmoothingMode(mode);
                            }}
                            className={`py-1 px-1 rounded-lg font-medium transition cursor-pointer text-center capitalize ${
                              isActive
                                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 font-semibold shadow-2xs'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            {mode}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Pen Cursor Style Selector */}
                {onChangePenCursorChoice && !hasSelection && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block">
                      Pen Cursor Style
                    </label>
                    <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl text-[11px]">
                      {[
                        { id: 'auto', label: 'Auto' },
                        { id: 'fountain', label: 'Fountain' },
                        { id: 'ballpoint', label: 'Ballpoint' },
                        { id: 'stylus', label: 'Stylus' },
                        { id: 'pencil', label: 'Pencil' },
                        { id: 'precision', label: 'Precision' },
                      ].map((cur) => (
                        <button
                          key={cur.id}
                          onClick={() => onChangePenCursorChoice(cur.id as PenCursorChoice)}
                          className={`py-1 px-1 rounded-lg font-medium transition cursor-pointer text-center ${
                            penCursorChoice === cur.id
                              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 font-semibold shadow-2xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {cur.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </details>
          )}
        </div>
      )}

      {/* Stroke Width Selector */}
      {!isTextElement && !isStickyElement && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="font-semibold text-slate-600 dark:text-slate-400">Stroke Width</label>
            <span className="font-mono text-slate-500">{strokeWidth}px</span>
          </div>
          <div className="grid grid-cols-6 gap-1">
            {STROKE_WIDTHS.map((w) => (
              <button
                key={w}
                onClick={() => handleWidthChange(w)}
                className={`py-1 rounded-lg border text-center font-mono font-medium transition cursor-pointer ${
                  strokeWidth === w
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Line Style (Solid, Dashed, Dotted) */}
      {!isTextElement && !isStickyElement && (
        <div className="space-y-1.5">
          <label className="font-semibold text-slate-600 dark:text-slate-400">Stroke Style</label>
          <div className="grid grid-cols-3 gap-1">
            {(['solid', 'dashed', 'dotted'] as StrokeStyle[]).map((style) => (
              <button
                key={style}
                onClick={() => handleStyleChange(style)}
                className={`py-1 rounded-lg border text-center capitalize transition cursor-pointer ${
                  strokeStyle === style
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Opacity Slider */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="font-semibold text-slate-600 dark:text-slate-400">Opacity</label>
          <span className="font-mono text-slate-500">{Math.round(opacity * 100)}%</span>
        </div>
        <input
          type="range"
          min="0.1"
          max="1"
          step="0.05"
          value={opacity}
          onChange={(e) => handleOpacityChange(parseFloat(e.target.value))}
          className="w-full accent-indigo-600 cursor-pointer"
        />
      </div>

      {/* Text formatting controls */}
      {isTextElement && (
        <div className="space-y-2.5 pt-1 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <label className="font-semibold text-slate-600 dark:text-slate-400">Typography</label>
            {!singleElement && (
              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                Click canvas to place text
              </span>
            )}
          </div>
          {singleElement && (
            <>
          {/* Font Size & Align */}
          <div className="flex items-center gap-1.5">
            <select
              value={singleElement?.fontSize || 20}
              onChange={(e) => onUpdateSelected({ fontSize: parseInt(e.target.value, 10) })}
              className="flex-1 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-850 font-medium cursor-pointer"
            >
              <option value="14">14px Small</option>
              <option value="18">18px Medium</option>
              <option value="24">24px Large</option>
              <option value="32">32px Title</option>
              <option value="48">48px Heading</option>
              <option value="64">64px Hero</option>
            </select>

            <button
              onClick={() => onUpdateSelected({ bold: !singleElement?.bold })}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                singleElement?.bold
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              title="Bold"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onUpdateSelected({ italic: !singleElement?.italic })}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                singleElement?.italic
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              title="Italic"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onUpdateSelected({ underline: !singleElement?.underline })}
              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                singleElement?.underline
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
              title="Underline"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Alignment */}
          <div className="grid grid-cols-3 gap-1">
            <button
              onClick={() => onUpdateSelected({ textAlign: 'left' })}
              className={`py-1 rounded-lg border flex justify-center cursor-pointer ${
                singleElement?.textAlign === 'left' || !singleElement?.textAlign
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <AlignLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onUpdateSelected({ textAlign: 'center' })}
              className={`py-1 rounded-lg border flex justify-center cursor-pointer ${
                singleElement?.textAlign === 'center'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <AlignCenter className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onUpdateSelected({ textAlign: 'right' })}
              className={`py-1 rounded-lg border flex justify-center cursor-pointer ${
                singleElement?.textAlign === 'right'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <AlignRight className="w-3.5 h-3.5" />
            </button>
          </div>
            </>
          )}
          {!singleElement && (
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Choose your text color and opacity above, then click anywhere on the canvas to start typing with full font, size, weight, alignment, and spacing controls.
            </p>
          )}
        </div>
      )}

      {/* Object Layers (Ordering) */}
      {hasSelection && (
        <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
          <label className="font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" />
            <span>Layer Order</span>
          </label>
          <div className="grid grid-cols-4 gap-1">
            <button
              onClick={() => onLayerChange('front')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center cursor-pointer text-slate-600 dark:text-slate-300"
              title="Bring to Front"
            >
              <ChevronsUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onLayerChange('forward')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center cursor-pointer text-slate-600 dark:text-slate-300"
              title="Bring Forward"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onLayerChange('backward')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center cursor-pointer text-slate-600 dark:text-slate-300"
              title="Send Backward"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onLayerChange('back')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center cursor-pointer text-slate-600 dark:text-slate-300"
              title="Send to Back"
            >
              <ChevronsDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Multi-selection Alignment */}
      {selectedElements.length > 1 && (
        <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
          <label className="font-semibold text-slate-600 dark:text-slate-400">Align & Distribute</label>
          <div className="grid grid-cols-6 gap-1">
            <button
              onClick={() => onAlign('left')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center cursor-pointer"
              title="Align Left"
            >
              <AlignStartVertical className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onAlign('center')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center cursor-pointer"
              title="Align Center"
            >
              <AlignCenterVertical className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onAlign('right')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center cursor-pointer"
              title="Align Right"
            >
              <AlignEndVertical className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onAlign('top')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center cursor-pointer"
              title="Align Top"
            >
              <AlignStartHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onAlign('middle')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center cursor-pointer"
              title="Align Middle"
            >
              <AlignCenterHorizontal className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onAlign('bottom')}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-center cursor-pointer"
              title="Align Bottom"
            >
              <AlignEndHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              onClick={() => onDistribute('h')}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] font-semibold text-center cursor-pointer"
            >
              Distribute H
            </button>
            <button
              onClick={() => onDistribute('v')}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-[10px] font-semibold text-center cursor-pointer"
            >
              Distribute V
            </button>
          </div>

          <button
            onClick={onGroupToggle}
            className="w-full mt-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 font-semibold text-center cursor-pointer"
          >
            {selectedElements.some((e) => e.groupId) ? 'Ungroup' : 'Group Selection'}
          </button>
        </div>
      )}
            </>
          )}
        </>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.aside>
  );
};
