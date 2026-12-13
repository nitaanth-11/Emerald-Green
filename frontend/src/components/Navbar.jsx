import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const NAV_ITEMS = [
  { label: 'About Us', hash: '#about', path: '/about' },
  { label: 'Blog', hash: '#blog', path: '/blog' },
  { label: 'Mission & Vision', hash: '#mission-vision', path: '/mission-vision' },
  { label: 'Our Work', hash: '#work', path: '/work' },
  { label: 'Location', hash: '#location', path: '/location' },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = (item, e) => {
    setMenuOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      const el = document.querySelector(item.hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      e.preventDefault();
      navigate(item.path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleJoinClick = (e) => {
    setMenuOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      const el = document.querySelector('#work');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      e.preventDefault();
      navigate('/work');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header className="navbar" id="top">
      <div className="nav-inner">
        <Link
          to="/"
          className="nav-brand"
          aria-label="Emerald Green Environment Trust Home"
          onClick={() => {
            setMenuOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <img src="/logo.png" alt="Emerald Green Environment Trust Logo" className="nav-logo" />
          <div className="nav-brand-text">
            <span className="brand-title">Emerald Green</span>
            <span className="brand-subtitle">Environment Trust</span>
          </div>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span className="bar" />
          <span className="bar" />
          <span className="bar" />
        </button>

        <nav className={`nav-menu ${menuOpen ? 'is-open' : ''}`} aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                className={`nav-link ${isActive ? 'is-active' : ''}`}
                onClick={(e) => handleNavClick(item, e)}
              >
                {item.label}
              </a>
            );
          })}
          <a href="/work" className="btn btn-primary nav-cta" onClick={handleJoinClick}>
            Join Now
          </a>
        </nav>
      </div>
    </header>
  );
}
