import React from 'react';
import {
  Copy,
  Trash2,
  Lock,
  Unlock,
  ChevronUp,
  ChevronDown,
  Edit3,
  ClipboardCopy,
  Group,
  Ungroup,
  RotateCw,
  FlipHorizontal,
} from 'lucide-react';
import { WhiteboardElement } from '../../types/whiteboard';
import { WhiteboardRenderer } from '../../lib/whiteboardRenderer';

interface WhiteboardFloatingMenuProps {
  selectedElements: WhiteboardElement[];
  viewport: { x: number; y: number; zoom: number };
  onEdit?: () => void;
  onDuplicate: () => void;
  onCopy: () => void;
  onLockToggle: () => void;
  onLayerChange: (action: 'front' | 'forward' | 'backward' | 'back') => void;
  onGroupToggle: () => void;
  onRotate90?: () => void;
  onFlipH?: () => void;
  onDelete: () => void;
}

export const WhiteboardFloatingMenu: React.FC<WhiteboardFloatingMenuProps> = ({
  selectedElements,
  viewport,
  onEdit,
  onDuplicate,
  onCopy,
  onLockToggle,
  onLayerChange,
  onGroupToggle,
  onRotate90,
  onFlipH,
  onDelete,
}) => {
  if (selectedElements.length === 0) return null;

  const bounds = WhiteboardRenderer.getSelectionBounds(selectedElements);
  if (!bounds) return null;

  const single = selectedElements.length === 1 ? selectedElements[0] : null;
  const isLocked = selectedElements.every((el) => Boolean(el.locked));
  const isTextOrSticky = single?.type === 'text' || single?.type === 'sticky';
  const isImage = single?.type === 'image' && !single?.pdfDocumentId;
  const isMulti = selectedElements.length > 1;
  const isGrouped = selectedElements.some((el) => Boolean(el.groupId));

  // Project world bounding box to screen coordinates
  const screenLeft = viewport.x + bounds.x * viewport.zoom;
  const screenRight = viewport.x + (bounds.x + bounds.width) * viewport.zoom;
  const screenTop = viewport.y + bounds.y * viewport.zoom;
  const screenBottom = viewport.y + (bounds.y + bounds.height) * viewport.zoom;
  const centerX = (screenLeft + screenRight) / 2;

  const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const winH = typeof window !== 'undefined' ? window.innerHeight : 800;

  const estWidth = isImage ? 340 : 300;
  const estHeight = 44;

  // Prefer placing above selection; fall back below if near top header
  let top = screenTop - estHeight - 16;
  if (top < 72) {
    top = screenBottom + 16;
  }
  // Keep inside vertical safe zone above bottom toolbar
  top = Math.max(72, Math.min(top, winH - 130));

  // Keep centered and clamped horizontally inside viewport
  const left = Math.max(estWidth / 2 + 12, Math.min(centerX, winW - estWidth / 2 - 12));

  return (
    <div
      role="toolbar"
      aria-label="Selected object actions"
      style={{
        position: 'fixed',
        top: `${Math.round(top)}px`,
        left: `${Math.round(left)}px`,
        transform: 'translateX(-50%)',
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="z-35 flex items-center gap-0.5 px-1.5 py-1 rounded-2xl tt-wb-glass text-[#0F172A] dark:text-[#F8FAFC] select-none animate-popover"
    >
      {isTextOrSticky && onEdit && (
        <button
          type="button"
          onClick={onEdit}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-slate-900/5 dark:hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
          title="Edit text"
        >
          <Edit3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span className="hidden sm:inline">Edit</span>
        </button>
      )}

      {isImage && onRotate90 && (
        <button
          type="button"
          onClick={onRotate90}
          className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition cursor-pointer"
          title="Rotate 90°"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
      )}

      {isImage && onFlipH && (
        <button
          type="button"
          onClick={onFlipH}
          className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition cursor-pointer"
          title="Flip Horizontal"
        >
          <FlipHorizontal className="w-3.5 h-3.5" />
        </button>
      )}

      <button
        type="button"
        onClick={onDuplicate}
        className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition cursor-pointer"
        title="Duplicate (Ctrl+D)"
      >
        <Copy className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={onCopy}
        className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition cursor-pointer"
        title="Copy (Ctrl+C)"
      >
        <ClipboardCopy className="w-3.5 h-3.5" />
      </button>

      <div className="w-px h-4 bg-slate-300/70 dark:bg-white/15 mx-0.5" />

      <button
        type="button"
        onClick={() => onLayerChange('forward')}
        className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition cursor-pointer"
        title="Bring Forward"
      >
        <ChevronUp className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={() => onLayerChange('backward')}
        className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition cursor-pointer"
        title="Send Backward"
      >
        <ChevronDown className="w-3.5 h-3.5" />
      </button>

      {isMulti && (
        <button
          type="button"
          onClick={onGroupToggle}
          className="p-1.5 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition cursor-pointer"
          title={isGrouped ? 'Ungroup Selection' : 'Group Selection'}
        >
          {isGrouped ? <Ungroup className="w-3.5 h-3.5" /> : <Group className="w-3.5 h-3.5" />}
        </button>
      )}

      <button
        type="button"
        onClick={onLockToggle}
        className={`p-1.5 rounded-xl transition cursor-pointer ${
          isLocked
            ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
            : 'hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
        }`}
        title={isLocked ? 'Unlock Object' : 'Lock Object'}
      >
        {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
      </button>

      <div className="w-px h-4 bg-slate-300/70 dark:bg-white/15 mx-0.5" />

      <button
        type="button"
        onClick={onDelete}
        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/55 hover:bg-rose-100 dark:hover:bg-rose-900/65 text-rose-600 dark:text-rose-400 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
        title="Delete (Delete / Backspace)"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Delete</span>
      </button>
    </div>
  );
};
