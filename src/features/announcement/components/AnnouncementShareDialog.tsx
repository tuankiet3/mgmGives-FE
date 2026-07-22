import { Check, Copy, Download, QrCode, Share2 } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useCallback, useRef, useState } from 'react';
import { Dialog } from '@/shared/components/ui/Dialog';

interface AnnouncementShareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  shareUrl: string;
  announcementTitle: string;
  dialogTitle?: string;
}

export function AnnouncementShareDialog({
  isOpen,
  onClose,
  shareUrl,
  announcementTitle,
  dialogTitle,
}: AnnouncementShareDialogProps) {
  const [copied, setCopied] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  // Freeze values during transition when closing
  const [displayUrl, setDisplayUrl] = useState(shareUrl);
  const [displayTitle, setDisplayTitle] = useState(announcementTitle);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(displayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for browsers without clipboard API
      const textArea = document.createElement('textarea');
      textArea.value = displayUrl;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [displayUrl]);

  const handleDownloadQR = useCallback(() => {
    const qrCanvas = qrRef.current?.querySelector('canvas');
    if (!qrCanvas) return;

    // Create an offline high-quality canvas for the card download (400x520 px)
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 400;
    exportCanvas.height = 520;
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    // 1. Draw base white card background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 400, 520);

    // 2. Draw a beautiful header gradient band
    const gradient = ctx.createLinearGradient(0, 0, 400, 0);
    gradient.addColorStop(0, '#2563eb'); // blue-600
    gradient.addColorStop(1, '#7c3aed'); // violet-600
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 400, 70);

    // Draw header title
    ctx.fillStyle = '#ffffff';
    ctx.font =
      'bold 18px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MGM GIVES', 200, 35);

    // 3. Draw a subtle border around the entire card
    ctx.strokeStyle = '#e5e7eb'; // gray-200
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 398, 518);

    // 4. Draw the QR code centered with a border
    const qrSize = 180;
    const qrX = (400 - qrSize) / 2;
    const qrY = 100;

    ctx.strokeStyle = '#f3f4f6';
    ctx.lineWidth = 4;
    ctx.strokeRect(qrX - 10, qrY - 10, qrSize + 20, qrSize + 20);
    ctx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

    // 5. Draw the item title centered with proper line wrapping
    ctx.fillStyle = '#1f2937'; // gray-800
    ctx.font =
      'bold 15px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'center';

    const maxTextWidth = 340;
    const titleText = displayTitle || '';

    const words = titleText.split(' ');
    const lines = [];
    let currentLine = '';

    for (let i = 0; i < words.length; i++) {
      const word = words[i] || '';
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxTextWidth && i > 0) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }

    let textY = 320;
    const lineHeight = 22;
    const maxLinesToShow = Math.min(lines.length, 3);
    for (let i = 0; i < maxLinesToShow; i++) {
      let line = lines[i] || '';
      if (i === 2 && lines.length > 3) {
        line += '...';
      }
      ctx.fillText(line, 200, textY);
      textY += lineHeight;
    }

    // 6. Draw instruction note
    ctx.fillStyle = '#6b7280'; // gray-500
    ctx.font =
      '500 12px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const typeLabel = dialogTitle ? dialogTitle.replace('Share ', '') : 'Announcement';
    ctx.fillText(`Scan to view this ${typeLabel.toLowerCase()}`, 200, 430);

    // 7. Draw short URL at the bottom
    ctx.fillStyle = '#2563eb'; // blue-600 link color
    ctx.font = 'bold 12px monospace';
    const shortUrl = displayUrl.replace(/^https?:\/\//, '');
    const maxUrlWidth = 340;
    const urlMetrics = ctx.measureText(shortUrl);
    let urlToDraw = shortUrl;
    if (urlMetrics.width > maxUrlWidth) {
      urlToDraw = `${shortUrl.slice(0, 40)}...`;
    }
    ctx.fillText(urlToDraw, 200, 460);

    // 8. Draw divider line
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(40, 485, 320, 1);

    // 9. Draw brand footer
    ctx.fillStyle = '#9ca3af'; // gray-400
    ctx.font =
      '600 10px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('MGM GIVES COMMUNITY PLATFORM', 200, 503);

    // Trigger download
    const link = document.createElement('a');
    const filenameLabel = typeLabel.toLowerCase().replace(/\s+/g, '-');
    link.download = `${filenameLabel}-qr-card.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  }, [displayTitle, displayUrl, dialogTitle]);

  // Update visual data only when the dialog is open or opening,
  // preventing it from becoming blank when the state is cleared on close.
  const prevIsOpen = useRef(isOpen);
  // eslint-disable-next-line react-hooks/refs
  if (isOpen && !prevIsOpen.current) {
    prevIsOpen.current = true;
    // eslint-disable-next-line react-hooks/refs
  } else if (!isOpen && prevIsOpen.current) {
    // eslint-disable-next-line react-hooks/refs
    prevIsOpen.current = false;
  }

  const [active, setActive] = useState(false);
  if (isOpen && !active) {
    setActive(true);
    setDisplayUrl(shareUrl);
    setDisplayTitle(announcementTitle);
  } else if (!isOpen && active) {
    setActive(false);
  }

  // Fallback update in case props change while already open
  if (isOpen && (shareUrl !== displayUrl || announcementTitle !== displayTitle)) {
    setDisplayUrl(shareUrl);
    setDisplayTitle(announcementTitle);
  }

  const contextLabel = dialogTitle ? dialogTitle.replace('Share ', '') : 'Announcement';

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={dialogTitle || 'Share Announcement'}
      className="max-w-md"
    >
      <div className="space-y-4 pt-1">
        {/* ─── Copy Link Section ───────────────────────────────── */}
        <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-3.5">
          <div className="flex items-center gap-2 mb-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
              <Share2 className="h-3.5 w-3.5" />
            </div>
            <span className="text-xs font-bold text-gray-800 uppercase tracking-wider">
              Shareable URL
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2">
              <p className="text-xs text-gray-550 truncate font-mono">{displayUrl}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-all duration-255 cursor-pointer active:scale-95 ${
                copied ? 'bg-emerald-500 text-white' : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        {/* ─── Premium QR Card View ─────────────────────────────── */}
        <div className="rounded-xl border border-gray-100 bg-gray-50/50 p-3.5 flex flex-col items-center">
          <div className="flex items-center justify-between w-full mb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                <QrCode className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                Share Card Preview
              </span>
            </div>
            <button
              type="button"
              onClick={handleDownloadQR}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 transition-all duration-200 hover:border-gray-300 hover:text-blue-600 hover:bg-blue-50/20 active:scale-95 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download PNG
            </button>
          </div>

          {/* Styled CSS Mock Card */}
          <div
            ref={qrRef}
            className="w-full max-w-[280px] rounded-xl border border-gray-200 bg-white shadow-md overflow-hidden flex flex-col items-center select-none"
          >
            {/* Mock Card Header */}
            <div className="w-full bg-gradient-to-r from-blue-600 to-violet-600 py-3.5 text-center">
              <span className="text-xs font-extrabold text-white tracking-widest">mgm GIVES</span>
            </div>

            {/* QR Code Canvas Frame */}
            <div className="p-3 border-4 border-gray-50 rounded-lg mt-5 bg-white shadow-inner">
              <QRCodeCanvas value={displayUrl} size={128} level="M" marginSize={1} />
            </div>

            {/* Title & Info inside the Card */}
            <div className="px-4 py-4 w-full text-center flex flex-col gap-1.5">
              <h4 className="text-xs font-bold text-gray-900 line-clamp-2 leading-relaxed px-1">
                {displayTitle}
              </h4>
              <p className="text-[10px] text-gray-400 font-medium">
                Scan to view this {contextLabel.toLowerCase()}
              </p>
              <span className="text-[9px] text-blue-600 font-bold truncate block font-mono max-w-full px-2 mt-1">
                {displayUrl.replace(/^https?:\/\//, '')}
              </span>
            </div>

            {/* Mock Card Footer */}
            <div className="w-full border-t border-gray-100 py-2.5 bg-gray-50 text-center">
              <span className="text-[8px] font-extrabold text-gray-400 tracking-wider">
                MGM GIVES COMMUNITY
              </span>
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
