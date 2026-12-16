import React, { useEffect, useRef } from 'react';
import { useInView } from '../hooks/useScrollReveal';
import { useSmoothScroll } from '../context/SmoothScrollContext';

/**
 * Reusable editorial image reveal component.
 * Uses clip-path masking + subtle scale settle triggered on scroll, with optional
 * subtle Lenis-synchronized vertical parallax. Respects prefers-reduced-motion.
 */
export function ImageReveal({
  src,
  alt,
  className = '',
  imgClassName = '',
  direction = 'up',
  delay = 0,
  parallax = false,
  parallaxSpeed = 16,
  aspectRatio,
  loading = 'lazy',
  fetchPriority,
  children,
}) {
  const containerRef = useRef(null);
  const mediaRef = useRef(null);
  const inView = useInView(containerRef, 0.08);
  const { subscribeScroll } = useSmoothScroll();

  useEffect(() => {
    if (!parallax) return undefined;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    const updateParallax = () => {
      const container = containerRef.current;
      const media = mediaRef.current;
      if (!container || !media) return;
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      if (rect.bottom < -100 || rect.top > vh + 100) return;
      const centerProgress = (rect.top + rect.height / 2 - vh / 2) / vh;
      const offset = Math.max(-parallaxSpeed, Math.min(parallaxSpeed, centerProgress * parallaxSpeed));
      media.style.setProperty('--parallax-y', `${offset.toFixed(2)}px`);
    };

    updateParallax();
    return subscribeScroll(updateParallax);
  }, [parallax, parallaxSpeed, subscribeScroll]);

  return (
    <div
      ref={containerRef}
      className={`image-reveal image-reveal--${direction} ${inView ? 'is-revealed' : ''} ${
        parallax ? 'has-parallax' : ''
      } ${className}`}
      style={{
        ...(aspectRatio ? { aspectRatio } : {}),
        ...(delay ? { '--reveal-delay': `${delay}ms` } : {}),
      }}
    >
      <div ref={mediaRef} className="image-reveal-media">
        <img
          src={src}
          alt={alt}
          className={`image-reveal-img ${imgClassName}`}
          loading={loading}
          decoding="async"
          fetchPriority={fetchPriority}
        />
      </div>
      {children}
    </div>
  );
}
