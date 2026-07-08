import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import heroImg2 from '@/assets/image/587060747_1431972062266474_4260127970844541890_n.jpg';
import heroImg3 from '@/assets/image/587917354_1431971958933151_4503624089503503278_n.jpg';
import heroImg1 from '@/assets/image/588562958_1431972428933104_8072517601409147699_n.jpg';
import {
  CampaignCard,
  CampaignEmptyState,
  CampaignFilters,
  CampaignSearch,
  CampaignSortSelect,
} from '../components';
import { useBrowseCampaigns } from '../hooks';

const heroImages = [heroImg1, heroImg2, heroImg3];

const HERO_INTERVAL = 5000;

function HeroCarousel() {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroImages.length);
    }, HERO_INTERVAL);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full h-[380px] md:h-[440px] overflow-hidden rounded-2xl">
      {heroImages.map((img, index) => (
        <img
          key={img}
          src={img}
          alt={`Community activity ${index + 1}`}
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ease-in-out"
          style={{ opacity: currentSlide === index ? 1 : 0 }}
        />
      ))}

      <div className="absolute inset-0 bg-black/50" />

      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center text-white">
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight max-w-2xl leading-tight">
          Hand in hand for a better Vietnam
        </h1>
        <p className="mt-4 max-w-lg text-sm md:text-base text-white/80 leading-relaxed">
          Connecting the community through practical, transparent volunteer activities and spreading
          love to all parts of the country.
        </p>
      </div>

      <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 gap-2">
        {heroImages.map((img, index) => (
          <button
            key={img}
            type="button"
            onClick={() => setCurrentSlide(index)}
            className={`h-2 rounded-full transition-all duration-300 ${
              currentSlide === index ? 'w-6 bg-white' : 'w-2 bg-white/50'
            }`}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}

interface FloatingSearchBarProps {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  categories: ReturnType<typeof useBrowseCampaigns>['categories'];
  selectedCategoryIds: number[];
  handleCategoryChange: (ids: number[]) => void;
  statusFilter: string;
  handleStatusChange: (s: string) => void;
  priorityFilter: string;
  handlePriorityChange: (p: string) => void;
}

function FloatingSearchBar({
  searchQuery,
  setSearchQuery,
  categories,
  selectedCategoryIds,
  handleCategoryChange,
  statusFilter,
  handleStatusChange,
  priorityFilter,
  handlePriorityChange,
}: FloatingSearchBarProps) {
  return (
    <div className="relative z-20 mx-auto -mt-10 max-w-[1000px] px-4 w-full">
      <div className="rounded-2xl border bg-card p-4 shadow-elevated">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <CampaignSearch value={searchQuery} onChange={setSearchQuery} />
          </div>
          <CampaignFilters
            categories={categories}
            selectedCategoryIds={selectedCategoryIds}
            onCategoryChange={handleCategoryChange}
            status={statusFilter}
            onStatusChange={handleStatusChange}
            priority={priorityFilter}
            onPriorityChange={handlePriorityChange}
          />
        </div>
      </div>
    </div>
  );
}

function getPageNumbers(currentPage: number, totalPages: number): (number | 'ellipsis')[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }

  const pages: (number | 'ellipsis')[] = [];
  pages.push(0);

  if (currentPage > 2) {
    pages.push('ellipsis');
  }

  const start = Math.max(1, currentPage - 1);
  const end = Math.min(totalPages - 2, currentPage + 1);

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  if (currentPage < totalPages - 3) {
    pages.push('ellipsis');
  }

  pages.push(totalPages - 1);

  return pages;
}

function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  const pages = getPageNumbers(currentPage, totalPages);

  return (
    <div className="flex items-center justify-center gap-1 pt-10">
      <button
        type="button"
        disabled={currentPage === 0}
        onClick={() => onPageChange(currentPage - 1)}
        className="flex h-9 w-9 items-center justify-center rounded-lg border text-sm text-muted-foreground transition-colors hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {pages.map((page, idx) =>
        page === 'ellipsis' ? (
          <span
            key={`ellipsis-${idx === 1 ? 'start' : 'end'}`}
            className="flex h-9 w-9 items-center justify-center text-sm text-muted-foreground"
          >
            …
          </span>
        ) : (
          <button
            key={page}
            type="button"
            onClick={() => onPageChange(page)}
            className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
              currentPage === page
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'border text-foreground hover:bg-accent'
            }`}
          >
            {page + 1}
          </button>
        ),
      )}

      <button
        type="button"
        disabled={currentPage === totalPages - 1}
        onClick={() => onPageChange(currentPage + 1)}
        className="flex h-9 w-9 items-center justify-center rounded-lg border text-sm text-muted-foreground transition-colors hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed"
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}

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

  const handlePageChange = useCallback(
    (page: number) => {
      setCurrentPage(page);
      document
        .getElementById('campaign-grid')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [setCurrentPage],
  );

  if (isLoading && campaigns.length === 0) {
    return (
      <div className="space-y-6">
        <div className="h-[380px] md:h-[440px] w-full animate-pulse rounded-2xl bg-muted" />
        <div className="mx-auto -mt-10 max-w-[1000px] px-4 w-full">
          <div className="h-16 animate-pulse rounded-2xl bg-muted" />
        </div>
        <div className="grid grid-cols-1 gap-6 pt-8 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-[480px] animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <HeroCarousel />
      <FloatingSearchBar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        categories={categories}
        selectedCategoryIds={selectedCategoryIds}
        handleCategoryChange={handleCategoryChange}
        statusFilter={statusFilter}
        handleStatusChange={handleStatusChange}
        priorityFilter={priorityFilter}
        handlePriorityChange={handlePriorityChange}
      />

      <div
        id="campaign-grid"
        className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between pt-2"
      >
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Explore Campaigns</h2>
          <p className="text-sm text-muted-foreground">
            Hundreds of meaningful activities are waiting for your contribution
          </p>
        </div>
        <CampaignSortSelect sortBy={sortBy} onSortChange={handleSortChange} />
      </div>

      <div>
        {campaigns.length > 0 ? (
          <motion.div layout className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {campaigns.map((campaign) => (
                <motion.div
                  key={campaign.id}
                  layout
                  className="h-full"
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
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  );
}
