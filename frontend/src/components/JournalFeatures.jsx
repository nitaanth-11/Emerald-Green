import React, { useEffect, useRef, useState } from 'react';
import { extractSentenceForTerm } from '../data/journalKnowledge';
import { RevealBlock } from './RevealBlock';
import { useSmoothScroll } from '../context/SmoothScrollContext';

/* ==========================================================================
   1. INTERACTIVE ECOLOGICAL GLOSSARY (Inline Term Highlighter + Glass Popup)
   ========================================================================== */

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Renders article prose while subtly underlining the FIRST occurrence of
 * verified ecological glossary terms found in the text.
 */
export function GlossaryRichText({
  text,
  glossary,
  claimedTerms,
  activeTermId,
  onOpenTerm,
  onScheduleHover,
  onCancelHover,
}) {
  if (!text) return null;

  const segments = [];
  let cursor = 0;

  // Build ordered matches for unclaimed glossary terms in this paragraph
  const matches = [];
  for (const entry of glossary || []) {
    if (claimedTerms.has(entry.id)) continue;
    for (const pattern of entry.patterns || []) {
      const regex = new RegExp(`\\b(${escapeRegExp(pattern)})\\b`, 'i');
      const m = regex.exec(text);
      if (m) {
        matches.push({
          start: m.index,
          end: m.index + m[0].length,
          matchedText: m[0],
          entry: {
            ...entry,
            articleContext: entry.whyItMatters || extractSentenceForTerm(text, m[0]),
          },
        });
        break;
      }
    }
  }

  matches.sort((a, b) => a.start - b.start);

  // Filter overlapping matches & claim each matched term once per article
  const nonOverlapping = [];
  let lastEnd = 0;
  for (const m of matches) {
    if (m.start >= lastEnd && !claimedTerms.has(m.entry.id)) {
      claimedTerms.add(m.entry.id);
      nonOverlapping.push(m);
      lastEnd = m.end;
    }
  }

  if (nonOverlapping.length === 0) {
    return text;
  }

  nonOverlapping.forEach((m, idx) => {
    if (m.start > cursor) {
      segments.push(text.slice(cursor, m.start));
    }
    const isActive = activeTermId === m.entry.id;
    segments.push(
      <button
        key={`${m.entry.id}-${idx}`}
        type="button"
        className={`glossary-term ${isActive ? 'is-active' : ''}`}
        aria-expanded={isActive}
        aria-haspopup="dialog"
        onClick={(e) => {
          e.stopPropagation();
          onOpenTerm(m.entry, e.currentTarget.getBoundingClientRect());
        }}
        onMouseEnter={(e) => {
          onScheduleHover(m.entry, e.currentTarget.getBoundingClientRect());
        }}
        onMouseLeave={onCancelHover}
        onFocus={(e) => {
          onScheduleHover(m.entry, e.currentTarget.getBoundingClientRect());
        }}
        onBlur={onCancelHover}
      >
        {m.matchedText}
      </button>
    );
    cursor = m.end;
  });

  if (cursor < text.length) {
    segments.push(text.slice(cursor));
  }

  return segments;
}

export function GlossaryPopup({ activeGlossary, onClose, onPopupMouseEnter, onPopupMouseLeave }) {
  const popupRef = useRef(null);

  useEffect(() => {
    if (!activeGlossary) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const onPointerDown = (e) => {
      if (
        popupRef.current &&
        !popupRef.current.contains(e.target) &&
        !(e.target instanceof Element && e.target.closest('.glossary-term'))
      ) {
        onClose();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [activeGlossary, onClose]);

  if (!activeGlossary) return null;

  const { entry, rect } = activeGlossary;

  // Viewport-safe compact floating popover positioned beside/below the hovered term
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const popupWidth = Math.min(300, vw - 24);
  const left = Math.max(12, Math.min(rect.left, vw - popupWidth - 12));
  const preferBelow = rect.bottom + 210 < vh;
  const top = preferBelow ? rect.bottom + 8 : Math.max(88, rect.top - 196);

  return (
    <div
      ref={popupRef}
      role="dialog"
      aria-label={`Ecological glossary: ${entry.term}`}
      className="glossary-popup"
      style={{ '--popup-left': `${Math.round(left)}px`, '--popup-top': `${Math.round(top)}px` }}
      onMouseEnter={onPopupMouseEnter}
      onMouseLeave={onPopupMouseLeave}
    >
      <div className="glossary-popup-head">
        <span className="glossary-popup-kicker">Ecological Glossary</span>
        <button
          type="button"
          className="glossary-popup-close"
          onClick={onClose}
          aria-label="Close glossary definition"
        >
          ✕
        </button>
      </div>

      <h3 className="glossary-popup-term">{entry.term}</h3>
      <p className="glossary-popup-def">{entry.definition}</p>
      {entry.plainExplanation && <p className="glossary-popup-plain">{entry.plainExplanation}</p>}

      {entry.articleContext && (
        <div className="glossary-popup-why">
          <span className="glossary-why-label">Context in This Article</span>
          <p>{entry.articleContext}</p>
        </div>
      )}

      {entry.related && (
        <div className="glossary-popup-related">
          <span>Related concept:</span> <strong>{entry.related}</strong>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   2. ECOLOGY LENS — Context-Sensitive Editorial Insight
   ========================================================================== */

export function EcologyLensNote({ lens }) {
  if (!lens) return null;
  return (
    <aside className="ecology-lens" aria-label={`Ecology Lens: ${lens.label}`}>
      <div className="ecology-lens-head">
        <span className="ecology-lens-dot" aria-hidden="true" />
        <span className="ecology-lens-kicker">Ecology Lens</span>
        <span className="ecology-lens-sep" aria-hidden="true">
          •
        </span>
        <span className="ecology-lens-topic">{lens.label}</span>
      </div>
      <p className="ecology-lens-text">{lens.insight}</p>
    </aside>
  );
}

/* ==========================================================================
   3. LIVING ARTICLE TIMELINE (Conditional Ecological Sequence)
   ========================================================================== */

export function ArticleTimeline({ timeline }) {
  const [activeIdx, setActiveIdx] = useState(0);

  if (!timeline || !Array.isArray(timeline.stages) || timeline.stages.length === 0) {
    return null;
  }

  const activeStage = timeline.stages[activeIdx] || timeline.stages[0];

  return (
    <section
      id="article-timeline"
      className="journal-timeline"
      aria-labelledby="journal-timeline-heading"
    >
      <RevealBlock>
        <div className="journal-section-head">
          <span className="eyebrow">{timeline.eyebrow}</span>
          <h2 id="journal-timeline-heading" className="journal-section-title">
            {timeline.title}
          </h2>
          <p className="journal-section-note">{timeline.note}</p>
        </div>
      </RevealBlock>

      {/* Interactive Stage Track (Horizontal on Desktop, Vertical on Mobile) */}
      <div className="timeline-track" role="tablist" aria-label="Ecological sequence stages">
        {timeline.stages.map((stage, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={stage.num}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`timeline-node ${isActive ? 'is-active' : ''}`}
              onClick={() => setActiveIdx(idx)}
            >
              <span className="timeline-node-num">{stage.num}</span>
              <span className="timeline-node-dot" aria-hidden="true" />
              <span className="timeline-node-label">{stage.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Stage Detail Panel */}
      <div
        className={`timeline-stage-card ${activeStage.image ? '' : 'is-text-only'}`}
        role="tabpanel"
      >
        {activeStage.image && (
          <div className="timeline-stage-media">
            <img
              src={activeStage.image}
              alt={activeStage.label}
              className="timeline-stage-img"
              loading="lazy"
              decoding="async"
            />
          </div>
        )}
        <div className="timeline-stage-copy">
          <span className="timeline-stage-badge">Stage {activeStage.num}</span>
          <h3 className="timeline-stage-title">{activeStage.label}</h3>
          <p className="timeline-stage-desc">{activeStage.summary}</p>
          <div className="timeline-stage-nav">
            <button
              type="button"
              className="btn btn-cite"
              disabled={activeIdx === 0}
              onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
            >
              ← Previous
            </button>
            <button
              type="button"
              className="btn btn-cite"
              disabled={activeIdx === timeline.stages.length - 1}
              onClick={() => setActiveIdx((i) => Math.min(timeline.stages.length - 1, i + 1))}
            >
              Next Stage →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   4. BEYOND THE ARTICLE — Signature 3-Stage Editorial Synthesis
   ========================================================================== */

export function BeyondTheArticle({ stages }) {
  if (!Array.isArray(stages) || stages.length < 3) return null;

  return (
    <section
      id="beyond-the-article"
      className="beyond-section"
      aria-labelledby="beyond-heading"
    >
      <RevealBlock>
        <div className="beyond-header">
          <span className="beyond-kicker">Beyond the Article</span>
          <h2 id="beyond-heading" className="beyond-subtitle">
            From Research to Real-World Understanding
          </h2>
        </div>
      </RevealBlock>

      <div className="beyond-stages">
        {stages.map((stage, idx) => (
          <RevealBlock key={stage.num} delay={idx * 90} className="beyond-stage">
            <div className="beyond-stage-top">
              <span className="beyond-stage-num">{stage.num}</span>
              <span className="beyond-stage-line" aria-hidden="true" />
            </div>
            <span className="beyond-stage-kind">{stage.kind}</span>
            <h3 className="beyond-stage-title">{stage.title}</h3>
            <p className="beyond-stage-text">{stage.text}</p>
          </RevealBlock>
        ))}
      </div>
    </section>
  );
}

/* ==========================================================================
   5. VISUAL EVIDENCE & SOURCE TRAIL — Interactive Side Panel / Bottom Sheet
   ========================================================================== */

export function EvidenceDrawer({ source, articleAuthor, previewImage, onClose }) {
  const closeRef = useRef(null);
  const { getLenis } = useSmoothScroll();

  useEffect(() => {
    if (!source) return undefined;

    const lenis = getLenis();
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    closeRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [source, onClose, getLenis]);

  if (!source) return null;

  const hasTable = Array.isArray(source.preview_rows) && source.preview_rows.length > 0;
  const publisher = source.author || articleAuthor || null;
  const visualUrl = source.image_url || previewImage || null;

  return (
    <div
      className="evidence-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="evidence-drawer" data-lenis-prevent>
        <div className="evidence-drawer-head">
          <div>
            <span className="glossary-popup-kicker">Visual Evidence &amp; Source Trail</span>
            <h2 id="evidence-drawer-title" className="evidence-drawer-title">
              {source.name}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="project-modal-close evidence-close-btn"
            onClick={onClose}
            aria-label="Close evidence panel"
          >
            ✕
          </button>
        </div>

        {visualUrl && !hasTable && (
          <figure className="evidence-drawer-figure">
            <img
              src={visualUrl}
              alt={`Supporting visual for ${source.name}`}
              className="evidence-drawer-img"
              loading="lazy"
              decoding="async"
            />
            <figcaption className="evidence-drawer-caption">{source.name}</figcaption>
          </figure>
        )}

        <div className="evidence-drawer-meta">
          {source.kind && (
            <div className="pub-meta-item">
              <span className="pub-meta-label">Source Type</span>
              <span className="pub-meta-value">
                {source.kind === 'sheet' ? 'Spreadsheet Dataset' : source.kind.toUpperCase()}
              </span>
            </div>
          )}
          {publisher && (
            <div className="pub-meta-item">
              <span className="pub-meta-label">Attribution</span>
              <span className="pub-meta-value pub-author-name">{publisher}</span>
            </div>
          )}
          {source.modified_time && (
            <div className="pub-meta-item">
              <span className="pub-meta-label">Reference Date</span>
              <span className="pub-meta-value">{source.modified_time}</span>
            </div>
          )}
          {source.mime_type && (
            <div className="pub-meta-item">
              <span className="pub-meta-label">Format</span>
              <span className="pub-meta-value">{source.mime_type}</span>
            </div>
          )}
        </div>

        {source.description && <p className="evidence-drawer-desc">{source.description}</p>}

        {hasTable && (
          <div className="evidence-drawer-preview">
            <span className="pub-meta-label" style={{ display: 'block', marginBottom: '0.6rem' }}>
              Live Dataset Preview
            </span>
            <div className="sheet-table-scroll">
              <table className="sheet-table">
                <thead>
                  <tr>
                    {source.preview_rows[0].map((cell, idx) => (
                      <th key={idx}>{cell}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {source.preview_rows.slice(1).map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="evidence-drawer-actions">
          <a
            href={source.view_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary btn-large"
          >
            <span>Open Original Source ↗</span>
          </a>
          {source.download_url && source.download_url !== source.view_url && (
            <a
              href={source.download_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-large"
            >
              <span>Download File</span>
            </a>
          )}
        </div>
      </aside>
    </div>
  );
}
