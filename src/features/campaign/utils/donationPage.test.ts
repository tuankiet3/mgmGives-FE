import { describe, expect, it } from 'vitest';
import {
  buildManualDonationQrUrl,
  buildPayOsDonationQrUrl,
  CAMPAIGN_STATUS_LABELS,
  formatCampaignDonationDate,
  getCampaignStatusBadgeClass,
  getDonationPageErrorMessage,
  QUICK_DONATION_AMOUNTS,
} from './donationPage';

describe('donation page utilities', () => {
  it('builds a manual VietQR URL with encoded optional payment details', () => {
    const url = buildManualDonationQrUrl(
      {
        bankBin: '970422',
        bankCode: 'MB',
        bankAccountNumber: '0123456789',
        bankAccountHolderName: 'NGUYEN VAN A',
        qrImageUrl: null,
      },
      250000,
      'mgmGives 42',
    );

    expect(url).toBe(
      'https://img.vietqr.io/image/970422-0123456789-compact2.png?accountName=NGUYEN+VAN+A&amount=250000&addInfo=mgmGives+42',
    );
  });

  it('falls back to the campaign QR image when bank details are incomplete', () => {
    expect(
      buildManualDonationQrUrl({
        bankBin: null,
        bankCode: null,
        bankAccountNumber: null,
        bankAccountHolderName: null,
        qrImageUrl: '/media/manual-qr.png',
      }),
    ).toBe('/media/manual-qr.png');
  });

  it('builds a PayOS VietQR URL and rejects incomplete account data', () => {
    expect(
      buildPayOsDonationQrUrl({
        donationId: 7,
        checkoutUrl: 'https://pay.example.test/7',
        amount: 500000,
        bin: '970422',
        accountNumber: '998877',
        accountName: 'MGM Gives',
        description: 'Donation #7',
      }),
    ).toBe(
      'https://img.vietqr.io/image/970422-998877-compact2.png?amount=500000&addInfo=Donation+%237&accountName=MGM+Gives',
    );
    expect(buildPayOsDonationQrUrl(null)).toBe('');
  });

  it('prefers field errors, then API messages, Error messages, and finally the fallback', () => {
    expect(
      getDonationPageErrorMessage(
        { message: 'Generic', errors: { amount: 'Amount exceeds campaign limit' } },
        'Fallback',
      ),
    ).toBe('Amount exceeds campaign limit');
    expect(getDonationPageErrorMessage({ message: 'Payment unavailable' }, 'Fallback')).toBe(
      'Payment unavailable',
    );
    expect(getDonationPageErrorMessage(new Error('Network failed'), 'Fallback')).toBe(
      'Network failed',
    );
    expect(getDonationPageErrorMessage(null, 'Fallback')).toBe('Fallback');
  });

  it('keeps campaign status presentation and quick amounts deterministic', () => {
    expect(CAMPAIGN_STATUS_LABELS.IN_PROGRESS).toBe('In Progress');
    expect(getCampaignStatusBadgeClass('REJECTED')).toContain('bg-red-50');
    expect(getCampaignStatusBadgeClass('UNKNOWN')).toContain('bg-gray-100');
    expect(QUICK_DONATION_AMOUNTS).toHaveLength(10);
    expect(new Set(QUICK_DONATION_AMOUNTS).size).toBe(QUICK_DONATION_AMOUNTS.length);
  });

  it('formats UTC campaign dates for display', () => {
    expect(formatCampaignDonationDate('2026-08-04T00:00:00Z')).toBe('Aug 4, 2026');
  });
});
