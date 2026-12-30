import React from 'react';
import type { AnimatedGlyphName } from './AnimatedActionGlyphs';

interface ButtonSurfaceFxProps {
  action?: AnimatedGlyphName | string;
}

/**
 * Full-button animated background illustration layer.
 * Renders ultra-lightweight, pointer-events-none SVG/HTML micro-scenes behind the button label
 * so Hover / Focus reveals clearly visible, purpose-specific motion across the entire button surface.
 * Animations run only while hovered/focused (zero idle CPU cost) and respect prefers-reduced-motion.
 */
export const ButtonSurfaceFx: React.FC<ButtonSurfaceFxProps> = ({ action }) => {
  if (!action) return null;

  switch (action) {
    case 'download':
      return (
        <span className="tt-sfx tt-sfx-download" aria-hidden="true">
          <svg viewBox="0 0 180 48" preserveAspectRatio="none" className="w-full h-full">
            <g className="tt-sfx-dl-stream tt-sfx-dl-s1">
              <path d="M26 -10 L26 24 M19 17 L26 24 L33 17" />
            </g>
            <g className="tt-sfx-dl-stream tt-sfx-dl-s2">
              <path d="M90 -14 L90 28 M81 19 L90 28 L99 19" />
            </g>
            <g className="tt-sfx-dl-stream tt-sfx-dl-s3">
              <path d="M152 -10 L152 24 M145 17 L152 24 L159 17" />
            </g>
            <rect className="tt-sfx-dl-bar" x="0" y="42" width="180" height="6" rx="2" />
          </svg>
        </span>
      );

    case 'upload':
      return (
        <span className="tt-sfx tt-sfx-upload" aria-hidden="true">
          <svg viewBox="0 0 180 48" preserveAspectRatio="none" className="w-full h-full">
            <g className="tt-sfx-ul-stream tt-sfx-ul-s1">
              <path d="M30 58 L30 22 M23 29 L30 22 L37 29" />
            </g>
            <g className="tt-sfx-ul-stream tt-sfx-ul-s2">
              <path d="M92 62 L92 18 M83 27 L92 18 L101 27" />
            </g>
            <g className="tt-sfx-ul-stream tt-sfx-ul-s3">
              <path d="M150 58 L150 22 M143 29 L150 22 L157 29" />
            </g>
          </svg>
        </span>
      );

    case 'whiteboard':
      return (
        <span className="tt-sfx tt-sfx-whiteboard" aria-hidden="true">
          <svg viewBox="0 0 200 48" preserveAspectRatio="none" className="w-full h-full">
            <path
              className="tt-sfx-wb-path"
              d="M-6 34 C 18 10, 34 40, 62 20 C 86 4, 104 38, 134 18 C 156 5, 174 34, 206 14"
              fill="none"
            />
            <path
              className="tt-sfx-wb-path-2"
              d="M12 40 C 48 28, 76 42, 118 32 C 148 25, 172 38, 198 28"
              fill="none"
            />
            <circle className="tt-sfx-wb-nib" cx="0" cy="0" r="3.4" />
          </svg>
        </span>
      );

    case 'compiler':
      return (
        <span className="tt-sfx tt-sfx-compiler" aria-hidden="true">
          <svg viewBox="0 0 200 48" preserveAspectRatio="none" className="w-full h-full">
            <rect className="tt-sfx-code-line tt-sfx-cl-1" x="10" y="9" width="64" height="3.2" rx="1.6" />
            <rect className="tt-sfx-code-line tt-sfx-cl-2" x="82" y="9" width="42" height="3.2" rx="1.6" />
            <rect className="tt-sfx-code-line tt-sfx-cl-3" x="22" y="18" width="96" height="3.2" rx="1.6" />
            <rect className="tt-sfx-code-line tt-sfx-cl-4" x="126" y="18" width="52" height="3.2" rx="1.6" />
            <rect className="tt-sfx-code-line tt-sfx-cl-5" x="22" y="27" width="70" height="3.2" rx="1.6" />
            <rect className="tt-sfx-code-line tt-sfx-cl-6" x="100" y="27" width="60" height="3.2" rx="1.6" />
            <rect className="tt-sfx-code-line tt-sfx-cl-7" x="10" y="36" width="48" height="3.2" rx="1.6" />
            <rect className="tt-sfx-code-cursor" x="64" y="34" width="3" height="8" rx="1" />
          </svg>
        </span>
      );

    case 'all-tools':
      return (
        <span className="tt-sfx tt-sfx-all-tools" aria-hidden="true">
          <span className="tt-sfx-tile tt-sfx-t1" />
          <span className="tt-sfx-tile tt-sfx-t2" />
          <span className="tt-sfx-tile tt-sfx-t3" />
          <span className="tt-sfx-tile tt-sfx-t4" />
          <span className="tt-sfx-tile tt-sfx-t5" />
          <span className="tt-sfx-tile tt-sfx-t6" />
          <span className="tt-sfx-tile tt-sfx-t7" />
          <span className="tt-sfx-tile tt-sfx-t8" />
        </span>
      );

    case 'merge':
      return (
        <span className="tt-sfx tt-sfx-merge" aria-hidden="true">
          <span className="tt-sfx-merge-panel tt-sfx-ml" />
          <span className="tt-sfx-merge-panel tt-sfx-mr" />
          <span className="tt-sfx-merge-seam" />
        </span>
      );

    case 'split':
      return (
        <span className="tt-sfx tt-sfx-split" aria-hidden="true">
          <span className="tt-sfx-split-panel tt-sfx-sl" />
          <span className="tt-sfx-split-panel tt-sfx-sr" />
          <span className="tt-sfx-split-cut" />
        </span>
      );

    case 'compress':
      return (
        <span className="tt-sfx tt-sfx-compress" aria-hidden="true">
          <span className="tt-sfx-comp-wall tt-sfx-cwl" />
          <span className="tt-sfx-comp-wall tt-sfx-cwr" />
          <span className="tt-sfx-comp-pulse" />
        </span>
      );

    case 'run':
      return (
        <span className="tt-sfx tt-sfx-run" aria-hidden="true">
          <svg viewBox="0 0 200 48" preserveAspectRatio="none" className="w-full h-full">
            <path className="tt-sfx-run-chev tt-sfx-rc1" d="M20 6 L38 24 L20 42" />
            <path className="tt-sfx-run-chev tt-sfx-rc2" d="M62 6 L80 24 L62 42" />
            <path className="tt-sfx-run-chev tt-sfx-rc3" d="M104 6 L122 24 L104 42" />
          </svg>
        </span>
      );

    case 'stop':
      return (
        <span className="tt-sfx tt-sfx-stop" aria-hidden="true">
          <span className="tt-sfx-stop-wave" />
        </span>
      );

    case 'generate':
    case 'remove-bg':
    case 'upscale':
      return (
        <span className={`tt-sfx tt-sfx-${action}`} aria-hidden="true">
          <span className="tt-sfx-scan-band" />
          <span className="tt-sfx-spark tt-sfx-sp1" />
          <span className="tt-sfx-spark tt-sfx-sp2" />
          <span className="tt-sfx-spark tt-sfx-sp3" />
        </span>
      );

    case 'copy':
      return (
        <span className="tt-sfx tt-sfx-copy" aria-hidden="true">
          <span className="tt-sfx-copy-ghost" />
        </span>
      );

    case 'student':
      return (
        <span className="tt-sfx tt-sfx-student" aria-hidden="true">
          <span className="tt-sfx-page-flip" />
        </span>
      );

    case 'export':
      return (
        <span className="tt-sfx tt-sfx-export" aria-hidden="true">
          <span className="tt-sfx-diag-band" />
        </span>
      );

    case 'search':
    case 'eye':
    case 'inspect':
      return (
        <span className="tt-sfx tt-sfx-search" aria-hidden="true">
          <span className="tt-sfx-radar-sweep" />
        </span>
      );

    case 'delete':
      return (
        <span className="tt-sfx tt-sfx-delete" aria-hidden="true">
          <span className="tt-sfx-del-wash" />
        </span>
      );

    case 'reset':
    case 'rotate':
    case 'undo':
    case 'redo':
      return (
        <span className={`tt-sfx tt-sfx-${action}`} aria-hidden="true">
          <span className="tt-sfx-rewind-band" />
        </span>
      );

    case 'save':
      return (
        <span className="tt-sfx tt-sfx-save" aria-hidden="true">
          <span className="tt-sfx-save-fill" />
        </span>
      );

    case 'convert':
      return (
        <span className="tt-sfx tt-sfx-convert" aria-hidden="true">
          <span className="tt-sfx-conv-band tt-sfx-cb1" />
          <span className="tt-sfx-conv-band tt-sfx-cb2" />
        </span>
      );

    default:
      return null;
  }
};
