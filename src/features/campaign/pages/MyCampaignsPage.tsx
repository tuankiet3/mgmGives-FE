import DOMPurify from 'dompurify';
import {
  AlertTriangle,
  Calendar,
  Edit3,
  ExternalLink,
  FileText,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthUser } from '@/features/auth/hooks';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { ROUTES } from '@/shared/constants/routes';
import { filterCardDescription } from '@/shared/utils/html';
import { FinalPostEditorDialog } from '../components/FinalPostEditorDialog';
import { useCampaignsQuery, useDeleteCampaignMutation } from '../hooks/useCampaigns';
import type { CampaignPriority, CampaignResponse, CampaignStatus } from '../types';

const STATUS_CONFIG: Record<
  CampaignStatus,
  {
    label: string;
    variant: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning';
  }
> = {
  DRAFT: { label: 'Draft', variant: 'secondary' },
  PENDING: { label: 'Pending Review', variant: 'warning' },
  APPROVED: { label: 'Approved', variant: 'success' },
  IN_PROGRESS: { label: 'In Progress', variant: 'default' },
  REJECTED: { label: 'Rejected', variant: 'destructive' },
  COMPLETED: { label: 'Completed', variant: 'success' },
};

const PRIORITY_CONFIG: Record<
  CampaignPriority,
  {
    label: string;
    variant: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning';
  }
> = {
  LOW: { label: 'Low', variant: 'secondary' },
  NORMAL: { label: 'Normal', variant: 'outline' },
  HIGH: { label: 'High', variant: 'warning' },
  URGENT: { label: 'Urgent', variant: 'destructive' },
};

export default function MyCampaignsPage() {
  const navigate = useNavigate();
  const { data: user } = useAuthUser();

  const {
    data: pageData,
    isLoading,
    isError,
    error,
    refetch,
  } = useCampaignsQuery({ userId: user?.id }, { enabled: !!user?.id });
  const deleteCampaignMutation = useDeleteCampaignMutation();
  const [campaignToDelete, setCampaignToDelete] = useState<CampaignResponse | null>(null);
  const [finalReportCampaign, setFinalReportCampaign] = useState<CampaignResponse | null>(null);

  const campaigns = pageData?.content || [];

  const handleOpenCreateModal = () => {
    navigate(ROUTES.CREATE_CAMPAIGN);
  };

  const handleOpenEditModal = (campaign: CampaignResponse) => {
    navigate(ROUTES.EDIT_CAMPAIGN.replace(':id', String(campaign.id)));
  };

  const handleDeleteConfirm = () => {
    if (campaignToDelete) {
      deleteCampaignMutation.mutate(campaignToDelete.id, {
        onSuccess: () => {
          toast.success('Campaign deleted successfully!');
          setCampaignToDelete(null);
          refetch();
        },
        onError: (err) => {
          toast.error(err.message || 'Failed to delete campaign');
        },
      });
    }
  };

  const formatCurrency = (value?: number | null) => {
    if (value === undefined || value === null) return 'Not set';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
  };

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'Not set';
    return new Date(dateStr).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header Area */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Campaigns</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage your campaign ideas, view draft states, and submit proposals for review.
          </p>
        </div>
        <Button
          onClick={handleOpenCreateModal}
          className="flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="h-4.5 w-4.5" />
          Create Campaign Idea
        </Button>
      </div>

      {/* Campaign Listing */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-400">Loading your campaigns...</p>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center h-80 bg-red-50/50 border border-red-100 rounded-2xl p-8 text-center space-y-4">
          <AlertTriangle className="h-12 w-12 text-red-500" />
          <h2 className="text-lg font-semibold text-red-900">Failed to load campaigns</h2>
          <p className="text-sm text-red-600 max-w-sm leading-relaxed">
            {error?.message || 'Something went wrong while fetching your campaigns.'}
          </p>
          <Button onClick={() => refetch()} variant="outline" className="cursor-pointer">
            Retry
          </Button>
        </div>
      ) : campaigns.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-80 bg-white border border-dashed border-gray-200 rounded-2xl p-8 text-center">
          <CompassIcon className="h-12 w-12 text-gray-400 mb-4" />
          <h2 className="text-lg font-semibold text-gray-900">No campaigns found</h2>
          <p className="text-sm text-gray-500 max-w-sm mt-1 mb-6">
            You haven't submitted any campaign ideas yet. Propose a cause you care about to start
            making a real impact.
          </p>
          <Button onClick={handleOpenCreateModal}>Propose a Campaign</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((c) => {
            const cfg = STATUS_CONFIG[c.status];
            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col h-full"
              >
                {c.coverImageUrl && (
                  <div className="h-40 w-full overflow-hidden border-b border-gray-50 bg-gray-50">
                    <img
                      src={`${import.meta.env.VITE_API_URL}/media/${c.coverImageUrl}`}
                      alt={c.title}
                      className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </div>
                )}
                {/* Header Info */}
                <div className="p-4 flex-1 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <h3
                      className="font-bold text-gray-900 text-base leading-snug line-clamp-1"
                      title={c.title}
                    >
                      {c.title}
                    </h3>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <Badge variant={cfg.variant}>{cfg.label}</Badge>
                      <Badge
                        variant={PRIORITY_CONFIG[c.priority || 'NORMAL']?.variant || 'secondary'}
                      >
                        {PRIORITY_CONFIG[c.priority || 'NORMAL']?.label || 'Normal'}
                      </Badge>
                    </div>
                  </div>

                  {c.description && (
                    <div
                      className="text-sm text-gray-500 line-clamp-2 leading-relaxed prose prose-sm max-w-none break-words w-full [&>*]:m-0"
                      // biome-ignore lint/security/noDangerouslySetInnerHtml: Need to render HTML descriptions
                      dangerouslySetInnerHTML={{
                        __html: filterCardDescription(DOMPurify.sanitize(c.description)),
                      }}
                    />
                  )}

                  {/* Details Grid */}
                  <div className="space-y-2 pt-2 text-xs text-gray-600 border-t border-gray-50">
                    <div className="flex items-center gap-1.5">
                      <PiggyBank className="h-4 w-4 text-gray-400 shrink-0" />
                      <span>{formatCurrency(c.target)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-gray-400 shrink-0" />
                      <span>
                        {formatDate(c.startDate)} - {formatDate(c.endDate)}
                      </span>
                    </div>
                  </div>

                  {/* Categories Row */}
                  {c.categories && c.categories.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {c.categories.map((cat) => (
                        <span
                          key={cat.id}
                          className="bg-gray-100 text-gray-700 text-[10px] font-medium px-2 py-0.5 rounded"
                        >
                          {cat.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Rejection Alert Banner */}
                  {c.status === 'REJECTED' && c.rejectionReason && (
                    <div className="flex items-start gap-2 bg-red-50/50 border border-red-100 rounded-xl p-3 text-xs text-red-700 mt-2">
                      <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                      <div className="space-y-0.5">
                        <p className="font-semibold">Rejection Feedback:</p>
                        <p className="leading-relaxed italic">"{c.rejectionReason}"</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer Controls */}
                <div className="px-4 py-3 bg-gray-50/50 border-t border-gray-100 flex flex-col gap-2 shrink-0">
                  <div className="text-xs text-gray-400">Created {formatDate(c.createdAt)}</div>
                  {c.status === 'COMPLETED' ? (
                    <div className="flex items-center justify-between gap-2 flex-wrap w-full">
                      <div className="flex items-center gap-2">
                        {/* Edit button (based on isEditable for admins) */}
                        {c.isEditable && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenEditModal(c)}
                            className="flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit / Submit
                          </Button>
                        )}

                        {/* View Details button */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            navigate(`/campaigns/${c.id}`, { state: { from: 'my-campaigns' } })
                          }
                          className="flex items-center gap-1 cursor-pointer"
                        >
                          View Details
                        </Button>
                      </div>

                      {c.resultPosted ? (
                        <Button
                          size="sm"
                          onClick={() =>
                            navigate(ROUTES.CAMPAIGN_RESULT.replace(':id', String(c.id)))
                          }
                          className="flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          View Report
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => setFinalReportCampaign(c)}
                          className="flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5 shrink-0" />
                          Post Report
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-start gap-2 flex-wrap w-full">
                      {/* Delete button (DRAFT or REJECTED status) */}
                      {(c.status === 'DRAFT' || c.status === 'REJECTED') && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCampaignToDelete(c);
                          }}
                          disabled={deleteCampaignMutation.isPending}
                          className="flex items-center gap-1 cursor-pointer text-red-500 border-red-200 hover:text-red-700 hover:bg-red-50 transition-colors"
                          title="Delete Campaign"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      )}

                      {/* Edit button (based on isEditable) */}
                      {c.isEditable && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEditModal(c)}
                          className="flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit / Submit
                        </Button>
                      )}

                      {/* View Details button */}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          navigate(`/campaigns/${c.id}`, { state: { from: 'my-campaigns' } })
                        }
                        className="flex items-center gap-1 cursor-pointer"
                      >
                        View Details
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Final Report Editor Dialog */}
      {finalReportCampaign && (
        <FinalPostEditorDialog
          isOpen
          onClose={() => setFinalReportCampaign(null)}
          campaign={finalReportCampaign}
        />
      )}

      {/* Delete Confirmation Modal */}
      <Dialog
        isOpen={campaignToDelete !== null}
        onClose={() => setCampaignToDelete(null)}
        title="Delete Campaign"
      >
        <div className="mt-2">
          <p className="text-sm text-gray-500 leading-relaxed">
            Are you sure you want to delete the campaign{' '}
            <span className="font-semibold text-gray-900">"{campaignToDelete?.title}"</span>? This
            action cannot be undone.
          </p>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <Button type="button" variant="outline" onClick={() => setCampaignToDelete(null)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDeleteConfirm}
            disabled={deleteCampaignMutation.isPending}
          >
            {deleteCampaignMutation.isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function CompassIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <title>Compass</title>
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}
