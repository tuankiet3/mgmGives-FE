import { Badge } from '@/shared/components/ui/Badge';
import { formatVND } from '@/shared/utils/currency';
import type { AdminDashboardOverview } from '../types';

export function DashboardStatCards({ overview }: { overview: AdminDashboardOverview }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      <div className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 transition-all duration-300 group">
        <div className="flex items-center justify-between mb-3">
          <Badge className="bg-blue-50 text-blue-600 border-0 hover:bg-blue-50 text-[12px] font-medium tracking-wider px-2.5 py-0.5">
            Total users
          </Badge>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <h3 className="text-2xl font-bold text-gray-900 tracking-tight">
              {overview.totalEmployees}
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-medium">
              {overview.newUsersThisMonth > 0
                ? `+${overview.newUsersThisMonth} new this month`
                : 'All actived users'}
            </p>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 transition-all duration-300 group">
        <div className="flex items-center justify-between mb-3">
          <Badge className="bg-orange-50 text-orange-600 border-0 hover:bg-orange-50 text-[12px] font-medium tracking-wider px-2.5 py-0.5">
            Campaign admins
          </Badge>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <h3 className="text-2xl font-bold text-gray-900 tracking-tight">
              {overview.campaignAdmins}
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-medium">Admin role users</p>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 transition-all duration-300 group">
        <div className="flex items-center justify-between mb-3">
          <Badge className="bg-green-50 text-green-600 border-0 hover:bg-green-50 text-[12px] font-medium tracking-wider px-2.5 py-0.5">
            Total campaigns
          </Badge>
        </div>
        <div className="flex items-end justify-between">
          <div>
            <h3 className="text-3xl font-bold text-gray-900 tracking-tight">
              {overview.totalCampaigns}
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-medium">
              {overview.pendingCampaigns > 0
                ? `${overview.pendingCampaigns} pending`
                : 'All campaigns'}
            </p>
          </div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-white border border-gray-100 p-5 shadow-[0_2px_12px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)] hover:-translate-y-0.5 transition-all duration-300 group">
        <div className="flex items-center justify-between mb-3">
          <Badge className="bg-yellow-50 text-yellow-600 border-0 hover:bg-white text-[12px] font-medium tracking-wider px-2.5 py-0.5">
            Total donation
          </Badge>
        </div>
        <div className="flex items-end justify-between">
          <div className="min-w-0 flex-1">
            <h3
              className="text-3xl font-bold text-gray-900 tracking-tight truncate"
              title={formatVND(overview.totalDonation)}
            >
              {formatVND(overview.totalDonation)}
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-medium">Confirmed donations this year</p>
          </div>
        </div>
      </div>
    </div>
  );
}
