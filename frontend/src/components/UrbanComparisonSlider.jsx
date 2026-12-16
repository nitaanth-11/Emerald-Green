import React, { useState } from 'react';

/**
 * Interactive Forest-to-Urbanisation visual comparison slider.
 * - Starts showing the lush green forest corridor.
 * - Dragging left-to-right progressively clips in the matching urbanised concrete landscape.
 * - Dragging right-to-left restores the forest landscape.
 * - Supports mouse, touch, and keyboard navigation (Arrow keys / Home / End).
 */
export function UrbanComparisonSlider() {
  const [split, setSplit] = useState(18);

  return (
    <div className="comparison-wrapper glass-panel">
      <div className="comparison-header">
        <div>
          <span className="eyebrow comparison-eyebrow">What Is At Stake</span>
          <h3 className="comparison-title">Living Forest Corridor vs. Unchecked Concretization</h3>
        </div>
        <span className="comparison-hint">
          Drag left to right to see urbanisation replace forest cover
        </span>
      </div>

      <div className="comparison-stage">
        {/* Base Layer: Intact Lush Forest Corridor (visible initially, restored when dragging left) */}
        <div className="comparison-layer layer-forest">
          <img
            src="/images/compare-forest.jpg"
            alt="Illustrative lush green forest corridor with mature trees and natural canopy"
            className="comparison-img comparison-img--forest"
            loading="lazy"
            decoding="async"
          />
          <div className="layer-hud hud-right">
            <span className="hud-badge badge-green">Intact Green Buffer</span>
            <p className="hud-stat">Natural Cooling &amp; Permeable Soil</p>
            <p className="hud-desc">
              Continuous native tree canopy along Aarey and Goregaon East buffers particulate dust,
              recharges groundwater, and keeps surrounding wards breathable.
            </p>
          </div>
        </div>

        {/* Clipped Top Layer: Urbanised / Concretised Landscape (progressively revealed left-to-right) */}
        <div
          className="comparison-layer layer-urban"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <img
            src="/images/compare-urban.jpg"
            alt="Illustrative dense concrete urban sprawl with towers and paved roadways"
            className="comparison-img comparison-img--urban"
            loading="lazy"
            decoding="async"
          />
          <div className="layer-hud hud-left">
            <span className="hud-badge badge-concrete">Unchecked Sprawl</span>
            <p className="hud-stat">+3.5°C to +4.5°C Heat Spike</p>
            <p className="hud-desc">
              Impervious concrete traps afternoon heat, accelerates monsoon flooding, and squeezes
              per-capita green space well below the WHO 9 m² benchmark.
            </p>
          </div>
        </div>

        {/* Vertical Split Boundary & Handle */}
        <div className="comparison-divider" style={{ left: `${split}%` }} aria-hidden="true">
          <div className="divider-knob">‹ ›</div>
        </div>

        <input
          type="range"
          min="0"
          max="100"
          step="1"
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          className="comparison-range"
          aria-label="Slide left to right to compare intact forest corridor against unchecked concrete urbanisation"
          aria-valuetext={`${split}% urbanised concrete landscape, ${100 - split}% lush forest corridor`}
        />
      </div>

      <p className="comparison-footnote">
        Illustrative visual comparison — use mouse drag, touch swipe, or left/right arrow keys to
        adjust the transition.
      </p>
    </div>
  );
}
