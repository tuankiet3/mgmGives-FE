import { Loader2, MessageSquare } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuthUser } from '@/features/auth/hooks';
import { Button } from '@/shared/components/ui/Button';
import { useAnnouncementRepliesQuery } from '../hooks/useAnnouncementEngagement';
import type { AnnouncementReplyResponse } from '../types';
import { AnnouncementReplyComposer } from './AnnouncementReplyComposer';
import { AnnouncementReplyItem } from './AnnouncementReplyItem';

interface AnnouncementReplySectionProps {
  campaignId: number;
  announcementId: number;
  variant: 'list' | 'detail';
  canManageCampaign: boolean;
}

export function AnnouncementReplySection({
  campaignId,
  announcementId,
  variant,
  canManageCampaign,
}: AnnouncementReplySectionProps) {
  const { data: user } = useAuthUser();
  const limit = variant === 'list' ? 3 : 15;
  const [sort, setSort] = useState<'asc' | 'desc'>('desc');
  const [createdReplies, setCreatedReplies] = useState<AnnouncementReplyResponse[]>([]);
  const [highlightedReplyId, setHighlightedReplyId] = useState<number | null>(null);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError } =
    useAnnouncementRepliesQuery(campaignId, announcementId, sort, limit);

  const handleReplySuccess = (newReply: AnnouncementReplyResponse) => {
    setCreatedReplies((previousReplies) => [...previousReplies, newReply]);
    setHighlightedReplyId(newReply.id);
  };

  const handleReplyUpdated = (updatedReply: AnnouncementReplyResponse) => {
    setCreatedReplies((previousReplies) =>
      previousReplies.map((reply) => (reply.id === updatedReply.id ? updatedReply : reply)),
    );
  };

  const handleReplyDeleted = (replyId: number) => {
    setCreatedReplies((previousReplies) => previousReplies.filter((reply) => reply.id !== replyId));
    setHighlightedReplyId((previousReplyId) =>
      previousReplyId === replyId ? null : previousReplyId,
    );
  };

  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Intersection Observer for Infinite Scroll in Detail View
  useEffect(() => {
    if (variant !== 'detail' || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    const currentTarget = loadMoreRef.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [variant, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const fetchedReplies = data?.pages.flatMap((page) => page.content) ?? [];
  const fetchedReplyIds = new Set(fetchedReplies.map((reply) => reply.id));
  const localReplies = createdReplies.filter((reply) => !fetchedReplyIds.has(reply.id));
  const replies =
    sort === 'desc'
      ? [...localReplies].reverse().concat(fetchedReplies)
      : fetchedReplies.concat(localReplies);
  const hasHighlightedReply = replies.some((reply) => reply.id === highlightedReplyId);

  useEffect(() => {
    if (highlightedReplyId === null || !hasHighlightedReply) return;

    const element = document.getElementById(`reply-${highlightedReplyId}`);
    if (!element) return;

    const { bottom, top } = element.getBoundingClientRect();
    if (top < 0 || bottom > window.innerHeight) {
      element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    const timeoutId = window.setTimeout(() => {
      setHighlightedReplyId((previousReplyId) =>
        previousReplyId === highlightedReplyId ? null : previousReplyId,
      );
    }, 3000);

    return () => window.clearTimeout(timeoutId);
  }, [hasHighlightedReply, highlightedReplyId]);

  return (
    <div className="mt-4 border-t border-border pt-4">
      {/* Reply Composer — on top */}
      <AnnouncementReplyComposer
        campaignId={campaignId}
        announcementId={announcementId}
        onSuccess={handleReplySuccess}
      />

      {/* Header: title + sort */}
      <div className="flex items-center justify-between mt-5 mb-3">
        <h3 className="text-sm font-semibold text-foreground">Replies</h3>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as 'asc' | 'desc')}
          className="text-xs text-muted-foreground bg-transparent border-none py-1 pl-2 pr-7 focus:outline-none focus:ring-0 cursor-pointer hover:text-foreground transition-colors font-medium rounded-md hover:bg-secondary/50"
        >
          <option value="desc" className="bg-background text-foreground">
            Newest First
          </option>
          <option value="asc" className="bg-background text-foreground">
            Oldest First
          </option>
        </select>
      </div>

      {/* Replies List — flows naturally in the page, no constrained scroll */}
      {isLoading ? (
        <div className="flex justify-center py-6 text-muted-foreground text-sm">
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
          Loading replies...
        </div>
      ) : isError ? (
        <div className="text-center py-4 text-sm text-destructive">Failed to load comments.</div>
      ) : replies.length === 0 ? (
        <div className="text-center py-6 text-sm text-muted-foreground flex flex-col items-center gap-1.5">
          <MessageSquare className="h-5 w-5 text-muted-foreground/60" />
          <span>No replies yet. Be the first to reply!</span>
        </div>
      ) : (
        <div className="divide-y divide-border/50">
          {replies.map((reply) => (
            <AnnouncementReplyItem
              key={reply.id}
              campaignId={campaignId}
              announcementId={announcementId}
              reply={reply}
              currentUser={user}
              canManageCampaign={canManageCampaign}
              isHighlighted={reply.id === highlightedReplyId}
              onUpdated={handleReplyUpdated}
              onDeleted={handleReplyDeleted}
            />
          ))}

          {/* Load More Trigger for Detail View (Infinite Scroll) */}
          {variant === 'detail' && hasNextPage && (
            <div ref={loadMoreRef} className="flex justify-center py-3">
              {isFetchingNextPage && (
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              )}
            </div>
          )}

          {/* Load More Button for List View */}
          {variant === 'list' && hasNextPage && (
            <div className="flex justify-center pt-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="text-xs font-semibold text-primary hover:text-primary/90 hover:bg-primary/5"
              >
                {isFetchingNextPage ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : null}
                Load more replies
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
