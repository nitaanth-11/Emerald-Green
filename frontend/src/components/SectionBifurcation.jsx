import React from 'react';

export function SectionBifurcation({ index, label }) {
  return (
    <div className="section-bifurcation" role="separator" aria-label={label}>
      <div className="bifurcation-line" />
      <div className="bifurcation-tag">
        <span className="bifurcation-index">{index}</span>
        <span className="bifurcation-sep">/</span>
        <span className="bifurcation-label">{label}</span>
      </div>
      <div className="bifurcation-line" />
    </div>
  );
}
