import { Download } from 'lucide-react';

interface DonationQrCodeBoxProps {
  qrUrl?: string;
  onDownload?: () => void;
  loadingText?: string;
}

export function DonationQrCodeBox({
  qrUrl,
  onDownload,
  loadingText = 'Generating QR...',
}: DonationQrCodeBoxProps) {
  return (
    <div className="relative group w-full bg-white p-1 rounded-xl border border-gray-200/60 shadow-sm flex items-center justify-center shrink-0 mx-auto max-w-[340px] h-full min-h-[360px] overflow-hidden">
      {qrUrl ? (
        <>
          <img
            src={qrUrl}
            alt="VietQR Payment Code"
            className="w-full h-full object-contain select-none transition-all duration-300 group-hover:scale-[1.02]"
          />
          {onDownload && (
            <button
              type="button"
              aria-label="Download QR code"
              onClick={onDownload}
              className="absolute top-3 right-3 bg-white/90 hover:bg-white border border-gray-200/60 p-2 rounded-lg text-gray-650 hover:text-blue-600 shadow-sm transition-all hover:scale-105 z-10 cursor-pointer duration-200"
              title="Download QR Code"
            >
              <Download className="h-4 w-4" />
            </button>
          )}
        </>
      ) : (
        <div className="w-full aspect-square bg-gray-50 flex items-center justify-center text-xs text-gray-400 rounded-lg">
          {loadingText}
        </div>
      )}
    </div>
  );
}
