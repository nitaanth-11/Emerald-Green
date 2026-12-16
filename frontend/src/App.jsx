import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LeafCursor } from './components/LeafCursor';
import { SmoothScrollProvider } from './context/SmoothScrollContext';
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

function AppShell({ blogState }) {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className={`site-shell ${isHome ? 'is-home-shell' : 'is-subpage-shell'}`}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <LeafCursor />

      <div className="site-foreground">
        <Navbar />
        <div id="main-content" tabIndex={-1}>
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
        </div>
        <Footer />
      </div>
    </div>
  );
}

export default function App() {
  const blogState = useArticles();

  return (
    <SmoothScrollProvider>
      <AppShell blogState={blogState} />
    </SmoothScrollProvider>
  );
}
