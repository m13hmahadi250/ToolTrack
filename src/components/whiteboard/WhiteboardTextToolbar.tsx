import React, { useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Minus,
  Plus,
  Trash2,
  Copy,
  Edit3,
  SlidersHorizontal,
} from 'lucide-react';
import { WhiteboardElement } from '../../types/whiteboard';
import { WhiteboardRenderer } from '../../lib/whiteboardRenderer';

interface WhiteboardTextToolbarProps {
  element: WhiteboardElement;
  viewport: { x: number; y: number; zoom: number };
  isEditing: boolean;
  onUpdate: (updates: Partial<WhiteboardElement>) => void;
  onEdit?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
}

const FONT_OPTIONS = [
  { label: 'Inter', value: '"Inter Variable", "Hind Siliguri", sans-serif' },
  { label: 'Manrope', value: '"Manrope Variable", "Hind Siliguri", sans-serif' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono Variable", "JetBrains Mono", monospace' },
  { label: 'Hind Siliguri', value: '"Hind Siliguri", "Inter Variable", sans-serif' },
];

const QUICK_COLORS = [
  '#000000',
  '#FFFFFF',
  '#2563EB',
  '#EF4444',
  '#10B981',
  '#F59E0B',
];

const LINE_HEIGHT_OPTIONS = [1.15, 1.35, 1.5, 1.8];

export const WhiteboardTextToolbar: React.FC<WhiteboardTextToolbarProps> = ({
  element,
  viewport,
  isEditing,
  onUpdate,
  onEdit,
  onDuplicate,
  onDelete,
}) => {
  const [showSpacingMenu, setShowSpacingMenu] = useState(false);

  const bounds = WhiteboardRenderer.getSelectionBounds([element]);
  if (!bounds) return null;

  const fontSize = element.fontSize || 20;
  const lineHeight = element.lineHeight || 1.35;
  const opacity = element.opacity ?? 1;
  const currentFont =
    FONT_OPTIONS.find((f) => element.fontFamily?.includes(f.label))?.value ||
    FONT_OPTIONS[0].value;

  const screenLeft = viewport.x + bounds.x * viewport.zoom;
  const screenRight = viewport.x + (bounds.x + bounds.width) * viewport.zoom;
  const screenTop = viewport.y + bounds.y * viewport.zoom;
  const screenBottom = viewport.y + (bounds.y + bounds.height) * viewport.zoom;
  const centerX = (screenLeft + screenRight) / 2;

  const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const winH = typeof window !== 'undefined' ? window.innerHeight : 800;

  const estWidth = Math.min(winW - 24, 580);
  const estHeight = 46;

  let top = screenTop - estHeight - 16;
  if (top < 72) {
    top = screenBottom + 18;
  }
  top = Math.max(72, Math.min(top, winH - 134));

  const left = Math.max(estWidth / 2 + 12, Math.min(centerX, winW - estWidth / 2 - 12));

  const keepFocus = (e: React.MouseEvent | React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  return (
    <div
      data-wb-text-toolbar="true"
      role="toolbar"
      aria-label="Text formatting toolbar"
      style={{
        position: 'fixed',
        top: `${Math.round(top)}px`,
        left: `${Math.round(left)}px`,
        transform: 'translateX(-50%)',
      }}
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      className="z-50 flex flex-wrap items-center justify-center gap-1 px-2 py-1.5 rounded-2xl tt-wb-glass text-[#0F172A] dark:text-[#F8FAFC] select-none animate-popover max-w-[calc(100vw-24px)]"
    >
      {/* Font Family */}
      <select
        value={currentFont}
        onChange={(e) => onUpdate({ fontFamily: e.target.value })}
        onKeyDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="h-7 px-2 rounded-lg text-[11px] font-semibold bg-slate-100/90 dark:bg-white/[0.08] border border-slate-200/80 dark:border-white/15 text-[#0F172A] dark:text-[#F8FAFC] outline-none cursor-pointer"
        title="Font family"
      >
        {FONT_OPTIONS.map((f) => (
          <option key={f.label} value={f.value} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
            {f.label}
          </option>
        ))}
      </select>

      <div className="w-px h-4 bg-slate-300/70 dark:bg-white/15 mx-0.5" />

      {/* Font Size */}
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => onUpdate({ fontSize: Math.max(10, fontSize - 2) })}
          className="w-6 h-7 rounded-lg flex items-center justify-center hover:bg-slate-900/[0.07] dark:hover:bg-white/10 transition cursor-pointer"
          title="Decrease font size"
        >
          <Minus className="w-3 h-3" />
        </button>
        <span className="w-7 text-center text-[11px] font-mono font-semibold tabular-nums">
          {fontSize}
        </span>
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => onUpdate({ fontSize: Math.min(120, fontSize + 2) })}
          className="w-6 h-7 rounded-lg flex items-center justify-center hover:bg-slate-900/[0.07] dark:hover:bg-white/10 transition cursor-pointer"
          title="Increase font size"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>

      <div className="w-px h-4 bg-slate-300/70 dark:bg-white/15 mx-0.5" />

      {/* Bold / Italic / Underline */}
      <button
        type="button"
        onMouseDown={keepFocus}
        onClick={() => onUpdate({ bold: !element.bold })}
        className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
          element.bold
            ? 'bg-blue-600 text-white shadow-sm'
            : 'hover:bg-slate-900/[0.07] dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
        }`}
        title="Bold"
      >
        <Bold className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onMouseDown={keepFocus}
        onClick={() => onUpdate({ italic: !element.italic })}
        className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
          element.italic
            ? 'bg-blue-600 text-white shadow-sm'
            : 'hover:bg-slate-900/[0.07] dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
        }`}
        title="Italic"
      >
        <Italic className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onMouseDown={keepFocus}
        onClick={() => onUpdate({ underline: !element.underline })}
        className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
          element.underline
            ? 'bg-blue-600 text-white shadow-sm'
            : 'hover:bg-slate-900/[0.07] dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
        }`}
        title="Underline"
      >
        <Underline className="w-3.5 h-3.5" />
      </button>

      <div className="w-px h-4 bg-slate-300/70 dark:bg-white/15 mx-0.5" />

      {/* Alignment */}
      {(['left', 'center', 'right'] as const).map((align) => {
        const active = (element.textAlign || 'left') === align;
        const Icon = align === 'left' ? AlignLeft : align === 'center' ? AlignCenter : AlignRight;
        return (
          <button
            key={align}
            type="button"
            onMouseDown={keepFocus}
            onClick={() => onUpdate({ textAlign: align })}
            className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
              active
                ? 'bg-blue-600 text-white shadow-sm'
                : 'hover:bg-slate-900/[0.07] dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
            }`}
            title={`Align ${align}`}
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        );
      })}

      <div className="w-px h-4 bg-slate-300/70 dark:bg-white/15 mx-0.5" />

      {/* Quick Text Colors + Custom Picker */}
      <div className="flex items-center gap-1">
        {QUICK_COLORS.map((hex) => {
          const active = element.strokeColor.toLowerCase() === hex.toLowerCase();
          return (
            <button
              key={hex}
              type="button"
              onMouseDown={keepFocus}
              onClick={() => onUpdate({ strokeColor: hex })}
              className={`w-4.5 h-4.5 rounded-full border transition cursor-pointer ${
                active
                  ? 'ring-2 ring-blue-500 scale-110 border-white'
                  : 'border-black/20 dark:border-white/25 hover:scale-110'
              }`}
              style={{ backgroundColor: hex }}
              title={`Text color ${hex}`}
            />
          );
        })}
        <label
          onPointerDown={(e) => e.stopPropagation()}
          className="relative w-5 h-5 rounded-full overflow-hidden border border-slate-300 dark:border-white/25 cursor-pointer flex items-center justify-center"
          style={{ background: 'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ef4444)' }}
          title="Custom text color"
        >
          <input
            type="color"
            value={element.strokeColor.startsWith('#') ? element.strokeColor : '#000000'}
            onChange={(e) => onUpdate({ strokeColor: e.target.value })}
            className="opacity-0 absolute inset-0 cursor-pointer"
          />
        </label>
      </div>

      {/* Line Spacing & Opacity Popover */}
      <div className="relative">
        <button
          type="button"
          onMouseDown={keepFocus}
          onClick={() => setShowSpacingMenu((prev) => !prev)}
          className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
            showSpacingMenu
              ? 'bg-blue-600 text-white'
              : 'hover:bg-slate-900/[0.07] dark:hover:bg-white/10 text-slate-700 dark:text-slate-200'
          }`}
          title="Line spacing & opacity"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
        </button>

        {showSpacingMenu && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute top-full right-0 mt-2 w-48 p-3 rounded-2xl tt-glass-surface space-y-2.5 z-50 animate-popover"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>Line spacing</span>
                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">{lineHeight}x</span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {LINE_HEIGHT_OPTIONS.map((lh) => (
                  <button
                    key={lh}
                    type="button"
                    onMouseDown={keepFocus}
                    onClick={() => onUpdate({ lineHeight: lh })}
                    className={`py-1 rounded-lg text-[10px] font-mono font-semibold border transition cursor-pointer ${
                      Math.abs(lineHeight - lh) < 0.05
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    {lh}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>Opacity</span>
                <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                  {Math.round(opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(e) => onUpdate({ opacity: parseFloat(e.target.value) })}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>

      {/* Quick Actions when selected (not actively editing) */}
      {!isEditing && (
        <>
          <div className="w-px h-4 bg-slate-300/70 dark:bg-white/15 mx-0.5" />
          {onEdit && (
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={onEdit}
              className="px-2 h-7 rounded-lg flex items-center gap-1 text-[11px] font-semibold hover:bg-slate-900/[0.07] dark:hover:bg-white/10 transition cursor-pointer"
              title="Edit text"
            >
              <Edit3 className="w-3 h-3 text-blue-600 dark:text-blue-400" />
              <span className="hidden sm:inline">Edit</span>
            </button>
          )}
          {onDuplicate && (
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={onDuplicate}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-slate-900/[0.07] dark:hover:bg-white/10 transition cursor-pointer"
              title="Duplicate"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={onDelete}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition cursor-pointer"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </>
      )}
    </div>
  );
};
