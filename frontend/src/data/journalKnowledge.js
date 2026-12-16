/**
 * Emerald Green Journal — Dynamic, Data-Driven Editorial Engine.
 *
 * Zero hardcoded article claims, dates, or static blurbs:
 * - Glossary uses verified standard ecological definitions (extensible via `article.glossary`)
 *   and dynamically extracts the exact context sentence from the live article.
 * - Ecology Lens uses `article.insights` when provided, or dynamically highlights up to 2
 *   high-signal empirical/ecological insights directly from the article's actual text.
 * - Living Article Timeline uses `article.timeline`, year-anchored chronology, or dynamic
 *   paragraph-level progression derived strictly from the article's real paragraphs.
 * - Beyond the Article derives all 3 stages directly from the live article's paragraphs.
 */

export const BASE_ECOLOGICAL_TERMS = [
  {
    id: 'population-density',
    term: 'Population Density',
    patterns: ['population density', 'housing density', 'residential density'],
    definition: 'The number of people living within a given unit of land area.',
    related: 'Permeable Soil',
  },
  {
    id: 'urban-heat-island',
    term: 'Urban Heat Island',
    patterns: ['heat islands', 'heat island', 'urban heat'],
    definition: 'A localized rise in urban temperatures caused by heat-absorbing concrete and asphalt.',
    related: 'Microclimates',
  },
  {
    id: 'green-canopy',
    term: 'Green Canopy',
    patterns: ['green canopy', 'green cover', 'tree cover', 'native tree corridors', 'urban forests'],
    definition: 'The upper layer of foliage and branches formed by trees shading the ground below.',
    related: 'Biodiversity',
  },
  {
    id: 'permeable-soil',
    term: 'Permeable Soil',
    patterns: ['permeable soil', 'catchment pockets', 'groundwater recharge'],
    definition: 'Unpaved ground that allows rainwater to infiltrate downward into subsurface aquifers.',
    related: 'Watershed Buffer',
  },
  {
    id: 'watershed-buffer',
    term: 'Watershed Buffer',
    patterns: ['watershed buffer', 'watershed', 'stormwater runoff', 'stream rejuvenation'],
    definition: 'Vegetated land along drainage basins and streams that slows and absorbs rainwater.',
    related: 'Permeable Soil',
  },
  {
    id: 'microclimates',
    term: 'Microclimates',
    patterns: ['microclimates', 'microclimate'],
    definition: 'Localized atmospheric conditions that differ from the broader surrounding city.',
    related: 'Urban Heat Island',
  },
  {
    id: 'biodiversity',
    term: 'Biodiversity',
    patterns: ['biodiversity', 'ecosystem', 'ecological balance'],
    definition: 'The variety of plant, animal, insect, and microbial life within an ecosystem.',
    related: 'Pollinator Networks',
  },
  {
    id: 'pollinator-networks',
    term: 'Pollinator Networks',
    patterns: ['pollinator networks', 'pollinators'],
    definition: 'Connected pathways of flowering plants and animal pollinators that sustain reproduction.',
    related: 'Biodiversity',
  },
  {
    id: 'miyawaki-groves',
    term: 'Miyawaki Groves',
    patterns: ['miyawaki groves', 'miyawaki'],
    definition: 'Dense, multi-layered native tree plantings designed to accelerate woodland recovery.',
    related: 'Green Canopy',
  },
  {
    id: 'particulate-dust',
    term: 'Particulate Dust',
    patterns: ['particulate dust', 'air quality'],
    definition: 'Fine airborne solid particles suspended in ambient urban air.',
    related: 'Green Canopy',
  },
  {
    id: 'ecological-fragmentation',
    term: 'Ecological Fragmentation',
    patterns: ['ecological fragmentation', 'habitat degradation', 'urban sprawl', 'concretization', 'urbanization'],
    definition: 'The division of continuous natural habitats into smaller, isolated patches.',
    related: 'Biodiversity',
  },
  {
    id: 'native-trees',
    term: 'Native Trees',
    patterns: ['native trees', 'native plantations'],
    definition: 'Tree species indigenous to a local region, adapted to its climate, soil, and wildlife.',
    related: 'Pollinator Networks',
  },
];

export function getArticleGlossary(article) {
  const custom = Array.isArray(article?.glossary) ? article.glossary : [];
  if (custom.length === 0) return BASE_ECOLOGICAL_TERMS;
  const customIds = new Set(custom.map((item) => item.id));
  return [...custom, ...BASE_ECOLOGICAL_TERMS.filter((item) => !customIds.has(item.id))];
}

function splitSentences(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function firstSentence(text) {
  const sentences = splitSentences(text);
  return sentences[0] || '';
}

export function extractSentenceForTerm(paragraphText, matchedText) {
  const sentences = splitSentences(paragraphText);
  const target = String(matchedText || '').toLowerCase();
  return sentences.find((s) => s.toLowerCase().includes(target)) || '';
}

function inferLensTopic(text) {
  const lower = text.toLowerCase();
  if (/°c|heat|temperature|microclimate|cooler/.test(lower)) return 'Microclimate & Cooling';
  if (/groundwater|stormwater|watershed|stream|runoff|permeable/.test(lower)) return 'Watershed & Soil';
  if (/banyan|peepal|pollinator|biodiversity|miyawaki|native/.test(lower)) return 'Native Canopy & Ecology';
  if (/density|ward|corridor|urban|audit/.test(lower)) return 'Urban Ecology Context';
  return 'Contextual Insight';
}

/**
 * Dynamically selects up to 2 Ecology Lens insights from `article.insights` (if supplied)
 * or from high-signal factual sentences in the live article body (supporting both
 * multi-sentence and single-sentence empirical paragraphs, without duplicating At-a-Glance).
 */
export function selectEcologyLenses(article, blocks = [], usedTakeaways = []) {
  const lensByBlockIndex = new Map();

  if (Array.isArray(article?.insights) && article.insights.length > 0) {
    article.insights.slice(0, 2).forEach((item, i) => {
      const targetIdx = typeof item.blockIndex === 'number' ? item.blockIndex : i + 1;
      if (item.insight) {
        lensByBlockIndex.set(targetIdx, {
          id: item.id || `insight-${i}`,
          label: item.label || article.category || 'Contextual Insight',
          insight: item.insight,
        });
      }
    });
    return lensByBlockIndex;
  }

  const takeawayKeys = new Set(usedTakeaways.map((t) => t.toLowerCase().slice(0, 52)));

  // First pass: prefer secondary sentences not already in At-a-Glance
  blocks.forEach((block, idx) => {
    if (block.type !== 'paragraph' || idx === 0 || lensByBlockIndex.size >= 2) return;
    const sentences = splitSentences(block.text);
    const secondary = sentences.slice(1).find((s) => {
      const key = s.toLowerCase().slice(0, 52);
      return s.length >= 40 && !takeawayKeys.has(key);
    });
    if (secondary) {
      takeawayKeys.add(secondary.toLowerCase().slice(0, 52));
      lensByBlockIndex.set(idx, {
        id: `dynamic-lens-${idx}`,
        label: inferLensTopic(secondary),
        insight: secondary,
      });
    }
  });

  // Second pass: if fewer than 2 lenses found, highlight empirical/measurement paragraphs (e.g. °C, audits, species)
  if (lensByBlockIndex.size < 2) {
    blocks.forEach((block, idx) => {
      if (block.type !== 'paragraph' || idx === 0 || lensByBlockIndex.has(idx) || lensByBlockIndex.size >= 2) {
        return;
      }
      const hasEmpiricalSignal =
        /(\d+(?:\.\d+)?\s?°c|\d+%|audit|banyan|peepal|pollinator|groundwater|rejuvenation)/i.test(
          block.text
        );
      if (hasEmpiricalSignal) {
        lensByBlockIndex.set(idx, {
          id: `empirical-lens-${idx}`,
          label: inferLensTopic(block.text),
          insight: firstSentence(block.text),
        });
      }
    });
  }

  return lensByBlockIndex;
}

/**
 * Derives the 3-stage "Beyond the Article" synthesis strictly from `article.beyond`
 * or the article's actual paragraphs. Returns null if fewer than 3 distinct paragraphs exist.
 */
export function buildBeyondTheArticle(article) {
  if (!article) return null;

  if (Array.isArray(article.beyond) && article.beyond.length >= 3) {
    return article.beyond.slice(0, 3);
  }

  const paragraphs = Array.isArray(article.paragraphs)
    ? article.paragraphs.map((p) => String(p || '').trim()).filter((p) => p && !p.startsWith('#'))
    : [];

  if (paragraphs.length < 3) return null;

  const observed = firstSentence(paragraphs[0]);
  const whyMatters = firstSentence(paragraphs[1]);
  const whatCanChange = firstSentence(paragraphs[paragraphs.length - 1]);

  if (!observed || !whyMatters || !whatCanChange) return null;
  if (observed === whyMatters || whyMatters === whatCanChange) return null;

  return [
    {
      num: '01',
      title: 'What We Observed',
      kind: 'From This Article',
      text: observed,
    },
    {
      num: '02',
      title: 'Why It Matters',
      kind: 'Implications Discussed',
      text: whyMatters,
    },
    {
      num: '03',
      title: 'What Can Change',
      kind: 'Pathways Noted',
      text: whatCanChange,
    },
  ];
}

function inferStageLabel(text, fallbackIdx) {
  const lower = text.toLowerCase();
  if (/prioritize|plantation|rejuvenation|composting|tracks/.test(lower)) return 'Ecological Response';
  if (/audit|banyan|peepal|pollinator|particulate/.test(lower)) return 'Canopy Audit Findings';
  if (/ambient|temperature|groundwater|heat island|microclimate/.test(lower)) return 'Thermal & Soil Impact';
  if (/population density|housing density|suburban corridor/.test(lower)) return 'Density & Canopy';
  const words = text.split(/\s+/).slice(0, 3).join(' ').replace(/[,:;—-]+$/, '');
  return words || `Stage ${fallbackIdx + 1}`;
}

/**
 * Dynamically builds a Living Article Timeline without hardcoded claims or fabricated dates:
 * 1. Explicit `article.timeline` from backend if present.
 * 2. Dated chronological stages if >= 2 distinct years (19xx/20xx) appear in the article.
 * 3. Dynamic article progression derived directly from the article's actual paragraphs
 *    when the article has >= 3 substantive paragraphs.
 */
export function buildArticleTimeline(article) {
  if (!article) return null;

  if (article.timeline && Array.isArray(article.timeline.stages) && article.timeline.stages.length >= 2) {
    return article.timeline;
  }

  const paragraphs = Array.isArray(article.paragraphs)
    ? article.paragraphs.map((p) => String(p || '').trim()).filter((p) => p && !p.startsWith('#'))
    : [];

  // Mode A: Explicit years in article text
  const yearMatches = [];
  const seenYears = new Set();
  for (const para of paragraphs) {
    for (const sentence of splitSentences(para)) {
      const m = sentence.match(/\b(19\d{2}|20\d{2})\b/);
      if (m && !seenYears.has(m[1])) {
        seenYears.add(m[1]);
        yearMatches.push({ year: m[1], summary: sentence });
      }
    }
  }

  if (yearMatches.length >= 2) {
    yearMatches.sort((a, b) => Number(a.year) - Number(b.year));
    return {
      eyebrow: 'Living Article Timeline',
      title: 'Chronology Referenced in This Article',
      note: 'Dates and developments extracted directly from the article text.',
      stages: yearMatches.slice(0, 6).map((item, idx) => ({
        num: String(idx + 1).padStart(2, '0'),
        label: item.year,
        summary: item.summary,
      })),
    };
  }

  // Mode B: Dynamic multi-stage progression derived verbatim from >= 3 actual paragraphs
  if (paragraphs.length >= 3) {
    return {
      eyebrow: 'Living Article Timeline',
      title: 'How This Ecological Story Unfolds',
      note: 'Interactive stage-by-stage progression derived directly from this article.',
      stages: paragraphs.slice(0, 4).map((para, idx) => ({
        num: String(idx + 1).padStart(2, '0'),
        label: inferStageLabel(para, idx),
        summary: para,
      })),
    };
  }

  return null;
}
