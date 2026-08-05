import { FileText, ImageIcon, Loader2, PlaySquare, X } from 'lucide-react';
import { useRef } from 'react';
import { getMediaUrl } from '@/shared/utils/media';
import { CAMPAIGN_REPORT_MEDIA_ACCEPT, getMediaKind } from '../constants/media';
import type { CampaignMedia } from '../types';

interface FinalPostMediaEditorProps {
  mediaItems: CampaignMedia[];
  isUploading: boolean;
  onUpload: (files: FileList | null) => void;
  onDelete: (mediaId: number) => void;
}

export function FinalPostMediaEditor({
  mediaItems,
  isUploading,
  onUpload,
  onDelete,
}: FinalPostMediaEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor="media-file-input" className="text-sm font-medium text-gray-700">
          Campaign Media
          <span className="ml-1.5 text-xs text-gray-400 font-normal">(optional)</span>
        </label>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors disabled:opacity-50"
        >
          {isUploading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <span className="text-base leading-none">+</span>
          )}
          Add photos / videos / PDF
        </button>
        <input
          ref={fileInputRef}
          id="media-file-input"
          type="file"
          accept={CAMPAIGN_REPORT_MEDIA_ACCEPT}
          multiple
          className="hidden"
          onChange={(event) => onUpload(event.target.files)}
          onClick={(event) => {
            (event.target as HTMLInputElement).value = '';
          }}
        />
      </div>

      <p className="text-xs text-gray-400">
        These photos, videos, and documents will appear on the final report page.
      </p>

      {mediaItems.length > 0 ? (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {mediaItems.map((media) => {
            const source = getMediaUrl(media.url);
            const kind = getMediaKind(media.mediaType, media.url);
            return (
              <div
                key={media.id}
                className="relative group aspect-video rounded-lg overflow-hidden bg-gray-100 border border-gray-200"
              >
                {kind === 'video' ? (
                  <div className="w-full h-full flex items-center justify-center bg-gray-800">
                    <PlaySquare className="h-8 w-8 text-white/70" />
                  </div>
                ) : kind === 'pdf' ? (
                  <a
                    href={source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-full flex flex-col items-center justify-center gap-1 bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                  >
                    <FileText className="h-8 w-8" />
                    <span className="text-[10px] font-medium">View PDF</span>
                  </a>
                ) : (
                  <img src={source} alt="" className="w-full h-full object-cover" />
                )}
                <button
                  type="button"
                  onClick={() => onDelete(media.id)}
                  className="absolute top-1 right-1 p-0.5 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                  title="Remove"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}

          {isUploading && (
            <div className="aspect-video rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center bg-gray-50">
              <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="w-full flex flex-col items-center justify-center gap-2 py-6 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 hover:border-primary/40 hover:text-primary/60 transition-colors disabled:opacity-50"
        >
          {isUploading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <>
              <ImageIcon className="h-6 w-6" />
              <span className="text-xs">Click to add photos, videos, or a PDF</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
