import { useCallback, useEffect, useState } from 'react';

const INITIAL_PHOTOS_STATE = {
  folder_id: '1vmRBLbWyk2941ZWBw_ugCTGxj72CoftI',
  folder_url: 'https://drive.google.com/drive/folders/1vmRBLbWyk2941ZWBw_ugCTGxj72CoftI?usp=drive_link',
  drive_status: 'ok',
  using_local_mirror: false,
  synced_at: null,
  count: 0,
  photos: [],
};

export function useWorkPhotos() {
  const [data, setData] = useState(INITIAL_PHOTOS_STATE);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  const refreshPhotos = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/work-photos?refresh=1', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.photos)) {
          setData(json);
        }
      }
    } catch {
      // Preserve current gallery cleanly on transient errors
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    refreshPhotos();

    if (typeof EventSource === 'undefined') return undefined;
    const es = new EventSource('/api/work-photos/stream');
    es.addEventListener('photos_updated', (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed && Array.isArray(parsed.photos)) {
          setData(parsed);
          setLoading(false);
        }
      } catch {
        // ignore parse errors
      }
    });
    return () => es.close();
  }, [refreshPhotos]);

  return {
    data,
    photos: data.photos || [],
    count: data.count || (data.photos ? data.photos.length : 0),
    loading,
    syncing,
    refreshPhotos,
  };
}
