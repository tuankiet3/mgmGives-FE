import DOMPurify from 'dompurify';
import { motion } from 'framer-motion';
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
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import heroImg2 from '@/assets/image/587060747_1431972062266474_4260127970844541890_n.jpg';
import heroImg3 from '@/assets/image/587917354_1431971958933151_4503624089503503278_n.jpg';
import heroImg1 from '@/assets/image/588562958_1431972428933104_8072517601409147699_n.jpg';
import { useAuthUser } from '@/features/auth/hooks';
import { TempDashboard } from '@/features/auth/pages';
import { useJoinedCampaigns } from '@/features/campaign_member/hooks/hooks';
import { type DashboardOverviewData, getDashboardOverview } from '@/features/dashboard/api';
import { useDashboardSocket } from '@/features/dashboard/hooks/useDashboardSocket';
import { useNotificationSocket } from '@/features/notification/hooks/useNotificationSocket';
import { Tooltip } from '@/shared/components/ui';
import { ROUTES } from '@/shared/constants/routes';
import { formatCompactNumber, formatFullCurrency } from '@/shared/utils/currency';
import { parseUTCDate } from '@/shared/utils/format';
import { filterCardDescription } from '@/shared/utils/html';
import { getMediaUrl } from '@/shared/utils/media';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 100,
      damping: 15,
    },
  },
};

const campaignHeroImages = [heroImg1, heroImg2, heroImg3];

const getActivityIconAndStyle = (act: {
  type: 'NOTIFICATION' | 'ANNOUNCEMENT' | 'DONATION';
  title: string;
  message: string;
}) => {
  if (act.type === 'ANNOUNCEMENT') {
    return {
      icon: <Megaphone className="h-4 w-4" />,
      style: 'bg-emerald-50 text-emerald-500 border-emerald-100/50 shadow-sm',
    };
  }

  const msg = act.message.toLowerCase();
  const title = act.title.toLowerCase();
  const isDonation =
    act.type === 'DONATION' || msg.includes('donation') || title.includes('donation');

  if (isDonation) {
    if (
      msg.includes('reject') ||
      title.includes('reject') ||
      msg.includes('fail') ||
      title.includes('fail')
    ) {
      return {
        icon: <AlertCircle className="h-4 w-4" />,
        style: 'bg-red-50 text-red-600 border-red-100/50 shadow-sm',
      };
    }
    return {
      icon: <Heart className="h-4 w-4 fill-current" />,
      style: 'bg-rose-50 text-rose-500 border-rose-100/50 shadow-sm',
    };
  }

  return {
    icon: <Bell className="h-4 w-4" />,
    style: 'bg-amber-50 text-amber-500 border-amber-100/50 shadow-sm',
  };
};

const formatVND = (value: number): string =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' })
    .format(value)
    .replace(/\s₫/, ' VND');

const formatDate = (dateStr: string): string =>
  parseUTCDate(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const getRemainingDays = (endDateStr: string): number =>
  Math.max(0, Math.ceil((new Date(endDateStr).getTime() - Date.now()) / 86_400_000));

const getTimeAgo = (dateStr: string): string => {
  const diffMs = Date.now() - parseUTCDate(dateStr).getTime();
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

  // Fetch Joined Campaigns data using the exact same React Query hook as Joined Campaigns page
  const { data: joinedCampaignsPageData, isLoading: joinedLoading } = useJoinedCampaigns({
    page: 0,
    size: 1,
  });

  const joinedCount = joinedCampaignsPageData?.totalElements ?? 0;

  // Core fetch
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

  useDashboardSocket(() => {
    if (user?.status !== 'INACTIVE') {
      console.log('Real-time dashboard update event received. Refetching dashboard data...');
      void fetchDashboardData();
    }
  });

  useNotificationSocket(() => {
    if (user?.status !== 'INACTIVE') {
      console.log('Real-time notification socket event received. Refetching dashboard data...');
      void fetchDashboardData();
    }
  });

  if (user?.status === 'INACTIVE') {
    return <TempDashboard />;
  }

  const isPageLoading = loading || joinedLoading;

  // Loading state (Skeleton screens)
  if (isPageLoading) {
    return (
      <div className="space-y-8 animate-pulse p-1">
        {/* Banner Skeleton */}
        <div className="h-44 rounded-3xl bg-gray-200/80" />

        {/* Summary Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-gray-200/80" />
          ))}
        </div>

        {/* Recommended Campaigns Skeleton */}
        <div className="space-y-4">
          <div className="h-6 w-48 bg-gray-200/80 rounded-lg" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 rounded-2xl bg-gray-200/80" />
            ))}
          </div>
        </div>

        {/* Two Column Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="h-[380px] rounded-2xl bg-gray-200/80" />
          <div className="h-[380px] rounded-2xl bg-gray-200/80" />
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
    <div className="relative min-h-screen -m-6 overflow-hidden bg-transparent p-6 lg:-m-8 lg:p-8">
      {/* Subtle non-slop background glow effects */}
      <div className="absolute top-10 left-1/4 w-[450px] h-[450px] bg-blue-50/20 rounded-full blur-[110px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-[500px] h-[500px] bg-indigo-50/30 rounded-full blur-[130px] pointer-events-none" />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="relative z-10 space-y-8 pb-8"
      >
        {/* 1. Welcome Banner */}
        <motion.div
          variants={itemVariants}
          className="group relative h-[380px] overflow-hidden rounded-2xl border border-white/20 bg-gradient-to-br from-[#1E3B8A] via-[#2E2A72] to-[#0F172A] p-6 text-white shadow-[0_18px_55px_rgba(30,59,138,0.18)] md:h-[440px] md:p-8"
        >
          <div className="absolute inset-0 bg-slate-950">
            <motion.div
              className="flex h-full w-max"
              animate={{ x: ['0%', '-50%'] }}
              transition={{
                duration: Math.max(30, campaignHeroImages.length * 7),
                ease: 'linear',
                repeat: Number.POSITIVE_INFINITY,
              }}
            >
              {[0, 1].flatMap((round) =>
                campaignHeroImages.map((image) => (
                  <div
                    key={`${round}-${image}`}
                    className="h-full w-[680px] shrink-0 overflow-hidden border-r border-white/10 bg-slate-900 md:w-[780px]"
                  >
                    <img src={image} alt="" className="h-full w-full object-cover object-center" />
                  </div>
                )),
              )}
            </motion.div>
          </div>

          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,23,42,0.76)_0%,rgba(15,23,42,0.34)_45%,rgba(15,23,42,0.58)_100%),linear-gradient(180deg,rgba(15,23,42,0.08)_0%,rgba(15,23,42,0.46)_100%)]" />

          <div className="relative z-10 flex h-full flex-col justify-center gap-5 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-white/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white shadow-sm backdrop-blur-md">
                ✨ Welcome back
              </span>
              <h1 className="text-3xl font-black leading-tight tracking-normal text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)] md:text-4xl">
                Welcome back, {user?.fullName ? user.fullName.split(' ').pop() : 'Tan'} 👋
              </h1>
              <p className="max-w-xl text-sm font-semibold leading-6 text-white/86 drop-shadow-[0_1px_10px_rgba(0,0,0,0.45)] md:text-base">
                Explore active campaigns, support your colleagues, and make a positive impact today.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => navigate(ROUTES.CAMPAIGNS)}
                className="flex h-12 items-center gap-1.5 rounded-xl border border-white/28 bg-white/90 px-5 text-sm font-extrabold text-primary shadow-lg shadow-slate-950/12 backdrop-blur-md transition-all hover:bg-white cursor-pointer"
              >
                Browse campaigns
                <ArrowUpRight className="h-4 w-4" />
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => navigate(ROUTES.CREATE_CAMPAIGN)}
                className="h-12 rounded-xl border border-white/28 bg-white/14 px-5 text-sm font-extrabold text-white shadow-sm backdrop-blur-md transition-colors hover:bg-white/22 cursor-pointer"
              >
                Start a campaign
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* 2. Overview Stat Cards Redesign - Premium White Glass Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card: Total Donated */}
          <motion.div
            variants={itemVariants}
            whileHover={{ y: -4, scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => navigate(ROUTES.MY_DONATIONS)}
            className="relative rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.03)] transition-all duration-300 group flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-1 relative z-10 min-w-0 flex-1 @container">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">
                Total Donated
              </p>
              <Tooltip
                content={`Exact amount: ${formatFullCurrency(data?.totalDonatedAmount || 0, 'VND')}`}
              >
                {(data?.totalDonatedAmount || 0) >= 1_000_000_000 ? (
                  <h3
                    className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight flex flex-col @[280px]:flex-row @[280px]:items-baseline gap-y-0.5 @[280px]:gap-x-1 focus:outline-hidden cursor-default relative"
                    aria-label={`Total donated: ${formatFullCurrency(data?.totalDonatedAmount || 0, 'VND')}`}
                  >
                    {/* Compact display shown when text container is narrow (< 280px) */}
                    <span className="@[280px]:hidden">
                      {formatCompactNumber(data?.totalDonatedAmount || 0)}
                    </span>
                    {/* Full display shown when text container is wide (>= 280px) */}
                    <span className="hidden @[280px]:inline">
                      {new Intl.NumberFormat('en-US').format(data?.totalDonatedAmount || 0)}
                    </span>
                    <span className="text-xs md:text-sm font-semibold text-slate-400 shrink-0">
                      VND
                    </span>
                  </h3>
                ) : (
                  <h3
                    className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight flex flex-col @[160px]:flex-row @[160px]:items-baseline gap-y-0.5 @[160px]:gap-x-1 focus:outline-hidden cursor-default relative"
                    aria-label={`Total donated: ${formatFullCurrency(data?.totalDonatedAmount || 0, 'VND')}`}
                  >
                    {/* Compact display shown when text container is narrow (< 160px) */}
                    <span className="@[160px]:hidden">
                      {formatCompactNumber(data?.totalDonatedAmount || 0)}
                    </span>
                    {/* Full display shown when text container is wide (>= 160px) */}
                    <span className="hidden @[160px]:inline">
                      {new Intl.NumberFormat('en-US').format(data?.totalDonatedAmount || 0)}
                    </span>
                    <span className="text-xs md:text-sm font-semibold text-slate-400 shrink-0">
                      VND
                    </span>
                  </h3>
                )}
              </Tooltip>
              <p className="text-[10px] text-slate-400 font-medium truncate">
                Total amount contributed
              </p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100/30 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-300">
              <Heart className="h-5 w-5 fill-current" />
            </div>
          </motion.div>

          {/* Card: Joined Campaigns (Replaced Active Campaigns) */}
          <motion.div
            variants={itemVariants}
            whileHover={{ y: -4, scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => navigate(ROUTES.JOINED_CAMPAIGNS)}
            className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.03)] transition-all duration-300 group flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-1 relative z-10 min-w-0 flex-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">
                Joined Campaigns
              </p>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight truncate">
                {joinedCount}
              </h3>
              <p className="text-[10px] text-slate-400 font-medium truncate">
                Campaigns you have joined
              </p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100/30 group-hover:bg-blue-500 group-hover:text-white transition-all duration-300">
              <Users className="h-5 w-5" />
            </div>
          </motion.div>

          {/* Card: Completed Campaigns */}
          <motion.div
            variants={itemVariants}
            whileHover={{ y: -4, scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => navigate(ROUTES.MY_CAMPAIGNS)}
            className="relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.03)] transition-all duration-300 group flex items-center justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-1 relative z-10 min-w-0 flex-1">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">
                Completed Campaigns
              </p>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight truncate">
                {data?.completedCampaignsCount || 0}
              </h3>
              <p className="text-[10px] text-slate-400 font-medium truncate">
                Completed joined campaigns
              </p>
            </div>
            <div className="h-12 w-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 border border-purple-100/30 group-hover:bg-purple-500 group-hover:text-white transition-all duration-300">
              <Award className="h-5 w-5" />
            </div>
          </motion.div>
        </div>

        {/* 3. Recommended Campaigns */}
        <motion.div variants={itemVariants} className="space-y-5 pt-2">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
              <Heart className="h-4.5 w-4.5 text-red-500 fill-red-500 animate-pulse" />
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
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white/50 p-8 text-center text-slate-400 text-sm">
              No active campaigns recommended at the moment.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {data.recommendedCampaigns.map((c) => {
                const targetVal = c.target || 0;
                const raisedVal = c.currentRaised || 0;
                const rawPercent = targetVal > 0 ? (raisedVal / targetVal) * 100 : 0;
                const progressPercent =
                  rawPercent > 0 && rawPercent < 0.01
                    ? '0.01'
                    : Math.min(100, rawPercent).toFixed(2);
                const remainingDays = getRemainingDays(c.endDate || '');
                const coverImage = getMediaUrl(c.coverImageUrl);

                return (
                  <motion.button
                    key={c.id}
                    whileHover={{ y: -6, scale: 1.005 }}
                    type="button"
                    onClick={() => navigate(`/campaigns/${c.id}`)}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-[0_4px_25px_rgba(0,0,0,0.01)] hover:shadow-[0_16px_36px_rgba(0,0,0,0.04)] hover:border-blue-100 transition-all duration-350 cursor-pointer text-left h-full w-full font-inherit focus:outline-none"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-50 shrink-0">
                      <img
                        src={coverImage}
                        alt={c.title}
                        className="h-full w-full object-cover group-hover:scale-102 transition-transform duration-700"
                      />
                      <div className="absolute top-3.5 right-3.5 bg-white/95 backdrop-blur-md px-3 py-1 rounded-xl text-[10px] font-bold text-blue-600 shadow-sm border border-blue-50/20">
                        {remainingDays === 0 ? 'Ends Today' : `${remainingDays} days left`}
                      </div>
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-1.5">
                        <h3 className="text-sm font-bold text-slate-800 line-clamp-1 group-hover:text-blue-600 transition-colors duration-200">
                          {c.title}
                        </h3>
                        <div
                          className="text-[11px] text-slate-400 leading-relaxed font-medium line-clamp-2 prose prose-sm max-w-none break-words w-full [&>*]:m-0"
                          // biome-ignore lint/security/noDangerouslySetInnerHtml: Render HTML
                          dangerouslySetInnerHTML={{
                            __html: filterCardDescription(DOMPurify.sanitize(c.description || '')),
                          }}
                        />
                      </div>

                      {/* Progress */}
                      <div className="space-y-2.5 pt-2.5 border-t border-slate-50">
                        <div className="flex justify-between text-[10px] font-bold">
                          <span className="text-blue-600">{progressPercent}% raised</span>
                          <span className="text-slate-800">{formatVND(raisedVal)}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden relative">
                          <div
                            className="h-full bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full transition-all duration-500 relative"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[9px] text-slate-400 font-semibold">
                          <span>Target: {formatVND(targetVal)}</span>
                        </div>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* 4 & 5. Balanced 2-Column Scrollable: Recent Donations & Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Donations */}
          <motion.div variants={itemVariants} className="space-y-4 flex flex-col">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
                <Coins className="h-4.5 w-4.5 text-emerald-500" />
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
            <div className="rounded-2xl border border-slate-100 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.01)] flex flex-col justify-between h-[380px]">
              {!data?.recentDonations || data.recentDonations.length === 0 ? (
                <div className="flex-1 flex flex-col justify-center items-center text-slate-400 text-sm p-8 text-center">
                  <p className="mb-2">You haven't made any donations yet.</p>
                  <button
                    type="button"
                    onClick={() => navigate(ROUTES.CAMPAIGNS)}
                    className="text-blue-600 font-bold cursor-pointer hover:underline bg-transparent border-none p-0 inline text-left text-xs"
                  >
                    Explore campaigns
                  </button>
                </div>
              ) : (
                <div className="overflow-y-auto flex-1 divide-y divide-slate-50 h-[330px] custom-scrollbar scroll-smooth">
                  {data.recentDonations.map((d) => (
                    <div
                      key={d.id}
                      className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors duration-200 group"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border ${
                            d.type === 'MONEY'
                              ? 'bg-emerald-50 text-emerald-600 border-emerald-100/30'
                              : 'bg-amber-50 text-amber-600 border-amber-100/30'
                          }`}
                        >
                          {d.type === 'MONEY' ? (
                            <Coins className="h-4.5 w-4.5" />
                          ) : (
                            <Gift className="h-4.5 w-4.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-700 truncate max-w-[150px] sm:max-w-xs group-hover:text-blue-600 transition-colors duration-200">
                            {d.campaignName}
                          </h4>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span
                              className={`text-[8px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                                d.status === 'SUCCESSFUL'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100/10'
                                  : d.status === 'PENDING'
                                    ? 'bg-amber-50 text-amber-700 border border-amber-100/10'
                                    : 'bg-red-50 text-red-700 border border-red-100/10'
                              }`}
                            >
                              {d.status}
                            </span>
                            <span className="text-[9px] text-slate-400 font-medium">
                              {formatDate(d.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-extrabold text-slate-800">
                          {d.type === 'MONEY'
                            ? d.amount != null
                              ? formatVND(Number(d.amount))
                              : '*****'
                            : d.detail || 'Goods Donation'}
                        </p>
                        <p className="text-[9px] text-slate-400 mt-0.5 font-medium">
                          {d.type === 'MONEY' ? 'Via Bank Transfer' : 'Hand delivered'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="border-t border-slate-50 px-5 py-3 flex justify-between text-[9px] text-slate-400 font-bold shrink-0 bg-slate-50/30 rounded-b-2xl">
                <span className="flex items-center gap-1.5">
                  <Coins className="h-3.5 w-3.5 text-emerald-500" /> Money Donation
                </span>
                <span className="flex items-center gap-1.5">
                  <Gift className="h-3.5 w-3.5 text-amber-500" /> Goods Donation
                </span>
              </div>
            </div>
          </motion.div>

          {/* Recent Activities */}
          <motion.div variants={itemVariants} className="space-y-4 flex flex-col">
            <h2 className="text-base font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-blue-500" />
              Recent Activities
            </h2>

            <div className="rounded-2xl border border-slate-100 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.01)] flex flex-col justify-between h-[380px]">
              {!data?.recentActivities || data.recentActivities.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-sm py-12">
                  No recent activities recorded.
                </div>
              ) : (
                <div className="overflow-y-auto flex-1 divide-y divide-slate-50 h-[330px] custom-scrollbar scroll-smooth">
                  {data.recentActivities.map((act) => {
                    const { icon, style } = getActivityIconAndStyle(act);

                    return (
                      // biome-ignore lint/a11y/noStaticElementInteractions: Interactive list item element
                      // biome-ignore lint/a11y/useKeyWithClickEvents: Click handler is handled appropriately via cursor style
                      <div
                        key={act.id}
                        onClick={() => act.linkUrl && navigate(act.linkUrl)}
                        className={`p-4 flex items-start gap-3 hover:bg-slate-50/50 transition-colors duration-200 group relative overflow-hidden ${
                          act.linkUrl ? 'cursor-pointer' : ''
                        }`}
                      >
                        {/* Type indicator vertical bar */}
                        <div
                          className={`absolute left-0 top-0 bottom-0 w-[2.5px] scale-y-0 group-hover:scale-y-100 transition-transform duration-300 origin-center ${
                            act.type === 'DONATION'
                              ? 'bg-rose-400'
                              : act.type === 'ANNOUNCEMENT'
                                ? 'bg-emerald-400'
                                : 'bg-amber-400'
                          }`}
                        />
                        <div
                          className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 border border-slate-100 ${style}`}
                        >
                          {icon}
                        </div>
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex justify-between items-baseline gap-4">
                            <h4 className="text-xs font-bold text-slate-700 truncate group-hover:text-blue-600 transition-colors duration-200">
                              {act.title}
                            </h4>
                            <span className="text-[9px] text-slate-400 font-medium whitespace-nowrap shrink-0">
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

              <div className="border-t border-slate-50 px-5 py-3 flex justify-between text-[9px] text-slate-400 font-bold shrink-0 bg-slate-50/30 rounded-b-2xl">
                <span className="flex items-center gap-1.5">
                  <Bell className="h-3.5 w-3.5 text-amber-500" /> Notification
                </span>
                <span className="flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500" /> Donation
                </span>
                <span className="flex items-center gap-1.5">
                  <Megaphone className="h-3.5 w-3.5 text-emerald-500" /> Announcement
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
