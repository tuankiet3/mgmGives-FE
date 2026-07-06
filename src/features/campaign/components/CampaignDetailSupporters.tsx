import { Clock, Coins, Eye, EyeOff, Gift, MessageSquare } from 'lucide-react';
import type { DonationResponseData } from '@/features/donations/api';
import { Button } from '@/shared/components/ui/Button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/Table';

interface CampaignDetailSupportersProps {
  donations: DonationResponseData[];
  mainTab: 'LEDGER' | 'WALL';
  setMainTab: (tab: 'LEDGER' | 'WALL') => void;
  typeFilter: 'ALL' | 'MONEY' | 'GOODS';
  setTypeFilter: (filter: 'ALL' | 'MONEY' | 'GOODS') => void;
  currentPage: number;
  setCurrentPage: (page: number | ((prev: number) => number)) => void;
  wallPage: number;
  setWallPage: (page: number | ((prev: number) => number)) => void;
  handleToggleMessageHide: (id: number, currentHidden: boolean) => void;
  filteredDonations: DonationResponseData[];
  totalPages: number;
  paginatedDonations: DonationResponseData[];
  wallDonations: DonationResponseData[];
  wallTotalPages: number;
  paginatedWall: DonationResponseData[];
  isCampaignAdmin: boolean;
  hideTabSelector?: boolean;
}

export function CampaignDetailSupporters({
  donations,
  mainTab,
  setMainTab,
  typeFilter,
  setTypeFilter,
  currentPage,
  setCurrentPage,
  wallPage,
  setWallPage,
  handleToggleMessageHide,
  totalPages,
  paginatedDonations,
  wallDonations,
  wallTotalPages,
  paginatedWall,
  isCampaignAdmin,
  hideTabSelector = false,
}: CampaignDetailSupportersProps) {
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
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="overflow-hidden">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        {!hideTabSelector ? (
          <div className="flex bg-slate-100/80 rounded-full p-1 text-sm font-semibold shrink-0 border border-slate-200/20">
            <button
              type="button"
              onClick={() => setMainTab('LEDGER')}
              className={`px-4 py-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                mainTab === 'LEDGER'
                  ? 'bg-white text-gray-900 shadow-sm border border-gray-100/30'
                  : 'text-gray-500 hover:text-gray-950'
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
              className={`px-4 py-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                mainTab === 'WALL'
                  ? 'bg-white text-gray-900 shadow-sm border border-gray-100/30'
                  : 'text-gray-500 hover:text-gray-950'
              }`}
            >
              Messages Wall ({wallDonations.length})
            </button>
          </div>
        ) : (
          <div className="text-lg font-bold text-gray-900 font-display">
            {mainTab === 'LEDGER'
              ? `Contributions (${donations.length})`
              : `Messages (${wallDonations.length})`}
          </div>
        )}

        {mainTab === 'LEDGER' && (
          <div className="flex bg-slate-100/80 rounded-full p-1 text-xs font-semibold border border-slate-200/20">
            {(['ALL', 'MONEY', 'GOODS'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setTypeFilter(tab);
                  setCurrentPage(0);
                }}
                className={`px-3 py-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  typeFilter === tab
                    ? 'bg-white text-gray-900 shadow-sm border border-gray-100/30'
                    : 'text-gray-500 hover:text-gray-950'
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
                <TableRow className="bg-slate-50/60 hover:bg-slate-50/60 border-b border-gray-100/70">
                  <TableHead className="font-bold text-gray-800 text-xs uppercase tracking-wider w-[180px] py-3.5">
                    Donor
                  </TableHead>
                  <TableHead className="font-bold text-gray-800 text-xs uppercase tracking-wider w-[100px] py-3.5">
                    Type
                  </TableHead>
                  <TableHead className="font-bold text-gray-800 text-xs uppercase tracking-wider py-3.5">
                    Contribution Details
                  </TableHead>
                  <TableHead className="font-bold text-gray-800 text-xs uppercase tracking-wider w-[140px] py-3.5">
                    Date
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedDonations.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center py-16 text-sm text-gray-400 italic"
                    >
                      No contributions recorded yet. Be the first to donate!
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedDonations.map((d) => {
                    const isAnon = d.isAnonymous;
                    return (
                      <TableRow
                        key={d.id}
                        className="hover:bg-slate-50/20 border-b border-gray-100/40 transition-colors"
                      >
                        <TableCell className="font-medium text-gray-900 py-4">
                          {isAnon ? (
                            <span className="text-sm font-medium text-gray-400 flex items-center gap-1.5">
                              <EyeOff className="h-4 w-4 text-gray-300" />
                              Anonymous
                            </span>
                          ) : (
                            <span className="text-sm font-bold text-gray-900">
                              {d.donorName || 'Donor'}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex items-center text-xs font-semibold">
                            {d.type === 'MONEY' ? (
                              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full border border-emerald-100/30">
                                <Coins className="h-3.5 w-3.5 text-emerald-650" />
                                Money
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full border border-purple-100/30">
                                <Gift className="h-3.5 w-3.5 text-purple-650" />
                                Goods
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="space-y-2">
                            {d.type === 'MONEY' ? (
                              isCampaignAdmin ? (
                                <span className="text-base font-extrabold text-slate-900 font-display">
                                  {d.amount != null ? formatVND(d.amount) : '—'}
                                </span>
                              ) : (
                                <span className="text-sm font-bold text-gray-400 tracking-[0.2em] select-none">
                                  *****
                                </span>
                              )
                            ) : (
                              <div className="space-y-1.5">
                                <span className="text-sm font-bold text-slate-900">{d.detail}</span>
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                  {d.goodsCategory &&
                                    d.goodsCategory.split(',').map((cat) => {
                                      const cleanCat = cat.trim();
                                      if (!cleanCat) return null;
                                      const formattedCat =
                                        cleanCat.charAt(0).toUpperCase() +
                                        cleanCat.slice(1).toLowerCase();
                                      return (
                                        <span
                                          key={cleanCat}
                                          className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-650 border border-purple-100/20"
                                        >
                                          {formattedCat}
                                        </span>
                                      );
                                    })}
                                  {d.deliveryMethod && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-650 border border-blue-100/20">
                                      {d.deliveryMethod === 'COURIER' ? 'Shipped' : 'In-person'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                            {d.message && (
                              <p className="text-xs text-slate-650 italic max-w-lg bg-slate-50/75 rounded-2xl px-4 py-3 border-l-2 border-primary/50 flex items-start gap-2 shadow-xs">
                                <MessageSquare className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                                <span
                                  className={
                                    d.isMessageHidden
                                      ? 'line-through text-gray-300'
                                      : 'not-italic font-medium text-slate-600'
                                  }
                                >
                                  "{d.message}"
                                </span>
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-gray-500 py-4">
                          <div className="flex items-center gap-1.5 font-medium text-xs text-gray-400">
                            <Clock className="h-4 w-4 text-gray-350" />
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

          {totalPages > 1 && (
            <div className="flex justify-between items-center pt-5 border-t border-gray-150/40 mt-5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 0))}
                disabled={currentPage === 0}
                className="cursor-pointer text-xs rounded-full font-semibold border-gray-200/80 px-4"
              >
                Previous
              </Button>
              <span className="text-xs text-gray-450 font-semibold">
                Page {currentPage + 1} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages - 1))}
                disabled={currentPage === totalPages - 1}
                className="cursor-pointer text-xs rounded-full font-semibold border-gray-200/80 px-4"
              >
                Next
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          {paginatedWall.length === 0 ? (
            <div className="text-center py-16 text-sm text-gray-400 italic">
              No dedication messages posted yet. Be the first to leave a message!
            </div>
          ) : (
            <>
              <div className="space-y-4">
                {paginatedWall.map((d) => {
                  const isAnon = d.isAnonymous;
                  return (
                    <div
                      key={d.id}
                      className={`rounded-3xl border p-5 sm:p-6 transition-all duration-300 ${
                        d.isMessageHidden
                          ? 'bg-amber-50/20 border-amber-200/60 shadow-xs'
                          : 'bg-slate-50/20 border-slate-100/70 shadow-sm hover:shadow-md hover:border-gray-200/60 hover:bg-slate-50/50'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-4 flex-wrap sm:flex-nowrap">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-gray-900">
                              {isAnon ? (
                                <span className="text-sm font-semibold text-gray-400 inline-flex items-center gap-1.5 bg-slate-100/60 px-2.5 py-0.5 rounded-full border border-slate-200/20">
                                  <EyeOff className="h-3.5 w-3.5 text-gray-450" />
                                  Anonymous
                                </span>
                              ) : (
                                <span className="font-bold text-slate-900">
                                  {d.donorName || 'Donor'}
                                </span>
                              )}
                            </span>
                            <span className="text-xs text-gray-300 font-medium">•</span>
                            <span className="text-xs text-gray-400 font-semibold flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 text-gray-300" />
                              {formatDate(d.createdAt)}
                            </span>
                            {d.isMessageHidden && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-850 shadow-xs border border-amber-200/30 animate-pulse">
                                Hidden by Admin
                              </span>
                            )}
                          </div>

                          <div className="inline-flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-100 shadow-[0_2px_10px_rgba(0,0,0,0.015)] text-xs font-bold text-slate-700 mt-1">
                            {d.type === 'MONEY' ? (
                              <>
                                <Coins className="h-4 w-4 text-emerald-500" />
                                {isCampaignAdmin ? (
                                  <span className="text-slate-800">
                                    Donated{' '}
                                    <span className="text-emerald-700 font-extrabold">
                                      {d.amount != null ? formatVND(d.amount) : '—'}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="text-slate-800">
                                    Donated{' '}
                                    <span className="font-bold text-gray-400 tracking-[0.2em] select-none">
                                      *****
                                    </span>
                                  </span>
                                )}
                              </>
                            ) : (
                              <>
                                <Gift className="h-4 w-4 text-purple-500" />
                                <span className="text-slate-800">
                                  Donated Goods:{' '}
                                  <span className="text-purple-700 font-extrabold">{d.detail}</span>
                                </span>
                                {d.goodsCategory &&
                                  d.goodsCategory.split(',').map((cat) => {
                                    const cleanCat = cat.trim();
                                    if (!cleanCat) return null;
                                    const formattedCat =
                                      cleanCat.charAt(0).toUpperCase() +
                                      cleanCat.slice(1).toLowerCase();
                                    return (
                                      <span
                                        key={cleanCat}
                                        className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-purple-50 text-purple-650 border border-purple-100/20"
                                      >
                                        {formattedCat}
                                      </span>
                                    );
                                  })}
                              </>
                            )}
                          </div>
                        </div>

                        {isCampaignAdmin && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleMessageHide(d.id, !!d.isMessageHidden)}
                            className="flex items-center gap-1.5 py-1.5 px-3.5 text-xs font-bold border-gray-200 cursor-pointer text-gray-650 hover:text-gray-900 transition-colors bg-white hover:bg-slate-50/70 rounded-xl shadow-xs"
                          >
                            {d.isMessageHidden ? (
                              <>
                                <Eye className="h-4 w-4 text-emerald-500" />
                                Unhide
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-4 w-4 text-red-500" />
                                Hide
                              </>
                            )}
                          </Button>
                        )}
                      </div>

                      <div className="mt-4.5 text-sm leading-relaxed text-slate-700 pl-4 border-l-2 border-primary/40 font-medium bg-white/40 p-3 rounded-r-2xl border border-l-0 border-slate-100/30 shadow-xs">
                        {d.isMessageHidden && isCampaignAdmin ? (
                          <span className="text-gray-300 line-through italic">
                            "{d.message || 'No dedication message'}"
                          </span>
                        ) : (
                          <span className="text-slate-700">"{d.message}"</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {wallTotalPages > 1 && (
                <div className="flex justify-between items-center pt-5 border-t border-gray-150/40 mt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setWallPage((p) => Math.max(p - 1, 0))}
                    disabled={wallPage === 0}
                    className="cursor-pointer text-xs rounded-full font-semibold border-gray-200/80 px-4"
                  >
                    Previous
                  </Button>
                  <span className="text-xs text-gray-450 font-semibold">
                    Page {wallPage + 1} of {wallTotalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setWallPage((p) => Math.min(p + 1, wallTotalPages - 1))}
                    disabled={wallPage === wallTotalPages - 1}
                    className="cursor-pointer text-xs rounded-full font-semibold border-gray-200/80 px-4"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
