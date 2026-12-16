import { useEffect } from 'react';
import { toIsoDateOrNull } from '../utils/articleUtils';

const SITE_NAME = 'Emerald Green Environment Trust';
const DEFAULT_TITLE = 'Emerald Green Environment Trust';
const DEFAULT_DESC =
  "Emerald Green Environment Trust — Curbing rapid urbanization, auditing urban density, and defending Mumbai's remaining green corridors.";

function upsertMeta(selector, attrs) {
  let el = document.head.querySelector(selector);
  const created = !el;
  const previousContent = el?.getAttribute('content') ?? null;

  if (!el) {
    el = document.createElement('meta');
    Object.entries(attrs).forEach(([k, v]) => {
      if (k !== 'content') el.setAttribute(k, v);
    });
    document.head.appendChild(el);
  }
  el.setAttribute('content', attrs.content);

  return () => {
    if (created) {
      el.remove();
    } else if (previousContent !== null) {
      el.setAttribute('content', previousContent);
    }
  };
}

function upsertCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  const created = !link;
  const prevHref = link?.getAttribute('href') ?? null;

  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);

  return () => {
    if (created) {
      link.remove();
    } else if (prevHref !== null) {
      link.setAttribute('href', prevHref);
    }
  };
}

/**
 * Dynamically synchronizes document title, meta description, canonical URL,
 * Open Graph / Twitter metadata, and Schema.org BlogPosting JSON-LD for an article.
 * Only populates fields genuinely present in the article data.
 */
export function useArticleSEO(article, { coverImage, wordCount } = {}) {
  useEffect(() => {
    if (!article || typeof document === 'undefined') return undefined;

    const prevTitle = document.title;
    const cleanTitle = article.title ? `${article.title} | ${SITE_NAME}` : DEFAULT_TITLE;
    const description = (article.summary || DEFAULT_DESC).slice(0, 160);
    const canonicalUrl = `${window.location.origin}/blog/${encodeURIComponent(article.id)}`;
    const imageUrl = coverImage ? new URL(coverImage, window.location.origin).href : null;
    const publishedIso = toIsoDateOrNull(article.published_date);
    const modifiedIso = toIsoDateOrNull(article.modified_time);

    document.title = cleanTitle;

    const cleanups = [
      upsertMeta('meta[name="description"]', { name: 'description', content: description }),
      upsertCanonical(canonicalUrl),
      upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'article' }),
      upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SITE_NAME }),
      upsertMeta('meta[property="og:title"]', { property: 'og:title', content: article.title || SITE_NAME }),
      upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description }),
      upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl }),
      upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' }),
      upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: article.title || SITE_NAME }),
      upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description }),
    ];

    if (imageUrl) {
      cleanups.push(
        upsertMeta('meta[property="og:image"]', { property: 'og:image', content: imageUrl }),
        upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: imageUrl })
      );
    }
    if (article.category) {
      cleanups.push(
        upsertMeta('meta[property="article:section"]', {
          property: 'article:section',
          content: article.category,
        })
      );
    }
    if (publishedIso) {
      cleanups.push(
        upsertMeta('meta[property="article:published_time"]', {
          property: 'article:published_time',
          content: publishedIso,
        })
      );
    }
    if (modifiedIso) {
      cleanups.push(
        upsertMeta('meta[property="article:modified_time"]', {
          property: 'article:modified_time',
          content: modifiedIso,
        })
      );
    }

    // Schema.org BlogPosting structured data (strictly from real article fields)
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: article.title,
      description,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        logo: {
          '@type': 'ImageObject',
          url: new URL('/logo.png', window.location.origin).href,
        },
      },
    };

    if (article.author) {
      jsonLd.author = {
        '@type': 'Organization',
        name: article.author,
      };
    }
    if (imageUrl) {
      jsonLd.image = [imageUrl];
    }
    if (article.category) {
      jsonLd.articleSection = article.category;
    }
    if (publishedIso) {
      jsonLd.datePublished = publishedIso;
    }
    if (modifiedIso) {
      jsonLd.dateModified = modifiedIso;
    }
    if (wordCount) {
      jsonLd.wordCount = wordCount;
    }

    const scriptId = 'article-structured-data';
    let scriptEl = document.getElementById(scriptId);
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(jsonLd);

    return () => {
      document.title = prevTitle || DEFAULT_TITLE;
      cleanups.forEach((fn) => fn());
      document.getElementById(scriptId)?.remove();
    };
  }, [article, coverImage, wordCount]);
}
