import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  AnimatedActionGlyph,
  type AnimatedGlyphName,
  type GlyphVisualState,
} from './AnimatedActionGlyphs';
import { ButtonSurfaceFx } from './ButtonSurfaceFx';

export interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Enable spring-settled cursor-following magnetic pull (default true, max 6px displacement) */
  magnetic?: boolean;
  /** Maximum magnetic displacement in pixels (clamped between 3 and 8) */
  strength?: number;
  /** Optional custom animated miniature visual placed alongside label */
  glyph?: AnimatedGlyphName;
  glyphPosition?: 'left' | 'right';
  glyphSize?: number;
  glyphActive?: boolean;
  /** Visual state machine: idle -> processing -> success / error */
  state?: GlyphVisualState;
  /** Optional real progress (0..100) rendered smoothly inside the button while processing */
  progress?: number;
  /** Optional replacement label text for processing/success/error while preserving dimensions */
  processingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  /** Explicit surface animation action override (defaults to `glyph`) */
  surfaceAction?: AnimatedGlyphName | string;
  children: React.ReactNode;
}

/**
 * Expressive magnetic button with spring-overshoot cursor tracking (±5–7px),
 * subtle 3D tilt, full-surface purpose-specific animation backdrop,
 * directional light sweep, luminous border trace, click ripples,
 * enlarged detailed animated SVG glyph, and real progress fill support.
 */
export const MagneticButton = React.forwardRef<HTMLButtonElement, MagneticButtonProps>(
  (
    {
      magnetic = true,
      strength = 6,
      glyph,
      glyphPosition = 'left',
      glyphSize = 19,
      glyphActive = false,
      state = 'idle',
      progress,
      processingLabel,
      successLabel,
      errorLabel,
      surfaceAction,
      className = '',
      disabled,
      onPointerMove,
      onPointerLeave,
      onPointerDown,
      onClick,
      children,
      type = 'button',
      ...rest
    },
    forwardedRef
  ) => {
    const innerRef = useRef<HTMLButtonElement | null>(null);
    const rafRef = useRef<number | null>(null);
    const [canHover, setCanHover] = useState(false);

    useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      const mqHover = window.matchMedia('(hover: hover) and (pointer: fine)');
      const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
      const update = () => setCanHover(mqHover.matches && !mqReduce.matches);
      update();
      mqHover.addEventListener?.('change', update);
      mqReduce.addEventListener?.('change', update);
      return () => {
        mqHover.removeEventListener?.('change', update);
        mqReduce.removeEventListener?.('change', update);
      };
    }, []);

    useEffect(() => {
      return () => {
        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      };
    }, []);

    const setRef = useCallback(
      (node: HTMLButtonElement | null) => {
        innerRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef]
    );

    const clampStrength = Math.max(3, Math.min(8, strength));
    const isBlocked = Boolean(disabled || state === 'processing');
    const resolvedAction = surfaceAction ?? glyph;

    const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerMove?.(e);
      const el = innerRef.current;
      if (!el || !canHover || isBlocked) return;

      const clientX = e.clientX;
      const clientY = e.clientY;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);

      rafRef.current = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        const pctX = Math.max(0, Math.min(100, (x / rect.width) * 100));
        const pctY = Math.max(0, Math.min(100, (y / rect.height) * 100));
        el.style.setProperty('--tt-bx', `${pctX.toFixed(1)}%`);
        el.style.setProperty('--tt-by', `${pctY.toFixed(1)}%`);

        if (magnetic) {
          const normX = (x / rect.width - 0.5) * 2;
          const normY = (y / rect.height - 0.5) * 2;
          const dx = normX * clampStrength;
          const dy = normY * (clampStrength * 0.85);
          const rx = -normY * 3.2;
          const ry = normX * 3.8;
          el.style.setProperty('--tt-mag-x', `${dx.toFixed(2)}px`);
          el.style.setProperty('--tt-mag-y', `${dy.toFixed(2)}px`);
          el.style.setProperty('--tt-tilt-x', `${rx.toFixed(2)}deg`);
          el.style.setProperty('--tt-tilt-y', `${ry.toFixed(2)}deg`);
        }
      });
    };

    const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerLeave?.(e);
      const el = innerRef.current;
      if (!el) return;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      el.style.setProperty('--tt-mag-x', '0px');
      el.style.setProperty('--tt-mag-y', '0px');
      el.style.setProperty('--tt-tilt-x', '0deg');
      el.style.setProperty('--tt-tilt-y', '0deg');
      el.style.setProperty('--tt-bx', '50%');
      el.style.setProperty('--tt-by', '50%');
    };

    const spawnRipple = (e: React.PointerEvent<HTMLButtonElement>) => {
      const el = innerRef.current;
      if (!el || isBlocked) return;
      if (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const diameter = Math.max(rect.width, rect.height) * 2.1;
      const ripple = document.createElement('span');
      ripple.className = 'tt-btn-ripple';
      ripple.setAttribute('aria-hidden', 'true');
      ripple.style.width = `${diameter}px`;
      ripple.style.height = `${diameter}px`;
      ripple.style.left = `${e.clientX - rect.left - diameter / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - diameter / 2}px`;
      el.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
      window.setTimeout(() => ripple.remove(), 750);
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerDown?.(e);
      spawnRipple(e);
    };

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (isBlocked) {
        e.preventDefault();
        return;
      }
      onClick?.(e);
    };

    const hasProgress =
      state === 'processing' && typeof progress === 'number' && !Number.isNaN(progress);
    const clampedProgress = hasProgress ? Math.max(0, Math.min(100, progress)) : 0;

    const displayedLabel =
      state === 'processing' && processingLabel
        ? processingLabel
        : state === 'success' && successLabel
        ? successLabel
        : state === 'error' && errorLabel
        ? errorLabel
        : children;

    const glyphNode = glyph ? (
      <AnimatedActionGlyph
        name={glyph}
        size={glyphSize}
        active={glyphActive}
        state={state}
      />
    ) : null;

    return (
      <button
        ref={setRef}
        type={type}
        disabled={isBlocked}
        aria-busy={state === 'processing' || undefined}
        data-tt-magnetic={magnetic ? 'true' : undefined}
        data-tt-action={resolvedAction}
        data-tt-state={state}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        className={`tt-btn-enhanced tt-glyph-host relative overflow-hidden ${className}`}
        {...rest}
      >
        {/* Full-surface purpose-specific animated illustration */}
        <ButtonSurfaceFx action={resolvedAction} />

        {/* Glossy directional light sweep across entire button surface */}
        <span aria-hidden="true" className="tt-btn-sweep pointer-events-none" />

        {/* Luminous perimeter border tracing sheen */}
        <span aria-hidden="true" className="tt-btn-border-trace pointer-events-none" />

        {/* Optional real progress fill while processing */}
        {hasProgress && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 bg-white/28 dark:bg-white/22 transition-[width] duration-200 ease-out z-[2]"
            style={{ width: `${clampedProgress}%` }}
          />
        )}

        {/* Button inner content stays crisp, readable, and subtly animated */}
        <span className="tt-btn-label relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap">
          {glyphNode && glyphPosition === 'left' && glyphNode}
          <span className="tt-btn-text">{displayedLabel}</span>
          {glyphNode && glyphPosition === 'right' && glyphNode}
        </span>
      </button>
    );
  }
);

MagneticButton.displayName = 'MagneticButton';
