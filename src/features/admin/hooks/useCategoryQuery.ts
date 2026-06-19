import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getCategories } from '../api';
import type { AdminCategoryResponse, CategoryStatus } from '../types';

export function useCategoryQuery() {
  const [categories, setCategories] = useState<AdminCategoryResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<CategoryStatus | 'All'>('All');

  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const pageSize = 10;

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: {
        statuses?: string;
        page?: number;
        size?: number;
        sort?: string;
      } = {
        page: currentPage,
        size: pageSize,
        sort: 'id,asc',
      };
      if (statusFilter !== 'All') {
        params.statuses = statusFilter;
      }
      const response = await getCategories(params);
      if (response.success && response.result) {
        setCategories(response.result.content);
        setTotalPages(response.result.totalPages);
        setTotalElements(response.result.totalElements);
      } else {
        toast.error(response.message || 'Failed to fetch categories');
      }
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to fetch categories');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, statusFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      const matchesText =
        searchQuery === '' ||
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === 'All' ? c.status !== 'HIDDEN' : true;

      return matchesText && matchesStatus;
    });
  }, [categories, searchQuery, statusFilter]);

  const handleStatusFilterChange = (status: CategoryStatus | 'All') => {
    setStatusFilter(status);
    setCurrentPage(0);
  };

  return {
    categories: filteredCategories,
    isLoading,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter: handleStatusFilterChange,
    currentPage,
    setCurrentPage,
    totalPages,
    totalElements,
    pageSize,
    refetch: fetchData,
  };
}
