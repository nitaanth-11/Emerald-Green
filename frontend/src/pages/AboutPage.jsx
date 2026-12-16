import React from 'react';
import { Link } from 'react-router-dom';
import { ImageReveal } from '../components/ImageReveal';
import { RevealBlock } from '../components/RevealBlock';
import { HorizontalStory } from '../components/HorizontalStory';
import { UrbanComparisonSlider } from '../components/UrbanComparisonSlider';

const ABOUT_STORY_SLIDES = [
  {
    id: 'story-urban-pressure',
    tag: '01 • Urbanization Pressure',
    title: 'Confronting Unplanned Concretization',
    description:
      'As high-density concretization accelerates across Goregaon East and Aarey, open land, groundwater catchments, and breathable air are disappearing at an unsustainable pace.',
    image: '/images/editorial-urban-ecology.jpg',
    imageAlt: 'Green urban tree corridor beside dense modern city architecture',
  },
  {
    id: 'story-green-buffers',
    tag: '02 • Ecological Defense',
    title: 'Protecting Continuous Canopy & Catchments',
    description:
      'We oppose unplanned land-use conversions and advocate for hard, enforceable green boundaries around remaining forest zones, natural water catchments, and permeable soil.',
    image: '/images/editorial-biodiversity.jpg',
    imageAlt: 'Dense native forest canopy and layered woodland understory',
  },
  {
    id: 'story-open-research',
    tag: '03 • Open Observatory',
    title: 'Transparent Density & Microclimate Audits',
    description:
      'Rather than treating green spaces as an afterthought, we publish open-access PDF reports and Google Sheet datasets tracking population density, canopy loss, and urban heat spikes.',
    image: '/images/editorial-shade-corridor.jpg',
    imageAlt: 'Native shade trees arching over a breathable urban avenue',
  },
  {
    id: 'story-citizen-stewardship',
    tag: '04 • Civic Accountability',
    title: 'Informed Citizens Co-Governing Growth',
    description:
      'We mobilize residents, urban planners, and students to participate in public hearings, environmental impact reviews, and ward-level observation so cities grow within ecological limits.',
    image: '/images/editorial-watershed.jpg',
    imageAlt: 'Woodland stream flowing over mossy stones bordered by native ferns',
  },
];

export function AboutPage({ blogState }) {
  const featuredArticle = blogState?.featuredArticle;

  return (
    <main className="page-main content-page content-page--about">
      {/* Subpage Top Navigation Bar */}
      <div className="subpage-bar">
        <div className="full-width-inner subpage-bar-inner">
          <Link to="/" className="btn btn-outline btn-back">
            ← Back to Home
          </Link>
          <span className="subpage-crumb">Emerald Green Environment Trust / About Us</span>
        </div>
      </div>

      {/* Editorial Opening Banner */}
      <section className="page-hero-editorial">
        <div className="full-width-inner">
          <RevealBlock>
            <span className="eyebrow">About Us</span>
          </RevealBlock>
          <RevealBlock delay={70}>
            <h1 className="page-hero-title">
              Curbing Unchecked Urbanization <em>Before Concrete Replaces</em> Everything Living.
            </h1>
          </RevealBlock>
          <RevealBlock delay={140}>
            <p className="page-hero-lead">
              Based in Goregaon East &amp; Aarey, Mumbai — confronting rapid urban sprawl with
              public data, civic advocacy, and grounded ecological accountability.
            </p>
          </RevealBlock>
        </div>
      </section>

      {/* Asymmetric Editorial Narrative (Clean Environmental Photography without Repeated Framed Logo) */}
      <section className="content-band content-band--primary">
        <div className="full-width-inner">
          <div className="about-editorial-grid">
            <div className="about-editorial-visual">
              <ImageReveal
                src="/images/editorial-biodiversity.jpg"
                alt="Native forest canopy and lush biodiversity corridor in morning light"
                direction="up"
                parallax
                parallaxSpeed={16}
                aspectRatio="4 / 5"
                className="editorial-image-frame"
                loading="eager"
              />
            </div>

            <div className="about-editorial-copy">
              <RevealBlock delay={60}>
                <p className="editorial-statement">
                  <strong>Emerald Green Environment Trust</strong> is a Mumbai-based civic and
                  environmental trust confronting rapid, unplanned urbanization across Goregaon
                  East, Aarey, and surrounding forest edges.
                </p>
              </RevealBlock>
              <RevealBlock delay={110}>
                <p className="editorial-body">
                  As high-density concretization accelerates, open land, natural water catchments,
                  and breathable air face growing pressure. We challenge unchecked sprawl through
                  transparent research—tracking population density, canopy loss, and urban heat—so
                  cities grow within ecological limits.
                </p>
              </RevealBlock>

              <RevealBlock delay={160}>
                <div className="about-actions">
                  <Link to="/work" className="btn btn-primary btn-large">
                    <span>Join Ward Watch — Explore Our Work</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link to="/location" className="btn btn-outline btn-large">
                    Get in Touch
                  </Link>
                </div>
              </RevealBlock>

              <RevealBlock delay={220}>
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
                      Public PDF reports &amp; Google Sheet datasets for verification
                    </span>
                  </div>
                </div>
              </RevealBlock>
            </div>
          </div>

          <RevealBlock delay={100}>
            <UrbanComparisonSlider />
          </RevealBlock>
        </div>
      </section>

      {/* Signature Lenis-Synced Horizontal Storytelling Section */}
      <HorizontalStory
        eyebrow="Our Approach in Four Chapters"
        title="How We Confront Unchecked Urbanization"
        subtitle="Scroll vertically to move through our four pillars of ecological defense, open research, and civic accountability."
        slides={ABOUT_STORY_SLIDES}
      />

      {/* Closing Spotlight Band Linking to Live Research */}
      {featuredArticle && (
        <section className="content-band content-band--elevated">
          <div className="full-width-inner">
            <RevealBlock>
              <div className="home-blog-spotlight" style={{ marginTop: 0 }}>
                <div className="spotlight-left">
                  <span className="eyebrow spotlight-eyebrow">Featured Observatory Report</span>
                  <h2 className="spotlight-title">{featuredArticle.title}</h2>
                  <p className="spotlight-meta">
                    {featuredArticle.category} • Explore the full analysis alongside public PDF and
                    Google Sheets evidence.
                  </p>
                </div>
                <div className="spotlight-actions">
                  <Link
                    to={`/blog/${encodeURIComponent(featuredArticle.id)}`}
                    className="btn btn-primary"
                  >
                    <span>Read Full Article →</span>
                  </Link>
                  <Link to="/blog" className="btn btn-outline">
                    <span>Explore All Research</span>
                  </Link>
                </div>
              </div>
            </RevealBlock>
          </div>
        </section>
      )}
    </main>
  );
}
