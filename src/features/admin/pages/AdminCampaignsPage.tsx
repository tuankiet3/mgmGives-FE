import { Check, Clock, Eye, Megaphone, Search, Trash2, TrendingUp, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAuthUser } from '@/features/auth/hooks/useAuthUser';
import { useCategories } from '@/features/category/hooks/useCategories';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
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
import { getAdminCampaignById, getCampaignsList } from '../api/adminCampaignApi';
import CampaignDetailModal from '../components/CampaignDetailModal';
import RejectCampaignDialog from '../components/RejectCampaignDialog';
import { useAdminCampaignMutations } from '../hooks/useAdminCampaignMutations';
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
    case 'IN_PROGRESS':
      return 'success';
    case 'COMPLETED':
      return 'secondary';
    default:
      return 'default';
  }
};

const formatDate = (dateString: string) => {
  return new Date(dateString)
    .toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
    .split('/')
    .reverse()
    .join('-'); // returns YYYY-MM-DD
};

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('de-DE').format(amount); // Returns 12.000.000 format
};

export default function AdminCampaignsPage() {
  const { data: currentUser } = useAuthUser();
  const { data: categories = [] } = useCategories();

  // Stats Metrics State
  const [metrics, setMetrics] = useState({ total: 0, inProgress: 0, pending: 0 });

  // Query / Filter State
  const [searchVal, setSearchVal] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<CampaignStatus | 'ANY'>('ANY');
  const [categoryFilter, setCategoryFilter] = useState<number | 'ANY'>('ANY');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 10;

  // Campaigns list state
  const [campaigns, setCampaigns] = useState<AdminCampaignResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Dialog/Modal State
  const [detailCampaign, setDetailCampaign] = useState<AdminCampaignResponse | null>(null);
  const [campaignToReject, setCampaignToReject] = useState<AdminCampaignResponse | null>(null);
  const [campaignToDelete, setCampaignToDelete] = useState<AdminCampaignResponse | null>(null);

  const requestCountRef = useRef(0);

  // Fetch metrics cards
  const fetchMetrics = useCallback(async () => {
    try {
      const [totalRes, inProgressRes, pendingRes] = await Promise.all([
        getCampaignsList({ size: 1 }),
        getCampaignsList({ status: 'IN_PROGRESS', size: 1 }),
        getCampaignsList({ status: 'PENDING', size: 1 }),
      ]);
      setMetrics({
        total: totalRes.result?.totalElements || 0,
        inProgress: inProgressRes.result?.totalElements || 0,
        pending: pendingRes.result?.totalElements || 0,
      });
    } catch (error) {
      console.error('Failed to fetch campaign metrics', error);
    }
  }, []);

  // Fetch list of campaigns
  const fetchCampaigns = useCallback(async () => {
    const currentRequest = ++requestCountRef.current;
    setIsLoading(true);
    try {
      const params: {
        status?: string;
        categoryId?: number;
        keyword?: string;
        page?: number;
        size?: number;
        sort?: string;
      } = {
        page: currentPage,
        size: pageSize,
        sort: 'createdAt,desc',
      };

      if (statusFilter !== 'ANY') params.status = statusFilter;
      if (categoryFilter !== 'ANY') params.categoryId = categoryFilter;
      if (debouncedKeyword.trim()) params.keyword = debouncedKeyword.trim();

      const response = await getCampaignsList(params);

      if (currentRequest !== requestCountRef.current) return;

      if (response.success && response.result) {
        setCampaigns(response.result.content);
        setTotalPages(response.result.totalPages);
        setTotalElements(response.result.totalElements);
      } else {
        toast.error(response.message || 'Failed to fetch campaigns');
      }
    } catch (error) {
      if (currentRequest !== requestCountRef.current) return;
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to fetch campaigns');
    } finally {
      if (currentRequest === requestCountRef.current) {
        setIsLoading(false);
      }
    }
  }, [currentPage, statusFilter, categoryFilter, debouncedKeyword]);

  // Initial and reactive loading
  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKeyword(searchVal);
      setCurrentPage(0);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchVal]);

  const handleRefresh = () => {
    fetchCampaigns();
    fetchMetrics();
  };

  // Mutation hooks
  const { handleApprove, handleReject, handleDelete } = useAdminCampaignMutations({
    onSuccess: handleRefresh,
  });

  const onApprove = async (campaign: AdminCampaignResponse) => {
    await handleApprove(campaign.id);
  };

  const onRejectRequest = (campaign: AdminCampaignResponse) => {
    setCampaignToReject(campaign);
  };

  const onRejectConfirm = async (campaignId: number, reason: string) => {
    await handleReject(campaignId, reason);
  };

  const onDeleteRequest = (campaign: AdminCampaignResponse) => {
    setCampaignToDelete(campaign);
  };

  const onDeleteConfirm = async () => {
    if (campaignToDelete) {
      await handleDelete(campaignToDelete.id);
      setCampaignToDelete(null);
    }
  };

  const onViewDetails = async (campaign: AdminCampaignResponse) => {
    try {
      const response = await getAdminCampaignById(campaign.id);
      if (response.success && response.result) {
        setDetailCampaign(response.result);
      } else {
        toast.error('Failed to retrieve full campaign details');
      }
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to retrieve campaign details');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">All campaigns</h1>
        <p className="text-sm text-gray-500 mt-1">
          Platform-wide visibility, including drafts, rejected, and archived campaigns.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Total Campaigns */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Megaphone className="h-6 w-6" />
          </div>
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
              Total campaigns
            </span>
            <div className="text-3xl font-extrabold text-gray-900 mt-1">{metrics.total}</div>
          </div>
        </div>

        {/* Card 2: In Progress */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
              In progress
            </span>
            <div className="text-3xl font-extrabold text-gray-900 mt-1">{metrics.inProgress}</div>
          </div>
        </div>

        {/* Card 3: Pending */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
              Pending
            </span>
            <div className="text-3xl font-extrabold text-gray-900 mt-1">{metrics.pending}</div>
          </div>
        </div>
      </div>

      {/* Filters Row */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-stretch md:items-center">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by title or organizer..."
            className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder-gray-400"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
          />
        </div>

        {/* Status Filter */}
        <div className="w-full md:w-48">
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val as CampaignStatus | 'ANY');
              setCurrentPage(0);
            }}
          >
            <SelectTrigger className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-sm text-gray-700 h-[38px]">
              <SelectValue placeholder="All status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ANY">All status</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="APPROVED">Approved</SelectItem>
              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Category Filter */}
        <div className="w-full md:w-56">
          <Select
            value={String(categoryFilter)}
            onValueChange={(val) => {
              setCategoryFilter(val === 'ANY' ? 'ANY' : Number(val));
              setCurrentPage(0);
            }}
          >
            <SelectTrigger className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-sm text-gray-700 h-[38px]">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ANY">All categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50/50">
              <TableHead className="font-semibold text-gray-600">Campaign</TableHead>
              <TableHead className="font-semibold text-gray-600">Category</TableHead>
              <TableHead className="font-semibold text-gray-600">Organizer</TableHead>
              <TableHead className="font-semibold text-gray-600">Progress</TableHead>
              <TableHead className="font-semibold text-gray-600">Status</TableHead>
              <TableHead className="text-right font-semibold text-gray-600 pr-6">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-64 text-center text-gray-400 text-sm">
                  Loading campaigns...
                </TableCell>
              </TableRow>
            ) : campaigns.length > 0 ? (
              campaigns.map((campaign) => (
                <TableRow key={campaign.id} className="hover:bg-slate-50/50 transition-colors">
                  {/* Campaign Column */}
                  <TableCell className="py-4">
                    <div>
                      <div className="font-semibold text-gray-900 text-sm">{campaign.title}</div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        Submitted {formatDate(campaign.createdAt)}
                      </div>
                    </div>
                  </TableCell>

                  {/* Category Column */}
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {campaign.categories.map((cat) => (
                        <Badge
                          key={cat.id}
                          variant="outline"
                          className="text-xs bg-gray-50/50 border-gray-200 text-gray-600 font-medium"
                        >
                          {cat.name}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>

                  {/* Organizer Column */}
                  <TableCell className="text-gray-900 font-medium text-sm">
                    {campaign.creatorName}
                  </TableCell>

                  {/* Progress Column */}
                  <TableCell>
                    {(() => {
                      const targetGoal = campaign.target || 0;
                      const currentRaised = campaign.currentRaised || 0;
                      const progressPercentage =
                        targetGoal > 0 ? Math.min((currentRaised / targetGoal) * 100, 100) : 0;
                      return (
                        <div className="w-48">
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
                              style={{ width: `${progressPercentage}%` }}
                            />
                          </div>
                          <div className="text-xs text-gray-500 mt-1 font-medium">
                            {formatCurrency(currentRaised)} đ / {formatCurrency(targetGoal)} đ
                          </div>
                        </div>
                      );
                    })()}
                  </TableCell>

                  {/* Status Column */}
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(campaign.status)}>
                      {STATUS_LABELS[campaign.status]}
                    </Badge>
                  </TableCell>

                  {/* Actions Column */}
                  <TableCell className="text-right pr-6 py-4">
                    <div className="flex justify-end gap-1">
                      {/* View details */}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onViewDetails(campaign)}
                        title="View Details"
                        className="h-8 w-8 rounded-lg"
                      >
                        <Eye className="h-4 w-4 text-gray-500 hover:text-blue-600" />
                      </Button>

                      {/* Delete campaign */}
                      {currentUser &&
                        campaign.creatorId === currentUser.id &&
                        (campaign.status === 'PENDING' || campaign.status === 'REJECTED') && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onDeleteRequest(campaign)}
                            title="Delete Campaign"
                            className="h-8 w-8 rounded-lg"
                          >
                            <Trash2 className="h-4 w-4 text-gray-500 hover:text-red-600" />
                          </Button>
                        )}

                      {/* Approve & Reject (Only shown for PENDING campaigns) */}
                      {campaign.status === 'PENDING' && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onApprove(campaign)}
                            title="Approve Campaign"
                            className="h-8 w-8 rounded-lg"
                          >
                            <Check className="h-4 w-4 text-emerald-600 hover:text-emerald-700" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => onRejectRequest(campaign)}
                            title="Reject Campaign"
                            className="h-8 w-8 rounded-lg"
                          >
                            <X className="h-4 w-4 text-rose-600 hover:text-rose-700" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center text-slate-500 space-y-3 py-6">
                    <div className="rounded-full bg-slate-100 p-3">
                      <Megaphone className="h-6 w-6 text-slate-400" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-900 text-base">No campaigns found</p>
                      <p className="text-sm text-slate-500 max-w-xs mx-auto">
                        There are no campaigns matching the selected filters.
                      </p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-100 bg-white px-6 py-4">
            <div className="flex flex-1 justify-between sm:hidden">
              <Button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 0))}
                disabled={currentPage === 0}
                variant="outline"
                size="sm"
              >
                Previous
              </Button>
              <Button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages - 1))}
                disabled={currentPage === totalPages - 1}
                variant="outline"
                size="sm"
              >
                Next
              </Button>
            </div>
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Showing{' '}
                  <span className="font-medium text-gray-900">{currentPage * pageSize + 1}</span> to{' '}
                  <span className="font-medium text-gray-900">
                    {Math.min((currentPage + 1) * pageSize, totalElements)}
                  </span>{' '}
                  of <span className="font-medium text-gray-900">{totalElements}</span> results
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 0))}
                  disabled={currentPage === 0}
                  variant="outline"
                  size="sm"
                  className="rounded-lg h-9"
                >
                  Previous
                </Button>
                <span className="text-sm text-gray-500 font-medium px-2">
                  Page {currentPage + 1} of {totalPages}
                </span>
                <Button
                  onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages - 1))}
                  disabled={currentPage === totalPages - 1}
                  variant="outline"
                  size="sm"
                  className="rounded-lg h-9"
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Campaign Detail Modal */}
      <CampaignDetailModal
        isOpen={detailCampaign !== null}
        onClose={() => setDetailCampaign(null)}
        campaign={detailCampaign}
        onApprove={onApprove}
        onReject={onRejectRequest}
      />

      {/* Reject Confirmation Dialog */}
      <RejectCampaignDialog
        isOpen={campaignToReject !== null}
        onClose={() => setCampaignToReject(null)}
        campaign={campaignToReject}
        onConfirm={onRejectConfirm}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        isOpen={campaignToDelete !== null}
        onClose={() => setCampaignToDelete(null)}
        title="Delete Campaign"
      >
        <div className="mt-2">
          <p className="text-sm text-gray-500">
            Are you sure you want to delete the campaign{' '}
            <span className="font-semibold text-gray-900">"{campaignToDelete?.title}"</span>? This
            action is permanent and cannot be undone.
          </p>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button type="button" variant="outline" onClick={() => setCampaignToDelete(null)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" onClick={onDeleteConfirm}>
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
