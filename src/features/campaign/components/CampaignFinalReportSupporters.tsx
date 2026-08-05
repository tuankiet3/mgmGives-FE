import { useCampaignDonations } from '../hooks';
import { CampaignDetailSupporters } from './CampaignDetailSupporters';

interface CampaignFinalReportSupportersProps {
  campaignId: number;
  isCampaignAdmin: boolean;
}

export function CampaignFinalReportSupporters({
  campaignId,
  isCampaignAdmin,
}: CampaignFinalReportSupportersProps) {
  const donationsProps = useCampaignDonations(String(campaignId));

  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-[0_8px_24px_rgba(0,0,0,0.02)] p-6 sm:p-8">
      {donationsProps.loadingDonations ? (
        <div className="py-16 flex justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
        </div>
      ) : (
        <CampaignDetailSupporters {...donationsProps} isCampaignAdmin={isCampaignAdmin} />
      )}
    </section>
  );
}
