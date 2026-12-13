import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useInView } from '../hooks/useScrollReveal';
import { SectionSubheading } from './SectionSubheading';
import { UrbanComparisonSlider } from './UrbanComparisonSlider';

const WORK_PROJECTS = [
  {
    id: 1,
    code: '01',
    tag: 'Land-Use & Encroachment',
    location: 'Aarey Colony & Goregaon East',
    title: 'Defending Mumbai’s Remaining Green Buffers',
    desc: 'Documenting encroachment, opposing unplanned land-use conversions, and defending Aarey’s continuous tree canopy against unchecked high-rise and commercial sprawl.',
    stat1: 'Green Buffer Tracking',
    stat2: 'Policy & Zoning Petitions',
  },
  {
    id: 2,
    code: '02',
    tag: 'Population Density Audits',
    location: 'Suburban Mumbai Wards',
    title: 'Population Density vs. Open-Space Audits',
    desc: 'Publishing data-backed ward studies measuring rising residential density against shrinking per-capita green cover, permeable soil, and breathable civic corridors.',
    stat1: 'Open Public Datasets',
    stat2: 'Ward-Level Reports',
  },
  {
    id: 3,
    code: '03',
    tag: 'Floodplain & Runoff Defense',
    location: 'Mithi & Aarey Catchments',
    title: 'Halting Floodplain Paving & Runoff Surge',
    desc: 'Challenging concrete paving over natural water catchments and advocating for permeable urban drainage that prevents severe monsoon waterlogging.',
    stat1: 'Catchment Mapping',
    stat2: 'Permeable Surface Advocacy',
  },
  {
    id: 4,
    code: '04',
    tag: 'Heat-Island Monitoring',
    location: 'High-Density Transit Corridors',
    title: 'Countering Urban Heat Islands',
    desc: 'Measuring surface heat spikes in newly concretized neighborhoods and pushing for mandatory native shade belts and development-density caps.',
    stat1: 'Microclimate Audits',
    stat2: 'Civic Heat Advisories',
  },
  {
    id: 5,
    code: '05',
    tag: 'Public Hearings & Petitions',
    location: 'Mumbai Metropolitan Region',
    title: 'Citizen Coalitions for Accountable Growth',
    desc: 'Mobilizing residents, urban planners, and students to participate in public hearings, environmental impact reviews, and transparent urban development plans.',
    stat1: 'Public Hearings',
    stat2: 'Ward Observer Network',
  },
];

/* ==========================================================================
   1. ABOUT US SECTION (Urban Pressure Metrics + Green vs. Concrete Comparison)
   ========================================================================== */
export function AboutSection({ featuredArticle, isStandalone = false }) {
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, 0.12);
  const location = useLocation();

  const scrollToSection = (id, e) => {
    if (location.pathname === '/') {
      e.preventDefault();
      const target = document.querySelector(id);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
   2. BLOG SECTION — Density & Land-Use Observatory (3-Part Editorial Layout)
   ========================================================================== */
export function BlogSection({
  featuredArticle,
  articles,
  pdfs,
  sheets,
  syncing,
  onRefresh,
  isStandalone = false,
}) {
  const sectionRef = useRef(null);
  const inView = useInView(sectionRef, 0.12);
  const [copied, setCopied] = useState(false);

  const otherArticles = articles.filter((a) => a.id !== featuredArticle?.id);
  const sheetWithPreview = sheets.find(
    (s) => Array.isArray(s.preview_rows) && s.preview_rows.length > 0
  );

  const handleCopyCitation = () => {
    if (!featuredArticle) return;
    const citation = `${featuredArticle.author || 'Emerald Green Environment Trust'} (${
      featuredArticle.published_date || new Date().getFullYear()
    }). "${featuredArticle.title}". Density & Land-Use Observatory.`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(citation).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      });
    }
  };

  const articleParagraphs =
    featuredArticle?.paragraphs && featuredArticle.paragraphs.length > 0
      ? featuredArticle.paragraphs
      : featuredArticle?.summary
      ? [featuredArticle.summary]
      : [];

  const keyFinding = featuredArticle?.summary || articleParagraphs[0] || '';

  return (
    <section id="blog" ref={sectionRef} className="section section-blog">
      <div className="full-width-inner">
        <SectionSubheading
          eyebrow="Density & Land-Use Observatory"
          title="Emerald Green Research & Field Journal"
          subtitle="Evidence-based reports tracking population density, concretization, and rapid urbanization — structured for journalists, students, and citizens."
          pagePath="/blog"
          buttonLabel="Open Dedicated Blog Page"
          isStandalone={isStandalone}
          inView={inView}
          animation={
            <button
              type="button"
              className="btn btn-outline btn-sync"
              onClick={onRefresh}
              disabled={syncing}
            >
              <span className={`live-dot ${syncing ? 'is-pulsing' : ''}`} />
              <span>{syncing ? 'Syncing Live...' : 'Live Sync Now'}</span>
            </button>
          }
        />

        {/* 3-Part Observatory Featured Article */}
        {featuredArticle && (
          <article className="blog-header-article glass-panel">
            <div className="featured-top-meta">
              <span className="pill-tag">{featuredArticle.category}</span>
              <span className="pill-slate">Observatory Briefing</span>
              <span className="meta-muted">{featuredArticle.published_date}</span>
              {featuredArticle.read_time && (
                <span className="meta-muted">• {featuredArticle.read_time}</span>
              )}
            </div>

            <h3 className="featured-article-title">{featuredArticle.title}</h3>
            <p className="featured-article-author">
              By {featuredArticle.author || 'Emerald Green Environment Trust'}
            </p>

            {/* PART 1: Key Finding Callout */}
            {keyFinding && (
              <div className="observatory-step key-finding-box">
                <div className="step-label-row">
                  <span className="step-num">01</span>
                  <span className="step-title">Key Finding</span>
                </div>
                <p className="key-finding-text">{keyFinding}</p>
              </div>
            )}

            {/* PART 2: Full Written Research Article */}
            <div className="observatory-step">
              <div className="step-label-row">
                <span className="step-num">02</span>
                <span className="step-title">Full Research Article</span>
              </div>
              <div className="featured-article-body">
                {articleParagraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </div>

            {/* PART 3: Open Evidence (PDF Reports + Google Sheets + Citation) */}
            <div className="observatory-step open-evidence-box" aria-label="Open Evidence and Public Sources">
              <div className="evidence-head">
                <div className="step-label-row">
                  <span className="step-num">03</span>
                  <span className="step-title">Open Evidence — Public PDF &amp; Sheets</span>
                </div>
                <button type="button" className="btn btn-cite" onClick={handleCopyCitation}>
                  {copied ? 'Citation Copied ✓' : 'Copy Public Citation'}
                </button>
              </div>

              <div className="sources-chip-row">
                {pdfs.map((pdf) => (
                  <a
                    key={pdf.id}
                    href={pdf.view_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="source-chip"
                  >
                    <span>PDF Report • {pdf.name}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
                {sheets.map((sheet) => (
                  <a
                    key={sheet.id}
                    href={sheet.view_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="source-chip chip-slate"
                  >
                    <span>Dataset Sheet • {sheet.name}</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </div>

              {sheetWithPreview && (
                <div className="sheet-preview-box">
                  <div className="sheet-preview-head">
                    <h4>Live Data Sheet Preview: {sheetWithPreview.name}</h4>
                    <a
                      href={sheetWithPreview.view_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link"
                    >
                      Open Full Sheet ↗
                    </a>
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

            <div className="featured-article-actions">
              <Link
                to={`/blog/${encodeURIComponent(featuredArticle.id)}`}
                className="btn btn-primary"
              >
                <span>Open Standalone Article View →</span>
              </Link>
            </div>
          </article>
        )}

        {/* Additional Synced Articles Grid */}
        {otherArticles.length > 0 && (
          <div className="more-articles-block">
            <h3 className="more-articles-heading">More Published Observatory Reports</h3>
            <div className="blog-grid">
              {otherArticles.map((art) => (
                <article key={art.id} className="blog-card glass-panel">
                  <div className="blog-card-top">
                    <span className="pill-tag">{art.category}</span>
                    <span className="meta-muted">{art.published_date}</span>
                  </div>
                  <h4 className="blog-card-title">{art.title}</h4>
                  <p className="blog-card-excerpt">{art.summary}</p>
                  <div className="blog-card-sources">
                    {art.pdf_url && (
                      <a
                        href={art.pdf_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mini-source"
                      >
                        PDF Source ↗
                      </a>
                    )}
                    {art.sheet_url && (
                      <a
                        href={art.sheet_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mini-source"
                      >
                        Sheet Source ↗
                      </a>
                    )}
                  </div>
                  <div className="blog-card-footer">
                    <Link to={`/blog/${encodeURIComponent(art.id)}`} className="text-link">
                      Read Full Report →
                    </Link>
                  </div>
                </article>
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
   4. OUR WORK SECTION (Carousel + Join Ward Watch / Report Concretization)
   ========================================================================== */
export function WorkSection({ isStandalone = false }) {
  const sectionRef = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const inView = useInView(sectionRef, 0.12);

  const [isStopped, setIsStopped] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Ward Watch / Report Concretization Form State
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    ward: '',
    role: 'Ward Observer',
    note: '',
  });
  const [submitStatus, setSubmitStatus] = useState({ state: 'idle', message: '' });

  const getStepWidth = () => {
    const track = trackRef.current;
    if (!track || !track.children.length) return 380;
    const first = track.children[0];
    const gap = parseFloat(window.getComputedStyle(track).gap) || 28;
    return first.offsetWidth + gap;
  };

  const scrollToCard = (idx) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const bounded = ((idx % WORK_PROJECTS.length) + WORK_PROJECTS.length) % WORK_PROJECTS.length;
    vp.scrollTo({ left: bounded * getStepWidth(), behavior: 'smooth' });
    setActiveIndex(bounded);
  };

  useEffect(() => {
    if (isStopped) return undefined;
    const timer = setInterval(() => {
      const vp = viewportRef.current;
      if (!vp) return;
      const maxScroll = vp.scrollWidth - vp.clientWidth;
      if (vp.scrollLeft >= maxScroll - 12) {
        scrollToCard(0);
      } else {
        scrollToCard(activeIndex + 1);
      }
    }, 3200);
    return () => clearInterval(timer);
  }, [isStopped, activeIndex]);

  const handleManualScroll = () => {
    const vp = viewportRef.current;
    if (!vp) return;
    const idx = Math.round(vp.scrollLeft / getStepWidth());
    const bounded = Math.max(0, Math.min(WORK_PROJECTS.length - 1, idx));
    if (bounded !== activeIndex) setActiveIndex(bounded);
  };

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
    <section id="work" ref={sectionRef} className="section section-work">
      <div className="full-width-inner">
        <SectionSubheading
          eyebrow="Our Work & Interventions"
          title="Countering Urban Sprawl on the Ground"
          subtitle="Swipe or scroll horizontally on phone or desktop. Tap anywhere on the carousel to stop auto-scrolling."
          pagePath="/work"
          buttonLabel="Open Our Work Page"
          isStandalone={isStandalone}
          inView={inView}
          animation={
            <div className="carousel-controls">
              <button
                type="button"
                className={`carousel-status ${isStopped ? 'is-paused' : ''}`}
                onClick={() => setIsStopped((prev) => !prev)}
              >
                <span className="live-dot" />
                <span>
                  {isStopped ? 'Stopped (Tap to resume)' : 'Auto-scrolling (Tap card to stop)'}
                </span>
              </button>
              <div className="carousel-nav-btns">
                <button
                  type="button"
                  className="carousel-btn"
                  aria-label="Previous project"
                  onClick={() => {
                    setIsStopped(true);
                    scrollToCard(activeIndex - 1);
                  }}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="carousel-btn"
                  aria-label="Next project"
                  onClick={() => {
                    setIsStopped(true);
                    scrollToCard(activeIndex + 1);
                  }}
                >
                  ›
                </button>
              </div>
            </div>
          }
        />

        <div
          ref={viewportRef}
          className="work-carousel-viewport"
          onTouchStart={() => setIsStopped(true)}
          onMouseDown={() => setIsStopped(true)}
          onClick={() => setIsStopped(true)}
          onScroll={handleManualScroll}
        >
          <div ref={trackRef} className="work-carousel-track">
            {WORK_PROJECTS.map((proj) => (
              <article key={proj.id} className="work-card glass-panel">
                <div className="work-card-banner">
                  <span className="work-code">{proj.code}</span>
                  <span className="work-badge-clean">{proj.tag}</span>
                </div>
                <div className="work-body">
                  <span className="work-location">{proj.location}</span>
                  <h3 className="work-title">{proj.title}</h3>
                  <p className="work-desc">{proj.desc}</p>
                  <div className="work-meta">
                    <span>{proj.stat1}</span>
                    <span>{proj.stat2}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="carousel-dots" aria-label="Carousel pagination">
          {WORK_PROJECTS.map((proj, idx) => (
            <button
              key={proj.id}
              type="button"
              className={`carousel-dot ${idx === activeIndex ? 'active' : ''}`}
              aria-label={`View project ${idx + 1}`}
              onClick={() => {
                setIsStopped(true);
                scrollToCard(idx);
              }}
            />
          ))}
        </div>

        {/* Take Action / Report Unchecked Concretization Panel */}
        <div className="ward-action-panel glass-panel" id="join-action">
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
                  <a href="tel:+917039571747">+91 7039571747</a>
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
