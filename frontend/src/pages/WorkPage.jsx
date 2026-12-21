import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { WORK_PROJECTS } from '../data/projects';
import { ProjectModal } from '../components/ProjectModal';
import { RevealBlock } from '../components/RevealBlock';
import { WorkSection } from '../components/Sections';
import { WorkGallery } from '../components/WorkGallery';
import { useSmoothScroll } from '../context/SmoothScrollContext';

export function WorkPage({ workPhotosState }) {
  const [selectedProject, setSelectedProject] = useState(null);
  const { scrollTo } = useSmoothScroll();

  const jumpToWardWatch = () => {
    scrollTo('#join-action', { offset: -88 });
  };

  return (
    <main className="page-main content-page content-page--work">
      {/* Subpage Top Navigation Bar */}
      <div className="subpage-bar">
        <div className="full-width-inner subpage-bar-inner">
          <Link to="/" className="btn btn-outline btn-back">
            ← Back to Home
          </Link>
          <span className="subpage-crumb">Emerald Green Environment Trust / Our Work</span>
        </div>
      </div>

      {/* Editorial Opening Header */}
      <section className="page-hero-editorial">
        <div className="full-width-inner">
          <RevealBlock>
            <span className="eyebrow">Our Work &amp; Interventions</span>
          </RevealBlock>
          <RevealBlock delay={70}>
            <h1 className="page-hero-title">
              Countering Urban Sprawl <em>on the Ground</em>
            </h1>
          </RevealBlock>
          <RevealBlock delay={140}>
            <p className="page-hero-lead">
              Explore live field photography synced directly from our Google Drive archive, inspect
              each environmental intervention below, or join the Ward Watch civic network.
            </p>
          </RevealBlock>
        </div>
      </section>

      {/* Live Google Drive Field Photography Gallery */}
      <div className="content-band content-band--primary work-gallery-band">
        <WorkGallery workPhotosState={workPhotosState} />
      </div>

      {/* Interactive Project Cards Grid */}
      <section
        className="content-band content-band--elevated work-cards-band"
        aria-label="Interactive Project Directory"
      >
        <div className="full-width-inner">
          <RevealBlock>
            <div className="blog-grid-header">
              <span className="eyebrow">Core Focus Areas</span>
              <h2 className="section-title">Active Interventions &amp; Audits</h2>
            </div>
          </RevealBlock>

          <div className="work-interactive-grid">
            {WORK_PROJECTS.map((project, idx) => (
              <RevealBlock key={project.id} delay={idx * 55}>
                <button
                  type="button"
                  className="project-card"
                  onClick={() => setSelectedProject(project)}
                  aria-label={`Inspect project: ${project.title}`}
                >
                  <div className="project-card-media">
                    <img
                      src={project.image}
                      alt={project.imageAlt}
                      className="project-card-img"
                      loading={idx < 2 ? 'eager' : 'lazy'}
                      decoding="async"
                    />
                    <div className="project-card-scrim" aria-hidden="true" />
                    <div className="project-card-top">
                      <span className="project-card-code">{project.code}</span>
                      <span className="project-card-tag">{project.tag}</span>
                    </div>
                  </div>

                  <div className="project-card-body">
                    <span className="project-card-location">{project.location}</span>
                    <h2 className="project-card-title">{project.title}</h2>
                    <p className="project-card-desc">{project.desc}</p>

                    <div className="project-card-footer">
                      <div className="project-card-stats">
                        <span>{project.stat1}</span>
                        <span className="project-stat-dot" aria-hidden="true">
                          •
                        </span>
                        <span>{project.stat2}</span>
                      </div>
                      <span className="project-card-arrow" aria-hidden="true">
                        <span>Inspect</span>
                        <span className="arrow-glyph">→</span>
                      </span>
                    </div>
                  </div>
                </button>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* Preserved WorkSection: Horizontal Storytelling + Ward Watch Civic Action Form */}
      <div className="content-band content-band--primary">
        <WorkSection isStandalone workPhotosState={workPhotosState} />
      </div>

      {/* Immersive Project Popup Modal */}
      <ProjectModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onJumpToAction={jumpToWardWatch}
      />
    </main>
  );
}
