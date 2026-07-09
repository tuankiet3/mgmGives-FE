import { ArrowRight, Coins, Gift } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/shared/constants/routes';
import { formatVND } from '@/shared/utils/currency';
import type { RecentDonationItem } from '../types';

const formatDate = (dateStr: string): string =>
  new Date(dateStr).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

export function RecentDonationsList({
  recentDonations,
}: {
  recentDonations: RecentDonationItem[];
}) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'ALL' | 'MONEY' | 'GOODS'>('ALL');

  const filteredDonations = recentDonations.filter((d) => {
    if (filter === 'ALL') return true;
    return d.type === filter;
  });

  return (
    <div className="rounded-2xl bg-white border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)] flex flex-col">
      <div className="flex items-center justify-between px-6 pt-5 pb-2">
        <h3 className="text-base font-semibold text-gray-900 tracking-tight">Recent donations</h3>
        <div className="inline-flex bg-gray-100/80 rounded-full p-1 text-xs font-medium">
          {(['ALL', 'MONEY', 'GOODS'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-4 py-1.5 rounded-full transition-all cursor-pointer font-semibold ${
                filter === tab
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-200/50'
              }`}
            >
              {tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => navigate(ROUTES.ADMIN_DONATIONS)}
          className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 group cursor-pointer transition-colors duration-200"
        >
          View all
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      <div className="flex-1 divide-y divide-gray-50">
        {filteredDonations.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-sm text-gray-400">
            No donations match this filter.
          </div>
        ) : (
          filteredDonations.map((donation) => {
            return (
              <div
                key={donation.id}
                className="flex items-center justify-between px-6 py-3.5 hover:bg-gray-50/50 transition-colors duration-200"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                      donation.type === 'MONEY'
                        ? 'bg-emerald-50 text-emerald-600 border border-emerald-100/50'
                        : 'bg-amber-50 text-amber-600 border border-amber-100/50'
                    }`}
                  >
                    {donation.type === 'MONEY' ? (
                      <Coins className="h-4 w-4" />
                    ) : (
                      <Gift className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate max-w-[180px]">
                      {donation.donorName}
                    </p>
                    <p className="text-[11px] text-gray-400 font-medium truncate max-w-[200px]">
                      {donation.donorEmail ? `${donation.donorEmail}` : ''}{' '}
                      {donation.campaignName && (
                        <span className="text-gray-300">· {donation.campaignName}</span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-800">
                      {donation.type === 'MONEY'
                        ? formatVND(Number(donation.amount ?? 0))
                        : donation.detail || 'Goods'}
                    </p>
                    <p className="text-[11px] text-gray-400">{formatDate(donation.createdAt)}</p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold leading-4 ${
                      donation.status === 'SUCCESSFUL'
                        ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/10'
                        : donation.status === 'PENDING'
                          ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/10'
                          : 'bg-red-50 text-red-700 ring-1 ring-red-600/10'
                    }`}
                  >
                    {donation.status.charAt(0) + donation.status.slice(1).toLowerCase()}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
