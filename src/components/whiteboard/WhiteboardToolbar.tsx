import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MousePointer,
  LassoSelect,
  Hand,
  Pencil,
  PenTool,
  Highlighter,
  Eraser,
  Minus,
  ArrowRight,
  MoveHorizontal,
  Square,
  Sparkles,
  Circle,
  Diamond,
  Triangle,
  Hexagon,
  Star,
  Type,
  StickyNote,
  GitCommit,
  Maximize,
  Image as ImageIcon,
  Flame,
  Ruler,
  ChevronDown,
  ChevronUp,
  Undo2,
  Redo2,
  MoreHorizontal,
  PanelBottom,
  PanelTop,
  PanelLeft,
  Feather,
  Plus,
  Check,
} from 'lucide-react';
import {
  WhiteboardTool,
  PenStyle,
  SmoothingMode,
  PenCursorChoice,
} from '../../types/whiteboard';
import { AnimatedActionGlyph } from '../common/AnimatedActionGlyphs';

type DockPosition = 'bottom' | 'top' | 'left';

const DOCK_STORAGE_KEY = 'tooltrack_whiteboard_toolbar_dock';
const FAV_COLORS_KEY = 'tooltrack_wb_favorite_colors';

const DEFAULT_FAV_COLORS = [
  '#0f172a',
  '#2563eb',
  '#ef4444',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
];

const QUICK_THICKNESSES = [
  { label: 'Fine', value: 2 },
  { label: 'Medium', value: 4 },
  { label: 'Bold', value: 8 },
  { label: 'Marker', value: 14 },
];

const FAVORITE_PEN_PRESETS: Array<{ label: string; color: string; width: number; style: PenStyle }> = [
  { label: 'Black Fine', color: '#0f172a', width: 2, style: 'ballpoint' },
  { label: 'Blue Note', color: '#2563eb', width: 3, style: 'fountain' },
  { label: 'Red Mark', color: '#ef4444', width: 4, style: 'marker' },
];

const PEN_STYLES: Array<{ id: PenStyle; label: string; icon: React.ReactNode }> = [
  { id: 'fountain', label: 'Fountain', icon: <Feather className="w-3.5 h-3.5" /> },
  { id: 'ballpoint', label: 'Ballpoint', icon: <PenTool className="w-3.5 h-3.5" /> },
  { id: 'pencil', label: 'Pencil', icon: <Pencil className="w-3.5 h-3.5" /> },
  { id: 'marker', label: 'Marker', icon: <Highlighter className="w-3.5 h-3.5" /> },
];

const getActiveToolIcon = (tool: WhiteboardTool) => {
  switch (tool) {
    case 'select':
      return <MousePointer className="w-4 h-4" />;
    case 'lasso':
      return <LassoSelect className="w-4 h-4" />;
    case 'hand':
      return <Hand className="w-4 h-4" />;
    case 'pencil':
      return <Pencil className="w-4 h-4" />;
    case 'pen':
      return <PenTool className="w-4 h-4" />;
    case 'highlighter':
      return <Highlighter className="w-4 h-4" />;
    case 'eraser':
      return <Eraser className="w-4 h-4" />;
    case 'rectangle':
      return <Square className="w-4 h-4" />;
    case 'rounded_rectangle':
      return <Sparkles className="w-4 h-4" />;
    case 'circle':
      return <Circle className="w-4 h-4" />;
    case 'diamond':
      return <Diamond className="w-4 h-4" />;
    case 'triangle':
      return <Triangle className="w-4 h-4" />;
    case 'polygon':
      return <Hexagon className="w-4 h-4" />;
    case 'star':
      return <Star className="w-4 h-4" />;
    case 'line':
      return <Minus className="w-4 h-4" />;
    case 'arrow':
      return <ArrowRight className="w-4 h-4" />;
    case 'double_arrow':
      return <MoveHorizontal className="w-4 h-4" />;
    case 'text':
      return <Type className="w-4 h-4" />;
    case 'sticky':
      return <StickyNote className="w-4 h-4" />;
    case 'connector':
      return <GitCommit className="w-4 h-4" />;
    case 'image':
      return <ImageIcon className="w-4 h-4" />;
    case 'frame':
      return <Maximize className="w-4 h-4" />;
    case 'laser':
      return <Flame className="w-4 h-4" />;
    case 'measure':
      return <Ruler className="w-4 h-4" />;
    default:
      return <PenTool className="w-4 h-4" />;
  }
};

interface WhiteboardToolbarProps {
  activeTool: WhiteboardTool;
  onSelectTool: (tool: WhiteboardTool) => void;
  onUploadImageClick: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  isPresentationMode?: boolean;
  currentStrokeColor?: string;
  onChangeStrokeColor?: (color: string) => void;
  currentStrokeWidth?: number;
  onChangeStrokeWidth?: (w: number) => void;
  currentPenStyle?: PenStyle;
  onChangePenStyle?: (style: PenStyle) => void;
  penCursorChoice?: PenCursorChoice;
  onChangePenCursorChoice?: (choice: PenCursorChoice) => void;
  smoothingMode?: SmoothingMode;
  onChangeSmoothingMode?: (m: SmoothingMode) => void;
  isBeautifyEnabled?: boolean;
  onToggleBeautify?: () => void;
  isSmartShapeEnabled?: boolean;
  onToggleSmartShape?: () => void;
  eraserSize?: number;
  onChangeEraserSize?: (size: number) => void;
  eraserMode?: 'precision' | 'stroke';
  onChangeEraserMode?: (mode: 'precision' | 'stroke') => void;
  isDrawingActive?: boolean;
  autoInkEnabled?: boolean;
  onToggleAutoInk?: () => void;
  onResetAutoInk?: () => void;
  recentColors?: string[];
  activeSurfaceLabel?: string;
}

const SHAPE_TOOLS: Array<{ id: WhiteboardTool; label: string; icon: React.ReactNode }> = [
  { id: 'rectangle', label: 'Rectangle (R)', icon: <Square className="w-4 h-4" /> },
  { id: 'circle', label: 'Circle (O)', icon: <Circle className="w-4 h-4" /> },
  { id: 'rounded_rectangle', label: 'Rounded Rect', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'diamond', label: 'Diamond', icon: <Diamond className="w-4 h-4" /> },
  { id: 'triangle', label: 'Triangle', icon: <Triangle className="w-4 h-4" /> },
  { id: 'polygon', label: 'Hexagon', icon: <Hexagon className="w-4 h-4" /> },
  { id: 'star', label: 'Star', icon: <Star className="w-4 h-4" /> },
  { id: 'line', label: 'Line (L)', icon: <Minus className="w-4 h-4" /> },
  { id: 'arrow', label: 'Arrow (A)', icon: <ArrowRight className="w-4 h-4" /> },
  { id: 'double_arrow', label: 'Double Arrow', icon: <MoveHorizontal className="w-4 h-4" /> },
];

const SECONDARY_TOOLS: Array<{
  id: WhiteboardTool;
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
}> = [
  { id: 'lasso', label: 'Lasso Select', shortcut: 'Q', icon: <LassoSelect className="w-4 h-4" /> },
  { id: 'connector', label: 'Connector', shortcut: 'C', icon: <GitCommit className="w-4 h-4" /> },
  { id: 'frame', label: 'Frame / Slide', shortcut: 'F', icon: <Maximize className="w-4 h-4" /> },
  { id: 'laser', label: 'Laser Pointer', icon: <Flame className="w-4 h-4 text-rose-500" /> },
  { id: 'measure', label: 'Measure Ruler', icon: <Ruler className="w-4 h-4" /> },
];

export const WhiteboardToolbar: React.FC<WhiteboardToolbarProps> = ({
  activeTool,
  onSelectTool,
  onUploadImageClick,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isPresentationMode = false,
  currentStrokeColor = '#3b82f6',
  onChangeStrokeColor,
  currentStrokeWidth = 4,
  onChangeStrokeWidth,
  currentPenStyle = 'fountain',
  onChangePenStyle,
  isBeautifyEnabled = false,
  onToggleBeautify,
  isSmartShapeEnabled = false,
  onToggleSmartShape,
  eraserSize = 24,
  onChangeEraserSize,
  eraserMode = 'precision',
  onChangeEraserMode,
  isDrawingActive = false,
  autoInkEnabled = true,
  onToggleAutoInk,
  onResetAutoInk,
  recentColors = [],
  activeSurfaceLabel,
}) => {
  const [shapesMenuOpen, setShapesMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [penPopoverOpen, setPenPopoverOpen] = useState(false);
  const [eraserPopoverOpen, setEraserPopoverOpen] = useState(false);

  const [favoriteColors, setFavoriteColors] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAV_COLORS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 8);
      }
    } catch {}
    return DEFAULT_FAV_COLORS;
  });

  const [isMinimized, setIsMinimized] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tooltrack_whiteboard_toolbar_minimized') === 'true';
    } catch {
      return false;
    }
  });
  const [dockPosition, setDockPosition] = useState<DockPosition>(() => {
    try {
      const saved = localStorage.getItem(DOCK_STORAGE_KEY);
      if (saved === 'top' || saved === 'left' || saved === 'bottom') return saved;
    } catch {}
    return 'bottom';
  });

  const lastToggleTimeRef = useRef(0);
  const toggleMinimized = () => {
    const now = Date.now();
    if (now - lastToggleTimeRef.current < 260) return;
    lastToggleTimeRef.current = now;
    setIsMinimized((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tooltrack_whiteboard_toolbar_minimized', String(next));
      } catch {}
      return next;
    });
  };

  const changeDockPosition = (next: DockPosition) => {
    setDockPosition(next);
    try {
      localStorage.setItem(DOCK_STORAGE_KEY, next);
    } catch {}
  };

  const addFavoriteColor = (color: string) => {
    const normalized = color.toLowerCase();
    setFavoriteColors((prev) => {
      if (prev.map((c) => c.toLowerCase()).includes(normalized)) return prev;
      const next = [...prev.slice(-7), color];
      try {
        localStorage.setItem(FAV_COLORS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const closeAllPopovers = () => {
    setShapesMenuOpen(false);
    setMoreMenuOpen(false);
    setPenPopoverOpen(false);
    setEraserPopoverOpen(false);
  };

  const shapesMenuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const penMenuRef = useRef<HTMLDivElement>(null);
  const eraserMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (shapesMenuRef.current && !shapesMenuRef.current.contains(target)) setShapesMenuOpen(false);
      if (moreMenuRef.current && !moreMenuRef.current.contains(target)) setMoreMenuOpen(false);
      if (penMenuRef.current && !penMenuRef.current.contains(target)) setPenPopoverOpen(false);
      if (eraserMenuRef.current && !eraserMenuRef.current.contains(target)) setEraserPopoverOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  // Keyboard shortcut: 'M' toggles toolbar minimize/expand (disabled while editing text or IME)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (document.body.dataset.wbEditing === 'true') return;
      if (e.key === 'm' || e.key === 'M') {
        const el = e.target as HTMLElement | null;
        if (el) {
          const tag = el.tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) return;
          if (el.closest('[contenteditable="true"], [role="textbox"], [data-wb-text-editor="true"]')) return;
        }
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          toggleMinimized();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isPenActive = activeTool === 'pen' || activeTool === 'pencil';
  const isShapeTool = SHAPE_TOOLS.some((s) => s.id === activeTool);
  const isSecondaryTool = SECONDARY_TOOLS.some((s) => s.id === activeTool);
  const isVertical = dockPosition === 'left';

  if (isPresentationMode) {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-2.5 py-2 rounded-2xl tt-wb-glass text-[#0F172A] dark:text-[#F8FAFC]">
        <button
          onClick={() => onSelectTool('laser')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTool === 'laser'
              ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
              : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
          }`}
          title="Laser Pointer"
        >
          <Flame className="w-4 h-4" />
          <span>Laser</span>
        </button>

        <button
          onClick={() => onSelectTool('pen')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTool === 'pen'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
              : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
          }`}
          title="Annotate Pen (P)"
        >
          <PenTool className="w-4 h-4" />
          <span>Pen</span>
          <span
            className="w-2.5 h-2.5 rounded-full border border-white/60 shrink-0"
            style={{ backgroundColor: currentStrokeColor }}
          />
        </button>

        <button
          onClick={() => onSelectTool('eraser')}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTool === 'eraser'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
              : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
          }`}
          title="Eraser (E)"
        >
          <Eraser className="w-4 h-4" />
          <span>Eraser</span>
        </button>

        <button
          onClick={() => onSelectTool('select')}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'select'
              ? 'bg-blue-600 text-white'
              : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300'
          }`}
          title="Select (V)"
        >
          <MousePointer className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('hand')}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'hand'
              ? 'bg-blue-600 text-white'
              : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300'
          }`}
          title="Pan (H)"
        >
          <Hand className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-300/60 dark:bg-white/15 mx-0.5" />

        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="tt-glyph-host p-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer active:scale-95 transition"
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <AnimatedActionGlyph name="undo" size={16} />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="tt-glyph-host p-2 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer active:scale-95 transition"
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
        >
          <AnimatedActionGlyph name="redo" size={16} />
        </button>
      </div>
    );
  }

  const asidePositionClass =
    dockPosition === 'top'
      ? 'top-[62px] sm:top-[68px] left-1/2 -translate-x-1/2'
      : dockPosition === 'left'
      ? 'left-3 top-1/2 -translate-y-1/2'
      : 'bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2';

  const popoverPositionClass =
    dockPosition === 'top'
      ? 'top-full mt-3 left-0'
      : dockPosition === 'left'
      ? 'left-full ml-3 top-0'
      : 'bottom-full mb-3 left-0';

  const popoverRightClass =
    dockPosition === 'top'
      ? 'top-full mt-3 right-0'
      : dockPosition === 'left'
      ? 'left-full ml-3 bottom-0'
      : 'bottom-full mb-3 right-0';

  const dividerClass = isVertical
    ? 'h-px w-6 bg-slate-300/70 dark:bg-white/10 my-0.5'
    : 'w-px h-6 bg-slate-300/70 dark:bg-white/10 mx-0.5';

  const slideSpring = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.72 };

  const renderToolSlidePill = (toneClass = 'bg-blue-600 shadow-md shadow-blue-600/30') => (
    <motion.span
      layoutId="wb-active-tool-slide"
      transition={slideSpring}
      aria-hidden="true"
      className={`absolute inset-0 rounded-xl ${toneClass}`}
    />
  );

  const toolBtnClass = (active: boolean, activeText = 'text-white') =>
    `relative min-w-[38px] min-h-[38px] p-2 rounded-xl transition-colors duration-150 cursor-pointer flex items-center justify-center active:scale-95 ${
      active
        ? activeText
        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] hover:text-[#0F172A] dark:hover:text-white'
    }`;

  return (
    <motion.aside
      layout
      transition={{ layout: { duration: 0.24, ease: [0.16, 1, 0.3, 1] } }}
      aria-label="Whiteboard Toolbar"
      className={`fixed z-40 max-w-[96vw] max-h-[90vh] overflow-visible transition-opacity duration-200 ${asidePositionClass} ${
        isDrawingActive ? 'opacity-15 pointer-events-none' : 'opacity-100'
      }`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isMinimized ? (
          <motion.button
            key="toolbar-minimized"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.18 }}
            type="button"
            onClick={toggleMinimized}
            className="flex items-center gap-2 px-3 py-2 rounded-2xl tt-wb-glass text-[#0F172A] dark:text-[#F8FAFC] hover:border-blue-500/50 active:scale-95 cursor-pointer select-none"
            title={`Expand Toolbar (M) · Active: ${activeTool.replace('_', ' ')}`}
            aria-label="Expand Toolbar"
          >
            <span className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              {getActiveToolIcon(activeTool)}
            </span>
            <span className="text-xs font-semibold capitalize hidden sm:inline">
              {activeTool.replace('_', ' ')}
            </span>
            <ChevronUp className={`w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ${dockPosition === 'top' ? 'rotate-180' : ''}`} />
          </motion.button>
        ) : (
          <motion.div
            key="toolbar-expanded"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`flex ${
              isVertical ? 'flex-col py-2 px-1.5' : 'flex-row px-2 sm:px-2.5 py-1.5'
            } items-center gap-1 rounded-2xl tt-wb-glass text-[#0F172A] dark:text-[#F8FAFC] relative`}
          >
            {/* Select & Pan */}
            <button
              type="button"
              onClick={() => {
                onSelectTool('select');
                closeAllPopovers();
              }}
              className={toolBtnClass(activeTool === 'select')}
              title="Select (V)"
              aria-label="Select"
            >
              {activeTool === 'select' && renderToolSlidePill()}
              <MousePointer className="w-4 h-4 relative z-10" />
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectTool('hand');
                closeAllPopovers();
              }}
              className={toolBtnClass(activeTool === 'hand')}
              title="Hand / Pan (H)"
              aria-label="Pan"
            >
              {activeTool === 'hand' && renderToolSlidePill()}
              <Hand className="w-4 h-4 relative z-10" />
            </button>

            <div className={dividerClass} />

            {/* Prominent One-Click Pen Pill + Quick Color/Thickness Popover (Goodnotes-inspired) */}
            <div className="relative" ref={penMenuRef}>
              <div className={`flex items-center ${isVertical ? 'flex-col gap-0.5' : 'gap-0.5'}`}>
                <button
                  type="button"
                  onClick={() => {
                    if (isPenActive) {
                      setPenPopoverOpen((p) => !p);
                    } else {
                      onSelectTool('pen');
                      setPenPopoverOpen(false);
                    }
                    setShapesMenuOpen(false);
                    setMoreMenuOpen(false);
                    setEraserPopoverOpen(false);
                  }}
                  className={`relative min-h-[38px] ${
                    isVertical ? 'px-2 py-2.5 flex-col gap-1' : 'px-3 py-2 gap-2'
                  } rounded-xl transition-colors duration-150 cursor-pointer flex items-center justify-center font-semibold text-xs active:scale-95 ${
                    isPenActive
                      ? 'text-white'
                      : 'bg-blue-50/80 dark:bg-blue-950/45 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/50 hover:bg-blue-100/85 dark:hover:bg-blue-900/50'
                  }`}
                  title={isPenActive ? 'Click for quick pen colors & thickness' : 'Pen Tool (P) — One-click draw'}
                  aria-label="Pen"
                >
                  {isPenActive && renderToolSlidePill('bg-blue-600 shadow-md shadow-blue-600/35 ring-2 ring-blue-500/25')}
                  <span className="relative z-10 flex items-center justify-center">
                    {activeTool === 'pencil' ? <Pencil className="w-4 h-4" /> : <PenTool className="w-4 h-4" />}
                  </span>
                  {!isVertical && <span className="hidden sm:inline relative z-10">Pen</span>}
                  <span
                    className={`relative z-10 w-2.5 h-2.5 rounded-full shrink-0 border ${
                      isPenActive ? 'border-white/85' : 'border-slate-400/50'
                    }`}
                    style={{ backgroundColor: currentStrokeColor }}
                  />
                  {!isVertical && (
                    <span className={`hidden md:inline relative z-10 text-[11px] font-mono tabular-nums ${isPenActive ? 'text-white/90' : 'text-slate-500 dark:text-slate-400'}`}>
                      {currentStrokeWidth}px
                    </span>
                  )}
                </button>
              </div>

              {penPopoverOpen && (
                <div
                  className={`absolute ${popoverPositionClass} w-72 p-3.5 rounded-2xl tt-glass-surface z-50 space-y-3 animate-popover text-[#0F172A] dark:text-[#F8FAFC]`}
                >
                  {/* One-Click Favorite Pen Presets */}
                  {onChangeStrokeColor && onChangeStrokeWidth && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Quick Presets
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {FAVORITE_PEN_PRESETS.map((preset) => {
                          const matched =
                            currentStrokeColor.toLowerCase() === preset.color &&
                            currentStrokeWidth === preset.width;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => {
                                onSelectTool('pen');
                                onChangeStrokeColor(preset.color);
                                onChangeStrokeWidth(preset.width);
                                onChangePenStyle?.(preset.style);
                              }}
                              className={`flex flex-col items-center gap-1 py-2 px-1.5 rounded-xl border text-[11px] font-medium transition cursor-pointer ${
                                matched
                                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                                  : 'border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-100 dark:hover:bg-[#171E2E] text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              <span
                                className="rounded-full border border-white/60 dark:border-slate-600"
                                style={{
                                  backgroundColor: preset.color,
                                  width: '18px',
                                  height: `${Math.max(4, preset.width + 2)}px`,
                                }}
                              />
                              <span className="leading-none whitespace-nowrap">{preset.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Pen Style */}
                  {onChangePenStyle && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Pen Style
                      </span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {PEN_STYLES.map((ps) => {
                          const selected = currentPenStyle === ps.id;
                          return (
                            <button
                              key={ps.id}
                              type="button"
                              onClick={() => {
                                onChangePenStyle(ps.id);
                                onSelectTool(ps.id === 'pencil' ? 'pencil' : 'pen');
                              }}
                              className={`relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                                selected
                                  ? 'text-white border-transparent'
                                  : 'border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-100 dark:hover:bg-[#171E2E] text-slate-700 dark:text-slate-200'
                              }`}
                            >
                              {selected && (
                                <motion.span
                                  layoutId="wb-pen-style-slide"
                                  transition={slideSpring}
                                  className="absolute inset-0 rounded-xl bg-blue-600 shadow-sm"
                                />
                              )}
                              <span className="relative z-10 flex items-center">{ps.icon}</span>
                              <span className="relative z-10">{ps.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quick Ink Favorites */}
                  {onChangeStrokeColor && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Quick Colors
                        </span>
                        <label
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 cursor-pointer hover:underline"
                          title="Add custom favorite color"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add</span>
                          <input
                            type="color"
                            value={currentStrokeColor.startsWith('#') ? currentStrokeColor : '#2563eb'}
                            onChange={(e) => {
                              onChangeStrokeColor(e.target.value);
                              addFavoriteColor(e.target.value);
                            }}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {favoriteColors.map((col) => {
                          const selected = currentStrokeColor.toLowerCase() === col.toLowerCase();
                          return (
                            <button
                              key={col}
                              type="button"
                              onClick={() => onChangeStrokeColor(col)}
                              className={`w-6 h-6 rounded-full border transition cursor-pointer flex items-center justify-center ${
                                selected
                                  ? 'ring-2 ring-blue-500 ring-offset-1 ring-offset-white dark:ring-offset-[#101522] scale-110 border-white'
                                  : 'border-black/15 dark:border-white/20 hover:scale-105'
                              }`}
                              style={{ backgroundColor: col }}
                              title={col}
                            >
                              {selected && (
                                <Check
                                  className={`w-3 h-3 ${
                                    ['#ffffff', '#fef08a', '#f59e0b'].includes(col.toLowerCase())
                                      ? 'text-slate-900'
                                      : 'text-white'
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {/* Recent Colors */}
                      {recentColors.length > 0 && (
                        <div className="pt-1.5 space-y-1">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                            Recent
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {recentColors.slice(0, 6).map((col) => (
                              <button
                                key={`rec_${col}`}
                                type="button"
                                onClick={() => onChangeStrokeColor(col)}
                                className={`w-5 h-5 rounded-full border transition cursor-pointer ${
                                  currentStrokeColor.toLowerCase() === col.toLowerCase()
                                    ? 'ring-2 ring-blue-500 scale-110 border-white'
                                    : 'border-black/15 dark:border-white/25 hover:scale-110'
                                }`}
                                style={{ backgroundColor: col }}
                                title={`Recent: ${col}`}
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Smart Auto Ink Toggle & Reset */}
                      {(onToggleAutoInk || onResetAutoInk) && (
                        <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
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
                              className="w-full py-1 px-2 rounded-lg text-[10px] font-semibold border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
                            >
                              Reset{activeSurfaceLabel ? ` (${activeSurfaceLabel})` : ''} to Automatic
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Quick Thickness */}
                  {onChangeStrokeWidth && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Thickness
                        </span>
                        <span className="text-[11px] font-mono font-bold text-blue-600 dark:text-blue-400 tabular-nums">
                          {currentStrokeWidth}px
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {QUICK_THICKNESSES.map((t) => (
                          <button
                            key={t.value}
                            type="button"
                            onClick={() => onChangeStrokeWidth(t.value)}
                            className={`h-8 rounded-lg border flex flex-col items-center justify-center transition cursor-pointer ${
                              currentStrokeWidth === t.value
                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60'
                                : 'border-slate-200 dark:border-[#1F2A3E] hover:bg-slate-100 dark:hover:bg-[#171E2E]'
                            }`}
                            title={`${t.label} (${t.value}px)`}
                          >
                            <span
                              className="rounded-full"
                              style={{
                                width: `${Math.min(18, t.value + 4)}px`,
                                height: `${Math.min(12, Math.max(2, t.value * 0.8))}px`,
                                backgroundColor: currentStrokeColor,
                              }}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Ink Assistants */}
                  {(onToggleBeautify || onToggleSmartShape) && (
                    <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200/80 dark:border-[#1F2A3E]">
                      {onToggleBeautify && (
                        <button
                          type="button"
                          onClick={onToggleBeautify}
                          className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                            isBeautifyEnabled
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-slate-200 dark:border-[#1F2A3E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#171E2E]'
                          }`}
                        >
                          Beautify Ink
                        </button>
                      )}
                      {onToggleSmartShape && (
                        <button
                          type="button"
                          onClick={onToggleSmartShape}
                          className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                            isSmartShapeEnabled
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'border-slate-200 dark:border-[#1F2A3E] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#171E2E]'
                          }`}
                        >
                          Smart Shapes
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Highlighter */}
            <button
              type="button"
              onClick={() => {
                onSelectTool('highlighter');
                closeAllPopovers();
              }}
              className={toolBtnClass(activeTool === 'highlighter', 'text-slate-950')}
              title="Highlighter"
              aria-label="Highlighter"
            >
              {activeTool === 'highlighter' && renderToolSlidePill('bg-amber-400 shadow-md shadow-amber-400/30')}
              <Highlighter className="w-4 h-4 relative z-10" />
            </button>

            {/* Eraser with quick size/mode popover */}
            <div className="relative" ref={eraserMenuRef}>
              <button
                type="button"
                onClick={() => {
                  if (activeTool === 'eraser') {
                    setEraserPopoverOpen((p) => !p);
                  } else {
                    onSelectTool('eraser');
                    setEraserPopoverOpen(false);
                  }
                  setShapesMenuOpen(false);
                  setMoreMenuOpen(false);
                  setPenPopoverOpen(false);
                }}
                className={toolBtnClass(activeTool === 'eraser')}
                title={activeTool === 'eraser' ? 'Click for eraser mode & size' : 'Eraser (E) — Protects images & PDFs'}
                aria-label="Eraser"
              >
                {activeTool === 'eraser' && renderToolSlidePill('bg-rose-600 shadow-md shadow-rose-600/30')}
                <Eraser className="w-4 h-4 relative z-10" />
              </button>

              {eraserPopoverOpen && (
                <div
                  className={`absolute ${popoverPositionClass} w-56 p-3 rounded-2xl tt-glass-surface z-50 space-y-2.5 animate-popover text-[#0F172A] dark:text-[#F8FAFC]`}
                >
                  {onChangeEraserMode && (
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => onChangeEraserMode('precision')}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          eraserMode === 'precision'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'border-slate-200 dark:border-[#1F2A3E] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Precision
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeEraserMode('stroke')}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          eraserMode === 'stroke'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'border-slate-200 dark:border-[#1F2A3E] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Stroke
                      </button>
                    </div>
                  )}
                  {onChangeEraserSize && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <span>Size</span>
                        <span className="font-mono text-rose-500 tabular-nums">{eraserSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={8}
                        max={72}
                        step={2}
                        value={eraserSize}
                        onChange={(e) => onChangeEraserSize(parseInt(e.target.value, 10))}
                        className="w-full accent-rose-600 cursor-pointer"
                      />
                    </div>
                  )}
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 leading-snug">
                    Erases ink only — images &amp; PDFs stay protected.
                  </p>
                </div>
              )}
            </div>

            <div className={dividerClass} />

            {/* Shapes Dropdown */}
            <div className="relative" ref={shapesMenuRef}>
              <button
                type="button"
                onClick={() => {
                  if (isShapeTool) {
                    setShapesMenuOpen((p) => !p);
                  } else {
                    onSelectTool('rectangle');
                    setShapesMenuOpen(true);
                  }
                  setMoreMenuOpen(false);
                  setPenPopoverOpen(false);
                  setEraserPopoverOpen(false);
                }}
                className={toolBtnClass(isShapeTool)}
                title="Shapes (R)"
                aria-label="Shapes"
              >
                {isShapeTool && renderToolSlidePill()}
                <span className="relative z-10 flex items-center justify-center">
                  {isShapeTool ? getActiveToolIcon(activeTool) : <Square className="w-4 h-4" />}
                </span>
              </button>

              {shapesMenuOpen && (
                <div
                  className={`absolute ${popoverPositionClass} p-2 rounded-2xl tt-glass-surface grid grid-cols-5 gap-1.5 w-[236px] z-50 text-[#0F172A] dark:text-[#F8FAFC] animate-popover`}
                >
                  {SHAPE_TOOLS.map((shape) => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => {
                        onSelectTool(shape.id);
                        setShapesMenuOpen(false);
                      }}
                      className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                        activeTool === shape.id
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                      title={shape.label}
                    >
                      {shape.icon}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Core Creation Tools */}
            <button
              type="button"
              onClick={() => {
                onSelectTool('text');
                closeAllPopovers();
              }}
              className={toolBtnClass(activeTool === 'text')}
              title="Text (T)"
              aria-label="Text"
            >
              {activeTool === 'text' && renderToolSlidePill()}
              <Type className="w-4 h-4 relative z-10" />
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectTool('sticky');
                closeAllPopovers();
              }}
              className={toolBtnClass(activeTool === 'sticky')}
              title="Sticky Note (S)"
              aria-label="Sticky Note"
            >
              {activeTool === 'sticky' && renderToolSlidePill()}
              <StickyNote className="w-4 h-4 relative z-10" />
            </button>

            <button
              type="button"
              onClick={() => {
                closeAllPopovers();
                onUploadImageClick();
              }}
              className={toolBtnClass(activeTool === 'image')}
              title="Insert Image or PDF (I)"
              aria-label="Insert Image or PDF"
            >
              {activeTool === 'image' && renderToolSlidePill()}
              <ImageIcon className="w-4 h-4 relative z-10" />
            </button>

            {/* More Tools Menu (Secondary Tools + Dock Position) */}
            <div className="relative" ref={moreMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen((p) => !p);
                  setShapesMenuOpen(false);
                  setPenPopoverOpen(false);
                  setEraserPopoverOpen(false);
                }}
                className={toolBtnClass(moreMenuOpen || isSecondaryTool)}
                title="More Tools & Toolbar Position"
                aria-label="More Tools"
              >
                {(moreMenuOpen || isSecondaryTool) && renderToolSlidePill()}
                <span className="relative z-10 flex items-center justify-center">
                  {isSecondaryTool ? getActiveToolIcon(activeTool) : <MoreHorizontal className="w-4 h-4" />}
                </span>
              </button>

              {moreMenuOpen && (
                <div
                  className={`absolute ${popoverRightClass} w-56 p-2 rounded-2xl tt-glass-surface z-50 text-[#0F172A] dark:text-[#F8FAFC] space-y-1 animate-popover`}
                >
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Additional Tools
                  </div>
                  {SECONDARY_TOOLS.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        onSelectTool(tool.id);
                        setMoreMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                        activeTool === tool.id
                          ? 'bg-blue-600 text-white'
                          : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-[#0F172A] dark:text-[#F8FAFC]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {tool.icon}
                        {tool.label}
                      </span>
                      {tool.shortcut && (
                        <kbd
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                            activeTool === tool.id
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 dark:bg-[#171E2E] text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {tool.shortcut}
                        </kbd>
                      )}
                    </button>
                  ))}

                  <div className="border-t border-slate-200/80 dark:border-[#1F2A3E] my-1.5 pt-1.5">
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Dock Position
                    </div>
                    <div className="grid grid-cols-3 gap-1 px-1">
                      <button
                        type="button"
                        onClick={() => changeDockPosition('bottom')}
                        className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition ${
                          dockPosition === 'bottom'
                            ? 'bg-blue-600 text-white'
                            : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                        title="Dock Bottom"
                      >
                        <PanelBottom className="w-3.5 h-3.5" />
                        Bottom
                      </button>
                      <button
                        type="button"
                        onClick={() => changeDockPosition('top')}
                        className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition ${
                          dockPosition === 'top'
                            ? 'bg-blue-600 text-white'
                            : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                        title="Dock Top"
                      >
                        <PanelTop className="w-3.5 h-3.5" />
                        Top
                      </button>
                      <button
                        type="button"
                        onClick={() => changeDockPosition('left')}
                        className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer transition ${
                          dockPosition === 'left'
                            ? 'bg-blue-600 text-white'
                            : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                        title="Dock Left"
                      >
                        <PanelLeft className="w-3.5 h-3.5" />
                        Left
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className={dividerClass} />

            {/* Undo / Redo */}
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="tt-glyph-host min-w-[36px] min-h-[38px] p-2 rounded-xl hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-30 text-slate-600 dark:text-slate-300 transition cursor-pointer flex items-center justify-center active:scale-95"
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
            >
              <AnimatedActionGlyph name="undo" size={16} />
            </button>

            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              className="tt-glyph-host min-w-[36px] min-h-[38px] p-2 rounded-xl hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-30 text-slate-600 dark:text-slate-300 transition cursor-pointer flex items-center justify-center active:scale-95"
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo"
            >
              <AnimatedActionGlyph name="redo" size={16} />
            </button>

            {/* Minimize */}
            <button
              type="button"
              onClick={toggleMinimized}
              className="min-w-[32px] min-h-[38px] p-1.5 rounded-xl hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] text-slate-500 dark:text-slate-400 transition cursor-pointer flex items-center justify-center"
              title="Minimize Toolbar (M)"
              aria-label="Minimize Toolbar"
            >
              <ChevronDown className={`w-4 h-4 ${dockPosition === 'top' ? 'rotate-180' : ''}`} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.aside>
  );
};
