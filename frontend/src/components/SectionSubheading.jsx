import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Extreme-left anchored animated section subheading with a dedicated button
 * guiding users to the chosen section's standalone page.
 */
export function SectionSubheading({
  eyebrow,
  title,
  subtitle,
  pagePath,
  buttonLabel,
  isStandalone = false,
  inView = true,
  animation = null,
}) {
  return (
    <div className={`extreme-left-header ${inView ? 'is-revealed' : ''}`}>
      <div className="subheading-left-col">
        <div className="subheading-top-row">
          <span className="eyebrow">{eyebrow}</span>
          {!isStandalone && pagePath && (
            <Link to={pagePath} className="btn btn-subheading">
              <span>{buttonLabel || `Open ${eyebrow} Page`}</span>
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
        <h2 className="section-title animated-heading">{title}</h2>
        {subtitle && <p className="section-subtitle">{subtitle}</p>}
      </div>

      {animation && <div className="subheading-anim-col">{animation}</div>}
    </div>
  );
}
