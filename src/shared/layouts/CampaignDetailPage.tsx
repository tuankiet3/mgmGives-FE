import {
  ArrowLeft,
  Calendar,
  Clock,
  Coins,
  EyeOff,
  Gift,
  Heart,
  MessageSquare,
  TrendingUp,
  User,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { type Campaign, getCampaign } from '@/features/campaigns/api';
import { type DonationResponseData, getCampaignDonations } from '@/features/donations/api';
import { DonationModal } from '@/features/donations/components/DonationModal';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/Table';

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const campaignId = Number(id);

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [donations, setDonations] = useState<DonationResponseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Thank You Popup States
  const [showThankYou, setShowThankYou] = useState(false);
  const [donatedAmount, setDonatedAmount] = useState<number | null>(null);

  // Filter States
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'MONEY' | 'GOODS'>('ALL');

  const fetchData = useCallback(async () => {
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
  }, [campaignId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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

  const handleDonationSuccess = (amount?: number) => {
    if (amount) {
      setDonatedAmount(amount);
      setShowThankYou(true);
    }
    // Refresh stats and supporters list
    fetchData();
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
    if (typeFilter === 'GOODS' && d.type !== 'GOODS') return false;
    return true;
  });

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
              onClick={() => setIsModalOpen(true)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-lg shadow-sm cursor-pointer disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed border-none text-xs"
            >
              {isClosed ? 'Campaign Closed' : 'Donate Now'}
            </Button>
          </div>
        </div>
      </div>

      {/* Supporters Ledger List */}
      <div className="border border-gray-200 rounded-xl bg-white shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h3 className="text-sm font-bold text-gray-800 flex items-center gap-2">
            <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
            Public Supporters ({donations.length})
          </h3>

          <div className="flex border border-gray-200 rounded-lg p-0.5 bg-white text-[10px] font-bold">
            {(['ALL', 'MONEY', 'GOODS'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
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
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50/20">
                <TableHead className="font-bold text-gray-700 text-xs w-[180px]">Donor</TableHead>
                <TableHead className="font-bold text-gray-700 text-xs w-[100px]">Type</TableHead>
                <TableHead className="font-bold text-gray-700 text-xs">
                  Contribution Details
                </TableHead>
                <TableHead className="font-bold text-gray-700 text-xs w-[140px]">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDonations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10 text-xs text-gray-400 italic">
                    No contributions recorded yet. Be the first to donate!
                  </TableCell>
                </TableRow>
              ) : (
                filteredDonations.map((d) => {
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
                          <span className="text-xs font-bold text-gray-950">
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
                        <div className="space-y-1">
                          {d.type === 'MONEY' ? (
                            <span className="text-xs font-extrabold text-gray-900">
                              {formatVND(d.amount)}
                            </span>
                          ) : (
                            <span className="text-xs font-semibold text-gray-900">{d.detail}</span>
                          )}
                          {d.detail && d.type === 'MONEY' && d.detail !== d.campaignName && (
                            <p className="text-[10px] text-gray-500 italic max-w-lg bg-gray-50 rounded px-2.5 py-1.5 border-l-2 border-gray-300 flex items-start gap-1">
                              <MessageSquare className="h-3 w-3 text-gray-400 mt-0.5 shrink-0" />"
                              {d.detail}"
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
      </div>

      {/* Donation Modal Form */}
      {isModalOpen && (
        <DonationModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          campaignId={campaign.id}
          campaignName={campaign.title}
          onSuccess={handleDonationSuccess}
          prefillMoneyOnly={true} // Special flag for Money-only configuration
        />
      )}

      {/* Thank You Confirmation Popup */}
      <Dialog
        isOpen={showThankYou}
        onClose={() => setShowThankYou(false)}
        title="Thank you!"
        className="max-w-md text-center p-6"
      >
        <div className="flex flex-col items-center space-y-4 mt-2">
          <div className="h-16 w-16 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 scale-100 animate-pulse">
            <Heart className="h-8 w-8 text-blue-600 fill-blue-600/10" />
          </div>
          <h2 className="text-lg font-black text-gray-900">Contribution Recorded</h2>
          <p className="text-xs text-gray-500 max-w-xs leading-normal">
            Your donation of{' '}
            <span className="font-bold text-gray-900">{formatVND(donatedAmount || 0)}</span> has
            been recorded. Thank you for making a difference!
          </p>
          <div className="pt-4 w-full">
            <Button
              type="button"
              onClick={() => setShowThankYou(false)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer border-none text-xs"
            >
              Close
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
