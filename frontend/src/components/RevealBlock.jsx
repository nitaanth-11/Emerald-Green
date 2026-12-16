import React, { useRef } from 'react';
import { useInView } from '../hooks/useScrollReveal';

/**
 * Lightweight scroll-triggered reveal wrapper for editorial text & cards.
 * Keeps durations crisp so content is never delayed.
 */
export function RevealBlock({
  children,
  className = '',
  delay = 0,
  as: Component = 'div',
  threshold = 0.08,
}) {
  const ref = useRef(null);
  const inView = useInView(ref, threshold);

  return (
    <Component
      ref={ref}
      className={`reveal-block ${inView ? 'is-revealed' : ''} ${className}`}
      style={delay ? { '--reveal-delay': `${delay}ms` } : undefined}
    >
      {children}
    </Component>
  );
}
