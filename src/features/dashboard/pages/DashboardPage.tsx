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
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuthUser } from '@/features/auth/hooks';
import { TempDashboard } from '@/features/auth/pages';
import { type DashboardOverviewData, getDashboardOverview } from '@/features/dashboard/api';
import { useDashboardSocket } from '@/features/dashboard/hooks/useDashboardSocket';
import { ROUTES } from '@/shared/constants/routes';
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

const getActivityIconAndStyle = (act: {
  type: 'NOTIFICATION' | 'ANNOUNCEMENT' | 'DONATION';
  title: string;
  message: string;
}) => {
  if (act.type === 'ANNOUNCEMENT') {
    return {
      icon: <Megaphone className="h-4.5 w-4.5" />,
      style:
        'bg-purple-50/80 text-purple-600 border-purple-100/30 shadow-[0_0_10px_rgba(147,51,234,0.08)]',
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
        icon: <AlertCircle className="h-4.5 w-4.5" />,
        style: 'bg-red-50/80 text-red-600 border-red-100/30 shadow-[0_0_10px_rgba(239,68,68,0.08)]',
      };
    }
    // Default to successful donation update (Blue Heart)
    return {
      icon: <Heart className="h-4.5 w-4.5 fill-current" />,
      style:
        'bg-blue-50/80 text-blue-600 border-blue-100/30 shadow-[0_0_10px_rgba(37,99,235,0.08)]',
    };
  }

  return {
    icon: <Bell className="h-4.5 w-4.5" />,
    style:
      'bg-indigo-50/80 text-indigo-600 border-indigo-100/30 shadow-[0_0_10px_rgba(79,70,229,0.08)]',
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
      {/* Dynamic blurred glow spots in background */}
      <div className="absolute top-10 left-1/4 w-[450px] h-[450px] bg-blue-100/25 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-[500px] h-[500px] bg-indigo-100/20 rounded-full blur-[120px] pointer-events-none" />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="relative z-10 space-y-8 pb-8"
      >
        {/* 1. Hero Welcome Banner */}
        <motion.div
          variants={itemVariants}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-650 to-indigo-900 text-white p-8 md:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-[0_20px_50px_rgba(37,99,235,0.2)] border border-white/10 group"
        >
          {/* Glowing mesh accents */}
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none group-hover:scale-110 transition-transform duration-1000" />
          <div className="absolute left-1/3 -bottom-20 w-64 h-64 bg-indigo-400/30 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/5 via-transparent to-transparent pointer-events-none" />

          <div className="space-y-3.5 relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white/90 text-[10px] font-bold uppercase tracking-widest backdrop-blur-md border border-white/5 shadow-sm">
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
            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => navigate(ROUTES.CAMPAIGNS)}
              className="px-5 py-3 bg-white hover:bg-slate-50 text-blue-600 font-bold rounded-xl text-xs md:text-sm transition-colors duration-250 shadow-[0_4px_12px_rgba(255,255,255,0.15)] flex items-center gap-1.5 cursor-pointer"
            >
              Browse campaigns
              <ArrowUpRight className="h-4 w-4" />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => navigate(ROUTES.MY_CAMPAIGNS)}
              className="px-5 py-3 bg-white/10 hover:bg-white/15 border border-white/10 hover:border-white/20 text-white font-bold rounded-xl text-xs md:text-sm transition-colors duration-250 backdrop-blur-md cursor-pointer"
            >
              Start a campaign
            </motion.button>
          </div>
        </motion.div>

        {/* 2. Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card: Total Donated */}
          <motion.div
            variants={itemVariants}
            whileHover={{ y: -4, scale: 1.01 }}
            className="relative overflow-hidden rounded-2xl border border-white/50 bg-white/70 backdrop-blur-md p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_45px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.01] hover:border-emerald-100/50 transition-all duration-300 group flex items-center justify-between gap-4"
          >
            <div className="space-y-1 relative z-10">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Total Donated
              </p>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight transition-colors duration-300">
                {formatVND(data?.totalDonatedAmount || 0)}
              </h3>
              <p className="text-[10px] text-gray-400 font-semibold">Total amount contributed</p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-emerald-50/80 text-emerald-600 border border-emerald-100/40 flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(16,185,129,0.08)] group-hover:scale-105 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-350 relative z-10">
              <Heart className="h-5.5 w-5.5 fill-current" />
            </div>
          </motion.div>

          {/* Card: Active Campaigns */}
          <motion.div
            variants={itemVariants}
            whileHover={{ y: -4, scale: 1.01 }}
            className="relative overflow-hidden rounded-2xl border border-white/50 bg-white/70 backdrop-blur-md p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_45px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.01] hover:border-blue-100/50 transition-all duration-300 group flex items-center justify-between gap-4"
          >
            <div className="space-y-1 relative z-10">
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
            <div className="h-12 w-12 rounded-2xl bg-blue-50/80 text-blue-600 border border-blue-100/40 flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(37,99,235,0.08)] group-hover:scale-105 group-hover:bg-blue-500 group-hover:text-white transition-all duration-350 relative z-10">
              <TrendingUp className="h-5.5 w-5.5" />
            </div>
          </motion.div>

          {/* Card: Followed Campaigns */}
          <motion.div
            variants={itemVariants}
            whileHover={{ y: -4, scale: 1.01 }}
            className="relative overflow-hidden rounded-2xl border border-white/50 bg-white/70 backdrop-blur-md p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_45px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.01] hover:border-amber-100/50 transition-all duration-300 group flex items-center justify-between gap-4"
          >
            <div className="space-y-1 relative z-10">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Followed Campaigns
              </p>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight transition-colors duration-300">
                {data?.followedCampaignsCount || 0}
              </h3>
              <p className="text-[10px] text-gray-400 font-semibold">Campaigns you are following</p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-amber-50/80 text-amber-600 border border-amber-100/40 flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(245,158,11,0.08)] group-hover:scale-105 group-hover:bg-amber-500 group-hover:text-white transition-all duration-350 relative z-10">
              <Bell className="h-5.5 w-5.5" />
            </div>
          </motion.div>

          {/* Card: Completed Campaigns */}
          <motion.div
            variants={itemVariants}
            whileHover={{ y: -4, scale: 1.01 }}
            className="relative overflow-hidden rounded-2xl border border-white/50 bg-white/70 backdrop-blur-md p-6 shadow-[0_8px_30px_rgb(0,0,0,0.015)] hover:shadow-[0_20px_45px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.01] hover:border-purple-100/50 transition-all duration-300 group flex items-center justify-between gap-4"
          >
            <div className="space-y-1 relative z-10">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Completed Campaigns
              </p>
              <h3 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight transition-colors duration-300">
                {data?.completedCampaignsCount || 0}
              </h3>
              <p className="text-[10px] text-gray-400 font-semibold">Finished campaigns</p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-purple-50/80 text-purple-600 border border-purple-100/40 flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(147,51,234,0.08)] group-hover:scale-105 group-hover:bg-purple-500 group-hover:text-white transition-all duration-350 relative z-10">
              <Award className="h-5.5 w-5.5" />
            </div>
          </motion.div>
        </div>

        {/* 3. Recommended Campaigns */}
        <motion.div variants={itemVariants} className="space-y-5 pt-2">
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
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white bg-white/80 shadow-[0_8px_30px_rgb(0,0,0,0.025)] hover:shadow-[0_20px_45px_rgba(0,0,0,0.055)] hover:border-blue-100/80 transition-all duration-300 cursor-pointer text-left h-full w-full font-inherit focus:outline-none"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-50 shrink-0">
                      <img
                        src={coverImage}
                        alt={c.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-700"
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
                          // biome-ignore lint/security/noDangerouslySetInnerHtml: Need to render HTML descriptions
                          dangerouslySetInnerHTML={{
                            __html: filterCardDescription(DOMPurify.sanitize(c.description || '')),
                          }}
                        />
                      </div>

                      {/* Progress */}
                      <div className="space-y-2.5 pt-2.5 border-t border-slate-100/60">
                        <div className="flex justify-between text-[10px] font-bold">
                          <span className="text-blue-600">{progressPercent}% raised</span>
                          <span className="text-slate-800">{formatVND(raisedVal)}</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden relative">
                          <div
                            className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 rounded-full transition-all duration-500 relative after:absolute after:right-0 after:top-0 after:h-full after:w-2 after:bg-white/60 after:blur-[1px]"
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

        {/* 4 & 5. Balanced 2-Column: Recent Donations & Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Donations */}
          <motion.div variants={itemVariants} className="space-y-4 flex flex-col">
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
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 backdrop-blur-md p-8 text-center text-slate-400 text-sm h-[360px] flex flex-col justify-center items-center">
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
              <div className="overflow-y-auto rounded-2xl border border-white/50 bg-white/70 backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.015)] divide-y divide-slate-100 h-[360px] custom-scrollbar">
                {data.recentDonations.map((d) => (
                  <div
                    key={d.id}
                    className="p-4 flex items-center justify-between hover:bg-slate-50/50 transition-colors duration-250 group"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 border ${
                          d.type === 'MONEY'
                            ? 'bg-emerald-50/80 text-emerald-600 border-emerald-100/40 shadow-sm'
                            : 'bg-amber-50/80 text-amber-600 border-amber-100/40 shadow-sm'
                        }`}
                      >
                        {d.type === 'MONEY' ? (
                          <Coins className="h-5 w-5" />
                        ) : (
                          <Gift className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-slate-800 truncate max-w-[150px] sm:max-w-xs group-hover:text-blue-600 transition-colors duration-200">
                          {d.campaignName}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span
                            className={`text-[8px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                              d.status === 'SUCCESSFUL'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100/30'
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
                      <p className="text-xs font-extrabold text-slate-800">
                        {d.type === 'MONEY'
                          ? d.amount != null
                            ? formatVND(Number(d.amount))
                            : '*****'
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
          </motion.div>

          {/* Recent Activities */}
          <motion.div variants={itemVariants} className="space-y-4 flex flex-col">
            <h2 className="text-lg font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-500" />
              Recent Activities
            </h2>

            <div className="rounded-2xl border border-white/50 bg-white/70 backdrop-blur-md shadow-[0_8px_30px_rgb(0,0,0,0.015)] flex flex-col justify-between h-[360px]">
              {!data?.recentActivities || data.recentActivities.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-sm py-12">
                  No recent activities recorded.
                </div>
              ) : (
                <div className="overflow-y-auto flex-1 divide-y divide-slate-100/60 max-h-[360px] custom-scrollbar">
                  {data.recentActivities.map((act) => {
                    const { icon, style } = getActivityIconAndStyle(act);

                    return (
                      <div
                        key={act.id}
                        className="p-4 flex items-start gap-3 hover:bg-slate-50/50 transition-colors duration-250 group relative overflow-hidden"
                      >
                        {/* Type indicator vertical bar */}
                        <div
                          className={`absolute left-0 top-0 bottom-0 w-[3px] scale-y-0 group-hover:scale-y-100 transition-transform duration-300 origin-center ${
                            act.type === 'DONATION'
                              ? 'bg-blue-500'
                              : act.type === 'ANNOUNCEMENT'
                                ? 'bg-purple-500'
                                : 'bg-indigo-500'
                          }`}
                        />
                        <div
                          className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 border transition-all duration-300 group-hover:scale-105 ${style}`}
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

              <div className="border-t border-slate-100 px-5 py-3.5 flex justify-between text-[9px] text-slate-400 font-bold shrink-0 bg-slate-50/30 rounded-b-2xl">
                <span className="flex items-center gap-1.5">
                  <Bell className="h-3.5 w-3.5 text-indigo-500" /> Notification
                </span>
                <span className="flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 text-blue-500 fill-current" /> Donation
                </span>
                <span className="flex items-center gap-1.5">
                  <Megaphone className="h-3.5 w-3.5 text-purple-500" /> Announcement
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
