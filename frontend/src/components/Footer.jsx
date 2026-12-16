import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSmoothScroll } from '../context/SmoothScrollContext';

export function Footer() {
  const year = new Date().getFullYear();
  const location = useLocation();
  const { scrollTo } = useSmoothScroll();

  return (
    <footer className="site-footer">
      <div className="full-width-inner">
        <div className="footer-top">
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
            <img src="/logo.png" alt="Emerald Green Environment Trust Logo" className="footer-logo" />
            <div>
              <h3 className="footer-title">Emerald Green Environment Trust</h3>
              <p className="footer-tagline">
                Curbing unchecked urbanization, defending green buffers, and advocating for measured, livable cities.
              </p>
            </div>
          </Link>

          <nav className="footer-links" aria-label="Footer Navigation">
            <Link to="/about">About Us</Link>
            <Link to="/blog">Blog</Link>
            <Link to="/mission-vision">Mission &amp; Vision</Link>
            <Link to="/work">Our Work</Link>
            <Link to="/location">Location</Link>
          </nav>
        </div>

        <div className="footer-bottom">
          <p className="copyright">
            &copy; {year} <strong>Emerald Green Environment Trust</strong>. All Rights Reserved. All
            content, conservation publications, and trademarks belong exclusively to Emerald Green
            Environment Trust.
          </p>
          <p className="footer-contact-mini">
            <a href="mailto:emeraldgreen.env.trust@gmail.com">emeraldgreen.env.trust@gmail.com</a>
            {' • '}
            <a href="tel:+917039571747">Ph: 7039571747</a>
          </p>
        </div>
      </div>
    </footer>
  );
}
