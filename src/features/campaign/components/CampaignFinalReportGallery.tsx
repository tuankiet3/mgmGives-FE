import { Eye, FileText, Images } from 'lucide-react';
import { Fancybox } from '@/shared/components/ui/Fancybox';
import { getMediaUrl } from '@/shared/utils/media';
import { getMediaKind } from '../constants/media';
import type { CampaignMedia } from '../types';

interface CampaignFinalReportGalleryProps {
  media: CampaignMedia[];
}

export function CampaignFinalReportGallery({ media }: CampaignFinalReportGalleryProps) {
  if (media.length === 0) return null;

  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-[0_8px_24px_rgba(0,0,0,0.02)] p-6 sm:p-8">
      <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
        <Images className="h-5 w-5 text-gray-400" />
        Moments from the field
      </h2>
      <Fancybox options={{ Carousel: { infinite: false } }}>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {media.map((item) => {
            const sourceUrl = getMediaUrl(item.url);
            const kind = getMediaKind(item.mediaType, item.url);

            if (kind === 'video') {
              return (
                <div
                  key={item.id}
                  className="relative aspect-video rounded-xl overflow-hidden bg-black"
                >
                  <video src={sourceUrl} controls className="w-full h-full object-contain">
                    <track kind="captions" />
                  </video>
                </div>
              );
            }

            if (kind === 'pdf') {
              return (
                <a
                  key={item.id}
                  href={sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative aspect-video rounded-xl overflow-hidden border border-gray-100 bg-red-50 flex flex-col items-center justify-center gap-1.5 text-red-600 hover:bg-red-100 transition-colors"
                >
                  <FileText className="h-6 w-6" />
                  <span className="text-xs font-medium">View PDF</span>
                </a>
              );
            }

            return (
              <a
                key={item.id}
                data-fancybox="final-gallery"
                href={sourceUrl}
                className="relative aspect-video rounded-xl overflow-hidden border border-gray-100 bg-gray-50 cursor-zoom-in group transition-all duration-300 hover:shadow-md"
              >
                <img
                  src={sourceUrl}
                  alt="Field moment"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="p-2 rounded-full bg-white/90 text-gray-800 shadow-sm">
                    <Eye className="h-4 w-4" />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </Fancybox>
    </section>
  );
}
