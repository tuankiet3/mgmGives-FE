import DOMPurify from 'dompurify';
import type { CampaignResponse } from '@/features/campaign/types';

interface CampaignDetailAboutProps {
  campaign: CampaignResponse;
}

export function CampaignDetailAbout({ campaign }: CampaignDetailAboutProps) {
  return (
    <article className="w-full rounded-2xl bg-[#eef5ff] px-1 py-6 sm:py-8">
      {!campaign.description ||
      campaign.description.trim() === '' ||
      campaign.description === '<p><br></p>' ||
      campaign.description === '<p></p>' ? (
        <div className="flex min-h-[160px] items-center justify-center rounded-2xl border border-dashed border-blue-200/80 bg-[#eef5ff]">
          <p className="text-sm font-medium text-muted-foreground">
            The organizer hasn't added a campaign description yet.
          </p>
        </div>
      ) : (
        <>
          <h2 className="mb-6 font-display text-3xl font-extrabold tracking-tight text-[#102820] sm:text-4xl">
            About The Campaign
          </h2>
          <div
            className="prose prose-slate max-w-none wrap-anywhere text-lg leading-8 text-slate-700 prose-headings:scroll-mt-32 prose-headings:font-display prose-headings:font-extrabold prose-headings:tracking-[-0.02em] prose-headings:text-[#102820] prose-h2:mt-10 prose-h2:text-3xl prose-h3:mt-8 prose-h3:text-2xl prose-p:my-5 prose-p:leading-8 prose-a:font-semibold prose-a:text-primary prose-a:decoration-primary/30 prose-a:underline-offset-4 hover:prose-a:decoration-primary prose-blockquote:border-primary prose-blockquote:not-italic prose-li:my-2 prose-img:rounded-2xl"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: Need to render HTML descriptions
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(campaign.description),
            }}
          />
        </>
      )}
    </article>
  );
}
