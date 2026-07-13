import { useQueryClient } from '@tanstack/react-query';
import { Bookmark, Heart, Target, TrendingUp, User } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { followCampaign, unfollowCampaign } from '@/features/campaign/api';
import { campaignQueryKeys } from '@/features/campaign/constants/queryKeys';
import { followedCampaignsQueryKey } from '@/features/campaign/hooks/useFollowedCampaigns';
import { Button } from '@/shared/components/ui/Button';
import { formatCurrency } from '@/shared/utils/currency';
import { getMediaUrl } from '@/shared/utils/media';
import type { Campaign } from '../types';

interface CampaignCardProps {
  campaign: Campaign;
  /** Replaces the donors/volunteers/days-left row with custom content */
  metaSlot?: React.ReactNode;
  /** Replaces the Donate button with custom content (View details is always shown) */
  actionSlot?: React.ReactNode;
  /** State forwarded to react-router navigate() — used to preserve sidebar active item */
  navigationState?: Record<string, unknown>;
}

export function CampaignCard({
  campaign,
  metaSlot,
  actionSlot,
  navigationState,
}: CampaignCardProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isToggling, setIsToggling] = useState(false);
  const isFollowed = campaign.isFollowed;

  const handleToggleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isToggling) return;

    setIsToggling(true);
    try {
      if (isFollowed) {
        await unfollowCampaign(Number(campaign.id));
        toast.success('Unfollowed campaign');
      } else {
        await followCampaign(Number(campaign.id));
        toast.success('Followed campaign');
      }

      // Update the cache manually so the card doesn't disappear from the list
      queryClient.setQueriesData({ queryKey: campaignQueryKeys.lists }, (oldData: unknown) => {
        if (!oldData || typeof oldData !== 'object') return oldData;

        type CacheData = {
          pages?: { content: Campaign[] }[];
          content?: Campaign[];
        };

        const data = oldData as CacheData;

        // Handle infinite queries (has .pages)
        if (data.pages) {
          return {
            ...data,
            pages: data.pages.map((page) => ({
              ...page,
              content: page.content.map((c) =>
                String(c.id) === String(campaign.id) ? { ...c, isFollowed: !isFollowed } : c,
              ),
            })),
          };
        }

        // Handle normal queries (has .content)
        if (data.content) {
          return {
            ...data,
            content: data.content.map((c) =>
              String(c.id) === String(campaign.id) ? { ...c, isFollowed: !isFollowed } : c,
            ),
          };
        }

        return data;
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: followedCampaignsQueryKey }),
        queryClient.invalidateQueries({ queryKey: campaignQueryKeys.detail(String(campaign.id)) }),
      ]);
    } catch (_error) {
      toast.error(isFollowed ? 'Failed to unfollow campaign' : 'Failed to follow campaign');
    } finally {
      setIsToggling(false);
    }
  };

  const { title, coverImage, categories, status, priority, endDate } = campaign;

  const targetGoal = campaign.target || 0;
  const currentRaised = campaign.currentRaised || 0;

  const displayImage = getMediaUrl(coverImage);

  const rawPercent = targetGoal > 0 ? (currentRaised / targetGoal) * 100 : 0;
  const progressPercent =
    rawPercent > 0 && rawPercent < 0.01 ? '0.01' : Math.min(100, rawPercent).toFixed(2);

  const getStatusBadge = () => {
    const baseClasses =
      'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold text-white shadow-sm';
    switch (status) {
      case 'APPROVED':
        return <span className={`${baseClasses} bg-yellow-500`}>Approved</span>;
      case 'IN_PROGRESS':
        return <span className={`${baseClasses} bg-primary`}>In Progress</span>;
      case 'COMPLETED':
        return <span className={`${baseClasses} bg-green-500`}>Completed</span>;
      default:
        return null;
    }
  };

  const getDaysLeftText = () => {
    if (status === 'COMPLETED') {
      return 'Ended';
    }
    const diffTime = new Date(endDate).getTime() - Date.now();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) {
      return 'Ended';
    }
    return `${diffDays} days left`;
  };

  const getPriorityBadgeProps = (p: string) => {
    const baseClasses =
      'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold shadow-sm uppercase tracking-wider';
    switch (p) {
      case 'URGENT':
        return `${baseClasses} bg-red-100 text-red-800`;
      case 'HIGH':
        return `${baseClasses} bg-[#fef4d4] text-[#a16207]`;
      case 'NORMAL':
        return `${baseClasses} bg-green-100 text-green-800`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`;
    }
  };
  const creatorName = campaign.creatorName || 'Anonymous';

  return (
    // biome-ignore lint/a11y/useSemanticElements: using div as card is standard
    <div
      role="button"
      tabIndex={0}
      className="group flex flex-col h-full overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md cursor-pointer p-3 pb-5"
      onClick={() => navigate(`/campaigns/${campaign.id}`, { state: navigationState })}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
          navigate(`/campaigns/${campaign.id}`, { state: navigationState });
        }
      }}
    >
      <div className="relative h-[200px] w-full overflow-hidden rounded-xl border border-black/5 bg-gray-100">
        <img
          src={displayImage}
          alt={title}
          className="h-full w-full object-cover transition-transform hover:scale-105"
        />
        <div className="absolute left-3 top-3">{getStatusBadge()}</div>
        {priority && (
          <div className="absolute right-3 top-3">
            <span className={getPriorityBadgeProps(priority)}>{priority}</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-4 px-2">
        <div className="mb-4 flex flex-wrap gap-2">
          {categories && categories.length > 0 ? (
            <>
              {categories
                .slice()
                .sort((a, b) => a.id - b.id)
                .slice(0, 3)
                .map((cat) => (
                  <span
                    key={cat.id}
                    className="text-[11px] font-semibold text-[#4361c2] bg-[#f0f4ff] uppercase tracking-wide px-3 py-1 rounded-full"
                  >
                    {cat.name}
                  </span>
                ))}
              {categories.length > 3 && (
                <span className="text-[11px] font-semibold text-[#4361c2] bg-[#f0f4ff] uppercase tracking-wide px-3 py-1 rounded-full">
                  +{categories.length - 3}
                </span>
              )}
            </>
          ) : (
            <span className="text-[11px] font-semibold text-[#4361c2] bg-[#f0f4ff] uppercase tracking-wide px-3 py-1 rounded-full">
              Community
            </span>
          )}
        </div>

        <div className="relative mb-2 mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-primary/20">
            <div
              className="h-full bg-primary transition-all duration-500 ease-in-out"
              style={{ width: `${progressPercent}%`, borderRadius: '9999px' }}
            />
          </div>
        </div>

        <div className="mb-5 mt-3 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 font-bold text-foreground">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            {formatCurrency(currentRaised)}
          </span>
          <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
            <Target className="h-4 w-4" />
            {formatCurrency(targetGoal)}
          </span>
        </div>

        <div className="mb-6 max-w-full">
          <h3 className="line-clamp-2 text-2xl font-bold leading-snug tracking-tight text-foreground">
            <span className="bg-gradient-to-r from-foreground to-foreground bg-[length:0%_2px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 ease-out group-hover:bg-[length:100%_2px] align-middle">
              {title}
            </span>
            {isFollowed && (
              <Heart className="inline-block ml-2 h-5 w-5 fill-red-500 text-red-500 align-middle -mt-1" />
            )}
          </h3>
        </div>

        <div className="mt-auto space-y-4">
          {metaSlot ?? (
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                  <User className="h-3.5 w-3.5" />
                </div>
                <span className="font-medium text-foreground">{creatorName}</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium text-muted-foreground">
                <svg
                  className="h-4 w-4 opacity-80"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>{getDaysLeftText()}</span>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            {actionSlot ?? (
              <>
                {getDaysLeftText() !== 'Ended' && campaign.status !== 'APPROVED' && (
                  <Button
                    className="group/donate flex-[1.5] bg-primary hover:bg-primary/90 text-white font-semibold shadow-sm h-11"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/campaigns/${campaign.id}/donate`, { state: navigationState });
                    }}
                  >
                    Donate now
                    <svg
                      className="ml-1.5 h-4 w-4 transition-transform duration-300 group-hover/donate:rotate-45"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25"
                      />
                    </svg>
                  </Button>
                )}
                <Button
                  variant="outline"
                  className={`group/follow flex-1 font-semibold border-input h-11 transition-colors ${
                    isFollowed
                      ? 'bg-gray-200 text-foreground border-transparent hover:bg-gray-300'
                      : 'hover:bg-gray-200'
                  }`}
                  disabled={isToggling}
                  onClick={handleToggleFollow}
                >
                  {isFollowed ? (
                    <Bookmark className="w-4 h-4 mr-1.5 fill-current" />
                  ) : (
                    <span className="inline-block transition-transform duration-500 group-hover/follow:rotate-[360deg] mr-1">
                      +
                    </span>
                  )}
                  {isFollowed ? 'Followed' : 'Follow'}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
