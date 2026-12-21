import { useCallback, useEffect, useState } from 'react';

function getOrCreateVisitorId() {
  if (typeof window === 'undefined') return 'ssr-visitor';
  const key = 'eg_visitor_id';
  try {
    let existing = window.localStorage.getItem(key);
    if (!existing || existing.length < 8) {
      existing =
        (typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
      window.localStorage.setItem(key, existing);
    }
    return existing;
  } catch {
    return `v-${Date.now()}`;
  }
}

export function useArticleEngagement() {
  const [visitorId] = useState(() => getOrCreateVisitorId());
  const [likes, setLikes] = useState({});
  const [likedByMe, setLikedByMe] = useState({});
  const [commentsCount, setCommentsCount] = useState({});
  const [dbBackend, setDbBackend] = useState('');

  const refreshEngagement = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/articles/engagement?visitor_id=${encodeURIComponent(visitorId)}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = await res.json();
        setLikes(json.likes || {});
        setLikedByMe(json.liked_by_me || {});
        setCommentsCount(json.comments_count || {});
        setDbBackend(json.backend || '');
      }
    } catch {
      // Keep current counts cleanly
    }
  }, [visitorId]);

  useEffect(() => {
    refreshEngagement();
  }, [refreshEngagement]);

  const toggleLike = useCallback(
    async (articleId) => {
      if (!articleId) return;
      const wasLiked = Boolean(likedByMe[articleId]);
      const prevCount = Number(likes[articleId] || 0);

      // Optimistic update
      setLikedByMe((prev) => ({ ...prev, [articleId]: !wasLiked }));
      setLikes((prev) => ({
        ...prev,
        [articleId]: Math.max(0, prevCount + (wasLiked ? -1 : 1)),
      }));

      try {
        const res = await fetch(`/api/articles/${encodeURIComponent(articleId)}/like`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitor_id: visitorId }),
        });
        if (res.ok) {
          const json = await res.json();
          setLikes((prev) => ({ ...prev, [articleId]: json.likes_count }));
          setLikedByMe((prev) => ({ ...prev, [articleId]: Boolean(json.liked) }));
        } else {
          // Revert on server failure
          setLikedByMe((prev) => ({ ...prev, [articleId]: wasLiked }));
          setLikes((prev) => ({ ...prev, [articleId]: prevCount }));
        }
      } catch {
        setLikedByMe((prev) => ({ ...prev, [articleId]: wasLiked }));
        setLikes((prev) => ({ ...prev, [articleId]: prevCount }));
      }
    },
    [likedByMe, likes, visitorId]
  );

  const setArticleCommentCount = useCallback((articleId, count) => {
    if (!articleId) return;
    setCommentsCount((prev) => ({ ...prev, [articleId]: count }));
  }, []);

  return {
    visitorId,
    likes,
    likedByMe,
    commentsCount,
    dbBackend,
    refreshEngagement,
    toggleLike,
    setArticleCommentCount,
  };
}
