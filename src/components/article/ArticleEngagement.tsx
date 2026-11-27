'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import toast from 'react-hot-toast';
import { Heart, MessageSquare, Trash2, Lock, Send } from 'lucide-react';
import { apiDelete, apiGet, apiPost, ApiError } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { formatIndianDate } from '@/lib/helpers';
import type { ArticleComment, ArticleEngagement } from '@/types';

export function ArticleEngagementSection({ slug }: { slug: string }) {
  const { isAuthenticated, user, features } = useAuth();
  const pathname = usePathname();
  const redirectParam = encodeURIComponent(pathname || `/article/${slug}`);

  const [likeCount, setLikeCount] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [liking, setLiking] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  const loadEngagement = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<ArticleEngagement>(
        `/api/articles/${encodeURIComponent(slug)}/engagement`
      );
      setLikeCount(res.likeCount);
      setHasLiked(res.hasLiked);
      setComments(res.comments);
    } catch {
      // ignore on draft preview
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    if (features.readerEngagementEnabled) {
      loadEngagement();
    }
  }, [features.readerEngagementEnabled, loadEngagement]);

  if (!features.readerEngagementEnabled) return null;

  const handleToggleLike = async () => {
    if (!isAuthenticated) {
      toast.error('Please sign in to like this article.');
      return;
    }
    setLiking(true);
    try {
      const res = await apiPost<{ liked: boolean; likeCount: number }>(
        `/api/articles/${encodeURIComponent(slug)}/like`
      );
      setHasLiked(res.liked);
      setLikeCount(res.likeCount);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to update like');
    } finally {
      setLiking(false);
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please sign in to post a comment.');
      return;
    }
    const clean = commentText.trim();
    if (clean.length < 2) {
      toast.error('Please enter at least 2 characters.');
      return;
    }
    setPostingComment(true);
    try {
      const created = await apiPost<ArticleComment>(
        `/api/articles/${encodeURIComponent(slug)}/comments`,
        { content: clean }
      );
      setComments((prev) => [created, ...prev]);
      setCommentText('');
      toast.success('Comment posted');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to post comment');
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await apiDelete(`/api/articles/${encodeURIComponent(slug)}/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.success('Comment removed');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to delete comment');
    }
  };

  return (
    <section
      id="discussion"
      aria-label="Reader Likes and Comments"
      className="my-8 sm:my-12 bg-white border border-charcoal-200 p-4 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-charcoal-100 pb-5 mb-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            disabled={liking}
            onClick={handleToggleLike}
            className={`inline-flex items-center gap-2 px-4 py-2 border text-sm font-semibold transition-colors ${
              hasLiked
                ? 'bg-burgundy-500 border-burgundy-500 text-white'
                : 'bg-cream-50 border-charcoal-200 text-charcoal-700 hover:border-burgundy-500 hover:text-burgundy-500'
            }`}
            aria-pressed={hasLiked}
          >
            <Heart className={`w-4 h-4 ${hasLiked ? 'fill-current' : ''}`} />
            <span>{hasLiked ? 'Liked' : 'Like'}</span>
            <span className="ml-1 px-1.5 py-0.5 text-xs bg-black/10 rounded-sm">
              {likeCount}
            </span>
          </button>

          <div className="inline-flex items-center gap-1.5 text-sm text-charcoal-500 font-medium">
            <MessageSquare className="w-4 h-4 text-navy-500" />
            <span>
              {comments.length} {comments.length === 1 ? 'Comment' : 'Comments'}
            </span>
          </div>
        </div>

        {!isAuthenticated && (
          <span className="inline-flex items-center gap-1.5 text-xs text-charcoal-400">
            <Lock className="w-3.5 h-3.5" />
            Sign in required to like or comment
          </span>
        )}
      </div>

      {isAuthenticated && user ? (
        <form onSubmit={handlePostComment} className="mb-8 space-y-3">
          <div className="flex items-center justify-between text-xs text-charcoal-500">
            <span>
              Commenting as{' '}
              <strong className="text-charcoal-700">
                {user.author?.name || user.displayName || user.email}
              </strong>
            </span>
          </div>
          <textarea
            rows={3}
            required
            minLength={2}
            maxLength={2000}
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Share a thoughtful perspective or question on this analysis..."
            className="w-full px-3.5 py-2.5 border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={postingComment}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-2 bg-navy-500 hover:bg-navy-600 disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{postingComment ? 'Posting...' : 'Post Comment'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-8 bg-cream-50 border border-charcoal-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="font-serif text-base font-bold text-charcoal-700">
              Join the Reader Discussion
            </p>
            <p className="text-xs text-charcoal-500 mt-1">
              You can read all comments freely. Sign in or create a free reader account to like
              articles or post a comment.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href={`/login?redirect=${redirectParam}`}
              className="px-4 py-2 bg-navy-500 text-white text-xs font-semibold hover:bg-navy-600"
            >
              Sign In
            </Link>
            <Link
              href={`/register?redirect=${redirectParam}`}
              className="px-4 py-2 border border-charcoal-300 bg-white text-charcoal-700 text-xs font-semibold hover:border-navy-500"
            >
              Register
            </Link>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h3 className="text-xs font-sans font-bold uppercase tracking-widest text-charcoal-400">
          Reader Commentary
        </h3>

        {loading ? (
          <p className="text-sm text-charcoal-400 py-4">Loading discussion...</p>
        ) : comments.length === 0 ? (
          <p className="text-sm text-charcoal-400 italic py-2">
            No comments yet. Be the first signed-in reader to share your perspective.
          </p>
        ) : (
          <div className="divide-y divide-charcoal-100">
            {comments.map((comment) => {
              const canDelete =
                isAuthenticated && (user?.id === comment.userId || user?.role === 'ADMIN');
              return (
                <div key={comment.id} className="py-4 first:pt-2 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 mb-1.5">
                      {comment.authorAvatar ? (
                        <img
                          src={comment.authorAvatar}
                          alt={comment.authorName}
                          className="w-7 h-7 rounded-full object-cover border border-charcoal-200"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-navy-50 text-navy-600 flex items-center justify-center font-serif font-bold text-xs border border-navy-100">
                          {comment.authorName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <span className="text-sm font-semibold text-charcoal-700">
                          {comment.authorName}
                        </span>
                        {comment.authorRole === 'ADMIN' && (
                          <span className="ml-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-navy-50 text-navy-600 border border-navy-200">
                            Publisher
                          </span>
                        )}
                        <span className="ml-2 text-xs text-charcoal-400">
                          {formatIndianDate(comment.createdAt)}
                        </span>
                      </div>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment.id)}
                        className="p-1 text-charcoal-400 hover:text-burgundy-500 transition-colors"
                        title="Delete comment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-charcoal-600 leading-relaxed pl-9 whitespace-pre-line">
                    {comment.content}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
