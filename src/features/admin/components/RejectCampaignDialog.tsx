import { useState } from 'react';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import type { AdminCampaignResponse } from '../types';

interface RejectCampaignDialogProps {
  isOpen: boolean;
  onClose: () => void;
  campaign: AdminCampaignResponse | null;
  onConfirm: (campaignId: number, reason: string) => void;
}

export default function RejectCampaignDialog({
  isOpen,
  onClose,
  campaign,
  onConfirm,
}: RejectCampaignDialogProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const handleClose = () => {
    setReason('');
    setError('');
    onClose();
  };

  const handleSubmit = () => {
    if (!reason.trim()) {
      setError('Rejection reason is required');
      return;
    }
    if (reason.trim().length > 1000) {
      setError('Rejection reason must not exceed 1000 characters');
      return;
    }
    if (campaign) {
      onConfirm(campaign.id, reason.trim());
      handleClose();
    }
  };

  return (
    <Dialog isOpen={isOpen} onClose={handleClose} title="Reject Campaign">
      <div className="mt-2">
        <p className="text-sm text-gray-500">
          Are you sure you want to reject the campaign{' '}
          <span className="font-semibold text-gray-900">"{campaign?.title}"</span>? Please provide a
          reason for the rejection.
        </p>
      </div>

      <div className="mt-4">
        <label htmlFor="rejection-reason" className="block text-sm font-medium text-gray-700 mb-1">
          Rejection Reason <span className="text-red-500">*</span>
        </label>
        <textarea
          id="rejection-reason"
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-colors resize-none"
          placeholder="Explain why this campaign is being rejected..."
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            if (error) setError('');
          }}
        />
        <div className="flex justify-between mt-1">
          {error ? <p className="text-xs text-red-500">{error}</p> : <span />}
          <p className="text-xs text-gray-400">{reason.length}/1000</p>
        </div>
      </div>

      <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
        <Button type="button" variant="outline" onClick={handleClose}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={handleSubmit}
          disabled={!reason.trim()}
        >
          Reject Campaign
        </Button>
      </div>
    </Dialog>
  );
}
