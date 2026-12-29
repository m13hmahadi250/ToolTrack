import React, { useState } from 'react';
import { Search, X, Type, StickyNote, Maximize, ArrowRight } from 'lucide-react';
import { WhiteboardElement } from '../../types/whiteboard';

interface WhiteboardSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  elements: WhiteboardElement[];
  onFocusElement: (element: WhiteboardElement) => void;
}

export const WhiteboardSearchModal: React.FC<WhiteboardSearchModalProps> = ({
  isOpen,
  onClose,
  elements,
  onFocusElement,
}) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  // Searchable text, stickies and frames
  const matches = elements.filter((el) => {
    if (!query.trim()) return false;
    const q = query.toLowerCase();
    if (el.type === 'text' && el.text) {
      return el.text.toLowerCase().includes(q);
    }
    if (el.type === 'sticky' && el.text) {
      return el.text.toLowerCase().includes(q);
    }
    if (el.type === 'frame' && el.frameTitle) {
      return el.frameTitle.toLowerCase().includes(q);
    }
    return false;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-dialog-title"
      className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="tt-glass-surface w-full max-w-xl rounded-3xl overflow-hidden">
        {/* Search Input Bar */}
        <div className="flex items-center px-5 py-4 gap-3 border-b border-slate-200/70 dark:border-white/[0.08]">
          <Search className="w-5 h-5 text-indigo-500 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, text, equations, or frames…"
            autoFocus
            className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 outline-none font-medium"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto p-3 space-y-1 text-xs">
          {!query.trim() && (
            <p className="text-center py-8 text-slate-500 dark:text-slate-400">
              Type to search text notes, sticky notes, and frames on this board.
            </p>
          )}

          {query.trim() && matches.length === 0 && (
            <p className="text-center py-8 text-slate-500 dark:text-slate-400">
              No matching notes or elements found for &quot;{query}&quot;.
            </p>
          )}

          {matches.map((el) => {
            const content = el.text || el.frameTitle || 'Object';
            return (
              <button
                key={el.id}
                onClick={() => {
                  onFocusElement(el);
                  onClose();
                }}
                className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-indigo-50/80 dark:hover:bg-indigo-500/10 border border-transparent hover:border-indigo-500/25 transition cursor-pointer text-left group"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="p-2 rounded-xl bg-slate-100 dark:bg-[#080B14] text-indigo-500 shrink-0">
                    {el.type === 'text' && <Type className="w-4 h-4" />}
                    {el.type === 'sticky' && <StickyNote className="w-4 h-4 text-amber-500" />}
                    {el.type === 'frame' && <Maximize className="w-4 h-4 text-cyan-500" />}
                  </div>
                  <div className="overflow-hidden">
                    <span className="font-semibold text-slate-800 dark:text-slate-100 truncate block">
                      {content}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 capitalize tabular-nums">
                      {el.type.replace('_', ' ')} · ({Math.round(el.x)}, {Math.round(el.y)})
                    </span>
                  </div>
                </div>

                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition shrink-0" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
