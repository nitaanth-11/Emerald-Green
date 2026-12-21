import React, { useEffect, useRef } from 'react';
import { useSmoothScroll } from '../context/SmoothScrollContext';

/**
 * Compact On-Screen Privacy Policy Tab / Panel drafted in compliance with
 * Indian Data Protection & Information Technology Laws:
 * - Digital Personal Data Protection Act, 2023 (DPDP Act, 2023)
 * - Information Technology Act, 2000 & IT (SPDI) Rules, 2011
 */
export function PrivacyPolicyModal({ isOpen, onClose }) {
  const closeRef = useRef(null);
  const { getLenis } = useSmoothScroll();

  useEffect(() => {
    if (!isOpen) return undefined;

    const lenis = getLenis();
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    closeRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [isOpen, onClose, getLenis]);

  if (!isOpen) return null;

  return (
    <div
      className="privacy-tab-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-policy-heading"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="privacy-tab-panel" data-lenis-prevent>
        <header className="privacy-tab-head">
          <div>
            <span className="privacy-tab-kicker">
              Legal &amp; Compliance • Republic of India
            </span>
            <h2 id="privacy-policy-heading" className="privacy-tab-title">
              Privacy Policy
            </h2>
            <p className="privacy-tab-meta">
              Emerald Green Environment Trust • Effective December 2026 • DPDP Act 2023 &amp; IT Act
              2000 Compliant
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="project-modal-close evidence-close-btn"
            onClick={onClose}
            aria-label="Close Privacy Policy tab"
          >
            ✕
          </button>
        </header>

        <div className="privacy-tab-body" data-lenis-prevent>
          <section className="privacy-section">
            <h3>1. Applicability &amp; Statutory Compliance (India)</h3>
            <p>
              <strong>Emerald Green Environment Trust</strong> (&ldquo;Trust&rdquo;, &ldquo;we&rdquo;,
              &ldquo;our&rdquo;), having its registered office at{' '}
              <em>
                Orchard Corporate Park, Royal Palms, Aarey Milk Colony, Goregaon East, Mumbai,
                Maharashtra 400065, India
              </em>
              , acts as the <strong>Data Fiduciary</strong> in respect of personal data collected
              through this website. This Privacy Policy is published in accordance with:
            </p>
            <ul>
              <li>
                <strong>The Digital Personal Data Protection Act, 2023 (DPDP Act, 2023)</strong>{' '}
                (Act No. 22 of 2023) and rules notified thereunder;
              </li>
              <li>
                <strong>The Information Technology Act, 2000 (IT Act, 2000)</strong> (including
                Sections 43A and 72A) read with the{' '}
                <strong>
                  Information Technology (Reasonable Security Practices and Procedures and Sensitive
                  Personal Data or Information) Rules, 2011 (SPDI Rules)
                </strong>
                ; and
              </li>
              <li>
                <strong>
                  The Information Technology (Intermediary Guidelines and Digital Media Ethics Code)
                  Rules, 2021
                </strong>
                , to the extent applicable to public civic and environmental publications.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h3>2. Personal Data We Collect</h3>
            <p>
              We follow the principle of <strong>data minimisation</strong>. You may browse all
              research publications, authorised press archives, datasets, and field photography on
              this website without submitting any personal data. We collect personal data solely when
              you voluntarily submit it through our <em>Ward Watch / Civic Action</em> form or email
              correspondence:
            </p>
            <ul>
              <li>Full Name and Email Address;</li>
              <li>Ward / Neighbourhood details and chosen civic participation role;</li>
              <li>Voluntary environmental observations or field report notes submitted by you; and</li>
              <li>
                Basic technical server logs (such as IP address, browser user-agent, and request
                timestamps) strictly for security, abuse prevention, and service reliability.
              </li>
            </ul>
            <p>
              We do <strong>not</strong> intentionally collect Sensitive Personal Data or Information
              (such as financial credentials, biometric data, or Aadhaar numbers), nor do we deploy
              third-party behavioural advertising trackers.
            </p>
          </section>

          <section className="privacy-section">
            <h3>3. Lawful Basis, Purpose &amp; Consent (Sections 4–7, DPDP Act 2023)</h3>
            <p>
              Personal data submitted by you is processed strictly on the basis of your{' '}
              <strong>free, specific, informed, unconditional, and unambiguous consent</strong>{' '}
              (Section 6) or for specified legitimate uses (Section 7), solely for:
            </p>
            <ul>
              <li>
                Coordinating citizen Ward Watch participation, public hearings, and environmental
                conservation outreach;
              </li>
              <li>
                Responding to civic reports, research enquiries, and requests for public datasets;
                and
              </li>
              <li>
                Complying with legal obligations or lawful directions issued by courts or statutory
                authorities in India.
              </li>
            </ul>
            <p>
              We <strong>never sell, rent, or commercially trade</strong> your personal data to any
              third party.
            </p>
          </section>

          <section className="privacy-section">
            <h3>4. Third-Party Services &amp; Data Processors</h3>
            <p>
              To operate this public observatory cleanly, our website interfaces with limited
              infrastructure providers under standard security obligations:
            </p>
            <ul>
              <li>
                <strong>Cloud Hosting &amp; Platform Delivery:</strong> Hosted on secure cloud
                infrastructure and engineered by{' '}
                <strong>Noblenet Software Technologies</strong>.
              </li>
              <li>
                <strong>Google Drive &amp; Google Maps:</strong> Used to sync authorised Trust
                publications, datasets, and field photographs, and to display our Mumbai office
                location map.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h3>5. Data Retention &amp; Reasonable Security Safeguards</h3>
            <p>
              In compliance with Section 8(5) and Section 8(7) of the DPDP Act, 2023 and Rule 8 of
              the SPDI Rules, 2011, we implement reasonable technical and organisational safeguards
              (HTTPS/TLS encryption in transit, restricted access controls, and minimal storage) to
              prevent unauthorised access, disclosure, or personal data breaches. Personal data is
              retained only for as long as necessary to fulfil the civic purpose for which it was
              collected or as required under applicable Indian law, and is erased promptly upon
              withdrawal of consent.
            </p>
          </section>

          <section className="privacy-section">
            <h3>6. Children&rsquo;s Personal Data (Section 9, DPDP Act 2023)</h3>
            <p>
              This website&rsquo;s submission forms are intended for individuals aged{' '}
              <strong>18 years and above</strong>. We do not knowingly process personal data of
              children under 18 years without verifiable parental or lawful guardian consent. If you
              believe a minor has submitted personal data, please contact our Grievance Officer for
              immediate erasure.
            </p>
          </section>

          <section className="privacy-section">
            <h3>7. Your Rights as a Data Principal (Sections 11–14, DPDP Act 2023)</h3>
            <p>Under Indian law, you have the right to:</p>
            <ul>
              <li>
                <strong>Right to Access Information (Section 11):</strong> Request a summary of your
                personal data processed by us and the processing activities undertaken.
              </li>
              <li>
                <strong>Right to Correction &amp; Erasure (Section 12):</strong> Request correction,
                completion, updating, or deletion of your personal data, or withdraw consent at any
                time with equal ease.
              </li>
              <li>
                <strong>Right of Grievance Redressal (Section 13):</strong> Lodge any privacy
                concern with our Grievance Officer and escalate unresolved grievances to the{' '}
                <strong>Data Protection Board of India</strong>.
              </li>
              <li>
                <strong>Right to Nominate (Section 14):</strong> Nominate another individual to
                exercise your rights in the event of death or incapacity.
              </li>
            </ul>
          </section>

          <section className="privacy-section privacy-grievance-box">
            <h3>8. Grievance Officer &amp; Data Fiduciary Contact</h3>
            <p>
              In accordance with Rule 5(9) of the IT (SPDI) Rules, 2011 and Section 13 of the DPDP
              Act, 2023, any grievance, consent withdrawal, or data access/erasure request may be
              addressed to:
            </p>
            <div className="privacy-contact-card">
              <p>
                <strong>Grievance Officer — Emerald Green Environment Trust</strong>
              </p>
              <p>
                Orchard Corporate Park, Royal Palms, Aarey Milk Colony, Goregaon East, Mumbai,
                Maharashtra 400065, India
              </p>
              <p>
                Email:{' '}
                <a href="mailto:emeraldgreen.env.trust@gmail.com">
                  emeraldgreen.env.trust@gmail.com
                </a>{' '}
                • Phone: <a href="tel:+917977015044">+91 7977015044</a>
              </p>
              <p className="privacy-sla-note">
                Grievances are acknowledged within <strong>48 hours</strong> and redressed within{' '}
                <strong>30 days</strong> of receipt.
              </p>
            </div>
          </section>

          <section className="privacy-section">
            <h3>9. Governing Law &amp; Jurisdiction</h3>
            <p>
              This Privacy Policy shall be governed by and construed in accordance with the laws of
              the <strong>Republic of India</strong>, and any dispute arising hereunder shall be
              subject to the exclusive jurisdiction of the competent courts in{' '}
              <strong>Mumbai, Maharashtra</strong>.
            </p>
          </section>
        </div>

        <footer className="privacy-tab-footer">
          <span className="privacy-tab-powered">
            Platform powered by <strong>Noblenet Software Technologies</strong>
          </span>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close Policy Tab
          </button>
        </footer>
      </aside>
    </div>
  );
}
