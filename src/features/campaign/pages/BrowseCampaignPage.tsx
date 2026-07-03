import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { CampaignCard, CampaignEmptyState, CampaignFilters, CampaignSearch } from '../components';
import { useBrowseCampaigns } from '../hooks';

export default function BrowseCampaignPage() {
  const {
    searchQuery,
    setSearchQuery,
    selectedCategoryIds,
    statusFilter,
    priorityFilter,
    sortBy,
    currentPage,
    setCurrentPage,
    categories,
    campaigns,
    totalPages,
    isLoading,
    handleCategoryChange,
    handleStatusChange,
    handlePriorityChange,
    handleSortChange,
  } = useBrowseCampaigns();

  if (isLoading && campaigns.length === 0) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="h-8 w-48 bg-muted animate-pulse rounded"></div>
        <div className="flex flex-col gap-4 sm:flex-row">
          <div className="h-10 w-full sm:w-1/3 bg-muted animate-pulse rounded"></div>
          <div className="h-10 w-full sm:w-2/3 bg-muted animate-pulse rounded"></div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-[400px] bg-muted animate-pulse rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-2 py-2 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Browse campaigns</h1>
          <p className="text-muted-foreground">
            Discover ongoing initiatives from across mgm and beyond.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center bg-card p-3 rounded-xl shadow-sm border">
        <CampaignSearch value={searchQuery} onChange={setSearchQuery} />
        <CampaignFilters
          categories={categories}
          selectedCategoryIds={selectedCategoryIds}
          onCategoryChange={handleCategoryChange}
          status={statusFilter}
          onStatusChange={handleStatusChange}
          priority={priorityFilter}
          onPriorityChange={handlePriorityChange}
          sortBy={sortBy}
          onSortChange={handleSortChange}
        />
      </div>

      <div>
        {campaigns.length > 0 ? (
          <motion.div layout className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {campaigns.map((campaign) => (
                <motion.div
                  key={campaign.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                >
                  <CampaignCard campaign={campaign} />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : (
          <CampaignEmptyState />
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-8 border-t">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 0))}
            disabled={currentPage === 0}
            className="flex items-center gap-1"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </Button>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPages }, (_, i) => i).map((pageNum) => (
              <Button
                key={pageNum}
                variant={currentPage === pageNum ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCurrentPage(pageNum)}
                className="h-8 w-8 p-0 text-xs font-semibold"
              >
                {pageNum + 1}
              </Button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages - 1))}
            disabled={currentPage === totalPages - 1}
            className="flex items-center gap-1"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
