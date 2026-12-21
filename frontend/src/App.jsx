import React, { useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { LeafCursor } from './components/LeafCursor';
import { InUiSourceViewer } from './components/InUiSourceViewer';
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
import { useWorkPhotos } from './hooks/useWorkPhotos';
import { useArticleEngagement } from './hooks/useArticleEngagement';

function AppShell({ blogState, workPhotosState, engagement }) {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [activeSource, setActiveSource] = useState(null);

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
            <Route
              path="/"
              element={
                <HomePage
                  blogState={blogState}
                  workPhotosState={workPhotosState}
                  engagement={engagement}
                  onOpenSource={setActiveSource}
                />
              }
            />
            <Route path="/about" element={<AboutPage blogState={blogState} />} />
            <Route
              path="/blog"
              element={
                <BlogPage
                  blogState={blogState}
                  engagement={engagement}
                  onOpenSource={setActiveSource}
                />
              }
            />
            <Route
              path="/blog/:id"
              element={
                <ArticleDetailPage
                  blogState={blogState}
                  engagement={engagement}
                  onOpenSource={setActiveSource}
                />
              }
            />
            <Route path="/mission-vision" element={<MissionVisionPage />} />
            <Route
              path="/work"
              element={<WorkPage workPhotosState={workPhotosState} />}
            />
            <Route path="/location" element={<LocationPage />} />
            <Route
              path="*"
              element={
                <HomePage
                  blogState={blogState}
                  workPhotosState={workPhotosState}
                  engagement={engagement}
                  onOpenSource={setActiveSource}
                />
              }
            />
          </Routes>
        </div>
        <Footer />
      </div>

      {/* Global Zero-Redirect In-UI Source, PDF, Sheet & Publication Viewer */}
      <InUiSourceViewer source={activeSource} onClose={() => setActiveSource(null)} />
    </div>
  );
}

export default function App() {
  const blogState = useArticles();
  const workPhotosState = useWorkPhotos();
  const engagement = useArticleEngagement();

  return (
    <SmoothScrollProvider>
      <AppShell
        blogState={blogState}
        workPhotosState={workPhotosState}
        engagement={engagement}
      />
    </SmoothScrollProvider>
  );
}
