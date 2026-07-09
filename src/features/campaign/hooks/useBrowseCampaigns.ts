import { useEffect, useMemo, useState } from 'react';
import { useAuthUser } from '@/features/auth/hooks/useAuthUser';
import { useCategories } from '@/features/category';
import type { SortOption } from '../components';
import type { CampaignPriority, CampaignQueryParams, CampaignStatus } from '../types';
import { useCampaignQuery } from './useCampaignQuery';

export function useBrowseCampaigns() {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 9;

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setCurrentPage(0);
    }, 400);

    return () => {
      clearTimeout(handler);
    };
  }, [searchQuery]);

  const { data: categories = [], isLoading: isCategoriesLoading } = useCategories();

  const queryParams = useMemo<CampaignQueryParams>(() => {
    const params: CampaignQueryParams = {
      page: currentPage,
      size: pageSize,
    };

    if (debouncedSearchQuery.trim()) {
      params.keyword = debouncedSearchQuery.trim();
    }

    if (selectedCategoryIds.length > 0) {
      params.categoryId = selectedCategoryIds.join(',');
    }

    if (statusFilter !== 'ALL') {
      params.status = statusFilter as CampaignStatus;
    }

    if (priorityFilter !== 'ALL') {
      params.priority = priorityFilter as CampaignPriority;
    }

    if (sortBy === 'ending_soon') {
      params.sort = 'endDate,asc';
    } else {
      params.sort = 'createdAt,desc'; // newest
    }

    return params;
  }, [
    currentPage,
    debouncedSearchQuery,
    selectedCategoryIds,
    statusFilter,
    priorityFilter,
    sortBy,
  ]);

  const { data: user } = useAuthUser();
  const { data, isLoading: isCampaignsLoading } = useCampaignQuery(queryParams);

  const campaigns = useMemo(() => {
    const rawCampaigns = data?.content || [];
    return rawCampaigns.filter(
      (c) =>
        ['APPROVED', 'IN_PROGRESS', 'COMPLETED'].includes(c.status) &&
        (!user?.id || c.creatorId !== user.id) &&
        c.isFollowed !== true &&
        (sortBy !== 'ending_soon' || c.status !== 'COMPLETED'),
    );
  }, [data?.content, user?.id, sortBy]);

  const totalPages = data?.totalPages || 0;
  const totalElements = data?.totalElements || campaigns.length;

  const handleCategoryChange = (categoryIds: number[]) => {
    setSelectedCategoryIds(categoryIds);
    setCurrentPage(0);
  };

  const handleStatusChange = (status: string) => {
    setStatusFilter(status);
    setCurrentPage(0);
  };

  const handlePriorityChange = (priority: string) => {
    setPriorityFilter(priority);
    setCurrentPage(0);
  };

  const handleSortChange = (sort: SortOption) => {
    setSortBy(sort);
    setCurrentPage(0);
  };

  const isLoading = isCampaignsLoading || isCategoriesLoading;

  return {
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
    totalElements,
    isLoading,
    handleCategoryChange,
    handleStatusChange,
    handlePriorityChange,
    handleSortChange,
  };
}
