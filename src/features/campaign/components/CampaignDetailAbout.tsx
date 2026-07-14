import DOMPurify from 'dompurify';
import crumpledPaperTexture from '@/assets/textures/crumpled-paper.webp';
import type { CampaignResponse } from '@/features/campaign/types';

interface CampaignDetailAboutProps {
  campaign: CampaignResponse;
}

export function CampaignDetailAbout({ campaign }: CampaignDetailAboutProps) {
  return (
    <article
      className="w-full rounded-sm border border-[#ded3c1]/80 bg-[#f7f2e8] bg-cover bg-center px-5 py-6 shadow-[0_14px_34px_rgba(90,70,45,0.10)] sm:px-8 sm:py-8"
      style={{
        backgroundImage: `linear-gradient(rgba(255, 252, 245, 0.48), rgba(255, 252, 245, 0.48)), url(${crumpledPaperTexture})`,
      }}
    >
      {!campaign.description ||
      campaign.description.trim() === '' ||
      campaign.description === '<p><br></p>' ||
      campaign.description === '<p></p>' ? (
        <div className="flex min-h-[160px] items-center justify-center rounded-xl border border-dashed border-border bg-card/50">
          <p className="text-sm font-medium text-muted-foreground">
            The organizer hasn't added a campaign description yet.
          </p>
        </div>
      ) : (
        <>
          <h2 className="mb-6 text-2xl font-bold tracking-tight text-foreground underline decoration-double decoration-black/80 underline-offset-8">
            About The Campaign
          </h2>
          <div
            className="prose prose-slate max-w-none wrap-anywhere text-sm leading-6 prose-headings:scroll-mt-32 prose-headings:font-display prose-headings:font-bold prose-headings:tracking-[-0.02em] prose-headings:text-foreground prose-h2:mt-10 prose-h2:text-2xl prose-h3:mt-8 prose-h3:text-lg prose-p:my-4 prose-p:leading-6 prose-a:font-semibold prose-a:text-primary prose-a:decoration-primary/30 prose-a:underline-offset-4 hover:prose-a:decoration-primary prose-blockquote:border-primary prose-blockquote:not-italic prose-li:my-1 prose-img:rounded-lg"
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
