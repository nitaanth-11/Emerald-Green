import React, { useEffect, useRef } from 'react';
import { useSmoothScroll } from '../context/SmoothScrollContext';

/**
 * Immersive spacious modal for inspecting a project in detail.
 * - Blurred dark backdrop (`backdrop-filter`)
 * - Smooth open/close transitions
 * - Closes on Escape key and backdrop click
 * - Pauses Lenis + locks background scroll cleanly while open
 */
export function ProjectModal({ project, onClose, onJumpToAction }) {
  const closeBtnRef = useRef(null);
  const { getLenis } = useSmoothScroll();

  useEffect(() => {
    if (!project) return undefined;

    const lenis = getLenis();
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    // Move focus to close button for keyboard accessibility
    closeBtnRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [project, onClose, getLenis]);

  if (!project) return null;

  return (
    <div
      className="project-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="project-modal-dialog" data-lenis-prevent>
        <button
          ref={closeBtnRef}
          type="button"
          className="project-modal-close"
          onClick={onClose}
          aria-label="Close project details"
        >
          <span aria-hidden="true">✕</span>
        </button>

        <div className="project-modal-media">
          <img
            src={project.image}
            alt={project.imageAlt || project.title}
            className="project-modal-img"
            decoding="async"
          />
          <div className="project-modal-media-scrim" aria-hidden="true" />
          <div className="project-modal-media-badges">
            <span className="project-modal-code">{project.code}</span>
            <span className="eyebrow">{project.tag}</span>
          </div>
        </div>

        <div className="project-modal-content">
          <span className="project-modal-location">{project.location}</span>
          <h2 id="project-modal-title" className="project-modal-title">
            {project.title}
          </h2>
          <p className="project-modal-desc">{project.desc}</p>

          <div className="project-modal-pillars" aria-label="Core Focus Areas">
            <div className="project-modal-pillar">
              <span className="project-modal-pillar-label">Primary Focus</span>
              <span className="project-modal-pillar-value">{project.stat1}</span>
            </div>
            <div className="project-modal-pillar">
              <span className="project-modal-pillar-label">Civic Action</span>
              <span className="project-modal-pillar-value">{project.stat2}</span>
            </div>
          </div>

          <div className="project-modal-actions">
            {onJumpToAction && (
              <button
                type="button"
                className="btn btn-primary btn-large"
                onClick={() => {
                  onClose();
                  setTimeout(() => onJumpToAction(), 60);
                }}
              >
                <span>Join Ward Watch or Report</span>
                <span aria-hidden="true">→</span>
              </button>
            )}
            <button type="button" className="btn btn-outline btn-large" onClick={onClose}>
              Close Preview
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
