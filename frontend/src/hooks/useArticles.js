import { useEffect, useState, useCallback } from 'react';

const FALLBACK_PAYLOAD = {
  drive_status: 'ok',
  using_fallback: true,
  synced_at: new Date().toISOString(),
  featured_article: {
    id: 'population-density-urban-green-cover',
    title: 'Population Density & Urban Green Cover: Ecological Balance in Growing Cities',
    category: 'Population Density & Ecology',
    author: 'Emerald Green Environment Trust',
    published_date: 'Research Report',
    read_time: '4 min read',
    summary:
      "Urban population density directly shapes how much green canopy, permeable soil, and clean watershed buffer remains inside a growing metropolis. Across Mumbai's suburban corridors—particularly around Goregaon East and the Aarey forest belt—high housing density creates intense localized heat islands and stormwater runoff pressures.",
    paragraphs: [
      "Urban population density directly shapes how much green canopy, permeable soil, and clean watershed buffer remains inside a growing metropolis. Across Mumbai's suburban corridors—particularly around Goregaon East and the Aarey forest belt—high housing density creates intense localized heat islands and stormwater runoff pressures.",
      'When residential density increases without proportional native tree corridors and open catchment pockets, ambient street temperatures rise sharply and groundwater recharge drops. Conversely, compact neighborhoods paired with protected urban forests and pocket Miyawaki groves demonstrate cooler microclimates and richer biodiversity.',
      'Ward-level canopy audits show that preserving multi-layered native trees—such as Banyan, Peepal, Jamun, and Karanj—along dense transit corridors buffers particulate dust, lowers peak afternoon heat by 3°C to 4.5°C, and sustains pollinator networks between Sanjay Gandhi National Park and surrounding residential wards.',
      'Emerald Green Environment Trust tracks ward-level tree cover alongside population density datasets to prioritize native plantations, stream rejuvenation, and community composting drives where ecological relief is needed most.',
    ],
    pdf_url: 'https://drive.google.com/drive/folders/1id547FTD7hEQrRtxNWsNoKK-8jEWHjnz?usp=drive_link',
    sheet_url: 'https://drive.google.com/drive/folders/1id547FTD7hEQrRtxNWsNoKK-8jEWHjnz?usp=drive_link',
  },
  articles: [],
  sources: {
    pdfs: [
      {
        id: 'population-density-pdf',
        name: 'Population Density Report (PDF)',
        kind: 'pdf',
        view_url: 'https://drive.google.com/drive/folders/1id547FTD7hEQrRtxNWsNoKK-8jEWHjnz?usp=drive_link',
      },
    ],
    sheets: [
      {
        id: 'population-density-sheet',
        name: 'Population Density Dataset (Google Sheets)',
        kind: 'sheet',
        view_url: 'https://drive.google.com/drive/folders/1id547FTD7hEQrRtxNWsNoKK-8jEWHjnz?usp=drive_link',
      },
    ],
  },
};

FALLBACK_PAYLOAD.articles = [FALLBACK_PAYLOAD.featured_article];

export function useArticles() {
  const [data, setData] = useState(FALLBACK_PAYLOAD);
  const [syncing, setSyncing] = useState(false);

  const normalizePayload = useCallback((raw) => {
    if (!raw || !Array.isArray(raw.articles) || raw.articles.length === 0) {
      return FALLBACK_PAYLOAD;
    }
    return raw;
  }, []);

  const refreshArticles = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/articles?refresh=1', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setData(normalizePayload(json));
      }
    } catch {
      // Keep current/fallback articles cleanly rendered
    } finally {
      setSyncing(false);
    }
  }, [normalizePayload]);

  useEffect(() => {
    refreshArticles();

    if (typeof EventSource === 'undefined') return undefined;
    const es = new EventSource('/api/articles/stream');
    es.addEventListener('articles_updated', (event) => {
      try {
        const parsed = JSON.parse(event.data);
        setData(normalizePayload(parsed));
      } catch {
        // ignore parse errors
      }
    });
    return () => es.close();
  }, [refreshArticles, normalizePayload]);

  return {
    data,
    syncing,
    refreshArticles,
    featuredArticle: data.featured_article || data.articles[0] || FALLBACK_PAYLOAD.featured_article,
    articles: data.articles || [],
    pdfs: data.sources?.pdfs || [],
    sheets: data.sources?.sheets || [],
  };
}
