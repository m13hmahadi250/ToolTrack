import type { CSSProperties } from 'react';

export interface UniqueToolBackgroundSpec {
  id: string;
  name: string;
  pattern:
    | 'grid'
    | 'dots'
    | 'diagonal'
    | 'crosshatch'
    | 'ledger'
    | 'pinstripe'
    | 'diamond'
    | 'blueprint'
    | 'checker'
    | 'rings'
    | 'dualDots'
    | 'plus';
  hueA: number;
  hueB: number;
  posA: [number, number];
  posB: [number, number];
  step: number;
  angle?: number;
}

/**
 * Hand-curated unique background specs for every non-whiteboard tool (62 unique tools).
 * Each entry combines distinct gradient anchor coordinates, complementary hue pairs,
 * pattern geometry, and cell scale so no two tools share the same background.
 */
const UNIQUE_SPECS: Record<string, Omit<UniqueToolBackgroundSpec, 'id'>> = {
  // PDF Page & Organize (8 unique)
  'normalize-pdf-page-size': { name: 'A4 Blueprint', pattern: 'blueprint', hueA: 348, hueB: 18, posA: [12, 4], posB: [90, 20], step: 42 },
  'organize-pdf': { name: 'Grid Sheet', pattern: 'grid', hueA: 342, hueB: 28, posA: [82, 0], posB: [10, 24], step: 34 },
  'merge-pdf': { name: 'Layered Stripes', pattern: 'diagonal', hueA: 355, hueB: 325, posA: [18, 0], posB: [88, 12], step: 26, angle: -40 },
  'split-pdf': { name: 'Cut Pinstripes', pattern: 'pinstripe', hueA: 8, hueB: 344, posA: [50, 0], posB: [92, 26], step: 30 },
  'rotate-pdf': { name: 'Orbital Rings', pattern: 'rings', hueA: 334, hueB: 16, posA: [86, 8], posB: [14, 18], step: 56 },
  'compress-pdf': { name: 'Compact Dots', pattern: 'dots', hueA: 14, hueB: 350, posA: [10, 0], posB: [85, 16], step: 18 },
  'flatten-pdf': { name: 'Flat Ledger', pattern: 'ledger', hueA: 358, hueB: 22, posA: [72, 2], posB: [16, 22], step: 28 },
  'clean-pdf': { name: 'Diamond Mesh', pattern: 'diamond', hueA: 338, hueB: 4, posA: [24, 6], posB: [80, 14], step: 32 },
  'pdf-edit': { name: 'Drafting Plus', pattern: 'plus', hueA: 346, hueB: 265, posA: [16, 0], posB: [90, 14], step: 38 },
  'pdf-inspector': { name: 'Fine Microgrid', pattern: 'grid', hueA: 328, hueB: 215, posA: [88, 4], posB: [10, 18], step: 20 },
  'pdf-compare': { name: 'Cross Compare', pattern: 'crosshatch', hueA: 352, hueB: 158, posA: [10, 4], posB: [90, 8], step: 30, angle: 45 },

  // Office & Document Conversion (8 unique)
  'images-to-pdf': { name: 'Gallery Dots', pattern: 'dualDots', hueA: 216, hueB: 192, posA: [14, 0], posB: [88, 12], step: 28 },
  'word-to-pdf': { name: 'Editorial Lines', pattern: 'ledger', hueA: 222, hueB: 204, posA: [84, 0], posB: [12, 16], step: 26 },
  'excel-to-pdf': { name: 'Sheet Matrix', pattern: 'grid', hueA: 208, hueB: 152, posA: [16, 2], posB: [88, 22], step: 28 },
  'text-to-pdf': { name: 'Type Pinstripe', pattern: 'pinstripe', hueA: 230, hueB: 200, posA: [50, 0], posB: [12, 24], step: 38 },
  'pdf-to-images': { name: 'Frame Checker', pattern: 'checker', hueA: 198, hueB: 228, posA: [82, 4], posB: [14, 20], step: 34 },
  'pdf-to-word': { name: 'Doc Diagonal', pattern: 'diagonal', hueA: 218, hueB: 244, posA: [12, 0], posB: [86, 14], step: 24, angle: 42 },
  'pdf-to-excel': { name: 'Cell Blueprint', pattern: 'blueprint', hueA: 194, hueB: 164, posA: [88, 2], posB: [12, 18], step: 36 },
  'pdf-to-text': { name: 'Plain Dots', pattern: 'dots', hueA: 212, hueB: 236, posA: [22, 4], posB: [82, 20], step: 24 },

  // Image Studio (6 unique)
  'image-background-remover': { name: 'Alpha Veil', pattern: 'checker', hueA: 160, hueB: 186, posA: [84, 0], posB: [14, 16], step: 26 },
  'image-converter': { name: 'Prism Diagonal', pattern: 'diagonal', hueA: 152, hueB: 198, posA: [16, 2], posB: [88, 18], step: 28, angle: -35 },
  'image-compressor': { name: 'Lens Dots', pattern: 'dots', hueA: 168, hueB: 142, posA: [52, 0], posB: [90, 22], step: 20 },
  'image-resizer': { name: 'Scale Blueprint', pattern: 'blueprint', hueA: 174, hueB: 150, posA: [10, 4], posB: [88, 16], step: 40 },
  'batch-image-processor': { name: 'Batch Diamond', pattern: 'diamond', hueA: 156, hueB: 192, posA: [86, 4], posB: [14, 22], step: 26 },
  'image-metadata-remover': { name: 'Clean Crosshatch', pattern: 'crosshatch', hueA: 178, hueB: 160, posA: [18, 0], posB: [84, 14], step: 32, angle: 30 },

  // Design Atelier (6 unique — excluding fullscreen Whiteboard)
  'image-background-changer': { name: 'Studio Swatch', pattern: 'dualDots', hueA: 266, hueB: 296, posA: [14, 2], posB: [88, 12], step: 24 },
  'image-cropper': { name: 'Golden Grid', pattern: 'grid', hueA: 274, hueB: 238, posA: [82, 0], posB: [16, 20], step: 38 },
  'image-watermark': { name: 'Stamp Weave', pattern: 'diagonal', hueA: 258, hueB: 286, posA: [22, 4], posB: [86, 18], step: 30, angle: -45 },
  'image-text': { name: 'Poster Lines', pattern: 'ledger', hueA: 280, hueB: 248, posA: [76, 0], posB: [12, 16], step: 32 },
  'image-color-picker': { name: 'Chroma Rings', pattern: 'rings', hueA: 292, hueB: 210, posA: [18, 4], posB: [88, 10], step: 64 },
  'image-info': { name: 'DPI Cross', pattern: 'plus', hueA: 262, hueB: 204, posA: [88, 2], posB: [14, 20], step: 32 },

  // Student & Academic Desk (4 unique)
  'assignment-pdf-maker': { name: 'Warm Notebook', pattern: 'ledger', hueA: 38, hueB: 24, posA: [14, 0], posB: [88, 14], step: 28 },
  'notes-to-pdf': { name: 'Study Graph', pattern: 'grid', hueA: 44, hueB: 28, posA: [86, 2], posB: [14, 18], step: 24 },
  'pdf-submission-compressor': { name: 'Submit Dots', pattern: 'dots', hueA: 32, hueB: 16, posA: [20, 4], posB: [84, 16], step: 22 },
  'image-submission-compressor': { name: 'Campus Diagonal', pattern: 'diagonal', hueA: 42, hueB: 158, posA: [82, 0], posB: [16, 18], step: 26, angle: 48 },

  // Security & OCR (5 unique)
  'pdf-security': { name: 'Vault Shield', pattern: 'diamond', hueA: 176, hueB: 202, posA: [14, 0], posB: [88, 14], step: 28 },
  'ocr-pdf': { name: 'Scan Beams', pattern: 'blueprint', hueA: 192, hueB: 214, posA: [50, 0], posB: [88, 18], step: 34 },
  'password-generator': { name: 'Cipher Hatch', pattern: 'crosshatch', hueA: 168, hueB: 210, posA: [82, 0], posB: [14, 16], step: 24, angle: 45 },
  'password-strength': { name: 'Entropy Rings', pattern: 'rings', hueA: 184, hueB: 154, posA: [18, 4], posB: [86, 14], step: 58 },
  'random-number-generator': { name: 'Stochastic Dots', pattern: 'dualDots', hueA: 172, hueB: 226, posA: [78, 2], posB: [18, 20], step: 26 },

  // Developer Workbench (6 unique)
  'json-formatter': { name: 'Syntax Grid', pattern: 'grid', hueA: 238, hueB: 196, posA: [84, 0], posB: [14, 14], step: 22 },
  'csv-json-converter': { name: 'Table Stripes', pattern: 'pinstripe', hueA: 248, hueB: 186, posA: [16, 0], posB: [88, 18], step: 26 },
  'base64-converter': { name: 'Stream Diagonal', pattern: 'diagonal', hueA: 228, hueB: 262, posA: [52, 0], posB: [12, 22], step: 20, angle: -48 },
  'url-encoder': { name: 'Route Plus', pattern: 'plus', hueA: 214, hueB: 256, posA: [88, 2], posB: [12, 16], step: 34 },
  'uuid-generator': { name: 'Token Matrix', pattern: 'dualDots', hueA: 242, hueB: 202, posA: [14, 4], posB: [84, 18], step: 22 },
  'hash-generator': { name: 'Digest Diamond', pattern: 'diamond', hueA: 254, hueB: 190, posA: [82, 0], posB: [18, 14], step: 24 },

  // Text & Writing Utilities (5 unique)
  'text-utilities': { name: 'Studio Margin', pattern: 'ledger', hueA: 204, hueB: 236, posA: [14, 2], posB: [86, 12], step: 30 },
  'word-counter': { name: 'Ruler Dots', pattern: 'dots', hueA: 198, hueB: 224, posA: [82, 0], posB: [14, 18], step: 24 },
  'text-case-converter': { name: 'Case Diagonal', pattern: 'diagonal', hueA: 210, hueB: 252, posA: [20, 0], posB: [84, 20], step: 28, angle: 36 },
  'text-diff-checker': { name: 'Diff Split', pattern: 'pinstripe', hueA: 162, hueB: 346, posA: [12, 4], posB: [88, 4], step: 34 },
  'markdown-editor': { name: 'Prose Blueprint', pattern: 'blueprint', hueA: 216, hueB: 246, posA: [78, 0], posB: [16, 18], step: 44 },

  // QR, Calculators, Time & Productivity (10 unique)
  'qr-code-generator': { name: 'QR Matrix', pattern: 'checker', hueA: 202, hueB: 240, posA: [18, 0], posB: [88, 16], step: 22 },
  'qr-code-scanner': { name: 'Scanner Reticle', pattern: 'plus', hueA: 190, hueB: 218, posA: [50, 0], posB: [86, 22], step: 30 },
  'calculator': { name: 'Key Grid', pattern: 'grid', hueA: 208, hueB: 266, posA: [84, 0], posB: [14, 20], step: 32 },
  'unit-converter': { name: 'Scale Lines', pattern: 'pinstripe', hueA: 196, hueB: 168, posA: [14, 2], posB: [88, 16], step: 22 },
  'percentage-calculator': { name: 'Ratio Rings', pattern: 'rings', hueA: 220, hueB: 184, posA: [84, 6], posB: [12, 16], step: 52 },
  'date-calculator': { name: 'Calendar Grid', pattern: 'blueprint', hueA: 206, hueB: 32, posA: [12, 2], posB: [86, 14], step: 38 },
  'timer-stopwatch': { name: 'Chrono Rings', pattern: 'rings', hueA: 188, hueB: 238, posA: [50, 0], posB: [88, 22], step: 46 },
  'file-info-inspector': { name: 'Inspect Crosshatch', pattern: 'crosshatch', hueA: 200, hueB: 228, posA: [16, 4], posB: [86, 12], step: 28, angle: 40 },
  'aspect-ratio-calculator': { name: 'Ratio Frame', pattern: 'blueprint', hueA: 226, hueB: 274, posA: [86, 0], posB: [14, 18], step: 46 },
  'color-converter': { name: 'Spectrum Aura', pattern: 'dualDots', hueA: 298, hueB: 188, posA: [12, 0], posB: [90, 12], step: 26 },

  // Compiler IDE (1 unique, subtle & focused for coding)
  compiler: { name: 'IDE Matrix', pattern: 'dots', hueA: 234, hueB: 202, posA: [18, 0], posB: [84, 0], step: 28 },
};

function buildPattern(
  pattern: UniqueToolBackgroundSpec['pattern'],
  lineColor: string,
  lineColorStrong: string,
  step: number,
  angle = 45
): { image: string; size: string } {
  switch (pattern) {
    case 'grid':
      return {
        image: `linear-gradient(to right, ${lineColor} 1px, transparent 1px), linear-gradient(to bottom, ${lineColor} 1px, transparent 1px)`,
        size: `${step}px ${step}px, ${step}px ${step}px`,
      };
    case 'blueprint':
      return {
        image: `linear-gradient(to right, ${lineColorStrong} 1px, transparent 1px), linear-gradient(to bottom, ${lineColorStrong} 1px, transparent 1px), linear-gradient(to right, ${lineColor} 1px, transparent 1px), linear-gradient(to bottom, ${lineColor} 1px, transparent 1px)`,
        size: `${step * 2}px ${step * 2}px, ${step * 2}px ${step * 2}px, ${step / 2}px ${step / 2}px, ${step / 2}px ${step / 2}px`,
      };
    case 'dots':
      return {
        image: `radial-gradient(${lineColorStrong} 1.1px, transparent 1.1px)`,
        size: `${step}px ${step}px`,
      };
    case 'dualDots':
      return {
        image: `radial-gradient(${lineColorStrong} 1.15px, transparent 1.15px), radial-gradient(${lineColor} 1px, transparent 1px)`,
        size: `${step}px ${step}px, ${step * 2}px ${step * 2}px`,
      };
    case 'diagonal':
      return {
        image: `repeating-linear-gradient(${angle}deg, ${lineColor} 0px, ${lineColor} 1px, transparent 1px, transparent ${step}px)`,
        size: '100% 100%',
      };
    case 'crosshatch':
      return {
        image: `repeating-linear-gradient(${angle}deg, ${lineColor} 0px, ${lineColor} 1px, transparent 1px, transparent ${step}px), repeating-linear-gradient(${-angle}deg, ${lineColor} 0px, ${lineColor} 1px, transparent 1px, transparent ${step}px)`,
        size: '100% 100%, 100% 100%',
      };
    case 'ledger':
      return {
        image: `linear-gradient(to bottom, transparent ${step - 1}px, ${lineColorStrong} ${step}px)`,
        size: `100% ${step}px`,
      };
    case 'pinstripe':
      return {
        image: `linear-gradient(to right, transparent ${step - 1}px, ${lineColorStrong} ${step}px)`,
        size: `${step}px 100%`,
      };
    case 'diamond':
      return {
        image: `linear-gradient(45deg, ${lineColor} 25%, transparent 25%), linear-gradient(-45deg, ${lineColor} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${lineColor} 75%), linear-gradient(-45deg, transparent 75%, ${lineColor} 75%)`,
        size: `${step}px ${step}px, ${step}px ${step}px, ${step}px ${step}px, ${step}px ${step}px`,
      };
    case 'checker':
      return {
        image: `linear-gradient(45deg, ${lineColor} 25%, transparent 25%, transparent 75%, ${lineColor} 75%), linear-gradient(45deg, ${lineColor} 25%, transparent 25%, transparent 75%, ${lineColor} 75%)`,
        size: `${step}px ${step}px, ${step}px ${step}px`,
      };
    case 'rings':
      return {
        image: `repeating-radial-gradient(circle at 82% 8%, transparent 0px, transparent ${step - 2}px, ${lineColor} ${step - 1}px, transparent ${step}px)`,
        size: '100% 100%',
      };
    case 'plus':
    default:
      return {
        image: `radial-gradient(circle, ${lineColorStrong} 1px, transparent 1.2px), linear-gradient(to right, ${lineColor} 1px, transparent 1px), linear-gradient(to bottom, ${lineColor} 1px, transparent 1px)`,
        size: `${step}px ${step}px, ${step * 2}px ${step * 2}px, ${step * 2}px ${step * 2}px`,
      };
  }
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const PATTERN_LIST: UniqueToolBackgroundSpec['pattern'][] = [
  'grid',
  'dots',
  'diagonal',
  'crosshatch',
  'ledger',
  'pinstripe',
  'diamond',
  'blueprint',
  'checker',
  'rings',
  'dualDots',
  'plus',
];

export function getUniqueToolBackgroundStyle(
  toolId: string | null | undefined,
  isDark: boolean
): CSSProperties | undefined {
  if (!toolId || toolId === 'whiteboard') return undefined;

  const explicit = UNIQUE_SPECS[toolId];
  const h = hashId(toolId);

  const spec: Omit<UniqueToolBackgroundSpec, 'id'> = explicit || {
    name: 'Custom Studio',
    pattern: PATTERN_LIST[h % PATTERN_LIST.length],
    hueA: h % 360,
    hueB: (h + 48) % 360,
    posA: [10 + (h % 30), h % 12],
    posB: [72 + (h % 22), 8 + (h % 18)],
    step: 22 + (h % 20),
    angle: 30 + (h % 30),
  };

  const bgBase = isDark
    ? `hsl(${spec.hueA} 28% 5.2%)`
    : `hsl(${spec.hueA} 42% 98.2%)`;

  const glowA = isDark
    ? `hsla(${spec.hueA}, 68%, 54%, 0.11)`
    : `hsla(${spec.hueA}, 76%, 56%, 0.068)`;

  const glowB = isDark
    ? `hsla(${spec.hueB}, 64%, 52%, 0.075)`
    : `hsla(${spec.hueB}, 72%, 54%, 0.048)`;

  const lineColor = isDark
    ? `hsla(${spec.hueA}, 48%, 72%, 0.028)`
    : `hsla(${spec.hueA}, 42%, 32%, 0.026)`;

  const lineColorStrong = isDark
    ? `hsla(${spec.hueA}, 54%, 74%, 0.052)`
    : `hsla(${spec.hueA}, 44%, 34%, 0.046)`;

  const pat = buildPattern(spec.pattern, lineColor, lineColorStrong, spec.step, spec.angle);

  return {
    backgroundColor: bgBase,
    backgroundImage: `radial-gradient(ellipse 64% 44% at ${spec.posA[0]}% ${spec.posA[1]}%, ${glowA} 0%, transparent 66%), radial-gradient(ellipse 52% 38% at ${spec.posB[0]}% ${spec.posB[1]}%, ${glowB} 0%, transparent 68%), ${pat.image}`,
    backgroundSize: `100% 100%, 100% 100%, ${pat.size}`,
  };
}

export function getUniqueToolBackgroundName(toolId?: string | null): string | null {
  if (!toolId || toolId === 'whiteboard') return null;
  return UNIQUE_SPECS[toolId]?.name || null;
}
