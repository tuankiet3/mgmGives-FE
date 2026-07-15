import { Loader2, Send } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAuthUser } from '@/features/auth/hooks';
import { Button } from '@/shared/components/ui/Button';
import { UserAvatar } from '@/shared/components/ui/UserAvatar';
import { useCreateReplyMutation } from '../hooks/useAnnouncementEngagement';

import type { AnnouncementReplyResponse } from '../types';

interface AnnouncementReplyComposerProps {
  campaignId: number;
  announcementId: number;
  onSuccess?: (reply: AnnouncementReplyResponse) => void;
}

export function AnnouncementReplyComposer({
  campaignId,
  announcementId,
  onSuccess,
}: AnnouncementReplyComposerProps) {
  const { data: user } = useAuthUser();
  const [content, setContent] = useState('');
  const createReplyMutation = useCreateReplyMutation(campaignId, announcementId);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) return;

    if (trimmed.length > 1000) {
      toast.error('Comment cannot exceed 1000 characters.');
      return;
    }

    try {
      const newReply = await createReplyMutation.mutateAsync({
        content: trimmed,
      });
      setContent('');
      toast.success('Comment posted.');
      onSuccess?.(newReply);
      // Reset textarea height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    } catch (err: unknown) {
      const error = err as { message?: string };
      toast.error(error.message || 'Failed to post comment.');
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    // Auto-resize textarea
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  const isPending = createReplyMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-3">
      <UserAvatar
        name={user?.fullName}
        avatarUrl={user?.avatarUrl}
        size="sm"
        className="self-center"
      />

      {/* Input container */}
      <div className="relative flex-1">
        <textarea
          ref={textareaRef}
          placeholder="Write a reply..."
          value={content}
          onChange={handleInput}
          disabled={isPending}
          maxLength={1000}
          rows={1}
          className="block w-full resize-none overflow-hidden rounded-2xl border border-border bg-muted/30 px-4 py-2.5 pr-12 text-sm leading-relaxed transition-all placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSubmit(e);
            }
          }}
        />

        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
          {content.length > 800 && (
            <span className="text-[10px] font-medium text-muted-foreground tabular-nums">
              {1000 - content.length}
            </span>
          )}
          <Button
            type="submit"
            size="sm"
            disabled={!content.trim() || isPending}
            className="h-7 w-7 rounded-full bg-transparent p-0 text-primary shadow-none transition-colors hover:bg-transparent hover:text-primary/80 disabled:opacity-40"
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
