import DOMPurify from 'dompurify';
import { CheckSquare, Package, Sparkles } from 'lucide-react';
import type { CampaignResult } from '../types/finalPost';

interface InfoCardProps {
  icon: React.ReactNode;
  accent: string;
  title: string;
  children: React.ReactNode;
}

function InfoCard({ icon, accent, title, children }: InfoCardProps) {
  return (
    <div className={`flex items-start gap-4 rounded-2xl border p-5 ${accent}`}>
      <div className="h-10 w-10 rounded-xl bg-white/70 flex items-center justify-center shrink-0 shadow-xs">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold mb-1">{title}</p>
        <div className="text-sm leading-relaxed whitespace-pre-line opacity-90">{children}</div>
      </div>
    </div>
  );
}

interface CampaignFinalReportNarrativeProps {
  campaignResult: CampaignResult;
}

export function CampaignFinalReportNarrative({
  campaignResult,
}: CampaignFinalReportNarrativeProps) {
  return (
    <>
      {campaignResult.resultSummary && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_8px_24px_rgba(0,0,0,0.02)] p-6 sm:p-8">
          <div
            className="prose prose-sm max-w-none text-gray-700 leading-relaxed
              [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-gray-900 [&_h3]:mt-6 [&_h3]:mb-2 first:[&_h3]:mt-0
              [&_ul]:space-y-2 [&_ul]:pl-0 [&_ul]:list-none
              [&_ul_li]:flex [&_ul_li]:items-baseline [&_ul_li]:gap-2
              [&_ul_li]:before:content-['✅'] [&_ul_li]:before:shrink-0 [&_ul_li]:before:text-[0.85em]
              [&_ol]:list-decimal [&_ol]:pl-5
              [&_p]:mb-3 [&_strong]:font-semibold [&_strong]:text-gray-900"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: content sanitized before rendering
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(campaignResult.resultSummary) }}
          />
        </div>
      )}

      {campaignResult.itemsSummary && (
        <InfoCard
          icon={<Package className="h-5 w-5 text-blue-600" />}
          accent="bg-blue-50/70 border-blue-100 text-blue-900"
          title="Goods & Items"
        >
          {campaignResult.itemsSummary}
        </InfoCard>
      )}

      {campaignResult.acknowledgements && (
        <InfoCard
          icon={<Sparkles className="h-5 w-5 text-emerald-600" />}
          accent="bg-emerald-50/70 border-emerald-100 text-emerald-900"
          title="Acknowledgements"
        >
          {campaignResult.acknowledgements}
        </InfoCard>
      )}
    </>
  );
}

export function CampaignFinalReportTaskSummary({ taskSummary }: { taskSummary: string | null }) {
  if (!taskSummary) return null;

  return (
    <InfoCard
      icon={<CheckSquare className="h-5 w-5 text-violet-600" />}
      accent="bg-violet-50/70 border-violet-100 text-violet-900"
      title="Task & Volunteer Work"
    >
      {taskSummary}
    </InfoCard>
  );
}
