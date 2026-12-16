import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ImageReveal } from '../components/ImageReveal';
import { RevealBlock } from '../components/RevealBlock';
import {
  ArticleTimeline,
  BeyondTheArticle,
  EcologyLensNote,
  EvidenceDrawer,
  GlossaryPopup,
  GlossaryRichText,
} from '../components/JournalFeatures';
import {
  buildArticleTimeline,
  buildBeyondTheArticle,
  getArticleGlossary,
  selectEcologyLenses,
} from '../data/journalKnowledge';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { useArticleSEO } from '../hooks/useArticleSEO';
import { useGlossaryPopover } from '../hooks/useGlossaryPopover';
import {
  buildArticleOutline,
  calculateReadingTime,
  extractAtAGlanceTakeaways,
  formatDisplayDate,
  parseArticleBlocks,
} from '../utils/articleUtils';

const EDITORIAL_COVERS = [
  '/images/editorial-shade-corridor.jpg',
  '/images/editorial-urban-ecology.jpg',
  '/images/editorial-watershed.jpg',
  '/images/editorial-biodiversity.jpg',
  '/images/editorial-floodplain.jpg',
];

function getArticleCover(index = 0) {
  return EDITORIAL_COVERS[Math.max(0, index) % EDITORIAL_COVERS.length];
}

export function ArticleDetailPage({ blogState }) {
  const { id } = useParams();
  const [linkCopied, setLinkCopied] = useState(false);
  const [citationCopied, setCitationCopied] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState('');
  const [activeEvidence, setActiveEvidence] = useState(null);
  const {
    activeGlossary,
    closeGlossary,
    handleOpenTerm,
    handleScheduleHover,
    handleCancelHover,
    handlePopupMouseEnter,
    handlePopupMouseLeave,
  } = useGlossaryPopover();
  const progressRef = useRef(null);
  const railPercentRef = useRef(null);
  const articleRef = useRef(null);
  const mobileRailRef = useRef(null);
  const { scrollTo, subscribeScroll } = useSmoothScroll();

  const decodedId = id ? decodeURIComponent(id) : '';
  const allArticles = blogState.articles || [];
  const currentIndex = allArticles.findIndex((a) => a.id === decodedId);
  const article =
    (currentIndex >= 0 ? allArticles[currentIndex] : null) || blogState.featuredArticle;

  const coverImage = article?.image_url || getArticleCover(currentIndex >= 0 ? currentIndex : 0);

  const rawParagraphs = useMemo(() => {
    if (!article) return [];
    if (Array.isArray(article.paragraphs) && article.paragraphs.length > 0) {
      return article.paragraphs;
    }
    return article.summary ? [article.summary] : [];
  }, [article]);

  const { blocks, headings } = useMemo(() => parseArticleBlocks(rawParagraphs), [rawParagraphs]);
  const readingStats = useMemo(() => calculateReadingTime(article), [article]);
  const takeaways = useMemo(() => extractAtAGlanceTakeaways(article, 3), [article]);
  const articleGlossary = useMemo(() => getArticleGlossary(article), [article]);
  const ecologyLenses = useMemo(
    () => selectEcologyLenses(article, blocks, takeaways),
    [article, blocks, takeaways]
  );
  const beyondStages = useMemo(() => buildBeyondTheArticle(article), [article]);
  const articleTimeline = useMemo(() => buildArticleTimeline(article), [article]);

  const publishedDate = formatDisplayDate(article?.published_date);
  const updatedDateRaw = formatDisplayDate(article?.modified_time);
  const showUpdatedDate = Boolean(updatedDateRaw && updatedDateRaw !== publishedDate);

  // Dynamic SEO title, meta description, canonical URL, Open Graph, and Schema.org BlogPosting JSON-LD
  useArticleSEO(article, {
    coverImage,
    wordCount: readingStats?.words,
  });

  const prevArticle = currentIndex > 0 ? allArticles[currentIndex - 1] : null;
  const nextArticle =
    currentIndex >= 0 && currentIndex < allArticles.length - 1
      ? allArticles[currentIndex + 1]
      : null;

  const relatedArticles = useMemo(() => {
    if (!article) return [];
    const others = allArticles.filter((a) => a.id !== article.id);
    others.sort((a, b) => {
      const aMatch = a.category && a.category === article.category ? 0 : 1;
      const bMatch = b.category && b.category === article.category ? 0 : 1;
      return aMatch - bMatch;
    });
    return others.slice(0, 3);
  }, [allArticles, article]);

  const hasSources =
    (blogState.pdfs && blogState.pdfs.length > 0) ||
    (blogState.sheets && blogState.sheets.length > 0) ||
    Boolean(article?.pdf_url) ||
    Boolean(article?.sheet_url) ||
    Boolean(article?.view_url);

  const outlineItems = useMemo(
    () =>
      buildArticleOutline({
        headings,
        hasTakeaways: takeaways.length >= 2,
        hasTimeline: Boolean(articleTimeline),
        hasBeyond: Boolean(beyondStages),
        hasSources,
        hasRelated: true,
      }),
    [headings, takeaways.length, articleTimeline, beyondStages, hasSources]
  );

  // Synchronize reading progress bar + Editorial Insight Rail active section with Lenis
  useEffect(() => {
    if (outlineItems.length > 0) {
      setActiveSectionId((prev) => prev || outlineItems[0].id);
    }

    let currentActive = outlineItems[0]?.id || '';

    const updateProgressAndActive = () => {
      const el = articleRef.current;
      const bar = progressRef.current;
      if (el && bar) {
        const rect = el.getBoundingClientRect();
        const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.6);
        const passed = Math.max(0, -rect.top);
        const ratio = Math.max(0, Math.min(1, passed / total));
        bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
        if (railPercentRef.current) {
          railPercentRef.current.textContent = `${Math.round(ratio * 100)}%`;
        }
      }

      const thresholdY = 148;
      let nextActive = outlineItems[0]?.id || '';
      for (const item of outlineItems) {
        const target = document.getElementById(item.id);
        if (target && target.getBoundingClientRect().top <= thresholdY) {
          nextActive = item.id;
        }
      }
      if (nextActive && nextActive !== currentActive) {
        currentActive = nextActive;
        setActiveSectionId(nextActive);
      }
    };

    updateProgressAndActive();
    return subscribeScroll(updateProgressAndActive);
  }, [subscribeScroll, decodedId, outlineItems]);

  const handleRailJump = (sectionId, e) => {
    e.preventDefault();
    if (mobileRailRef.current) {
      mobileRailRef.current.open = false;
    }
    scrollTo(`#${sectionId}`, { offset: -96 });
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopyLink = () => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(window.location.href).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2400);
    });
  };

  const handleNativeShare = async () => {
    if (!canNativeShare || !article) return;
    try {
      await navigator.share({
        title: article.title,
        text: article.summary || article.title,
        url: window.location.href,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  const handleCopyCitation = () => {
    if (!article || !navigator.clipboard) return;
    const authorPart = article.author || 'Emerald Green Environment Trust';
    const datePart = publishedDate ? ` (${publishedDate})` : '';
    const citation = `${authorPart}${datePart}. "${article.title}". Emerald Green Environment Trust.`;
    navigator.clipboard.writeText(citation).then(() => {
      setCitationCopied(true);
      setTimeout(() => setCitationCopied(false), 2400);
    });
  };

  if (!article) {
    return (
      <main className="page-main content-page content-page--reader">
        <div className="full-width-inner" style={{ paddingBlock: '6rem' }}>
          <h1 className="article-reader-title">Article not found</h1>
          <p className="page-hero-lead" style={{ marginBottom: '2rem' }}>
            The requested publication could not be located in the current archive.
          </p>
          <Link to="/blog" className="btn btn-primary">
            ← Return to Blog
          </Link>
        </div>
      </main>
    );
  }

  const showSummaryCallout =
    Boolean(article.summary) &&
    blocks.length > 1 &&
    blocks[0]?.type === 'paragraph' &&
    blocks[0].text.trim() !== article.summary.trim();

  // Track which glossary terms have already been underlined in this render pass (first occurrence only)
  const claimedGlossaryTerms = new Set();

  // Build unified list of real visual evidence sources for interactive inspection
  const evidenceSources = [
    ...(blogState.pdfs || []),
    ...(blogState.sheets || []),
  ];
  if (evidenceSources.length === 0 && article.pdf_url) {
    evidenceSources.push({
      id: `${article.id}-pdf`,
      name: article.file_name || 'Original PDF Report',
      kind: 'pdf',
      view_url: article.pdf_url,
      modified_time: publishedDate || '',
    });
  }
  if ((blogState.sheets || []).length === 0 && article.sheet_url) {
    evidenceSources.push({
      id: `${article.id}-sheet`,
      name: 'Public Dataset Sheet',
      kind: 'sheet',
      view_url: article.sheet_url,
      modified_time: publishedDate || '',
    });
  }

  return (
    <main className="page-main content-page content-page--reader">
      {/* Subtle Publication Reading Progress Bar */}
      <div className="reading-progress-track" aria-hidden="true">
        <div ref={progressRef} className="reading-progress-fill" />
      </div>

      {/* Semantic Breadcrumb Navigation */}
      <div className="subpage-bar">
        <div className="full-width-inner subpage-bar-inner">
          <nav className="pub-breadcrumbs" aria-label="Breadcrumb">
            <ol className="pub-breadcrumb-list">
              <li>
                <Link to="/">Home</Link>
              </li>
              <li aria-hidden="true" className="pub-breadcrumb-sep">
                ›
              </li>
              <li>
                <Link to="/blog">Blog</Link>
              </li>
              {article.category && (
                <>
                  <li aria-hidden="true" className="pub-breadcrumb-sep">
                    ›
                  </li>
                  <li className="pub-breadcrumb-cat">{article.category}</li>
                </>
              )}
              <li aria-hidden="true" className="pub-breadcrumb-sep">
                ›
              </li>
              <li aria-current="page" className="pub-breadcrumb-current">
                {article.title}
              </li>
            </ol>
          </nav>

          <Link to="/blog" className="btn btn-outline btn-back">
            ← Back to Blog
          </Link>
        </div>
      </div>

      {/* Main Editorial Publication Article */}
      <article ref={articleRef} className="pub-article">
        {/* Publication Header */}
        <header className="pub-header">
          <div className="pub-editorial-container">
            <div className="pub-header-inner">
              <RevealBlock>
                <div className="pub-kicker-row">
                  <span className="journal-masthead-tag">
                    <span className="journal-masthead-dot" aria-hidden="true" />
                    <span>Emerald Green Journal</span>
                  </span>
                  {article.category && <span className="pill-tag">{article.category}</span>}
                  {readingStats && <span className="pub-read-time">{readingStats.label}</span>}
                </div>
              </RevealBlock>

              <RevealBlock delay={60}>
                <h1 className="pub-headline">{article.title}</h1>
              </RevealBlock>

              {showSummaryCallout && (
                <RevealBlock delay={100}>
                  <p className="pub-standfirst">{article.summary}</p>
                </RevealBlock>
              )}
            </div>

            {/* Full-Width Horizontal Credibility Metadata Bar + Share Actions */}
            <RevealBlock delay={130}>
              <div className="pub-meta-bar">
                <div className="pub-byline-group">
                  {article.author && (
                    <div className="pub-meta-item">
                      <span className="pub-meta-label">Author</span>
                      <span className="pub-meta-value pub-author-name">{article.author}</span>
                    </div>
                  )}
                  {publishedDate && (
                    <div className="pub-meta-item">
                      <span className="pub-meta-label">Published</span>
                      <time className="pub-meta-value">{publishedDate}</time>
                    </div>
                  )}
                  {showUpdatedDate && (
                    <div className="pub-meta-item">
                      <span className="pub-meta-label">Updated</span>
                      <time className="pub-meta-value">{updatedDateRaw}</time>
                    </div>
                  )}
                  {readingStats && (
                    <div className="pub-meta-item">
                      <span className="pub-meta-label">Reading Time</span>
                      <span className="pub-meta-value">{readingStats.label}</span>
                    </div>
                  )}
                </div>

                <div className="pub-share-actions" aria-label="Share and inspect evidence">
                  {evidenceSources.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-cite evidence-inline-trigger"
                      onClick={() => setActiveEvidence(evidenceSources[0])}
                    >
                      Inspect Evidence ({evidenceSources.length}) →
                    </button>
                  )}
                  <button type="button" className="btn btn-cite" onClick={handleCopyLink}>
                    {linkCopied ? 'Link Copied ✓' : 'Copy Link'}
                  </button>
                  {canNativeShare && (
                    <button type="button" className="btn btn-cite" onClick={handleNativeShare}>
                      Share ↗
                    </button>
                  )}
                </div>
              </div>
            </RevealBlock>
          </div>
        </header>

        {/* Prominent Wide Featured Figure */}
        <figure className="pub-figure">
          <div className="pub-editorial-container">
            <ImageReveal
              src={coverImage}
              alt={`${article.title} — ${article.category || 'Environmental Research'}`}
              direction="up"
              aspectRatio="21 / 10"
              className="editorial-image-frame pub-featured-media"
              loading="eager"
              fetchPriority="high"
            />
            {article.file_name && (
              <figcaption className="pub-figcaption">
                Source publication: {article.file_name}
              </figcaption>
            )}
          </div>
        </figure>

        {/* Broad Editorial Body Layout (Editorial Insight Rail + At-a-Glance + Comfortable Reading Column) */}
        <div className="pub-editorial-container">
          {/* Compact Collapsible Mobile Navigation Rail (visible on <= 960px) */}
          {outlineItems.length >= 2 && (
            <details ref={mobileRailRef} className="pub-mobile-rail">
              <summary className="pub-mobile-rail-summary">
                <span className="pub-rail-dot" aria-hidden="true" />
                <span>In This Article</span>
                <span className="pub-mobile-rail-chevron" aria-hidden="true">
                  ▾
                </span>
              </summary>
              <nav aria-label="Article Section Navigation (Mobile)">
                <ol className="pub-toc-list pub-mobile-rail-list">
                  {outlineItems.map((item) => (
                    <li
                      key={item.id}
                      className={`${item.level === 3 ? 'is-sub' : ''} ${
                        activeSectionId === item.id ? 'is-active' : ''
                      }`}
                    >
                      <a href={`#${item.id}`} onClick={(e) => handleRailJump(item.id, e)}>
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </details>
          )}

          <div className={`pub-content-grid ${outlineItems.length >= 2 ? 'has-toc' : 'is-simple'}`}>
            {outlineItems.length >= 2 && (
              <aside className="pub-toc-aside" aria-label="Editorial Insight Rail">
                <nav className="pub-toc-card">
                  <div className="pub-rail-head">
                    <span className="pub-toc-label">Insight Rail</span>
                    <span ref={railPercentRef} className="pub-rail-percent" aria-hidden="true">
                      0%
                    </span>
                  </div>
                  <ol className="pub-toc-list">
                    {outlineItems.map((item) => {
                      const isActive = activeSectionId === item.id;
                      return (
                        <li
                          key={item.id}
                          className={`${item.level === 3 ? 'is-sub' : ''} ${
                            isActive ? 'is-active' : ''
                          }`}
                        >
                          <a
                            href={`#${item.id}`}
                            aria-current={isActive ? 'location' : undefined}
                            onClick={(e) => handleRailJump(item.id, e)}
                          >
                            <span className="pub-rail-marker" aria-hidden="true" />
                            <span>{item.label}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ol>
                </nav>
              </aside>
            )}

            <div className="pub-body">
              {/* At-a-Glance Factual Takeaways (derived strictly from article text) */}
              {takeaways.length >= 2 && (
                <section
                  id="at-a-glance"
                  className="pub-glance-panel"
                  aria-labelledby="at-a-glance-heading"
                >
                  <div className="pub-glance-head">
                    <span className="pub-glance-kicker">Editorial Brief</span>
                    <h2 id="at-a-glance-heading" className="pub-glance-title">
                      At a Glance
                    </h2>
                  </div>
                  <ol className="pub-glance-list">
                    {takeaways.map((point, idx) => (
                      <li key={idx}>
                        <span className="pub-glance-num">{String(idx + 1).padStart(2, '0')}</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              <div id="article-body">
                {blocks.map((block, idx) => {
                  if (block.type === 'heading') {
                    const HeadingTag = block.level === 3 ? 'h3' : 'h2';
                    return (
                      <HeadingTag key={block.id} id={block.id} className={`pub-h${block.level}`}>
                        {block.text}
                      </HeadingTag>
                    );
                  }
                  if (block.type === 'quote') {
                    return (
                      <blockquote key={idx} className="pub-pullquote">
                        <p>{block.text}</p>
                      </blockquote>
                    );
                  }
                  if (block.type === 'ul') {
                    return (
                      <ul key={idx} className="pub-list pub-list--ul">
                        {block.items.map((item, liIdx) => (
                          <li key={liIdx}>{item}</li>
                        ))}
                      </ul>
                    );
                  }
                  if (block.type === 'ol') {
                    return (
                      <ol key={idx} className="pub-list pub-list--ol">
                        {block.items.map((item, liIdx) => (
                          <li key={liIdx}>{item}</li>
                        ))}
                      </ol>
                    );
                  }

                  const lens = ecologyLenses.get(idx);
                  return (
                    <React.Fragment key={idx}>
                      <p className={idx === 0 ? 'pub-lead-para' : 'pub-para'}>
                        <GlossaryRichText
                          text={block.text}
                          glossary={articleGlossary}
                          claimedTerms={claimedGlossaryTerms}
                          activeTermId={activeGlossary?.entry.id || null}
                          onOpenTerm={handleOpenTerm}
                          onScheduleHover={handleScheduleHover}
                          onCancelHover={handleCancelHover}
                        />
                      </p>
                      {lens && <EcologyLensNote lens={lens} />}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Living Article Timeline (rendered only when article discusses a clear ecological progression) */}
              <ArticleTimeline timeline={articleTimeline} />

              {/* Signature Feature: Beyond the Article (derived strictly from actual article text) */}
              <BeyondTheArticle stages={beyondStages} />

              {/* Visual Evidence & Source Trail */}
              {hasSources && (
                <section
                  id="article-sources"
                  className="pub-sources-section"
                  aria-label="Visual Evidence and Source Trail"
                >
                  <div className="open-evidence-box">
                    <div className="evidence-head">
                      <div className="step-label-row">
                        <span className="step-num">Evidence</span>
                        <span className="step-title">Visual Evidence &amp; Source Trail</span>
                      </div>
                      <button type="button" className="btn btn-cite" onClick={handleCopyCitation}>
                        {citationCopied ? 'Citation Copied ✓' : 'Copy Citation'}
                      </button>
                    </div>

                    <div className="sources-chip-row">
                      {evidenceSources.map((src) => (
                        <button
                          key={src.id}
                          type="button"
                          className={`source-chip evidence-trigger-chip ${
                            src.kind === 'sheet' ? 'chip-slate' : ''
                          }`}
                          onClick={() => setActiveEvidence(src)}
                        >
                          <span>
                            {src.kind === 'sheet' ? 'Inspect Sheet' : 'Inspect PDF'} • {src.name}
                          </span>
                          <span aria-hidden="true">→</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </div>
          </div>

          {/* Previous / Next Article Navigation */}
          {(prevArticle || nextArticle) && (
            <nav className="pub-prev-next" aria-label="Adjacent Articles">
              {prevArticle ? (
                <Link
                  to={`/blog/${encodeURIComponent(prevArticle.id)}`}
                  className="pub-adj-card pub-adj-prev"
                >
                  <span className="pub-adj-label">← Previous Article</span>
                  <span className="pub-adj-title">{prevArticle.title}</span>
                </Link>
              ) : (
                <div />
              )}

              {nextArticle && (
                <Link
                  to={`/blog/${encodeURIComponent(nextArticle.id)}`}
                  className="pub-adj-card pub-adj-next"
                >
                  <span className="pub-adj-label">Next Article →</span>
                  <span className="pub-adj-title">{nextArticle.title}</span>
                </Link>
              )}
            </nav>
          )}

          {/* Return to Blog Bar */}
          <div className="pub-return-row">
            <Link to="/blog" className="btn btn-outline btn-large">
              ← Return to All Blog Articles
            </Link>
            <button type="button" className="btn btn-cite" onClick={handleCopyLink}>
              {linkCopied ? 'Article Link Copied ✓' : 'Copy Article Link'}
            </button>
          </div>
        </div>
      </article>

      {/* Explore More Articles Section */}
      <section
        id="explore-more"
        className="content-band content-band--elevated"
        aria-label="Explore More Articles"
      >
        <div className="full-width-inner">
          <RevealBlock>
            <div className="blog-grid-header">
              <span className="eyebrow">Continue Reading</span>
              <h2 className="section-title">Explore More Articles</h2>
            </div>
          </RevealBlock>

          {relatedArticles.length > 0 ? (
            <div className="blog-editorial-grid">
              {relatedArticles.map((rel, idx) => (
                <RevealBlock key={rel.id} delay={idx * 60}>
                  <article className="editorial-article-card">
                    <Link
                      to={`/blog/${encodeURIComponent(rel.id)}`}
                      className="editorial-article-media"
                      aria-label={`Read ${rel.title}`}
                    >
                      <img
                        src={rel.image_url || getArticleCover(idx + 1)}
                        alt={rel.title}
                        className="editorial-article-img"
                        loading="lazy"
                        decoding="async"
                      />
                      {rel.category && (
                        <span className="pill-tag editorial-article-badge">{rel.category}</span>
                      )}
                    </Link>

                    <div className="editorial-article-body">
                      {rel.published_date && (
                        <div className="editorial-article-meta">
                          <span>{formatDisplayDate(rel.published_date)}</span>
                        </div>
                      )}
                      <h3 className="editorial-article-title">
                        <Link to={`/blog/${encodeURIComponent(rel.id)}`}>{rel.title}</Link>
                      </h3>
                      {rel.summary && <p className="editorial-article-excerpt">{rel.summary}</p>}
                      <div className="editorial-article-footer">
                        <Link
                          to={`/blog/${encodeURIComponent(rel.id)}`}
                          className="editorial-read-link"
                        >
                          <span>Read Article</span>
                          <span className="arrow-glyph" aria-hidden="true">
                            →
                          </span>
                        </Link>
                      </div>
                    </div>
                  </article>
                </RevealBlock>
              ))}
            </div>
          ) : (
            <RevealBlock>
              <div className="mv-closing-bridge" style={{ marginTop: 0 }}>
                <div>
                  <span className="eyebrow">Live Observatory Archive</span>
                  <h3 className="mv-bridge-title">
                    Browse all synced publications or explore our on-ground urban ecology work.
                  </h3>
                </div>
                <div className="spotlight-actions">
                  <Link to="/blog" className="btn btn-primary btn-large">
                    <span>Back to Blog Archive →</span>
                  </Link>
                  <Link to="/work" className="btn btn-outline btn-large">
                    <span>Explore Our Work</span>
                  </Link>
                </div>
              </div>
            </RevealBlock>
          )}
        </div>
      </section>
      {/* Interactive Ecological Glossary Glass Popup (single active instance) */}
      <GlossaryPopup
        activeGlossary={activeGlossary}
        onClose={closeGlossary}
        onPopupMouseEnter={handlePopupMouseEnter}
        onPopupMouseLeave={handlePopupMouseLeave}
      />

      {/* Visual Evidence & Source Trail Side Panel / Mobile Bottom Sheet */}
      <EvidenceDrawer
        source={activeEvidence}
        articleAuthor={article.author}
        previewImage={coverImage}
        onClose={() => setActiveEvidence(null)}
      />
    </main>
  );
}
