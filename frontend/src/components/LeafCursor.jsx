import React, { useEffect, useRef, useState } from 'react';

const NATIVE_CURSOR_SELECTOR = [
  'input[type="text"]',
  'input[type="email"]',
  'input[type="search"]',
  'input[type="password"]',
  'input[type="number"]',
  'input[type="url"]',
  'input[type="tel"]',
  'input[type="range"]',
  'textarea',
  'select',
  'iframe',
  '[contenteditable="true"]',
].join(', ');

const BUTTON_SELECTOR = 'button, .btn, [role="button"], input[type="submit"], input[type="button"]';
const LINK_SELECTOR = 'a:not(.btn), .source-chip, .mini-source, .text-link';
const CARD_SELECTOR =
  '.work-card, .blog-card, .mv-card, .metric-card, .contact-item, .project-card, .editorial-article-card, .hstory-panel';

const BASE_TILT_DEG = -30;

/**
 * Global Japanese Maple Leaf Cursor (Phase 1.1)
 * - 7-lobe Japanese maple silhouette in Laurel green (#AABB9B) with subtle veins
 * - Tilted -30deg so the main pointed tip sits precisely at the pointer hotspot
 * - Direct 1:1 pointer tracking in a single RAF loop (zero lag, no trailing ring)
 * - Strictly hides native cursor globally while active, restoring it on inputs/selects/iframes
 * - Disabled automatically on touch/coarse-pointer devices and prefers-reduced-motion
 */
export function LeafCursor() {
  const [enabled, setEnabled] = useState(false);
  const cursorRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const coarseQuery = window.matchMedia('(pointer: coarse)');
    const hoverNoneQuery = window.matchMedia('(hover: none)');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      const shouldEnable =
        !coarseQuery.matches && !hoverNoneQuery.matches && !reducedMotionQuery.matches;
      setEnabled(shouldEnable);
    };

    evaluate();
    coarseQuery.addEventListener?.('change', evaluate);
    hoverNoneQuery.addEventListener?.('change', evaluate);
    reducedMotionQuery.addEventListener?.('change', evaluate);

    return () => {
      coarseQuery.removeEventListener?.('change', evaluate);
      hoverNoneQuery.removeEventListener?.('change', evaluate);
      reducedMotionQuery.removeEventListener?.('change', evaluate);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (!enabled) {
      root.classList.remove('has-leaf-cursor');
      return undefined;
    }

    root.classList.add('has-leaf-cursor');

    let x = -100;
    let y = -100;
    let prevX = -100;
    let sway = 0;
    let visible = false;
    let hoverKind = 'none'; // 'none' | 'button' | 'link' | 'card' | 'native'
    let pressed = false;
    let lastTarget = null;
    let dirty = false;
    let rafId = null;

    const applyHoverAttribute = () => {
      const el = cursorRef.current;
      if (!el) return;
      const shown = visible && hoverKind !== 'native';
      el.dataset.visible = shown ? 'true' : 'false';
      el.dataset.hover = shown ? hoverKind : 'none';
      el.dataset.pressed = pressed ? 'true' : 'false';
    };

    const resolveHoverKind = (target) => {
      if (!(target instanceof Element)) return 'none';
      if (target.closest(NATIVE_CURSOR_SELECTOR)) return 'native';
      if (target.closest(BUTTON_SELECTOR)) return 'button';
      if (target.closest(LINK_SELECTOR)) return 'link';
      if (target.closest(CARD_SELECTOR)) return 'card';
      return 'none';
    };

    const onPointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;

      const becameVisible = !visible;
      if (becameVisible) {
        prevX = e.clientX;
        visible = true;
      }

      x = e.clientX;
      y = e.clientY;
      dirty = true;

      if (e.target !== lastTarget) {
        lastTarget = e.target;
        const nextKind = resolveHoverKind(e.target);
        if (nextKind !== hoverKind || becameVisible) {
          hoverKind = nextKind;
          applyHoverAttribute();
        }
      } else if (becameVisible) {
        applyHoverAttribute();
      }
    };

    const onPointerDown = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      pressed = true;
      applyHoverAttribute();
    };

    const onPointerUp = () => {
      if (!pressed) return;
      pressed = false;
      applyHoverAttribute();
    };

    const onMouseLeave = () => {
      visible = false;
      lastTarget = null;
      applyHoverAttribute();
    };

    const onWindowBlur = () => {
      visible = false;
      pressed = false;
      lastTarget = null;
      applyHoverAttribute();
    };

    const render = () => {
      const el = cursorRef.current;
      if (el && visible) {
        const vx = x - prevX;
        prevX = x;

        const targetSway = Math.max(-6, Math.min(6, vx * 0.22));
        sway += (targetSway - sway) * 0.35;
        if (Math.abs(sway) < 0.04) sway = 0;

        if (dirty || sway !== 0) {
          const linkAngleBoost = hoverKind === 'link' ? -4 : 0;
          const totalAngle = BASE_TILT_DEG + linkAngleBoost + sway;
          el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${totalAngle.toFixed(2)}deg)`;
          dirty = false;
        }
      }
      rafId = requestAnimationFrame(render);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('blur', onWindowBlur);
    rafId = requestAnimationFrame(render);

    return () => {
      root.classList.remove('has-leaf-cursor');
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('blur', onWindowBlur);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="leaf-cursor-layer" aria-hidden="true">
      <div
        ref={cursorRef}
        className="leaf-cursor-pointer"
        data-visible="false"
        data-hover="none"
        data-pressed="false"
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="leaf-cursor-svg"
        >
          {/* 7-lobed Japanese maple silhouette with natural slight asymmetry; main tip at (32, 3) */}
          <path
            d="M32 3
               C33.4 6.5 36.2 13.8 36.6 20.6
               C36.8 23.8 36.2 26.8 35.6 28.6
               C39.8 23.2 46.8 18.4 54.4 15.2
               C53.2 21.8 49.4 29.0 43.2 33.4
               C47.8 32.8 52.8 35.0 56.4 39.2
               C51.2 40.2 45.8 40.4 40.6 38.6
               C42.8 42.4 43.8 46.8 42.8 50.8
               C39.2 48.2 35.8 44.6 33.4 40.2
               L33.0 40.2
               C32.7 46.4 32.8 53.6 32.7 59.4
               C32.6 60.4 32.1 61.1 31.6 61.1
               C31.2 61.1 31.0 60.3 31.1 59.2
               C31.4 53.4 31.4 46.4 31.1 40.2
               L30.6 40.2
               C28.1 44.6 24.4 48.4 20.8 51.0
               C20.2 46.8 21.2 42.4 23.4 38.6
               C18.2 40.2 12.6 40.2 7.6 39.0
               C11.4 34.8 16.4 32.6 21.2 33.4
               C14.8 28.8 11.2 21.6 9.8 15.4
               C17.2 18.6 24.2 23.2 28.4 28.6
               C27.8 26.8 27.3 23.6 27.5 20.4
               C28.0 13.6 30.6 6.5 32 3Z"
            fill="currentColor"
          />

          {/* Subtle darker botanical midrib & radiating palmate veins */}
          <g
            className="leaf-cursor-veins"
            stroke="#062D15"
            strokeWidth="1.05"
            strokeLinecap="round"
            strokeOpacity="0.72"
          >
            <path d="M32 38.5 L32 8.5" />
            <path d="M32 37.5 Q41 27 51.5 18.2" />
            <path d="M32 37.5 Q23 27 12.8 18.2" />
            <path d="M32 38.0 Q43 37.5 53.2 38.8" />
            <path d="M32 38.0 Q21 37.5 10.8 38.6" />
            <path d="M32 38.5 Q37.5 43.2 41.2 48.5" />
            <path d="M32 38.5 Q26.5 43.2 22.4 48.6" />
          </g>
        </svg>
      </div>
    </div>
  );
}
