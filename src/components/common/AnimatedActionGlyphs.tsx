import React from 'react';

export type AnimatedGlyphName =
  | 'home'
  | 'all-tools'
  | 'whiteboard'
  | 'compiler'
  | 'student'
  | 'search'
  | 'favorites'
  | 'theme'
  | 'download'
  | 'upload'
  | 'compress'
  | 'merge'
  | 'split'
  | 'convert'
  | 'rotate'
  | 'resize'
  | 'upscale'
  | 'remove-bg'
  | 'generate'
  | 'copy'
  | 'delete'
  | 'save'
  | 'reset'
  | 'run'
  | 'stop'
  | 'export'
  | 'undo'
  | 'redo'
  | 'inspect'
  | 'lock'
  | 'unlock'
  | 'arrow-right'
  | 'arrow-up-right'
  | 'arrow-left'
  | 'arrow-up'
  | 'plus'
  | 'check'
  | 'layers'
  | 'clock'
  | 'eye'
  | 'grid'
  | 'templates'
  | 'present'
  | 'maximize'
  | 'minimize'
  | 'help'
  | 'package'
  | 'settings';

export type GlyphVisualState = 'idle' | 'processing' | 'success' | 'error';

interface AnimatedActionGlyphProps {
  name: AnimatedGlyphName;
  className?: string;
  /** Controlled visual state (used for Run, Copy, Save, Download, Theme, Favorites, etc.) */
  active?: boolean;
  state?: GlyphVisualState;
  size?: number;
}

/**
 * Expressive miniature animated SVG illustrations (18–24px) beside button labels.
 * Animations are bold, clearly noticeable (420–680ms), GPU-friendly, and triggered on
 * parent hover/focus-visible (`.group/tt` or `.tt-glyph-host`) or stateful transitions.
 * Respects `prefers-reduced-motion`.
 */
export const AnimatedActionGlyph: React.FC<AnimatedActionGlyphProps> = ({
  name,
  className = '',
  active = false,
  state = 'idle',
  size = 19,
}) => {
  const baseProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    'data-glyph': name,
    'data-active': active ? 'true' : undefined,
    'data-state': state,
    className: `tt-glyph tt-glyph-${name} shrink-0 overflow-visible ${className}`,
  };

  // Expressive animated checkmark draw overlay for action completion
  if (
    state === 'success' &&
    [
      'copy',
      'save',
      'download',
      'run',
      'generate',
      'merge',
      'split',
      'compress',
      'convert',
      'export',
      'upload',
      'remove-bg',
      'resize',
      'rotate',
      'upscale',
    ].includes(name)
  ) {
    return (
      <svg
        {...baseProps}
        data-glyph="check"
        className={`tt-glyph tt-glyph-check tt-glyph-state-enter shrink-0 overflow-visible ${className}`}
      >
        <circle className="tt-g-check-ring" cx="12" cy="12" r="9.5" opacity="0.24" fill="currentColor" stroke="none" />
        <path className="tt-g-check-path" d="M7 12.5L10.3 15.8L17.2 8.6" strokeWidth="2.5" />
      </svg>
    );
  }

  // Smooth inline processing spinner for stateful action buttons
  if (
    state === 'processing' &&
    [
      'run',
      'download',
      'upload',
      'compress',
      'merge',
      'split',
      'convert',
      'export',
      'save',
      'generate',
      'remove-bg',
      'resize',
      'rotate',
      'upscale',
    ].includes(name)
  ) {
    return (
      <svg {...baseProps} data-glyph="processing" className={`tt-glyph tt-glyph-spin shrink-0 ${className}`}>
        <circle cx="12" cy="12" r="8.8" opacity="0.25" strokeWidth="2.3" />
        <path d="M12 3.2a8.8 8.8 0 0 1 8.8 8.8" strokeWidth="2.4" />
      </svg>
    );
  }

  switch (name) {
    /* -------------------- HOMEPAGE & NAVIGATION -------------------- */
    case 'home':
      return (
        <svg {...baseProps}>
          <path className="tt-g-home-roof" d="M2.5 11L12 2.8l9.5 8.2" strokeWidth="2.2" />
          <path
            className="tt-g-home-body"
            d="M5 10.2V19.6a1.4 1.4 0 0 0 1.4 1.4h11.2a1.4 1.4 0 0 0 1.4-1.4v-9.4"
            fill="currentColor"
            fillOpacity="0.12"
          />
          <path className="tt-g-home-door" d="M9.6 21v-5.8h4.8V21" fill="currentColor" fillOpacity="0.26" />
        </svg>
      );

    case 'all-tools':
      return (
        <svg {...baseProps}>
          <rect className="tt-g-grid-1" x="3" y="3" width="7.2" height="7.2" rx="2" fill="currentColor" fillOpacity="0.22" />
          <rect className="tt-g-grid-2" x="13.8" y="3" width="7.2" height="7.2" rx="2" fill="currentColor" fillOpacity="0.1" />
          <rect className="tt-g-grid-3" x="3" y="13.8" width="7.2" height="7.2" rx="2" fill="currentColor" fillOpacity="0.1" />
          <rect className="tt-g-grid-4" x="13.8" y="13.8" width="7.2" height="7.2" rx="2" fill="currentColor" fillOpacity="0.28" />
        </svg>
      );

    case 'whiteboard':
      return (
        <svg {...baseProps}>
          <rect x="2.5" y="3.5" width="19" height="14.5" rx="2.6" fill="currentColor" fillOpacity="0.08" />
          <path d="M7.5 21.2h9" opacity="0.6" />
          <path
            className="tt-g-wb-stroke"
            d="M5.8 14c2-4.2 4.2 2.2 6.5-2.6 1.5-3 3.2-1.2 4.8-.4"
            strokeWidth="2.1"
          />
          <g className="tt-g-wb-pen">
            <path d="M16.2 10.6l3.4-3.4" strokeWidth="2.3" />
            <circle cx="15.8" cy="11" r="1.25" fill="currentColor" stroke="none" />
          </g>
        </svg>
      );

    case 'compiler':
      return (
        <svg {...baseProps}>
          <path className="tt-g-code-l" d="M8 6.5L2.5 12 8 17.5" strokeWidth="2.2" />
          <path className="tt-g-code-r" d="M16 6.5L21.5 12 16 17.5" strokeWidth="2.2" />
          <line className="tt-g-code-line-1" x1="9.2" y1="9.5" x2="14.8" y2="9.5" strokeWidth="1.7" opacity="0.7" />
          <line className="tt-g-code-line-2" x1="9.2" y1="14.5" x2="13.2" y2="14.5" strokeWidth="1.7" opacity="0.7" />
          <line className="tt-g-code-cursor" x1="12" y1="6.2" x2="12" y2="17.8" strokeWidth="2.1" />
        </svg>
      );

    case 'student':
      return (
        <svg {...baseProps}>
          <path
            d="M12 6.5C9.8 5 6.4 4.7 3.5 5.6v13c2.9-.9 6.3-.6 8.5 1 2.2-1.6 5.6-1.9 8.5-1v-13c-2.9-.9-6.3-.6-8.5 1z"
            fill="currentColor"
            fillOpacity="0.1"
          />
          <line x1="12" y1="6.5" x2="12" y2="19.6" opacity="0.75" />
          <path
            className="tt-g-book-page"
            d="M12 7c2.3-1.4 5-1.5 7.4-.6v11.6c-2.4-.9-5.1-.8-7.4.6z"
            fill="currentColor"
            fillOpacity="0.28"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <line className="tt-g-book-line" x1="14" y1="10.2" x2="17.6" y2="9.6" strokeWidth="1.2" opacity="0.75" />
          <line className="tt-g-book-line" x1="14" y1="13.2" x2="17.6" y2="12.6" strokeWidth="1.2" opacity="0.75" />
        </svg>
      );

    case 'search':
      return (
        <svg {...baseProps}>
          <g className="tt-g-search-lens">
            <circle cx="10.6" cy="10.6" r="6.6" fill="currentColor" fillOpacity="0.12" />
            <path d="M15.6 15.6L20.8 20.8" strokeWidth="2.4" />
            <path className="tt-g-search-glint" d="M7.8 8.6a3.8 3.8 0 0 1 3.3-1.8" strokeWidth="1.8" />
          </g>
          <circle className="tt-g-search-ping" cx="10.6" cy="10.6" r="6.6" opacity="0" strokeWidth="1.5" />
        </svg>
      );

    case 'favorites':
      return (
        <svg {...baseProps}>
          <path
            className={`tt-g-star-body ${active ? 'tt-g-star-filled' : ''}`}
            d="M12 2.8l2.8 5.65 6.24.9-4.52 4.4 1.07 6.2L12 17.02l-5.59 2.93 1.07-6.2-4.52-4.4 6.24-.9L12 2.8z"
            fill={active ? 'currentColor' : 'currentColor'}
            fillOpacity={active ? 1 : 0.14}
          />
          <circle className="tt-g-star-spark-1" cx="4" cy="4.4" r="1.4" fill="currentColor" stroke="none" />
          <circle className="tt-g-star-spark-2" cx="20.2" cy="4.8" r="1.25" fill="currentColor" stroke="none" />
          <circle className="tt-g-star-spark-3" cx="19.5" cy="19.5" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'theme':
      return (
        <svg {...baseProps}>
          <g className={`tt-g-theme-sun ${active ? 'is-dark' : ''}`}>
            <circle cx="12" cy="12" r="4.6" fill="currentColor" fillOpacity="0.26" />
            <line x1="12" y1="2" x2="12" y2="4.6" strokeWidth="2.1" />
            <line x1="12" y1="19.4" x2="12" y2="22" strokeWidth="2.1" />
            <line x1="2" y1="12" x2="4.6" y2="12" strokeWidth="2.1" />
            <line x1="19.4" y1="12" x2="22" y2="12" strokeWidth="2.1" />
            <line x1="4.9" y1="4.9" x2="6.8" y2="6.8" strokeWidth="2.1" />
            <line x1="17.2" y1="17.2" x2="19.1" y2="19.1" strokeWidth="2.1" />
            <line x1="19.1" y1="4.9" x2="17.2" y2="6.8" strokeWidth="2.1" />
            <line x1="6.8" y1="17.2" x2="4.9" y2="19.1" strokeWidth="2.1" />
          </g>
          <path
            className={`tt-g-theme-moon ${active ? 'is-dark' : ''}`}
            d="M20.5 14.8A8.6 8.6 0 1 1 9.2 3.5a6.8 6.8 0 0 0 11.3 11.3z"
            fill="currentColor"
            fillOpacity="0.24"
          />
        </svg>
      );

    /* -------------------- TOOL ACTION BUTTONS -------------------- */
    case 'download':
      return (
        <svg {...baseProps}>
          <g className="tt-g-dl-arrow">
            <line x1="12" y1="3.2" x2="12" y2="15" strokeWidth="2.3" />
            <path d="M6.8 10.2L12 15.5l5.2-5.3" strokeWidth="2.3" />
          </g>
          <path className="tt-g-dl-tray" d="M3.5 16.5v2.2A2 2 0 0 0 5.5 20.7h13a2 2 0 0 0 2-2v-2.2" strokeWidth="2.1" />
          <line className="tt-g-dl-fill" x1="6" y1="18.2" x2="18" y2="18.2" strokeWidth="2.4" opacity="0" />
        </svg>
      );

    case 'upload':
      return (
        <svg {...baseProps}>
          <path className="tt-g-ul-tray" d="M3.5 16.5v2.2A2 2 0 0 0 5.5 20.7h13a2 2 0 0 0 2-2v-2.2" strokeWidth="2.1" />
          <g className="tt-g-ul-arrow">
            <line x1="12" y1="15.8" x2="12" y2="3.8" strokeWidth="2.3" />
            <path d="M6.8 8.8L12 3.6l5.2 5.2" strokeWidth="2.3" />
          </g>
        </svg>
      );

    case 'compress':
      return (
        <svg {...baseProps}>
          <g className="tt-g-comp-tl">
            <path d="M3.8 3.8l5.8 5.8" strokeWidth="2.2" />
            <path d="M9.6 5.2v4.4H5.2" strokeWidth="2.2" />
          </g>
          <g className="tt-g-comp-br">
            <path d="M20.2 20.2l-5.8-5.8" strokeWidth="2.2" />
            <path d="M14.4 18.8v-4.4h4.4" strokeWidth="2.2" />
          </g>
          <rect
            className="tt-g-comp-core"
            x="9"
            y="9"
            width="6"
            height="6"
            rx="1.4"
            fill="currentColor"
            fillOpacity="0.28"
            strokeWidth="1.7"
          />
        </svg>
      );

    case 'merge':
      return (
        <svg {...baseProps}>
          <rect className="tt-g-merge-l" x="2.8" y="3.8" width="8.2" height="11.5" rx="1.6" fill="currentColor" fillOpacity="0.16" />
          <rect className="tt-g-merge-r" x="13" y="8.7" width="8.2" height="11.5" rx="1.6" fill="currentColor" fillOpacity="0.28" />
        </svg>
      );

    case 'split':
      return (
        <svg {...baseProps}>
          <path
            className="tt-g-split-l"
            d="M10.8 4H5.8a1.7 1.7 0 0 0-1.7 1.7v12.6A1.7 1.7 0 0 0 5.8 20h5"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <path
            className="tt-g-split-r"
            d="M13.2 4h5a1.7 1.7 0 0 1 1.7 1.7v12.6a1.7 1.7 0 0 1-1.7 1.7h-5"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <line className="tt-g-split-line" x1="12" y1="2.2" x2="12" y2="21.8" strokeDasharray="2.5 2.5" strokeWidth="2" />
        </svg>
      );

    case 'convert':
      return (
        <svg {...baseProps}>
          <g className="tt-g-conv-top">
            <path d="M4.2 8.6h14.6" strokeWidth="2.2" />
            <path d="M14.8 4.6L19 8.6l-4.2 4" strokeWidth="2.2" />
          </g>
          <g className="tt-g-conv-bot">
            <path d="M19.8 15.4H5.2" strokeWidth="2.2" />
            <path d="M9.2 11.4L5 15.4l4.2 4" strokeWidth="2.2" />
          </g>
        </svg>
      );

    case 'rotate':
      return (
        <svg {...baseProps}>
          <g className="tt-g-rot-doc">
            <rect x="6.5" y="4.5" width="11" height="15" rx="2" fill="currentColor" fillOpacity="0.16" />
            <line x1="9.2" y1="9.2" x2="14.8" y2="9.2" strokeWidth="1.7" />
            <line x1="9.2" y1="13.2" x2="13.2" y2="13.2" strokeWidth="1.7" />
          </g>
          <path className="tt-g-rot-arc" d="M20.2 9A8.5 8.5 0 0 0 14 3.8" strokeWidth="2" />
        </svg>
      );

    case 'resize':
      return (
        <svg {...baseProps}>
          <rect className="tt-g-res-box" x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" fillOpacity="0.2" />
          <path className="tt-g-res-tl" d="M3.5 9V3.5H9" strokeWidth="2.2" />
          <path className="tt-g-res-br" d="M20.5 15v5.5H15" strokeWidth="2.2" />
        </svg>
      );

    case 'upscale':
      return (
        <svg {...baseProps}>
          <rect x="3.5" y="9.8" width="10.2" height="10.2" rx="1.8" fill="currentColor" fillOpacity="0.14" opacity="0.7" />
          <g className="tt-g-up-arrow">
            <path d="M12.5 11.5L20 4" strokeWidth="2.3" />
            <path d="M14 4h6v6" strokeWidth="2.3" />
          </g>
          <circle className="tt-g-up-spark" cx="18.6" cy="17.8" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'remove-bg':
      return (
        <svg {...baseProps}>
          <rect x="3" y="4" width="18" height="16" rx="2.2" opacity="0.5" strokeDasharray="3 2" />
          <circle cx="12" cy="9.8" r="2.8" fill="currentColor" fillOpacity="0.3" />
          <path d="M7.2 18a4.8 4.8 0 0 1 9.6 0" fill="currentColor" fillOpacity="0.26" />
          <line className="tt-g-bg-scan" x1="2.8" y1="5.5" x2="21.2" y2="5.5" strokeWidth="2.3" />
        </svg>
      );

    case 'generate':
      return (
        <svg {...baseProps}>
          <path
            className="tt-g-gen-core"
            d="M12 2.8l2.2 5.7 5.7 2.2-5.7 2.2L12 18.6l-2.2-5.7L4.1 10.7l5.7-2.2L12 2.8z"
            fill="currentColor"
            fillOpacity="0.28"
          />
          <circle className="tt-g-gen-dot-1" cx="19" cy="18.5" r="1.5" fill="currentColor" stroke="none" />
          <circle className="tt-g-gen-dot-2" cx="4.8" cy="18.5" r="1.3" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'copy':
      return (
        <svg {...baseProps}>
          <rect className="tt-g-copy-back" x="4" y="4" width="11" height="13" rx="2" opacity="0.72" />
          <rect className="tt-g-copy-front" x="9" y="7" width="11" height="13" rx="2" fill="currentColor" fillOpacity="0.24" />
        </svg>
      );

    case 'delete':
      return (
        <svg {...baseProps}>
          <g className="tt-g-del-lid">
            <path d="M4 7h16" strokeWidth="2.1" />
            <path d="M9.2 7V4.6a1.1 1.1 0 0 1 1.1-1.1h3.4a1.1 1.1 0 0 1 1.1 1.1V7" />
          </g>
          <path d="M6.4 7l.9 12a1.7 1.7 0 0 0 1.7 1.6h6a1.7 1.7 0 0 0 1.7-1.6L17.6 7" fill="currentColor" fillOpacity="0.12" />
          <g className="tt-g-del-inner">
            <line x1="10.1" y1="10.8" x2="10.1" y2="16.4" strokeWidth="1.8" />
            <line x1="13.9" y1="10.8" x2="13.9" y2="16.4" strokeWidth="1.8" />
          </g>
        </svg>
      );

    case 'save':
      return (
        <svg {...baseProps}>
          <path
            className="tt-g-save-body"
            d="M4.8 4h11.4L20 7.8V19a1.6 1.6 0 0 1-1.6 1.6H4.8A1.6 1.6 0 0 1 3.2 19V5.6A1.6 1.6 0 0 1 4.8 4z"
            fill="currentColor"
            fillOpacity="0.14"
          />
          <path className="tt-g-save-slot" d="M7.5 4v5h7V4" />
          <rect className="tt-g-save-card" x="6.8" y="13" width="9.6" height="7.6" rx="1.2" fill="currentColor" fillOpacity="0.28" />
        </svg>
      );

    case 'reset':
      return (
        <svg {...baseProps}>
          <g className="tt-g-reset-spin">
            <path d="M4 12a8 8 0 1 0 2.5-5.8L4 9" strokeWidth="2.1" />
            <path d="M4 4v5h5" strokeWidth="2.1" />
          </g>
        </svg>
      );

    case 'run':
      return (
        <svg {...baseProps}>
          <path className="tt-g-run-tri" d="M6.5 4.8L19.2 12 6.5 19.2V4.8z" fill="currentColor" fillOpacity="0.34" strokeWidth="2.1" />
        </svg>
      );

    case 'stop':
      return (
        <svg {...baseProps}>
          <rect className="tt-g-stop-sq" x="5.5" y="5.5" width="13" height="13" rx="2.4" fill="currentColor" fillOpacity="0.35" strokeWidth="2.1" />
        </svg>
      );

    case 'export':
      return (
        <svg {...baseProps}>
          <path d="M13 4.2H5.8A1.7 1.7 0 0 0 4.1 5.9v12.2a1.7 1.7 0 0 0 1.7 1.7h12.2a1.7 1.7 0 0 0 1.7-1.7V11" />
          <g className="tt-g-exp-arrow">
            <path d="M12 12L20.4 3.6" strokeWidth="2.3" />
            <path d="M14.6 3.6h5.8v5.8" strokeWidth="2.3" />
          </g>
        </svg>
      );

    case 'undo':
      return (
        <svg {...baseProps}>
          <g className="tt-g-undo-arc">
            <path d="M9.2 14.5L4.2 9.5l5-5" strokeWidth="2.2" />
            <path d="M4.2 9.5h9.5a5.5 5.5 0 1 1 0 11H11" strokeWidth="2.1" />
          </g>
        </svg>
      );

    case 'redo':
      return (
        <svg {...baseProps}>
          <g className="tt-g-redo-arc">
            <path d="M14.8 14.5l5-5-5-5" strokeWidth="2.2" />
            <path d="M19.8 9.5h-9.5a5.5 5.5 0 1 0 0 11H13" strokeWidth="2.1" />
          </g>
        </svg>
      );

    case 'inspect':
      return (
        <svg {...baseProps}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="currentColor" fillOpacity="0.1" />
          <line className="tt-g-insp-beam" x1="6" y1="8.5" x2="18" y2="8.5" strokeWidth="2.3" />
          <line x1="7.5" y1="14.5" x2="14.5" y2="14.5" opacity="0.7" />
        </svg>
      );

    case 'lock':
      return (
        <svg {...baseProps}>
          <rect x="4.5" y="10.8" width="15" height="9.6" rx="2.2" fill="currentColor" fillOpacity="0.2" />
          <path className="tt-g-lock-shackle" d="M7.8 10.8V7.6a4.2 4.2 0 0 1 8.4 0v3.2" />
          <circle cx="12" cy="15.6" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'unlock':
      return (
        <svg {...baseProps}>
          <rect x="4.5" y="10.8" width="15" height="9.6" rx="2.2" fill="currentColor" fillOpacity="0.2" />
          <path className="tt-g-unlock-shackle" d="M7.8 10.8V7.6a4.2 4.2 0 0 1 7.8-1.8" />
          <circle cx="12" cy="15.6" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'arrow-right':
      return (
        <svg {...baseProps}>
          <g className="tt-g-ar-r">
            <line x1="4.5" y1="12" x2="19" y2="12" strokeWidth="2.2" />
            <path d="M13 6l6 6-6 6" strokeWidth="2.2" />
          </g>
        </svg>
      );

    case 'arrow-up-right':
      return (
        <svg {...baseProps}>
          <g className="tt-g-ar-ur">
            <line x1="6.5" y1="17.5" x2="17.5" y2="6.5" strokeWidth="2.2" />
            <path d="M9 6.5h8.5V15" strokeWidth="2.2" />
          </g>
        </svg>
      );

    case 'arrow-left':
      return (
        <svg {...baseProps}>
          <g className="tt-g-ar-l">
            <line x1="19.5" y1="12" x2="5" y2="12" strokeWidth="2.2" />
            <path d="M11 6l-6 6 6 6" strokeWidth="2.2" />
          </g>
        </svg>
      );

    case 'arrow-up':
      return (
        <svg {...baseProps}>
          <g className="tt-g-ar-u">
            <line x1="12" y1="19.5" x2="12" y2="5" strokeWidth="2.2" />
            <path d="M6 11l6-6 6 6" strokeWidth="2.2" />
          </g>
        </svg>
      );

    case 'plus':
      return (
        <svg {...baseProps}>
          <g className="tt-g-plus">
            <line x1="12" y1="4.5" x2="12" y2="19.5" strokeWidth="2.3" />
            <line x1="4.5" y1="12" x2="19.5" y2="12" strokeWidth="2.3" />
          </g>
        </svg>
      );

    case 'check':
      return (
        <svg {...baseProps}>
          <path className="tt-g-check-path" d="M4.5 12.5L9.5 17.5 19.5 6.8" strokeWidth="2.4" />
        </svg>
      );

    case 'layers':
      return (
        <svg {...baseProps}>
          <path className="tt-g-layer-top" d="M12 3.5L3 8.2 12 13l9-4.8L12 3.5z" fill="currentColor" fillOpacity="0.24" />
          <path className="tt-g-layer-mid" d="M3 12.5L12 17.2l9-4.7" />
          <path className="tt-g-layer-bot" d="M3 16.8L12 21.2l9-4.4" opacity="0.75" />
        </svg>
      );

    case 'clock':
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="8.8" fill="currentColor" fillOpacity="0.1" />
          <line className="tt-g-clk-hand" x1="12" y1="12" x2="12" y2="6.8" strokeWidth="2.1" />
          <line x1="12" y1="12" x2="15.8" y2="14" strokeWidth="2" />
        </svg>
      );

    case 'eye':
      return (
        <svg {...baseProps}>
          <path d="M2.2 12s4-6.8 9.8-6.8S21.8 12 21.8 12s-4 6.8-9.8 6.8S2.2 12 2.2 12z" fill="currentColor" fillOpacity="0.12" />
          <circle className="tt-g-eye-pupil" cx="12" cy="12" r="3" fill="currentColor" fillOpacity="0.35" />
        </svg>
      );

    case 'grid':
      return (
        <svg {...baseProps}>
          <circle className="tt-g-dot-1" cx="6" cy="6" r="1.6" fill="currentColor" stroke="none" />
          <circle className="tt-g-dot-2" cx="12" cy="6" r="1.6" fill="currentColor" stroke="none" />
          <circle className="tt-g-dot-3" cx="18" cy="6" r="1.6" fill="currentColor" stroke="none" />
          <circle className="tt-g-dot-2" cx="6" cy="12" r="1.6" fill="currentColor" stroke="none" />
          <circle className="tt-g-dot-4" cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
          <circle className="tt-g-dot-3" cx="18" cy="12" r="1.6" fill="currentColor" stroke="none" />
          <circle className="tt-g-dot-3" cx="6" cy="18" r="1.6" fill="currentColor" stroke="none" />
          <circle className="tt-g-dot-4" cx="12" cy="18" r="1.6" fill="currentColor" stroke="none" />
          <circle className="tt-g-dot-1" cx="18" cy="18" r="1.6" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'templates':
      return (
        <svg {...baseProps}>
          <rect className="tt-g-tpl-1" x="3.2" y="4" width="7.8" height="6.8" rx="1.5" fill="currentColor" fillOpacity="0.26" />
          <rect className="tt-g-tpl-2" x="13" y="4" width="7.8" height="16" rx="1.5" fill="currentColor" fillOpacity="0.16" />
          <rect className="tt-g-tpl-3" x="3.2" y="13.2" width="7.8" height="6.8" rx="1.5" />
        </svg>
      );

    case 'present':
      return (
        <svg {...baseProps}>
          <rect x="2.5" y="3.8" width="19" height="13.4" rx="2.2" fill="currentColor" fillOpacity="0.12" />
          <path className="tt-g-run-tri" d="M10 8l5.5 2.5L10 13V8z" fill="currentColor" strokeWidth="1.4" />
          <path d="M8.8 20.8l3.2-3.6 3.2 3.6" opacity="0.78" />
        </svg>
      );

    case 'maximize':
      return (
        <svg {...baseProps}>
          <path className="tt-g-res-tl" d="M3.5 9.5V3.5h6" strokeWidth="2.2" />
          <path className="tt-g-res-tr" d="M20.5 9.5V3.5h-6" strokeWidth="2.2" />
          <path className="tt-g-res-bl" d="M3.5 14.5v6h6" strokeWidth="2.2" />
          <path className="tt-g-res-br" d="M20.5 14.5v6h-6" strokeWidth="2.2" />
        </svg>
      );

    case 'minimize':
      return (
        <svg {...baseProps}>
          <path className="tt-g-comp-tl" d="M9.5 3.5v6h-6" strokeWidth="2.2" />
          <path className="tt-g-comp-br" d="M14.5 20.5v-6h6" strokeWidth="2.2" />
          <path className="tt-g-min-tr" d="M14.5 3.5v6h6" strokeWidth="2.2" />
          <path className="tt-g-min-bl" d="M9.5 20.5v-6h-6" strokeWidth="2.2" />
        </svg>
      );

    case 'help':
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="8.8" fill="currentColor" fillOpacity="0.1" />
          <g className="tt-g-help-mark">
            <path d="M9.5 9.4a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.2-2.3 3.6" strokeWidth="2" />
            <circle cx="12" cy="17.2" r="1.1" fill="currentColor" stroke="none" />
          </g>
        </svg>
      );

    case 'package':
      return (
        <svg {...baseProps}>
          <path className="tt-g-layer-top" d="M12 3.2l8.5 4.4-8.5 4.4-8.5-4.4 8.5-4.4z" fill="currentColor" fillOpacity="0.24" />
          <path d="M3.5 7.6v8.8l8.5 4.4 8.5-4.4V7.6" />
          <line x1="12" y1="12" x2="12" y2="20.8" opacity="0.75" />
        </svg>
      );

    case 'settings':
      return (
        <svg {...baseProps}>
          <line x1="3.5" y1="6.8" x2="20.5" y2="6.8" opacity="0.55" />
          <circle className="tt-g-set-knob-1" cx="9" cy="6.8" r="2.3" fill="currentColor" />
          <line x1="3.5" y1="12" x2="20.5" y2="12" opacity="0.55" />
          <circle className="tt-g-set-knob-2" cx="15" cy="12" r="2.3" fill="currentColor" />
          <line x1="3.5" y1="17.2" x2="20.5" y2="17.2" opacity="0.55" />
          <circle className="tt-g-set-knob-3" cx="10.5" cy="17.2" r="2.3" fill="currentColor" />
        </svg>
      );

    default:
      return (
        <svg {...baseProps}>
          <circle cx="12" cy="12" r="4.2" fill="currentColor" fillOpacity="0.2" />
        </svg>
      );
  }
};
