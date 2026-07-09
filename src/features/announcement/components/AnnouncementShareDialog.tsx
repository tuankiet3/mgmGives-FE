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
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `announcement-qr.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, []);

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

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={dialogTitle || 'Share Announcement'}
      className="max-w-sm"
    >
      {/* Announcement title preview */}
      <p className="text-sm text-gray-500 mb-5 line-clamp-2 leading-relaxed">
        <span className="font-medium text-gray-800">"{displayTitle}"</span>
      </p>

      <div className="space-y-3">
        {/* ─── Copy Link ───────────────────────────────────────── */}
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
              <Share2 className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-sm font-semibold text-gray-800">Copy Link</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 rounded-lg border border-gray-200 bg-white px-3 py-2">
              <p className="text-xs text-gray-500 truncate font-mono">{displayUrl}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200 ${
                copied
                  ? 'bg-emerald-500 text-white'
                  : 'bg-primary text-white hover:bg-primary/90 active:scale-95'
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

        {/* ─── QR Code ─────────────────────────────────────────── */}
        <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100">
                <QrCode className="h-3.5 w-3.5 text-violet-600" />
              </div>
              <span className="text-sm font-semibold text-gray-800">QR Code</span>
            </div>
            <button
              type="button"
              onClick={handleDownloadQR}
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition-all duration-200 hover:border-gray-300 hover:text-gray-900 active:scale-95"
            >
              <Download className="h-3 w-3" />
              Download
            </button>
          </div>
          <div
            ref={qrRef}
            className="flex flex-col items-center gap-2 rounded-lg border border-gray-200 bg-white p-4"
          >
            <QRCodeCanvas value={displayUrl} size={140} level="M" marginSize={1} />
            <p className="text-[10px] text-gray-400 font-mono text-center break-all max-w-[160px]">
              {displayUrl.replace(/^https?:\/\//, '')}
            </p>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
