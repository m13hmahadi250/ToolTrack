import React, { useState, useRef, useEffect, useCallback, useId, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  X,
  ArrowRight,
  CornerDownLeft,
  Clock,
  Star,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  searchTools,
  getHighlightedText,
  getCategoryLabel,
  type SearchResult,
} from '../../lib/searchEngine';
import { getToolAccent } from '../../lib/categoryAccents';
import { getIconComponent } from './MegaMenu';
import { useToolTrack } from '../../context/ToolTrackContext';
import { TOOLS_LIST } from '../../data/toolsList';
import type { ToolItem } from '../../types';

const RECENT_SEARCHES_KEY = 'tt_recent_searches';
const MAX_RECENT_SEARCHES = 6;

const QUICK_SEARCH_HINTS = [
  'Reduce photo size',
  '200 KB photo',
  'Write Python',
  'Draw something',
  'Combine documents',
];

const ROTATING_HOME_PLACEHOLDERS = [
  'Merge PDF pages',
  'Compress photo to 200 KB',
  'Write Python code',
  'Draw on Whiteboard',
  'Extract text with OCR',
  'Format JSON',
];

function useShortcutLabel(): string {
  const [label, setLabel] = useState('Ctrl+K');
  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const platform = navigator.platform || navigator.userAgent || '';
    setLabel(/Mac|iPhone|iPad|iPod/i.test(platform) ? '⌘K' : 'Ctrl+K');
  }, []);
  return label;
}

function readRecentSearches(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).slice(0, MAX_RECENT_SEARCHES)
      : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed || typeof window === 'undefined') return readRecentSearches();
  const next = [
    trimmed,
    ...readRecentSearches().filter((q) => q.toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, MAX_RECENT_SEARCHES);
  try {
    window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
  return next;
}

function clearRecentSearches(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // Ignore
  }
}

interface GroupedResults {
  groupLabel: string;
  items: { result: SearchResult; flatIndex: number }[];
}

function groupSearchResults(results: SearchResult[]): GroupedResults[] {
  const map = new Map<string, { result: SearchResult; flatIndex: number }[]>();
  results.forEach((result, flatIndex) => {
    const label = getCategoryLabel(result.tool.category);
    const list = map.get(label) || [];
    list.push({ result, flatIndex });
    map.set(label, list);
  });
  return Array.from(map.entries()).map(([groupLabel, items]) => ({
    groupLabel,
    items,
  }));
}

export interface GlobalToolSearchProps {
  variant?: 'header' | 'home' | 'mobile';
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  onSelectTool?: (toolId: string) => void;
  onQueryChange?: (query: string) => void;
  initialQuery?: string;
  autoFocus?: boolean;
}

/**
 * Shared result list content used inside both the inline dropdown and the floating Command Palette.
 */
interface SearchResultsBodyProps {
  query: string;
  searchResults: SearchResult[];
  selectedIndex: number;
  setSelectedIndex: (i: number) => void;
  favoriteTools: ToolItem[];
  recentSearches: string[];
  onApplyQuery: (q: string) => void;
  onClearRecentSearches: () => void;
  onSelectTool: (tool: ToolItem) => void;
  itemIdPrefix: string;
}

const SearchResultsBody: React.FC<SearchResultsBodyProps> = ({
  query,
  searchResults,
  selectedIndex,
  setSelectedIndex,
  favoriteTools,
  recentSearches,
  onApplyQuery,
  onClearRecentSearches,
  onSelectTool,
  itemIdPrefix,
}) => {
  const isQueryEmpty = query.trim() === '';
  const grouped = useMemo(() => groupSearchResults(searchResults), [searchResults]);

  if (searchResults.length === 0) {
    return (
      <div className="p-6 sm:p-8 text-center space-y-4">
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
          <Search className="w-5 h-5" />
        </div>
        <div className="space-y-1">
          <p className="font-semibold text-sm text-[#0F172A] dark:text-[#F8FAFC]">
            No tools matched “{query}”
          </p>
          <p className="text-xs text-[#475569] dark:text-[#AAB6CC] max-w-sm mx-auto leading-relaxed">
            Try describing what you want to do in plain language.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {QUICK_SEARCH_HINTS.map((hint) => (
            <button
              key={hint}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onApplyQuery(hint)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#F1F5F9] dark:bg-[#171E2E] hover:bg-[#EEF2FF] dark:hover:bg-[#1F2A3E] text-[#0F172A] dark:text-[#F8FAFC] border border-[#E2E8F0] dark:border-[#1F2A3E] transition cursor-pointer"
            >
              {hint}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Empty state: Recent Searches + Favorites */}
      {isQueryEmpty && recentSearches.length > 0 && (
        <div className="px-1.5 pt-0.5 space-y-1.5">
          <div className="flex items-center justify-between px-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#AAB6CC] flex items-center gap-1.5">
              <Clock className="w-3 h-3" />
              Recent searches
            </span>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onClearRecentSearches}
              className="text-[11px] text-[#475569] dark:text-[#AAB6CC] hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 cursor-pointer transition"
            >
              <Trash2 className="w-3 h-3" />
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5 px-2">
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onApplyQuery(term)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[#F8FAFC] dark:bg-[#171E2E] border border-[#E2E8F0] dark:border-[#1F2A3E] text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#2563EB] dark:hover:border-[#60A5FA] transition cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      )}

      {isQueryEmpty && favoriteTools.length > 0 && (
        <div className="px-1.5 space-y-1.5">
          <div className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#AAB6CC] flex items-center gap-1.5">
            <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
            Favorites
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 px-1">
            {favoriteTools.slice(0, 4).map((tool) => {
              const Icon = getIconComponent(tool.iconName);
              const accent = getToolAccent(tool.category, tool.id);
              return (
                <button
                  key={`fav-${tool.id}`}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onSelectTool(tool)}
                  className="flex items-center gap-2.5 p-2 rounded-xl text-left hover:bg-[#F8FAFC] dark:hover:bg-[#171E2E] transition cursor-pointer group"
                >
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${accent.iconBg} ${accent.iconText}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA]">
                    {tool.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isQueryEmpty && (
        <div className="px-3.5 space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#AAB6CC] flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-[#2563EB] dark:text-[#60A5FA]" />
            Try asking for a task
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SEARCH_HINTS.map((hint) => (
              <button
                key={hint}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onApplyQuery(hint)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#EEF2FF]/70 dark:bg-[#171E2E] text-[#2563EB] dark:text-[#A5B4FC] hover:bg-[#EEF2FF] dark:hover:bg-[#1F2A3E] transition cursor-pointer"
              >
                {hint}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Category-grouped results */}
      <div className="space-y-2.5">
        {grouped.map((group) => (
          <div key={group.groupLabel} className="space-y-0.5">
            {!isQueryEmpty && (
              <div className="px-3.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-[#475569] dark:text-[#AAB6CC]">
                {group.groupLabel}
              </div>
            )}
            {group.items.map(({ result, flatIndex }) => {
              const { tool } = result;
              const Icon = getIconComponent(tool.iconName);
              const accent = getToolAccent(tool.category, tool.id);
              const isSelected = selectedIndex === flatIndex;
              const nameChunks = getHighlightedText(tool.name, query);

              return (
                <button
                  key={tool.id}
                  id={`${itemIdPrefix}-${tool.id}`}
                  role="option"
                  aria-selected={isSelected}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onSelectTool(tool)}
                  onMouseEnter={() => setSelectedIndex(flatIndex)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#EEF2FF] dark:bg-[#171E2E] text-[#0F172A] dark:text-[#F8FAFC]'
                      : 'hover:bg-[#F8FAFC] dark:hover:bg-[#171E2E]/60 text-[#0F172A] dark:text-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition ${
                        isSelected
                          ? 'bg-[#2563EB] text-white'
                          : `${accent.iconBg} ${accent.iconText}`
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="text-sm font-semibold leading-snug">
                          {nameChunks.map((chunk, cIdx) =>
                            chunk.isMatch ? (
                              <mark
                                key={cIdx}
                                className="bg-amber-200 dark:bg-amber-400/30 text-[#0F172A] dark:text-amber-200 rounded-xs px-0.5 font-semibold"
                              >
                                {chunk.text}
                              </mark>
                            ) : (
                              <span key={cIdx}>{chunk.text}</span>
                            )
                          )}
                        </span>
                        <span className="text-[11px] text-[#475569] dark:text-[#AAB6CC]">
                          · {getCategoryLabel(tool.category)}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-[#AAB6CC] line-clamp-1 mt-0.5">
                        {tool.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isSelected && (
                      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
                        Open <CornerDownLeft className="w-3 h-3" />
                      </span>
                    )}
                    <ArrowRight
                      className={`w-3.5 h-3.5 transition-transform ${
                        isSelected
                          ? 'text-[#2563EB] dark:text-[#60A5FA] translate-x-0.5'
                          : 'text-[#475569] dark:text-[#AAB6CC] opacity-40'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Floating Command Palette Modal (⌘K / Ctrl+K)
 */
interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { setActiveToolId, favoriteToolIds } = useToolTrack();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => readRecentSearches());
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const itemIdPrefix = useId();

  const searchResults = useMemo(() => searchTools(query, 10), [query]);
  const favoriteTools = useMemo(
    () =>
      (favoriteToolIds || [])
        .map((id) => TOOLS_LIST.find((t) => t.id === id))
        .filter((t): t is ToolItem => Boolean(t)),
    [favoriteToolIds]
  );

  useEffect(() => {
    if (isOpen) {
      setRecentSearches(readRecentSearches());
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (selectedIndex >= 0 && listRef.current && searchResults[selectedIndex]) {
      const el = listRef.current.querySelector(
        `[id="${itemIdPrefix}-${searchResults[selectedIndex].tool.id}"]`
      );
      el?.scrollIntoView({ block: 'nearest' });
    }
  }, [selectedIndex, searchResults, itemIdPrefix]);

  const handleSelect = (tool: ToolItem) => {
    if (query.trim()) {
      setRecentSearches(saveRecentSearch(query));
    }
    setActiveToolId(tool.id);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < searchResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : Math.max(0, searchResults.length - 1)));
    } else if (e.key === 'Enter' && searchResults.length > 0) {
      e.preventDefault();
      const target = searchResults[selectedIndex]?.tool || searchResults[0].tool;
      handleSelect(target);
    }
  };

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] bg-[#080B14]/55 backdrop-blur-sm flex items-start justify-center pt-[10vh] sm:pt-[12vh] px-3 sm:px-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette search"
    >
      <div
        className="w-full max-w-2xl rounded-3xl tt-glass-surface overflow-hidden flex flex-col max-h-[76vh] animate-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Non-overlapping flex input row */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] bg-black/[0.015] dark:bg-white/[0.02]">
          <Search className="w-4.5 h-4.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search tools or describe a task (e.g. 200 KB photo, Write Python)..."
            className="flex-1 min-w-0 bg-transparent text-sm sm:text-base text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#475569]/75 dark:placeholder:text-[#AAB6CC]/70 focus:outline-none border-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="p-1 rounded-md text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-white cursor-pointer shrink-0"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-[#F1F5F9] dark:bg-[#171E2E] text-[#475569] dark:text-[#AAB6CC] border border-[#E2E8F0] dark:border-[#1F2A3E] cursor-pointer shrink-0 hover:text-[#0F172A] dark:hover:text-white transition"
          >
            Esc
          </button>
        </div>

        {/* Scrollable body */}
        <div ref={listRef} className="overflow-y-auto p-2 sm:p-2.5 flex-1">
          <SearchResultsBody
            query={query}
            searchResults={searchResults}
            selectedIndex={selectedIndex}
            setSelectedIndex={setSelectedIndex}
            favoriteTools={favoriteTools}
            recentSearches={recentSearches}
            onApplyQuery={(hint) => {
              setQuery(hint);
              setSelectedIndex(0);
              inputRef.current?.focus();
            }}
            onClearRecentSearches={() => {
              clearRecentSearches();
              setRecentSearches([]);
            }}
            onSelectTool={handleSelect}
            itemIdPrefix={itemIdPrefix}
          />
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-black/[0.06] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.025] flex items-center justify-between text-[11px] text-[#475569] dark:text-[#AAB6CC]">
          <span className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>Esc Close</span>
          </span>
          <span className="tabular-nums">{TOOLS_LIST.length} tools indexed locally</span>
        </div>
      </div>
    </div>,
    document.body
  );
};

export const GlobalToolSearch: React.FC<GlobalToolSearchProps> = ({
  variant = 'home',
  placeholder,
  className = '',
  onSelectTool,
  onQueryChange,
  initialQuery = '',
  autoFocus = false,
}) => {
  const { setActiveToolId, favoriteToolIds } = useToolTrack();
  const [query, setQuery] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [recentSearches, setRecentSearches] = useState<string[]>(() => readRecentSearches());
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const itemIdPrefix = useId();

  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  }>({ top: 0, left: 0, width: 320, maxHeight: 420 });

  const searchResults = useMemo(
    () => searchTools(query, variant === 'home' ? 10 : 8),
    [query, variant]
  );

  const favoriteTools = useMemo(
    () =>
      (favoriteToolIds || [])
        .map((id) => TOOLS_LIST.find((t) => t.id === id))
        .filter((t): t is ToolItem => Boolean(t)),
    [favoriteToolIds]
  );

  const shortcutLabel = useShortcutLabel();
  const [placeholderIdx, setPlaceholderIdx] = useState(0);

  useEffect(() => {
    if (variant !== 'home' || placeholder || isOpen || query) return;
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (media.matches) return;
    const timer = window.setInterval(() => {
      setPlaceholderIdx((prev) => (prev + 1) % ROTATING_HOME_PLACEHOLDERS.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [variant, placeholder, isOpen, query]);

  const defaultPlaceholder =
    placeholder ||
    (variant === 'home'
      ? `Search tools — e.g. ${ROTATING_HOME_PLACEHOLDERS[placeholderIdx]}`
      : 'Search tools...');

  useEffect(() => {
    if (initialQuery !== undefined && initialQuery !== query) {
      setQuery(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const updateCoords = useCallback(() => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const margin = 12;
    const spaceBelow = window.innerHeight - rect.bottom - 16;
    const spaceAbove = rect.top - 16;

    const width =
      variant === 'mobile'
        ? window.innerWidth - margin * 2
        : Math.min(Math.max(rect.width, 360), window.innerWidth - margin * 2);
    let left = variant === 'mobile' ? margin : rect.left;
    if (left < margin) left = margin;
    if (left + width > window.innerWidth - margin) {
      left = window.innerWidth - width - margin;
    }

    if (spaceBelow < 220 && spaceAbove > spaceBelow) {
      const maxHeight = Math.max(180, Math.min(440, spaceAbove - 8));
      setCoords({
        top: Math.max(margin, rect.top - maxHeight - 8),
        left,
        width,
        maxHeight,
      });
    } else {
      setCoords({
        top: rect.bottom + 8,
        left,
        width,
        maxHeight: Math.max(180, Math.min(460, spaceBelow)),
      });
    }
  }, [variant]);

  useEffect(() => {
    if (!isOpen) return;
    setRecentSearches(readRecentSearches());
    updateCoords();
    window.addEventListener('resize', updateCoords);
    window.addEventListener('scroll', updateCoords, { passive: true });
    return () => {
      window.removeEventListener('resize', updateCoords);
      window.removeEventListener('scroll', updateCoords);
    };
  }, [isOpen, updateCoords, searchResults.length]);

  useEffect(() => {
    if (isOpen && selectedIndex >= 0 && panelRef.current && searchResults[selectedIndex]) {
      const el = panelRef.current.querySelector(
        `[id="${itemIdPrefix}-${searchResults[selectedIndex].tool.id}"]`
      );
      el?.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, selectedIndex, searchResults, itemIdPrefix]);

  const handleSelect = (tool: ToolItem) => {
    if (query.trim()) {
      setRecentSearches(saveRecentSearch(query));
    }
    setIsOpen(false);
    setQuery('');
    onQueryChange?.('');
    if (onSelectTool) {
      onSelectTool(tool.id);
    } else {
      setActiveToolId(tool.id);
    }
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setSelectedIndex(0);
        return;
      }
      setSelectedIndex((prev) => (prev < searchResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : Math.max(0, searchResults.length - 1)));
    } else if (e.key === 'Enter' && searchResults.length > 0) {
      e.preventDefault();
      const target = searchResults[selectedIndex]?.tool || searchResults[0].tool;
      handleSelect(target);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const isHome = variant === 'home';

  return (
    <div ref={containerRef} className={`relative w-full text-left ${className}`}>
      {/* Flex-row input wrapper guarantees placeholder text NEVER overlaps Ctrl+K badge */}
      <div
        className={`flex items-center gap-2.5 transition-all ${
          isHome
            ? 'h-13 px-4 rounded-2xl tt-glass-panel shadow-[0_10px_30px_-14px_rgba(15,23,42,0.14)] dark:shadow-[0_12px_34px_-14px_rgba(0,0,0,0.55)] focus-within:border-[#2563EB] dark:focus-within:border-[#60A5FA] focus-within:ring-4 focus-within:ring-[#2563EB]/12'
            : 'h-10 px-3 rounded-xl tt-glass-control focus-within:border-[#2563EB] dark:focus-within:border-[#60A5FA] focus-within:ring-2 focus-within:ring-[#2563EB]/20'
        }`}
        onClick={() => inputRef.current?.focus()}
      >
        <Search className={`${isHome ? 'w-4.5 h-4.5' : 'w-4 h-4'} text-[#475569] dark:text-[#AAB6CC] shrink-0`} />

        <input
          ref={inputRef}
          type="text"
          data-tooltrack-search={variant}
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setSelectedIndex(0);
            onQueryChange?.(e.target.value);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={defaultPlaceholder}
          role="combobox"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-autocomplete="list"
          className={`flex-1 min-w-0 bg-transparent border-none text-[#0F172A] dark:text-[#F8FAFC] placeholder:text-[#475569]/75 dark:placeholder:text-[#AAB6CC]/70 focus:outline-none ${
            isHome ? 'text-sm sm:text-[15px]' : 'text-sm'
          }`}
        />

        {query ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuery('');
              onQueryChange?.('');
              inputRef.current?.focus();
            }}
            className="p-1 rounded-md text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-white cursor-pointer shrink-0 transition"
            aria-label="Clear search query"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          isHome && (
            <kbd className="hidden sm:inline-flex items-center px-2 py-1 rounded-lg text-[11px] font-mono font-medium bg-[#F1F5F9] dark:bg-[#171E2E] text-[#475569] dark:text-[#AAB6CC] border border-[#E2E8F0] dark:border-[#1F2A3E] shrink-0 whitespace-nowrap select-none">
              {shortcutLabel}
            </kbd>
          )
        )}
      </div>

      {/* Inline Dropdown Results */}
      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[9998] bg-[#080B14]/15 dark:bg-[#080B14]/35 backdrop-blur-[1px]"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />
            <div
              ref={panelRef}
              id={listboxId}
              role="listbox"
              style={{
                position: 'fixed',
                top: `${coords.top}px`,
                left: `${coords.left}px`,
                width: `${coords.width}px`,
                maxHeight: `${coords.maxHeight}px`,
              }}
              className="z-[9999] rounded-2xl tt-glass-surface overflow-hidden flex flex-col animate-popover"
            >
              <div className="overflow-y-auto p-2 flex-1">
                <SearchResultsBody
                  query={query}
                  searchResults={searchResults}
                  selectedIndex={selectedIndex}
                  setSelectedIndex={setSelectedIndex}
                  favoriteTools={favoriteTools}
                  recentSearches={recentSearches}
                  onApplyQuery={(hint) => {
                    setQuery(hint);
                    onQueryChange?.(hint);
                    setSelectedIndex(0);
                    inputRef.current?.focus();
                  }}
                  onClearRecentSearches={() => {
                    clearRecentSearches();
                    setRecentSearches([]);
                  }}
                  onSelectTool={handleSelect}
                  itemIdPrefix={itemIdPrefix}
                />
              </div>
              <div className="px-3.5 py-2 border-t border-black/[0.06] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.025] flex items-center justify-between text-[11px] text-[#475569] dark:text-[#AAB6CC]">
                <span>{query.trim() ? `${searchResults.length} matching tools` : 'Instant local search'}</span>
                <span className="hidden sm:inline">↑↓ Navigate · Enter Open</span>
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
};
