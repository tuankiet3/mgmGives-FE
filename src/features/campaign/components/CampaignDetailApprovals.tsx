import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Clipboard,
  Coins,
  EyeOff,
  Loader2,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  confirmCampaignDonation,
  getCampaignDonations,
  rejectCampaignDonation,
} from '@/features/donations/api';
import { donationQueryKeys } from '@/features/donations/constants/queryKeys';
import type { DonationResponseData } from '@/features/donations/types/types';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';

interface CampaignDetailApprovalsProps {
  campaignId: number;
}

export const CampaignDetailApprovals = ({ campaignId }: CampaignDetailApprovalsProps) => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [selectedDonation, setSelectedDonation] = useState<DonationResponseData | null>(null);
  const [rejectDonationItem, setRejectDonationItem] = useState<DonationResponseData | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Fetch campaign donations (contains PENDING and SUCCESSFUL)
  const {
    data: donations = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['campaignPendingDonations', campaignId],
    queryFn: async () => {
      const res = await getCampaignDonations(campaignId);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load donations.');
      }
      return res.result || [];
    },
    enabled: !!campaignId,
  });

  // Filter for PENDING donations only
  const pendingDonations = donations.filter((d) => d.status === 'PENDING' && d.type === 'MONEY');

  const confirmMutation = useMutation({
    mutationFn: (id: number) => confirmCampaignDonation(id),
    onSuccess: () => {
      toast.success('Donation approved successfully!');
      // Invalidate queries to refresh campaign details, supporters lists, etc.
      queryClient.invalidateQueries({ queryKey: ['campaignPendingDonations', campaignId] });
      queryClient.invalidateQueries({ queryKey: donationQueryKeys.campaignDonations(campaignId) });
      queryClient.invalidateQueries({ queryKey: ['campaign', String(campaignId)] });
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
    onError: (err: unknown) => {
      const error = err as { message?: string };
      toast.error(error.message || 'Failed to approve donation.');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      rejectCampaignDonation(id, reason),
    onSuccess: () => {
      toast.success('Donation rejected successfully!');
      queryClient.invalidateQueries({ queryKey: ['campaignPendingDonations', campaignId] });
      queryClient.invalidateQueries({ queryKey: donationQueryKeys.campaignDonations(campaignId) });
      queryClient.invalidateQueries({ queryKey: ['campaign', String(campaignId)] });
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
    onError: (err: unknown) => {
      const error = err as { message?: string; result?: Record<string, string> };
      const fieldError = error.result ? Object.values(error.result)[0] : undefined;
      toast.error(fieldError || error.message || 'Failed to reject donation.');
    },
  });

  const handleCopy = (id: number, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success('Transaction ID copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredPending = pendingDonations.filter((donation) => {
    const term = searchTerm.toLowerCase();
    const donorName = (donation.donorName || 'Anonymous').toLowerCase();
    const txId = (donation.transactionId || '').toLowerCase();
    return donorName.includes(term) || txId.includes(term);
  });

  const formatVND = (value: number | string) => {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    })
      .format(Number.isNaN(num) ? 0 : num)
      .replace(/\s₫/, ' VND');
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-100 shadow-xs space-y-3">
        <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-gray-500 font-medium animate-pulse">
          Checking manual transfers...
        </p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-16 bg-white border border-slate-100 rounded-2xl text-center p-6 shadow-xs">
        <ShieldAlert className="h-10 w-10 text-red-500 mb-3" />
        <h3 className="font-semibold text-gray-900">Failed to load pending donations</h3>
        <p className="text-sm text-gray-500 mt-1 mb-4">
          An error occurred while fetching campaign data.
        </p>
        <Button variant="outline" onClick={() => refetch()} className="cursor-pointer">
          Retry Check
        </Button>
      </div>
    );
  }

  if (pendingDonations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center bg-gradient-to-br from-emerald-50/20 to-teal-50/10 rounded-2xl border border-emerald-100/50 p-8 shadow-2xs">
        <div className="h-12 w-12 rounded-full bg-emerald-100/70 flex items-center justify-center mb-4">
          <Sparkles className="h-6 w-6 text-emerald-600 animate-bounce" />
        </div>
        <h3 className="font-bold text-gray-900 text-lg">All Caught Up!</h3>
        <p className="text-sm text-gray-500 mt-1 max-w-sm">
          No pending manual QR transfers require verification. Everything looks clear!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-tab-fade">
      {/* Search toolbar */}
      <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 px-3 py-2 rounded-xl">
        <Search className="h-4.5 w-4.5 text-gray-400 shrink-0" />
        <input
          type="text"
          placeholder="Search by donor name or transaction ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-transparent border-0 text-sm focus:outline-none w-full text-gray-800 placeholder-gray-400"
        />
      </div>

      <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100">
            <thead className="bg-slate-50/75">
              <tr>
                <th className="px-3 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Donor
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Contribution
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Transaction ID
                </th>
                <th className="px-3 py-2.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Submitted At
                </th>
                <th className="px-3 py-2.5 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredPending.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-gray-400">
                    No results match your search query.
                  </td>
                </tr>
              ) : (
                filteredPending.map((donation) => (
                  <tr
                    key={donation.id}
                    className="hover:bg-slate-50/40 transition-colors duration-150"
                  >
                    <td className="px-3 py-2.5 whitespace-nowrap text-sm font-medium text-gray-900">
                      <div className="flex flex-col">
                        <span>{donation.isAnonymous ? 'Anonymous' : donation.donorName}</span>
                        {donation.isAnonymous && (
                          <span className="text-[10px] text-gray-400 font-normal flex items-center gap-1 mt-0.5">
                            <EyeOff className="h-3 w-3" /> Hidden from public lists
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-sm font-bold text-emerald-600">
                      <span className="flex items-center gap-1.5">
                        <Coins className="h-4 w-4 text-emerald-500 shrink-0" />
                        {donation.amount != null ? formatVND(donation.amount) : '—'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-sm text-gray-600 font-mono">
                      {donation.transactionId ? (
                        <div className="flex items-center gap-2">
                          <span className="bg-slate-100/70 border border-slate-200/50 px-2 py-0.5 rounded text-xs select-all">
                            {donation.transactionId}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(donation.id, donation.transactionId || '')}
                            className="text-gray-400 hover:text-primary transition-colors cursor-pointer"
                            title="Copy Transaction ID"
                          >
                            {copiedId === donation.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Clipboard className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-xs text-gray-400">
                      {formatDate(donation.createdAt)}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          disabled={confirmMutation.isPending || rejectMutation.isPending}
                          onClick={() => setSelectedDonation(donation)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-1.5 px-3 rounded-xl cursor-pointer"
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={confirmMutation.isPending || rejectMutation.isPending}
                          onClick={() => setRejectDonationItem(donation)}
                          className="border border-red-200 text-red-650 hover:bg-red-50 hover:text-red-700 font-semibold text-xs py-1.5 px-3 rounded-xl cursor-pointer"
                        >
                          Reject
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal */}
      {selectedDonation && (
        <Dialog
          isOpen={!!selectedDonation}
          onClose={() => setSelectedDonation(null)}
          title="Approve Donation"
          className="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-sm text-gray-500 leading-relaxed">
              Are you sure you want to approve this donation? Please verify that the payment has
              arrived in your bank account before confirming.
            </p>

            <div className="bg-slate-50/50 rounded-2xl p-4 space-y-3 border border-slate-100 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Donor Name:</span>
                <span className="text-gray-900 font-semibold">
                  {selectedDonation.isAnonymous ? 'Anonymous' : selectedDonation.donorName}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Donation Amount:</span>
                <span className="text-emerald-600 font-extrabold text-base">
                  {formatVND(selectedDonation.amount || 0)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Transaction ID:</span>
                <span className="text-gray-900 font-mono font-semibold bg-white border border-slate-200/60 px-2 py-0.5 rounded-lg text-xs">
                  {selectedDonation.transactionId || '—'}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setSelectedDonation(null)}
                className="cursor-pointer font-semibold text-gray-700 text-xs px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl"
              >
                Cancel
              </Button>
              <Button
                disabled={confirmMutation.isPending}
                onClick={async () => {
                  await confirmMutation.mutateAsync(selectedDonation.id);
                  setSelectedDonation(null);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-4 py-2 rounded-xl cursor-pointer flex items-center gap-1.5"
              >
                {confirmMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                ) : null}
                Yes, Approve
              </Button>
            </div>
          </div>
        </Dialog>
      )}

      {/* Rejection Modal */}
      {rejectDonationItem && (
        <Dialog
          isOpen={!!rejectDonationItem}
          onClose={() => {
            setRejectDonationItem(null);
            setRejectReason('');
          }}
          title="Reject Donation"
          className="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-sm text-gray-500 leading-relaxed">
              Are you sure you want to reject this donation from{' '}
              <span className="font-semibold text-gray-900">
                {rejectDonationItem.isAnonymous ? 'Anonymous' : rejectDonationItem.donorName}
              </span>{' '}
              of{' '}
              <span className="font-extrabold text-gray-900">
                {formatVND(rejectDonationItem.amount || 0)}
              </span>
              ?
            </p>

            <div className="bg-slate-50/50 rounded-2xl p-4 space-y-3 border border-slate-100 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Donor Name:</span>
                <span className="text-gray-900 font-semibold font-mono">
                  {rejectDonationItem.isAnonymous ? 'Anonymous' : rejectDonationItem.donorName}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Donation Amount:</span>
                <span className="text-red-650 font-extrabold text-base">
                  {formatVND(rejectDonationItem.amount || 0)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500 font-medium">Transaction ID:</span>
                <span className="text-gray-900 font-mono font-semibold bg-white border border-slate-200/60 px-2 py-0.5 rounded-lg text-xs">
                  {rejectDonationItem.transactionId || '—'}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reject-reason" className="block text-xs font-semibold text-gray-600">
                Reason for Rejection
              </label>
              <textarea
                id="reject-reason"
                rows={3}
                placeholder="Enter a reason (e.g. Transaction ID not found, incorrect amount, etc.)..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full text-sm bg-slate-50 border border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder-gray-400"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setRejectDonationItem(null);
                  setRejectReason('');
                }}
                className="cursor-pointer font-semibold text-gray-700 text-xs px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl"
              >
                Cancel
              </Button>
              <Button
                disabled={rejectMutation.isPending}
                onClick={async () => {
                  await rejectMutation.mutateAsync({
                    id: rejectDonationItem.id,
                    reason: rejectReason,
                  });
                  setRejectDonationItem(null);
                  setRejectReason('');
                }}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold text-xs px-4 py-2 rounded-xl cursor-pointer flex items-center gap-1.5"
              >
                {rejectMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                ) : null}
                Yes, Reject
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
};
