import React, { useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useInView } from '../hooks/useScrollReveal';
import { useGlossaryPopover } from '../hooks/useGlossaryPopover';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { SectionSubheading } from './SectionSubheading';
import { UrbanComparisonSlider } from './UrbanComparisonSlider';
import { HorizontalStory } from './HorizontalStory';
import { GlossaryPopup } from './JournalFeatures';
import { PublicationSourceBar } from './DriveBlogRenderer';
import { ArticleCommentsPanel, ArticleLikeCommentBar } from './ArticleEngagement';
import { WorkGallery } from './WorkGallery';
import { WORK_PROJECTS } from '../data/projects';

/* ==========================================================================
   1. ABOUT US SECTION (Urban Pressure Metrics + Green vs. Concrete Comparison)
   ========================================================================== */
export function AboutSection({ featuredArticle, isStandalone = false }) {
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, 0.12);
  const location = useLocation();
  const { scrollTo } = useSmoothScroll();

  const scrollToSection = (id, e) => {
    if (location.pathname === '/') {
      e.preventDefault();
      scrollTo(id, { offset: -84 });
    }
  };

  return (
    <section id="about" ref={sectionRef} className="section section-about">
      <div className="full-width-inner">
        <SectionSubheading
          eyebrow="About Us"
          title="Curbing Unchecked Urbanization Before Concrete Replaces Everything Living."
          subtitle="Based in Goregaon East & Aarey, Mumbai — confronting rapid urban sprawl with public data, civic advocacy, and grounded ecological accountability."
          pagePath="/about"
          buttonLabel="Open About Us Page"
          isStandalone={isStandalone}
          inView={inView}
        />

        <div className="about-grid">
          <div className="about-logo-col">
            <div className="logo-showcase">
              <img
                src="/logo.png"
                alt="Emerald Green Environment Trust Logo"
                className="about-logo-img"
              />
            </div>
            <div className="logo-badge">
              <span>Standing Against Unchecked Urban Sprawl</span>
            </div>
          </div>

          <div className="about-text-col glass-panel">
            <p className="lead-text">
              <strong>Emerald Green Environment Trust</strong> is a civic and environmental trust
              dedicated to curbing the rapid, unplanned urbanization transforming Mumbai and its
              surrounding forest edges. As high-density concretization accelerates across Goregaon
              East and Aarey, open land, groundwater catchments, and breathable air are disappearing
              at an unsustainable pace.
            </p>
            <p className="body-text">
              Rather than treating green spaces as an afterthought to development, we challenge
              unchecked urban expansion through transparent research—tracking population density,
              canopy loss, urban heat spikes, and land-use pressure—so cities grow within ecological
              limits rather than erasing them.
            </p>

            <div className="about-actions">
              <Link
                to="/work"
                className="btn btn-primary btn-large"
                onClick={(e) => scrollToSection('#work', e)}
              >
                <span>Join Ward Watch — Explore Our Work</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                to="/location"
                className="btn btn-outline btn-large"
                onClick={(e) => scrollToSection('#location', e)}
              >
                Get in Touch
              </Link>
            </div>

            {/* Hard Urban Pressure Benchmarks (Concrete Slate vs. Living Green) */}
            <div className="urban-metrics-grid" aria-label="Urbanization Pressure Benchmarks">
              <div className="metric-card metric-green">
                <span className="metric-tag">WHO Green Benchmark</span>
                <span className="metric-value">9 m² / person</span>
                <span className="metric-desc">Minimum urban green space recommended for livable cities</span>
              </div>
              <div className="metric-card metric-slate">
                <span className="metric-tag">Concretized Heat Gap</span>
                <span className="metric-value">+3.5°C – 4.5°C</span>
                <span className="metric-desc">Peak surface temperature rise vs. intact Aarey canopy</span>
              </div>
              <div className="metric-card metric-green">
                <span className="metric-tag">Observatory Standard</span>
                <span className="metric-value">100% Open</span>
                <span className="metric-desc">Public PDF reports &amp; Google Sheet datasets for verification</span>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Green Corridor vs. Concrete Sprawl Visual Comparison Band */}
        <UrbanComparisonSlider />

        {/* Home Page Spotlight just below About Us: Blog Title guiding readers to Blog */}
        {!isStandalone && featuredArticle && (
          <div className="home-blog-spotlight">
            <div className="spotlight-left">
              <span className="eyebrow spotlight-eyebrow">Featured Observatory Report</span>
              <h3 className="spotlight-title">{featuredArticle.title}</h3>
              <p className="spotlight-meta">
                {featuredArticle.category} • Read the key finding, full analysis, and public PDF &amp;
                Google Sheets sources in our Blog section.
              </p>
            </div>
            <div className="spotlight-actions">
              <a
                href="#blog"
                className="btn btn-primary"
                onClick={(e) => scrollToSection('#blog', e)}
              >
                <span>Read in Blog Section ↓</span>
              </a>
              <Link to="/blog" className="btn btn-outline">
                <span>Open Blog Page →</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ==========================================================================
   2. BLOG SECTION — Light-Themed Indexed Article Intros (Latest First)
   ========================================================================== */
const HOME_EDITORIAL_COVERS = [
  '/images/editorial-urban-ecology.jpg',
  '/images/editorial-shade-corridor.jpg',
  '/images/editorial-watershed.jpg',
  '/images/editorial-biodiversity.jpg',
  '/images/editorial-floodplain.jpg',
];

function getShortIntroText(article) {
  const raw =
    article?.summary ||
    (Array.isArray(article?.paragraphs) ? article.paragraphs[0] : '') ||
    'Open the full publication and inspect authorised sources directly on this page.';
  const clean = String(raw).replace(/\s+/g, ' ').trim();
  return clean.length > 205 ? `${clean.slice(0, 202).replace(/\s+\S*$/, '')}…` : clean;
}

export function BlogSection({
  articles,
  pdfs,
  sheets,
  syncing,
  onRefresh,
  engagement,
  onOpenSource,
  isStandalone = false,
}) {
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, 0.12);
  const [expandedCommentsId, setExpandedCommentsId] = useState(null);

  return (
    <section id="blog" ref={sectionRef} className="section section-blog section-blog--light">
      <div className="full-width-inner">
        <SectionSubheading
          eyebrow="Density & Land-Use Observatory • Latest First"
          title="Emerald Green Research & Field Journal"
          subtitle="Indexed articles and authorised paper publications synced live from Google Drive — read an introduction below or open the full article to like, comment, and inspect sources."
          pagePath="/blog"
          buttonLabel="Open Full Blog Directory"
          isStandalone={isStandalone}
          inView={inView}
          animation={
            <button
              type="button"
              className="btn light-btn-outline btn-sync"
              onClick={onRefresh}
              disabled={syncing}
            >
              <span className={`live-dot ${syncing ? 'is-pulsing' : ''}`} />
              <span>{syncing ? 'Syncing Drive...' : 'Live Sync Now'}</span>
            </button>
          }
        />

        {/* Indexed Light-Paper Article Cards (Supporting Image + Introduction ONLY, Latest First) */}
        <div className="light-articles-grid">
          {articles.map((art, idx) => {
            const isPaper =
              art.content_kind === 'pdf_scan' ||
              art.content_kind === 'pdf_article' ||
              art.mime_type === 'application/pdf';
            const idxNum = art.article_index || idx + 1;
            const cover =
              art.cover_image || HOME_EDITORIAL_COVERS[idx % HOME_EDITORIAL_COVERS.length];
            const commentsOpen = expandedCommentsId === art.id;

            return (
              <article key={art.id} className="light-article-card">
                <Link
                  to={`/blog/${encodeURIComponent(art.id)}`}
                  className="light-card-media"
                  aria-label={`Read ${art.title}`}
                >
                  <img
                    src={cover}
                    alt={art.title}
                    className="light-card-img"
                    loading={idx < 2 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                  <span className="light-media-index">
                    #{String(idxNum).padStart(2, '0')}
                    {idxNum === 1 ? ' • Latest' : ''}
                  </span>
                  <span className="light-media-type">
                    {isPaper ? 'Authorised Paper Article' : art.category || 'Research Blog'}
                  </span>
                </Link>

                <div className="light-card-body">
                  <div className="light-card-meta">
                    <span className="light-card-author">
                      {art.author || 'Emerald Green Environment Trust'}
                    </span>
                    <span aria-hidden="true">•</span>
                    <time>{art.published_date}</time>
                    {art.read_time && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span>{art.read_time}</span>
                      </>
                    )}
                  </div>

                  <h3 className="light-card-title">
                    <Link to={`/blog/${encodeURIComponent(art.id)}`}>{art.title}</Link>
                  </h3>

                  <p className="light-card-intro">{getShortIntroText(art)}</p>

                  <div className="light-source-wrap">
                    <PublicationSourceBar article={art} onOpenSource={onOpenSource} compact />
                  </div>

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

                  {commentsOpen && (
                    <div className="light-card-comments-drawer">
                      <ArticleCommentsPanel articleId={art.id} engagement={engagement} compact />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Authorised Sources Quick Strip (Zero Redirects) */}
        {(pdfs.length > 0 || sheets.length > 0) && (
          <div className="light-sources-strip" aria-label="Authorised Sources and Datasets">
            <div className="light-sources-strip-head">
              <span className="light-kicker">Authorised Evidence • Opens Directly on Page</span>
              <Link to="/blog" className="light-text-link">
                Explore Full Indexed Archive →
              </Link>
            </div>
            <div className="sources-chip-row">
              {pdfs.map((pdf) => (
                <button
                  key={pdf.id}
                  type="button"
                  className="light-source-chip"
                  onClick={() => onOpenSource?.(pdf)}
                >
                  <span>
                    Paper PDF • {pdf.name}
                    {pdf.page_count ? ` (${pdf.page_count} pp)` : ''}
                  </span>
                  <span aria-hidden="true">◉</span>
                </button>
              ))}
              {sheets.map((sheet) => (
                <button
                  key={sheet.id}
                  type="button"
                  className="light-source-chip is-dataset"
                  onClick={() => onOpenSource?.(sheet)}
                >
                  <span>
                    Official Dataset • {sheet.name}
                    {sheet.total_rows ? ` (${sheet.total_rows} rows)` : ''}
                  </span>
                  <span aria-hidden="true">◉</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ==========================================================================
   3. MISSION & VISION SECTION
   ========================================================================== */
export function MissionVisionSection({ isStandalone = false }) {
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, 0.16);

  return (
    <section id="mission-vision" ref={sectionRef} className="section section-mv">
      <div className="full-width-inner">
        <SectionSubheading
          eyebrow="Mission & Vision"
          title="Our Mission & Vision"
          subtitle="Holding the line against runaway urbanization through data transparency, zoning accountability, and citizen-led civic restraint."
          pagePath="/mission-vision"
          buttonLabel="Open Mission & Vision Page"
          isStandalone={isStandalone}
          inView={inView}
        />

        <div className="mv-grid">
          <article className="mv-card glass-panel">
            <div className="mv-card-header">
              <span className="mv-index">01</span>
              <span className="pill-tag">Our Mission</span>
            </div>
            <h3 className="mv-title">Curbing Runaway Urbanization &amp; Unchecked Concretization</h3>
            <p className="mv-text">
              To actively slow and challenge rapid, unplanned urban sprawl by auditing population
              density thresholds, exposing loss of permeable land and green buffers, and pushing for
              strict ecological guardrails on infrastructure and real-estate expansion.
            </p>
            <ul className="mv-list">
              <li>Holding high-density development accountable to livable green-space ratios</li>
              <li>Opposing encroachment into remaining forest buffers and floodplains</li>
              <li>Publishing open-access density, heat, and land-use datasets for the public</li>
            </ul>
          </article>

          <article className="mv-card glass-panel">
            <div className="mv-card-header">
              <span className="mv-index">02</span>
              <span className="pill-tag">Our Vision</span>
            </div>
            <h3 className="mv-title">Measured Cities Built Within Ecological Limits</h3>
            <p className="mv-text">
              To shape a future where urban growth is disciplined, breathable, and human-scaled—where
              cities stop expanding blindly into forests and wetlands, and every neighborhood retains
              natural cooling, clean drainage, and permanent non-built green boundaries.
            </p>
            <ul className="mv-list">
              <li>Hard, enforceable green boundaries around metropolitan forest zones</li>
              <li>Urban planning governed by carrying capacity rather than speculative density</li>
              <li>Informed citizens co-governing how their wards grow and densify</li>
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   4. OUR WORK SECTION (Scroll-Driven Horizontal Storytelling + Ward Watch)
   ========================================================================== */
export function WorkSection({ isStandalone = false, workPhotosState }) {
  // Ward Watch / Report Concretization Form State
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    ward: '',
    role: 'Ward Observer',
    note: '',
  });
  const [submitStatus, setSubmitStatus] = useState({ state: 'idle', message: '' });

  const handleActionSubmit = async (e) => {
    e.preventDefault();
    setSubmitStatus({ state: 'submitting', message: '' });
    try {
      const res = await fetch('/api/action/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formState),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || 'Submission failed');
      setSubmitStatus({
        state: 'success',
        message: json.message || 'Thank you! Your report/registration has been recorded.',
      });
      setFormState({ name: '', email: '', ward: '', role: 'Ward Observer', note: '' });
    } catch (err) {
      setSubmitStatus({
        state: 'error',
        message: err.message || 'Could not submit right now. Please email us directly.',
      });
    }
  };

  return (
    <div id="work" className="section-work-wrapper">
      {!isStandalone && workPhotosState && (
        <div className="home-work-gallery-wrap">
          <WorkGallery workPhotosState={workPhotosState} />
          <div className="full-width-inner home-work-gallery-cta">
            <Link to="/work" className="btn btn-outline btn-large">
              <span>Open Dedicated Our Work &amp; Gallery Page →</span>
            </Link>
          </div>
        </div>
      )}

      <HorizontalStory
        eyebrow="Our Work & Interventions"
        title="Countering Urban Sprawl on the Ground"
        subtitle="Scroll vertically to move through our five on-ground ecological interventions, or swipe horizontally on touch devices."
        headerAction={
          !isStandalone ? (
            <Link to="/work" className="btn btn-subheading">
              <span>Open Our Work Page</span>
              <span aria-hidden="true">→</span>
            </Link>
          ) : null
        }
        slides={WORK_PROJECTS}
        className="hstory-work"
      />

      <section className="section section-work-action">
        <div className="full-width-inner">
          {/* Take Action / Report Unchecked Concretization Panel */}
          <div className="ward-action-panel glass-panel" id="join-action" style={{ marginTop: 0 }}>
            <div className="ward-action-info">
              <span className="pill-slate">Take Civic Action</span>
              <h3 className="ward-action-title">
                Join the Ward Watch or Report Unchecked Concretization
              </h3>
              <p className="ward-action-desc">
                Help document tree felling, open-space encroachment, floodplain paving, or join
                upcoming public hearings in your Mumbai ward. Every field report strengthens our
                open-data audits.
              </p>
              <ul className="mv-list">
                <li>Sign up as a citizen ward observer in Goregaon, Aarey, or nearby wards</li>
                <li>Receive notices for municipal public hearings &amp; zoning reviews</li>
                <li>Submit ground notes or photo-documentation leads to our research team</li>
              </ul>
            </div>

            <form className="ward-action-form" onSubmit={handleActionSubmit}>
              <div className="form-row-two">
                <label className="form-field">
                  <span>Full Name *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="Your name"
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>Email Address *</span>
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={formState.email}
                    onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                  />
                </label>
              </div>

              <div className="form-row-two">
                <label className="form-field">
                  <span>Ward / Neighborhood</span>
                  <input
                    type="text"
                    placeholder="e.g. Goregaon East, P-South Ward"
                    value={formState.ward}
                    onChange={(e) => setFormState({ ...formState, ward: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>How You Want to Help</span>
                  <select
                    value={formState.role}
                    onChange={(e) => setFormState({ ...formState, role: e.target.value })}
                  >
                    <option value="Ward Observer">Join as Ward Observer</option>
                    <option value="Report Concretization / Tree Felling">
                      Report Concretization / Tree Felling
                    </option>
                    <option value="Public Hearing & Policy Support">
                      Public Hearing &amp; Policy Support
                    </option>
                    <option value="Data & Research Contributor">Data &amp; Research Contributor</option>
                  </select>
                </label>
              </div>

              <label className="form-field">
                <span>Observation / Message</span>
                <textarea
                  rows={3}
                  placeholder="Share location details, open-space concerns, or how you'd like to collaborate..."
                  value={formState.note}
                  onChange={(e) => setFormState({ ...formState, note: e.target.value })}
                />
              </label>

              <div className="form-submit-row">
                <button
                  type="submit"
                  className="btn btn-primary btn-large"
                  disabled={submitStatus.state === 'submitting'}
                >
                  {submitStatus.state === 'submitting' ? 'Submitting...' : 'Submit to Ward Watch →'}
                </button>
                {submitStatus.message && (
                  <span
                    className={`form-feedback ${
                      submitStatus.state === 'error' ? 'is-error' : 'is-ok'
                    }`}
                  >
                    {submitStatus.message}
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ==========================================================================
   5. LOCATION SECTION
   ========================================================================== */
export function LocationSection({ isStandalone = false }) {
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, 0.12);

  return (
    <section id="location" ref={sectionRef} className="section section-location">
      <div className="full-width-inner">
        <SectionSubheading
          eyebrow="Location"
          title="Location of the Trust"
          subtitle="Visit our office at Royal Palms, Aarey Milk Colony, or connect with us on urban density research and civic advocacy."
          pagePath="/location"
          buttonLabel="Open Location Page"
          isStandalone={isStandalone}
          inView={inView}
        />

        <div className="location-grid">
          <div className="contact-cards">
            <div className="contact-item glass-panel">
              <div className="contact-icon" aria-hidden="true">📍</div>
              <div>
                <h3 className="contact-label">Registered Trust Address</h3>
                <p className="contact-value">
                  Orchard Corporate Park, Royal Palms, Aarey Milk Colony,
                  <br />
                  Goregaon East, Mumbai, Maharashtra 400065
                </p>
                <a
                  href="https://www.google.com/search?sca_esv=c2229c0bc96d5dc1&sxsrf=AKL5yDhIUfZo5SXFXa-YdO1PojZ7lX0Dog:1795006895242&q=entrust+legal+services+address&ludocid=3302990910261132931&sa=X&ved=2ahUKEwj7rPDiyZGYAxUTkuEIHVmUEB8Q6BN6BAg6EAI"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-link"
                >
                  View Address on Google →
                </a>
              </div>
            </div>

            <div className="contact-item glass-panel">
              <div className="contact-icon" aria-hidden="true">✉</div>
              <div>
                <h3 className="contact-label">Email Address</h3>
                <p className="contact-value">
                  <a href="mailto:emeraldgreen.env.trust@gmail.com">
                    emeraldgreen.env.trust@gmail.com
                  </a>
                </p>
              </div>
            </div>

            <div className="contact-item glass-panel">
              <div className="contact-icon" aria-hidden="true">☎</div>
              <div>
                <h3 className="contact-label">Phone Number</h3>
                <p className="contact-value">
                  <a href="tel:+917977015044">+91 7977015044</a>
                </p>
              </div>
            </div>
          </div>

          <div className="map-container glass-panel">
            <iframe
              title="Emerald Green Environment Trust — Orchard Corporate Park, Royal Palms, Aarey Milk Colony, Goregaon East, Mumbai"
              src="https://maps.google.com/maps?q=Orchard+Corporate+Park,+Royal+Palms,+Aarey+Milk+Colony,+Goregaon+East,+Mumbai,+Maharashtra+400065&t=&z=15&ie=UTF8&iwloc=&output=embed"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <div className="map-caption">
              <span>
                Orchard Corporate Park, Royal Palms, Aarey Milk Colony, Goregaon East, Mumbai 400065
              </span>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Orchard+Corporate+Park,+Royal+Palms,+Aarey+Milk+Colony,+Goregaon+East,+Mumbai,+Maharashtra+400065"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Google Maps ↗
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
