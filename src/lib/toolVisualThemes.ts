export type ToolVisualThemeKey =
  | 'pdf'
  | 'office'
  | 'image'
  | 'design'
  | 'student'
  | 'ocr'
  | 'security'
  | 'dev'
  | 'utility'
  | 'compiler';

export type GuideLayoutVariant =
  | 'timeline'
  | 'bento'
  | 'editorial'
  | 'notebook'
  | 'pipeline'
  | 'blueprint';

export interface ToolVisualTheme {
  key: ToolVisualThemeKey;
  label: string;
  tagline: string;
  bgClass: string;
  scopeClass: string;
  guideLayout: GuideLayoutVariant;
  accentText: string;
  accentSoftBg: string;
  accentBorder: string;
  accentSolidBg: string;
  accentGradient: string;
  cardAccentClass: string;
  dividerClass: string;
  previewChromeClass: string;
}

const THEMES: Record<ToolVisualThemeKey, ToolVisualTheme> = {
  pdf: {
    key: 'pdf',
    label: 'Editorial PDF Studio',
    tagline: 'Print-grade page geometry, merging, splitting, and layout inspection.',
    bgClass: 'tt-bg-pdf',
    scopeClass: 'tt-theme-pdf',
    guideLayout: 'timeline',
    accentText: 'text-rose-600 dark:text-rose-400',
    accentSoftBg: 'bg-rose-50/90 dark:bg-rose-500/12',
    accentBorder: 'border-rose-200/80 dark:border-rose-500/25',
    accentSolidBg: 'bg-rose-600 hover:bg-rose-700 text-white',
    accentGradient: 'from-rose-500 to-orange-500',
    cardAccentClass: 'hover:border-rose-300/90 dark:hover:border-rose-500/40',
    dividerClass: 'border-rose-200/60 dark:border-rose-500/15',
    previewChromeClass: 'bg-rose-50/60 dark:bg-[#17111A]',
  },
  office: {
    key: 'office',
    label: 'Document Conversion Desk',
    tagline: 'High-fidelity bridges between Word, Excel, images, text, and PDF.',
    bgClass: 'tt-bg-office',
    scopeClass: 'tt-theme-office',
    guideLayout: 'editorial',
    accentText: 'text-blue-600 dark:text-blue-400',
    accentSoftBg: 'bg-blue-50/90 dark:bg-blue-500/12',
    accentBorder: 'border-blue-200/80 dark:border-blue-500/25',
    accentSolidBg: 'bg-blue-600 hover:bg-blue-700 text-white',
    accentGradient: 'from-blue-600 to-sky-500',
    cardAccentClass: 'hover:border-blue-300/90 dark:hover:border-blue-500/40',
    dividerClass: 'border-blue-200/60 dark:border-blue-500/15',
    previewChromeClass: 'bg-sky-50/70 dark:bg-[#0D1424]',
  },
  image: {
    key: 'image',
    label: 'Photo & Media Lab',
    tagline: 'Crisp optimization, alpha cutouts, and lossless format transforms.',
    bgClass: 'tt-bg-image',
    scopeClass: 'tt-theme-image',
    guideLayout: 'bento',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    accentSoftBg: 'bg-emerald-50/90 dark:bg-emerald-500/12',
    accentBorder: 'border-emerald-200/80 dark:border-emerald-500/25',
    accentSolidBg: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    accentGradient: 'from-emerald-500 to-teal-500',
    cardAccentClass: 'hover:border-emerald-300/90 dark:hover:border-emerald-500/40',
    dividerClass: 'border-emerald-200/60 dark:border-emerald-500/15',
    previewChromeClass: 'bg-emerald-50/60 dark:bg-[#0B1716]',
  },
  design: {
    key: 'design',
    label: 'Creative Atelier',
    tagline: 'Precision cropping, color sampling, watermarks, and layered graphics.',
    bgClass: 'tt-bg-design',
    scopeClass: 'tt-theme-design',
    guideLayout: 'bento',
    accentText: 'text-violet-600 dark:text-violet-400',
    accentSoftBg: 'bg-violet-50/90 dark:bg-violet-500/12',
    accentBorder: 'border-violet-200/80 dark:border-violet-500/25',
    accentSolidBg: 'bg-violet-600 hover:bg-violet-700 text-white',
    accentGradient: 'from-violet-600 to-indigo-500',
    cardAccentClass: 'hover:border-violet-300/90 dark:hover:border-violet-500/40',
    dividerClass: 'border-violet-200/60 dark:border-violet-500/15',
    previewChromeClass: 'bg-violet-50/60 dark:bg-[#131022]',
  },
  student: {
    key: 'student',
    label: 'Academic Study Desk',
    tagline: 'Built for clean assignments, scanned notes, and portal-ready files.',
    bgClass: 'tt-bg-student',
    scopeClass: 'tt-theme-student',
    guideLayout: 'notebook',
    accentText: 'text-amber-700 dark:text-amber-400',
    accentSoftBg: 'bg-amber-50/95 dark:bg-amber-500/12',
    accentBorder: 'border-amber-200/90 dark:border-amber-500/25',
    accentSolidBg: 'bg-amber-600 hover:bg-amber-700 text-white',
    accentGradient: 'from-amber-500 to-orange-500',
    cardAccentClass: 'hover:border-amber-300/90 dark:hover:border-amber-500/40',
    dividerClass: 'border-amber-200/70 dark:border-amber-500/15',
    previewChromeClass: 'bg-amber-50/75 dark:bg-[#1A150E]',
  },
  ocr: {
    key: 'ocr',
    label: 'Optical Scan Lab',
    tagline: 'Turn scanned documents and photographs into clean, selectable text.',
    bgClass: 'tt-bg-ocr',
    scopeClass: 'tt-theme-ocr',
    guideLayout: 'blueprint',
    accentText: 'text-cyan-700 dark:text-cyan-400',
    accentSoftBg: 'bg-cyan-50/90 dark:bg-cyan-500/12',
    accentBorder: 'border-cyan-200/80 dark:border-cyan-500/25',
    accentSolidBg: 'bg-cyan-600 hover:bg-cyan-700 text-white',
    accentGradient: 'from-cyan-500 to-blue-600',
    cardAccentClass: 'hover:border-cyan-300/90 dark:hover:border-cyan-500/40',
    dividerClass: 'border-cyan-200/60 dark:border-cyan-500/15',
    previewChromeClass: 'bg-cyan-50/60 dark:bg-[#0A161F]',
  },
  security: {
    key: 'security',
    label: 'Privacy Vault',
    tagline: 'Local encryption, metadata scrubbing, and strength analysis.',
    bgClass: 'tt-bg-security',
    scopeClass: 'tt-theme-security',
    guideLayout: 'pipeline',
    accentText: 'text-teal-700 dark:text-teal-400',
    accentSoftBg: 'bg-teal-50/90 dark:bg-teal-500/12',
    accentBorder: 'border-teal-200/80 dark:border-teal-500/25',
    accentSolidBg: 'bg-teal-600 hover:bg-teal-700 text-white',
    accentGradient: 'from-teal-500 to-emerald-600',
    cardAccentClass: 'hover:border-teal-300/90 dark:hover:border-teal-500/40',
    dividerClass: 'border-teal-200/60 dark:border-teal-500/15',
    previewChromeClass: 'bg-teal-50/60 dark:bg-[#0B1718]',
  },
  dev: {
    key: 'dev',
    label: 'Developer Workbench',
    tagline: 'Fast formatting, encoding, hashing, and structured data transforms.',
    bgClass: 'tt-bg-dev',
    scopeClass: 'tt-theme-dev',
    guideLayout: 'pipeline',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    accentSoftBg: 'bg-indigo-50/90 dark:bg-indigo-500/12',
    accentBorder: 'border-indigo-200/80 dark:border-indigo-500/25',
    accentSolidBg: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    accentGradient: 'from-indigo-500 to-cyan-500',
    cardAccentClass: 'hover:border-indigo-300/90 dark:hover:border-indigo-500/40',
    dividerClass: 'border-indigo-200/60 dark:border-indigo-500/15',
    previewChromeClass: 'bg-slate-900 text-slate-100',
  },
  utility: {
    key: 'utility',
    label: 'Everyday Utility Studio',
    tagline: 'Instant text, QR, math, timing, and productivity micro-tools.',
    bgClass: 'tt-bg-utility',
    scopeClass: 'tt-theme-utility',
    guideLayout: 'blueprint',
    accentText: 'text-sky-700 dark:text-sky-400',
    accentSoftBg: 'bg-sky-50/90 dark:bg-sky-500/12',
    accentBorder: 'border-sky-200/80 dark:border-sky-500/25',
    accentSolidBg: 'bg-sky-600 hover:bg-sky-700 text-white',
    accentGradient: 'from-sky-500 to-indigo-500',
    cardAccentClass: 'hover:border-sky-300/90 dark:hover:border-sky-500/40',
    dividerClass: 'border-sky-200/60 dark:border-sky-500/15',
    previewChromeClass: 'bg-sky-50/60 dark:bg-[#0D1322]',
  },
  compiler: {
    key: 'compiler',
    label: 'Code & Graphics IDE',
    tagline: 'Compile Python, C, C++, and WebGL/GLUT directly in your workspace.',
    bgClass: 'tt-bg-compiler',
    scopeClass: 'tt-theme-compiler',
    guideLayout: 'pipeline',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    accentSoftBg: 'bg-indigo-50/90 dark:bg-indigo-500/12',
    accentBorder: 'border-indigo-200/80 dark:border-indigo-500/25',
    accentSolidBg: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    accentGradient: 'from-indigo-500 to-blue-600',
    cardAccentClass: 'hover:border-indigo-300/90 dark:hover:border-indigo-500/40',
    dividerClass: 'border-indigo-200/60 dark:border-indigo-500/15',
    previewChromeClass: 'bg-[#0A0F1D] text-slate-100',
  },
};

const DEV_TOOL_IDS = new Set([
  'json-formatter',
  'csv-json-converter',
  'base64-converter',
  'url-encoder',
  'uuid-generator',
  'hash-generator',
]);

const SECURITY_TOOL_IDS = new Set([
  'pdf-security',
  'password-generator',
  'password-strength',
  'random-number-generator',
  'image-metadata-remover',
]);

export function getToolVisualThemeKey(category?: string, toolId?: string): ToolVisualThemeKey {
  if (toolId === 'compiler') return 'compiler';
  if (toolId && DEV_TOOL_IDS.has(toolId)) return 'dev';
  if (toolId && SECURITY_TOOL_IDS.has(toolId)) return 'security';

  switch (category) {
    case 'page-tools':
    case 'organize':
    case 'optimize':
    case 'inspector':
    case 'pdf':
      return 'pdf';
    case 'convert-to-pdf':
    case 'convert-from-pdf':
    case 'office':
    case 'document-tools':
      return 'office';
    case 'image-tools':
    case 'image':
      return 'image';
    case 'design-tools':
    case 'design':
    case 'whiteboard':
      return 'design';
    case 'student-tools':
    case 'student':
      return 'student';
    case 'ocr':
      return 'ocr';
    case 'security':
      return 'security';
    case 'developer':
    case 'dev':
      return 'dev';
    case 'compiler':
      return 'compiler';
    case 'utilities':
    default:
      return 'utility';
  }
}

export function getToolVisualTheme(category?: string, toolId?: string): ToolVisualTheme {
  return THEMES[getToolVisualThemeKey(category, toolId)];
}

export function getThemeByKey(key: ToolVisualThemeKey): ToolVisualTheme {
  return THEMES[key] || THEMES.utility;
}
