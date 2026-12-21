import React from 'react';
import { Link } from 'react-router-dom';
import { ImageReveal } from '../components/ImageReveal';
import { RevealBlock } from '../components/RevealBlock';

const MAP_EMBED_SRC =
  'https://maps.google.com/maps?q=Orchard+Corporate+Park,+Royal+Palms,+Aarey+Milk+Colony,+Goregaon+East,+Mumbai,+Maharashtra+400065&t=&z=15&ie=UTF8&iwloc=&output=embed';

const MAP_EXTERNAL_URL =
  'https://www.google.com/maps/search/?api=1&query=Orchard+Corporate+Park,+Royal+Palms,+Aarey+Milk+Colony,+Goregaon+East,+Mumbai,+Maharashtra+400065';

const GOOGLE_ADDRESS_URL =
  'https://www.google.com/search?sca_esv=c2229c0bc96d5dc1&sxsrf=AKL5yDhIUfZo5SXFXa-YdO1PojZ7lX0Dog:1795006895242&q=entrust+legal+services+address&ludocid=3302990910261132931&sa=X&ved=2ahUKEwj7rPDiyZGYAxUTkuEIHVmUEB8Q6BN6BAg6EAI';

export function LocationPage() {
  return (
    <main className="page-main content-page content-page--location">
      {/* Subpage Top Navigation Bar */}
      <div className="subpage-bar">
        <div className="full-width-inner subpage-bar-inner">
          <Link to="/" className="btn btn-outline btn-back">
            ← Back to Home
          </Link>
          <span className="subpage-crumb">Emerald Green Environment Trust / Location</span>
        </div>
      </div>

      {/* Editorial Location Hero (Visual Forest Presence + Identity) */}
      <section className="location-hero">
        <div className="full-width-inner location-hero-grid">
          <div className="location-hero-copy">
            <RevealBlock>
              <span className="eyebrow">Trust Location &amp; Contact</span>
            </RevealBlock>
            <RevealBlock delay={70}>
              <h1 className="page-hero-title">
                Rooted at the Edge of <em>Aarey &amp; Goregaon East</em>
              </h1>
            </RevealBlock>
            <RevealBlock delay={130}>
              <p className="page-hero-lead">
                Visit our registered office at Royal Palms, Aarey Milk Colony, or connect with our
                team regarding urban density research, public datasets, and civic advocacy.
              </p>
            </RevealBlock>
            <RevealBlock delay={180}>
              <div className="about-actions" style={{ marginTop: '1.75rem', marginBottom: 0 }}>
                <a
                  href="mailto:emeraldgreen.env.trust@gmail.com"
                  className="btn btn-primary btn-large"
                >
                  <span>Email the Trust</span>
                  <span aria-hidden="true">→</span>
                </a>
                <a
                  href={MAP_EXTERNAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-large"
                >
                  <span>Open in Google Maps ↗</span>
                </a>
              </div>
            </RevealBlock>
          </div>

          <div className="location-hero-visual">
            <ImageReveal
              src="/images/editorial-watershed.jpg"
              alt="Lush woodland stream and botanical canopy near Aarey forest corridor"
              direction="up"
              parallax
              parallaxSpeed={14}
              aspectRatio="4 / 3"
              className="editorial-image-frame"
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* Overlapping Contact Details & Interactive Map Band */}
      <section className="content-band content-band--elevated location-details-band" aria-label="Contact Details and Map">
        <div className="full-width-inner">
          <div className="location-editorial-grid">
            {/* Left: Refined Botanical Contact Cards */}
            <div className="location-contact-stack">
              <RevealBlock>
                <div className="loc-card">
                  <div className="loc-card-icon" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 21s7-5.6 7-11.5a7 7 0 1 0-14 0C5 15.4 12 21 12 21z" />
                      <circle cx="12" cy="9.5" r="2.5" />
                    </svg>
                  </div>
                  <div className="loc-card-body">
                    <h2 className="contact-label">Registered Trust Address</h2>
                    <p className="loc-card-value">
                      Orchard Corporate Park, Royal Palms, Aarey Milk Colony,
                      <br />
                      Goregaon East, Mumbai, Maharashtra 400065
                    </p>
                    <a
                      href={GOOGLE_ADDRESS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-link"
                    >
                      View Address on Google →
                    </a>
                  </div>
                </div>
              </RevealBlock>

              <RevealBlock delay={70}>
                <div className="loc-card">
                  <div className="loc-card-icon" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                  </div>
                  <div className="loc-card-body">
                    <h2 className="contact-label">Email Address</h2>
                    <p className="loc-card-value">
                      <a href="mailto:emeraldgreen.env.trust@gmail.com" className="loc-direct-link">
                        emeraldgreen.env.trust@gmail.com
                      </a>
                    </p>
                    <span className="loc-card-hint">
                      For research inquiries, public datasets, and civic collaboration
                    </span>
                  </div>
                </div>
              </RevealBlock>

              <RevealBlock delay={130}>
                <div className="loc-card">
                  <div className="loc-card-icon" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>
                  <div className="loc-card-body">
                    <h2 className="contact-label">Phone Number</h2>
                    <p className="loc-card-value">
                      <a href="tel:+917977015044" className="loc-direct-link">
                        +91 7977015044
                      </a>
                    </p>
                    <span className="loc-card-hint">Direct office telephone line</span>
                  </div>
                </div>
              </RevealBlock>
            </div>

            {/* Right: Clean, Unobstructed Responsive Interactive Map */}
            <RevealBlock delay={90} className="loc-map-panel">
              <div className="loc-map-frame">
                <iframe
                  title="Emerald Green Environment Trust — Orchard Corporate Park, Royal Palms, Aarey Milk Colony, Goregaon East, Mumbai"
                  src={MAP_EMBED_SRC}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
              <div className="loc-map-bar">
                <span className="loc-map-address">
                  Orchard Corporate Park, Royal Palms, Aarey Milk Colony, Goregaon East, Mumbai 400065
                </span>
                <a
                  href={MAP_EXTERNAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary loc-map-btn"
                >
                  <span>Open in Google Maps ↗</span>
                </a>
              </div>
            </RevealBlock>
          </div>

          {/* Closing Contact / Civic Action Callout */}
          <RevealBlock delay={120}>
            <div className="mv-closing-bridge">
              <div>
                <span className="eyebrow">Collaborate or Report</span>
                <h2 className="mv-bridge-title">
                  Want to document open-space encroachment or join as a ward observer?
                </h2>
              </div>
              <div className="spotlight-actions">
                <Link to="/work" className="btn btn-primary btn-large">
                  <span>Explore Our Work →</span>
                </Link>
                <a
                  href="mailto:emeraldgreen.env.trust@gmail.com"
                  className="btn btn-outline btn-large"
                >
                  <span>Write to Us</span>
                </a>
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>
    </main>
  );
}
