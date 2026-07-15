import { Link } from 'react-router-dom';
import { Badge } from '@/shared/components/ui/Badge';
import { Tooltip } from '@/shared/components/ui/Tooltip';
import { ROUTES } from '@/shared/constants/routes';
import { formatCompactNumber, formatFullCurrency } from '@/shared/utils/currency';
import type { AdminDashboardOverview } from '../types';

export function DashboardStatCards({ overview }: { overview: AdminDashboardOverview }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 place-items-stretch">
      <Link
        to={ROUTES.ADMIN_USERS}
        className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer block"
      >
        <div className="flex items-center justify-center mb-3">
          <Badge className="bg-blue-50 text-blue-600 border-0 hover:bg-blue-50 text-[12px] font-medium tracking-wider px-2.5 py-0.5">
            Total users
          </Badge>
        </div>
        <div className="flex flex-col items-center">
          <h3 className="text-2xl font-bold text-gray-900 tracking-tight">
            {overview.totalEmployees}
          </h3>
          <p className="text-xs text-gray-400 mt-1 font-medium">
            {overview.newUsersThisMonth > 0
              ? `+${overview.newUsersThisMonth} new this month`
              : 'All active users'}
          </p>
        </div>
      </Link>

      <Link
        to={ROUTES.ADMIN_CAMPAIGNS}
        className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer block"
      >
        <div className="flex items-center justify-center mb-3">
          <Badge className="bg-green-50 text-green-600 border-0 hover:bg-green-50 text-[12px] font-medium tracking-wider px-2.5 py-0.5">
            Total campaigns
          </Badge>
        </div>
        <div className="flex flex-col items-center">
          <h3 className="text-3xl font-bold text-gray-900 tracking-tight">
            {overview.totalCampaigns}
          </h3>
          <p className="text-xs text-gray-400 mt-1 font-medium">
            {overview.pendingCampaigns > 0
              ? `${overview.pendingCampaigns} pending`
              : 'All campaigns'}
          </p>
        </div>
      </Link>

      <Link
        to={ROUTES.ADMIN_CAMPAIGNS}
        className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer block"
      >
        <div className="flex items-center justify-center mb-3">
          <Badge className="bg-indigo-50 text-indigo-600 border-0 hover:bg-indigo-50 text-[12px] font-medium tracking-wider px-2.5 py-0.5">
            Active campaigns
          </Badge>
        </div>
        <div className="flex flex-col items-center">
          <h3 className="text-3xl font-bold text-gray-900 tracking-tight">
            {overview.activeCampaigns}
          </h3>
          <p className="text-xs text-gray-400 mt-1 font-medium">Running campaigns</p>
        </div>
      </Link>

      <Link
        to={ROUTES.ADMIN_DONATIONS}
        className="relative rounded-2xl bg-white border border-gray-100 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer block @container"
      >
        <div className="flex items-center justify-center mb-3">
          <Badge className="bg-yellow-50 text-yellow-600 border-0 hover:bg-yellow-50 text-[12px] font-medium tracking-wider px-2.5 py-0.5">
            Total donation
          </Badge>
        </div>
        <div className="flex flex-col items-center">
          {overview.totalDonation >= 1_000_000_000 ? (
            <Tooltip content={`Exact amount: ${formatFullCurrency(overview.totalDonation, 'VND')}`}>
              <h3
                className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight flex flex-col @[280px]:flex-row @[280px]:items-baseline gap-y-0.5 @[280px]:gap-x-1 focus:outline-hidden cursor-default relative"
                aria-label={`Total donation: ${formatFullCurrency(overview.totalDonation, 'VND')}`}
              >
                {/* Compact display shown when text container is narrow (< 280px) */}
                <span className="@[280px]:hidden">
                  {formatCompactNumber(overview.totalDonation)}
                </span>
                {/* Full display shown when text container is wide (>= 280px) */}
                <span className="hidden @[280px]:inline">
                  {new Intl.NumberFormat('en-US').format(overview.totalDonation)}
                </span>
                <span className="text-xs md:text-sm font-semibold text-gray-400 shrink-0">VND</span>
              </h3>
            </Tooltip>
          ) : (
            <Tooltip content={`Exact amount: ${formatFullCurrency(overview.totalDonation, 'VND')}`}>
              <h3
                className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight flex flex-col @[160px]:flex-row @[160px]:items-baseline gap-y-0.5 @[160px]:gap-x-1 focus:outline-hidden cursor-default relative"
                aria-label={`Total donation: ${formatFullCurrency(overview.totalDonation, 'VND')}`}
              >
                {/* Compact display shown when text container is narrow (< 160px) */}
                <span className="@[160px]:hidden">
                  {formatCompactNumber(overview.totalDonation)}
                </span>
                {/* Full display shown when text container is wide (>= 160px) */}
                <span className="hidden @[160px]:inline">
                  {new Intl.NumberFormat('en-US').format(overview.totalDonation)}
                </span>
                <span className="text-xs md:text-sm font-semibold text-gray-400 shrink-0">VND</span>
              </h3>
            </Tooltip>
          )}
          <p className="text-xs text-gray-400 mt-1 font-medium">Confirmed donations this year</p>
        </div>
      </Link>
    </div>
  );
}
