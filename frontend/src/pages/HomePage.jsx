import React from 'react';
import { Link } from 'react-router-dom';
import { HomeHero } from '../components/HomeHero';
import { ImageReveal } from '../components/ImageReveal';
import { RevealBlock } from '../components/RevealBlock';
import { SectionSubheading } from '../components/SectionSubheading';
import { UrbanComparisonSlider } from '../components/UrbanComparisonSlider';
import {
  BlogSection,
  MissionVisionSection,
  WorkSection,
  LocationSection,
} from '../components/Sections';
import { useSmoothScroll } from '../context/SmoothScrollContext';

/**
 * Homepage:
 * - Cinematic environmental hero with staggered entrance and parallax
 * - Overlapping editorial section bands with controlled rounded transitions
 * - Live Drive-to-Blog Observatory + Zero-Redirect Source Viewer + Live Drive Work Photo Gallery
 */
export function HomePage({ blogState, workPhotosState, engagement, onOpenSource }) {
  const { featuredArticle, articles, pdfs, sheets, syncing, refreshArticles } = blogState;
  const { scrollTo } = useSmoothScroll();

  const handleScrollTo = (id, e) => {
    e.preventDefault();
    scrollTo(id, { offset: -78 });
  };

  return (
    <main className="page-main home-main">
      {/* 01. Cinematic Full-Bleed Environmental Hero */}
      <HomeHero />

      {/* 02. Overlapping Editorial Band — About Us & Ecological Context */}
      <div className="home-band home-band--about" id="about">
        <section className="section section-about-home">
          <div className="full-width-inner">
            <RevealBlock>
              <SectionSubheading
                eyebrow="01 / About Us"
                title="Curbing Unchecked Urbanization Before Concrete Replaces Everything Living."
                subtitle="Based in Goregaon East & Aarey, Mumbai — confronting rapid urban sprawl with public data, civic advocacy, and grounded ecological accountability."
                pagePath="/about"
                buttonLabel="Open About Us Page"
                inView
              />
            </RevealBlock>

            <div className="home-about-layout">
              {/* Left: Naturally Integrated Original Trust Logo + Editorial Urban Ecology Visual */}
              <div className="home-about-visual">
                <RevealBlock className="trust-logo-natural">
                  <img
                    src="/logo.png"
                    alt="Emerald Green Environment Trust — original hand cradling a tree and flowing river logo"
                    className="trust-logo-original"
                  />
                  <span className="trust-logo-label">Emerald Green Environment Trust</span>
                </RevealBlock>

                <ImageReveal
                  src="/images/editorial-urban-ecology.jpg"
                  alt="Mature green urban tree corridor framing city architecture in morning light"
                  direction="up"
                  parallax
                  parallaxSpeed={16}
                  aspectRatio="16 / 10"
                  className="home-editorial-frame"
                />
              </div>

              {/* Right: Concise Identity, Purpose & Authentic Urban Benchmarks */}
              <RevealBlock delay={80} className="home-about-narrative">
                <p className="home-lead-statement">
                  <strong>Emerald Green Environment Trust</strong> is a Mumbai-based civic and
                  environmental trust confronting rapid, unplanned urbanization across Goregaon
                  East, Aarey, and surrounding forest edges.
                </p>
                <p className="body-text">
                  Through open public research—tracking population density, canopy loss, and urban
                  heat—we advocate for cities that grow within ecological limits rather than
                  erasing them.
                </p>

                <div className="about-actions">
                  <a
                    href="#work"
                    className="btn btn-primary btn-large"
                    onClick={(e) => handleScrollTo('#work', e)}
                  >
                    <span>Explore Our Work</span>
                    <span aria-hidden="true">→</span>
                  </a>
                  <Link to="/about" className="btn btn-outline btn-large">
                    Our Full Story
                  </Link>
                </div>

                {/* Preserved Urban Pressure Benchmarks */}
                <div className="urban-metrics-grid" aria-label="Urbanization Pressure Benchmarks">
                  <div className="metric-card metric-green">
                    <span className="metric-tag">WHO Green Benchmark</span>
                    <span className="metric-value">9 m² / person</span>
                    <span className="metric-desc">
                      Minimum urban green space recommended for livable cities
                    </span>
                  </div>
                  <div className="metric-card metric-slate">
                    <span className="metric-tag">Concretized Heat Gap</span>
                    <span className="metric-value">+3.5°C – 4.5°C</span>
                    <span className="metric-desc">
                      Peak surface temperature rise vs. intact Aarey canopy
                    </span>
                  </div>
                  <div className="metric-card metric-green">
                    <span className="metric-tag">Observatory Standard</span>
                    <span className="metric-value">100% Open</span>
                    <span className="metric-desc">
                      On-page PDF reports &amp; Google Sheet datasets for verification
                    </span>
                  </div>
                </div>
              </RevealBlock>
            </div>

            {/* Preserved Interactive Green Corridor vs. Unchecked Concretization Comparison */}
            <RevealBlock delay={100}>
              <UrbanComparisonSlider />
            </RevealBlock>

            {/* Featured Observatory Report Spotlight */}
            {featuredArticle && (
              <RevealBlock delay={120}>
                <div className="home-blog-spotlight">
                  <div className="spotlight-left">
                    <span className="eyebrow spotlight-eyebrow">Featured Observatory Report</span>
                    <h3 className="spotlight-title">
                      <Link to={`/blog/${encodeURIComponent(featuredArticle.id)}`}>
                        {featuredArticle.title}
                      </Link>
                    </h3>
                    <p className="spotlight-meta">
                      {featuredArticle.category} •{' '}
                      {featuredArticle.publication_source?.publisher || featuredArticle.author} •
                      Inspect the publication source, PDF report, and data sheet right on this page.
                    </p>
                  </div>
                  <div className="spotlight-actions">
                    <Link
                      to={`/blog/${encodeURIComponent(featuredArticle.id)}`}
                      className="btn btn-primary"
                    >
                      <span>Read Full Article →</span>
                    </Link>
                    {featuredArticle.publication_source && (
                      <button
                        type="button"
                        className="btn btn-outline"
                        onClick={() => onOpenSource?.(featuredArticle.publication_source)}
                      >
                        <span>View Source Here</span>
                      </button>
                    )}
                    <Link to="/blog" className="btn btn-outline">
                      <span>All Blog Articles</span>
                    </Link>
                  </div>
                </div>
              </RevealBlock>
            )}
          </div>
        </section>
      </div>

      {/* 03. Overlapping Research Band — Density & Land-Use Observatory */}
      <div className="home-band home-band--blog">
        <BlogSection
          featuredArticle={featuredArticle}
          articles={articles}
          pdfs={pdfs}
          sheets={sheets}
          syncing={syncing}
          onRefresh={refreshArticles}
          engagement={engagement}
          onOpenSource={onOpenSource}
        />
      </div>

      {/* 04. Overlapping Editorial Interlude + Mission & Vision Band */}
      <div className="home-band home-band--mv">
        <div className="full-width-inner home-watershed-band">
          <div className="home-watershed-grid">
            <ImageReveal
              src="/images/editorial-watershed.jpg"
              alt="Serene woodland stream flowing over mossy stones bordered by native ferns"
              direction="left"
              parallax
              parallaxSpeed={16}
              aspectRatio="16 / 10"
              className="home-watershed-frame"
            />
            <RevealBlock delay={120} className="home-watershed-note">
              <span className="eyebrow">Ecological Stewardship</span>
              <h3 className="home-watershed-quote">
                “Cities endure only when their growth respects the living watersheds, soils, and
                canopies that sustain them.”
              </h3>
              <p className="home-watershed-sub">
                From open-data density audits to protecting permeable natural catchments, our work
                anchors urban planning in measurable ecological limits.
              </p>
            </RevealBlock>
          </div>
        </div>

        <MissionVisionSection />
      </div>

      {/* 05. Overlapping Work & Civic Action Band */}
      <div className="home-band home-band--work">
        <WorkSection workPhotosState={workPhotosState} />
      </div>

      {/* 06. Overlapping Location & Contact Band */}
      <div className="home-band home-band--location">
        <LocationSection />
      </div>
    </main>
  );
}
