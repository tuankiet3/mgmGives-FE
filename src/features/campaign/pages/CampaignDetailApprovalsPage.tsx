import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Coins,
  EyeOff,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';

import { useAuthUser } from '@/features/auth/hooks';
import { useCampaignDetails } from '@/features/campaign/hooks';
import { useDashboardSocket } from '@/features/dashboard/hooks/useDashboardSocket';
import {
  confirmCampaignDonation,
  getCampaignDonations,
  rejectCampaignDonation,
} from '@/features/donations/api';
import { donationQueryKeys } from '@/features/donations/constants/queryKeys';
import type { DonationResponseData } from '@/features/donations/types/types';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { ROUTES } from '@/shared/constants/routes';
import NotFoundPage from '@/shared/layouts/NotFoundPage';

const PAGE_SIZE = 10;

export default function CampaignDetailApprovalsPage() {
  const { id } = useParams<{ id: string }>();
  const campaignId = Number(id);
  const queryClient = useQueryClient();
  const { data: user, isLoading: isLoadingUser } = useAuthUser();

  useDashboardSocket(() => {
    if (campaignId) {
      queryClient.invalidateQueries({
        queryKey: ['campaignPendingDonations', campaignId],
      });
      queryClient.invalidateQueries({
        queryKey: donationQueryKeys.campaignDonations(campaignId),
      });
    }
  });

  const { data: response, isLoading: isLoadingCampaign } = useCampaignDetails(id || '');
  const campaign = response?.result;

  const isSystemAdmin = user?.role === 'ADMIN';
  const isCampaignCreator = campaign?.creatorId && user?.id === campaign.creatorId;
  const isCampaignMemberAdmin = campaign?.roleInCampaign === 'CAMPAIGN_ADMIN';
  const isCampaignAdmin =
    isSystemAdmin || !!isCampaignCreator || isCampaignMemberAdmin || !!campaign?.campaignAdmin;

  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [selectedDonation, setSelectedDonation] = useState<DonationResponseData | null>(null);
  const [rejectDonationItem, setRejectDonationItem] = useState<DonationResponseData | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Fetch campaign donations (contains PENDING and SUCCESSFUL)
  const {
    data: donations = [],
    isLoading: isLoadingDonations,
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
    enabled: !!campaignId && isCampaignAdmin,
  });

  // Filter for PENDING donations only
  const pendingDonations = donations.filter((d) => d.status === 'PENDING' && d.type === 'MONEY');

  const confirmMutation = useMutation({
    mutationFn: (id: number) => confirmCampaignDonation(id),
    onSuccess: () => {
      toast.success('Donation approved successfully!');
      queryClient.invalidateQueries({ queryKey: ['campaignPendingDonations', campaignId] });
      queryClient.invalidateQueries({ queryKey: donationQueryKeys.campaignDonations(campaignId) });
      queryClient.invalidateQueries({ queryKey: ['campaign', String(campaignId)] });
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      setSelectedDonation(null);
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
      setRejectDonationItem(null);
      setRejectReason('');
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
      .format(isNaN(num) ? 0 : num)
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

  if (isLoadingCampaign || isLoadingUser) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col items-center justify-center min-h-[400px]">
        <div className="h-10 w-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-sm text-gray-500 font-medium">Loading campaign details...</p>
      </div>
    );
  }

  if (!campaign) {
    return (
      <NotFoundPage
        title="Campaign Not Found"
        description="The campaign you are looking for does not exist or has been removed."
        backTo={ROUTES.CAMPAIGNS}
        backToText="Back to Campaigns"
      />
    );
  }

  if (!isCampaignAdmin) {
    return (
      <NotFoundPage
        title="Access Denied"
        description="You do not have administrative permissions to review manual donations for this campaign."
        backTo={ROUTES.CAMPAIGN_DETAIL.replace(':id', String(campaignId))}
        backToText="Back to Campaign"
      />
    );
  }

  // Frontend Pagination Logic
  const totalPages = Math.max(1, Math.ceil(filteredPending.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedDonations = filteredPending.slice(startIndex, startIndex + PAGE_SIZE);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Breadcrumb / Back Navigation */}
      <div className="flex items-center gap-3">
        <Link
          to={ROUTES.CAMPAIGN_DETAIL.replace(':id', String(campaignId))}
          className="inline-flex items-center gap-1 text-sm font-semibold text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Campaign
        </Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm font-semibold text-gray-800">Donation Approvals</span>
      </div>

      {/* Header Info */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_12px_38px_rgba(0,0,0,0.03)] border border-gray-100/75 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Donation Approvals
          </h1>
          <p className="text-sm text-gray-500 mt-1 font-medium font-sans">
            Campaign: <span className="text-primary font-bold">{campaign.title}</span>
          </p>
        </div>
        <div className="bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4 shrink-0 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-emerald-100/60 flex items-center justify-center text-emerald-600 font-bold shrink-0">
            <Coins className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider">
              Pending Count
            </p>
            <p className="text-xl font-black text-gray-900 leading-none mt-1">
              {pendingDonations.length} transfers
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_12px_38px_rgba(0,0,0,0.03)] border border-gray-100/75 space-y-5">
        {/* Search Toolbar */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 px-4 py-3 rounded-xl max-w-md">
          <Search className="h-4.5 w-4.5 text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Search by donor name or transaction ID..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="bg-transparent border-0 text-sm focus:outline-none w-full text-gray-800 placeholder-gray-400"
          />
        </div>

        {isLoadingDonations ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-slate-100 shadow-xs space-y-3">
            <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm text-gray-500 font-medium animate-pulse">
              Checking manual transfers...
            </p>
          </div>
        ) : isError ? (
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
        ) : pendingDonations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center bg-gradient-to-br from-emerald-50/20 to-teal-50/10 rounded-2xl border border-emerald-100/50 p-8 shadow-2xs">
            <div className="h-12 w-12 rounded-full bg-emerald-100/70 flex items-center justify-center mb-4">
              <Sparkles className="h-6 w-6 text-emerald-600 animate-bounce" />
            </div>
            <h3 className="font-bold text-gray-900 text-lg">All Caught Up!</h3>
            <p className="text-sm text-gray-500 mt-1 max-w-sm">
              No pending manual QR transfers require verification. Everything looks clear!
            </p>
          </div>
        ) : (
          <div className="border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-100">
                <thead className="bg-slate-50/75">
                  <tr>
                    <th className="px-3 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Donor
                    </th>
                    <th className="px-3 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Contribution
                    </th>
                    <th className="px-3 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Transaction ID
                    </th>
                    <th className="px-3 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                      Submitted At
                    </th>
                    <th className="px-3 py-3.5 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">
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
                    paginatedDonations.map((donation) => (
                      <tr
                        key={donation.id}
                        className="hover:bg-slate-50/40 transition-colors duration-150"
                      >
                        <td className="px-3 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                          <div className="flex flex-col">
                            <span>{donation.isAnonymous ? 'Anonymous' : donation.donorName}</span>
                            {donation.isAnonymous && (
                              <span className="text-[10px] text-gray-400 font-normal flex items-center gap-1 mt-0.5">
                                <EyeOff className="h-3 w-3" /> Hidden from public lists
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-sm font-bold text-emerald-600">
                          <span className="flex items-center gap-1.5">
                            <Coins className="h-4 w-4 text-emerald-500 shrink-0" />
                            {donation.amount != null ? formatVND(donation.amount) : '—'}
                          </span>
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-sm text-gray-600 font-mono">
                          {donation.transactionId ? (
                            <div className="flex items-center gap-2">
                              <span className="bg-slate-100/70 border border-slate-200/50 px-2 py-0.5 rounded text-xs select-all">
                                {donation.transactionId}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(donation.id, donation.transactionId || '')
                                }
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
                        <td className="px-3 py-3 whitespace-nowrap text-xs text-gray-400">
                          {formatDate(donation.createdAt)}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-right text-sm font-medium">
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

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 sm:px-6 bg-slate-50/50">
                <div className="flex flex-1 justify-between sm:hidden">
                  <Button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safePage === 1}
                    variant="outline"
                    size="sm"
                  >
                    Previous
                  </Button>
                  <Button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage === totalPages}
                    variant="outline"
                    size="sm"
                  >
                    Next
                  </Button>
                </div>
                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs text-gray-500 font-medium">
                      Showing <span className="font-semibold text-gray-900">{startIndex + 1}</span>{' '}
                      to{' '}
                      <span className="font-semibold text-gray-900">
                        {Math.min(safePage * PAGE_SIZE, filteredPending.length)}
                      </span>{' '}
                      of{' '}
                      <span className="font-semibold text-gray-900">{filteredPending.length}</span>{' '}
                      results
                    </p>
                  </div>
                  <div>
                    <nav
                      className="isolate inline-flex -space-x-px rounded-xl shadow-2xs gap-1.5 animate-fade-in"
                      aria-label="Pagination"
                    >
                      <Button
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        disabled={safePage === 1}
                        variant="outline"
                        size="icon"
                        className="h-8.5 w-8.5 rounded-lg border-slate-200 text-gray-500 hover:text-gray-900 cursor-pointer disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="px-3.5 py-1.5 text-sm font-semibold text-gray-700 bg-white border border-slate-200 rounded-lg">
                        Page {safePage} of {totalPages}
                      </span>
                      <Button
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        disabled={safePage === totalPages}
                        variant="outline"
                        size="icon"
                        className="h-8.5 w-8.5 rounded-lg border-slate-200 text-gray-500 hover:text-gray-900 cursor-pointer disabled:opacity-40"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </nav>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirmation Dialog for Approval */}
      <Dialog
        isOpen={selectedDonation !== null}
        onClose={() => setSelectedDonation(null)}
        title="Confirm Donation Approval"
        className="max-w-md rounded-3xl"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 leading-relaxed font-sans">
            Are you sure you want to approve the donation of{' '}
            <span className="font-bold text-emerald-600">
              {selectedDonation?.amount ? formatVND(selectedDonation.amount) : ''}
            </span>{' '}
            submitted by{' '}
            <span className="font-bold text-gray-900">
              {selectedDonation?.isAnonymous ? 'Anonymous' : selectedDonation?.donorName || ''}
            </span>
            ?
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setSelectedDonation(null)}>
              Cancel
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => {
                if (selectedDonation) {
                  confirmMutation.mutate(selectedDonation.id);
                }
              }}
              disabled={confirmMutation.isPending}
            >
              {confirmMutation.isPending ? 'Confirming...' : 'Approve'}
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Rejection Reason Modal */}
      <Dialog
        isOpen={rejectDonationItem !== null}
        onClose={() => {
          setRejectDonationItem(null);
          setRejectReason('');
        }}
        title="Reject Manual QR Donation"
        className="max-w-md rounded-3xl"
      >
        <div className="space-y-4">
          <div className="text-sm text-gray-600 font-sans leading-relaxed">
            <p>
              You are rejecting the donation of{' '}
              <span className="font-bold text-red-650">
                {rejectDonationItem?.amount ? formatVND(rejectDonationItem.amount) : ''}
              </span>{' '}
              by{' '}
              <span className="font-semibold text-gray-900">
                {rejectDonationItem?.donorName || 'Anonymous'}
              </span>
              .
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Please enter the reason for rejection (e.g., transaction ID not found, mismatch in
              transfer amount). This reason will be sent to the donor.
            </p>
          </div>
          <div className="space-y-1">
            <label
              htmlFor="reject-reason"
              className="text-xs font-bold text-gray-500 uppercase tracking-wide"
            >
              Rejection Reason
            </label>
            <textarea
              id="reject-reason"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Bank transaction not found, or checksum checksum failed..."
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary text-gray-800"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setRejectDonationItem(null);
                setRejectReason('');
              }}
            >
              Cancel
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-700 text-white font-semibold"
              onClick={() => {
                if (rejectDonationItem) {
                  rejectMutation.mutate({
                    id: rejectDonationItem.id,
                    reason: rejectReason.trim(),
                  });
                }
              }}
              disabled={rejectMutation.isPending}
            >
              {rejectMutation.isPending ? 'Rejecting...' : 'Reject Donation'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
