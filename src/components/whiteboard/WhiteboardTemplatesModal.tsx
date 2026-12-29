import React, { useState } from 'react';
import { X, Sparkles, Plus, Check } from 'lucide-react';
import { WHITEBOARD_TEMPLATES, BoardTemplate } from '../../lib/whiteboardTemplates';
import { WhiteboardBoard } from '../../types/whiteboard';

interface WhiteboardTemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyTemplate: (template: BoardTemplate) => void;
}

export const WhiteboardTemplatesModal: React.FC<WhiteboardTemplatesModalProps> = ({
  isOpen,
  onClose,
  onApplyTemplate,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  if (!isOpen) return null;

  const filtered = WHITEBOARD_TEMPLATES.filter((tpl) => {
    if (selectedCategory === 'all') return true;
    return tpl.category === selectedCategory;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="templates-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="tt-glass-surface w-full max-w-3xl rounded-3xl p-6 space-y-5 max-h-[88vh] overflow-y-auto animate-modal">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200/70 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 id="templates-dialog-title" className="text-base font-bold text-slate-900 dark:text-white">
                Starter Templates
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Start fast with ready-made layouts for lectures, flowcharts, and planning.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.06] text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
            aria-label="Close templates"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Segmented Bar */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/80 dark:bg-[#080B14] overflow-x-auto text-xs w-fit max-w-full">
          {[
            { id: 'all', label: 'All' },
            { id: 'education', label: 'Education' },
            { id: 'engineering', label: 'Flowcharts' },
            { id: 'planning', label: 'Mind Maps' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-lg font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === cat.id
                  ? 'bg-white dark:bg-[#192235] text-indigo-600 dark:text-indigo-300 shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Templates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className="p-5 rounded-2xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-[#080B14]/70 hover:border-indigo-500/40 transition flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="font-semibold text-slate-900 dark:text-white text-sm">
                    {tpl.name}
                  </h4>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 capitalize shrink-0">
                    {tpl.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tpl.description}
                </p>
              </div>

              <button
                onClick={() => {
                  onApplyTemplate(tpl);
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white dark:bg-[#141B2B] border border-slate-200/90 dark:border-white/[0.1] font-semibold text-xs text-indigo-600 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-600 dark:hover:text-white hover:border-indigo-600 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Use Template</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
