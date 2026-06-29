import { ArrowLeft, Loader2, Upload, X } from 'lucide-react';
import React from 'react';
import { useDropzone } from 'react-dropzone';
import { Controller } from 'react-hook-form';
import { type NavigateFunction, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/shared/components/ui/Button';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { Combobox } from '@/shared/components/ui/Combobox';
import { DateRangePicker } from '@/shared/components/ui/DateRangePicker';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import { RichTextEditor } from '@/shared/components/ui/RichTextEditor';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/Select';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';
import { formatNumberWithCommas } from '@/shared/utils/format';
import { useCampaignForm } from '../hooks/useCampaignForm';
import { useCampaignQuery } from '../hooks/useCampaigns';
import type { CampaignResponse } from '../types';

const formatLocalDate = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function CampaignFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const campaignId = id ? Number.parseInt(id, 10) : null;

  const initialCampaignIdRef = React.useRef(campaignId);

  // 1. Fetch campaign if in Edit mode
  const { data: campaign, isLoading: isLoadingCampaign } = useCampaignQuery(campaignId || 0, {
    enabled: !!campaignId,
  });

  const isInitialLoading = campaignId && isLoadingCampaign && initialCampaignIdRef.current !== null;

  if (isInitialLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-gray-400 text-sm">Loading campaign details...</p>
      </div>
    );
  }

  return <CampaignFormContent campaign={campaign} campaignId={campaignId} navigate={navigate} />;
}

interface CampaignFormContentProps {
  campaign?: CampaignResponse | null;
  campaignId: number | null;
  navigate: NavigateFunction;
}

function CampaignFormContent({ campaign, campaignId, navigate }: CampaignFormContentProps) {
  const {
    register,
    control,
    errors,
    isSubmitting,
    submittingType,
    handleToggleCategory,
    handleSuggestCategory,
    handleAction,
    watch,
    setValue,
    activeId,
    uploadedMedia,
    isUploading,
    handleMediaUpload,
    handleMediaDelete,
    allCategories,
  } = useCampaignForm({
    isOpen: true,
    onClose: () => navigate(ROUTES.MY_CAMPAIGNS),
    campaign,
  });

  const activeIdRef = React.useRef(campaignId);
  React.useEffect(() => {
    if (activeId && activeId !== activeIdRef.current) {
      activeIdRef.current = activeId;
      navigate(ROUTES.EDIT_CAMPAIGN.replace(':id', String(activeId)), { replace: true });
    }
  }, [activeId, navigate]);

  const onDropImage = React.useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (file) {
        handleMediaUpload(file, 'image');
      }
    },
    [handleMediaUpload],
  );

  const {
    getRootProps: getImageRootProps,
    getInputProps: getImageInputProps,
    isDragActive: isImageDragActive,
  } = useDropzone({
    onDrop: onDropImage,
    accept: { 'image/*': [] },
    maxFiles: 1,
  });

  const onDropVideo = React.useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (file) {
        handleMediaUpload(file, 'video');
      }
    },
    [handleMediaUpload],
  );

  const {
    getRootProps: getVideoRootProps,
    getInputProps: getVideoInputProps,
    isDragActive: isVideoDragActive,
  } = useDropzone({
    onDrop: onDropVideo,
    accept: { 'video/*': [] },
    maxFiles: 1,
  });

  const coverImage = uploadedMedia.find((m) => m.isCover);
  const campaignVideo = uploadedMedia.find((m) => m.mediaType === 'VIDEO');
  const isPending = campaign?.status === 'PENDING';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Header with Back Button */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => navigate(ROUTES.MY_CAMPAIGNS)}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors w-fit group cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          Back to My Campaigns
        </button>
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900">
            {campaignId ? 'Edit Campaign Idea' : 'Propose a New Campaign'}
          </h1>
          {campaignId && (
            <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-md font-medium">
              ID: #{campaignId}
            </span>
          )}
        </div>
      </div>

      <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
        {/* Warning Notification for PENDING edits */}
        {isPending && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-sm flex items-start gap-3 shadow-sm">
            <span className="text-lg leading-none">⚠️</span>
            <div>
              <p className="font-semibold text-amber-900">Pending review warning</p>
              <p className="text-xs mt-0.5 text-amber-700 leading-relaxed">
                This campaign is currently pending review. Saving your changes will unsubmit it and
                revert it back to draft status.
              </p>
            </div>
          </div>
        )}

        {/* Section 1: Basic Information */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b pb-2">Basic Info</h2>
          <div className="space-y-4">
            {/* Title */}
            <div className="space-y-1">
              <Label htmlFor="title">Campaign title</Label>
              <Input
                id="title"
                {...register('title')}
                placeholder="A clear, compelling name"
                className={errors.title ? 'border-red-500' : ''}
                error={!!errors.title}
              />
              {errors.title && <p className="text-xs text-red-500">{errors.title.message}</p>}
            </div>

            {/* Category selection */}
            <div className="space-y-1">
              <Label htmlFor="categories">Category</Label>
              <Controller
                control={control}
                name="categories"
                render={({ field }) => (
                  <Combobox
                    options={allCategories}
                    selectedIds={field.value || []}
                    onToggle={(id) => handleToggleCategory(id)}
                    onSuggest={(name) => handleSuggestCategory(name)}
                    placeholder="Select category..."
                  />
                )}
              />
              {errors.categories && (
                <p className="text-xs text-red-500">{errors.categories.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-1">
              <Label htmlFor="description">Description</Label>
              <Controller
                control={control}
                name="description"
                render={({ field }) => (
                  <RichTextEditor
                    value={field.value || ''}
                    onChange={field.onChange}
                    placeholder="Describe the cause, the plan, and the impact..."
                  />
                )}
              />
              {errors.description && (
                <p className="text-xs text-red-500">{errors.description.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Donation Specifications & Target */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b pb-2">Donation Setup</h2>
          <div className="space-y-4">
            {/* Accepts Money / Accepts Goods */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 rounded-xl p-4">
              <Checkbox
                id="acceptsMoney"
                {...register('acceptsMoney')}
                label="Accepts Monetary Donations"
              />
              <Checkbox
                id="acceptsGoods"
                {...register('acceptsGoods')}
                label="Accepts Physical Goods"
              />
            </div>

            {/* Goal Amount (VND) */}
            <div className="space-y-1">
              <Label htmlFor="target">Goal amount (VND)</Label>
              <Controller
                control={control}
                name="target"
                render={({ field }) => (
                  <Input
                    id="target"
                    type="text"
                    disabled={!watch('acceptsMoney')}
                    value={watch('acceptsMoney') ? formatNumberWithCommas(field.value) : ''}
                    onChange={(e) => {
                      const rawValue = e.target.value.replace(/\D/g, '');
                      field.onChange(rawValue ? Number.parseInt(rawValue, 10) : '');
                    }}
                    placeholder={
                      watch('acceptsMoney') ? '50,000,000' : 'Disabled (accepts money is off)'
                    }
                    className={errors.target ? 'border-red-500' : ''}
                    error={!!errors.target}
                  />
                )}
              />
              {errors.target && <p className="text-xs text-red-500">{errors.target.message}</p>}
            </div>
          </div>
        </div>

        {/* Section 3: Priority & Campaign Duration */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b pb-2">Duration & Priority</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Date range picker */}
            <div className="md:col-span-2 space-y-1">
              <Label htmlFor="dateRange">Campaign duration</Label>
              <Controller
                control={control}
                name="startDate"
                render={() => {
                  const startDateStr = watch('startDate');
                  const endDateStr = watch('endDate');
                  const rangeValue = {
                    from: startDateStr ? new Date(startDateStr) : undefined,
                    to: endDateStr ? new Date(endDateStr) : undefined,
                  };
                  return (
                    <DateRangePicker
                      value={rangeValue}
                      onChange={(range) => {
                        setValue('startDate', range?.from ? formatLocalDate(range.from) : null, {
                          shouldValidate: true,
                        });
                        setValue('endDate', range?.to ? formatLocalDate(range.to) : null, {
                          shouldValidate: true,
                        });
                      }}
                    />
                  );
                }}
              />
              {errors.endDate && <p className="text-xs text-red-500">{errors.endDate.message}</p>}
            </div>

            {/* Priority selection */}
            <div className="md:col-span-1 space-y-1">
              <Label htmlFor="priority">Priority</Label>
              <Controller
                control={control}
                name="priority"
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger
                      id="priority"
                      className="h-10 w-full bg-white border border-gray-200 rounded-lg focus:ring-1 focus:ring-primary"
                    >
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low</SelectItem>
                      <SelectItem value="NORMAL">Normal</SelectItem>
                      <SelectItem value="HIGH">High</SelectItem>
                      <SelectItem value="URGENT">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.priority && <p className="text-xs text-red-500">{errors.priority.message}</p>}
            </div>
          </div>
        </div>

        {/* Section 4: Campaign Media */}
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b pb-2">Campaign Media</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Image Upload Area */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-gray-500 block">
                Cover Image (Required for submission)
              </span>
              {coverImage ? (
                <div className="relative group rounded-xl border overflow-hidden aspect-video bg-gray-50 shadow-sm border-gray-200">
                  <img
                    src={`${import.meta.env.VITE_API_URL}/media/${coverImage.url}`}
                    alt="Campaign Cover"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="flex items-center gap-1.5"
                      onClick={() => handleMediaDelete(coverImage.id)}
                    >
                      <X className="h-4 w-4" /> Remove Cover Image
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  {...getImageRootProps()}
                  className={cn(
                    'flex flex-col items-center justify-center border-2 border-dashed rounded-xl aspect-video cursor-pointer p-4 transition-all hover:bg-gray-50 hover:border-primary/50 text-center gap-2',
                    isImageDragActive ? 'border-primary bg-primary/5' : 'border-gray-200',
                  )}
                >
                  <input {...getImageInputProps()} />
                  {isUploading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  ) : (
                    <Upload className="h-6 w-6 text-gray-400 group-hover:scale-105 transition-transform" />
                  )}
                  <span className="text-sm font-medium text-gray-700">
                    Drag & drop cover image here
                  </span>
                  <span className="text-xs text-gray-400">Supports JPG, PNG, WEBP (Max 5MB)</span>
                </div>
              )}
            </div>

            {/* Video Upload Area */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-gray-500 block">
                Campaign Video (Optional)
              </span>
              {campaignVideo ? (
                <div className="relative group rounded-xl border overflow-hidden aspect-video bg-black shadow-sm border-gray-200">
                  <video
                    src={`${import.meta.env.VITE_API_URL}/media/${campaignVideo.url}`}
                    controls
                    className="w-full h-full object-contain"
                  >
                    <track kind="captions" />
                  </video>
                  <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="h-8 w-8 rounded-full shadow-lg"
                      onClick={() => handleMediaDelete(campaignVideo.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  {...getVideoRootProps()}
                  className={cn(
                    'flex flex-col items-center justify-center border-2 border-dashed rounded-xl aspect-video cursor-pointer p-4 transition-all hover:bg-gray-50 hover:border-primary/50 text-center gap-2',
                    isVideoDragActive ? 'border-primary bg-primary/5' : 'border-gray-200',
                  )}
                >
                  <input {...getVideoInputProps()} />
                  {isUploading ? (
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  ) : (
                    <Upload className="h-6 w-6 text-gray-400" />
                  )}
                  <span className="text-sm font-medium text-gray-700">Drag & drop video here</span>
                  <span className="text-xs text-gray-400">
                    Supports MP4, WEBM, Quicktime (Max 50MB)
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(ROUTES.MY_CAMPAIGNS)}
            disabled={isSubmitting}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => handleAction(false)}
            className="cursor-pointer"
          >
            {isSubmitting && submittingType === 'DRAFT' ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
            ) : null}
            {isPending ? 'Unsubmit and save as draft' : 'Save draft'}
          </Button>
          <Button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleAction(true)}
            className="flex items-center gap-1.5 cursor-pointer"
          >
            {isSubmitting && submittingType === 'PENDING' ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Submit for approval
          </Button>
        </div>
      </form>
    </div>
  );
}
