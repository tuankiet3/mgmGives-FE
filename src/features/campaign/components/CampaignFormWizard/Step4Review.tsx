import DOMPurify from 'dompurify';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Edit2,
  Eye,
  FileText,
  Image as ImageIcon,
  XCircle,
} from 'lucide-react';
import type { UseFormWatch } from 'react-hook-form';
import type { Category } from '@/features/category';
import { Button } from '@/shared/components/ui/Button';
import { cn } from '@/shared/utils/cn';
import { formatNumberWithCommas } from '@/shared/utils/format';
import { getMediaUrl } from '@/shared/utils/media';
import type { CampaignFormValues } from '../../hooks/useCampaignForm';
import { isEmptyHtml } from '../../hooks/useCampaignForm';
import type { CampaignMedia } from '../../types';
import { isStep1Valid, isStep2Valid, isStep3Valid } from './stepState';

interface Step4ReviewProps {
  watch: UseFormWatch<CampaignFormValues>;
  uploadedMedia: CampaignMedia[];
  allCategories: Category[];
  onJumpToStep: (step: number) => void;
  disabled?: boolean;
  payOSConnected?: boolean;
}

const getPriorityBadgeClass = (priority?: string) => {
  switch (priority) {
    case 'LOW':
      return 'bg-slate-100 text-slate-700 border border-slate-200';
    case 'HIGH':
      return 'bg-amber-50 text-amber-700 border border-amber-200';
    case 'URGENT':
      return 'bg-red-100 text-red-700 border border-red-300 animate-pulse';
    default:
      return 'bg-blue-50 text-blue-700 border border-blue-100';
  }
};

export function Step4Review({
  watch,
  uploadedMedia,
  allCategories,
  onJumpToStep,
  disabled = false,
  payOSConnected = true,
}: Step4ReviewProps) {
  const values = watch();
  const coverImage = uploadedMedia.find((m) => m.isCover);
  const galleryItems = uploadedMedia.filter((m) => !m.isCover);

  // Resolve Category Names
  const selectedCategoryNames = (values.categories || [])
    .map((id) => allCategories.find((c) => c.id === id)?.name)
    .filter(Boolean) as string[];

  // Validation status
  const isBasicValid = isStep1Valid(values);
  const isMediaValid = isStep2Valid(values, uploadedMedia);
  const isDonationValid = isStep3Valid(values, payOSConnected);
  const isReady = isBasicValid && isMediaValid && isDonationValid;

  return (
    <div className="space-y-6">
      {/* Banner / Checklist */}
      {isReady ? (
        <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-2xl p-4 text-sm flex items-start gap-3 shadow-xs">
          <div className="bg-emerald-500 rounded-full p-1 text-white shrink-0">
            <Check className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-emerald-950">Ready to Submit</p>
            <p className="text-xs mt-0.5 text-emerald-800 leading-relaxed">
              Please review the details below before submitting your campaign for approval. You can
              click Edit on any section to go back.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-950 text-base">Almost ready to submit</p>
              <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                Please complete the required wizard sections highlighted below before submitting for
                approval.
              </p>
            </div>
          </div>

          <div className="border-t border-amber-200/60 pt-3 space-y-2 text-xs">
            <div className="flex items-center gap-2">
              {isBasicValid ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-amber-600 shrink-0" />
              )}
              <span
                className={
                  isBasicValid ? 'text-emerald-800 font-medium' : 'text-amber-800 font-medium'
                }
              >
                Basic Info {isBasicValid ? 'Complete' : 'Incomplete (Title and category required)'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isMediaValid ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-amber-600 shrink-0" />
              )}
              <span
                className={
                  isMediaValid ? 'text-emerald-800 font-medium' : 'text-amber-800 font-medium'
                }
              >
                Media & Story{' '}
                {isMediaValid
                  ? 'Complete'
                  : 'Incomplete (Cover image and story description are required)'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isDonationValid ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 text-amber-600 shrink-0" />
              )}
              <span
                className={
                  isDonationValid ? 'text-emerald-800 font-medium' : 'text-amber-800 font-medium'
                }
              >
                Donation Setup{' '}
                {isDonationValid
                  ? 'Complete'
                  : 'Incomplete (Select monetary, goods, or both, and specify target amount)'}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        {/* Section 1: Basic Info Review */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm relative group/card">
          <div className="flex items-center justify-between border-b pb-3 mb-4">
            <div className="flex items-center gap-2 font-bold text-gray-900">
              <FileText className="h-4 w-4 text-primary" />
              <span>Basic Information</span>
            </div>
            {!disabled && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onJumpToStep(1)}
                className="text-xs text-gray-500 hover:text-primary hover:bg-gray-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="h-3 w-3" /> Edit
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 text-sm">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Title
              </span>
              <p className="text-gray-800 font-medium text-base">
                {values.title || 'Untitled Campaign'}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Priority
              </span>
              <span
                className={cn(
                  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider',
                  getPriorityBadgeClass(values.priority),
                )}
              >
                {values.priority || 'NORMAL'}
              </span>
            </div>

            <div className="md:col-span-2 space-y-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Categories
              </span>
              {selectedCategoryNames.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedCategoryNames.map((name) => (
                    <span
                      key={name}
                      className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-amber-700 font-medium text-xs bg-amber-50/10 p-2.5 rounded-lg border border-dashed border-amber-200 w-fit mt-1">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>At least one category is required before submitting for approval.</span>
                </div>
              )}
            </div>

            <div className="md:col-span-2 space-y-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Duration
              </span>
              <div className="text-gray-800 font-medium">
                {values.startDate && values.endDate ? (
                  <p>
                    {values.startDate} <ChevronRight className="inline h-3 w-3 text-gray-400" />{' '}
                    {values.endDate}
                  </p>
                ) : (
                  <div className="flex items-center gap-2 text-amber-700 font-medium text-xs bg-amber-50/10 p-2.5 rounded-lg border border-dashed border-amber-200 w-fit mt-1">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>Start and end dates are required before submitting for approval.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Media & Story Review */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm relative group/card">
          <div className="flex items-center justify-between border-b pb-3 mb-4">
            <div className="flex items-center gap-2 font-bold text-gray-900">
              <ImageIcon className="h-4 w-4 text-primary" />
              <span>Media & Campaign Story</span>
            </div>
            {!disabled && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onJumpToStep(2)}
                className="text-xs text-gray-500 hover:text-primary hover:bg-gray-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="h-3 w-3" /> Edit
              </Button>
            )}
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                  Cover Image
                </span>
                {coverImage ? (
                  <div className="relative rounded-xl border overflow-hidden aspect-video bg-gray-50 shadow-xs border-gray-200 w-full max-w-sm">
                    <img
                      src={getMediaUrl(coverImage.url)}
                      alt="Campaign Cover"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="relative rounded-xl border border-dashed border-amber-200 aspect-video bg-amber-50/10 flex flex-col items-center justify-center p-4 text-center w-full max-w-sm">
                    <div className="rounded-full bg-amber-50 p-2 text-amber-600 mb-2">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-semibold text-gray-900">No Cover Image Uploaded</p>
                    <p className="text-[11px] text-gray-500 mt-1 max-w-[240px]">
                      A cover image is required before submitting your campaign for approval.
                    </p>
                  </div>
                )}
              </div>

              {galleryItems.length > 0 && (
                <div>
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-2">
                    Gallery Items ({galleryItems.length})
                  </span>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                    {galleryItems.map((item) => (
                      <div
                        key={item.id}
                        className="relative aspect-video rounded-lg overflow-hidden bg-gray-100 border border-gray-200"
                      >
                        {item.mediaType === 'VIDEO' ? (
                          <div className="w-full h-full flex items-center justify-center bg-black relative">
                            <video
                              src={getMediaUrl(item.url)}
                              className="w-full h-full object-contain"
                            >
                              <track kind="captions" />
                            </video>
                            <Eye className="absolute h-5 w-5 text-white/80" />
                          </div>
                        ) : (
                          <img
                            src={getMediaUrl(item.url)}
                            alt="Gallery item preview"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-1 border-t border-gray-100 pt-3">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Story Description
              </span>
              {values.description && !isEmptyHtml(values.description) ? (
                <div
                  className="prose prose-sm max-w-none text-gray-700 bg-gray-50 rounded-xl p-3.5 border border-gray-100 max-h-48 overflow-y-auto mt-1"
                  // biome-ignore lint/security/noDangerouslySetInnerHtml: description is HTML from rich text editor, sanitized with DOMPurify
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(values.description) }}
                />
              ) : (
                <div className="border border-dashed border-amber-200 rounded-xl bg-amber-50/10 p-6 flex flex-col items-center justify-center text-center mt-1">
                  <div className="rounded-full bg-amber-50 p-2.5 text-amber-600 mb-2">
                    <FileText className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-gray-900">
                    No Story Description Provided
                  </p>
                  <p className="text-[11px] text-gray-500 mt-1 max-w-md">
                    A detailed story description is required to help supporters understand your
                    campaign's mission. Please add one in Step 2.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: Donation Review */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm relative group/card">
          <div className="flex items-center justify-between border-b pb-3 mb-4">
            <div className="flex items-center gap-2 font-bold text-gray-900">
              <CreditCard className="h-4 w-4 text-primary" />
              <span>Donation Setup</span>
            </div>
            {!disabled && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onJumpToStep(3)}
                className="text-xs text-gray-500 hover:text-primary hover:bg-gray-50 flex items-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="h-3 w-3" /> Edit
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Acceptance Methods
              </span>
              <div className="flex gap-4 pt-1">
                <span
                  className={cn(
                    'inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold',
                    values.acceptsMoney
                      ? 'bg-green-50 text-green-700 border border-green-100'
                      : 'bg-gray-100 text-gray-400',
                  )}
                >
                  Monetary
                </span>
                <span
                  className={cn(
                    'inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold',
                    values.acceptsGoods
                      ? 'bg-green-50 text-green-700 border border-green-100'
                      : 'bg-gray-100 text-gray-400',
                  )}
                >
                  Goods
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                Goal Amount
              </span>
              <div className="text-gray-800 font-bold text-base mt-1">
                {values.acceptsMoney ? (
                  values.target ? (
                    `${formatNumberWithCommas(values.target)} VND`
                  ) : (
                    <div className="flex items-center gap-2 text-amber-700 font-medium text-xs bg-amber-50/10 p-2.5 rounded-lg border border-dashed border-amber-200 w-fit mt-1">
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>Target amount is required before submitting for approval.</span>
                    </div>
                  )
                ) : (
                  <span className="text-gray-400 italic">Not accepting monetary donations</span>
                )}
              </div>
            </div>

            {values.acceptsMoney && (
              <>
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                    Payment Method
                  </span>
                  <p className="text-gray-850 font-medium mt-1">
                    {values.donationMethod === 'PAYOS' && 'PayOS Gateway'}
                    {values.donationMethod === 'MANUAL_QR' && 'Manual QR Code'}
                    {values.donationMethod === 'HYBRID' && 'Hybrid (PayOS + Manual QR)'}
                  </p>
                </div>

                {(values.donationMethod === 'MANUAL_QR' || values.donationMethod === 'HYBRID') && (
                  <div className="space-y-2 border-t border-gray-100 pt-3">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">
                      Bank Account Details
                    </span>
                    {values.bankName && values.bankAccountNumber && values.bankAccountHolderName ? (
                      <div className="space-y-1.5 text-sm text-gray-800">
                        <div>
                          <span className="font-medium text-gray-550 mr-2">Bank:</span>
                          <span className="font-semibold">{values.bankName}</span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-550 mr-2">Account Number:</span>
                          <span className="font-semibold font-mono">
                            {values.bankAccountNumber}
                          </span>
                        </div>
                        <div>
                          <span className="font-medium text-gray-550 mr-2">Account Holder:</span>
                          <span className="font-semibold uppercase">
                            {values.bankAccountHolderName}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-amber-700 font-medium text-xs bg-amber-50/10 p-2.5 rounded-lg border border-dashed border-amber-200 w-fit mt-1">
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                        <span>Bank details are incomplete for manual QR payments.</span>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
