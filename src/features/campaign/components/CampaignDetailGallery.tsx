import type { CampaignResponse } from '@/features/campaign/types';

interface CampaignDetailGalleryProps {
  campaign: CampaignResponse;
}

export function CampaignDetailGallery({ campaign }: CampaignDetailGalleryProps) {
  return (
    <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-gray-900">Gallery</h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {campaign.medias && campaign.medias.length > 0 ? (
          campaign.medias
            .slice(0, 4)
            .map((media: { id?: number; url?: string }, index: number) => (
              <img
                key={media.id || index}
                src={media.url}
                alt="Gallery"
                className="w-full h-32 object-cover rounded-xl"
              />
            ))
        ) : (
          <>
            <img
              src="https://images.unsplash.com/photo-1512820790803-83ca734da794?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
              alt="Gallery"
              className="w-full h-32 object-cover rounded-xl"
            />
            <img
              src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
              alt="Gallery"
              className="w-full h-32 object-cover rounded-xl"
            />
            <img
              src="https://images.unsplash.com/photo-1511649475669-e288648b2339?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
              alt="Gallery"
              className="w-full h-32 object-cover rounded-xl"
            />
            <img
              src="https://images.unsplash.com/photo-1529390079861-591de354faf5?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80"
              alt="Gallery"
              className="w-full h-32 object-cover rounded-xl"
            />
          </>
        )}
      </div>
    </section>
  );
}
