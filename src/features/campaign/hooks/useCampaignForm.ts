import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import * as z from 'zod';

import { useCategories } from '@/features/category/hooks/useCategories';
import { campaignApi } from '../api/campaignApi';
import type { CampaignMedia, CampaignRequest, CampaignResponse } from '../types';
import { useCreateCampaignMutation, useUpdateCampaignMutation } from './useCampaigns';

export const isEmptyHtml = (html?: string | null) => {
  if (!html) return true;
  const text = html.replace(/<[^>]*>/g, '').trim();
  return text.length === 0;
};

export const campaignSchema = z
  .object({
    title: z.string().min(1, 'Title is required').max(255, 'Title is too long'),
    description: z.string().optional().nullable(),
    categories: z.array(z.number()).min(1, 'At least one category is required'),
    acceptsMoney: z.boolean(),
    acceptsGoods: z.boolean(),
    target: z.string().or(z.number()).optional().nullable(),
    startDate: z
      .string()
      .min(1, 'Start date is required')
      .refine(
        (val) => {
          if (!val) return true;
          const today = new Date();
          const year = today.getFullYear();
          const month = String(today.getMonth() + 1).padStart(2, '0');
          const day = String(today.getDate()).padStart(2, '0');
          const todayStr = `${year}-${month}-${day}`;
          return val >= todayStr;
        },
        { message: 'Start date cannot be in the past' },
      ),
    endDate: z.string().min(1, 'End date is required'),
    priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.startDate) < new Date(data.endDate);
      }
      return true;
    },
    {
      message: 'Start date must be before end date',
      path: ['endDate'],
    },
  );

export type CampaignFormValues = z.infer<typeof campaignSchema>;

interface UseCampaignFormProps {
  isOpen: boolean;
  onClose: () => void;
  campaign?: CampaignResponse | null;
  onSuccess?: () => void;
}

export function useCampaignForm({ isOpen, onClose, campaign, onSuccess }: UseCampaignFormProps) {
  const [activeId, setActiveId] = useState<number | null>(null);
  const [submittingType, setSubmittingType] = useState<'DRAFT' | 'PENDING' | null>(null);
  const [uploadedMedia, setUploadedMedia] = useState<CampaignMedia[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [hasAttemptedNext, setHasAttemptedNext] = useState(false);
  const lastOpenedRef = useRef<boolean>(false);
  const lastCampaignIdRef = useRef<number | null | undefined>(undefined);

  const { data: approvedCategories = [] } = useCategories();
  const createCampaignMutation = useCreateCampaignMutation();
  const updateCampaignMutation = useUpdateCampaignMutation();

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    watch,
    setError,
    clearErrors,
    control,
    trigger,
    formState: { errors, isSubmitting, isDirty, dirtyFields },
  } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
    mode: 'onBlur',
    defaultValues: {
      title: '',
      description: '',
      categories: [],
      acceptsMoney: true,
      acceptsGoods: true,
      target: '',
      startDate: '',
      endDate: '',
      priority: 'NORMAL',
    },
  });

  const selectedCategoryIds = watch('categories') || [];

  // Reset form when modal opens / campaign changes
  useEffect(() => {
    if (!isOpen) {
      lastOpenedRef.current = false;
      return;
    }

    const hasOpened = !lastOpenedRef.current;
    const campaignChanged = lastCampaignIdRef.current !== campaign?.id;

    if (hasOpened || campaignChanged) {
      lastOpenedRef.current = true;
      lastCampaignIdRef.current = campaign?.id;

      if (campaign) {
        setActiveId(campaign.id);

        reset({
          title: campaign.title,
          description: campaign.description || '',
          categories: (campaign.categories || []).map((c) => c.id),
          acceptsMoney: campaign.acceptsMoney,
          acceptsGoods: campaign.acceptsGoods,
          target: campaign.target || '',
          startDate: campaign.startDate ? campaign.startDate.slice(0, 10) : '',
          endDate: campaign.endDate ? campaign.endDate.slice(0, 10) : '',
          priority: campaign.priority ?? 'NORMAL',
        });
      } else {
        setActiveId(null);
        reset({
          title: '',
          description: '',
          categories: [],
          acceptsMoney: true,
          acceptsGoods: true,
          target: '',
          startDate: '',
          endDate: '',
          priority: 'NORMAL',
        });
      }
      setSubmittingType(null);
      setHasAttemptedNext(false);
    }
  }, [isOpen, campaign, reset]);

  // Fetch campaign details to get media list when activeId changes
  useEffect(() => {
    if (activeId) {
      campaignApi
        .getCampaignById(activeId)
        .then((detail) => {
          const mediaList = detail.media || detail.medias;
          if (mediaList) {
            const mapped = mediaList.map(
              (m: {
                id: number;
                url?: string;
                mediaUrl?: string;
                mediaType?: string;
                type?: string;
                isCover?: boolean;
                cover?: boolean;
              }) => ({
                id: m.id,
                url: m.url || m.mediaUrl || '',
                mediaType: m.mediaType || m.type || 'IMAGE',
                isCover: typeof m.isCover === 'boolean' ? m.isCover : m.cover || false,
              }),
            );
            setUploadedMedia(mapped);
          } else {
            setUploadedMedia([]);
          }
        })
        .catch((err) => {
          console.error('Failed to fetch campaign details for media:', err);
        });
    } else {
      setUploadedMedia([]);
    }
  }, [activeId]);

  const handleToggleCategory = (id: number) => {
    if (selectedCategoryIds.includes(id)) {
      setValue(
        'categories',
        selectedCategoryIds.filter((cid) => cid !== id),
        { shouldDirty: true },
      );
    } else {
      setValue('categories', [...selectedCategoryIds, id], { shouldDirty: true });
    }
    clearErrors('categories');
  };

  const handleMediaUpload = async (file: File, mediaType: 'image' | 'video' | 'gallery-image') => {
    const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
    const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB

    if (mediaType !== 'video' && file.size > MAX_IMAGE_SIZE) {
      toast.error('Image size must be less than 5MB');
      return;
    }
    if (mediaType === 'video' && file.size > MAX_VIDEO_SIZE) {
      toast.error('Video size must be less than 50MB');
      return;
    }

    setIsUploading(true);
    try {
      let currentCampaignId = activeId;
      const currentValues = getValues();
      const payload: CampaignRequest = {
        title:
          currentValues.title?.trim() ||
          `Draft Campaign - ${new Date().toISOString().slice(0, 10)}`,
        description: currentValues.description || null,
        categories: currentValues.categories || [],
        acceptsMoney: currentValues.acceptsMoney,
        acceptsGoods: currentValues.acceptsGoods,
        target: currentValues.target ? Number(currentValues.target) : null,
        startDate: currentValues.startDate ? `${currentValues.startDate}T00:00:00` : null,
        endDate: currentValues.endDate ? `${currentValues.endDate}T23:59:59` : null,
        priority: currentValues.priority ?? 'NORMAL',
        status: 'DRAFT',
      };

      if (!currentCampaignId) {
        const createdDraft = await createCampaignMutation.mutateAsync(payload);
        currentCampaignId = createdDraft.id;
        setActiveId(createdDraft.id);
        lastCampaignIdRef.current = createdDraft.id;
        toast.info('Draft campaign auto-created to attach media.');
      }

      const isCover = mediaType === 'image';
      const newMedia = await campaignApi.uploadCampaignMedia(currentCampaignId, file, isCover);
      setUploadedMedia((prev) => [...prev, newMedia]);
      toast.success(
        `${isCover ? 'Cover image' : mediaType === 'video' ? 'Video' : 'Gallery image'} uploaded successfully!`,
      );
      onSuccess?.();
    } catch (err: unknown) {
      const error = err as { message?: string };
      toast.error(error.message || 'Failed to upload media');
    } finally {
      setIsUploading(false);
    }
  };

  const handleMediaDelete = async (mediaId: number) => {
    try {
      await campaignApi.deleteCampaignMedia(mediaId);
      setUploadedMedia((prev) => prev.filter((m) => m.id !== mediaId));
      toast.success('Media removed successfully!');
      onSuccess?.();
    } catch (err: unknown) {
      const error = err as { message?: string };
      toast.error(error.message || 'Failed to delete media');
    }
  };

  const handleAutoSaveDraft = async () => {
    const values = getValues();
    const rawTarget =
      typeof values.target === 'string' ? values.target.replace(/\D/g, '') : values.target;
    const parsedTarget =
      rawTarget !== null && rawTarget !== undefined && rawTarget !== ''
        ? Number.parseInt(rawTarget.toString(), 10)
        : null;

    const payload: CampaignRequest = {
      title: values.title?.trim() || `Draft Campaign - ${new Date().toISOString().slice(0, 10)}`,
      description: values.description || null,
      categories: values.categories || [],
      acceptsMoney: values.acceptsMoney,
      acceptsGoods: values.acceptsGoods,
      target: values.acceptsMoney ? parsedTarget : null,
      startDate: values.startDate ? `${values.startDate}T00:00:00` : null,
      endDate: values.endDate ? `${values.endDate}T23:59:59` : null,
      priority: values.priority ?? 'NORMAL',
      status: 'DRAFT',
    };

    try {
      if (activeId) {
        await updateCampaignMutation.mutateAsync({
          id: activeId,
          data: payload,
        });
        toast.success('Draft auto-saved on server');
      } else {
        const created = await createCampaignMutation.mutateAsync(payload);
        setActiveId(created.id);
        lastCampaignIdRef.current = created.id;
        toast.success('Draft saved on server');
      }
      onSuccess?.();
    } catch (err: unknown) {
      console.error('Failed to auto-save draft:', err);
    }
  };

  const handleAction = async (isSubmit: boolean, shouldClose = false) => {
    setSubmittingType(isSubmit ? 'PENDING' : 'DRAFT');
    return handleSubmit(
      async (values) => {
        // Parse Goal Amount from string (stripping formatting commas)
        const rawTarget =
          typeof values.target === 'string' ? values.target.replace(/\D/g, '') : values.target;
        const parsedTarget =
          rawTarget !== null && rawTarget !== undefined && rawTarget !== ''
            ? Number.parseInt(rawTarget.toString(), 10)
            : null;

        // 1. Validate required fields for PENDING submission
        if (isSubmit) {
          let hasErrors = false;
          const hasCoverImage = uploadedMedia.some((m) => m.isCover);
          if (!hasCoverImage) {
            toast.error('At least one cover image is required for submission');
            hasErrors = true;
          }
          if (isEmptyHtml(values.description)) {
            setError('description', { message: 'Description is required for submission' });
            hasErrors = true;
          }
          if (!values.startDate) {
            setError('startDate', { message: 'Start date is required for submission' });
            hasErrors = true;
          }
          if (!values.endDate) {
            setError('endDate', { message: 'End date is required for submission' });
            hasErrors = true;
          }
          if (!values.categories || values.categories.length === 0) {
            setError('categories', { message: 'At least one category is required for submission' });
            hasErrors = true;
          }
          if (!values.acceptsMoney && !values.acceptsGoods) {
            toast.error('Campaign must accept money, goods, or both');
            hasErrors = true;
          }
          if (values.acceptsMoney && parsedTarget === null) {
            setError('target', { message: 'Target amount is required for submission' });
            hasErrors = true;
          } else if (parsedTarget !== null && parsedTarget <= 0) {
            setError('target', { message: 'Target amount must be a positive number' });
            hasErrors = true;
          }
          if (hasErrors) {
            setSubmittingType(null);
            return;
          }
        }

        // 2. Build payload
        const payload: CampaignRequest = {
          title: values.title,
          description: values.description || null,
          categories: values.categories,
          acceptsMoney: values.acceptsMoney,
          acceptsGoods: values.acceptsGoods,
          target: values.acceptsMoney ? parsedTarget : null,
          startDate: values.startDate ? `${values.startDate}T00:00:00` : null,
          endDate: values.endDate ? `${values.endDate}T23:59:59` : null,
          status: isSubmit ? 'PENDING' : 'DRAFT',
          priority: values.priority ?? 'NORMAL',
        };

        // 3. Execute Create/Update Mutation
        try {
          if (activeId) {
            // Edit Mode (PUT)
            const updated = await updateCampaignMutation.mutateAsync({
              id: activeId,
              data: payload,
            });
            if (isSubmit || shouldClose) {
              toast.success(
                isSubmit
                  ? 'Campaign idea submitted successfully!'
                  : 'Draft campaign saved successfully!',
              );
              onSuccess?.();
              onClose();
            } else {
              toast.success('Draft updated successfully!');
              reset({
                title: updated.title,
                description: updated.description || '',
                categories: (updated.categories || []).map((c) => c.id),
                acceptsMoney: updated.acceptsMoney,
                acceptsGoods: updated.acceptsGoods,
                target: updated.target || '',
                startDate: updated.startDate ? updated.startDate.slice(0, 10) : '',
                endDate: updated.endDate ? updated.endDate.slice(0, 10) : '',
                priority: updated.priority ?? 'NORMAL',
              });
              onSuccess?.();
            }
          } else {
            // Create Mode (POST)
            const created = await createCampaignMutation.mutateAsync(payload);
            if (isSubmit || shouldClose) {
              toast.success(
                isSubmit
                  ? 'Campaign idea submitted successfully!'
                  : 'Draft campaign saved successfully!',
              );
              onSuccess?.();
              onClose();
            } else {
              toast.success('Draft saved successfully!');
              setActiveId(created.id); // transition to Edit Mode dynamically
              lastCampaignIdRef.current = created.id;
              onSuccess?.();
            }
          }
        } catch (err: unknown) {
          const error = err as { message?: string };
          toast.error(error.message || 'Failed to save campaign');
        } finally {
          setSubmittingType(null);
        }
      },
      () => {
        setSubmittingType(null);
      },
    )();
  };

  const allCategories = approvedCategories;

  return {
    register,
    control,
    errors,
    isSubmitting,
    isDirty,
    dirtyFields,
    submittingType,
    selectedCategoryIds,
    handleToggleCategory,
    handleAction,
    watch,
    getValues,
    setValue,
    setError,
    trigger,
    reset,
    activeId,
    uploadedMedia,
    isUploading,
    handleMediaUpload,
    handleMediaDelete,
    handleAutoSaveDraft,
    allCategories,
    hasAttemptedNext,
    setHasAttemptedNext,
  };
}
