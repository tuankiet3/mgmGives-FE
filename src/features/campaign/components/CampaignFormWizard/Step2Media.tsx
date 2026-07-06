import { Image as ImageIcon, Loader2, Upload, Video as VideoIcon, X } from 'lucide-react';
import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import type { Control, FieldErrors, UseFormTrigger } from 'react-hook-form';
import { Controller } from 'react-hook-form';
import { Button } from '@/shared/components/ui/Button';
import { Label } from '@/shared/components/ui/Label';
import { RichTextEditor } from '@/shared/components/ui/RichTextEditor';
import { cn } from '@/shared/utils/cn';
import { getMediaUrl } from '@/shared/utils/media';
import type { CampaignFormValues } from '../../hooks/useCampaignForm';
import type { CampaignMedia } from '../../types';

interface Step2MediaProps {
  uploadedMedia: CampaignMedia[];
  isUploading: boolean;
  handleMediaUpload: (file: File, mediaType: 'image' | 'video' | 'gallery-image') => Promise<void>;
  handleMediaDelete: (mediaId: number) => Promise<void>;
  control: Control<CampaignFormValues>;
  errors: FieldErrors<CampaignFormValues>;
  trigger: UseFormTrigger<CampaignFormValues>;
  hasAttemptedNext: boolean;
  disabled?: boolean;
}

export function Step2Media({
  uploadedMedia,
  isUploading,
  handleMediaUpload,
  handleMediaDelete,
  control,
  errors,
  trigger,
  hasAttemptedNext,
  disabled = false,
}: Step2MediaProps) {
  // Filter media into Cover Image vs Gallery Items
  const coverImage = uploadedMedia.find((m) => m.isCover);
  const galleryItems = uploadedMedia.filter((m) => !m.isCover);

  // Cover Image Dropzone handler
  const onDropCover = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (file) {
        handleMediaUpload(file, 'image');
      }
    },
    [handleMediaUpload],
  );

  const {
    getRootProps: getCoverRootProps,
    getInputProps: getCoverInputProps,
    isDragActive: isCoverDragActive,
  } = useDropzone({
    onDrop: onDropCover,
    accept: { 'image/*': [] },
    maxFiles: 1,
    disabled,
  });

  // Gallery Dropzone handler
  const onDropGallery = useCallback(
    async (acceptedFiles: File[]) => {
      for (const file of acceptedFiles) {
        const isVideo = file.type.startsWith('video/');
        await handleMediaUpload(file, isVideo ? 'video' : 'gallery-image');
      }
    },
    [handleMediaUpload],
  );

  const {
    getRootProps: getGalleryRootProps,
    getInputProps: getGalleryInputProps,
    isDragActive: isGalleryDragActive,
  } = useDropzone({
    onDrop: onDropGallery,
    accept: {
      'image/*': [],
      'video/*': [],
    },
    disabled,
  });

  return (
    <div className="space-y-6">
      {/* Media Card */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-6">
        <h2 className="text-base font-bold text-gray-900 border-b pb-2">Campaign Media</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Cover Image Upload Area */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-gray-500 block">
              Cover Image (Required for submission)
            </span>
            {coverImage ? (
              <div className="relative group rounded-xl border overflow-hidden aspect-video bg-gray-50 shadow-sm border-gray-200">
                <img
                  src={getMediaUrl(coverImage.url)}
                  alt="Campaign Cover"
                  className="w-full h-full object-cover"
                />
                {!disabled && (
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="flex items-center gap-1.5 cursor-pointer"
                      onClick={() => handleMediaDelete(coverImage.id)}
                    >
                      <X className="h-4 w-4" /> Remove Cover Image
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div
                {...getCoverRootProps()}
                className={cn(
                  'flex flex-col items-center justify-center border-2 border-dashed rounded-xl aspect-video p-4 transition-all text-center gap-2',
                  disabled
                    ? 'cursor-not-allowed bg-gray-50 border-gray-200 opacity-60'
                    : 'cursor-pointer hover:bg-gray-50 hover:border-primary/50',
                  isCoverDragActive ? 'border-primary bg-primary/5' : 'border-gray-200',
                )}
              >
                <input {...getCoverInputProps()} />
                {isUploading ? (
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                ) : (
                  <Upload className="h-6 w-6 text-gray-400 group-hover:scale-105 transition-transform" />
                )}
                <span className="text-sm font-medium text-gray-700">
                  {disabled ? 'Cover image upload disabled' : 'Drag & drop cover image here'}
                </span>
                <span className="text-xs text-gray-400">Supports JPG, PNG, WEBP (Max 5MB)</span>
              </div>
            )}
          </div>

          {/* Gallery Upload Area */}
          <div className="space-y-2">
            <span className="text-xs font-semibold text-gray-500 block">
              Campaign Gallery (Optional - Add multiple photos/videos)
            </span>
            <div
              {...getGalleryRootProps()}
              className={cn(
                'flex flex-col items-center justify-center border-2 border-dashed rounded-xl aspect-video p-4 transition-all text-center gap-2',
                disabled
                  ? 'cursor-not-allowed bg-gray-50 border-gray-200 opacity-60'
                  : 'cursor-pointer hover:bg-gray-50 hover:border-primary/50',
                isGalleryDragActive ? 'border-primary bg-primary/5' : 'border-gray-200',
              )}
            >
              <input {...getGalleryInputProps()} />
              {isUploading ? (
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              ) : (
                <Upload className="h-6 w-6 text-gray-400" />
              )}
              <span className="text-sm font-medium text-gray-700">
                {disabled ? 'Gallery upload disabled' : 'Drag & drop photos/videos here'}
              </span>
              <span className="text-xs text-gray-400">Images (Max 5MB), Videos (Max 50MB)</span>
            </div>
          </div>
        </div>

        {/* Gallery Items Grid */}
        {galleryItems.length > 0 && (
          <div className="space-y-3 pt-4 border-t border-gray-100">
            <span className="text-xs font-semibold text-gray-500 block">
              Uploaded Gallery Items ({galleryItems.length})
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {galleryItems.map((item) => (
                <div
                  key={item.id}
                  className="relative group aspect-video rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shadow-sm"
                >
                  {item.mediaType === 'VIDEO' ? (
                    <div className="w-full h-full flex items-center justify-center bg-black relative">
                      <video src={getMediaUrl(item.url)} className="w-full h-full object-contain">
                        <track kind="captions" />
                      </video>
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none">
                        <VideoIcon className="h-8 w-8 text-white opacity-85" />
                      </div>
                    </div>
                  ) : (
                    <img
                      src={getMediaUrl(item.url)}
                      alt="Gallery item"
                      className="w-full h-full object-cover"
                    />
                  )}

                  {/* Hover overlay with delete button */}
                  {!disabled && (
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="h-8 w-8 rounded-full shadow-lg cursor-pointer"
                        onClick={() => handleMediaDelete(item.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}

                  {/* Media type tag */}
                  <span className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-xs text-white text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1 font-medium pointer-events-none">
                    {item.mediaType === 'VIDEO' ? (
                      <>
                        <VideoIcon className="h-3 w-3" /> Video
                      </>
                    ) : (
                      <>
                        <ImageIcon className="h-3 w-3" /> Image
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Campaign Story Card */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
        <div>
          <h2 className="text-base font-bold text-gray-900 border-b pb-2">Campaign Story</h2>
          <p className="text-xs text-gray-500 mt-1">
            Explain why you are raising funds and how the money will be used.
          </p>
        </div>
        <div className="space-y-1">
          <Label htmlFor="description" className="sr-only">
            Story description
          </Label>
          <Controller
            control={control}
            name="description"
            render={({ field }) => (
              // biome-ignore lint/a11y/noStaticElementInteractions: captures bubbled blur events for validation
              <div
                onBlur={() => {
                  field.onBlur();
                  if (hasAttemptedNext) {
                    trigger('description');
                  }
                }}
              >
                <RichTextEditor
                  value={field.value || ''}
                  onChange={field.onChange}
                  placeholder="Describe the cause, the plan, and the impact..."
                  disabled={disabled}
                  error={!!errors.description}
                />
              </div>
            )}
          />
          {errors.description && (
            <p className="text-xs text-red-500">{errors.description.message}</p>
          )}
        </div>
      </div>
    </div>
  );
}
