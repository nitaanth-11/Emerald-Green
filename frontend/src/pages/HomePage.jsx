import React from 'react';
import {
  AboutSection,
  BlogSection,
  MissionVisionSection,
  WorkSection,
  LocationSection,
} from '../components/Sections';
import { SectionBifurcation } from '../components/SectionBifurcation';

export function HomePage({ blogState }) {
  const { featuredArticle, articles, pdfs, sheets, syncing, refreshArticles } = blogState;

  return (
    <main className="page-main">
      <AboutSection featuredArticle={featuredArticle} />

      <SectionBifurcation index="02" label="Blog & Public Research" />

      <BlogSection
        featuredArticle={featuredArticle}
        articles={articles}
        pdfs={pdfs}
        sheets={sheets}
        syncing={syncing}
        onRefresh={refreshArticles}
      />

      <SectionBifurcation index="03" label="Mission & Vision" />

      <MissionVisionSection />

      <SectionBifurcation index="04" label="Our Work" />

      <WorkSection />

      <SectionBifurcation index="05" label="Trust Location" />

      <LocationSection />
    </main>
  );
}
