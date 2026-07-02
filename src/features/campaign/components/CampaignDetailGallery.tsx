import { Eye } from 'lucide-react';
import type { CampaignResponse } from '@/features/campaign/types';
import { Fancybox } from '@/shared/components/ui/Fancybox';
import { getMediaUrl } from '@/shared/utils/media';
import { useCampaignMedia } from '../hooks';

interface CampaignDetailGalleryProps {
  campaign: CampaignResponse;
}

export function CampaignDetailGallery({ campaign }: CampaignDetailGalleryProps) {
  const { data: campaignMedias } = useCampaignMedia(campaign.id);
  const galleryMedias = (campaignMedias ?? campaign.medias ?? []).filter(
    (media) => !('campaignId' in media) || media.campaignId === campaign.id,
  );

  return (
    <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-900">Gallery</h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {galleryMedias.length > 0 ? (
          <Fancybox options={{ Carousel: { infinite: false } }}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {galleryMedias.map((media, index: number) => {
                const srcUrl = getMediaUrl(media.url || media.mediaUrl);
                const isVideo =
                  media.mediaType === 'VIDEO' ||
                  (media.url ? /\.(mp4|webm|ogg|mov)$/i.test(media.url) : false);

                if (isVideo) {
                  return (
                    <div
                      key={media.id || index}
                      className="relative aspect-video rounded-xl overflow-hidden border border-gray-100 shadow-sm bg-black flex-shrink-0"
                    >
                      <video src={srcUrl} controls className="w-full h-full object-contain">
                        <track kind="captions" />
                      </video>
                    </div>
                  );
                }

                return (
                  <a
                    key={media.id || index}
                    data-fancybox="gallery"
                    href={srcUrl}
                    className="relative aspect-video rounded-xl overflow-hidden border border-gray-100 shadow-sm bg-gray-50 flex-shrink-0 cursor-zoom-in group transition-all duration-300 hover:shadow-md hover:border-gray-300"
                  >
                    <img
                      src={srcUrl}
                      alt="Gallery"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=400';
                      }}
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <span className="p-2 rounded-full bg-white/90 text-gray-800 shadow-sm transition-transform duration-300 scale-90 group-hover:scale-100">
                        <Eye className="h-4 w-4" />
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          </Fancybox>
        ) : (
          <>
            <div className="relative aspect-video rounded-xl overflow-hidden border border-gray-100 shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1512820790803-83ca734da794?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
                alt="Gallery placeholder"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="relative aspect-video rounded-xl overflow-hidden border border-gray-100 shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
                alt="Gallery placeholder"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="relative aspect-video rounded-xl overflow-hidden border border-gray-100 shadow-sm">
              <img
                src="https://images.unsplash.com/photo-1511649475669-e288648b2339?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
                alt="Gallery placeholder"
                className="w-full h-full object-cover"
              />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
