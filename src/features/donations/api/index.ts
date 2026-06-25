import apiClient from '@/lib/apiClient';

export type DonationType = 'MONEY' | 'GOODS';
export type DonationStatus = 'PENDING' | 'CONFIRMED' | 'FAILED';

export interface DonationPayload {
  campaignId: number;
  donationType: DonationType;
  amount?: number;
  goodsDescription?: string;
  anonymous: boolean;
  transactionId?: string;
  message?: string;
  goodsCategory?: string;
  deliveryMethod?: string;
}

export interface VNPayPayload {
  campaignId: number;
  amount: number;
  anonymous: boolean;
  message?: string;
}

export interface VNPayResponseData {
  donationId: number;
  qrCodeUrl: string;
  amount: number;
  transactionId: string;
}

export interface DonationResponseData {
  id: number;
  campaignId: number;
  campaignName: string;
  donorName?: string;
  type: DonationType;
  amount: number;
  detail: string;
  isAnonymous: boolean;
  status: DonationStatus;
  transactionId: string;
  rejectReason?: string;
  message?: string;
  isMessageHidden?: boolean;
  goodsCategory?: string;
  deliveryMethod?: string;
  createdAt: string;
}

export interface DonationAdminResponseData extends DonationResponseData {
  userId: number;
  userName: string;
  userEmail: string;
  confirmedById?: number;
  confirmedByName?: string;
  confirmedAt?: string;
  updatedAt?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  code?: number;
  message?: string;
  result: {
    content: T[];
    pageNumber: number;
    pageSize: number;
    totalElements: number;
    totalPages: number;
    last: boolean;
  };
}

export interface StandardApiResponse<T> {
  success: boolean;
  code?: number;
  message?: string;
  result: T;
}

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
export interface AdminGetDonationsParams {
  status?: DonationStatus | '';
  type?: DonationType | '';
  campaignId?: number;
  page?: number;
  size?: number;
  sort?: string;
}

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
