import React, { useState } from 'react';

/**
 * Interactive Green Corridor vs. Unchecked Concretization visual comparison band.
 * Uses the full-bleed forest road photography on the living side and a desaturated
 * concrete-slate urban-pressure treatment on the encroached side (zero cartoons).
 */
export function UrbanComparisonSlider() {
  const [split, setSplit] = useState(52);

  return (
    <div className="comparison-wrapper glass-panel">
      <div className="comparison-header">
        <div>
          <span className="eyebrow comparison-eyebrow">What Is At Stake</span>
          <h3 className="comparison-title">Living Forest Corridor vs. Unchecked Concretization</h3>
        </div>
        <span className="comparison-hint">Drag slider to compare ecological impact</span>
      </div>

      <div className="comparison-stage">
        {/* Base Layer: Unchecked Urbanization / Concrete-Slate State (Right side) */}
        <div className="comparison-layer layer-concrete">
          <div className="layer-photo photo-concrete" />
          <div className="layer-hud hud-right">
            <span className="hud-badge badge-concrete">Unchecked Sprawl</span>
            <p className="hud-stat">+3.5°C to +4.5°C Heat Spike</p>
            <p className="hud-desc">
              Impervious concrete traps afternoon heat, accelerates monsoon flooding, and squeezes
              per-capita green space well below the WHO 9 m² benchmark.
            </p>
          </div>
        </div>

        {/* Clipped Top Layer: Intact Living Green Corridor (Left side) */}
        <div
          className="comparison-layer layer-green"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <div className="layer-photo photo-green" />
          <div className="layer-hud hud-left">
            <span className="hud-badge badge-green">Intact Green Buffer</span>
            <p className="hud-stat">Natural Cooling &amp; Permeable Soil</p>
            <p className="hud-desc">
              Continuous native tree canopy along Aarey and Goregaon East buffers particulate dust,
              recharges groundwater, and keeps surrounding wards breathable.
            </p>
          </div>
        </div>

        {/* Vertical Split Handle */}
        <div className="comparison-divider" style={{ left: `${split}%` }} aria-hidden="true">
          <div className="divider-knob">‹ ›</div>
        </div>

        <input
          type="range"
          min="12"
          max="88"
          value={split}
          onChange={(e) => setSplit(Number(e.target.value))}
          className="comparison-range"
          aria-label="Compare intact green buffer with unchecked urbanization"
        />
      </div>
    </div>
  );
}
