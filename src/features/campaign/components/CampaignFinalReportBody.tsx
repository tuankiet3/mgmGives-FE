import DOMPurify from 'dompurify';
import { Download, Eye, FileText, Share2, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnnouncementShareDialog } from '@/features/announcement/components/AnnouncementShareDialog';
import type { CampaignResponse } from '@/features/campaign/types';
import type { CampaignResult } from '@/features/campaign/types/finalPost';
import { Fancybox } from '@/shared/components/ui/Fancybox';
import { API_ENDPOINTS } from '@/shared/constants/api';
import { ROUTES } from '@/shared/constants/routes';
import { getMediaUrl } from '@/shared/utils/media';
import { getMediaKind } from '../constants/media';

interface CampaignFinalReportBodyProps {
  campaign: CampaignResponse;
  campaignResult: CampaignResult;
}

export function CampaignFinalReportBody({
  campaign,
  campaignResult,
}: CampaignFinalReportBodyProps) {
  const navigate = useNavigate();
  const [isShareOpen, setIsShareOpen] = useState(false);

  const apiBaseUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
  const pdfUrl = `${apiBaseUrl}/${API_ENDPOINTS.CAMPAIGN.RESULT_PDF(campaign.id)}`;

  const galleryMedia = (campaignResult.media ?? []).filter((m) => !m.isCover && !!m.url);

  return (
    <div className="space-y-8">
      {/* Main summary */}
      {campaignResult.resultSummary && (
        <div
          className="prose prose-sm max-w-none text-gray-700 leading-relaxed
            [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-gray-900 [&_h2]:mt-8 [&_h2]:mb-3
            [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-gray-900 [&_h3]:mt-6 [&_h3]:mb-2
            [&_ul]:space-y-2 [&_ul]:pl-0 [&_ul]:list-none
            [&_ul_li]:flex [&_ul_li]:items-start [&_ul_li]:gap-2
            [&_ul_li]:before:content-['✅'] [&_ul_li]:before:shrink-0 [&_ul_li]:before:mt-0.5
            [&_ol]:list-decimal [&_ol]:pl-5
            [&_p]:mb-3 [&_strong]:font-semibold [&_strong]:text-gray-900"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: content sanitized
          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(campaignResult.resultSummary) }}
        />
      )}

      {/* Goods & items */}
      {campaignResult.itemsSummary && (
        <div className="flex items-start gap-3 bg-blue-50 border border-blue-100 rounded-2xl p-5">
          <span className="text-xl shrink-0">📦</span>
          <div>
            <p className="text-sm font-semibold text-blue-900 mb-1">Goods &amp; Items</p>
            <p className="text-sm text-blue-800 leading-relaxed whitespace-pre-line">
              {campaignResult.itemsSummary}
            </p>
          </div>
        </div>
      )}

      {/* Acknowledgements */}
      {campaignResult.acknowledgements && (
        <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-100 rounded-2xl p-5">
          <span className="text-xl shrink-0">🌟</span>
          <div>
            <p className="text-sm font-semibold text-emerald-900 mb-1">Acknowledgements</p>
            <p className="text-sm text-emerald-800 leading-relaxed whitespace-pre-line">
              {campaignResult.acknowledgements}
            </p>
            <button
              type="button"
              onClick={() =>
                navigate(
                  `${ROUTES.CAMPAIGN_DETAIL.replace(':id', String(campaign.id))}?tab=supporters`,
                )
              }
              className="inline-flex items-center gap-1.5 mt-3 text-xs font-medium text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer"
            >
              <Users className="h-3.5 w-3.5" />
              View all supporters
            </button>
          </div>
        </div>
      )}

      {/* Gallery */}
      {galleryMedia.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-gray-900 mb-4">Moments from the field</h2>
          <Fancybox options={{ Carousel: { infinite: false } }}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {galleryMedia.map((media) => {
                const rawUrl = media.url;
                const srcUrl = getMediaUrl(rawUrl);
                const kind = getMediaKind(media.mediaType, rawUrl);
                const isVideo = kind === 'video';
                const isPdf = kind === 'pdf';

                if (isVideo) {
                  return (
                    <div
                      key={media.id}
                      className="relative aspect-video rounded-xl overflow-hidden bg-black"
                    >
                      <video src={srcUrl} controls className="w-full h-full object-contain">
                        <track kind="captions" />
                      </video>
                    </div>
                  );
                }

                if (isPdf) {
                  return (
                    <a
                      key={media.id}
                      href={srcUrl}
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
                    key={media.id}
                    data-fancybox="final-gallery"
                    href={srcUrl}
                    className="relative aspect-video rounded-xl overflow-hidden border border-gray-100 bg-gray-50 cursor-zoom-in group transition-all duration-300 hover:shadow-md"
                  >
                    <img
                      src={srcUrl}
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
      )}

      {/* Footer actions */}
      <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
        <button
          type="button"
          onClick={() => setIsShareOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Share2 className="h-4 w-4" />
          Share this report
        </button>
        <a
          href={pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          <Download className="h-4 w-4" />
          View PDF
        </a>
        <button
          type="button"
          onClick={() => navigate(ROUTES.CAMPAIGNS)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          ❤️ Explore active campaigns
        </button>
      </div>

      <p className="text-xs text-gray-400 pt-2">
        Questions about this final report? Contact{' '}
        <span className="font-medium text-gray-600">{campaign.creatorName}</span>.
      </p>

      <AnnouncementShareDialog
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        shareUrl={window.location.href}
        announcementTitle={`Final Report — ${campaign.title}`}
        dialogTitle="Share Final Report"
      />
    </div>
  );
}
