import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Coins, EyeOff, Filter, Gift, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
  confirmDonation,
  type DonationStatus,
  type DonationType,
  getAdminDonations,
  rejectDonation,
} from '@/features/donations/api';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { Label } from '@/shared/components/ui/Label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/Table';

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  PENDING: {
    label: 'Pending',
    className: 'bg-amber-100 text-amber-800 hover:bg-amber-100 font-semibold border-0',
  },
  CONFIRMED: {
    label: 'Confirmed',
    className: 'bg-green-100 text-green-800 hover:bg-green-100 font-semibold border-0',
  },
  REJECTED: {
    label: 'Rejected',
    className: 'bg-red-100 text-red-800 hover:bg-red-100 font-semibold border-0',
  },
  FAILED: {
    label: 'Failed',
    className: 'bg-gray-100 text-gray-800 hover:bg-gray-100 font-semibold border-0',
  },
};

export default function AdminDonationManagement() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<DonationStatus | ''>('');
  const [typeFilter, setTypeFilter] = useState<DonationType | ''>('');
  const [page, setPage] = useState(0);
  const [size] = useState(10);

  // Rejection modal state
  const [rejectingDonationId, setRejectingDonationId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Fetch admin donations
  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['adminDonations', statusFilter, typeFilter, page, size],
    queryFn: () =>
      getAdminDonations({
        status: statusFilter || undefined,
        type: typeFilter || undefined,
        page,
        size,
      }),
    staleTime: 5000,
  });

  const donations = response?.result?.content || [];
  const totalPages = response?.result?.totalPages || 0;
  const totalElements = response?.result?.totalElements || 0;

  // Confirm Mutation
  const confirmMutation = useMutation({
    mutationFn: (id: number) => confirmDonation(id),
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Donation confirmed successfully!');
        queryClient.invalidateQueries({ queryKey: ['adminDonations'] });
      } else {
        toast.error(res.message || 'Failed to confirm donation.');
      }
    },
    onError: (err) => {
      const errMsg = err instanceof Error ? err.message : 'Error occurred while confirming.';
      toast.error(errMsg);
    },
  });

  // Reject Mutation
  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => rejectDonation(id, reason),
    onSuccess: (res) => {
      if (res.success) {
        toast.success('Donation rejected successfully!');
        setRejectingDonationId(null);
        setRejectReason('');
        queryClient.invalidateQueries({ queryKey: ['adminDonations'] });
      } else {
        toast.error(res.message || 'Failed to reject donation.');
      }
    },
    onError: (err) => {
      const errMsg = err instanceof Error ? err.message : 'Error occurred while rejecting.';
      toast.error(errMsg);
    },
  });

  const handleConfirm = (id: number) => {
    confirmMutation.mutate(id);
  };

  const openRejectModal = (id: number) => {
    setRejectingDonationId(id);
    setRejectReason('');
  };

  const handleRejectSubmit = () => {
    if (!rejectReason.trim()) {
      toast.error('Please enter a rejection reason.');
      return;
    }
    if (rejectingDonationId !== null) {
      rejectMutation.mutate({ id: rejectingDonationId, reason: rejectReason });
    }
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

  const formatVND = (value: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    })
      .format(value)
      .replace(/\s₫/, ' VND');
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex justify-between items-center border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Donation Approvals</h1>
          <p className="text-sm text-gray-500 mt-1">
            Review contributions and verify receipt of money and goods.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => refetch()}
          className="cursor-pointer flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border shadow-sm">
        <div className="flex items-center gap-2 text-sm text-gray-500 font-medium">
          <Filter className="h-4 w-4 text-gray-400" />
          Filters:
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as DonationStatus | '');
            setPage(0);
          }}
          className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="REJECTED">Rejected</option>
          <option value="FAILED">Failed</option>
        </select>

        {/* Type Filter */}
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as DonationType | '');
            setPage(0);
          }}
          className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer"
        >
          <option value="">All Types</option>
          <option value="MONEY">Money</option>
          <option value="GOODS">Goods / Items</option>
        </select>

        <span className="text-xs text-gray-400 ml-auto">Found {totalElements} contributions</span>
      </div>

      {/* Main Table */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 border rounded-2xl bg-white space-y-3">
          <div className="h-8 w-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-gray-500">Loading contributions...</p>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center py-16 border rounded-2xl bg-white text-center p-6">
          <ShieldAlert className="h-10 w-10 text-red-500 mb-3" />
          <h3 className="font-semibold text-gray-900">Failed to load donations</h3>
          <p className="text-sm text-gray-500 mt-1 mb-4">
            An error occurred while fetching system data.
          </p>
          <Button variant="outline" onClick={() => refetch()} className="cursor-pointer">
            Retry
          </Button>
        </div>
      ) : donations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 border rounded-2xl bg-white text-center p-6">
          <Coins className="h-12 w-12 text-gray-300 mb-2" />
          <h3 className="font-semibold text-gray-900">No donations found</h3>
          <p className="text-sm text-gray-500 mt-1">
            There are no donations matching your filter criteria.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="border rounded-xl overflow-hidden bg-white shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50/75">
                  <TableHead className="font-semibold text-gray-700">Donor</TableHead>
                  <TableHead className="font-semibold text-gray-700">Campaign</TableHead>
                  <TableHead className="font-semibold text-gray-700">Type</TableHead>
                  <TableHead className="font-semibold text-gray-700">Contribution</TableHead>
                  <TableHead className="font-semibold text-gray-700">
                    Ref / Transaction ID
                  </TableHead>
                  <TableHead className="font-semibold text-gray-700">Submitted At</TableHead>
                  <TableHead className="font-semibold text-gray-700">Status</TableHead>
                  <TableHead className="font-semibold text-gray-700 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {donations.map((donation) => {
                  const badge = STATUS_BADGES[donation.status] || {
                    label: donation.status,
                    className: '',
                  };
                  return (
                    <TableRow key={donation.id} className="hover:bg-gray-50/50">
                      <TableCell className="font-medium text-gray-900">
                        <div className="flex flex-col">
                          <span>{donation.isAnonymous ? 'Anonymous' : donation.userName}</span>
                          <span className="text-xs text-gray-400 font-normal truncate max-w-[150px]">
                            {donation.isAnonymous ? (
                              <span className="flex items-center gap-1 text-[10px]">
                                <EyeOff className="h-3 w-3" /> Anonymous
                              </span>
                            ) : (
                              donation.userEmail
                            )}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-900 font-medium">
                        {donation.campaignName}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-sm text-gray-600">
                          {donation.type === 'MONEY' ? (
                            <>
                              <Coins className="h-4 w-4 text-emerald-500" />
                              Money
                            </>
                          ) : (
                            <>
                              <Gift className="h-4 w-4 text-indigo-500" />
                              Goods
                            </>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {donation.type === 'MONEY' ? (
                          <span className="font-semibold text-gray-950">
                            {formatVND(donation.amount)}
                          </span>
                        ) : (
                          <span
                            className="text-gray-600 text-sm line-clamp-1 max-w-[150px]"
                            title={donation.detail}
                          >
                            {donation.detail}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm font-mono text-gray-500">
                        {donation.transactionId || '—'}
                      </TableCell>
                      <TableCell className="text-xs text-gray-500">
                        {formatDate(donation.createdAt)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-0.5 items-start">
                          <Badge className={badge.className}>{badge.label}</Badge>
                          {donation.status === 'CONFIRMED' && donation.confirmedByName && (
                            <span className="text-[10px] text-gray-400">
                              By: {donation.confirmedByName}
                            </span>
                          )}
                          {donation.status === 'REJECTED' && donation.rejectReason && (
                            <span
                              className="text-[10px] text-red-600 max-w-[120px] truncate"
                              title={donation.rejectReason}
                            >
                              Reason: {donation.rejectReason}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {donation.status === 'PENDING' ? (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleConfirm(donation.id)}
                              className="h-8 w-8 p-0 text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200 cursor-pointer"
                              title="Confirm Donation"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openRejectModal(donation.id)}
                              className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200 cursor-pointer"
                              title="Reject Donation"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Simple Pagination controls */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center px-2 py-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(p - 1, 0))}
                disabled={page === 0}
                className="cursor-pointer"
              >
                Previous
              </Button>
              <span className="text-xs text-gray-500">
                Page {page + 1} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(p + 1, totalPages - 1))}
                disabled={page === totalPages - 1}
                className="cursor-pointer"
              >
                Next
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Reject Reason Dialog */}
      <Dialog
        isOpen={rejectingDonationId !== null}
        onClose={() => setRejectingDonationId(null)}
        title="Reject Contribution"
      >
        <div className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="reason">
              Reason for Rejection <span className="text-red-500">*</span>
            </Label>
            <textarea
              id="reason"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Invalid transaction reference, shipping tracking code doesn't exist..."
              className="flex w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-4 border-t mt-6">
            <Button
              variant="outline"
              onClick={() => setRejectingDonationId(null)}
              disabled={rejectMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRejectSubmit}
              disabled={rejectMutation.isPending}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {rejectMutation.isPending ? 'Rejecting...' : 'Confirm Reject'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
