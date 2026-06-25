import {
  ArrowLeft,
  Calendar,
  Clock,
  Coins,
  Eye,
  EyeOff,
  Gift,
  MessageSquare,
  TrendingUp,
  User,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthUser } from '@/features/auth/hooks';
import { type Campaign, getCampaign } from '@/features/campaigns/api';
import {
  type DonationResponseData,
  getCampaignDonations,
  hideDonationMessage,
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
import { ROUTES } from '@/shared/constants/routes';
import { useWebSocket } from '@/shared/hooks';

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const campaignId = Number(id);

  const navigate = useNavigate();
  const { data: user } = useAuthUser();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [donations, setDonations] = useState<DonationResponseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Subscribe to public WebSocket topic for campaign donation updates
  useWebSocket(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, `/topic/campaigns/${campaignId}/donations`);

  // Filter States
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'MONEY' | 'GOODS'>('ALL');
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 5;

  // Wall Tab States
  const [mainTab, setMainTab] = useState<'LEDGER' | 'WALL'>('LEDGER');
  const [wallPage, setWallPage] = useState(0);

  const isCampaignAdmin = user && (user.role === 'ADMIN' || user.id === campaign?.creatorId);

  const handleToggleMessageHide = async (donationId: number, currentHidden: boolean) => {
    try {
      const res = await hideDonationMessage(donationId, !currentHidden);
      if (res.success) {
        toast.success(res.message || 'Message status updated successfully!');
        // Refresh donations list
        const donationsRes = await getCampaignDonations(campaignId);
        if (donationsRes.success) {
          setDonations(donationsRes.result);
        }
      } else {
        toast.error(res.message || 'Failed to update message status.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Error updating message status.');
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      if (refreshTrigger > 0) {
        console.log(`WebSocket update triggered reload. Count: ${refreshTrigger}`);
      }
      try {
        const campRes = await getCampaign(campaignId);
        if (campRes.success) {
          setCampaign(campRes.result);
        }

        const donationsRes = await getCampaignDonations(campaignId);
        if (donationsRes.success) {
          setDonations(donationsRes.result);
        }
      } catch (err) {
        console.error('Failed to load campaign details', err);
        toast.error('Failed to load campaign details.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [campaignId, refreshTrigger]);

  const formatVND = (value: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    })
      .format(value)
      .replace(/\s₫/, ' VND');
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="text-gray-400 font-medium animate-pulse text-sm">
          Loading campaign details...
        </div>
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-4">Campaign not found.</p>
        <Link to="/campaigns">
          <Button variant="outline">Back to Campaigns</Button>
        </Link>
      </div>
    );
  }

  const percentage =
    campaign.target > 0
      ? Math.min(Math.round((campaign.currentRaised / campaign.target) * 100), 100)
      : 0;

  const isClosed = campaign.status === 'COMPLETED' || new Date(campaign.endDate) < new Date();

  // Filter list
  const filteredDonations = donations.filter((d) => {
    if (typeFilter === 'MONEY' && d.type !== 'MONEY') return false;
    return !(typeFilter === 'GOODS' && d.type !== 'GOODS');
  });

  const totalPages = Math.ceil(filteredDonations.length / itemsPerPage);
  const paginatedDonations = filteredDonations.slice(
    currentPage * itemsPerPage,
    (currentPage + 1) * itemsPerPage,
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Navigation Header */}
      <div className="flex items-center gap-3">
        <Link
          to="/campaigns"
          className="h-9 w-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <span className="text-xs font-semibold text-gray-400">Campaign Detail</span>
      </div>

      {/* Main Campaign Details Card */}
      <div className="rounded-xl border border-gray-200/80 bg-white shadow-sm overflow-hidden flex flex-col md:flex-row">
        {/* Campaign Meta & Text */}
        <div className="p-6 md:p-8 flex-1 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex justify-between items-start gap-4 flex-wrap">
              <h1 className="text-xl md:text-2xl font-bold text-gray-950 leading-tight">
                {campaign.title}
              </h1>
              <Badge
                className={`text-[10px] uppercase font-bold ${
                  isClosed
                    ? 'bg-gray-100 text-gray-600 border border-gray-200'
                    : 'bg-blue-50 text-blue-700 border border-blue-100'
                }`}
                variant="secondary"
              >
                {isClosed ? 'Closed' : 'Active'}
              </Badge>
            </div>

            <p className="text-sm text-gray-600 leading-relaxed font-normal">
              {campaign.description}
            </p>

            <div className="flex flex-wrap gap-1.5">
              {campaign.categories.map((cat) => (
                <span
                  key={cat.id}
                  className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-gray-50 text-gray-500 border border-gray-100"
                >
                  {cat.name}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs text-gray-500 font-medium border-t border-gray-100 pt-4">
              <div className="flex items-center gap-1.5">
                <User className="h-4 w-4 text-gray-400" />
                <span>
                  Created by:{' '}
                  <span className="font-semibold text-gray-700">{campaign.creatorName}</span>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-gray-400" />
                <span>
                  Ends on:{' '}
                  <span className="font-semibold text-gray-700">
                    {formatDate(campaign.endDate)}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Progress & Call-to-action Sidebar */}
        <div className="p-6 md:p-8 bg-gray-50/50 border-t md:border-t-0 md:border-l border-gray-100 w-full md:w-80 flex flex-col justify-between shrink-0">
          <div className="space-y-4">
            <div className="flex items-center gap-1 text-xs font-semibold text-gray-400 uppercase tracking-wider">
              <TrendingUp className="h-4 w-4 text-blue-500" />
              Campaign Progress
            </div>

            <div className="space-y-1">
              <div className="text-2xl font-black text-gray-950 tracking-tight">
                {formatVND(campaign.currentRaised)}
              </div>
              <div className="text-xs text-gray-500 font-medium">
                raised of{' '}
                <span className="font-semibold text-gray-700">{formatVND(campaign.target)}</span>{' '}
                target
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 rounded-full transition-all duration-500"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <div className="text-[10px] text-gray-500 font-bold text-right">
                {percentage}% Completed
              </div>
            </div>
          </div>

          <div className="mt-8">
            <Button
              type="button"
              disabled={isClosed}
              onClick={() => navigate(ROUTES.CAMPAIGN_DONATE.replace(':id', id || ''))}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg shadow-sm cursor-pointer disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed border-none text-xs"
            >
              {isClosed ? 'Campaign Closed' : 'Donate Now'}
            </Button>
          </div>
        </div>
      </div>

      {/* Supporters & Messages Wall Section */}
      <div className="border border-gray-200 rounded-xl bg-white shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex border border-gray-200 rounded-lg p-0.5 bg-white text-[11px] font-bold shrink-0">
            <button
              type="button"
              onClick={() => setMainTab('LEDGER')}
              className={`px-3 py-1.5 rounded transition-all cursor-pointer ${
                mainTab === 'LEDGER'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Supporters Ledger ({donations.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setMainTab('WALL');
                setWallPage(0);
              }}
              className={`px-3 py-1.5 rounded transition-all cursor-pointer ${
                mainTab === 'WALL'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Messages Wall ({donations.filter((d) => d.message || d.isMessageHidden).length})
            </button>
          </div>

          {mainTab === 'LEDGER' && (
            <div className="flex border border-gray-200 rounded-lg p-0.5 bg-white text-[10px] font-bold">
              {(['ALL', 'MONEY', 'GOODS'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setTypeFilter(tab);
                    setCurrentPage(0);
                  }}
                  className={`px-2 py-1 rounded transition-all cursor-pointer ${
                    typeFilter === tab
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          )}
        </div>

        {mainTab === 'LEDGER' ? (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/20">
                    <TableHead className="font-bold text-gray-700 text-xs w-[180px]">
                      Donor
                    </TableHead>
                    <TableHead className="font-bold text-gray-700 text-xs w-[100px]">
                      Type
                    </TableHead>
                    <TableHead className="font-bold text-gray-700 text-xs">
                      Contribution Details
                    </TableHead>
                    <TableHead className="font-bold text-gray-700 text-xs w-[140px]">
                      Date
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedDonations.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="text-center py-10 text-xs text-gray-400 italic"
                      >
                        No contributions recorded yet. Be the first to donate!
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedDonations.map((d) => {
                      const isAnon = d.isAnonymous;
                      return (
                        <TableRow key={d.id} className="hover:bg-gray-50/30 transition-colors">
                          <TableCell className="font-medium text-gray-900">
                            {isAnon ? (
                              <span className="text-xs font-semibold text-gray-400 flex items-center gap-1.5">
                                <EyeOff className="h-3.5 w-3.5 text-gray-300" />
                                Anonymous
                              </span>
                            ) : (
                              <span className="text-xs font-bold text-gray-955">
                                {d.donorName || 'Donor'}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-[11px] font-semibold text-gray-600">
                              {d.type === 'MONEY' ? (
                                <>
                                  <Coins className="h-3.5 w-3.5 text-emerald-500" />
                                  Money
                                </>
                              ) : (
                                <>
                                  <Gift className="h-3.5 w-3.5 text-purple-500" />
                                  Goods
                                </>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1.5">
                              {d.type === 'MONEY' ? (
                                <span className="text-xs font-extrabold text-gray-900">
                                  {formatVND(d.amount)}
                                </span>
                              ) : (
                                <div className="space-y-1">
                                  <span className="text-xs font-semibold text-gray-900">
                                    {d.detail}
                                  </span>
                                  <div className="flex flex-wrap gap-1 pt-0.5">
                                    {d.goodsCategory && (
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-50 text-purple-600 border border-purple-100">
                                        {d.goodsCategory}
                                      </span>
                                    )}
                                    {d.deliveryMethod && (
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-50 text-blue-600 border border-blue-100">
                                        {d.deliveryMethod === 'COURIER' ? 'Shipped' : 'In-person'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )}
                              {d.message && (
                                <p className="text-[10px] text-gray-500 italic max-w-lg bg-gray-50 rounded px-2.5 py-1.5 border-l-2 border-gray-300 flex items-start gap-1">
                                  <MessageSquare className="h-3 w-3 text-gray-400 mt-0.5 shrink-0" />
                                  <span
                                    className={
                                      d.isMessageHidden ? 'line-through text-gray-400' : ''
                                    }
                                  >
                                    "{d.message}"
                                  </span>
                                </p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-gray-500">
                            <div className="flex items-center gap-1 font-medium">
                              <Clock className="h-3.5 w-3.5 text-gray-300" />
                              {formatDate(d.createdAt)}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination for Ledger */}
            {totalPages > 1 && (
              <div className="flex justify-between items-center px-4 py-3 border-t border-gray-100 bg-gray-50/30">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 0))}
                  disabled={currentPage === 0}
                  className="cursor-pointer text-xs"
                >
                  Previous
                </Button>
                <span className="text-xs text-gray-500 font-medium">
                  Page {currentPage + 1} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages - 1))}
                  disabled={currentPage === totalPages - 1}
                  className="cursor-pointer text-xs"
                >
                  Next
                </Button>
              </div>
            )}
          </>
        ) : (
          /* Messages Wall tab content */
          <div className="p-6 space-y-4">
            {(() => {
              const wallDonations = donations.filter((d) => d.message || d.isMessageHidden);
              const wallTotalPages = Math.ceil(wallDonations.length / itemsPerPage);
              const paginatedWall = wallDonations.slice(
                wallPage * itemsPerPage,
                (wallPage + 1) * itemsPerPage,
              );

              if (paginatedWall.length === 0) {
                return (
                  <div className="text-center py-12 text-xs text-gray-400 italic">
                    No dedication messages posted yet. Be the first to leave a message!
                  </div>
                );
              }

              return (
                <>
                  <div className="space-y-4">
                    {paginatedWall.map((d) => {
                      const isAnon = d.isAnonymous;
                      return (
                        <div
                          key={d.id}
                          className={`rounded-2xl border p-5 transition-all duration-200 ${
                            d.isMessageHidden
                              ? 'bg-amber-50/20 border-amber-200/60 shadow-sm'
                              : 'bg-white border-gray-100 shadow-sm hover:shadow-md'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-4 flex-wrap sm:flex-nowrap">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-gray-900">
                                  {isAnon ? (
                                    <span className="text-xs font-semibold text-gray-400 inline-flex items-center gap-1">
                                      <EyeOff className="h-3 w-3 text-gray-300" />
                                      Anonymous
                                    </span>
                                  ) : (
                                    d.donorName || 'Donor'
                                  )}
                                </span>
                                <span className="text-[10px] text-gray-400 font-medium">•</span>
                                <span className="text-[10px] text-gray-400 font-semibold flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5 text-gray-300" />
                                  {formatDate(d.createdAt)}
                                </span>
                                {d.isMessageHidden && (
                                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                                    Hidden by Admin
                                  </span>
                                )}
                              </div>

                              {/* Contribution Badge */}
                              <div className="inline-flex items-center gap-1.5 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-250/20 text-[10px] font-bold text-gray-600 mt-1">
                                {d.type === 'MONEY' ? (
                                  <>
                                    <Coins className="h-3.5 w-3.5 text-emerald-500" />
                                    <span>Donated {formatVND(d.amount)}</span>
                                  </>
                                ) : (
                                  <>
                                    <Gift className="h-3.5 w-3.5 text-purple-500" />
                                    <span>Donated: {d.detail}</span>
                                    {d.goodsCategory && (
                                      <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-purple-55 text-purple-700">
                                        {d.goodsCategory}
                                      </span>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>

                            {/* Moderation Button */}
                            {isCampaignAdmin && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleToggleMessageHide(d.id, !!d.isMessageHidden)}
                                className="flex items-center gap-1 py-1 px-2.5 text-[10px] font-bold border-gray-200 cursor-pointer h-7 text-gray-500 hover:text-gray-955 transition-colors bg-white hover:bg-gray-50"
                              >
                                {d.isMessageHidden ? (
                                  <>
                                    <Eye className="h-3.5 w-3.5 text-emerald-500" />
                                    Unhide Message
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3.5 w-3.5 text-red-500" />
                                    Hide Message
                                  </>
                                )}
                              </Button>
                            )}
                          </div>

                          {/* Message content */}
                          <div className="mt-3.5 text-sm leading-relaxed text-gray-700 font-medium italic pl-3 border-l-2 border-gray-250">
                            {d.isMessageHidden && isCampaignAdmin ? (
                              <span className="text-gray-400 line-through">
                                "{d.message || 'No dedication message'}"
                              </span>
                            ) : (
                              <span>"{d.message}"</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Pagination for Wall */}
                  {wallTotalPages > 1 && (
                    <div className="flex justify-between items-center px-4 py-3 border-t border-gray-100 bg-gray-50/30 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setWallPage((p) => Math.max(p - 1, 0))}
                        disabled={wallPage === 0}
                        className="cursor-pointer text-xs"
                      >
                        Previous
                      </Button>
                      <span className="text-xs text-gray-500 font-medium">
                        Page {wallPage + 1} of {wallTotalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setWallPage((p) => Math.min(p + 1, wallTotalPages - 1))}
                        disabled={wallPage === wallTotalPages - 1}
                        className="cursor-pointer text-xs"
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
