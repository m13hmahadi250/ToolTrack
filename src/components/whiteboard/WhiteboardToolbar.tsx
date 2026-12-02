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
  Feather,
  Wand2,
  Shapes,
} from 'lucide-react';
import {
  WhiteboardTool,
  PenStyle,
  SmoothingMode,
  PenCursorChoice,
} from '../../types/whiteboard';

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
  // Eraser properties
  eraserSize?: number;
  onChangeEraserSize?: (size: number) => void;
  eraserMode?: 'precision' | 'stroke';
  onChangeEraserMode?: (mode: 'precision' | 'stroke') => void;
  isDrawingActive?: boolean;
}

export const WhiteboardToolbar: React.FC<WhiteboardToolbarProps> = ({
  activeTool,
  onSelectTool,
  onUploadImageClick,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isPresentationMode = false,
  currentStrokeWidth = 3,
  onChangeStrokeWidth,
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
  eraserSize = 24,
  onChangeEraserSize,
  eraserMode = 'precision',
  onChangeEraserMode,
  isDrawingActive = false,
}) => {
  const [shapesMenuOpen, setShapesMenuOpen] = useState(false);
  const [drawMenuOpen, setDrawMenuOpen] = useState(false);
  const [eraserMenuOpen, setEraserMenuOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tooltrack_whiteboard_toolbar_minimized') === 'true';
    } catch {
      return false;
    }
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

  const shapesMenuRef = useRef<HTMLDivElement>(null);
  const drawMenuRef = useRef<HTMLDivElement>(null);
  const eraserMenuRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click reliably
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (shapesMenuRef.current && !shapesMenuRef.current.contains(target)) {
        setShapesMenuOpen(false);
      }
      if (drawMenuRef.current && !drawMenuRef.current.contains(target)) {
        setDrawMenuOpen(false);
      }
      if (eraserMenuRef.current && !eraserMenuRef.current.contains(target)) {
        setEraserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  // Keyboard shortcut: 'M' or 'm' toggles toolbar minimize/expand
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) {
          return;
        }
        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          setIsMinimized((p) => {
            const next = !p;
            try {
              localStorage.setItem('tooltrack_whiteboard_toolbar_minimized', String(next));
            } catch {}
            return next;
          });
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isShapeTool = [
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
  ].includes(activeTool);

  const isFreehandTool = ['pencil', 'pen', 'highlighter'].includes(activeTool);

  // In presentation mode, only show laser, pen, eraser, hand and select
  if (isPresentationMode) {
    return (
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-900/90 dark:bg-slate-900/95 backdrop-blur-md border border-slate-700/80 shadow-2xl text-white">
        <button
          onClick={() => onSelectTool('laser')}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTool === 'laser'
              ? 'bg-red-500/20 text-red-400 border border-red-500/40 shadow-inner'
              : 'hover:bg-slate-800 text-slate-300'
          }`}
          title="Laser Pointer"
        >
          <Flame className="w-4 h-4 text-red-400 animate-pulse" />
          <span>Laser</span>
        </button>

        <button
          onClick={() => onSelectTool('pen')}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTool === 'pen'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-800 text-slate-300'
          }`}
          title="Annotate Pen"
        >
          <PenTool className="w-4 h-4" />
          <span>Pen</span>
        </button>

        <button
          onClick={() => onSelectTool('eraser')}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTool === 'eraser'
              ? 'bg-rose-600 text-white shadow-md'
              : 'hover:bg-slate-800 text-slate-300'
          }`}
          title="Eraser (E)"
        >
          <Eraser className="w-4 h-4" />
          <span>Eraser</span>
        </button>

        <button
          onClick={() => onSelectTool('select')}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'select' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-300'
          }`}
          title="Select (V)"
        >
          <MousePointer className="w-4 h-4" />
        </button>

        <button
          onClick={() => onSelectTool('hand')}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'hand' ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-300'
          }`}
          title="Pan (H)"
        >
          <Hand className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-700 mx-1" />

        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-2 rounded-xl hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent text-slate-300 cursor-pointer"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="p-2 rounded-xl hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent text-slate-300 cursor-pointer"
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <motion.aside
      layout
      transition={{
        layout: { duration: 0.28, ease: [0.16, 1, 0.3, 1] },
      }}
      aria-label="Whiteboard Toolbar"
      className={`fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[98vw] overflow-visible transition-opacity duration-200 ${
        isDrawingActive
          ? 'opacity-0 translate-y-6 pointer-events-none'
          : 'opacity-100 translate-y-0'
      }`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isMinimized ? (
          <motion.button
            key="toolbar-minimized"
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            type="button"
            onClick={toggleMinimized}
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800/90 shadow-lg text-slate-700 dark:text-slate-200 hover:border-indigo-500/70 hover:shadow-indigo-500/10 active:scale-95 cursor-pointer group select-none"
            title={`Expand Toolbar (M) • Active: ${activeTool.replace('_', ' ')}`}
            aria-label="Expand Toolbar"
          >
            <span className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs [&>svg]:w-3 [&>svg]:h-3">
              {getActiveToolIcon(activeTool)}
            </span>
            <ChevronUp className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition-transform group-hover:-translate-y-0.5 mr-0.5" />
          </motion.button>
        ) : (
          <motion.div
            key="toolbar-expanded"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/90 dark:border-slate-800/90 shadow-2xl text-slate-800 dark:text-slate-100 relative"
          >
        {/* 1. Selection & Pan */}
        <button
          onClick={() => onSelectTool('select')}
          className={`p-2 rounded-xl transition cursor-pointer relative group ${
            activeTool === 'select'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Select (V)"
        >
          <MousePointer className="w-4 h-4" />
          <span className="sr-only">Select</span>
        </button>

        <button
          onClick={() => onSelectTool('lasso')}
          className={`p-2 rounded-xl transition cursor-pointer relative group ${
            activeTool === 'lasso'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Lasso Selection (Q) – Freehand loop select"
        >
          <LassoSelect className="w-4 h-4" />
          <span className="sr-only">Lasso</span>
        </button>

        <button
          onClick={() => onSelectTool('hand')}
          className={`p-2 rounded-xl transition cursor-pointer relative group ${
            activeTool === 'hand'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Hand / Pan (H)"
        >
          <Hand className="w-4 h-4" />
          <span className="sr-only">Hand</span>
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* 2. Freehand / Draw Tool (Single authoritative settings panel is on the left) */}
        <button
          type="button"
          onClick={() => {
            if (!isFreehandTool) {
              onSelectTool('pen');
            }
            setDrawMenuOpen(false);
            setEraserMenuOpen(false);
            setShapesMenuOpen(false);
          }}
          className={`p-2 rounded-xl transition cursor-pointer ${
            isFreehandTool
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Pen & Ink Drawing Tools (P)"
        >
          {activeTool === 'pencil' && <Pencil className="w-4 h-4" />}
          {activeTool === 'pen' && <PenTool className="w-4 h-4" />}
          {activeTool === 'highlighter' && <Highlighter className="w-4 h-4" />}
          {!isFreehandTool && <PenTool className="w-4 h-4" />}
          <span className="sr-only">Pen</span>
        </button>

        {/* 2.5 Dedicated Eraser Tool */}
        <button
          type="button"
          onClick={() => {
            onSelectTool('eraser');
            setDrawMenuOpen(false);
            setEraserMenuOpen(false);
            setShapesMenuOpen(false);
          }}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'eraser'
              ? 'bg-rose-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Eraser (E) – Erase ink & annotations (Images & PDFs protected)"
        >
          <Eraser className="w-4 h-4" />
          <span className="sr-only">Eraser</span>
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* 3. Shapes & Connectors Dropdown */}
        <div className="relative" ref={shapesMenuRef}>
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => {
                if (isShapeTool) {
                  setShapesMenuOpen((p) => !p);
                } else {
                  onSelectTool('rectangle');
                  setShapesMenuOpen(true);
                }
                setDrawMenuOpen(false);
              }}
              className={`p-2 rounded-l-xl transition cursor-pointer ${
                isShapeTool
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
              title="Geometric Shapes (R)"
            >
              {activeTool === 'rectangle' && <Square className="w-4 h-4" />}
              {activeTool === 'rounded_rectangle' && <Sparkles className="w-4 h-4" />}
              {activeTool === 'circle' && <Circle className="w-4 h-4" />}
              {activeTool === 'diamond' && <Diamond className="w-4 h-4" />}
              {activeTool === 'triangle' && <Triangle className="w-4 h-4" />}
              {activeTool === 'polygon' && <Hexagon className="w-4 h-4" />}
              {activeTool === 'star' && <Star className="w-4 h-4" />}
              {activeTool === 'line' && <Minus className="w-4 h-4" />}
              {activeTool === 'arrow' && <ArrowRight className="w-4 h-4" />}
              {activeTool === 'double_arrow' && <MoveHorizontal className="w-4 h-4" />}
              {!isShapeTool && <Square className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShapesMenuOpen((p) => !p);
                setDrawMenuOpen(false);
              }}
              className={`p-1.5 px-1 rounded-r-xl transition cursor-pointer flex items-center justify-center ${
                isShapeTool
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700 border-l border-indigo-500/40'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
              } ${shapesMenuOpen ? 'ring-2 ring-indigo-500/50' : ''}`}
              title="More Shapes"
            >
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-150 ${shapesMenuOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* Shapes Submenu */}
          {shapesMenuOpen && (
            <div className="absolute bottom-full mb-3 left-0 p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl grid grid-cols-5 gap-1.5 w-[235px] z-50 text-slate-800 dark:text-slate-100 animate-popover">
              <button
                type="button"
                onClick={() => {
                  onSelectTool('rectangle');
                  setShapesMenuOpen(false);
                }}
                className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTool === 'rectangle'
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                title="Rectangle (R)"
              >
                <Square className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('circle');
                  setShapesMenuOpen(false);
                }}
                className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTool === 'circle'
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                title="Circle (O)"
              >
                <Circle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('rounded_rectangle');
                  setShapesMenuOpen(false);
                }}
                className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTool === 'rounded_rectangle'
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                title="Rounded Rectangle"
              >
                <Sparkles className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('diamond');
                  setShapesMenuOpen(false);
                }}
                className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTool === 'diamond'
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                title="Diamond"
              >
                <Diamond className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('triangle');
                  setShapesMenuOpen(false);
                }}
                className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTool === 'triangle'
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                title="Triangle"
              >
                <Triangle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('polygon');
                  setShapesMenuOpen(false);
                }}
                className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTool === 'polygon'
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                title="Hexagon"
              >
                <Hexagon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('star');
                  setShapesMenuOpen(false);
                }}
                className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTool === 'star'
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                title="Star"
              >
                <Star className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('line');
                  setShapesMenuOpen(false);
                }}
                className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTool === 'line'
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                title="Straight Line (L)"
              >
                <Minus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('arrow');
                  setShapesMenuOpen(false);
                }}
                className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTool === 'arrow'
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                title="Arrow (A)"
              >
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectTool('double_arrow');
                  setShapesMenuOpen(false);
                }}
                className={`p-2 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTool === 'double_arrow'
                    ? 'bg-indigo-600 text-white'
                    : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
                title="Double Arrow"
              >
                <MoveHorizontal className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* 4. Text Tool */}
        <button
          onClick={() => onSelectTool('text')}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'text'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Text Editor (T)"
        >
          <Type className="w-4 h-4" />
        </button>

        {/* 5. Sticky Note */}
        <button
          onClick={() => onSelectTool('sticky')}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'sticky'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Sticky Note (S)"
        >
          <StickyNote className="w-4 h-4" />
        </button>

        {/* 6. Dynamic Connector */}
        <button
          onClick={() => onSelectTool('connector')}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'connector'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Shape Connector (C)"
        >
          <GitCommit className="w-4 h-4" />
        </button>

        {/* 7. Image & PDF Upload / Paste */}
        <button
          onClick={onUploadImageClick}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'image'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Add / Paste Image or PDF Document (I)"
        >
          <ImageIcon className="w-4 h-4" />
        </button>

        {/* 8. Frame (Presentation Slide Container) */}
        <button
          onClick={() => onSelectTool('frame')}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'frame'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Frame / Section (F)"
        >
          <Maximize className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* 9. Laser Pointer */}
        <button
          onClick={() => onSelectTool('laser')}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'laser'
              ? 'bg-red-500 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Laser Pointer"
        >
          <Flame className="w-4 h-4 text-red-500 group-hover:text-red-400" />
        </button>

        {/* 10. Ruler / Measurement */}
        <button
          onClick={() => onSelectTool('measure')}
          className={`p-2 rounded-xl transition cursor-pointer ${
            activeTool === 'measure'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
          title="Ruler / Measure Distance"
        >
          <Ruler className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* 11. Undo / Redo */}
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent text-slate-700 dark:text-slate-300 transition cursor-pointer"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-4 h-4" />
        </button>

        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent text-slate-700 dark:text-slate-300 transition cursor-pointer"
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-800 mx-0.5" />

        {/* 12. Minimize Toolbar */}
        <button
          type="button"
          onClick={toggleMinimized}
          className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer flex items-center justify-center"
          title="Minimize Toolbar (M)"
        >
          <ChevronDown className="w-4 h-4" />
          <span className="sr-only">Minimize Toolbar (M)</span>
        </button>
      </motion.div>
      )}
    </AnimatePresence>
  </motion.aside>
);
};
