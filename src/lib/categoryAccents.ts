export type CategoryAccentKey =
  | 'pdf'
  | 'office'
  | 'image'
  | 'compiler'
  | 'whiteboard'
  | 'student'
  | 'developer'
  | 'default';

export interface CategoryAccentStyle {
  key: CategoryAccentKey;
  label: string;
  iconBg: string;
  iconText: string;
  dot: string;
  hoverBorder: string;
  subtleText: string;
  ring: string;
  softGradient: string;
}

const ACCENT_MAP: Record<CategoryAccentKey, CategoryAccentStyle> = {
  pdf: {
    key: 'pdf',
    label: 'PDF Tools',
    iconBg: 'bg-rose-500/10 dark:bg-rose-400/15',
    iconText: 'text-rose-600 dark:text-rose-400',
    dot: 'bg-rose-500',
    hoverBorder: 'hover:border-rose-400/60 dark:hover:border-rose-400/40',
    subtleText: 'text-rose-600 dark:text-rose-400',
    ring: 'focus-visible:ring-rose-500',
    softGradient: 'from-rose-500/8 via-transparent to-transparent',
  },
  office: {
    key: 'office',
    label: 'Office Tools',
    iconBg: 'bg-blue-500/10 dark:bg-blue-400/15',
    iconText: 'text-blue-600 dark:text-blue-400',
    dot: 'bg-blue-500',
    hoverBorder: 'hover:border-blue-400/60 dark:hover:border-blue-400/40',
    subtleText: 'text-blue-600 dark:text-blue-400',
    ring: 'focus-visible:ring-blue-500',
    softGradient: 'from-blue-500/8 via-transparent to-transparent',
  },
  image: {
    key: 'image',
    label: 'Image Tools',
    iconBg: 'bg-emerald-500/10 dark:bg-emerald-400/15',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
    hoverBorder: 'hover:border-emerald-400/60 dark:hover:border-emerald-400/40',
    subtleText: 'text-emerald-600 dark:text-emerald-400',
    ring: 'focus-visible:ring-emerald-500',
    softGradient: 'from-emerald-500/8 via-transparent to-transparent',
  },
  compiler: {
    key: 'compiler',
    label: 'Compiler',
    iconBg: 'bg-indigo-500/10 dark:bg-indigo-400/15',
    iconText: 'text-indigo-600 dark:text-indigo-400',
    dot: 'bg-indigo-500',
    hoverBorder: 'hover:border-indigo-400/60 dark:hover:border-indigo-400/40',
    subtleText: 'text-indigo-600 dark:text-indigo-400',
    ring: 'focus-visible:ring-indigo-500',
    softGradient: 'from-indigo-500/10 via-transparent to-transparent',
  },
  whiteboard: {
    key: 'whiteboard',
    label: 'Whiteboard',
    iconBg: 'bg-violet-500/10 dark:bg-violet-400/15',
    iconText: 'text-violet-600 dark:text-violet-400',
    dot: 'bg-violet-500',
    hoverBorder: 'hover:border-violet-400/60 dark:hover:border-violet-400/40',
    subtleText: 'text-violet-600 dark:text-violet-400',
    ring: 'focus-visible:ring-violet-500',
    softGradient: 'from-violet-500/10 via-transparent to-transparent',
  },
  student: {
    key: 'student',
    label: 'Student Tools',
    iconBg: 'bg-amber-500/12 dark:bg-amber-400/15',
    iconText: 'text-amber-600 dark:text-amber-400',
    dot: 'bg-amber-500',
    hoverBorder: 'hover:border-amber-400/60 dark:hover:border-amber-400/40',
    subtleText: 'text-amber-600 dark:text-amber-400',
    ring: 'focus-visible:ring-amber-500',
    softGradient: 'from-amber-500/10 via-transparent to-transparent',
  },
  developer: {
    key: 'developer',
    label: 'Developer Tools',
    iconBg: 'bg-cyan-500/10 dark:bg-cyan-400/15',
    iconText: 'text-cyan-600 dark:text-cyan-400',
    dot: 'bg-cyan-500',
    hoverBorder: 'hover:border-cyan-400/60 dark:hover:border-cyan-400/40',
    subtleText: 'text-cyan-600 dark:text-cyan-400',
    ring: 'focus-visible:ring-cyan-500',
    softGradient: 'from-cyan-500/8 via-transparent to-transparent',
  },
  default: {
    key: 'default',
    label: 'Utilities',
    iconBg: 'bg-slate-500/10 dark:bg-slate-400/15',
    iconText: 'text-slate-600 dark:text-slate-300',
    dot: 'bg-slate-400',
    hoverBorder: 'hover:border-[#2563EB]/50 dark:hover:border-[#60A5FA]/50',
    subtleText: 'text-[#2563EB] dark:text-[#60A5FA]',
    ring: 'focus-visible:ring-[#2563EB]',
    softGradient: 'from-blue-500/6 via-transparent to-transparent',
  },
};

export function getAccentKeyForTool(category: string, toolId?: string): CategoryAccentKey {
  if (toolId === 'compiler') return 'compiler';
  if (toolId === 'whiteboard') return 'whiteboard';
  if (
    toolId === 'json-formatter' ||
    toolId === 'csv-json-converter' ||
    toolId === 'base64-converter' ||
    toolId === 'url-encoder' ||
    toolId === 'uuid-generator' ||
    toolId === 'hash-generator' ||
    toolId === 'markdown-editor' ||
    toolId === 'text-diff-checker'
  ) {
    return 'developer';
  }
  switch (category) {
    case 'page-tools':
    case 'organize':
    case 'optimize':
    case 'security':
    case 'inspector':
      return 'pdf';
    case 'convert-to-pdf':
    case 'convert-from-pdf':
    case 'document-tools':
      return 'office';
    case 'image-tools':
      return 'image';
    case 'design-tools':
      return 'whiteboard';
    case 'student-tools':
    case 'ocr':
      return 'student';
    case 'utilities':
      return 'developer';
    default:
      return 'default';
  }
}

export function getToolAccent(category: string, toolId?: string): CategoryAccentStyle {
  return ACCENT_MAP[getAccentKeyForTool(category, toolId)];
}

export function getAccentByKey(key: CategoryAccentKey): CategoryAccentStyle {
  return ACCENT_MAP[key] || ACCENT_MAP.default;
}
