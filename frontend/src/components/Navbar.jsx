import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSmoothScroll } from '../context/SmoothScrollContext';

const NAV_ITEMS = [
  { label: 'About Us', hash: '#about', path: '/about' },
  { label: 'Blog', hash: '#blog', path: '/blog' },
  { label: 'Mission & Vision', hash: '#mission-vision', path: '/mission-vision' },
  { label: 'Our Work', hash: '#work', path: '/work' },
  { label: 'Location', hash: '#location', path: '/location' },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { scrollTo, subscribeScroll } = useSmoothScroll();

  const isHome = location.pathname === '/';

  useEffect(() => {
    setScrolled(window.scrollY > 36);
    return subscribeScroll(({ scroll }) => {
      setScrolled(scroll > 36);
    });
  }, [subscribeScroll]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleNavClick = (item, e) => {
    setMenuOpen(false);
    e.preventDefault();
    if (isHome) {
      scrollTo(item.hash, { offset: -84 });
    } else {
      navigate(item.path);
    }
  };

  const handleJoinClick = (e) => {
    setMenuOpen(false);
    e.preventDefault();
    if (isHome) {
      scrollTo('#location', { offset: -84 });
    } else {
      navigate('/location');
    }
  };

  return (
    <header
      className={`navbar ${isHome ? 'navbar--over-hero' : ''} ${scrolled ? 'is-scrolled' : ''}`}
      id="top"
    >
      <div className="nav-inner">
        <Link
          to="/"
          className="nav-brand"
          aria-label="Emerald Green Environment Trust Home"
          onClick={(e) => {
            setMenuOpen(false);
            if (isHome) {
              e.preventDefault();
              scrollTo(0);
            }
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
          className={`nav-toggle ${menuOpen ? 'is-open' : ''}`}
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
            const isActive =
              location.pathname === item.path ||
              (item.path === '/blog' && location.pathname.startsWith('/blog/'));
            return (
              <a
                key={item.path}
                href={item.path}
                className={`nav-link ${isActive ? 'is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => handleNavClick(item, e)}
              >
                {item.label}
              </a>
            );
          })}
          <a href="/location" className="btn btn-primary nav-cta" onClick={handleJoinClick}>
            Contact Us
          </a>
        </nav>
      </div>
    </header>
  );
}
