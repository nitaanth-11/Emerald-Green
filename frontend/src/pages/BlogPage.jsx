import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RevealBlock } from '../components/RevealBlock';
import { PublicationSourceBar } from '../components/DriveBlogRenderer';
import { ArticleCommentsPanel, ArticleLikeCommentBar } from '../components/ArticleEngagement';
import { formatDisplayDate } from '../utils/articleUtils';

const EDITORIAL_COVERS = [
  '/images/editorial-urban-ecology.jpg',
  '/images/editorial-shade-corridor.jpg',
  '/images/editorial-watershed.jpg',
  '/images/editorial-biodiversity.jpg',
  '/images/editorial-floodplain.jpg',
];

function getArticleCover(article, index = 0) {
  if (article?.cover_image) return article.cover_image;
  return EDITORIAL_COVERS[index % EDITORIAL_COVERS.length];
}

function isPaperArticle(article) {
  return (
    article?.content_kind === 'pdf_scan' ||
    article?.content_kind === 'pdf_article' ||
    article?.mime_type === 'application/pdf'
  );
}

function buildShortIntro(article) {
  const raw =
    article?.summary ||
    (Array.isArray(article?.paragraphs) ? article.paragraphs[0] : '') ||
    'Read the full report and inspect its authorised source directly on this page.';
  const clean = String(raw).replace(/\s+/g, ' ').trim();
  if (clean.length <= 210) return clean;
  return `${clean.slice(0, 208).replace(/\s+\S*$/, '')}…`;
}

export function BlogPage({ blogState, engagement, onOpenSource }) {
  const { articles, sheets, syncing, refreshArticles } = blogState;
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'blogs' | 'papers' | 'datasets'
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCommentsId, setExpandedCommentsId] = useState(null);

  const researchBlogs = useMemo(() => articles.filter((a) => !isPaperArticle(a)), [articles]);
  const paperArticles = useMemo(() => articles.filter((a) => isPaperArticle(a)), [articles]);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    articles.forEach((a) => {
      if (a.category) set.add(a.category);
    });
    return Array.from(set);
  }, [articles]);

  const filteredArticles = useMemo(() => {
    let base = articles;
    if (activeTab === 'blogs') base = researchBlogs;
    else if (activeTab === 'papers') base = paperArticles;

    if (selectedCategory !== 'All') {
      base = base.filter((a) => a.category === selectedCategory);
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      base = base.filter((a) => {
        const hay = `${a.title} ${a.summary} ${a.category} ${a.author} ${a.file_name || ''}`.toLowerCase();
        return hay.includes(q);
      });
    }
    return base;
  }, [articles, researchBlogs, paperArticles, activeTab, selectedCategory, searchQuery]);

  return (
    <main className="page-main content-page content-page--blog content-page--blog-light">
      {/* Subpage Top Navigation Bar */}
      <div className="subpage-bar">
        <div className="full-width-inner subpage-bar-inner">
          <Link to="/" className="btn btn-outline btn-back">
            ← Back to Home
          </Link>
          <span className="subpage-crumb">
            Emerald Green Environment Trust / Indexed Blog &amp; Authorised Paper Articles
          </span>
        </div>
      </div>

      {/* Editorial Journal Header */}
      <section className="page-hero-editorial">
        <div className="full-width-inner blog-hero-row">
          <div className="blog-hero-text">
            <RevealBlock>
              <span className="journal-masthead-tag">
                <span className="journal-masthead-dot" aria-hidden="true" />
                <span>Emerald Green Journal • Ordered Latest First From Drive</span>
              </span>
            </RevealBlock>
            <RevealBlock delay={70}>
              <h1 className="page-hero-title">
                Research Blogs &amp; <em>Authorised Paper Articles</em>
              </h1>
            </RevealBlock>
            <RevealBlock delay={140}>
              <p className="page-hero-lead">
                Browse the indexed catalog below — newest Drive publications appear first with a
                visual introduction. Like, comment, inspect authorised sources on-page, or open any
                full article.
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
              <span>{syncing ? 'Syncing Drive...' : 'Live Sync Now'}</span>
            </button>
          </RevealBlock>
        </div>
      </section>

      {/* 01. LIGHT-SURFACE ARTICLE INDEX & INTRO CARDS BAND */}
      <section className="light-articles-band" aria-label="Indexed Articles Directory">
        <div className="full-width-inner">
          {/* Quick Numbered Article Index Strip */}
          {articles.length > 0 && (
            <div className="light-index-box" aria-label="Article Index">
              <div className="light-index-head">
                <div>
                  <span className="light-kicker">Published Index • Latest First</span>
                  <h2 className="light-index-title">Quick Article Index ({articles.length})</h2>
                </div>
                <span className="light-index-hint">
                  Click any indexed title to open the full article
                </span>
              </div>

              <ol className="light-index-list">
                {articles.map((art, idx) => {
                  const num = art.article_index || idx + 1;
                  const likesCount = Number(engagement?.likes?.[art.id] || 0);
                  const commentsCount = Number(engagement?.commentsCount?.[art.id] || 0);
                  const paper = isPaperArticle(art);
                  return (
                    <li key={art.id} className="light-index-row">
                      <span className="light-index-num">#{String(num).padStart(2, '0')}</span>
                      <div className="light-index-main">
                        <Link
                          to={`/blog/${encodeURIComponent(art.id)}`}
                          className="light-index-link"
                        >
                          {art.title}
                        </Link>
                        <span className="light-index-sub">
                          {idx === 0 && <strong className="light-latest-dot">Latest • </strong>}
                          {paper ? 'Authorised Paper Article' : art.category} •{' '}
                          {formatDisplayDate(art.published_date)}
                        </span>
                      </div>
                      <div className="light-index-stats">
                        <span>♥ {likesCount}</span>
                        <span>💬 {commentsCount}</span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          {/* Filter Tabs & Search */}
          <div className="light-controls-bar">
            <div className="light-filter-tabs" role="tablist" aria-label="Filter publications">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'all'}
                className={`light-tab-btn ${activeTab === 'all' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('all')}
              >
                <span>All Publications</span>
                <span className="light-tab-count">{articles.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'blogs'}
                className={`light-tab-btn ${activeTab === 'blogs' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('blogs')}
              >
                <span>Research Blogs</span>
                <span className="light-tab-count">{researchBlogs.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'papers'}
                className={`light-tab-btn ${activeTab === 'papers' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('papers')}
              >
                <span>Authorised Paper Articles</span>
                <span className="light-tab-count">{paperArticles.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'datasets'}
                className={`light-tab-btn ${activeTab === 'datasets' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('datasets')}
              >
                <span>Open Datasets</span>
                <span className="light-tab-count">{sheets.length}</span>
              </button>
            </div>

            {activeTab !== 'datasets' && (
              <div className="light-search-row">
                <input
                  type="search"
                  className="light-input light-search-input"
                  placeholder="Search indexed articles, newspaper clippings, or topics..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search articles"
                />
                {categories.length > 2 && (
                  <div className="light-cat-pills">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`light-cat-pill ${selectedCategory === cat ? 'is-active' : ''}`}
                        onClick={() => setSelectedCategory(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Datasets Tab View */}
          {activeTab === 'datasets' ? (
            <div className="blog-datasets-grid">
              {sheets.map((sheet, idx) => (
                <article key={sheet.id} className="light-article-card light-dataset-card">
                  <div className="light-card-body">
                    <div className="light-card-badges">
                      <span className="light-index-badge">Dataset #{String(idx + 1).padStart(2, '0')}</span>
                      <span className="light-type-badge">Authorised Official Sheet</span>
                      {sheet.total_rows > 0 && (
                        <span className="light-meta-chip">{sheet.total_rows} Records</span>
                      )}
                    </div>
                    <h2 className="light-card-title">{sheet.name}</h2>
                    <p className="light-card-intro">
                      {sheet.description ||
                        'Live structured official dataset synced from Google Drive for public verification.'}
                    </p>
                    <div className="light-card-footer">
                      <button
                        type="button"
                        className="btn light-btn-primary"
                        onClick={() => onOpenSource?.(sheet)}
                      >
                        <span>Open Full Searchable Table on Page ◉</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : filteredArticles.length === 0 ? (
            <div className="light-empty-box">
              <p>No articles match your current filter. Try clearing your search or category.</p>
            </div>
          ) : (
            /* Very Light Editorial Article Cards — Supporting Image + Introduction ONLY */
            <div className="light-articles-grid">
              {filteredArticles.map((art, idx) => {
                const paper = isPaperArticle(art);
                const idxNum = art.article_index || idx + 1;
                const isLatest = idxNum === 1;
                const commentsOpen = expandedCommentsId === art.id;

                return (
                  <article key={art.id} className="light-article-card">
                    <Link
                      to={`/blog/${encodeURIComponent(art.id)}`}
                      className="light-card-media"
                      aria-label={`Read ${art.title}`}
                    >
                      <img
                        src={getArticleCover(art, idx)}
                        alt={art.title}
                        className="light-card-img"
                        loading={idx < 4 ? 'eager' : 'lazy'}
                        decoding="async"
                      />
                      <span className="light-media-index">
                        #{String(idxNum).padStart(2, '0')}
                        {isLatest ? ' • Latest' : ''}
                      </span>
                      <span className="light-media-type">
                        {paper ? 'Authorised Paper Article' : art.category || 'Research Blog'}
                      </span>
                    </Link>

                    <div className="light-card-body">
                      <div className="light-card-meta">
                        <span className="light-card-author">
                          {art.author || 'Emerald Green Environment Trust'}
                        </span>
                        <span aria-hidden="true">•</span>
                        <time>{formatDisplayDate(art.published_date)}</time>
                        {art.read_time && (
                          <>
                            <span aria-hidden="true">•</span>
                            <span>{art.read_time}</span>
                          </>
                        )}
                      </div>

                      <h2 className="light-card-title">
                        <Link to={`/blog/${encodeURIComponent(art.id)}`}>{art.title}</Link>
                      </h2>

                      {/* Concise Introduction ONLY (no full article dump) */}
                      <p className="light-card-intro">{buildShortIntro(art)}</p>

                      {/* Clickable Source of Publication Pill */}
                      <div className="light-source-wrap">
                        <PublicationSourceBar article={art} onOpenSource={onOpenSource} compact />
                      </div>

                      {/* Like & Comment Bar + Read Full Article CTA */}
                      <div className="light-card-footer">
                        <ArticleLikeCommentBar
                          articleId={art.id}
                          engagement={engagement}
                          commentExpanded={commentsOpen}
                          onCommentClick={() =>
                            setExpandedCommentsId((prev) => (prev === art.id ? null : art.id))
                          }
                        />
                        <Link
                          to={`/blog/${encodeURIComponent(art.id)}`}
                          className="btn light-btn-primary light-read-btn"
                        >
                          <span>Read Full Article →</span>
                        </Link>
                      </div>

                      {/* Expandable On-Card Comments Drawer */}
                      {commentsOpen && (
                        <div className="light-card-comments-drawer">
                          <ArticleCommentsPanel
                            articleId={art.id}
                            engagement={engagement}
                            compact
                          />
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Dedicated Authorised Paper Articles Shelf (Light Editorial Surface) */}
          {paperArticles.length > 0 && activeTab !== 'datasets' && (
            <section
              id="paper-articles"
              className="light-paper-shelf"
              aria-label="Authorised Paper Articles"
            >
              <div className="light-shelf-head">
                <span className="light-kicker">Verified Print Press • Authorised Sources</span>
                <h2 className="light-shelf-title">Published Newspaper &amp; Paper Articles</h2>
                <p className="light-shelf-sub">
                  Original scanned newspaper clippings and print reports from Drive — click any
                  paper article to read all pages directly on screen without leaving the site.
                </p>
              </div>

              <div className="light-paper-grid">
                {paperArticles.map((paper) => (
                  <article key={paper.id} className="light-paper-card">
                    <button
                      type="button"
                      className="light-paper-thumb"
                      onClick={() =>
                        onOpenSource?.(
                          paper.publication_source || {
                            id: paper.id,
                            name: paper.title,
                            file_name: paper.file_name,
                            kind: 'pdf',
                            mime_type: 'application/pdf',
                            publisher: paper.author,
                            published_date: paper.published_date,
                            page_count: paper.page_count,
                            view_url: `/api/source/view/${paper.id}`,
                            download_url: `/api/source/download/${paper.id}`,
                          }
                        )
                      }
                    >
                      <img
                        src={getArticleCover(paper, 0)}
                        alt={`${paper.title} — Front Page Scan`}
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="light-paper-stamp">
                        Print Scan • {paper.page_count || 'PDF'} Pages
                      </span>
                    </button>

                    <div className="light-paper-copy">
                      <div className="light-card-badges">
                        <span className="light-index-badge">
                          #{String(paper.article_index || 1).padStart(2, '0')}
                        </span>
                        <span className="light-type-badge">Authorised Press Source</span>
                        <span className="light-meta-chip">{paper.author}</span>
                      </div>
                      <h3 className="light-card-title">{paper.title}</h3>
                      <p className="light-card-intro">{buildShortIntro(paper)}</p>
                      <div className="light-paper-actions">
                        <button
                          type="button"
                          className="btn light-btn-primary"
                          onClick={() =>
                            onOpenSource?.(
                              paper.publication_source || {
                                id: paper.id,
                                name: paper.title,
                                file_name: paper.file_name,
                                kind: 'pdf',
                                mime_type: 'application/pdf',
                                publisher: paper.author,
                                published_date: paper.published_date,
                                page_count: paper.page_count,
                                view_url: `/api/source/view/${paper.id}`,
                                download_url: `/api/source/download/${paper.id}`,
                              }
                            )
                          }
                        >
                          <span>Read Paper PDF on Page ({paper.page_count || 'PDF'} pp) ◉</span>
                        </button>
                        <Link
                          to={`/blog/${encodeURIComponent(paper.id)}`}
                          className="btn light-btn-outline"
                        >
                          <span>Full Article &amp; Comments →</span>
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      </section>
    </main>
  );
}
