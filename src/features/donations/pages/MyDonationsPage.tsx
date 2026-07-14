import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Coins,
  EyeOff,
  HandCoins,
  Heart,
  Search,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getMyDonations } from '@/features/donations/api';
import { donationQueryKeys } from '@/features/donations/constants/queryKeys';
import type { DonationStatus, DonationType } from '@/features/donations/types/types.ts';
import { Button } from '@/shared/components/ui/Button';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { Input } from '@/shared/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/Select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/Table';

const ALL_TYPES: Array<{ value: DonationType | ''; label: string }> = [
  { value: '', label: 'All Types' },
  { value: 'MONEY', label: 'Money' },
  { value: 'GOODS', label: 'Goods' },
];

const ALL_STATUSES: Array<{ value: DonationStatus | ''; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'SUCCESSFUL', label: 'Successful' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'FAILED', label: 'Cancelled' },
  { value: 'REJECTED', label: 'Rejected' },
];

const PAGE_SIZE = 10;

export default function MyDonationsPage() {
  // ── Search & filter state (client-side only) ───────────────────────────────
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<DonationType | ''>('');
  const [filterStatus, setFilterStatus] = useState<DonationStatus | ''>('');
  const [filterAnonymous, setFilterAnonymous] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // ── Retrieve user's donations list ────────────────────────────────────────
  const {
    data: response,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: donationQueryKeys.myDonations,
    queryFn: getMyDonations,
    staleTime: 5000,
  });

  const donations = response?.result || [];

  // ── Client-side filtering ──────────────────────────────────────────────────
  const filteredDonations = useMemo(() => {
    return donations.filter((d) => {
      const matchesSearch =
        searchQuery.trim() === '' ||
        d.campaignName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.transactionId?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = filterType === '' || d.type === filterType;
      const matchesStatus = filterStatus === '' || d.status === filterStatus;
      const matchesAnonymous = !filterAnonymous || d.isAnonymous;

      return matchesSearch && matchesType && matchesStatus && matchesAnonymous;
    });
  }, [donations, searchQuery, filterType, filterStatus, filterAnonymous]);

  // ── Pagination ─────────────────────────────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filteredDonations.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedDonations = filteredDonations.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' || filterType !== '' || filterStatus !== '' || filterAnonymous;

  const clearFilters = () => {
    setSearchQuery('');
    setFilterType('');
    setFilterStatus('');
    setFilterAnonymous(false);
    setCurrentPage(1);
  };

  // ── Formatters ─────────────────────────────────────────────────────────────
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

  const formatVND = (value?: number | null) => {
    if (!value) {
      return '—';
    }

    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    })
      .format(value)
      .replace(/\s₫/, ' VND');
  };

  const parseAmount = (val: unknown): number => {
    if (!val) return 0;
    const num = Number(val);
    return Number.isNaN(num) ? 0 : num;
  };

  const displayAmount = (val: unknown): string => {
    if (val === undefined || val === null) return '—';
    const num = Number(val);
    if (Number.isNaN(num)) return String(val);
    return formatVND(num);
  };

  // ── Insight metrics (derived from existing data only) ──────────────────────
  const completedDonations = donations.filter((d) => d.status === 'SUCCESSFUL');

  const totalMoneyDonated = completedDonations
    .filter((d) => d.type === 'MONEY')
    .reduce((sum, d) => sum + parseAmount(d.amount), 0);

  const totalCount = completedDonations.length;
  const anonymousCount = completedDonations.filter((d) => d.isAnonymous).length;
  const campaignsCount = new Set(completedDonations.map((d) => d.campaignId)).size;

  const insights = [
    {
      label: 'Total Contributed',
      value: totalMoneyDonated > 0 ? formatVND(totalMoneyDonated) : '—',
      sub: 'All money donations',
      icon: TrendingUp,
      accent: 'from-emerald-500 to-teal-500',
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-100',
    },
    {
      label: 'Total Donations',
      value: totalCount.toString(),
      sub: 'All types combined',
      icon: HandCoins,
      accent: 'from-blue-500 to-indigo-500',
      bg: 'bg-blue-50',
      text: 'text-blue-700',
      border: 'border-blue-100',
    },
    {
      label: 'Anonymous',
      value: anonymousCount.toString(),
      sub: 'Private donations',
      icon: EyeOff,
      accent: 'from-violet-500 to-purple-500',
      bg: 'bg-violet-50',
      text: 'text-violet-700',
      border: 'border-violet-100',
    },
    {
      label: 'Campaigns Supported',
      value: campaignsCount.toString(),
      sub: 'Unique campaigns donated to',
      icon: Target,
      accent: 'from-sky-500 to-cyan-500',
      bg: 'bg-sky-50',
      text: 'text-sky-700',
      border: 'border-sky-100',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* ── HERO HEADER ─────────────────────────────────────────────────────── */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest text-blue-600 uppercase">
          <Heart className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Giving History</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-none">
          My Donations
        </h1>
        <p className="text-sm sm:text-base text-slate-500 max-w-md leading-relaxed">
          Track the real-time status of your money and goods contributions. Every act of generosity
          is recorded here.
        </p>
      </div>

      {/* ── INSIGHT CARDS (only when data exists) ───────────────────────────── */}
      {!isLoading && !isError && donations.length > 0 && (
        <section aria-label="Donation summary">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {insights.map(({ label, value, sub, icon: Icon, accent, bg, text, border }) => (
              <div
                key={label}
                className={[
                  'relative overflow-hidden rounded-2xl border p-4 sm:p-5',
                  'bg-white transition-all duration-200',
                  'hover:shadow-md hover:-translate-y-0.5',
                  border,
                ].join(' ')}
              >
                <div
                  className={`absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r ${accent}`}
                  aria-hidden="true"
                />
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-medium text-slate-500 leading-none">{label}</p>
                    <p
                      className={`text-xl sm:text-2xl font-bold tracking-tight truncate ${text}`}
                      title={value}
                    >
                      {value}
                    </p>
                    <p className="text-[11px] text-slate-400 leading-tight">{sub}</p>
                  </div>
                  <div className={`shrink-0 rounded-xl p-2 ${bg}`} aria-hidden="true">
                    <Icon className={`h-4 w-4 ${text}`} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── SEARCH & FILTER BAR ─────────────────────────────────────────────── */}
      {!isLoading && !isError && donations.length > 0 && (
        <section aria-label="Search and filter donations">
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            {/* Search input */}
            <div className="flex-1 w-full">
              <Input
                id="donation-search"
                type="search"
                placeholder="Search by campaign name or transaction ID…"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Search donations"
                startAdornment={<Search className="h-4 w-4" aria-hidden="true" />}
              />
            </div>

            {/* Type filter */}
            <Select
              value={filterType}
              onValueChange={(val) => {
                setFilterType(val === '__all__' ? '' : (val as DonationType));
                setCurrentPage(1);
              }}
            >
              <SelectTrigger
                id="filter-type"
                aria-label="Filter by donation type"
                className="w-full sm:w-[140px]"
              >
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                {ALL_TYPES.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value === '' ? '__all__' : opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Status filter */}
            <Select
              value={filterStatus}
              onValueChange={(val) => {
                setFilterStatus(val === '__all__' ? '' : (val as DonationStatus));
                setCurrentPage(1);
              }}
            >
              <SelectTrigger
                id="filter-status"
                aria-label="Filter by donation status"
                className="w-full sm:w-[140px]"
              >
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                {ALL_STATUSES.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value === '' ? '__all__' : opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Anonymous filter */}
            <div className="shrink-0 flex items-center">
              <Checkbox
                id="filter-anonymous"
                checked={filterAnonymous}
                onChange={(e) => {
                  setFilterAnonymous(e.target.checked);
                  setCurrentPage(1);
                }}
                label={
                  <span className="flex items-center gap-1.5 text-gray-700">
                    <EyeOff className="h-3.5 w-3.5 text-gray-400" aria-hidden="true" />
                    Anonymous only
                  </span>
                }
              />
            </div>

            {/* Clear filters */}
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                aria-label="Clear all filters"
                className="inline-flex items-center gap-1.5 text-sm text-gray-500 border-gray-200 hover:border-gray-300 hover:text-gray-700 rounded-lg cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </Button>
            )}
          </div>

          {/* Active filter chips + result count */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-xs text-slate-400">
              {filteredDonations.length === donations.length
                ? `${donations.length} donation${donations.length !== 1 ? 's' : ''}`
                : `${filteredDonations.length} of ${donations.length} donations`}
            </span>

            {filterType !== '' && (
              <span className="inline-flex items-center gap-1 text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 rounded-full px-2.5 py-0.5">
                {ALL_TYPES.find((t) => t.value === filterType)?.label}
                <button
                  type="button"
                  onClick={() => {
                    setFilterType('');
                    setCurrentPage(1);
                  }}
                  aria-label="Remove type filter"
                  className="ml-0.5 hover:text-blue-900 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}

            {filterStatus !== '' && (
              <span className="inline-flex items-center gap-1 text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 rounded-full px-2.5 py-0.5">
                {ALL_STATUSES.find((s) => s.value === filterStatus)?.label}
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus('');
                    setCurrentPage(1);
                  }}
                  aria-label="Remove status filter"
                  className="ml-0.5 hover:text-blue-900 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}

            {filterAnonymous && (
              <span className="inline-flex items-center gap-1 text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 rounded-full px-2.5 py-0.5">
                <EyeOff className="h-3 w-3" aria-hidden="true" />
                Anonymous only
                <button
                  type="button"
                  onClick={() => {
                    setFilterAnonymous(false);
                    setCurrentPage(1);
                  }}
                  aria-label="Remove anonymous filter"
                  className="ml-0.5 hover:text-blue-900 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            )}
          </div>
        </section>
      )}

      {/* ── TABLE / STATES ──────────────────────────────────────────────────── */}
      {isLoading ? (
        /* Loading state */
        <div
          role="status"
          aria-label="Loading donations"
          className="flex flex-col items-center justify-center py-24 rounded-2xl border border-slate-100 bg-white space-y-4 shadow-sm"
        >
          <div
            className="h-9 w-9 border-[3px] border-blue-600 border-t-transparent rounded-full animate-spin"
            aria-hidden="true"
          />
          <p className="text-sm text-slate-500 font-medium">Loading your donations…</p>
        </div>
      ) : isError ? (
        /* Error state */
        <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-red-100 bg-red-50/30 text-center px-6 space-y-3 shadow-sm">
          <div className="rounded-full bg-red-100 p-3" aria-hidden="true">
            <AlertCircle className="h-7 w-7 text-red-500" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 text-base">Unable to load donations</h3>
            <p className="text-sm text-slate-500 mt-1">
              Something went wrong while fetching your history.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => refetch()}
            className="cursor-pointer border-red-200 text-red-600 hover:bg-red-50 rounded-xl"
          >
            Try again
          </Button>
        </div>
      ) : donations.length === 0 ? (
        /* Empty state — no donations at all */
        <div className="flex flex-col items-center justify-center py-28 rounded-2xl border-2 border-dashed border-slate-200 bg-white text-center px-6 space-y-4">
          <div className="relative" aria-hidden="true">
            <div className="h-20 w-20 rounded-full bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center shadow-inner">
              <HandCoins className="h-9 w-9 text-blue-400" />
            </div>
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 shadow-sm">
              <Heart className="h-2.5 w-2.5 text-white fill-white" />
            </span>
          </div>
          <div className="space-y-1.5 max-w-sm">
            <h3 className="text-xl font-bold text-slate-900">No donations yet</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              You haven't made any contributions yet. Join a campaign and make your first donation —
              every bit of generosity counts.
            </p>
          </div>
        </div>
      ) : filteredDonations.length === 0 ? (
        /* Empty state — no results matching filters */
        <div className="flex flex-col items-center justify-center py-20 rounded-2xl border border-dashed border-slate-200 bg-white text-center px-6 space-y-4">
          <div className="rounded-full bg-slate-100 p-4" aria-hidden="true">
            <Search className="h-7 w-7 text-slate-400" />
          </div>
          <div className="space-y-1 max-w-xs">
            <h3 className="font-semibold text-slate-900">No results found</h3>
            <p className="text-sm text-slate-500">
              No donations match your current filters. Try adjusting your search or clearing the
              filters.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={clearFilters}
            className="cursor-pointer rounded-xl border-slate-200 text-slate-600 hover:border-slate-300"
          >
            Clear filters
          </Button>
        </div>
      ) : (
        /* ── Donations table ──────────────────────────────────────────────── */
        <section aria-label="Donations table">
          <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-sm ring-1 ring-slate-900/5">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50 border-b border-slate-200 hover:bg-slate-50">
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">
                    Campaign
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">
                    Type
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">
                    Contribution
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4 hidden md:table-cell">
                    Ref / Transaction ID
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">
                    Status
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4 hidden sm:table-cell">
                    Date
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {paginatedDonations.map((donation) => (
                  <TableRow
                    key={donation.id}
                    className="group border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors duration-150"
                  >
                    {/* Campaign name */}
                    <TableCell className="py-4 px-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-slate-800 text-sm leading-snug group-hover:text-slate-900 transition-colors">
                          {donation.campaignName}
                        </span>
                        {donation.isAnonymous && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 mt-0.5">
                            <EyeOff className="h-3 w-3" aria-hidden="true" />
                            Anonymous
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Donation type */}
                    <TableCell className="py-4 px-4">
                      {donation.type === 'MONEY' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1">
                          <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                          Money
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 bg-violet-50 border border-violet-200 rounded-full px-2.5 py-1">
                          <HandCoins className="h-3.5 w-3.5" aria-hidden="true" />
                          Goods
                        </span>
                      )}
                    </TableCell>

                    {/* Contribution value */}
                    <TableCell className="py-4 px-4">
                      {donation.type === 'MONEY' ? (
                        <span className="text-base font-bold text-slate-900 tabular-nums">
                          {displayAmount(donation.amount)}
                        </span>
                      ) : (
                        <span
                          className="text-sm text-slate-600 line-clamp-1 max-w-[180px]"
                          title={donation.detail ?? undefined}
                        >
                          {donation.detail}
                        </span>
                      )}
                    </TableCell>

                    {/* Transaction ID */}
                    <TableCell className="py-4 px-4 hidden md:table-cell">
                      <code className="text-xs font-mono text-slate-400 bg-slate-100 rounded-md px-1.5 py-0.5">
                        {donation.transactionId || '—'}
                      </code>
                    </TableCell>

                    {/* Status badge */}
                    <TableCell className="py-4 px-4">
                      {donation.status === 'SUCCESSFUL' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1">
                          Successful
                        </span>
                      ) : donation.status === 'PENDING' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-1">
                          Pending
                        </span>
                      ) : donation.status === 'REJECTED' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-full px-2.5 py-1">
                          Rejected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 rounded-full px-2.5 py-1">
                          Cancelled
                        </span>
                      )}
                    </TableCell>

                    {/* Date */}
                    <TableCell className="py-4 px-4 hidden sm:table-cell">
                      <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <Calendar
                          className="h-3.5 w-3.5 text-slate-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span>{formatDate(donation.createdAt)}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* ── PAGINATION ──────────────────────────────────────────────────── */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 px-1">
            {/* Record count info */}
            <p className="text-xs text-slate-400 order-2 sm:order-1">
              Showing{' '}
              <span className="font-medium text-slate-600">
                {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredDonations.length)}
              </span>{' '}
              of <span className="font-medium text-slate-600">{filteredDonations.length}</span>{' '}
              donation{filteredDonations.length !== 1 ? 's' : ''}
            </p>

            {/* Page controls */}
            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="inline-flex items-center gap-1 order-1 sm:order-2"
              >
                {/* Prev */}
                <button
                  type="button"
                  onClick={() => goToPage(safePage - 1)}
                  disabled={safePage === 1}
                  aria-label="Previous page"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {/* Page number pills */}
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                  // Show: first, last, current ±1, and ellipsis
                  const isFirst = page === 1;
                  const isLast = page === totalPages;
                  const isNearCurrent = Math.abs(page - safePage) <= 1;

                  if (!isFirst && !isLast && !isNearCurrent) {
                    // Render ellipsis only once between gaps
                    if (page === 2 || page === totalPages - 1) {
                      return (
                        <span key={page} className="px-1 text-xs text-slate-400 select-none">
                          …
                        </span>
                      );
                    }
                    return null;
                  }

                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => goToPage(page)}
                      aria-label={`Page ${page}`}
                      aria-current={page === safePage ? 'page' : undefined}
                      className={[
                        'inline-flex items-center justify-center h-8 min-w-8 px-2.5 rounded-lg text-xs font-semibold transition-colors',
                        page === safePage
                          ? 'bg-blue-600 text-white border border-blue-600 shadow-sm shadow-blue-500/20'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                      ].join(' ')}
                    >
                      {page}
                    </button>
                  );
                })}

                {/* Next */}
                <button
                  type="button"
                  onClick={() => goToPage(safePage + 1)}
                  disabled={safePage === totalPages}
                  aria-label="Next page"
                  className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
