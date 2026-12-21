import React, { useEffect, useState } from 'react';

function formatCommentDate(iso) {
  if (!iso) return '';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(parsed));
  } catch {
    return iso;
  }
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Compact Like + Comment action bar for article cards and article reader headers.
 */
export function ArticleLikeCommentBar({
  articleId,
  engagement,
  onCommentClick,
  commentExpanded = false,
}) {
  const likesCount = Number(engagement?.likes?.[articleId] || 0);
  const liked = Boolean(engagement?.likedByMe?.[articleId]);
  const commentsCount = Number(engagement?.commentsCount?.[articleId] || 0);

  return (
    <div className="article-engage-bar" aria-label="Article Likes and Comments">
      <button
        type="button"
        className={`article-engage-btn is-like ${liked ? 'is-liked' : ''}`}
        aria-pressed={liked}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          engagement?.toggleLike?.(articleId);
        }}
      >
        <span className="engage-icon" aria-hidden="true">
          {liked ? '♥' : '♡'}
        </span>
        <span>{liked ? 'Liked' : 'Like'}</span>
        <span className="engage-count">{likesCount}</span>
      </button>

      <button
        type="button"
        className={`article-engage-btn is-comment ${commentExpanded ? 'is-active' : ''}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onCommentClick?.();
        }}
      >
        <span className="engage-icon" aria-hidden="true">
          💬
        </span>
        <span>Comments</span>
        <span className="engage-count">{commentsCount}</span>
      </button>
    </div>
  );
}

/**
 * Persistent Database-Backed Comments Panel (works inline on cards or full-width on ArticleDetailPage).
 */
export function ArticleCommentsPanel({ articleId, engagement, compact = false }) {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [authorName, setAuthorName] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!articleId) return undefined;
    let active = true;
    setLoading(true);
    fetch(`/api/articles/${encodeURIComponent(articleId)}/comments`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) {
          setComments(json.comments || []);
          engagement?.setArticleCommentCount?.(articleId, json.count ?? (json.comments || []).length);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [articleId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!authorName.trim() || !body.trim()) return;
    setSubmitting(true);
    setFeedback({ type: '', text: '' });

    try {
      const res = await fetch(`/api/articles/${encodeURIComponent(articleId)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author_name: authorName.trim(),
          body: body.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.detail || 'Could not post comment');
      setComments(json.comments || []);
      engagement?.setArticleCommentCount?.(articleId, json.count ?? (json.comments || []).length);
      setBody('');
      setFeedback({ type: 'ok', text: 'Your comment has been posted.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not submit comment.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id={compact ? undefined : 'article-comments'}
      className={`light-comments-panel ${compact ? 'is-compact' : ''}`}
      aria-label="Reader Comments"
    >
      <div className="light-comments-head">
        <div>
          <span className="light-kicker">Community Discussion</span>
          <h3 className="light-comments-title">
            Reader Comments ({comments.length})
          </h3>
        </div>
      </div>

      <form className="light-comment-form" onSubmit={handleSubmit}>
        <div className="light-comment-inputs">
          <input
            type="text"
            required
            minLength={2}
            maxLength={80}
            placeholder="Your Name *"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            className="light-input"
            aria-label="Your Name"
          />
          <textarea
            required
            minLength={2}
            maxLength={1500}
            rows={compact ? 2 : 3}
            placeholder="Add a thoughtful comment or local observation on this article..."
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="light-textarea"
            aria-label="Your Comment"
          />
        </div>
        <div className="light-comment-form-footer">
          <button type="submit" className="btn light-btn-primary" disabled={submitting}>
            {submitting ? 'Posting...' : 'Post Comment →'}
          </button>
          {feedback.text && (
            <span className={`light-form-feedback ${feedback.type === 'error' ? 'is-error' : 'is-ok'}`}>
              {feedback.text}
            </span>
          )}
        </div>
      </form>

      {loading ? (
        <p className="light-comments-empty">Loading comments…</p>
      ) : comments.length === 0 ? (
        <p className="light-comments-empty">
          No comments yet. Be the first reader to share your perspective on this publication.
        </p>
      ) : (
        <ul className="light-comments-list">
          {comments.map((c) => (
            <li key={c.id} className="light-comment-item">
              <div className="light-comment-avatar" aria-hidden="true">
                {getInitials(c.author_name)}
              </div>
              <div className="light-comment-content">
                <div className="light-comment-meta">
                  <strong className="light-comment-author">{c.author_name}</strong>
                  <time className="light-comment-date">{formatCommentDate(c.created_at)}</time>
                </div>
                <p className="light-comment-body">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
