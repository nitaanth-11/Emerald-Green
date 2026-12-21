import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Axis-Locked Horizontal Carousel Section:
 * - Vertical scrolling ONLY scrolls the page vertically (never hijacks vertical scroll).
 * - Horizontal sliding (trackpad horizontal swipe, horizontal touch swipe, mouse horizontal drag,
 *   or Prev/Next buttons) ONLY scrolls this track horizontally and blocks vertical drift while sliding.
 */
export function HorizontalStory({
  id,
  eyebrow,
  title,
  subtitle,
  headerAction = null,
  slides = [],
  className = '',
}) {
  const viewportRef = useRef(null);
  const progressBarRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(1);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(slides.length > 1);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef({ active: false, startX: 0, startY: 0, startScrollLeft: 0, lockedAxis: null });

  const syncProgress = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
    const ratio = maxScroll > 0 ? Math.max(0, Math.min(1, vp.scrollLeft / maxScroll)) : 0;

    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${Math.max(0.08, ratio).toFixed(4)})`;
    }
    if (slides.length > 0) {
      const idx = Math.min(slides.length, Math.max(1, Math.round(ratio * (slides.length - 1)) + 1));
      setActiveSlide(idx);
    }
    setCanPrev(vp.scrollLeft > 8);
    setCanNext(maxScroll - vp.scrollLeft > 8);
  }, [slides.length]);

  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return undefined;

    syncProgress();

    // Strict axis-locked wheel handler:
    // - Only horizontal gesture (|deltaX| > |deltaY| or Shift+wheel) scrolls horizontally and blocks vertical scroll.
    // - Pure vertical scroll (|deltaY| >= |deltaX|) passes untouched to vertical page scroll.
    const onWheel = (e) => {
      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      const isHorizontalIntent = absX > absY && absX > 1;
      const isShiftHorizontal = e.shiftKey && absY > 0;

      if (isHorizontalIntent || isShiftHorizontal) {
        const delta = isHorizontalIntent ? e.deltaX : e.deltaY;
        const maxScroll = Math.max(0, vp.scrollWidth - vp.clientWidth);
        if (maxScroll > 0) {
          e.preventDefault();
          e.stopPropagation();
          vp.scrollLeft = Math.max(0, Math.min(maxScroll, vp.scrollLeft + delta));
        }
      }
      // Otherwise: vertical scroll only — do not preventDefault, do not scroll horizontally
    };

    // Strict touch axis lock: lock to horizontal only when sliding horizontally, else allow vertical scroll only
    let touchStartX = 0;
    let touchStartY = 0;
    let touchAxis = null;

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchAxis = null;
    };

    const onTouchMove = (e) => {
      if (e.touches.length !== 1) return;
      const dx = Math.abs(e.touches[0].clientX - touchStartX);
      const dy = Math.abs(e.touches[0].clientY - touchStartY);
      if (!touchAxis && (dx > 6 || dy > 6)) {
        touchAxis = dx > dy ? 'x' : 'y';
      }
      if (touchAxis === 'x') {
        // Horizontal slide active: block accidental vertical page scroll
        e.stopPropagation();
      }
    };

    const onTouchEnd = () => {
      touchAxis = null;
    };

    vp.addEventListener('wheel', onWheel, { passive: false });
    vp.addEventListener('scroll', syncProgress, { passive: true });
    vp.addEventListener('touchstart', onTouchStart, { passive: true });
    vp.addEventListener('touchmove', onTouchMove, { passive: true });
    vp.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('resize', syncProgress, { passive: true });

    return () => {
      vp.removeEventListener('wheel', onWheel);
      vp.removeEventListener('scroll', syncProgress);
      vp.removeEventListener('touchstart', onTouchStart);
      vp.removeEventListener('touchmove', onTouchMove);
      vp.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('resize', syncProgress);
    };
  }, [syncProgress]);

  const handlePointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const vp = viewportRef.current;
    if (!vp) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startScrollLeft: vp.scrollLeft,
      lockedAxis: null,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const state = dragStateRef.current;
    if (!state.active) return;
    const vp = viewportRef.current;
    if (!vp) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    if (!state.lockedAxis && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
      state.lockedAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    if (state.lockedAxis === 'x') {
      vp.scrollLeft = state.startScrollLeft - dx;
    }
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
    dragStateRef.current.lockedAxis = null;
    setIsDragging(false);
  };

  const stepCarousel = (direction) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const panel = vp.querySelector('.hstory-panel');
    const step = panel ? panel.getBoundingClientRect().width + 32 : vp.clientWidth * 0.72;
    vp.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const totalFormatted = String(slides.length).padStart(2, '0');
  const currentFormatted = String(activeSlide).padStart(2, '0');

  return (
    <section
      id={id}
      className={`hstory-outer is-flow ${className}`}
      aria-label={title || 'Ecological Narrative'}
    >
      <div className="hstory-sticky">
        <div className="full-width-inner hstory-header">
          <div className="hstory-header-left">
            <div className="hstory-top-row">
              {eyebrow && <span className="eyebrow">{eyebrow}</span>}
              {headerAction}
            </div>
            {title && <h2 className="hstory-title">{title}</h2>}
            {subtitle && <p className="hstory-subtitle">{subtitle}</p>}
          </div>

          <div className="hstory-progress-meta">
            <div className="hstory-controls-row">
              <div className="hstory-counter" aria-hidden="true">
                <span className="hstory-counter-current">{currentFormatted}</span>
                <span className="hstory-counter-sep">/</span>
                <span className="hstory-counter-total">{totalFormatted}</span>
              </div>
              <div className="hstory-nav-btns" aria-label="Carousel Navigation">
                <button
                  type="button"
                  className="hstory-nav-btn"
                  disabled={!canPrev}
                  onClick={() => stepCarousel(-1)}
                  aria-label="Previous slide"
                >
                  ←
                </button>
                <button
                  type="button"
                  className="hstory-nav-btn"
                  disabled={!canNext}
                  onClick={() => stepCarousel(1)}
                  aria-label="Next slide"
                >
                  →
                </button>
              </div>
            </div>
            <div className="hstory-rail" aria-hidden="true">
              <div ref={progressBarRef} className="hstory-rail-fill" />
            </div>
            <span className="hstory-hint">Slide horizontally or use arrows →</span>
          </div>
        </div>

        <div
          ref={viewportRef}
          className={`hstory-viewport ${isDragging ? 'is-dragging' : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <div className="hstory-track">
            {slides.map((slide, idx) => (
              <article key={slide.id || idx} className="hstory-panel">
                <div className="hstory-panel-media">
                  <img
                    src={slide.image}
                    alt={slide.imageAlt || slide.title}
                    className="hstory-panel-img"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                  <span className="hstory-panel-index">
                    {slide.code || String(idx + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="hstory-panel-body">
                  {slide.tag && <span className="hstory-panel-tag">{slide.tag}</span>}
                  {slide.location && <span className="hstory-panel-location">{slide.location}</span>}
                  <h3 className="hstory-panel-title">{slide.title}</h3>
                  <p className="hstory-panel-desc">{slide.description || slide.desc}</p>
                  {(slide.stat1 || slide.stat2) && (
                    <div className="hstory-panel-meta">
                      {slide.stat1 && <span>{slide.stat1}</span>}
                      {slide.stat2 && <span>{slide.stat2}</span>}
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
