import DOMPurify from 'dompurify';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Award,
  Bell,
  Clock,
  Coins,
  Gift,
  Heart,
  Megaphone,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
// Campaign cover images (rotated by campaign ID since DB has no image field)
import img0 from '@/assets/image/587060747_1431972062266474_4260127970844541890_n.jpg';
import img1 from '@/assets/image/587076095_1431972252266455_2724063343294000030_n.jpg';
import img2 from '@/assets/image/587166980_1431972155599798_2870125998105226046_n.jpg';
import img3 from '@/assets/image/587552566_1431972432266437_3626031113326396229_n.jpg';
import img4 from '@/assets/image/587797709_1431971872266493_6845680819369462396_n (1).jpg';
import img5 from '@/assets/image/587917354_1431971958933151_4503624089503503278_n.jpg';
import img6 from '@/assets/image/588438542_1431972205599793_3469771675844585170_n.jpg';
import img7 from '@/assets/image/588471027_1431972238933123_2350945228291246321_n.jpg';
import img8 from '@/assets/image/588562958_1431972428933104_8072517601409147699_n.jpg';
import img9 from '@/assets/image/589645709_1431972215599792_7382593888191806808_n.jpg';
import { useAuthUser } from '@/features/auth/hooks';
import { TempDashboard } from '@/features/auth/pages';
import { type DashboardOverviewData, getDashboardOverview } from '@/features/dashboard/api';
import { useDashboardSocket } from '@/features/dashboard/hooks/useDashboardSocket';
import { ROUTES } from '@/shared/constants/routes';

const CAMPAIGN_IMAGES = [img0, img1, img2, img3, img4, img5, img6, img7, img8, img9];

const getActivityIconAndStyle = (act: {
  type: 'NOTIFICATION' | 'ANNOUNCEMENT';
  title: string;
  message: string;
}) => {
  const isNoti = act.type === 'NOTIFICATION';
  if (!isNoti) {
    return {
      icon: <Megaphone className="h-4.5 w-4.5" />,
      style:
        'bg-purple-50/80 text-purple-600 border-purple-100/30 shadow-[0_0_10px_rgba(147,51,234,0.08)]',
    };
  }

  const msg = act.message.toLowerCase();
  const title = act.title.toLowerCase();
  const isDonation = msg.includes('donation') || title.includes('donation');

  if (isDonation) {
    if (
      msg.includes('reject') ||
      title.includes('reject') ||
      msg.includes('fail') ||
      title.includes('fail')
    ) {
      return {
        icon: <AlertCircle className="h-4.5 w-4.5" />,
        style: 'bg-red-50/80 text-red-600 border-red-100/30 shadow-[0_0_10px_rgba(239,68,68,0.08)]',
      };
    }
    // Default to successful donation update (Emerald Heart)
    return {
      icon: <Heart className="h-4.5 w-4.5 fill-current" />,
      style:
        'bg-emerald-50/80 text-emerald-600 border-emerald-100/30 shadow-[0_0_10px_rgba(16,185,129,0.08)]',
    };
  }

  return {
    icon: <Bell className="h-4.5 w-4.5" />,
    style: 'bg-blue-50/80 text-blue-600 border-blue-100/30 shadow-[0_0_10px_rgba(37,99,235,0.08)]',
  };
};

const formatVND = (value: number): string =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
    .format(value)
    .replace(/\s₫/, ' VND');

const formatDate = (dateStr: string): string =>
  new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const getRemainingDays = (endDateStr: string): number =>
  Math.max(0, Math.ceil((new Date(endDateStr).getTime() - Date.now()) / 86_400_000));

const getTimeAgo = (dateStr: string): string => {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data: user } = useAuthUser();
  const [data, setData] = useState<DashboardOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Core fetch — no synchronous setState before first await (safe to call from useEffect)
  const fetchDashboardData = useCallback(async () => {
    try {
      const res = await getDashboardOverview();
      if (res.success && res.result) {
        setData(res.result);
        setError(null);
      } else {
        setError(res.message || 'Failed to retrieve dashboard data.');
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('An error occurred while connecting to the server.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Retry handler — synchronous setState is fine here (called from a click event, not an effect)
  const handleRetry = useCallback(() => {
    setError(null);
    setLoading(true);
    void fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    if (user?.status !== 'INACTIVE') {
      void fetchDashboardData();
    }
  }, [user, fetchDashboardData]);

  // Subscribe to real-time update events via WebSocket
  useDashboardSocket(() => {
    if (user?.status !== 'INACTIVE') {
      console.log('Real-time dashboard update event received. Refetching dashboard data...');
      void fetchDashboardData();
    }
  });

  if (user?.status === 'INACTIVE') {
    return <TempDashboard />;
  }

  // Loading state (Skeleton screens)
  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        {/* Banner Skeleton */}
        <div className="h-40 rounded-2xl bg-gray-200" />

        {/* Summary Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-gray-200" />
          ))}
        </div>

        {/* Recommended Campaigns Skeleton */}
        <div className="space-y-4">
          <div className="h-6 w-48 bg-gray-200 rounded-lg" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-gray-200" />
            ))}
          </div>
        </div>

        {/* Two Column Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-64 rounded-2xl bg-gray-200" />
          <div className="h-64 rounded-2xl bg-gray-200" />
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50/50 p-8 text-center max-w-2xl mx-auto my-12 shadow-sm">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-gray-900 mb-2">Something went wrong</h3>
        <p className="text-sm text-gray-600 mb-6">{error}</p>
        <button
          type="button"
          onClick={handleRetry}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-all shadow-sm hover:shadow-md cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" />
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#F8FAFC] -m-6 p-6 lg:-m-8 lg:p-8 overflow-hidden">
      {/* Subtle radial mesh gradient circles in background */}
      <div className="absolute top-10 left-1/4 w-96 h-96 bg-blue-100/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/3 right-1/4 w-[450px] h-[450px] bg-indigo-100/20 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 space-y-8 pb-8">
        {/* 1. Hero Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-650 to-blue-900 text-white p-8 md:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-[0_15px_30px_-10px_rgba(37,99,235,0.3)] border border-white/10 group">
          {/* Glow sphere background elements inside banner */}
          <div className="absolute -right-16 -top-16 w-64 h-64 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none animate-pulse duration-5000" />
          <div className="absolute left-1/4 -bottom-16 w-48 h-48 bg-indigo-400/25 rounded-full blur-3xl pointer-events-none animate-pulse duration-4000" />
          {/* Sparkling mesh overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent pointer-events-none" />

          <div className="space-y-2.5 relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/95 text-[10px] font-bold uppercase tracking-widest backdrop-blur-md border border-white/5">
              ✨ Welcome back
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight bg-clip-text bg-gradient-to-r from-white via-white to-cyan-100">
              Welcome back, {user?.fullName ? user.fullName.split(' ').pop() : 'Tan'} 👋
            </h1>
            <p className="text-xs md:text-sm text-blue-100/90 max-w-xl leading-relaxed font-medium">
              Explore meaningful campaigns, support your colleagues, and make a positive impact
              together.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0 relative z-10">
            <button
              type="button"
              onClick={() => navigate(ROUTES.CAMPAIGNS)}
              className="px-5 py-3 bg-white hover:bg-slate-50 text-blue-600 font-bold rounded-xl text-xs md:text-sm transition-all duration-300 shadow-[0_4px_12px_rgba(255,255,255,0.15)] hover:shadow-[0_8px_24px_rgba(255,255,255,0.3)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] flex items-center gap-1.5 cursor-pointer"
            >
              Browse campaigns
              <ArrowUpRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate(ROUTES.MY_CAMPAIGNS)}
              className="px-5 py-3 bg-white/10 hover:bg-white/15 border border-white/10 hover:border-white/20 text-white font-bold rounded-xl text-xs md:text-sm transition-all duration-300 backdrop-blur-md active:scale-[0.98] cursor-pointer"
            >
              Start a campaign
            </button>
          </div>
        </div>

        {/* 2. Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card: Total Donated */}
          <div className="relative overflow-hidden rounded-2xl border border-white bg-white/90 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.045)] ring-1 ring-black/[0.02] hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 group flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Total Donated
              </p>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight transition-colors duration-300">
                {formatVND(data?.totalDonatedAmount || 0)}
              </h3>
              <p className="text-[10px] text-gray-400 font-semibold">Total amount contributed</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-emerald-50/80 text-emerald-600 border border-emerald-100/50 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(16,185,129,0.12)] group-hover:shadow-[0_0_20px_rgba(16,185,129,0.25)] transition-all duration-300">
              <Heart className="h-5.5 w-5.5 fill-current" />
            </div>
          </div>

          {/* Card: Active Campaigns */}
          <div className="relative overflow-hidden rounded-2xl border border-white bg-white/90 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.045)] ring-1 ring-black/[0.02] hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 group flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Active Campaigns
              </p>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight transition-colors duration-300">
                {data?.activeCampaignsCount || 0}
              </h3>
              <p className="text-[10px] text-gray-400 font-semibold">
                Running campaigns on platform
              </p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-blue-50/80 text-blue-600 border border-blue-100/50 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(37,99,235,0.12)] group-hover:shadow-[0_0_20px_rgba(37,99,235,0.25)] transition-all duration-300">
              <TrendingUp className="h-5.5 w-5.5" />
            </div>
          </div>

          {/* Card: Followed Campaigns */}
          <div className="relative overflow-hidden rounded-2xl border border-white bg-white/90 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.045)] ring-1 ring-black/[0.02] hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 group flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Followed Campaigns
              </p>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight transition-colors duration-300">
                {data?.followedCampaignsCount || 0}
              </h3>
              <p className="text-[10px] text-gray-400 font-semibold">Campaigns you are following</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-amber-50/80 text-amber-600 border border-amber-100/50 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(245,158,11,0.12)] group-hover:shadow-[0_0_20px_rgba(245,158,11,0.25)] transition-all duration-300">
              <Bell className="h-5.5 w-5.5" />
            </div>
          </div>

          {/* Card: Completed Campaigns */}
          <div className="relative overflow-hidden rounded-2xl border border-white bg-white/90 p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.045)] ring-1 ring-black/[0.02] hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 group flex items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Completed Campaigns
              </p>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight transition-colors duration-300">
                {data?.completedCampaignsCount || 0}
              </h3>
              <p className="text-[10px] text-gray-400 font-semibold">Finished campaigns</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-purple-50/80 text-purple-600 border border-purple-100/50 flex items-center justify-center shrink-0 shadow-[0_0_15px_rgba(147,51,234,0.12)] group-hover:shadow-[0_0_20px_rgba(147,51,234,0.25)] transition-all duration-300">
              <Award className="h-5.5 w-5.5" />
            </div>
          </div>
        </div>

        {/* 3. Recommended Campaigns */}
        <div className="space-y-5 pt-2">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <Heart className="h-5 w-5 text-red-500 fill-red-500" />
              Recommended Campaigns
            </h2>
            <button
              type="button"
              onClick={() => navigate(ROUTES.CAMPAIGNS)}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 group cursor-pointer transition-colors duration-200"
            >
              See all
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {!data?.recommendedCampaigns || data.recommendedCampaigns.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center text-slate-400 text-sm">
              No active campaigns recommended at the moment.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {data.recommendedCampaigns.map((c) => {
                const percentage =
                  c.target > 0 ? Math.min(Math.round((c.currentRaised / c.target) * 100), 100) : 0;
                const remainingDays = getRemainingDays(c.endDate);
                const idNum = Number(c.id);
                const imageIndex = Number.isNaN(idNum)
                  ? String(c.id)
                      .split('')
                      .reduce((acc, char) => acc + char.charCodeAt(0), 0)
                  : idNum;
                const coverImage = CAMPAIGN_IMAGES[imageIndex % CAMPAIGN_IMAGES.length];

                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate(`/campaigns/${c.id}`)}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white bg-white/90 shadow-[0_8px_30px_rgb(0,0,0,0.025)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.06)] hover:border-blue-100/80 transition-all duration-300 cursor-pointer text-left h-full w-full font-inherit focus:outline-none"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-50 shrink-0">
                      <img
                        src={coverImage}
                        alt={c.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute top-3.5 right-3.5 bg-white/90 backdrop-blur-md px-3 py-1 rounded-xl text-[10px] font-bold text-blue-600 shadow-sm border border-blue-50/20">
                        {remainingDays === 0 ? 'Ends Today' : `${remainingDays} days left`}
                      </div>
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-1.5">
                        <h3 className="text-sm font-bold text-slate-800 line-clamp-1 group-hover:text-blue-600 transition-colors duration-200">
                          {c.title}
                        </h3>
                        <div
                          className="text-[11px] text-slate-400 leading-relaxed font-medium line-clamp-2 prose prose-sm max-w-none [&>*]:m-0"
                          // biome-ignore lint/security/noDangerouslySetInnerHtml: Need to render HTML descriptions
                          dangerouslySetInnerHTML={{
                            __html: DOMPurify.sanitize(c.description || ''),
                          }}
                        />
                      </div>

                      {/* Progress */}
                      <div className="space-y-2.5 pt-2.5 border-t border-slate-100/60">
                        <div className="flex justify-between text-[10px] font-bold">
                          <span className="text-blue-600">{percentage}% raised</span>
                          <span className="text-slate-800">{formatVND(c.currentRaised)}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden relative">
                          <div
                            className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 rounded-full transition-all duration-500 relative after:absolute after:right-0 after:top-0 after:h-full after:w-2 after:bg-white/60 after:blur-[1px]"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[9px] text-slate-400 font-semibold">
                          <span>Target: {formatVND(c.target)}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 4 & 5. Balanced 2-Column: Recent Donations & Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Donations */}
          <div className="space-y-4 flex flex-col">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
                <Coins className="h-5 w-5 text-emerald-500" />
                Recent Donations
              </h2>
              <button
                type="button"
                onClick={() => navigate(ROUTES.MY_DONATIONS)}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 group cursor-pointer transition-colors duration-200"
              >
                View All
                <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>

            {!data?.recentDonations || data.recentDonations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center text-slate-400 text-sm h-[360px] flex flex-col justify-center items-center">
                <p className="mb-2">You haven't made any donations yet.</p>
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.CAMPAIGNS)}
                  className="text-blue-600 font-bold cursor-pointer hover:underline bg-transparent border-none p-0 inline text-left"
                >
                  Explore campaigns
                </button>
              </div>
            ) : (
              <div className="overflow-y-auto rounded-2xl border border-white bg-white/90 backdrop-blur-sm shadow-[0_8px_30px_rgb(0,0,0,0.02)] divide-y divide-slate-100 h-[360px]">
                {data.recentDonations.map((d) => (
                  <div
                    key={d.id}
                    className="p-4 flex items-center justify-between hover:bg-slate-50/40 transition-colors duration-200"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                          d.type === 'MONEY'
                            ? 'bg-emerald-50/80 text-emerald-600 border border-emerald-100/40 shadow-sm'
                            : 'bg-amber-50/80 text-amber-600 border border-amber-100/40 shadow-sm'
                        }`}
                      >
                        {d.type === 'MONEY' ? (
                          <Coins className="h-4.5 w-4.5" />
                        ) : (
                          <Gift className="h-4.5 w-4.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-800 truncate max-w-[150px] sm:max-w-xs">
                          {d.campaignName}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span
                            className={`text-[8px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                              d.status === 'CONFIRMED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100/30'
                                : d.status === 'PENDING'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-100/30'
                                  : 'bg-red-50 text-red-700 border border-red-100/30'
                            }`}
                          >
                            {d.status}
                          </span>
                          <span className="text-[9px] text-slate-400 font-semibold">
                            {formatDate(d.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-slate-800">
                        {d.type === 'MONEY'
                          ? formatVND(d.amount ?? 0)
                          : d.detail || 'Goods Donation'}
                      </p>
                      <p className="text-[9px] text-slate-400 mt-0.5 font-semibold">
                        {d.type === 'MONEY' ? 'Via Bank Transfer' : 'Hand delivered'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activities */}
          <div className="space-y-4 flex flex-col">
            <h2 className="text-lg font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-500" />
              Recent Activities
            </h2>

            <div className="rounded-2xl border border-white bg-white/90 backdrop-blur-sm shadow-[0_8px_30px_rgb(0,0,0,0.02)] flex flex-col justify-between h-[360px]">
              {!data?.recentActivities || data.recentActivities.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-sm py-12">
                  No recent activities recorded.
                </div>
              ) : (
                <div className="overflow-y-auto flex-1 divide-y divide-slate-100/60 max-h-[360px]">
                  {data.recentActivities.map((act) => {
                    const { icon, style } = getActivityIconAndStyle(act);

                    return (
                      <div
                        key={act.id}
                        className="p-4 flex items-start gap-3 hover:bg-slate-50/40 transition-colors duration-200 group"
                      >
                        <div
                          className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 border ${style}`}
                        >
                          {icon}
                        </div>
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex justify-between items-baseline gap-4">
                            <h4 className="text-xs font-bold text-slate-800 truncate group-hover:text-blue-600 transition-colors duration-200">
                              {act.title}
                            </h4>
                            <span className="text-[9px] text-slate-400 font-semibold whitespace-nowrap shrink-0">
                              {getTimeAgo(act.createdAt)}
                            </span>
                          </div>

                          <p className="text-[10px] text-slate-400 leading-relaxed line-clamp-2 font-medium">
                            {act.message}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border-t border-slate-100 px-4 py-3.5 flex justify-between text-[9px] text-slate-400 font-bold shrink-0 bg-slate-50/20 rounded-b-2xl">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-blue-500 inline-block shadow-sm" />{' '}
                  Notification
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-purple-500 inline-block shadow-sm" />{' '}
                  Announcement
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
