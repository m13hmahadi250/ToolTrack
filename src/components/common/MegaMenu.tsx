import React, { useMemo, useState } from 'react';
import {
  Maximize2,
  Layers,
  Combine,
  Split,
  RotateCw,
  Minimize2,
  FileCheck,
  Wrench,
  Image as ImageIcon,
  FileText,
  Table,
  AlignLeft,
  FileImage,
  FileSpreadsheet,
  AlignJustify,
  Sliders,
  Move,
  Crop,
  RefreshCw,
  ShieldCheck,
  Edit3,
  Lock,
  ScanText,
  Info,
  GitCompare,
  Sparkles,
  Palette,
  GraduationCap,
  Pipette,
  Type,
  QrCode,
  ScanLine,
  Calculator,
  ArrowRightLeft,
  Percent,
  Calendar,
  Clock,
  Timer,
  Code2,
  FileCode,
  Binary,
  Fingerprint,
  Hash,
  KeyRound,
  Dices,
  FileSearch,
  PenTool,
  X,
  ArrowRight,
  Search,
} from 'lucide-react';
import { TOOLS_LIST } from '../../data/toolsList';
import { useToolTrack } from '../../context/ToolTrackContext';
import { getAccentByKey, type CategoryAccentKey } from '../../lib/categoryAccents';
import type { ToolCategory } from '../../types';

interface MegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

interface MegaGroupConfig {
  id: string;
  label: string;
  description: string;
  accent: CategoryAccentKey;
  categories: ToolCategory[];
}

const MEGA_GROUPS: MegaGroupConfig[] = [
  {
    id: 'pdf',
    label: 'PDF Workspace',
    description: 'Merge, split, normalize, compress, annotate, and protect PDFs.',
    accent: 'pdf',
    categories: ['page-tools', 'organize', 'optimize', 'security', 'inspector'],
  },
  {
    id: 'office',
    label: 'Office & Conversions',
    description: 'Convert Word, Excel, images, and text to or from PDF cleanly.',
    accent: 'office',
    categories: ['convert-to-pdf', 'convert-from-pdf'],
  },
  {
    id: 'image',
    label: 'Image Studio',
    description: 'Compress, resize, remove backgrounds, batch edit, and strip EXIF.',
    accent: 'image',
    categories: ['image-tools'],
  },
  {
    id: 'design',
    label: 'Whiteboard & Design',
    description: 'Infinite vector canvas, cropping, watermarks, typography, and color.',
    accent: 'whiteboard',
    categories: ['design-tools'],
  },
  {
    id: 'student',
    label: 'Student & OCR',
    description: 'Assignment builders, clean scans, portal size limits, and OCR.',
    accent: 'student',
    categories: ['student-tools', 'ocr'],
  },
  {
    id: 'dev',
    label: 'Compiler & Utilities',
    description: 'Python, C, and C++ IDE, JSON/CSV tools, QR, calculators, and security.',
    accent: 'developer',
    categories: ['utilities'],
  },
];

const FEATURED_SHORTCUTS = [
  { id: 'compiler', label: 'Python / C / C++ Compiler', note: 'Code, plots & offline cache', accent: 'compiler' as CategoryAccentKey, icon: 'Code2' },
  { id: 'whiteboard', label: 'Infinite Whiteboard', note: 'Draw, teach & annotate PDFs', accent: 'whiteboard' as CategoryAccentKey, icon: 'PenTool' },
  { id: 'normalize-pdf-page-size', label: 'Normalize PDF Size', note: 'Standardize mixed pages to A4', accent: 'pdf' as CategoryAccentKey, icon: 'Maximize2' },
  { id: 'image-submission-compressor', label: 'Portal Photo Size', note: 'Hit 100 KB / 200 KB targets', accent: 'student' as CategoryAccentKey, icon: 'Sliders' },
];

export const getIconComponent = (iconName: string) => {
  switch (iconName) {
    case 'Maximize2': return Maximize2;
    case 'Layers': return Layers;
    case 'Combine': return Combine;
    case 'Split': return Split;
    case 'RotateCw': return RotateCw;
    case 'Minimize2': return Minimize2;
    case 'FileCheck': return FileCheck;
    case 'Wrench': return Wrench;
    case 'Image': return ImageIcon;
    case 'FileText': return FileText;
    case 'Table': return Table;
    case 'AlignLeft': return AlignLeft;
    case 'FileImage': return FileImage;
    case 'FileSpreadsheet': return FileSpreadsheet;
    case 'AlignJustify': return AlignJustify;
    case 'Sliders': return Sliders;
    case 'Move': return Move;
    case 'Crop': return Crop;
    case 'RefreshCw': return RefreshCw;
    case 'ShieldCheck': return ShieldCheck;
    case 'Edit3': return Edit3;
    case 'Lock': return Lock;
    case 'ScanText': return ScanText;
    case 'Info': return Info;
    case 'GitCompare': return GitCompare;
    case 'Sparkles': return Sparkles;
    case 'Palette': return Palette;
    case 'GraduationCap': return GraduationCap;
    case 'Pipette': return Pipette;
    case 'Type': return Type;
    case 'QrCode': return QrCode;
    case 'ScanLine': return ScanLine;
    case 'Calculator': return Calculator;
    case 'ArrowRightLeft': return ArrowRightLeft;
    case 'Percent': return Percent;
    case 'Calendar': return Calendar;
    case 'Clock': return Clock;
    case 'Timer': return Timer;
    case 'Code2': return Code2;
    case 'FileCode': return FileCode;
    case 'Binary': return Binary;
    case 'Fingerprint': return Fingerprint;
    case 'Hash': return Hash;
    case 'KeyRound': return KeyRound;
    case 'Dices': return Dices;
    case 'FileSearch': return FileSearch;
    case 'PenTool': return PenTool;
    default: return FileText;
  }
};

export const MegaMenu: React.FC<MegaMenuProps> = ({ isOpen, onClose }) => {
  const { setActiveToolId } = useToolTrack();
  const [filterText, setFilterText] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('all');

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const visibleGroups = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return MEGA_GROUPS.filter((g) => selectedGroupId === 'all' || g.id === selectedGroupId)
      .map((group) => {
        const tools = TOOLS_LIST.filter((tool) => {
          if (!group.categories.includes(tool.category)) return false;
          if (!q) return true;
          return (
            tool.name.toLowerCase().includes(q) ||
            tool.description.toLowerCase().includes(q) ||
            (tool.keywords || []).some((kw) => kw.toLowerCase().includes(q))
          );
        });
        return { ...group, tools };
      })
      .filter((g) => g.tools.length > 0);
  }, [filterText, selectedGroupId]);

  if (!isOpen) return null;

  const openTool = (id: string) => {
    setActiveToolId(id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-[#080B14]/55 backdrop-blur-sm flex items-start justify-center p-3 sm:p-6 pt-6 sm:pt-14 animate-fade-in cursor-pointer"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl tt-glass-surface rounded-3xl overflow-hidden max-h-[86vh] flex flex-col cursor-default animate-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="All ToolTracker Tools"
      >
        {/* Top Header */}
        <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-black/[0.06] dark:border-white/[0.08] bg-black/[0.015] dark:bg-white/[0.02] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Explore all tools
              <span className="ml-2 text-sm font-normal text-[#475569] dark:text-[#AAB6CC] tabular-nums">
                · {TOOLS_LIST.length} utilities
              </span>
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#AAB6CC] mt-0.5">
              Organized by workflow — click any tool to launch it directly in your browser.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#475569] dark:text-[#AAB6CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter menu..."
                className="w-full h-9 pl-8.5 pr-8 rounded-xl tt-glass-control text-xs sm:text-sm text-[#0F172A] dark:text-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              {filterText && (
                <button
                  type="button"
                  onClick={() => setFilterText('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                  aria-label="Clear filter"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-xl flex items-center justify-center tt-glass-control text-[#475569] dark:text-[#AAB6CC] hover:text-[#0F172A] dark:hover:text-white cursor-pointer shrink-0"
              aria-label="Close all tools menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Featured Row + Category Filter Tabs */}
        <div className="px-5 sm:px-7 py-3.5 border-b border-black/[0.06] dark:border-white/[0.08] space-y-3 shrink-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {FEATURED_SHORTCUTS.map((item) => {
              const Icon = getIconComponent(item.icon);
              const accent = getAccentByKey(item.accent);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openTool(item.id)}
                  className={`flex items-center gap-3 p-2.5 rounded-xl border border-black/[0.06] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.03] hover:bg-white/80 dark:hover:bg-white/[0.07] ${accent.hoverBorder} transition text-left cursor-pointer group`}
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${accent.iconBg} ${accent.iconText}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[#475569] dark:text-[#AAB6CC] truncate">
                      {item.note}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-[#475569] dark:text-[#AAB6CC] opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition shrink-0" />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedGroupId('all')}
              className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition ${
                selectedGroupId === 'all'
                  ? 'bg-[#0F172A] dark:bg-[#F8FAFC] text-white dark:text-[#080B14]'
                  : 'text-[#475569] dark:text-[#AAB6CC] hover:bg-[#F1F5F9] dark:hover:bg-[#171E2E]'
              }`}
            >
              All categories
            </button>
            {MEGA_GROUPS.map((g) => {
              const accent = getAccentByKey(g.accent);
              const active = selectedGroupId === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGroupId(g.id)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition ${
                    active
                      ? 'bg-[#EEF2FF] dark:bg-[#171E2E] text-[#2563EB] dark:text-[#60A5FA] font-semibold'
                      : 'text-[#475569] dark:text-[#AAB6CC] hover:bg-[#F1F5F9] dark:hover:bg-[#171E2E]'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${accent.dot}`} />
                  <span>{g.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Directory Columns */}
        <div className="overflow-y-auto px-5 sm:px-7 py-5 space-y-8 flex-1">
          {visibleGroups.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#475569] dark:text-[#AAB6CC]">
              No tools match “{filterText}”. Try another keyword or reset the filter.
            </div>
          ) : (
            visibleGroups.map((group) => {
              const accent = getAccentByKey(group.accent);
              return (
                <div key={group.id} className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-[#E2E8F0] dark:border-[#1F2A3E] pb-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${accent.dot}`} />
                      <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                        {group.label}
                      </h3>
                      <span className="text-xs text-[#475569] dark:text-[#AAB6CC] tabular-nums">
                        {group.tools.length}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#AAB6CC]">
                      {group.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                    {group.tools.map((tool) => {
                      const Icon = getIconComponent(tool.iconName);
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => openTool(tool.id)}
                          className="flex items-start gap-2.5 p-2.5 rounded-xl hover:bg-[#F8FAFC] dark:hover:bg-[#171E2E] text-left transition group cursor-pointer"
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${accent.iconBg} ${accent.iconText}`}>
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs sm:text-[13px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#2563EB] dark:group-hover:text-[#60A5FA] transition leading-snug">
                              {tool.name}
                            </div>
                            <div className="text-[11px] text-[#475569] dark:text-[#AAB6CC] line-clamp-1 mt-0.5">
                              {tool.description}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
