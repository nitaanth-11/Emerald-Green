import React, { useEffect, useRef, useState } from 'react';
import { useSmoothScroll } from '../context/SmoothScrollContext';

/**
 * Lenis-synchronized scroll-linked horizontal storytelling section.
 *
 * Desktop (fine pointer + motion allowed):
 * - Pins cleanly with CSS `position: sticky` inside a dynamically measured scroll wrapper.
 * - Translates slides horizontally via GPU-accelerated `translate3d` inside the single
 *   Lenis scroll subscriber (no scroll hijacking, no competing RAF loops, no per-frame React state).
 *
 * Touch / narrow viewports / prefers-reduced-motion:
 * - Renders cleanly as a responsive horizontal touch-swipe layout without scroll pinning.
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
  const outerRef = useRef(null);
  const trackRef = useRef(null);
  const progressBarRef = useRef(null);
  const counterRef = useRef(null);
  const [isPinnedMode, setIsPinnedMode] = useState(false);
  const { subscribeScroll } = useSmoothScroll();

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const coarseQuery = window.matchMedia('(pointer: coarse)');
    const narrowQuery = window.matchMedia('(max-width: 960px)');
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const evaluate = () => {
      setIsPinnedMode(!coarseQuery.matches && !narrowQuery.matches && !reducedQuery.matches);
    };

    evaluate();
    coarseQuery.addEventListener?.('change', evaluate);
    narrowQuery.addEventListener?.('change', evaluate);
    reducedQuery.addEventListener?.('change', evaluate);

    return () => {
      coarseQuery.removeEventListener?.('change', evaluate);
      narrowQuery.removeEventListener?.('change', evaluate);
      reducedQuery.removeEventListener?.('change', evaluate);
    };
  }, []);

  useEffect(() => {
    const outer = outerRef.current;
    const track = trackRef.current;
    if (!outer || !track) return undefined;

    if (!isPinnedMode) {
      outer.style.height = '';
      track.style.transform = '';
      return undefined;
    }

    let maxTranslate = 0;

    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      maxTranslate = Math.max(0, track.scrollWidth - vw);
      outer.style.height = `${Math.round(vh + maxTranslate * 1.05)}px`;
    };

    const update = () => {
      const rect = outer.getBoundingClientRect();
      const scrollable = Math.max(1, outer.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      const progress = Math.max(0, Math.min(1, raw));

      track.style.transform = `translate3d(${(-progress * maxTranslate).toFixed(2)}px, 0, 0)`;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.04, progress).toFixed(4)})`;
      }

      if (counterRef.current && slides.length > 0) {
        const idx = Math.min(slides.length, Math.max(1, Math.round(progress * (slides.length - 1)) + 1));
        const formatted = String(idx).padStart(2, '0');
        if (counterRef.current.textContent !== formatted) {
          counterRef.current.textContent = formatted;
        }
      }
    };

    measure();
    update();

    const unsubscribe = subscribeScroll(update);
    const onResize = () => {
      measure();
      update();
    };
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      unsubscribe();
      window.removeEventListener('resize', onResize);
      outer.style.height = '';
      track.style.transform = '';
    };
  }, [isPinnedMode, slides.length, subscribeScroll]);

  const totalFormatted = String(slides.length).padStart(2, '0');

  return (
    <section
      id={id}
      ref={outerRef}
      className={`hstory-outer ${isPinnedMode ? 'is-pinned' : 'is-flow'} ${className}`}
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

          <div className="hstory-progress-meta" aria-hidden="true">
            <div className="hstory-counter">
              <span ref={counterRef} className="hstory-counter-current">
                01
              </span>
              <span className="hstory-counter-sep">/</span>
              <span className="hstory-counter-total">{totalFormatted}</span>
            </div>
            <div className="hstory-rail">
              <div ref={progressBarRef} className="hstory-rail-fill" />
            </div>
            <span className="hstory-hint">
              {isPinnedMode ? 'Scroll to explore sequence →' : 'Swipe horizontally →'}
            </span>
          </div>
        </div>

        <div className="hstory-viewport">
          <div ref={trackRef} className="hstory-track">
            {slides.map((slide, idx) => (
              <article key={slide.id || idx} className="hstory-panel">
                <div className="hstory-panel-media">
                  <img
                    src={slide.image}
                    alt={slide.imageAlt || slide.title}
                    className="hstory-panel-img"
                    loading="lazy"
                    decoding="async"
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
