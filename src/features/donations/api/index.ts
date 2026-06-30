import type {
  AdminGetDonationsParams,
  DonationAdminResponseData,
  DonationPayload,
  DonationResponseData,
  PaginatedResponse,
  StandardApiResponse,
  VNPayPayload,
  VNPayResponseData,
} from '@/features/donations/types/types.ts';
import apiClient from '@/lib/apiClient';

// User Actions
export async function createDonation(
  payload: DonationPayload,
): Promise<StandardApiResponse<DonationResponseData>> {
  const response = await apiClient.post<StandardApiResponse<DonationResponseData>>(
    '/donations',
    payload,
  );
  return response.data;
}

export async function getMyDonations(): Promise<StandardApiResponse<DonationResponseData[]>> {
  const response =
    await apiClient.get<StandardApiResponse<DonationResponseData[]>>('/donations/me');
  return response.data;
}

export async function getCampaignDonations(
  campaignId: number,
): Promise<StandardApiResponse<DonationResponseData[]>> {
  const response = await apiClient.get<StandardApiResponse<DonationResponseData[]>>('/donations', {
    params: { campaignId },
  });
  return response.data;
}

// Admin Actions

export async function getAdminDonations(
  params: AdminGetDonationsParams,
): Promise<PaginatedResponse<DonationAdminResponseData>> {
  const response = await apiClient.get<PaginatedResponse<DonationAdminResponseData>>(
    '/admin/donations',
    { params },
  );
  return response.data;
}

export async function confirmDonation(
  id: number,
): Promise<StandardApiResponse<DonationAdminResponseData>> {
  const response = await apiClient.patch<StandardApiResponse<DonationAdminResponseData>>(
    `/admin/donations/${id}/confirm`,
  );
  return response.data;
}

export async function createVNPayDonation(
  payload: VNPayPayload,
): Promise<StandardApiResponse<VNPayResponseData>> {
  const response = await apiClient.post<StandardApiResponse<VNPayResponseData>>(
    '/donations/vnpay/create',
    payload,
  );
  return response.data;
}

export async function simulateVNPayCallback(
  donationId: number,
): Promise<StandardApiResponse<DonationResponseData>> {
  const response = await apiClient.post<StandardApiResponse<DonationResponseData>>(
    `/donations/vnpay/callback/${donationId}`,
  );
  return response.data;
}

export async function cancelVNPayDonation(
  donationId: number,
): Promise<StandardApiResponse<DonationResponseData>> {
  const response = await apiClient.post<StandardApiResponse<DonationResponseData>>(
    `/donations/vnpay/cancel/${donationId}`,
  );
  return response.data;
}

export async function hideDonationMessage(
  id: number,
  hidden: boolean,
): Promise<StandardApiResponse<DonationResponseData>> {
  const response = await apiClient.patch<StandardApiResponse<DonationResponseData>>(
    `/donations/${id}/message/hide`,
    null,
    { params: { hidden } },
  );
  return response.data;
}

export type {
  DonationAdminResponseData,
  DonationResponseData,
  DonationStatus,
  DonationType,
  StandardApiResponse,
} from '@/features/donations/types/types';
