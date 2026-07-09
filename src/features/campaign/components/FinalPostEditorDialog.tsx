import { useQueryClient } from '@tanstack/react-query';
import { ImageIcon, Loader2, Pencil, PlaySquare, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { RichTextEditor } from '@/shared/components/ui/RichTextEditor';
import { cn } from '@/shared/utils/cn';
import { htmlToText } from '@/shared/utils/html';
import { getMediaUrl } from '@/shared/utils/media';
import { deleteCampaignMedia, uploadCampaignMedia } from '../api/campaignApi';
import {
  useCampaignResult,
  useGenerateCampaignResultMutation,
  usePostCampaignResultMutation,
  useUpdateCampaignResultMutation,
} from '../hooks/useFinalPost';
import type { CampaignMedia, CampaignResponse } from '../types';

type EditorStep = 'loading' | 'choose' | 'editor';

interface FinalPostEditorDialogProps {
  isOpen: boolean;
  onClose: () => void;
  campaign: CampaignResponse;
}

export function FinalPostEditorDialog({ isOpen, onClose, campaign }: FinalPostEditorDialogProps) {
  const [step, setStep] = useState<EditorStep>('loading');
  const [resultSummary, setResultSummary] = useState('');
  const [itemsSummary, setItemsSummary] = useState('');
  const [acknowledgements, setAcknowledgements] = useState('');
  const [mediaItems, setMediaItems] = useState<CampaignMedia[]>([]);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const initialized = useRef(false);
  const queryClient = useQueryClient();

  const { data: campaignResult, isLoading: isLoadingResult } = useCampaignResult(campaign.id, {
    enabled: isOpen,
  });

  const postMutation = usePostCampaignResultMutation();
  const updateMutation = useUpdateCampaignResultMutation();
  const generateMutation = useGenerateCampaignResultMutation();

  const isSaving = postMutation.isPending || updateMutation.isPending;

  useEffect(() => {
    if (!isOpen) {
      initialized.current = false;
      setStep('loading');
      setResultSummary('');
      setItemsSummary('');
      setAcknowledgements('');
      setMediaItems([]);
      return;
    }

    if (initialized.current || isLoadingResult) return;
    initialized.current = true;

    // Initialise from campaign's non-cover media
    const initial: CampaignMedia[] = (campaign.medias ?? [])
      .filter((m) => !m.isCover)
      .map((m) => ({
        id: m.id,
        url: m.url || m.mediaUrl || '',
        mediaType: m.mediaType || m.type || '',
        isCover: m.isCover ?? false,
      }))
      .filter((m) => !!m.url);
    setMediaItems(initial);

    if (campaignResult) {
      setResultSummary(campaignResult.resultSummary || '');
      setItemsSummary(campaignResult.itemsSummary || '');
      setAcknowledgements(campaignResult.acknowledgements || '');
      setStep('editor');
    } else {
      setStep('choose');
    }
  }, [isOpen, isLoadingResult, campaignResult, campaign.medias]);

  const handleMediaUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploadingMedia(true);
    let count = 0;
    for (const file of Array.from(files)) {
      try {
        const uploaded = await uploadCampaignMedia(campaign.id, file, false);
        setMediaItems((prev) => [...prev, uploaded]);
        count++;
      } catch {
        toast.error(`Failed to upload "${file.name}"`);
      }
    }
    if (count > 0) {
      queryClient.invalidateQueries({ queryKey: ['campaign', String(campaign.id)] });
      toast.success(`${count} file${count > 1 ? 's' : ''} uploaded.`);
    }
    setIsUploadingMedia(false);
  };

  const handleMediaDelete = async (mediaId: number) => {
    try {
      await deleteCampaignMedia(mediaId);
      setMediaItems((prev) => prev.filter((m) => m.id !== mediaId));
      queryClient.invalidateQueries({ queryKey: ['campaign', String(campaign.id)] });
      toast.success('Media removed.');
    } catch {
      toast.error('Failed to remove media.');
    }
  };

  const handleChooseManual = () => setStep('editor');

  const handleChooseAI = async () => {
    setStep('loading');
    try {
      const generated = await generateMutation.mutateAsync(campaign.id);
      setResultSummary(generated.resultSummary);
      setItemsSummary(generated.itemsSummary);
      setAcknowledgements(generated.acknowledgements);
      setStep('editor');
    } catch {
      toast.error('AI generation failed. Please write the report manually.');
      setStep('choose');
    }
  };

  const handleSave = async () => {
    if (!htmlToText(resultSummary)) {
      toast.error('Summary is required.');
      return;
    }
    const payload = {
      resultSummary,
      itemsSummary: itemsSummary.trim() || null,
      acknowledgements: acknowledgements.trim() || null,
    };
    try {
      if (campaignResult) {
        await updateMutation.mutateAsync({ campaignId: campaign.id, data: payload });
        toast.success('Final report updated successfully.');
      } else {
        await postMutation.mutateAsync({ campaignId: campaign.id, data: payload });
        toast.success(
          'Final report published! Notifications sent to followers, donors, and volunteers.',
        );
      }
      onClose();
    } catch {
      toast.error('Failed to save. Please try again.');
    }
  };

  const dialogTitle =
    step === 'choose'
      ? 'Post Final Report'
      : campaignResult
        ? 'Edit Final Report'
        : 'Write Final Report';

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={dialogTitle}
      className="max-w-2xl"
      closeOnOutsideClick={false}
    >
      {step === 'loading' && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-gray-500">
            {generateMutation.isPending ? 'Generating with AI…' : 'Loading…'}
          </p>
        </div>
      )}

      {step === 'choose' && (
        <ChooseMethodStep
          onChooseManual={handleChooseManual}
          onChooseAI={handleChooseAI}
          onCancel={onClose}
        />
      )}

      {step === 'editor' && (
        <EditorStep
          resultSummary={resultSummary}
          itemsSummary={itemsSummary}
          acknowledgements={acknowledgements}
          onResultSummaryChange={setResultSummary}
          onItemsSummaryChange={setItemsSummary}
          onAcknowledgementsChange={setAcknowledgements}
          mediaItems={mediaItems}
          isUploadingMedia={isUploadingMedia}
          onMediaUpload={handleMediaUpload}
          onMediaDelete={handleMediaDelete}
          onBack={!campaignResult ? () => setStep('choose') : undefined}
          onSave={handleSave}
          isSaving={isSaving}
          isUpdate={!!campaignResult}
        />
      )}
    </Dialog>
  );
}

interface ChooseMethodStepProps {
  onChooseManual: () => void;
  onChooseAI: () => void;
  onCancel: () => void;
}

function ChooseMethodStep({ onChooseManual, onChooseAI, onCancel }: ChooseMethodStepProps) {
  return (
    <div className="mt-2">
      <p className="text-sm text-gray-500 mb-6">
        How would you like to create your campaign's final report?
      </p>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <MethodCard
          icon={<Pencil className="h-6 w-6 text-primary" />}
          title="Write Manually"
          description="Full control over content. Write your own summary and report."
          onClick={onChooseManual}
        />
        <MethodCard
          icon={<Sparkles className="h-6 w-6 text-amber-500" />}
          title="Generate with AI"
          description="Let Gemini draft the report based on your campaign data."
          onClick={onChooseAI}
          badge="Gemini"
        />
      </div>
      <div className="flex justify-end pt-4 border-t border-gray-100">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

interface MethodCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
  badge?: string;
}

function MethodCard({ icon, title, description, onClick, badge }: MethodCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'relative flex flex-col gap-3 rounded-xl border-2 border-gray-100 p-5 text-left',
        'hover:border-primary/50 hover:bg-primary/5 transition-all duration-200 cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
      )}
    >
      {badge && (
        <span className="absolute top-3 right-3 text-[10px] font-semibold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full">
          {badge}
        </span>
      )}
      <div className="p-2 bg-gray-50 rounded-lg w-fit">{icon}</div>
      <div>
        <p className="font-semibold text-gray-900 text-sm">{title}</p>
        <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{description}</p>
      </div>
    </button>
  );
}

interface EditorStepProps {
  resultSummary: string;
  itemsSummary: string;
  acknowledgements: string;
  onResultSummaryChange: (val: string) => void;
  onItemsSummaryChange: (val: string) => void;
  onAcknowledgementsChange: (val: string) => void;
  mediaItems: CampaignMedia[];
  isUploadingMedia: boolean;
  onMediaUpload: (files: FileList | null) => void;
  onMediaDelete: (mediaId: number) => void;
  onBack?: () => void;
  onSave: () => void;
  isSaving: boolean;
  isUpdate: boolean;
}

function EditorStep({
  resultSummary,
  itemsSummary,
  acknowledgements,
  onResultSummaryChange,
  onItemsSummaryChange,
  onAcknowledgementsChange,
  mediaItems,
  isUploadingMedia,
  onMediaUpload,
  onMediaDelete,
  onBack,
  onSave,
  isSaving,
  isUpdate,
}: EditorStepProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="mt-2 space-y-5">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="text-xs text-gray-500 hover:text-gray-900 flex items-center gap-1 transition-colors"
        >
          ← Back to options
        </button>
      )}
      <div className="space-y-1.5">
        <p className="text-sm font-medium text-gray-700">
          Report Summary <span className="text-red-500">*</span>
        </p>
        <p className="text-xs text-gray-400">
          Main narrative of what happened, what was achieved, and your message to supporters.
        </p>
        <RichTextEditor
          value={resultSummary}
          onChange={onResultSummaryChange}
          placeholder="Write the full final report here — include sections like 'How it unfolded', 'Results delivered', etc."
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="items-summary" className="text-sm font-medium text-gray-700">
          Goods &amp; Items Summary
          <span className="ml-1.5 text-xs text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea
          id="items-summary"
          value={itemsSummary}
          onChange={(e) => onItemsSummaryChange(e.target.value)}
          placeholder="Describe non-monetary donations received, e.g. '200 kg of rice, 50 blankets…'"
          rows={4}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="acknowledgements" className="text-sm font-medium text-gray-700">
          Acknowledgements
          <span className="ml-1.5 text-xs text-gray-400 font-normal">(optional)</span>
        </label>
        <textarea
          id="acknowledgements"
          value={acknowledgements}
          onChange={(e) => onAcknowledgementsChange(e.target.value)}
          placeholder="Thank the people who made this campaign possible…"
          rows={4}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-1 focus:ring-ring placeholder:text-muted-foreground"
        />
      </div>

      {/* Campaign media */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="media-file-input" className="text-sm font-medium text-gray-700">
            Campaign Media
            <span className="ml-1.5 text-xs text-gray-400 font-normal">(optional)</span>
          </label>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingMedia}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary/80 transition-colors disabled:opacity-50"
          >
            {isUploadingMedia ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <span className="text-base leading-none">+</span>
            )}
            Add photos / videos
          </button>
          <input
            ref={fileInputRef}
            id="media-file-input"
            type="file"
            accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/x-msvideo,video/webm"
            multiple
            className="hidden"
            onChange={(e) => onMediaUpload(e.target.files)}
            onClick={(e) => {
              (e.target as HTMLInputElement).value = '';
            }}
          />
        </div>

        <p className="text-xs text-gray-400">
          These photos and videos will appear on the final report page.
        </p>

        {mediaItems.length > 0 ? (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {mediaItems.map((media) => {
              const src = getMediaUrl(media.url);
              const isVideo =
                media.mediaType === 'VIDEO' || /\.(mp4|webm|ogg|mov)$/i.test(media.url);
              return (
                <div
                  key={media.id}
                  className="relative group aspect-video rounded-lg overflow-hidden bg-gray-100 border border-gray-200"
                >
                  {isVideo ? (
                    <div className="w-full h-full flex items-center justify-center bg-gray-800">
                      <PlaySquare className="h-8 w-8 text-white/70" />
                    </div>
                  ) : (
                    <img src={src} alt="" className="w-full h-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() => onMediaDelete(media.id)}
                    className="absolute top-1 right-1 p-0.5 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                    title="Remove"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              );
            })}

            {isUploadingMedia && (
              <div className="aspect-video rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center bg-gray-50">
                <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploadingMedia}
            className="w-full flex flex-col items-center justify-center gap-2 py-6 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 hover:border-primary/40 hover:text-primary/60 transition-colors disabled:opacity-50"
          >
            {isUploadingMedia ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <>
                <ImageIcon className="h-6 w-6" />
                <span className="text-xs">Click to add photos or videos</span>
              </>
            )}
          </button>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
        <Button type="button" onClick={onSave} disabled={isSaving}>
          {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
          {isUpdate ? 'Update Report' : 'Publish Final Report'}
        </Button>
      </div>
    </div>
  );
}
