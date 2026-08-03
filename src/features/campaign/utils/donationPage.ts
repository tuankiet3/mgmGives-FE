import type { PayOSResponseData } from '@/features/donations/types/types';
import { parseUTCDate } from '@/shared/utils/format';
import type { CampaignResponse } from '../types';

export const CAMPAIGN_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  IN_PROGRESS: 'In Progress',
  REJECTED: 'Rejected',
  COMPLETED: 'Completed',
};

export const QUICK_DONATION_AMOUNTS = [
  100000, 200000, 300000, 500000, 800000, 1300000, 2100000, 3400000, 5500000, 8900000,
];

type ManualQrCampaign = Pick<
  CampaignResponse,
  'bankAccountHolderName' | 'bankAccountNumber' | 'bankBin' | 'bankCode' | 'qrImageUrl'
>;

export function getCampaignStatusBadgeClass(status: string) {
  switch (status) {
    case 'DRAFT':
      return 'bg-gray-100 text-gray-700 border-gray-200';
    case 'PENDING':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'APPROVED':
      return 'bg-yellow-50 text-yellow-700 border-yellow-200';
    case 'IN_PROGRESS':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'COMPLETED':
      return 'bg-green-50 text-green-700 border-green-200';
    case 'REJECTED':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

export function getDonationPageErrorMessage(error: unknown, fallback: string) {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const apiError = error as {
      errors?: Record<string, unknown>;
      message?: unknown;
      result?: Record<string, unknown>;
    };
    const fieldErrors = apiError.errors ?? apiError.result;
    const fieldError = fieldErrors
      ? Object.values(fieldErrors).find((value) => typeof value === 'string' && value.trim())
      : undefined;

    if (typeof fieldError === 'string') return fieldError;
    if (typeof apiError.message === 'string' && apiError.message.trim()) return apiError.message;
  }

  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

export function buildManualDonationQrUrl(
  campaign: ManualQrCampaign,
  amount?: number,
  transactionDescription = '',
) {
  const bankId = campaign.bankBin || campaign.bankCode;
  const accountNumber = campaign.bankAccountNumber;
  if (!bankId || !accountNumber) return campaign.qrImageUrl || '';

  const query = new URLSearchParams({
    accountName: campaign.bankAccountHolderName || '',
  });
  if (amount && amount > 0) query.set('amount', String(amount));
  if (transactionDescription) query.set('addInfo', transactionDescription);

  return `https://img.vietqr.io/image/${bankId}-${accountNumber}-compact2.png?${query.toString()}`;
}

export function buildPayOsDonationQrUrl(payOSInfo: PayOSResponseData | null) {
  if (!payOSInfo?.bin || !payOSInfo.accountNumber) return '';

  const query = new URLSearchParams({
    amount: String(payOSInfo.amount),
    addInfo: payOSInfo.description || '',
    accountName: payOSInfo.accountName || '',
  });
  return `https://img.vietqr.io/image/${payOSInfo.bin}-${payOSInfo.accountNumber}-compact2.png?${query.toString()}`;
}

export function formatCampaignDonationDate(date: string) {
  return parseUTCDate(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
