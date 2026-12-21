import React, { useMemo } from 'react';
import { EcologyLensNote, GlossaryRichText } from './JournalFeatures';
import { InlinePdfReader } from './InUiSourceViewer';
import { parseArticleBlocks } from '../utils/articleUtils';

/**
 * Renders inline Markdown formatting (**bold**, *italic*, and [label](url) citations)
 * seamlessly combined with the Interactive Ecological Glossary highlighter.
 * Clicking any inline source link opens its Citation Source panel right on the UI page!
 */
function RichInlineContent({
  text,
  glossary,
  claimedTerms,
  activeTermId,
  onOpenTerm,
  onScheduleHover,
  onCancelHover,
  onOpenSource,
  articleTitle,
  publishedDate,
}) {
  if (!text) return null;

  // Tokenize inline markdown: links [label](url), bold **text**, italic *text*
  const tokenRegex = /(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts = String(text).split(tokenRegex);

  return parts.map((part, idx) => {
    if (!part) return null;

    // Inline Markdown link -> opens Source Citation panel on the UI page (no abrupt redirect!)
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const url = linkMatch[2];
      let host = url;
      try {
        host = new URL(url).hostname.replace(/^www\./, '');
      } catch {
        host = url;
      }
      return (
        <button
          key={`lnk-${idx}`}
          type="button"
          className="drive-inline-source-link"
          title={`Inspect source: ${label} (${host})`}
          onClick={() => {
            if (onOpenSource) {
              onOpenSource({
                id: `inline-ref-${idx}-${host}`,
                name: label,
                file_name: host,
                kind: 'citation',
                publisher: label,
                published_date: publishedDate || '',
                view_url: url,
                external_url: url,
                description: `Referenced directly inside "${articleTitle || 'this article'}" (${host}).`,
              });
            }
          }}
        >
          <span>{label}</span>
          <span className="drive-inline-source-badge" aria-hidden="true">
            source
          </span>
        </button>
      );
    }

    // Bold segment
    const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
    if (boldMatch) {
      return (
        <strong key={`b-${idx}`} className="drive-blog-strong">
          {boldMatch[1]}
        </strong>
      );
    }

    // Italic segment
    const italicMatch = part.match(/^\*([^*]+)\*$/);
    if (italicMatch) {
      return <em key={`em-${idx}`}>{italicMatch[1]}</em>;
    }

    // Plain text segment -> pass through GlossaryRichText if glossary handlers are supplied
    if (glossary && claimedTerms && onOpenTerm) {
      return (
        <GlossaryRichText
          key={`txt-${idx}`}
          text={part}
          glossary={glossary}
          claimedTerms={claimedTerms}
          activeTermId={activeTermId}
          onOpenTerm={onOpenTerm}
          onScheduleHover={onScheduleHover}
          onCancelHover={onCancelHover}
        />
      );
    }

    return <React.Fragment key={`txt-${idx}`}>{part}</React.Fragment>;
  });
}

/**
 * Clickable "Source of Publication" Strip displayed on article cards & article pages.
 * Clicking ANY source opens it directly ON the UI page (PDF reader, Sheet table, Doc viewer, or Citation card).
 */
export function PublicationSourceBar({ article, onOpenSource, compact = false }) {
  if (!article) return null;

  const sources = Array.isArray(article.publication_sources) && article.publication_sources.length > 0
    ? article.publication_sources
    : article.publication_source
    ? [article.publication_source]
    : [];

  if (sources.length === 0) return null;

  const primary = article.publication_source || sources[0];

  if (compact) {
    return (
      <div className="pub-source-compact-row">
        <button
          type="button"
          className="pub-source-pill is-primary"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpenSource?.(primary);
          }}
        >
          <span className="pub-source-pill-dot" aria-hidden="true" />
          <span>
            Source: {primary.publisher || primary.name} ({primary.kind === 'pdf' ? 'PDF' : primary.kind === 'sheet' ? 'Sheet' : 'Document'})
          </span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    );
  }

  return (
    <div className="pub-source-bar" aria-label="Source of Publication">
      <div className="pub-source-bar-head">
        <div>
          <span className="pub-source-kicker">Source of Publication • Opens on Page</span>
          <div className="pub-source-primary-line">
            <strong>{primary.publisher || article.author || 'Emerald Green Environment Trust'}</strong>
            {primary.file_name && <span className="pub-source-file">({primary.file_name})</span>}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary pub-source-open-btn"
          onClick={() => onOpenSource?.(primary)}
        >
          <span>Open Primary Source Here</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>

      {sources.length > 0 && (
        <div className="sources-chip-row pub-source-chips">
          {sources.map((src) => {
            const labelKind =
              src.kind === 'pdf'
                ? 'PDF'
                : src.kind === 'sheet'
                ? `Dataset (${src.total_rows || 'Live'} rows)`
                : src.kind === 'citation'
                ? 'Official Citation'
                : src.kind === 'slides'
                ? 'Slide Deck'
                : src.kind === 'image'
                ? 'Visual Source'
                : 'Primary Doc';
            return (
              <button
                key={src.id}
                type="button"
                className={`source-chip inui-source-chip ${
                  src.kind === 'sheet'
                    ? 'chip-slate'
                    : src.kind === 'citation'
                    ? 'chip-citation'
                    : ''
                }`}
                onClick={() => onOpenSource?.(src)}
              >
                <span>
                  {labelKind} • {src.name}
                </span>
                <span aria-hidden="true">◉</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Universal Drive-to-Blog Renderer Component.
 * Automatically renders ANY content type pushed to Google Drive (Google Docs, PDFs, Scanned Press Clippings,
 * Markdown, DOCX, Google Slides, Images, and Data Tables) into a structured editorial blog post!
 */
export function DriveBlogRenderer({
  article,
  glossary,
  claimedTerms,
  activeTermId,
  onOpenTerm,
  onScheduleHover,
  onCancelHover,
  ecologyLenses,
  onOpenSource,
  compact = false,
}) {
  const blocks = useMemo(() => {
    if (!article) return [];
    if (Array.isArray(article.blocks) && article.blocks.length > 0) {
      return article.blocks;
    }
    const rawParas =
      Array.isArray(article.paragraphs) && article.paragraphs.length > 0
        ? article.paragraphs
        : article.summary
        ? [article.summary]
        : [];
    return parseArticleBlocks(rawParas).blocks;
  }, [article]);

  if (!article || blocks.length === 0) return null;

  const displayedBlocks = compact ? blocks.slice(0, 6) : blocks;
  let paragraphCounter = 0;

  return (
    <div className={`drive-blog-renderer ${compact ? 'is-compact' : ''}`}>
      {displayedBlocks.map((block, idx) => {
        if (block.type === 'heading') {
          const Tag = block.level === 3 ? 'h3' : 'h2';
          return (
            <Tag key={block.id || `h-${idx}`} id={block.id} className={`pub-h${block.level || 2}`}>
              {block.text}
            </Tag>
          );
        }

        if (block.type === 'quote') {
          return (
            <blockquote key={`q-${idx}`} className="pub-pullquote">
              <p>
                <RichInlineContent
                  text={block.text}
                  onOpenSource={onOpenSource}
                  articleTitle={article.title}
                  publishedDate={article.published_date}
                />
              </p>
            </blockquote>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={`ul-${idx}`} className="pub-list pub-list--ul drive-blog-list">
              {(block.items || []).map((item, liIdx) => (
                <li key={liIdx}>
                  <RichInlineContent
                    text={item}
                    glossary={glossary}
                    claimedTerms={claimedTerms}
                    activeTermId={activeTermId}
                    onOpenTerm={onOpenTerm}
                    onScheduleHover={onScheduleHover}
                    onCancelHover={onCancelHover}
                    onOpenSource={onOpenSource}
                    articleTitle={article.title}
                    publishedDate={article.published_date}
                  />
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={`ol-${idx}`} className="pub-list pub-list--ol drive-blog-list">
              {(block.items || []).map((item, liIdx) => (
                <li key={liIdx}>
                  <RichInlineContent
                    text={item}
                    glossary={glossary}
                    claimedTerms={claimedTerms}
                    activeTermId={activeTermId}
                    onOpenTerm={onOpenTerm}
                    onScheduleHover={onScheduleHover}
                    onCancelHover={onCancelHover}
                    onOpenSource={onOpenSource}
                    articleTitle={article.title}
                    publishedDate={article.published_date}
                  />
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'table') {
          return (
            <div key={`tbl-${idx}`} className="drive-blog-table-wrap">
              <div className="sheet-table-scroll">
                <table className="sheet-table">
                  {Array.isArray(block.headers) && block.headers.length > 0 && (
                    <thead>
                      <tr>
                        {block.headers.map((h, hIdx) => (
                          <th key={hIdx}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                  )}
                  <tbody>
                    {(block.rows || []).map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        if (block.type === 'image') {
          return (
            <figure key={`img-${idx}`} className="drive-blog-figure">
              <button
                type="button"
                className="drive-blog-figure-btn"
                onClick={() =>
                  onOpenSource?.({
                    id: article.id,
                    name: block.alt || article.title,
                    kind: 'image',
                    view_url: block.src,
                    publisher: article.author,
                    published_date: article.published_date,
                    description: block.caption,
                  })
                }
              >
                <img
                  src={block.src}
                  alt={block.alt || article.title}
                  className="drive-blog-img"
                  loading="lazy"
                  decoding="async"
                />
              </button>
              {block.caption && <figcaption className="pub-figcaption">{block.caption}</figcaption>}
            </figure>
          );
        }

        if (block.type === 'pdf_viewer') {
          return (
            <div key={`pdf-${idx}`} className="drive-blog-pdf-embed">
              <InlinePdfReader
                fileId={block.file_id || article.id}
                title={block.name || article.title}
                fileName={block.file_name || article.file_name}
                publisher={block.publisher || article.author}
                publishedDate={block.published_date || article.published_date}
                initialPageCount={block.page_count || article.page_count}
                downloadUrl={`/api/source/download/${encodeURIComponent(block.file_id || article.id)}`}
                compact={compact}
                onExpand={() =>
                  onOpenSource?.({
                    id: block.file_id || article.id,
                    name: block.name || article.title,
                    file_name: block.file_name || article.file_name,
                    kind: 'pdf',
                    mime_type: 'application/pdf',
                    publisher: block.publisher || article.author,
                    published_date: block.published_date || article.published_date,
                    page_count: block.page_count || article.page_count,
                    view_url: `/api/source/view/${encodeURIComponent(block.file_id || article.id)}`,
                    download_url: `/api/source/download/${encodeURIComponent(block.file_id || article.id)}`,
                  })
                }
              />
            </div>
          );
        }

        // Standard Editorial Paragraph
        const isFirstPara = paragraphCounter === 0;
        const lens = ecologyLenses ? ecologyLenses.get(idx) : null;
        paragraphCounter += 1;

        return (
          <React.Fragment key={`p-${idx}`}>
            <p className={isFirstPara && !compact ? 'pub-lead-para' : 'pub-para'}>
              <RichInlineContent
                text={block.text}
                glossary={glossary}
                claimedTerms={claimedTerms}
                activeTermId={activeTermId}
                onOpenTerm={onOpenTerm}
                onScheduleHover={onScheduleHover}
                onCancelHover={onCancelHover}
                onOpenSource={onOpenSource}
                articleTitle={article.title}
                publishedDate={article.published_date}
              />
            </p>
            {lens && !compact && <EcologyLensNote lens={lens} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}
