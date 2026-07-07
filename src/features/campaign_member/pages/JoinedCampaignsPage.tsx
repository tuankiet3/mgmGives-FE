import DOMPurify from 'dompurify';
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flag,
  LogOut,
  RefreshCw,
  Target,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useJoinedCampaigns, useUnjoinCampaign } from '@/features/campaign_member/hooks/hooks';
import type { JoinedCampaignResponse } from '@/features/campaign_member/types/types';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { ROUTES } from '@/shared/constants/routes';
import { getPriorityClassName, getStatusClassName } from '@/shared/utils/badge';
import { formatCurrency } from '@/shared/utils/currency';
import { formatDate, formatDateTime, formatLabel } from '@/shared/utils/format';
import { filterCardDescription } from '@/shared/utils/html';

const PAGE_SIZE = 10;

const skeletonItems = [
  'joined-campaign-skeleton-1',
  'joined-campaign-skeleton-2',
  'joined-campaign-skeleton-3',
  'joined-campaign-skeleton-4',
  'joined-campaign-skeleton-5',
  'joined-campaign-skeleton-6',
];

export function JoinedCampaignsPage() {
  const [page, setPage] = useState(0);
  const [campaignToLeave, setCampaignToLeave] = useState<JoinedCampaignResponse | null>(null);
  const navigate = useNavigate();

  const {
    data: pageData,
    isLoading,
    isError,
    refetch,
  } = useJoinedCampaigns({ page, size: PAGE_SIZE });
  const unjoinMutation = useUnjoinCampaign();

  const campaigns = pageData?.content ?? [];
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 0;
  const isFirstPage = page === 0;
  const isLastPage = pageData?.last ?? true;

  function handleConfirmLeave() {
    if (!campaignToLeave) return;

    unjoinMutation.mutate(campaignToLeave.campaignId, {
      onSuccess: () => {
        toast.success('Left campaign');
        setCampaignToLeave(null);
        if (campaigns.length === 1 && page > 0) {
          setPage((currentPage) => currentPage - 1);
        }
      },
      onError: () => {
        toast.error('Failed to leave campaign');
      },
    });
  }

  function openCampaignDetail(campaignId: number) {
    navigate(ROUTES.CAMPAIGN_DETAIL.replace(':id', String(campaignId)));
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <div className="h-8 w-64 animate-pulse rounded-md bg-gray-200" />
          <div className="mt-2 h-4 w-80 animate-pulse rounded-md bg-gray-100" />
        </div>
        <div className="space-y-3">
          {skeletonItems.map((item) => (
            <div
              key={item}
              className="flex items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-4">
                <div className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-gray-100" />
                <div className="min-w-0">
                  <div className="h-5 w-56 animate-pulse rounded-md bg-gray-200" />
                  <div className="mt-2 h-4 w-72 animate-pulse rounded-md bg-gray-100" />
                  <div className="mt-3 h-4 w-48 animate-pulse rounded-md bg-gray-100" />
                </div>
              </div>
              <div className="h-9 w-28 shrink-0 animate-pulse rounded-lg bg-gray-100" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-red-100 p-2">
            <AlertCircle className="h-5 w-5 text-red-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-red-900">Failed to load joined campaigns</h2>
            <p className="mt-1 text-sm text-red-700">
              Something went wrong while loading your joined campaigns.
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700"
            >
              <RefreshCw className="h-4 w-4" />
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Joined Campaigns</h1>
          <p className="mt-1 text-sm text-gray-600">Campaigns you are volunteering in.</p>
        </div>
        <p className="text-sm text-gray-500">
          {totalElements} campaign{totalElements === 1 ? '' : 's'}
        </p>
      </div>

      {campaigns.length === 0 ? (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <div className="rounded-full bg-blue-50 p-4">
            <Users className="h-8 w-8 text-blue-600" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-gray-900">No joined campaigns yet</h2>
          <p className="mt-2 max-w-md text-sm text-gray-500">
            Campaigns you volunteer in will appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {campaigns.map((campaign) => (
              <article
                key={campaign.campaignId}
                className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm transition-all hover:border-blue-200 hover:shadow-md lg:flex-row lg:items-center lg:justify-between"
              >
                <button
                  type="button"
                  onClick={() => openCampaignDetail(campaign.campaignId)}
                  className="flex min-w-0 flex-1 cursor-pointer items-start gap-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Users className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-semibold text-gray-900">
                        {campaign.title}
                      </h3>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusClassName(campaign.status)}`}
                      >
                        {formatLabel(campaign.status)}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getPriorityClassName(campaign.priority)}`}
                      >
                        {formatLabel(campaign.priority)}
                      </span>
                      <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                        {formatLabel(campaign.role)}
                      </span>
                    </div>

                    <div
                      className="mt-1 line-clamp-1 text-sm text-gray-500 prose prose-sm max-w-none break-words w-full [&>*]:m-0"
                      // biome-ignore lint/security/noDangerouslySetInnerHtml: Need to render HTML descriptions
                      dangerouslySetInnerHTML={{
                        __html: filterCardDescription(
                          DOMPurify.sanitize(campaign.description || ''),
                        ),
                      }}
                    />

                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-gray-600">
                      <div className="flex items-center gap-1.5">
                        <Target className="h-4 w-4 text-gray-400" />
                        <span>{formatCurrency(campaign.target)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="h-4 w-4 text-gray-400" />
                        <span>
                          {formatDate(campaign.startDate)} – {formatDate(campaign.endDate)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Flag className="h-4 w-4 text-gray-400" />
                        <span>Joined {formatDateTime(campaign.joinedAt)}</span>
                      </div>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={
                    campaign.role === 'CAMPAIGN_ADMIN' ||
                    (unjoinMutation.isPending && unjoinMutation.variables === campaign.campaignId)
                  }
                  title={
                    campaign.role === 'CAMPAIGN_ADMIN' ? 'Campaign admins cannot leave' : undefined
                  }
                  onClick={() => setCampaignToLeave(campaign)}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" />
                  Leave
                </button>
              </article>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-4 py-3">
            <p className="text-sm text-gray-600">
              Page {page + 1} of {Math.max(totalPages, 1)}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isFirstPage}
                onClick={() => setPage((currentPage) => Math.max(currentPage - 1, 0))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <button
                type="button"
                disabled={isLastPage}
                onClick={() => setPage((currentPage) => currentPage + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}

      <Dialog
        isOpen={campaignToLeave !== null}
        onClose={() => setCampaignToLeave(null)}
        title="Leave Campaign"
      >
        <div className="mt-2 text-sm text-gray-500">
          Are you sure you want to leave{' '}
          <span className="font-semibold text-gray-900">"{campaignToLeave?.title}"</span>? You will
          no longer be a volunteer for this campaign.
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => setCampaignToLeave(null)}
            disabled={unjoinMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirmLeave}
            disabled={unjoinMutation.isPending}
          >
            {unjoinMutation.isPending ? 'Leaving...' : 'Leave'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
