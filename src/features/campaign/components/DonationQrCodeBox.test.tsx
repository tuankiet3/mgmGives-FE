import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DonationQrCodeBox } from './DonationQrCodeBox';

describe('DonationQrCodeBox', () => {
  it('shows a configurable loading state without an image', () => {
    render(<DonationQrCodeBox loadingText="Preparing secure payment..." />);

    expect(screen.getByText('Preparing secure payment...')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('renders the payment QR and delegates downloads', async () => {
    const user = userEvent.setup();
    const onDownload = vi.fn();
    render(<DonationQrCodeBox qrUrl="https://example.test/qr.png" onDownload={onDownload} />);

    expect(screen.getByRole('img', { name: 'VietQR Payment Code' })).toHaveAttribute(
      'src',
      'https://example.test/qr.png',
    );
    await user.click(screen.getByRole('button', { name: 'Download QR code' }));

    expect(onDownload).toHaveBeenCalledOnce();
  });
});
