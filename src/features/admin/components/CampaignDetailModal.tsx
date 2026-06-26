import { Calendar, PiggyBank, Tag, User } from 'lucide-react';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import type { AdminCampaignResponse, CampaignStatus } from '../types';

const STATUS_LABELS: Record<CampaignStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  IN_PROGRESS: 'In Progress',
  REJECTED: 'Rejected',
  COMPLETED: 'Completed',
};

const getStatusBadgeVariant = (status: CampaignStatus) => {
  switch (status) {
    case 'APPROVED':
      return 'success';
    case 'PENDING':
      return 'warning';
    case 'REJECTED':
      return 'destructive';
    default:
      return 'default';
  }
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
};

interface CampaignDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  campaign: AdminCampaignResponse | null;
  onApprove: (campaign: AdminCampaignResponse) => void;
  onReject: (campaign: AdminCampaignResponse) => void;
}

export default function CampaignDetailModal({
  isOpen,
  onClose,
  campaign,
  onApprove,
  onReject,
}: CampaignDetailModalProps) {
  if (!campaign) return null;

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Campaign Details" className="max-w-2xl">
      <div className="space-y-6">
        {/* Title & Status */}
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-xl font-semibold text-gray-900">{campaign.title}</h2>
          <Badge variant={getStatusBadgeVariant(campaign.status)} className="shrink-0">
            {STATUS_LABELS[campaign.status]}
          </Badge>
        </div>

        {/* Gallery */}
        <div>
          <h3 className="text-sm font-medium text-gray-500 mb-2">Campaign Gallery</h3>
          {campaign.medias && campaign.medias.length > 0 ? (
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-gray-200">
              {campaign.medias.map((media) => {
                const imageUrl =
                  media.url.startsWith('http://') || media.url.startsWith('https://')
                    ? media.url
                    : `${import.meta.env.VITE_API_URL}/media/${media.url}`;
                return (
                  <div
                    key={media.id}
                    className="relative min-w-[200px] h-[130px] rounded-xl overflow-hidden border border-gray-100 shadow-sm bg-gray-50 flex-shrink-0 group"
                  >
                    <img
                      src={imageUrl}
                      alt="Campaign attachment"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        // fallback if image fails to load
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=400';
                      }}
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-center h-24 border border-dashed border-gray-200 rounded-xl bg-gray-50/50 text-sm text-gray-400">
              No images uploaded
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          <h3 className="text-sm font-medium text-gray-500 mb-1">Description</h3>
          <p className="text-sm text-gray-700 whitespace-pre-wrap">{campaign.description}</p>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4 text-gray-400" />
            <div>
              <span className="text-gray-500">Submitter: </span>
              <span className="font-medium text-gray-900">{campaign.creatorName}</span>
              <div className="text-xs text-gray-400">{campaign.creatorEmail}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <PiggyBank className="h-4 w-4 text-gray-400 shrink-0" />
            <div>
              <span className="text-gray-500">Goal: </span>
              <span className="font-medium text-gray-900">{formatCurrency(campaign.target)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-gray-400" />
            <div>
              <span className="text-gray-500">Start: </span>
              <span className="font-medium text-gray-900">{formatDate(campaign.startDate)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-gray-400" />
            <div>
              <span className="text-gray-500">End: </span>
              <span className="font-medium text-gray-900">{formatDate(campaign.endDate)}</span>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Tag className="h-4 w-4 text-gray-400" />
            <h3 className="text-sm font-medium text-gray-500">Categories</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {campaign.categories.map((cat) => (
              <Badge key={cat.id} variant="outline">
                {cat.name}
              </Badge>
            ))}
          </div>
        </div>

        {/* Priority */}
        <div className="text-sm">
          <span className="text-gray-500">Priority: </span>
          <Badge
            variant={
              campaign.priority === 'URGENT' || campaign.priority === 'HIGH'
                ? 'destructive'
                : campaign.priority === 'MEDIUM'
                  ? 'warning'
                  : 'secondary'
            }
          >
            {campaign.priority}
          </Badge>
        </div>

        {/* Rejection Reason (if rejected) */}
        {campaign.status === 'REJECTED' && campaign.rejectionReason && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h3 className="text-sm font-medium text-red-800 mb-1">Rejection Reason</h3>
            <p className="text-sm text-red-700">{campaign.rejectionReason}</p>
          </div>
        )}

        {/* Approval Info (if approved) */}
        {campaign.status === 'APPROVED' && campaign.approvedAt && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
            <h3 className="text-sm font-medium text-emerald-800 mb-1">Approved</h3>
            <p className="text-sm text-emerald-700">
              Approved on {formatDate(campaign.approvedAt)}
              {campaign.approvedByName && ` by ${campaign.approvedByName}`}
            </p>
          </div>
        )}

        {/* Submission Date */}
        <div className="text-xs text-gray-400">Submitted on {formatDate(campaign.createdAt)}</div>

        {/* Action Buttons (only for PENDING campaigns) */}
        {campaign.status === 'PENDING' && (
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => {
                onReject(campaign);
                onClose();
              }}
              className="text-rose-600 border-rose-200 hover:bg-rose-50"
            >
              Reject
            </Button>
            <Button
              onClick={() => {
                onApprove(campaign);
                onClose();
              }}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Approve
            </Button>
          </div>
        )}
      </div>
    </Dialog>
  );
}
