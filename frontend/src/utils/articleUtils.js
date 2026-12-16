/**
 * Editorial article utilities for reading-time calculation, safe date formatting,
 * and structured block parsing without inventing any content or metadata.
 */

export function calculateReadingTime(article) {
  if (!article) return null;
  const parts = [];
  if (Array.isArray(article.paragraphs) && article.paragraphs.length > 0) {
    parts.push(...article.paragraphs);
  } else if (article.summary) {
    parts.push(article.summary);
  }
  const text = parts.join(' ').trim();
  if (!text) return null;

  const words = text.split(/\s+/).filter(Boolean).length;
  if (words === 0) return null;

  const minutes = Math.max(1, Math.ceil(words / 200));
  return {
    words,
    minutes,
    label: `${minutes} min read`,
  };
}

export function formatDisplayDate(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Attempt ISO / parseable date formatting; otherwise return original string verbatim
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed) && /\d{4}/.test(trimmed)) {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date(parsed));
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

export function toIsoDateOrNull(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || !/\d{4}/.test(trimmed)) return null;
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  try {
    return new Date(parsed).toISOString();
  } catch {
    return null;
  }
}

function slugify(text, fallbackIndex) {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48);
  return base ? `section-${base}` : `section-${fallbackIndex}`;
}

/**
 * Parses raw article paragraphs into semantic editorial blocks:
 * headings, unordered/ordered lists, blockquotes, and paragraphs.
 * Also extracts a Table of Contents only when real headings exist.
 */
export function parseArticleBlocks(rawParagraphs = []) {
  const blocks = [];
  const headings = [];

  let i = 0;
  while (i < rawParagraphs.length) {
    const raw = String(rawParagraphs[i] ?? '').trim();
    if (!raw) {
      i += 1;
      continue;
    }

    // Markdown headings (## or ###)
    const mdHeading = raw.match(/^(#{1,3})\s+(.+)$/);
    if (mdHeading) {
      const level = mdHeading[1].length >= 3 ? 3 : 2;
      const text = mdHeading[2].trim();
      const id = slugify(text, headings.length + 1);
      headings.push({ id, text, level });
      blocks.push({ type: 'heading', level, text, id });
      i += 1;
      continue;
    }

    // Blockquote (> ...)
    if (raw.startsWith('>')) {
      const text = raw.replace(/^>\s*/, '').trim();
      if (text) {
        blocks.push({ type: 'quote', text });
      }
      i += 1;
      continue;
    }

    // Multi-line or consecutive bullet list items (-, *, •)
    const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
    if (lines.length > 0 && lines.every((l) => /^[-*•]\s+/.test(l))) {
      const items = lines.map((l) => l.replace(/^[-*•]\s+/, '').trim());
      blocks.push({ type: 'ul', items });
      i += 1;
      continue;
    }

    // Multi-line numbered list (1. ..., 2. ...)
    if (lines.length > 0 && lines.every((l) => /^\d+[.)]\s+/.test(l))) {
      const items = lines.map((l) => l.replace(/^\d+[.)]\s+/, '').trim());
      blocks.push({ type: 'ol', items });
      i += 1;
      continue;
    }

    // Standard editorial paragraph
    blocks.push({ type: 'paragraph', text: raw });
    i += 1;
  }

  return { blocks, headings };
}

function firstSentence(text) {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const match = cleaned.match(/^(.+?[.!?])(?:\s|$)/);
  return match ? match[1].trim() : cleaned;
}

/**
 * Extracts 2–3 concise, factual "At a Glance" takeaways strictly from the
 * article's actual summary/paragraphs without inventing any claims or data.
 */
export function extractAtAGlanceTakeaways(article, maxItems = 3) {
  if (!article) return [];
  const paragraphs = Array.isArray(article.paragraphs)
    ? article.paragraphs.map((p) => String(p || '').trim()).filter((p) => p && !p.startsWith('#'))
    : [];

  const candidates = [];
  if (article.summary) {
    candidates.push(firstSentence(article.summary));
  }
  for (const para of paragraphs) {
    const sentence = firstSentence(para);
    if (sentence) candidates.push(sentence);
  }

  const unique = [];
  const seen = new Set();
  for (const item of candidates) {
    const key = item.toLowerCase().slice(0, 64);
    if (item.length >= 28 && !seen.has(key)) {
      seen.add(key);
      unique.push(item);
      if (unique.length >= maxItems) break;
    }
  }
  return unique;
}

/**
 * Builds a clean, factual section outline for the Editorial Insight Rail.
 * Uses real article headings when present, or real structural landmarks otherwise.
 */
export function buildArticleOutline({
  headings = [],
  hasTakeaways,
  hasTimeline,
  hasBeyond,
  hasSources,
  hasRelated,
}) {
  const items = [];
  if (hasTakeaways) {
    items.push({ id: 'at-a-glance', label: 'At a Glance', level: 2 });
  }
  if (headings.length >= 2) {
    headings.forEach((h) => {
      items.push({ id: h.id, label: h.text, level: h.level });
    });
  } else {
    items.push({ id: 'article-body', label: 'Full Article', level: 2 });
  }
  if (hasTimeline) {
    items.push({ id: 'article-timeline', label: 'Ecological Sequence', level: 2 });
  }
  if (hasBeyond) {
    items.push({ id: 'beyond-the-article', label: 'Beyond the Article', level: 2 });
  }
  if (hasSources) {
    items.push({ id: 'article-sources', label: 'Visual Evidence', level: 2 });
  }
  if (hasRelated) {
    items.push({ id: 'explore-more', label: 'Explore More', level: 2 });
  }
  return items;
}
