import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AboutSection,
  BlogSection,
  MissionVisionSection,
  WorkSection,
  LocationSection,
} from '../components/Sections';

function PageTopBar({ crumb }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [crumb]);

  return (
    <div className="subpage-bar">
      <div className="full-width-inner subpage-bar-inner">
        <Link to="/" className="btn btn-outline btn-back">
          ← Back to Home
        </Link>
        <span className="subpage-crumb">Emerald Green Environment Trust / {crumb}</span>
      </div>
    </div>
  );
}

export function AboutPage({ blogState }) {
  return (
    <main className="page-main subpage-view">
      <PageTopBar crumb="About Us" />
      <AboutSection featuredArticle={blogState.featuredArticle} isStandalone />
    </main>
  );
}

export function BlogPage({ blogState }) {
  const { featuredArticle, articles, pdfs, sheets, syncing, refreshArticles } = blogState;
  return (
    <main className="page-main subpage-view">
      <PageTopBar crumb="Blog & Publications" />
      <BlogSection
        featuredArticle={featuredArticle}
        articles={articles}
        pdfs={pdfs}
        sheets={sheets}
        syncing={syncing}
        onRefresh={refreshArticles}
        isStandalone
      />
    </main>
  );
}

export function ArticleDetailPage({ blogState }) {
  const { id } = useParams();
  const decodedId = id ? decodeURIComponent(id) : '';
  const article =
    blogState.articles.find((a) => a.id === decodedId) || blogState.featuredArticle;

  return (
    <main className="page-main subpage-view">
      <PageTopBar crumb="Article Reader" />
      <section className="section">
        <div className="full-width-inner">
          <article className="blog-header-article glass-panel">
            <div className="featured-top-meta">
              <span className="pill-tag">{article.category}</span>
              <span className="meta-muted">{article.published_date}</span>
              {article.read_time && <span className="meta-muted">• {article.read_time}</span>}
            </div>
            <h1 className="featured-article-title">{article.title}</h1>
            <p className="featured-article-author">
              By {article.author || 'Emerald Green Environment Trust'}
            </p>

            <div className="public-sources-bar">
              <span className="sources-bar-title">Public Sources (PDF &amp; Sheets):</span>
              <div className="sources-chip-row">
                {blogState.pdfs.map((pdf) => (
                  <a
                    key={pdf.id}
                    href={pdf.view_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="source-chip"
                  >
                    <span>PDF • {pdf.name} ↗</span>
                  </a>
                ))}
                {blogState.sheets.map((sheet) => (
                  <a
                    key={sheet.id}
                    href={sheet.view_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="source-chip"
                  >
                    <span>Sheet • {sheet.name} ↗</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="featured-article-body">
              {(article.paragraphs && article.paragraphs.length > 0
                ? article.paragraphs
                : [article.summary]
              ).map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>

            <div className="featured-article-actions">
              <Link to="/blog" className="btn btn-outline">
                ← All Blog Articles
              </Link>
            </div>
          </article>
        </div>
      </section>
    </main>
  );
}

export function MissionVisionPage() {
  return (
    <main className="page-main subpage-view">
      <PageTopBar crumb="Mission & Vision" />
      <MissionVisionSection isStandalone />
    </main>
  );
}

export function WorkPage() {
  return (
    <main className="page-main subpage-view">
      <PageTopBar crumb="Our Work" />
      <WorkSection isStandalone />
    </main>
  );
}

export function LocationPage() {
  return (
    <main className="page-main subpage-view">
      <PageTopBar crumb="Location" />
      <LocationSection isStandalone />
    </main>
  );
}
