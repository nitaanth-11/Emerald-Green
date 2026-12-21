import React, { useEffect, useRef, useState } from 'react';
import { RevealBlock } from './RevealBlock';
import { useSmoothScroll } from '../context/SmoothScrollContext';

/**
 * Live Google Drive Field Photography Gallery for Our Work.
 * Displays pictures synced from Drive folder `1vmRBLbWyk2941ZWBw_ugCTGxj72CoftI`
 * with an interactive zero-redirect In-UI Lightbox.
 */
export function WorkGallery({ workPhotosState, compact = false }) {
  const { photos = [], loading, syncing, refreshPhotos } = workPhotosState || {};
  const [activeIndex, setActiveIndex] = useState(-1);
  const [zoomed, setZoomed] = useState(false);
  const closeRef = useRef(null);
  const { getLenis } = useSmoothScroll();

  const visiblePhotos = compact ? photos.slice(0, 6) : photos;
  const activePhoto = activeIndex >= 0 && activeIndex < photos.length ? photos[activeIndex] : null;

  useEffect(() => {
    if (!activePhoto) return undefined;

    const lenis = getLenis();
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveIndex(-1);
        setZoomed(false);
      } else if (e.key === 'ArrowRight') {
        setZoomed(false);
        setActiveIndex((idx) => (idx + 1) % photos.length);
      } else if (e.key === 'ArrowLeft') {
        setZoomed(false);
        setActiveIndex((idx) => (idx - 1 + photos.length) % photos.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    closeRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [activePhoto, photos.length, getLenis]);

  const openLightbox = (photoId) => {
    const idx = photos.findIndex((p) => p.id === photoId);
    if (idx >= 0) {
      setZoomed(false);
      setActiveIndex(idx);
    }
  };

  return (
    <section className="work-gallery-section" aria-label="On-Ground Field Photography Gallery">
      <div className="full-width-inner">
        <div className="work-gallery-header">
          <div>
            <RevealBlock>
              <span className="eyebrow">Field Photography • Synced with Google Drive</span>
            </RevealBlock>
            <RevealBlock delay={60}>
              <h2 className="section-title work-gallery-title">
                From the Ground: Our Work in Pictures
              </h2>
            </RevealBlock>
            <RevealBlock delay={110}>
              <p className="section-subtitle">
                Live field documentation and environmental action photographs synced directly from
                our Google Drive archive — click any photograph to inspect full-screen on this page.
              </p>
            </RevealBlock>
          </div>

          <RevealBlock delay={120} className="work-gallery-actions">
            <span className="work-gallery-count">
              <strong>{photos.length}</strong> {photos.length === 1 ? 'Photograph' : 'Photographs'}
            </span>
            <button
              type="button"
              className="btn btn-outline btn-sync"
              onClick={refreshPhotos}
              disabled={syncing}
            >
              <span className={`live-dot ${syncing ? 'is-pulsing' : ''}`} />
              <span>{syncing ? 'Syncing Photos...' : 'Refresh Gallery'}</span>
            </button>
          </RevealBlock>
        </div>

        {loading && photos.length === 0 ? (
          <div className="work-gallery-skeleton-grid" aria-busy="true">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="work-gallery-skeleton" />
            ))}
          </div>
        ) : visiblePhotos.length === 0 ? (
          <div className="work-gallery-empty glass-panel">
            <p>
              No field photographs found yet. Upload images to the connected Google Drive folder
              and they will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="work-gallery-grid">
            {visiblePhotos.map((photo, idx) => (
              <RevealBlock key={photo.id} delay={(idx % 6) * 50}>
                <button
                  type="button"
                  className="work-photo-card"
                  onClick={() => openLightbox(photo.id)}
                  aria-label={`View ${photo.title} full-screen`}
                >
                  <div className="work-photo-media">
                    <img
                      src={photo.url}
                      alt={photo.caption || photo.title}
                      className="work-photo-img"
                      loading={idx < 3 ? 'eager' : 'lazy'}
                      decoding="async"
                    />
                    <div className="work-photo-scrim" aria-hidden="true" />
                    <span className="work-photo-index">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="work-photo-zoom-hint" aria-hidden="true">
                      Inspect ⤢
                    </span>
                  </div>
                  <div className="work-photo-meta">
                    <span className="work-photo-date">{photo.date}</span>
                    <h3 className="work-photo-title">{photo.title}</h3>
                  </div>
                </button>
              </RevealBlock>
            ))}
          </div>
        )}
      </div>

      {/* Zero-Redirect In-UI Lightbox */}
      {activePhoto && (
        <div
          className="work-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Field photograph: ${activePhoto.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setActiveIndex(-1);
              setZoomed(false);
            }
          }}
        >
          <div className="work-lightbox-shell" data-lenis-prevent>
            <div className="work-lightbox-top">
              <div className="work-lightbox-info">
                <span className="pill-tag">
                  Photo {activeIndex + 1} of {photos.length}
                </span>
                <span className="work-lightbox-date">{activePhoto.date}</span>
                <h3 className="work-lightbox-title">{activePhoto.title}</h3>
              </div>

              <div className="work-lightbox-controls">
                <button
                  type="button"
                  className="btn btn-cite"
                  onClick={() => setZoomed((z) => !z)}
                >
                  {zoomed ? 'Fit Screen' : 'Zoom In +'}
                </button>
                <button
                  ref={closeRef}
                  type="button"
                  className="project-modal-close evidence-close-btn"
                  onClick={() => {
                    setActiveIndex(-1);
                    setZoomed(false);
                  }}
                  aria-label="Close photo lightbox"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className={`work-lightbox-stage ${zoomed ? 'is-zoomed' : ''}`}>
              {photos.length > 1 && (
                <button
                  type="button"
                  className="work-lightbox-nav is-prev"
                  onClick={() => {
                    setZoomed(false);
                    setActiveIndex((idx) => (idx - 1 + photos.length) % photos.length);
                  }}
                  aria-label="Previous photograph"
                >
                  ←
                </button>
              )}

              <img
                src={activePhoto.url}
                alt={activePhoto.caption || activePhoto.title}
                className={`work-lightbox-img ${zoomed ? 'is-zoomed' : ''}`}
                onClick={() => setZoomed((z) => !z)}
              />

              {photos.length > 1 && (
                <button
                  type="button"
                  className="work-lightbox-nav is-next"
                  onClick={() => {
                    setZoomed(false);
                    setActiveIndex((idx) => (idx + 1) % photos.length);
                  }}
                  aria-label="Next photograph"
                >
                  →
                </button>
              )}
            </div>

            <div className="work-lightbox-footer">
              <p className="work-lightbox-caption">
                {activePhoto.caption} <span className="work-lightbox-file">({activePhoto.name})</span>
              </p>

              {photos.length > 1 && (
                <div className="work-lightbox-thumbs" role="tablist" aria-label="Gallery thumbnails">
                  {photos.map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeIndex}
                      className={`work-lightbox-thumb ${idx === activeIndex ? 'is-active' : ''}`}
                      onClick={() => {
                        setZoomed(false);
                        setActiveIndex(idx);
                      }}
                    >
                      <img src={p.url} alt={p.title} loading="lazy" decoding="async" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
