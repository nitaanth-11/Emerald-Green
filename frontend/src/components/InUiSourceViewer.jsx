import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSmoothScroll } from '../context/SmoothScrollContext';

/**
 * Inline interactive PDF reader powered by PyMuPDF page rendering (/api/source/pdf-page)
 * with an optional Native PDF iframe toggle (/api/source/view).
 * Guarantees 100% zero-redirect PDF reading right inside any page or modal on desktop & mobile.
 */
export function InlinePdfReader({
  fileId,
  title,
  fileName,
  publisher,
  publishedDate,
  initialPageCount = null,
  downloadUrl,
  onExpand,
  compact = false,
}) {
  const [pdfInfo, setPdfInfo] = useState(
    initialPageCount ? { page_count: initialPageCount, name: fileName || title } : null
  );
  const [loading, setLoading] = useState(!initialPageCount);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [viewMode, setViewMode] = useState('pages'); // 'pages' | 'native'
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    if (!fileId) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    setPage(1);

    fetch(`/api/source/pdf-info/${encodeURIComponent(fileId)}`)
      .then((res) => {
        if (!res.ok) throw new Error('Could not load PDF document metadata');
        return res.json();
      })
      .then((json) => {
        if (active) {
          setPdfInfo(json);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load PDF preview');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fileId]);

  const pageCount = pdfInfo?.page_count || initialPageCount || 1;
  const pageImageSrc = `/api/source/pdf-page/${encodeURIComponent(fileId)}/${page}?scale=${
    zoom >= 140 ? 2.1 : 1.65
  }`;
  const nativePdfSrc = `/api/source/view/${encodeURIComponent(fileId)}?as_pdf=1#toolbar=1&view=FitH`;

  useEffect(() => {
    setImgLoaded(false);
  }, [pageImageSrc]);

  return (
    <div className={`inui-pdf-reader ${compact ? 'is-compact' : ''}`}>
      <div className="inui-pdf-toolbar">
        <div className="inui-pdf-toolbar-left">
          <span className="inui-pdf-badge">PDF • On-Page Reader</span>
          <div className="inui-pdf-meta-inline">
            <strong className="inui-pdf-title">{title || pdfInfo?.name || 'PDF Publication'}</strong>
            {(publisher || publishedDate) && (
              <span className="inui-pdf-sub">
                {[publisher, publishedDate].filter(Boolean).join(' • ')}
              </span>
            )}
          </div>
        </div>

        <div className="inui-pdf-controls">
          <div className="inui-mode-switch" role="group" aria-label="PDF Display Mode">
            <button
              type="button"
              className={`inui-mode-btn ${viewMode === 'pages' ? 'is-active' : ''}`}
              onClick={() => setViewMode('pages')}
            >
              Page View
            </button>
            <button
              type="button"
              className={`inui-mode-btn ${viewMode === 'native' ? 'is-active' : ''}`}
              onClick={() => setViewMode('native')}
            >
              PDF Frame
            </button>
          </div>

          {viewMode === 'pages' && (
            <>
              <div className="inui-page-nav" aria-label="Page Navigation">
                <button
                  type="button"
                  className="inui-icon-btn"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous PDF page"
                >
                  ←
                </button>
                <span className="inui-page-indicator">
                  Page <strong>{page}</strong> / {pageCount}
                </span>
                <button
                  type="button"
                  className="inui-icon-btn"
                  disabled={page >= pageCount}
                  onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  aria-label="Next PDF page"
                >
                  →
                </button>
              </div>

              <div className="inui-zoom-group" aria-label="Zoom Controls">
                <button
                  type="button"
                  className="inui-icon-btn"
                  disabled={zoom <= 75}
                  onClick={() => setZoom((z) => Math.max(75, z - 25))}
                  aria-label="Zoom out"
                >
                  −
                </button>
                <span className="inui-zoom-val">{zoom}%</span>
                <button
                  type="button"
                  className="inui-icon-btn"
                  disabled={zoom >= 175}
                  onClick={() => setZoom((z) => Math.min(175, z + 25))}
                  aria-label="Zoom in"
                >
                  +
                </button>
              </div>
            </>
          )}

          {onExpand && (
            <button type="button" className="btn btn-cite inui-expand-btn" onClick={onExpand}>
              Expand Reader ⤢
            </button>
          )}
          {downloadUrl && downloadUrl.startsWith('/api/') && (
            <a href={downloadUrl} download className="btn btn-cite">
              Download PDF
            </a>
          )}
        </div>
      </div>

      {loading && !pdfInfo ? (
        <div className="inui-viewer-state">Loading PDF pages directly on this page…</div>
      ) : error ? (
        <div className="inui-viewer-state is-error">
          <p>{error}</p>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setViewMode('native')}
            style={{ marginTop: '0.75rem' }}
          >
            Try Native Embedded PDF
          </button>
        </div>
      ) : viewMode === 'native' ? (
        <div className="inui-native-frame-wrap">
          <iframe
            title={`PDF Viewer — ${title || fileName || fileId}`}
            src={nativePdfSrc}
            className="inui-native-frame"
          />
        </div>
      ) : (
        <>
          <div className="inui-pdf-stage" data-lenis-prevent>
            <div className="inui-pdf-canvas-wrap" style={{ width: `${zoom}%` }}>
              {!imgLoaded && (
                <div className="inui-page-loading-pill">Rendering page {page}…</div>
              )}
              <img
                src={pageImageSrc}
                alt={`${title || 'PDF'} — Page ${page} of ${pageCount}`}
                className={`inui-pdf-page-img ${imgLoaded ? 'is-loaded' : ''}`}
                onLoad={() => setImgLoaded(true)}
                decoding="async"
              />
            </div>
          </div>

          {pageCount > 1 && (
            <div className="inui-pdf-thumbs" role="tablist" aria-label="PDF Page Thumbnails">
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((pNum) => (
                <button
                  key={pNum}
                  type="button"
                  role="tab"
                  aria-selected={page === pNum}
                  className={`inui-pdf-thumb ${page === pNum ? 'is-active' : ''}`}
                  onClick={() => setPage(pNum)}
                >
                  <img
                    src={`/api/source/pdf-page/${encodeURIComponent(fileId)}/${pNum}?scale=0.55`}
                    alt={`Thumbnail page ${pNum}`}
                    loading="lazy"
                    decoding="async"
                  />
                  <span>Page {pNum}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Interactive Searchable & Sortable Spreadsheet Viewer inside the UI (zero redirect).
 */
function InUiSheetViewer({ fileId, source }) {
  const [sheetData, setSheetData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [sortCol, setSortCol] = useState(-1);
  const [sortAsc, setSortAsc] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/source/sheet/${encodeURIComponent(fileId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active) {
          setSheetData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fileId]);

  const headers = useMemo(() => {
    if (sheetData?.headers) return sheetData.headers;
    if (Array.isArray(source?.preview_rows) && source.preview_rows.length > 0) {
      return source.preview_rows[0];
    }
    return [];
  }, [sheetData, source]);

  const allRows = useMemo(() => {
    if (sheetData?.rows) return sheetData.rows;
    if (Array.isArray(source?.preview_rows) && source.preview_rows.length > 1) {
      return source.preview_rows.slice(1);
    }
    return [];
  }, [sheetData, source]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = q
      ? allRows.filter((row) => row.some((cell) => String(cell).toLowerCase().includes(q)))
      : allRows;

    if (sortCol >= 0) {
      list = [...list].sort((a, b) => {
        const av = String(a[sortCol] ?? '').replace(/,/g, '');
        const bv = String(b[sortCol] ?? '').replace(/,/g, '');
        const an = Number(av);
        const bn = Number(bv);
        if (!Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== '') {
          return sortAsc ? an - bn : bn - an;
        }
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      });
    }
    return list;
  }, [allRows, query, sortCol, sortAsc]);

  const handleSort = (idx) => {
    if (sortCol === idx) {
      setSortAsc((prev) => !prev);
    } else {
      setSortCol(idx);
      setSortAsc(true);
    }
  };

  if (loading && headers.length === 0) {
    return <div className="inui-viewer-state">Loading full dataset directly on this page…</div>;
  }

  return (
    <div className="inui-sheet-viewer">
      <div className="inui-sheet-controls">
        <input
          type="search"
          className="inui-sheet-search"
          placeholder="Filter records (e.g. Aarey, Goregaon, Zone XII, Bandra)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Filter spreadsheet rows"
        />
        <span className="inui-sheet-count">
          Showing <strong>{filteredRows.length}</strong> of {allRows.length} records
        </span>
      </div>

      <div className="sheet-table-scroll inui-sheet-table-wrap" data-lenis-prevent>
        <table className="sheet-table">
          <thead>
            <tr>
              {headers.map((col, idx) => (
                <th key={idx}>
                  <button
                    type="button"
                    className="inui-sort-header"
                    onClick={() => handleSort(idx)}
                  >
                    <span>{col || `Col ${idx + 1}`}</span>
                    <span className="inui-sort-indicator" aria-hidden="true">
                      {sortCol === idx ? (sortAsc ? '↑' : '↓') : '↕'}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((row, rIdx) => (
              <tr key={rIdx}>
                {headers.map((_, cIdx) => (
                  <td key={cIdx}>{row[cIdx] ?? ''}</td>
                ))}
              </tr>
            ))}
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan={Math.max(1, headers.length)} style={{ textAlign: 'center', padding: '1.5rem' }}>
                  No matching rows found for “{query}”.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * In-UI Source Document Viewer (renders Google Doc / Markdown / TXT primary source inline).
 */
function InUiDocumentViewer({ fileId, source }) {
  const [docData, setDocData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/source/document/${encodeURIComponent(fileId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active) {
          setDocData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fileId]);

  if (loading) {
    return <div className="inui-viewer-state">Loading source publication directly on this page…</div>;
  }

  if (!docData) {
    return (
      <div className="inui-viewer-state">
        <p>{source?.description || 'Primary publication record from Google Drive.'}</p>
      </div>
    );
  }

  return (
    <div className="inui-doc-reader" data-lenis-prevent>
      <div className="inui-doc-paper">
        <div className="inui-doc-paper-meta">
          <span>Source File: {docData.file_name}</span>
          {docData.published_date && <span>• {docData.published_date}</span>}
          {docData.author && <span>• {docData.author}</span>}
        </div>
        <h3 className="inui-doc-paper-title">{docData.title}</h3>
        {(docData.blocks || []).map((block, idx) => {
          if (block.type === 'heading') {
            return (
              <h4 key={idx} className="inui-doc-paper-h">
                {block.text}
              </h4>
            );
          }
          if (block.type === 'ul') {
            return (
              <ul key={idx} className="inui-doc-paper-list">
                {block.items.map((item, i) => (
                  <li key={i}>{item.replace(/\*\*/g, '')}</li>
                ))}
              </ul>
            );
          }
          if (block.type === 'ol') {
            return (
              <ol key={idx} className="inui-doc-paper-list">
                {block.items.map((item, i) => (
                  <li key={i}>{item.replace(/\*\*/g, '')}</li>
                ))}
              </ol>
            );
          }
          if (block.type === 'quote') {
            return (
              <blockquote key={idx} className="inui-doc-paper-quote">
                {block.text}
              </blockquote>
            );
          }
          if (block.type === 'paragraph') {
            return (
              <p key={idx} className="inui-doc-paper-p">
                {block.text.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '$1 ($2)').replace(/\*\*/g, '')}
              </p>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}

/**
 * Full Zero-Redirect In-UI Source & Publication Viewer Modal.
 * Opens PDFs, Google Sheets, Source Documents, Images, and Citations directly on the UI page!
 */
export function InUiSourceViewer({ source, onClose }) {
  const closeRef = useRef(null);
  const { getLenis } = useSmoothScroll();
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!source) return undefined;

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
  }, [source, onClose, getLenis]);

  if (!source) return null;

  const kind = source.kind || 'pdf';
  const fileId = source.file_id || source.id;
  const isPdfLike = kind === 'pdf' || kind === 'slides' || source.mime_type === 'application/pdf';
  const isSheet = kind === 'sheet';
  const isImage = kind === 'image' || (source.mime_type || '').startsWith('image/');
  const isCitation = kind === 'citation';
  const isDocument = kind === 'document' || (!isPdfLike && !isSheet && !isImage && !isCitation);

  const handleCopyRef = () => {
    const text = source.external_url || source.view_url || source.name;
    if (navigator.clipboard && text) {
      navigator.clipboard.writeText(text).then(() => {
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2200);
      });
    }
  };

  return (
    <div
      className="inui-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inui-source-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="inui-modal-shell" data-lenis-prevent>
        <header className="inui-modal-head">
          <div className="inui-modal-title-group">
            <div className="inui-modal-kicker-row">
              <span className="pill-tag">
                {isPdfLike
                  ? 'On-Page PDF Viewer'
                  : isSheet
                  ? 'On-Page Dataset Viewer'
                  : isImage
                  ? 'On-Page Visual Source'
                  : isCitation
                  ? 'Referenced Publication Source'
                  : 'Primary Publication Source'}
              </span>
              {source.publisher && <span className="inui-modal-publisher">{source.publisher}</span>}
              {source.published_date && (
                <span className="inui-modal-date">• {source.published_date}</span>
              )}
            </div>
            <h2 id="inui-source-modal-title" className="inui-modal-title">
              {source.name || source.title}
            </h2>
            {source.file_name && (
              <span className="inui-modal-filename">Source file: {source.file_name}</span>
            )}
          </div>

          <div className="inui-modal-head-actions">
            {source.download_url && source.download_url.startsWith('/api/') && (
              <a href={source.download_url} download className="btn btn-outline inui-head-btn">
                Download Copy
              </a>
            )}
            <button
              ref={closeRef}
              type="button"
              className="project-modal-close evidence-close-btn"
              onClick={onClose}
              aria-label="Close source viewer"
            >
              ✕
            </button>
          </div>
        </header>

        <div className="inui-modal-body">
          {isPdfLike && (
            <InlinePdfReader
              fileId={fileId}
              title={source.name || source.title}
              fileName={source.file_name}
              publisher={source.publisher}
              publishedDate={source.published_date}
              initialPageCount={source.page_count}
              downloadUrl={source.download_url}
            />
          )}

          {isSheet && <InUiSheetViewer fileId={fileId} source={source} />}

          {isImage && (
            <div className="inui-image-viewer">
              <img
                src={source.view_url || `/api/media/${encodeURIComponent(fileId)}`}
                alt={source.name || 'Visual source'}
                className="inui-image-full"
              />
              {source.description && <p className="inui-image-caption">{source.description}</p>}
            </div>
          )}

          {isDocument && <InUiDocumentViewer fileId={fileId} source={source} />}

          {isCitation && (
            <div className="inui-citation-card">
              <span className="eyebrow">Cited Official Reference</span>
              <h3 className="inui-citation-title">{source.name}</h3>
              {source.description && <p className="inui-citation-desc">{source.description}</p>}
              <div className="inui-citation-meta">
                <div>
                  <span className="pub-meta-label">Reference URL</span>
                  <code className="inui-citation-url">{source.external_url || source.view_url}</code>
                </div>
                {source.published_date && (
                  <div>
                    <span className="pub-meta-label">Cited In Publication Date</span>
                    <span className="pub-meta-value">{source.published_date}</span>
                  </div>
                )}
              </div>
              <div className="inui-citation-actions">
                <button type="button" className="btn btn-primary" onClick={handleCopyRef}>
                  {copiedUrl ? 'Reference URL Copied ✓' : 'Copy Official Reference URL'}
                </button>
                {source.external_url && (
                  <a
                    href={source.external_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline"
                  >
                    Visit Official Portal ↗
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
