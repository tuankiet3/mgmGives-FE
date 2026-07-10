import DOMPurify from 'dompurify';
import { Heart, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { formatCurrency } from '@/shared/utils/currency';
import { filterCardDescription } from '@/shared/utils/html';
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

  const {
    title,
    description,
    coverImage,
    categories,
    status,
    priority,
    donorsCount,
    volunteersCount,
    endDate,
  } = campaign;

  const targetGoal = campaign.target || 0;
  const currentRaised = campaign.currentRaised || 0;

  const displayImage = getMediaUrl(coverImage);

  const rawPercent = targetGoal > 0 ? (currentRaised / targetGoal) * 100 : 0;
  const progressPercent =
    rawPercent > 0 && rawPercent < 0.01 ? '0.01' : Math.min(100, rawPercent).toFixed(2);

  const getStatusBadge = () => {
    switch (status) {
      case 'APPROVED':
        return <Badge variant="success">Approved</Badge>;
      case 'IN_PROGRESS':
        return <Badge variant="default">In Progress</Badge>;
      case 'COMPLETED':
        return <Badge variant="secondary">Completed</Badge>;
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
    switch (p) {
      case 'URGENT':
        return { variant: 'destructive' as const };
      case 'HIGH':
        return { variant: 'warning' as const };
      case 'NORMAL':
        return { variant: 'success' as const };
      default:
        return { variant: 'secondary' as const };
    }
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: using div as card is standard
    <div
      role="button"
      tabIndex={0}
      className="flex flex-col h-full overflow-hidden rounded-lg border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md cursor-pointer"
      onClick={() => navigate(`/campaigns/${campaign.id}`, { state: navigationState })}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
          navigate(`/campaigns/${campaign.id}`, { state: navigationState });
        }
      }}
    >
      <div className="relative aspect-video w-full overflow-hidden">
        <img
          src={displayImage}
          alt={title}
          className="h-full w-full object-cover transition-transform hover:scale-105"
        />
        <div className="absolute left-3 top-3">{getStatusBadge()}</div>
        {priority && (
          <div className="absolute right-3 top-3">
            <Badge {...getPriorityBadgeProps(priority)} className="shadow-sm backdrop-blur-sm">
              {priority}
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex flex-wrap gap-1">
          {categories && categories.length > 0 ? (
            <>
              {categories
                .slice()
                .sort((a, b) => a.id - b.id)
                .slice(0, 3)
                .map((cat) => (
                  <span
                    key={cat.id}
                    className="text-[10px] font-semibold text-primary uppercase tracking-wider bg-primary/10 px-2 py-0.5 rounded-full"
                  >
                    {cat.name}
                  </span>
                ))}
              {categories.length > 3 && (
                <span className="text-[10px] font-semibold text-primary uppercase tracking-wider bg-primary/10 px-2 py-0.5 rounded-full">
                  etc
                </span>
              )}
            </>
          ) : (
            <span className="text-[10px] font-semibold text-primary uppercase tracking-wider bg-primary/10 px-2 py-0.5 rounded-full">
              Community
            </span>
          )}
        </div>

        <h3 className="mb-2 line-clamp-1 text-xl font-semibold tracking-tight text-foreground">
          {title}
        </h3>

        <div
          className="mb-4 line-clamp-2 flex-1 text-sm text-muted-foreground prose prose-sm max-w-none break-words w-full [&>*]:m-0"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Need to render HTML descriptions
          dangerouslySetInnerHTML={{
            __html: filterCardDescription(DOMPurify.sanitize(description || '')),
          }}
        />

        <div className="mt-auto space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm font-medium gap-2">
              <span
                className="text-emerald-600 font-semibold truncate"
                title={formatCurrency(currentRaised)}
              >
                {formatCurrency(currentRaised)}
              </span>
              <span
                className="text-muted-foreground font-normal truncate text-right"
                title={`of ${formatCurrency(targetGoal)}`}
              >
                of {formatCurrency(targetGoal)}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full bg-primary transition-all duration-500 ease-in-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            {metaSlot ?? (
              <div className="flex items-center justify-between text-xs text-muted-foreground font-medium pt-0.5">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <Heart className="h-3.5 w-3.5 opacity-70 shrink-0" />
                    <span>{donorsCount} donors</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 opacity-70 shrink-0" />
                    <span>{volunteersCount || 0} volunteers</span>
                  </div>
                </div>
                <span>{getDaysLeftText()}</span>
              </div>
            )}
          </div>
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/campaigns/${campaign.id}`, { state: navigationState });
              }}
            >
              View details
            </Button>
            {actionSlot ??
              (getDaysLeftText() !== 'Ended' && (
                <Button
                  variant="default"
                  className="flex-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/campaigns/${campaign.id}/donate`, { state: navigationState });
                  }}
                >
                  Donate
                </Button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
