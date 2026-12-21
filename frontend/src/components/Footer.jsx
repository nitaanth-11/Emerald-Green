import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';

export function Footer() {
  const year = new Date().getFullYear();
  const location = useLocation();
  const { scrollTo } = useSmoothScroll();
  const [privacyOpen, setPrivacyOpen] = useState(false);

  return (
    <>
      <footer className="site-footer">
        <div className="full-width-inner">
          <div className="footer-top">
            <div className="footer-brand-col">
              <Link
                to="/"
                className="footer-brand"
                onClick={(e) => {
                  if (location.pathname === '/') {
                    e.preventDefault();
                    scrollTo(0);
                  }
                }}
              >
                <img
                  src="/logo.png"
                  alt="Emerald Green Environment Trust Logo"
                  className="footer-logo"
                />
                <div>
                  <h3 className="footer-title">Emerald Green Environment Trust</h3>
                  <p className="footer-tagline">
                    Curbing unchecked urbanization, defending green buffers, and advocating for
                    measured, livable cities.
                  </p>
                </div>
              </Link>

              <address className="footer-address">
                <span className="footer-address-label">Registered Office:</span> Orchard Corporate
                Park, Royal Palms, Aarey Milk Colony, Goregaon East, Mumbai, Maharashtra 400065,
                India
              </address>
            </div>

            <nav className="footer-links" aria-label="Footer Navigation">
              <Link to="/about">About Us</Link>
              <Link to="/blog">Blog</Link>
              <Link to="/mission-vision">Mission &amp; Vision</Link>
              <Link to="/work">Our Work</Link>
              <Link to="/location">Location</Link>
              <button
                type="button"
                className="footer-policy-btn"
                onClick={() => setPrivacyOpen(true)}
              >
                Privacy Policy
              </button>
            </nav>
          </div>

          <div className="footer-bottom">
            <div className="footer-legal-stack">
              <p className="copyright">
                &copy; {year} <strong>Emerald Green Environment Trust</strong>. All Rights Reserved.
                All content, conservation publications, and trademarks belong exclusively to Emerald
                Green Environment Trust.
              </p>
              <p className="footer-powered">
                Powered by <strong>Noblenet Software Technologies</strong>
                {' • '}
                <button
                  type="button"
                  className="footer-policy-inline"
                  onClick={() => setPrivacyOpen(true)}
                >
                  Privacy Policy (India Compliance)
                </button>
              </p>
            </div>

            <p className="footer-contact-mini">
              <a href="mailto:emeraldgreen.env.trust@gmail.com">emeraldgreen.env.trust@gmail.com</a>
              {' • '}
              <a href="tel:+917977015044">Ph: +91 7977015044</a>
            </p>
          </div>
        </div>
      </footer>

      <PrivacyPolicyModal isOpen={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </>
  );
}
