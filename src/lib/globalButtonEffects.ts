/**
 * Global lightweight button interaction controller.
 *
 * Uses event delegation (zero React re-renders) to add across EVERY button in ToolTrack:
 * 1. Cursor-responsive specular sheen (`--tt-bx`, `--tt-by`) & surface light sweep.
 * 2. Expressive spring magnetic pull (±5–6px) + subtle 3D tilt on primary & action buttons.
 * 3. Smooth expanding surface ripple effect on pointerdown across buttons app-wide.
 * 4. Semantic `data-tt-action` tagging so nested icons and full-button surface FX
 *    trigger purpose-specific 400–700ms hover animations across all 62+ tools.
 *
 * Fully respects `(prefers-reduced-motion: reduce)` and touch devices `(hover: none)`.
 */

const PRIMARY_SELECTOR = [
  '.tt-ws-btn-primary',
  '.tt-ws-btn-secondary',
  '.tt-glass-control',
  '[data-tt-magnetic="true"]',
  'button.bg-\\[\\#2563EB\\]',
  'button.bg-blue-600',
  'button.bg-indigo-600',
  'button.bg-indigo-500',
  'button.bg-emerald-600',
  'button.bg-violet-600',
  'button.bg-purple-600',
  'button.bg-rose-600',
  'button.bg-amber-500',
  'button.bg-amber-600',
  'button.bg-teal-600',
  'button.bg-cyan-600',
  'button.bg-slate-900',
].join(', ');

const SHEEN_SELECTOR = ['button', 'a[role="button"]'].join(', ');

function inferActionKind(el: HTMLElement): string | null {
  const existing = el.getAttribute('data-tt-action');
  if (existing) return existing;

  const glyphEl = el.querySelector('[data-glyph]') as HTMLElement | null;
  if (glyphEl) {
    const g = glyphEl.getAttribute('data-glyph');
    if (g && g !== 'check' && g !== 'processing') return g;
  }

  const text = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''} ${el.textContent || ''}`
    .trim()
    .toLowerCase();

  if (!text) return null;
  if (/\b(all tools|explore all|browse tools|directory)\b/.test(text)) return 'all-tools';
  if (/\b(whiteboard|canvas|draw|sketch)\b/.test(text)) return 'whiteboard';
  if (/\b(compiler|python ide|code editor|open ide)\b/.test(text)) return 'compiler';
  if (/\b(student|assignment)\b/.test(text)) return 'student';
  if (/\b(home)\b/.test(text)) return 'home';
  if (/\b(download|save pdf|get pdf|save image|save file|save png|save jpg)\b/.test(text)) return 'download';
  if (/\b(upload|import|restore|choose file|browse|add file|add pdf|add image)\b/.test(text)) return 'upload';
  if (/\b(compress|shrink|reduce|optimize|minify)\b/.test(text)) return 'compress';
  if (/\b(merge|combine|join)\b/.test(text)) return 'merge';
  if (/\b(split|extract|separate)\b/.test(text)) return 'split';
  if (/\b(convert|transform|prettify|format)\b/.test(text)) return 'convert';
  if (/\b(rotate|flip|turn)\b/.test(text)) return 'rotate';
  if (/\b(resize|crop|normalize|scale)\b/.test(text)) return 'resize';
  if (/\b(upscale|enhance)\b/.test(text)) return 'upscale';
  if (/\b(remove background|cutout|erase bg)\b/.test(text)) return 'remove-bg';
  if (/\b(copy|duplicate)\b/.test(text)) return 'copy';
  if (/\b(delete|remove|clear|trash)\b/.test(text)) return 'delete';
  if (/\b(reset|restart|refresh|reload|revert)\b/.test(text)) return 'reset';
  if (/\b(run|execute|compile|start|play)\b/.test(text)) return 'run';
  if (/\b(stop|halt|cancel)\b/.test(text)) return 'stop';
  if (/\b(export|share)\b/.test(text)) return 'export';
  if (/\b(undo)\b/.test(text)) return 'undo';
  if (/\b(redo)\b/.test(text)) return 'redo';
  if (/\b(generate|create|build|make)\b/.test(text)) return 'generate';
  if (/\b(save)\b/.test(text)) return 'save';
  if (/\b(search|find|scan)\b/.test(text)) return 'search';
  return null;
}

export function initGlobalButtonEffects(): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return () => {};
  }

  const mqHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  let activeEl: HTMLElement | null = null;
  let rafId: number | null = null;
  let lastX = 0;
  let lastY = 0;

  const resetEl = (el: HTMLElement | null) => {
    if (!el) return;
    el.style.removeProperty('--tt-mag-x');
    el.style.removeProperty('--tt-mag-y');
    el.style.removeProperty('--tt-tilt-x');
    el.style.removeProperty('--tt-tilt-y');
    el.style.removeProperty('--tt-bx');
    el.style.removeProperty('--tt-by');
  };

  const handlePointerMove = (e: PointerEvent) => {
    if (!mqHover.matches || mqReduce.matches) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const btn = target.closest(SHEEN_SELECTOR) as HTMLElement | null;
    if (!btn || btn.hasAttribute('disabled') || btn.getAttribute('aria-disabled') === 'true') {
      if (activeEl) {
        resetEl(activeEl);
        activeEl = null;
      }
      return;
    }

    // Tag semantic action kind once for expressive icon & surface hover animations
    if (!btn.hasAttribute('data-tt-action')) {
      const kind = inferActionKind(btn);
      if (kind) btn.setAttribute('data-tt-action', kind);
    }

    // Skip buttons managed directly by MagneticButton to avoid double transforms
    if (btn.hasAttribute('data-tt-magnetic')) {
      if (activeEl && activeEl !== btn) {
        resetEl(activeEl);
        activeEl = null;
      }
      return;
    }

    const rect = btn.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    if (activeEl && activeEl !== btn) {
      resetEl(activeEl);
    }
    activeEl = btn;
    lastX = e.clientX;
    lastY = e.clientY;

    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      if (!activeEl) return;
      const r = activeEl.getBoundingClientRect();
      if (!r.width || !r.height) return;

      const x = lastX - r.left;
      const y = lastY - r.top;
      const pctX = Math.max(0, Math.min(100, (x / r.width) * 100));
      const pctY = Math.max(0, Math.min(100, (y / r.height) * 100));
      activeEl.style.setProperty('--tt-bx', `${pctX.toFixed(1)}%`);
      activeEl.style.setProperty('--tt-by', `${pctY.toFixed(1)}%`);

      // Skip huge full-card buttons (like directory/bento cards) from magnetic pull
      const isCompact = r.width <= 420 && r.height <= 74;
      if (isCompact && (activeEl.matches(PRIMARY_SELECTOR) || activeEl.hasAttribute('data-tt-action'))) {
        const normX = (x / r.width - 0.5) * 2;
        const normY = (y / r.height - 0.5) * 2;
        const maxShift = Math.min(6, Math.max(3.5, r.width > 120 ? 5.5 : 3.8));
        activeEl.style.setProperty('--tt-mag-x', `${(normX * maxShift).toFixed(2)}px`);
        activeEl.style.setProperty('--tt-mag-y', `${(normY * (maxShift * 0.8)).toFixed(2)}px`);
        activeEl.style.setProperty('--tt-tilt-x', `${(-normY * 2.6).toFixed(2)}deg`);
        activeEl.style.setProperty('--tt-tilt-y', `${(normX * 3.1).toFixed(2)}deg`);
        activeEl.setAttribute('data-tt-btn-auto-mag', 'true');
      }
    });
  };

  // Universal smooth click ripple across all buttons app-wide (skips MagneticButton which emits its own)
  const handlePointerDown = (e: PointerEvent) => {
    if (mqReduce.matches) return;
    const target = e.target as HTMLElement | null;
    if (!target) return;
    const btn = target.closest(SHEEN_SELECTOR) as HTMLElement | null;
    if (
      !btn ||
      btn.hasAttribute('data-tt-magnetic') ||
      btn.hasAttribute('disabled') ||
      btn.getAttribute('aria-disabled') === 'true'
    ) {
      return;
    }

    const r = btn.getBoundingClientRect();
    // Skip very large full-card buttons to keep ripples crisp and intentional
    if (!r.width || !r.height || r.width > 460 || r.height > 96) return;

    const computedPos = window.getComputedStyle(btn).position;
    if (computedPos === 'static') {
      btn.classList.add('tt-ripple-host');
    } else {
      btn.classList.add('tt-ripple-clip');
    }

    const diameter = Math.max(r.width, r.height) * 2;
    const ripple = document.createElement('span');
    ripple.className = 'tt-btn-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.width = `${diameter}px`;
    ripple.style.height = `${diameter}px`;
    ripple.style.left = `${e.clientX - r.left - diameter / 2}px`;
    ripple.style.top = `${e.clientY - r.top - diameter / 2}px`;
    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    window.setTimeout(() => ripple.remove(), 750);
  };

  const handlePointerOut = (e: PointerEvent) => {
    if (!activeEl) return;
    const related = e.relatedTarget as Node | null;
    if (!related || !activeEl.contains(related)) {
      resetEl(activeEl);
      activeEl = null;
    }
  };

  const handleBlur = () => {
    if (activeEl) {
      resetEl(activeEl);
      activeEl = null;
    }
  };

  document.addEventListener('pointermove', handlePointerMove, { passive: true });
  document.addEventListener('pointerdown', handlePointerDown, { passive: true });
  document.addEventListener('pointerout', handlePointerOut, { passive: true });
  window.addEventListener('blur', handleBlur, { passive: true });

  return () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    resetEl(activeEl);
    document.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('pointerdown', handlePointerDown);
    document.removeEventListener('pointerout', handlePointerOut);
    window.removeEventListener('blur', handleBlur);
  };
}
