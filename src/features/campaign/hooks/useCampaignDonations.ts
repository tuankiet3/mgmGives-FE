import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import {
  type DonationResponseData,
  getCampaignDonations,
  hideDonationMessage,
} from '@/features/donations/api';
import { useWebSocket } from '@/shared/hooks';

export const useCampaignDonations = (campaignIdStr: string | undefined) => {
  const queryClient = useQueryClient();
  const campaignId = Number(campaignIdStr);

  const [donations, setDonations] = useState<DonationResponseData[]>([]);
  const [loadingDonations, setLoadingDonations] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [mainTab, setMainTab] = useState<'LEDGER' | 'WALL'>('LEDGER');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'MONEY' | 'GOODS'>('ALL');
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 5;
  const [wallPage, setWallPage] = useState(0);

  // Websocket
  useWebSocket(() => {
    setRefreshTrigger((prev) => prev + 1);
    if (campaignIdStr) {
      queryClient.invalidateQueries({ queryKey: ['campaign', campaignIdStr] });
    }
  }, `/topic/campaigns/${campaignId}/donations`);

  // biome-ignore lint/correctness/useExhaustiveDependencies: forces refetch
  useEffect(() => {
    const fetchDonations = async () => {
      if (!campaignId) return;
      try {
        setLoadingDonations(true);
        const res = await getCampaignDonations(campaignId);
        if (res.success) {
          setDonations(res.result || []);
        } else {
          toast.error(res.message || 'Failed to load donations.');
        }
      } catch (err) {
        console.error(err);
        toast.error('Failed to load donations.');
      } finally {
        setLoadingDonations(false);
      }
    };
    fetchDonations();
  }, [campaignId, refreshTrigger]);

  const handleToggleMessageHide = async (donationId: number, currentHiddenStatus: boolean) => {
    try {
      const res = await hideDonationMessage(donationId, !currentHiddenStatus);
      if (res.success) {
        toast.success(`Message ${!currentHiddenStatus ? 'hidden' : 'unhidden'} successfully.`);
        setRefreshTrigger((prev) => prev + 1);
      } else {
        toast.error(res.message || 'Failed to update message visibility.');
      }
    } catch (error) {
      console.error(error);
      toast.error('An error occurred.');
    }
  };

  const filteredDonations = donations.filter((d) => {
    if (typeFilter === 'ALL') return true;
    return d.type === typeFilter;
  });

  const totalPages = Math.ceil(filteredDonations.length / itemsPerPage);
  const paginatedDonations = filteredDonations.slice(
    currentPage * itemsPerPage,
    (currentPage + 1) * itemsPerPage,
  );

  const wallDonations = donations.filter((d) => d.message || d.isMessageHidden);
  const wallTotalPages = Math.ceil(wallDonations.length / itemsPerPage);
  const paginatedWall = wallDonations.slice(wallPage * itemsPerPage, (wallPage + 1) * itemsPerPage);

  return {
    donations,
    loadingDonations,
    mainTab,
    setMainTab,
    typeFilter,
    setTypeFilter,
    currentPage,
    setCurrentPage,
    wallPage,
    setWallPage,
    itemsPerPage,
    handleToggleMessageHide,
    filteredDonations,
    totalPages,
    paginatedDonations,
    wallDonations,
    wallTotalPages,
    paginatedWall,
  };
};
