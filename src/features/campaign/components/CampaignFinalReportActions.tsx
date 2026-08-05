import { FileText, Share2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AnnouncementShareDialog } from '@/features/announcement/components/AnnouncementShareDialog';
import { API_ENDPOINTS } from '@/shared/constants/api';
import { ROUTES } from '@/shared/constants/routes';
import { API_URL } from '@/shared/env';
import type { CampaignResponse } from '../types';

interface CampaignFinalReportActionsProps {
  campaign: CampaignResponse;
}

export function CampaignFinalReportActions({ campaign }: CampaignFinalReportActionsProps) {
  const navigate = useNavigate();
  const [isShareOpen, setIsShareOpen] = useState(false);
  const pdfUrl = `${API_URL}/${API_ENDPOINTS.CAMPAIGN.RESULT_PDF(campaign.id)}`;

  return (
    <>
      <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-100">
        <button
          type="button"
          onClick={() => setIsShareOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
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
          <FileText className="h-4 w-4" />
          View PDF
        </a>
        <button
          type="button"
          onClick={() => navigate(ROUTES.CAMPAIGNS)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm shadow-primary/20 cursor-pointer"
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
    </>
  );
}
