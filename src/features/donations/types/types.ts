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
  amount?: number | null;
  detail?: string | null;
  isAnonymous: boolean;
  status: DonationStatus;
  transactionId?: string | null;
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

export interface AdminGetDonationsParams {
  status?: DonationStatus | '';
  type?: DonationType | '';
  campaignId?: number;
  page?: number;
  size?: number;
  sort?: string;
}
