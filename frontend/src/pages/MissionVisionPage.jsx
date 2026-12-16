import React from 'react';
import { Link } from 'react-router-dom';
import { ImageReveal } from '../components/ImageReveal';
import { RevealBlock } from '../components/RevealBlock';

export function MissionVisionPage() {
  return (
    <main className="page-main content-page content-page--mv">
      {/* Subpage Top Navigation Bar */}
      <div className="subpage-bar">
        <div className="full-width-inner subpage-bar-inner">
          <Link to="/" className="btn btn-outline btn-back">
            ← Back to Home
          </Link>
          <span className="subpage-crumb">Emerald Green Environment Trust / Mission &amp; Vision</span>
        </div>
      </div>

      {/* Editorial Page Intro */}
      <section className="page-hero-editorial">
        <div className="full-width-inner">
          <RevealBlock>
            <span className="eyebrow">Mission &amp; Vision</span>
          </RevealBlock>
          <RevealBlock delay={70}>
            <h1 className="page-hero-title">
              Holding the Line Against <em>Runaway Urbanization</em>
            </h1>
          </RevealBlock>
          <RevealBlock delay={140}>
            <p className="page-hero-lead">
              Holding the line against runaway urbanization through data transparency, zoning
              accountability, and citizen-led civic restraint.
            </p>
          </RevealBlock>
        </div>
      </section>

      {/* Chapter 01 — Our Mission (Deep Forest Editorial Treatment) */}
      <section className="mv-chapter mv-chapter--mission" aria-labelledby="mission-heading">
        <div className="full-width-inner">
          <div className="mv-chapter-grid">
            <div className="mv-chapter-content">
              <RevealBlock>
                <div className="mv-chapter-kicker">
                  <span className="mv-monumental-num">01</span>
                  <span className="eyebrow">Our Mission</span>
                </div>
              </RevealBlock>

              <RevealBlock delay={70}>
                <h2 id="mission-heading" className="mv-chapter-heading">
                  Curbing Runaway Urbanization &amp; Unchecked Concretization
                </h2>
              </RevealBlock>

              <RevealBlock delay={130}>
                <p className="mv-chapter-lead">
                  To actively slow and challenge rapid, unplanned urban sprawl by auditing
                  population density thresholds, exposing loss of permeable land and green buffers,
                  and pushing for strict ecological guardrails on infrastructure and real-estate
                  expansion.
                </p>
              </RevealBlock>

              <RevealBlock delay={180}>
                <div className="mv-commitments">
                  <span className="mv-commitments-label">Core Commitments</span>
                  <ul className="mv-editorial-list">
                    <li>
                      <span className="mv-list-num">01</span>
                      <span>
                        Holding high-density development accountable to livable green-space ratios
                      </span>
                    </li>
                    <li>
                      <span className="mv-list-num">02</span>
                      <span>
                        Opposing encroachment into remaining forest buffers and floodplains
                      </span>
                    </li>
                    <li>
                      <span className="mv-list-num">03</span>
                      <span>
                        Publishing open-access density, heat, and land-use datasets for the public
                      </span>
                    </li>
                  </ul>
                </div>
              </RevealBlock>
            </div>

            <div className="mv-chapter-visual">
              <ImageReveal
                src="/images/editorial-urban-ecology.jpg"
                alt="Green urban tree corridor buffering dense city architecture"
                direction="up"
                parallax
                parallaxSpeed={18}
                aspectRatio="4 / 5"
                className="editorial-image-frame"
                loading="eager"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Chapter 02 — Our Vision (Overlapping Contrasting Elevated Canopy Treatment) */}
      <section className="mv-chapter mv-chapter--vision" aria-labelledby="vision-heading">
        <div className="full-width-inner">
          <div className="mv-vision-layout">
            <div className="mv-vision-visual">
              <ImageReveal
                src="/images/editorial-floodplain.jpg"
                alt="Permeable wetland catchment and natural stream bordered by native trees"
                direction="left"
                parallax
                parallaxSpeed={16}
                aspectRatio="16 / 11"
                className="editorial-image-frame"
              />
            </div>

            <div className="mv-vision-content">
              <RevealBlock>
                <div className="mv-chapter-kicker">
                  <span className="mv-monumental-num">02</span>
                  <span className="eyebrow">Our Vision</span>
                </div>
              </RevealBlock>

              <RevealBlock delay={70}>
                <h2 id="vision-heading" className="mv-chapter-heading">
                  Measured Cities Built Within <em>Ecological Limits</em>
                </h2>
              </RevealBlock>

              <RevealBlock delay={130}>
                <p className="mv-chapter-lead">
                  To shape a future where urban growth is disciplined, breathable, and
                  human-scaled—where cities stop expanding blindly into forests and wetlands, and
                  every neighborhood retains natural cooling, clean drainage, and permanent
                  non-built green boundaries.
                </p>
              </RevealBlock>

              <RevealBlock delay={180}>
                <div className="mv-commitments">
                  <span className="mv-commitments-label">Long-Term Direction</span>
                  <ul className="mv-editorial-list">
                    <li>
                      <span className="mv-list-num">01</span>
                      <span>
                        Hard, enforceable green boundaries around metropolitan forest zones
                      </span>
                    </li>
                    <li>
                      <span className="mv-list-num">02</span>
                      <span>
                        Urban planning governed by carrying capacity rather than speculative density
                      </span>
                    </li>
                    <li>
                      <span className="mv-list-num">03</span>
                      <span>
                        Informed citizens co-governing how their wards grow and densify
                      </span>
                    </li>
                  </ul>
                </div>
              </RevealBlock>
            </div>
          </div>

          <RevealBlock delay={120}>
            <div className="mv-closing-bridge">
              <div>
                <span className="eyebrow">From Principle to Practice</span>
                <h3 className="mv-bridge-title">
                  Explore how these commitments translate into field audits and civic advocacy.
                </h3>
              </div>
              <div className="spotlight-actions">
                <Link to="/work" className="btn btn-primary btn-large">
                  <span>Explore Our Work →</span>
                </Link>
                <Link to="/blog" className="btn btn-outline btn-large">
                  <span>Read Public Research</span>
                </Link>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>
    </main>
  );
}
