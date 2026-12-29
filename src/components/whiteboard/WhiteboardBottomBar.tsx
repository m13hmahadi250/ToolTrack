import React from 'react';
import { ZoomIn, ZoomOut, Maximize2, ChevronLeft, ChevronRight, Layers, Maximize } from 'lucide-react';
import { FrameItem } from '../../types/whiteboard';

interface WhiteboardBottomBarProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onFitToContent: () => void;
  frames: FrameItem[];
  activeFrameIndex: number;
  onNavigateFrame: (direction: 'prev' | 'next') => void;
  onSelectFrame: (index: number) => void;
  isDrawingActive?: boolean;
  isFocusMode?: boolean;
  onToggleFocusMode?: () => void;
}

export const WhiteboardBottomBar: React.FC<WhiteboardBottomBarProps> = ({
  zoom,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitToContent,
  frames,
  activeFrameIndex,
  onNavigateFrame,
  onSelectFrame,
  isDrawingActive = false,
  isFocusMode = false,
  onToggleFocusMode,
}) => {
  const zoomPct = Math.round(zoom * 100);

  return (
    <aside
      aria-label="Whiteboard Viewport Navigation"
      className={`fixed bottom-3 sm:bottom-5 right-3 sm:right-5 z-30 flex items-center gap-2 transition-all duration-300 ease-out ${
        isDrawingActive
          ? 'opacity-0 translate-y-6 pointer-events-none'
          : 'opacity-100 translate-y-0 pointer-events-auto'
      }`}
    >
      {/* Frames Navigation (if frames exist) */}
      {frames && frames.length > 0 && (
        <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-2xl tt-wb-glass text-xs text-[#0F172A] dark:text-[#F8FAFC]">
          <Layers className="w-3.5 h-3.5 text-violet-500 mr-0.5" />
          <button
            onClick={() => onNavigateFrame('prev')}
            disabled={activeFrameIndex <= 0}
            className="p-1 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
            title="Previous Frame"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <span className="font-semibold text-[11px] px-1 truncate max-w-[100px] tabular-nums">
            {frames[activeFrameIndex]?.title || `Frame ${activeFrameIndex + 1}`} ({activeFrameIndex + 1}/{frames.length})
          </span>

          <button
            onClick={() => onNavigateFrame('next')}
            disabled={activeFrameIndex >= frames.length - 1}
            className="p-1 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
            title="Next Frame"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Zoom Controls */}
      <div className="flex items-center gap-0.5 px-1.5 py-1.5 rounded-2xl tt-wb-glass text-xs text-[#0F172A] dark:text-[#F8FAFC]">
        <button
          onClick={onZoomOut}
          className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition cursor-pointer active:scale-95"
          title="Zoom Out (Ctrl -)"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        <button
          onClick={onResetZoom}
          className="min-w-[48px] px-1.5 py-1 rounded-lg font-mono font-bold text-xs hover:bg-slate-900/5 dark:hover:bg-white/10 transition cursor-pointer tabular-nums"
          title="Reset Zoom to 100%"
        >
          {zoomPct}%
        </button>

        <button
          onClick={onZoomIn}
          className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition cursor-pointer active:scale-95"
          title="Zoom In (Ctrl +)"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-slate-300/70 dark:bg-white/15 mx-1" />

        <button
          onClick={onFitToContent}
          className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition cursor-pointer active:scale-95"
          title="Fit All Content to Screen (Shift + 1)"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        {onToggleFocusMode && (
          <>
            <div className="w-px h-4 bg-slate-300/70 dark:bg-white/15 mx-1" />
            <button
              onClick={onToggleFocusMode}
              className={`p-1.5 rounded-xl transition cursor-pointer active:scale-95 ${
                isFocusMode
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400'
              }`}
              title="Focus Mode — Distraction-free drawing (Shift + F / F11)"
            >
              <Maximize className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </aside>
  );
};
