import { Download, ExternalLink, FileVideo, Loader2, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, useState } from 'react';
import { toast } from 'sonner';
import { CAMPAIGN_MEDIA_ACCEPT } from '@/features/campaign/constants/media';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import type { CampaignMeetingAttachment } from '../../types';
import { getAttachmentFileName, getMeetingAttachmentMediaUrl } from './meetingUtils';

export function MeetingAttachmentsTab({
  attachments,
  isLoading,
  isError,
  canManage,
  isUploading,
  deletingAttachmentId,
  onUpload,
  onDelete,
}: {
  attachments: CampaignMeetingAttachment[];
  isLoading: boolean;
  isError: boolean;
  canManage: boolean;
  isUploading: boolean;
  deletingAttachmentId?: number;
  onUpload: (files: File[]) => void;
  onDelete: (attachmentId: number) => void;
}) {
  const [downloadingAttachmentId, setDownloadingAttachmentId] = useState<number | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    fileName: string;
  } | null>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;
    onUpload(files);
  };

  const handleDownload = async (attachment: CampaignMeetingAttachment, mediaUrl: string) => {
    setDownloadingAttachmentId(attachment.id);
    try {
      const response = await fetch(mediaUrl, { credentials: 'include' });
      if (!response.ok) {
        throw new Error('Download failed');
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = getAttachmentFileName(attachment.url);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      toast.error('Unable to download attachment.');
    } finally {
      setDownloadingAttachmentId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading attachments...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg bg-red-50 px-4 py-8 text-center text-sm text-red-600">
        Unable to load attachments.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {canManage && (
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-primary hover:bg-primary/5">
          <input
            type="file"
            className="sr-only"
            accept={CAMPAIGN_MEDIA_ACCEPT}
            multiple
            onChange={handleFileChange}
            disabled={isUploading}
          />
          {isUploading ? (
            <Loader2 className="mb-2 h-5 w-5 animate-spin text-primary" />
          ) : (
            <Upload className="mb-2 h-5 w-5 text-primary" />
          )}
          <span className="text-sm font-medium text-gray-900">
            {isUploading ? 'Uploading attachments...' : 'Upload images or videos'}
          </span>
          <span className="mt-1 text-xs text-gray-500">Images up to 15MB. Videos up to 200MB.</span>
        </label>
      )}

      {attachments.length === 0 ? (
        <div className="rounded-lg bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
          No attachments yet.
        </div>
      ) : (
        <div className="max-h-[420px] overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            {attachments.map((attachment) => {
              const mediaUrl = getMeetingAttachmentMediaUrl(attachment.url);
              const isImage = attachment.mediaType === 'IMAGE';

              return (
                <div
                  key={attachment.id}
                  className="overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isImage) {
                        setPreviewImage({
                          url: mediaUrl,
                          fileName: getAttachmentFileName(attachment.url),
                        });
                        return;
                      }
                      window.open(mediaUrl, '_blank', 'noopener,noreferrer');
                    }}
                    className="flex aspect-video items-center justify-center bg-gray-100"
                    title="Open attachment"
                  >
                    {isImage ? (
                      <img
                        src={mediaUrl}
                        alt="Meeting attachment"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-gray-500">
                        <FileVideo className="h-8 w-8" />
                        <span className="text-xs font-medium">{attachment.mediaType}</span>
                      </div>
                    )}
                  </button>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <Badge variant="secondary">{attachment.mediaType}</Badge>
                    <div className="flex gap-2">
                      <Button asChild size="icon" variant="outline" title="Open attachment">
                        <a href={mediaUrl} target="_blank" rel="noreferrer">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        title="Download attachment"
                        disabled={downloadingAttachmentId === attachment.id}
                        onClick={() => handleDownload(attachment, mediaUrl)}
                      >
                        {downloadingAttachmentId === attachment.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                      </Button>
                      {canManage && (
                        <Button
                          type="button"
                          size="icon"
                          variant="destructive"
                          title="Delete attachment"
                          disabled={deletingAttachmentId === attachment.id}
                          onClick={() => onDelete(attachment.id)}
                        >
                          {deletingAttachmentId === attachment.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Dialog
        isOpen={!!previewImage}
        onClose={() => setPreviewImage(null)}
        title={previewImage?.fileName || 'Attachment preview'}
        className="max-w-4xl"
      >
        {previewImage && (
          <div className="space-y-4">
            <div className="max-h-[75vh] overflow-auto rounded-lg bg-gray-950 p-2">
              <img
                src={previewImage.url}
                alt={previewImage.fileName}
                className="mx-auto max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button asChild variant="outline">
                <a href={previewImage.url} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  Open in new tab
                </a>
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
