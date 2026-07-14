import { useQuery } from '@tanstack/react-query';
import { Coins, EyeOff, Filter, Gift, RefreshCw, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useDashboardSocket } from '@/features/dashboard/hooks/useDashboardSocket';
import {
  type DonationStatus,
  type DonationType,
  getAdminDonations,
} from '@/features/donations/api';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/Table';
import { useDebounce } from '@/shared/hooks';

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  SUCCESSFUL: {
    label: 'Successful',
    className: 'bg-green-100 text-green-800 hover:bg-green-100 font-semibold border-0',
  },
  FAILED: {
    label: 'Cancelled',
    className: 'bg-gray-100 text-gray-800 hover:bg-gray-100 font-semibold border-0',
  },
  REJECTED: {
    label: 'Rejected',
    className: 'bg-rose-100 text-rose-800 hover:bg-rose-100 font-semibold border-0',
  },
  PENDING: {
    label: 'Pending',
    className: 'bg-amber-100 text-amber-800 hover:bg-amber-100 font-semibold border-0',
  },
};

export default function AdminDonationManagement() {
  const [statusFilter, setStatusFilter] = useState<DonationStatus | ''>('');
  const [typeFilter, setTypeFilter] = useState<DonationType | ''>('');
  const [searchFilter, setSearchFilter] = useState('');
  const [page, setPage] = useState(0);
  const [size] = useState(10);

  const debouncedSearch = useDebounce(searchFilter, 500);

  // Fetch admin donations
  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['adminDonations', statusFilter, typeFilter, debouncedSearch, page, size],
    queryFn: () =>
      getAdminDonations({
        status: statusFilter || undefined,
        type: typeFilter || undefined,
        search: debouncedSearch || undefined,
        page,
        size,
      }),
    staleTime: 5000,
  });

  // Subscribe to real-time update events via WebSocket
  useDashboardSocket(() => {
    refetch();
  });

  const donations = response?.result?.content || [];
  const totalPages = response?.result?.totalPages || 0;
  const totalElements = response?.result?.totalElements || 0;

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
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Donation Management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage and monitor all donations across the system.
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
          <option value="SUCCESSFUL">Successful</option>
          <option value="FAILED">Cancelled</option>
          <option value="REJECTED">Rejected</option>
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
          <option value="GOODS">Goods</option>
        </select>

        {/* Search Filter */}
        <input
          type="text"
          placeholder="Search donor, campaign, or ref ID..."
          value={searchFilter}
          onChange={(e) => {
            setSearchFilter(e.target.value);
            setPage(0);
          }}
          className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 w-full sm:w-80"
        />

        {/* Clear Filters */}
        {statusFilter || typeFilter || searchFilter ? (
          <Button
            variant="ghost"
            onClick={() => {
              setStatusFilter('');
              setTypeFilter('');
              setSearchFilter('');
              setPage(0);
            }}
            className="text-xs text-red-500 hover:text-red-700 hover:bg-red-50 cursor-pointer h-9 px-3"
          >
            Clear Filters
          </Button>
        ) : null}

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
                            {donation.amount != null ? formatVND(Number(donation.amount)) : '—'}
                          </span>
                        ) : (
                          <span
                            className="text-gray-600 text-sm line-clamp-1 max-w-[150px]"
                            title={donation.detail ?? undefined}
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
                          {donation.status === 'SUCCESSFUL' && donation.confirmedByName && (
                            <span className="text-[10px] text-gray-400">
                              By: {donation.confirmedByName}
                            </span>
                          )}
                        </div>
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
    </div>
  );
}
