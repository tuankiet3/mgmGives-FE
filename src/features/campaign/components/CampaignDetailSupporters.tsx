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
    <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 overflow-hidden">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex bg-gray-100 rounded-full p-1 text-sm font-medium shrink-0">
          <button
            type="button"
            onClick={() => setMainTab('LEDGER')}
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${
              mainTab === 'LEDGER'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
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
            className={`px-4 py-2 rounded-full transition-all cursor-pointer ${
              mainTab === 'WALL'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            Messages Wall ({wallDonations.length})
          </button>
        </div>

        {mainTab === 'LEDGER' && (
          <div className="flex bg-gray-100 rounded-full p-1 text-xs font-medium">
            {(['ALL', 'MONEY', 'GOODS'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setTypeFilter(tab);
                  setCurrentPage(0);
                }}
                className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                  typeFilter === tab
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-900'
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
                <TableRow className="bg-gray-50/50 hover:bg-gray-50/50">
                  <TableHead className="font-semibold text-gray-900 text-sm w-[180px]">
                    Donor
                  </TableHead>
                  <TableHead className="font-semibold text-gray-900 text-sm w-[100px]">
                    Type
                  </TableHead>
                  <TableHead className="font-semibold text-gray-900 text-sm">
                    Contribution Details
                  </TableHead>
                  <TableHead className="font-semibold text-gray-900 text-sm w-[140px]">
                    Date
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedDonations.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center py-12 text-sm text-gray-500 italic"
                    >
                      No contributions recorded yet. Be the first to donate!
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedDonations.map((d) => {
                    const isAnon = d.isAnonymous;
                    return (
                      <TableRow key={d.id} className="hover:bg-gray-50/50 transition-colors">
                        <TableCell className="font-medium text-gray-900">
                          {isAnon ? (
                            <span className="text-sm font-medium text-gray-500 flex items-center gap-1.5">
                              <EyeOff className="h-4 w-4 text-gray-400" />
                              Anonymous
                            </span>
                          ) : (
                            <span className="text-sm font-semibold text-gray-900">
                              {d.donorName || 'Donor'}
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm font-medium text-gray-600">
                            {d.type === 'MONEY' ? (
                              <>
                                <Coins className="h-4 w-4 text-emerald-500" />
                                Money
                              </>
                            ) : (
                              <>
                                <Gift className="h-4 w-4 text-purple-500" />
                                Goods
                              </>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-2">
                            {d.type === 'MONEY' ? (
                              isCampaignAdmin ? (
                                <span className="text-sm font-bold text-gray-900">
                                  {d.amount != null ? formatVND(d.amount) : '—'}
                                </span>
                              ) : (
                                <span className="text-sm font-bold text-gray-400 tracking-[0.2em] select-none">
                                  *****
                                </span>
                              )
                            ) : (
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
                                        className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700"
                                      >
                                        {formattedCat}
                                      </span>
                                    );
                                  })}
                                {d.deliveryMethod && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                                    {d.deliveryMethod === 'COURIER' ? 'Shipped' : 'In-person'}
                                  </span>
                                )}
                              </div>
                            )}
                            {d.message && (
                              <p className="text-xs text-gray-600 italic max-w-lg bg-gray-50 rounded-lg px-3 py-2 border-l-2 border-primary/40 flex items-start gap-1.5">
                                <MessageSquare className="h-3.5 w-3.5 text-gray-400 mt-0.5 shrink-0" />
                                <span
                                  className={d.isMessageHidden ? 'line-through text-gray-400' : ''}
                                >
                                  "{d.message}"
                                </span>
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          <div className="flex items-center gap-1.5 font-medium">
                            <Clock className="h-4 w-4 text-gray-400" />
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
            <div className="flex justify-between items-center pt-4 border-t border-gray-100 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 0))}
                disabled={currentPage === 0}
                className="cursor-pointer text-xs rounded-full"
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
                className="cursor-pointer text-xs rounded-full"
              >
                Next
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          {paginatedWall.length === 0 ? (
            <div className="text-center py-12 text-sm text-gray-500 italic">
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
                      className={`rounded-2xl border p-5 transition-all duration-200 ${
                        d.isMessageHidden
                          ? 'bg-amber-50/30 border-amber-200 shadow-sm'
                          : 'bg-white border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-4 flex-wrap sm:flex-nowrap">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-gray-900">
                              {isAnon ? (
                                <span className="text-sm font-medium text-gray-500 inline-flex items-center gap-1.5">
                                  <EyeOff className="h-4 w-4 text-gray-400" />
                                  Anonymous
                                </span>
                              ) : (
                                d.donorName || 'Donor'
                              )}
                            </span>
                            <span className="text-xs text-gray-400 font-medium">•</span>
                            <span className="text-xs text-gray-500 font-medium flex items-center gap-1.5">
                              <Clock className="h-4 w-4 text-gray-400" />
                              {formatDate(d.createdAt)}
                            </span>
                            {d.isMessageHidden && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                Hidden by Admin
                              </span>
                            )}
                          </div>

                          <div className="inline-flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100 text-xs font-semibold text-gray-700 mt-1">
                            {d.type === 'MONEY' ? (
                              <>
                                <Coins className="h-4 w-4 text-emerald-500" />
                                {isCampaignAdmin ? (
                                  <span>
                                    Donated {d.amount != null ? formatVND(d.amount) : '—'}
                                  </span>
                                ) : (
                                  <span>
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
                                <span>Donated</span>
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
                                        className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700"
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
                            className="flex items-center gap-1.5 py-1.5 px-3 text-xs font-semibold border-gray-200 cursor-pointer text-gray-600 hover:text-gray-900 transition-colors bg-white hover:bg-gray-50 rounded-lg"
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

                      <div className="mt-4 text-sm leading-relaxed text-gray-700 font-medium italic pl-4 border-l-2 border-primary/40">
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

              {wallTotalPages > 1 && (
                <div className="flex justify-between items-center pt-4 border-t border-gray-100 mt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setWallPage((p) => Math.max(p - 1, 0))}
                    disabled={wallPage === 0}
                    className="cursor-pointer text-xs rounded-full"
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
                    className="cursor-pointer text-xs rounded-full"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
