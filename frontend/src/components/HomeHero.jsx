import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSmoothScroll } from '../context/SmoothScrollContext';

/**
 * Cinematic homepage hero with staggered editorial typography,
 * Lenis-synchronized background parallax, and seamless transition
 * into the overlapping About band below.
 */
export function HomeHero() {
  const heroRef = useRef(null);
  const bgRef = useRef(null);
  const { scrollTo, subscribeScroll } = useSmoothScroll();

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;

    const updateHeroParallax = ({ scroll }) => {
      const hero = heroRef.current;
      const bg = bgRef.current;
      if (!hero || !bg) return;

      const heroHeight = hero.offsetHeight || window.innerHeight || 800;
      if (scroll > heroHeight * 1.25) return;

      const progress = Math.max(0, Math.min(1, scroll / heroHeight));
      const translateY = progress * 68;
      const scale = 1.05 + progress * 0.05;
      bg.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    };

    updateHeroParallax({ scroll: window.scrollY });
    return subscribeScroll(updateHeroParallax);
  }, [subscribeScroll]);

  const handleAnchor = (selector, e) => {
    e.preventDefault();
    scrollTo(selector, { offset: -72 });
  };

  return (
    <section ref={heroRef} className="home-hero" aria-label="Emerald Green Environment Trust">
      <div className="home-hero-media" aria-hidden="true">
        <img
          ref={bgRef}
          src="/images/hero-canopy.jpg"
          alt=""
          className="home-hero-bg"
          fetchPriority="high"
          decoding="async"
        />
        <div className="home-hero-scrim" />
      </div>

      <div className="full-width-inner home-hero-inner">
        <div className="home-hero-content">
          <div className="hero-trust-masthead hero-stagger" style={{ '--stagger-idx': 0 }}>
            <img
              src="/logo.png"
              alt=""
              aria-hidden="true"
              className="hero-masthead-crest"
            />
            <span className="hero-masthead-rule" aria-hidden="true" />
            <div className="hero-masthead-text">
              <span className="hero-masthead-name">Emerald Green Environment Trust</span>
              <span className="hero-masthead-sub">
                Mumbai &bull; Civic &amp; Environmental Conservation Trust
              </span>
            </div>
          </div>

          <h1 className="home-hero-title">
            <span className="hero-line-mask">
              <span className="hero-line hero-stagger" style={{ '--stagger-idx': 1 }}>
                Defending <em>Living Ecosystems</em>
              </span>
            </span>
            <span className="hero-line-mask">
              <span className="hero-line hero-stagger" style={{ '--stagger-idx': 2 }}>
                Before Concrete Replaces
              </span>
            </span>
            <span className="hero-line-mask">
              <span className="hero-line hero-stagger" style={{ '--stagger-idx': 3 }}>
                Everything Natural.
              </span>
            </span>
          </h1>

          <p className="home-hero-desc hero-stagger" style={{ '--stagger-idx': 4 }}>
            A civic and environmental trust confronting rapid, unplanned urbanization through open
            public research, density and land-use accountability, and citizen-led ecological
            stewardship.
          </p>

          <div className="home-hero-actions hero-stagger" style={{ '--stagger-idx': 5 }}>
            <a
              href="#work"
              className="btn btn-primary btn-large"
              onClick={(e) => handleAnchor('#work', e)}
            >
              <span>Explore Our Work</span>
              <span aria-hidden="true">→</span>
            </a>
            <a
              href="#blog"
              className="btn btn-outline btn-large"
              onClick={(e) => handleAnchor('#blog', e)}
            >
              <span>Read Research Journal</span>
            </a>
            <Link to="/about" className="hero-text-cta">
              <span>About the Trust</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>

        <div className="home-hero-footer hero-stagger" style={{ '--stagger-idx': 6 }}>
          <div className="hero-pillars" aria-label="Core Focus Areas">
            <span className="hero-pillar-item">
              <span className="hero-pillar-num">01</span>
              <span>Green Buffer Defense</span>
            </span>
            <span className="hero-pillar-divider" aria-hidden="true" />
            <span className="hero-pillar-item">
              <span className="hero-pillar-num">02</span>
              <span>Open Density Research</span>
            </span>
            <span className="hero-pillar-divider" aria-hidden="true" />
            <span className="hero-pillar-item">
              <span className="hero-pillar-num">03</span>
              <span>Civic Accountability</span>
            </span>
          </div>

          <a
            href="#about"
            className="hero-scroll-cue"
            onClick={(e) => handleAnchor('#about', e)}
            aria-label="Scroll to About Us section"
          >
            <span className="hero-scroll-label">Scroll to explore</span>
            <span className="hero-scroll-track" aria-hidden="true">
              <span className="hero-scroll-indicator" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
