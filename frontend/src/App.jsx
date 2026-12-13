import React, { useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  BlogPage,
  ArticleDetailPage,
  MissionVisionPage,
  WorkPage,
  LocationPage,
} from './pages/SubPages';
import { useArticles } from './hooks/useArticles';

export default function App() {
  const blogState = useArticles();

  useEffect(() => {
    let rafId = null;
    const updateScrollAtmosphere = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      document.documentElement.style.setProperty('--scroll-depth', ratio.toFixed(3));
    };

    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScrollAtmosphere);
    };

    updateScrollAtmosphere();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div className="site-shell">
      {/* Full-viewport uncompacted forest canopy background image */}
      <div className="forest-bg-layer" aria-hidden="true" />
      {/* Scroll-driven atmosphere transition: sunlit green canopy -> crisp slate-emerald journal contrast */}
      <div className="forest-atmosphere-overlay" aria-hidden="true" />

      <div className="site-foreground">
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage blogState={blogState} />} />
          <Route path="/about" element={<AboutPage blogState={blogState} />} />
          <Route path="/blog" element={<BlogPage blogState={blogState} />} />
          <Route path="/blog/:id" element={<ArticleDetailPage blogState={blogState} />} />
          <Route path="/mission-vision" element={<MissionVisionPage />} />
          <Route path="/work" element={<WorkPage />} />
          <Route path="/location" element={<LocationPage />} />
          <Route path="*" element={<HomePage blogState={blogState} />} />
        </Routes>
        <Footer />
      </div>
    </div>
  );
}
