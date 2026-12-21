import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ImageReveal } from '../components/ImageReveal';
import { RevealBlock } from '../components/RevealBlock';
import { GlossaryPopup } from '../components/JournalFeatures';
import { DriveBlogRenderer, PublicationSourceBar } from '../components/DriveBlogRenderer';
import { getArticleGlossary } from '../data/journalKnowledge';
import { useGlossaryPopover } from '../hooks/useGlossaryPopover';
import { calculateReadingTime, formatDisplayDate } from '../utils/articleUtils';

const EDITORIAL_COVERS = [
  '/images/editorial-shade-corridor.jpg',
  '/images/editorial-urban-ecology.jpg',
  '/images/editorial-watershed.jpg',
  '/images/editorial-biodiversity.jpg',
  '/images/editorial-floodplain.jpg',
];

function getArticleCover(article, index = 0) {
  if (article?.cover_image) return article.cover_image;
  return EDITORIAL_COVERS[index % EDITORIAL_COVERS.length];
}

export function BlogPage({ blogState, onOpenSource }) {
  const { featuredArticle, articles, pdfs, sheets, syncing, refreshArticles } = blogState;
  const [copied, setCopied] = useState(false);
  const {
    activeGlossary,
    closeGlossary,
    handleOpenTerm,
    handleScheduleHover,
    handleCancelHover,
    handlePopupMouseEnter,
    handlePopupMouseLeave,
  } = useGlossaryPopover();

  const featuredGlossary = useMemo(() => getArticleGlossary(featuredArticle), [featuredArticle]);
  const claimedGlossaryTerms = new Set();

  const otherArticles = articles.filter((a) => a.id !== featuredArticle?.id);
  const sheetWithPreview = sheets.find(
    (s) => Array.isArray(s.preview_rows) && s.preview_rows.length > 0
  );
  const featuredReading = calculateReadingTime(featuredArticle);
  const featuredDate = formatDisplayDate(featuredArticle?.published_date);

  const keyFinding =
    featuredArticle?.summary ||
    (Array.isArray(featuredArticle?.paragraphs) ? featuredArticle.paragraphs[0] : '') ||
    '';

  const handleCopyCitation = () => {
    if (!featuredArticle) return;
    const citation = `${featuredArticle.author || 'Emerald Green Environment Trust'} (${
      featuredArticle.published_date || new Date().getFullYear()
    }). "${featuredArticle.title}". Source: ${
      featuredArticle.publication_source?.file_name || featuredArticle.file_name || 'Drive Archive'
    }.`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(citation).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      });
    }
  };

  return (
    <main className="page-main content-page content-page--blog">
      {/* Subpage Top Navigation Bar */}
      <div className="subpage-bar">
        <div className="full-width-inner subpage-bar-inner">
          <Link to="/" className="btn btn-outline btn-back">
            ← Back to Home
          </Link>
          <span className="subpage-crumb">Emerald Green Environment Trust / Blog &amp; Publications</span>
        </div>
      </div>

      {/* Editorial Journal Header */}
      <section className="page-hero-editorial">
        <div className="full-width-inner blog-hero-row">
          <div className="blog-hero-text">
            <RevealBlock>
              <span className="journal-masthead-tag">
                <span className="journal-masthead-dot" aria-hidden="true" />
                <span>Emerald Green Journal • Live Drive Blog Renderer</span>
              </span>
            </RevealBlock>
            <RevealBlock delay={70}>
              <h1 className="page-hero-title">
                Emerald Green <em>Journal &amp; Field Research</em>
              </h1>
            </RevealBlock>
            <RevealBlock delay={140}>
              <p className="page-hero-lead">
                Any document, PDF, press clipping, slide deck, or dataset pushed to our Google
                Drive renders automatically into a structured blog publication — with every PDF and
                publication source opening directly on this page.
              </p>
            </RevealBlock>
          </div>

          <RevealBlock delay={160} className="blog-hero-sync">
            <button
              type="button"
              className="btn btn-outline btn-sync"
              onClick={refreshArticles}
              disabled={syncing}
            >
              <span className={`live-dot ${syncing ? 'is-pulsing' : ''}`} />
              <span>{syncing ? 'Syncing Live...' : 'Live Sync Now'}</span>
            </button>
          </RevealBlock>
        </div>
      </section>

      {/* Featured Editorial Article Band */}
      {featuredArticle && (
        <section className="content-band content-band--primary">
          <div className="full-width-inner">
            <article className="blog-featured-editorial">
              <div className="blog-featured-hero">
                <Link
                  to={`/blog/${encodeURIComponent(featuredArticle.id)}`}
                  className="blog-featured-cover-wrap"
                  aria-label={`Read full article: ${featuredArticle.title}`}
                >
                  <ImageReveal
                    src={getArticleCover(featuredArticle, 0)}
                    alt={featuredArticle.title}
                    direction="up"
                    aspectRatio="16 / 11"
                    className="blog-featured-cover"
                    loading="eager"
                  />
                </Link>

                <RevealBlock delay={80} className="blog-featured-intro">
                  <div className="featured-top-meta">
                    <span className="pill-tag">{featuredArticle.category}</span>
                    <span className="pill-slate">Featured Briefing</span>
                  </div>

                  <h2 className="blog-featured-headline">
                    <Link to={`/blog/${encodeURIComponent(featuredArticle.id)}`}>
                      {featuredArticle.title}
                    </Link>
                  </h2>

                  <div className="blog-featured-byline">
                    {featuredArticle.author && (
                      <span className="blog-byline-author">By {featuredArticle.author}</span>
                    )}
                    {featuredArticle.author && featuredDate && <span aria-hidden="true">•</span>}
                    {featuredDate && <span>{featuredDate}</span>}
                    {featuredReading && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span>{featuredReading.label}</span>
                      </>
                    )}
                  </div>

                  {keyFinding && (
                    <div className="observatory-step key-finding-box" style={{ marginBottom: '1.25rem' }}>
                      <div className="step-label-row">
                        <span className="step-num">01</span>
                        <span className="step-title">Key Finding</span>
                      </div>
                      <p className="key-finding-text">{keyFinding}</p>
                    </div>
                  )}

                  <div className="about-actions" style={{ marginBottom: 0 }}>
                    <Link
                      to={`/blog/${encodeURIComponent(featuredArticle.id)}`}
                      className="btn btn-primary btn-large"
                    >
                      <span>Open Full Reading View</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                    {featuredArticle.publication_source && (
                      <button
                        type="button"
                        className="btn btn-outline btn-large"
                        onClick={() => onOpenSource?.(featuredArticle.publication_source)}
                      >
                        <span>Inspect Publication Source</span>
                      </button>
                    )}
                  </div>
                </RevealBlock>
              </div>

              {/* Full Research Article Body via Universal DriveBlogRenderer + Zero-Redirect Open Evidence */}
              <RevealBlock delay={100} className="blog-featured-reading">
                <div className="observatory-step">
                  <div className="step-label-row">
                    <span className="step-num">02</span>
                    <span className="step-title">Full Research Article</span>
                  </div>
                  <div className="featured-article-body editorial-prose">
                    <DriveBlogRenderer
                      article={featuredArticle}
                      glossary={featuredGlossary}
                      claimedTerms={claimedGlossaryTerms}
                      activeTermId={activeGlossary?.entry.id || null}
                      onOpenTerm={handleOpenTerm}
                      onScheduleHover={handleScheduleHover}
                      onCancelHover={handleCancelHover}
                      onOpenSource={onOpenSource}
                    />
                  </div>
                </div>

                <div
                  className="observatory-step open-evidence-box"
                  aria-label="Source of Publication and Open Evidence"
                  style={{ marginBottom: 0 }}
                >
                  <div className="evidence-head">
                    <div className="step-label-row">
                      <span className="step-num">03</span>
                      <span className="step-title">
                        Source of Publication — Opens Directly on Page
                      </span>
                    </div>
                    <button type="button" className="btn btn-cite" onClick={handleCopyCitation}>
                      {copied ? 'Citation Copied ✓' : 'Copy Public Citation'}
                    </button>
                  </div>

                  <PublicationSourceBar article={featuredArticle} onOpenSource={onOpenSource} />

                  <div className="sources-chip-row" style={{ marginTop: '0.85rem' }}>
                    {pdfs.map((pdf) => (
                      <button
                        key={pdf.id}
                        type="button"
                        className="source-chip inui-source-chip"
                        onClick={() => onOpenSource?.(pdf)}
                      >
                        <span>
                          Open PDF on Page • {pdf.name}
                          {pdf.page_count ? ` (${pdf.page_count} pp)` : ''}
                        </span>
                        <span aria-hidden="true">◉</span>
                      </button>
                    ))}
                    {sheets.map((sheet) => (
                      <button
                        key={sheet.id}
                        type="button"
                        className="source-chip chip-slate inui-source-chip"
                        onClick={() => onOpenSource?.(sheet)}
                      >
                        <span>
                          Open Dataset on Page • {sheet.name}
                          {sheet.total_rows ? ` (${sheet.total_rows} rows)` : ''}
                        </span>
                        <span aria-hidden="true">◉</span>
                      </button>
                    ))}
                  </div>

                  {sheetWithPreview && (
                    <div className="sheet-preview-box">
                      <div className="sheet-preview-head">
                        <h4>
                          Live Data Sheet Preview: {sheetWithPreview.name}
                          {sheetWithPreview.total_rows
                            ? ` (${sheetWithPreview.total_rows} total records)`
                            : ''}
                        </h4>
                        <button
                          type="button"
                          className="btn btn-cite"
                          onClick={() => onOpenSource?.(sheetWithPreview)}
                        >
                          Open Full Searchable Table Here →
                        </button>
                      </div>
                      <div className="sheet-table-scroll">
                        <table className="sheet-table">
                          <thead>
                            <tr>
                              {sheetWithPreview.preview_rows[0].map((cell, idx) => (
                                <th key={idx}>{cell}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {sheetWithPreview.preview_rows.slice(1).map((row, rIdx) => (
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
                </div>
              </RevealBlock>
            </article>
          </div>
        </section>
      )}

      {/* Additional Synced Drive Publications Grid */}
      {otherArticles.length > 0 && (
        <section className="content-band content-band--elevated">
          <div className="full-width-inner">
            <RevealBlock>
              <div className="blog-grid-header">
                <span className="eyebrow">Observatory Archive • Synced From Drive</span>
                <h2 className="section-title">More Published Observatory Reports &amp; PDFs</h2>
              </div>
            </RevealBlock>

            <div className="blog-editorial-grid">
              {otherArticles.map((art, idx) => (
                <RevealBlock key={art.id} delay={idx * 60}>
                  <article className="editorial-article-card">
                    <Link
                      to={`/blog/${encodeURIComponent(art.id)}`}
                      className="editorial-article-media"
                      aria-label={`Read ${art.title}`}
                    >
                      <img
                        src={getArticleCover(art, idx + 1)}
                        alt={art.title}
                        className="editorial-article-img"
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="pill-tag editorial-article-badge">{art.category}</span>
                    </Link>

                    <div className="editorial-article-body">
                      <div className="editorial-article-meta">
                        <span>{formatDisplayDate(art.published_date)}</span>
                        {art.read_time && (
                          <>
                            <span aria-hidden="true">•</span>
                            <span>{art.read_time}</span>
                          </>
                        )}
                      </div>

                      <h3 className="editorial-article-title">
                        <Link to={`/blog/${encodeURIComponent(art.id)}`}>{art.title}</Link>
                      </h3>

                      <p className="editorial-article-excerpt">{art.summary}</p>

                      {/* Clickable Source of Publication directly on Card (opens on UI page!) */}
                      <PublicationSourceBar article={art} onOpenSource={onOpenSource} compact />

                      <div className="editorial-article-footer editorial-article-footer--split">
                        <Link
                          to={`/blog/${encodeURIComponent(art.id)}`}
                          className="editorial-read-link"
                        >
                          <span>Read Full Blog Entry</span>
                          <span className="arrow-glyph" aria-hidden="true">
                            →
                          </span>
                        </Link>
                        {art.content_kind === 'pdf_scan' || art.content_kind === 'pdf_article' ? (
                          <button
                            type="button"
                            className="mini-source mini-source-btn"
                            onClick={() =>
                              onOpenSource?.(
                                art.publication_source || {
                                  id: art.id,
                                  name: art.title,
                                  file_name: art.file_name,
                                  kind: 'pdf',
                                  mime_type: 'application/pdf',
                                  publisher: art.author,
                                  published_date: art.published_date,
                                  page_count: art.page_count,
                                  view_url: `/api/source/view/${art.id}`,
                                  download_url: `/api/source/download/${art.id}`,
                                }
                              )
                            }
                          >
                            Open PDF Here ◉
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </article>
                </RevealBlock>
              ))}
            </div>
          </div>
        </section>
      )}

      <GlossaryPopup
        activeGlossary={activeGlossary}
        onClose={closeGlossary}
        onPopupMouseEnter={handlePopupMouseEnter}
        onPopupMouseLeave={handlePopupMouseLeave}
      />
    </main>
  );
}
