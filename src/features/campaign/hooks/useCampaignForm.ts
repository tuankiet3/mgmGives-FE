import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import * as z from 'zod';

import { useCategories } from '@/features/category/hooks/useCategories';
import { useSuggestCategoryMutation } from '@/features/category/hooks/useSuggestCategoryMutation';
import type { Category } from '@/features/category/types';
import { campaignApi } from '../api/campaignApi';
import type { CampaignMedia, CampaignRequest, CampaignResponse } from '../types';
import { useCreateCampaignMutation, useUpdateCampaignMutation } from './useCampaigns';

export const campaignSchema = z
  .object({
    title: z.string().min(1, 'Title is required').max(255, 'Title is too long'),
    description: z.string().optional().nullable(),
    categories: z.array(z.number()),
    acceptsMoney: z.boolean(),
    acceptsGoods: z.boolean(),
    target: z.string().or(z.number()).optional().nullable(),
    startDate: z
      .string()
      .optional()
      .nullable()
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
    endDate: z.string().optional().nullable(),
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
  const [suggestedCategories, setSuggestedCategories] = useState<Category[]>([]);
  const [uploadedMedia, setUploadedMedia] = useState<CampaignMedia[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const lastOpenedRef = useRef<boolean>(false);
  const lastCampaignIdRef = useRef<number | null | undefined>(undefined);

  const { data: approvedCategories = [] } = useCategories();
  const suggestCategoryMutation = useSuggestCategoryMutation();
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
    formState: { errors, isSubmitting, isDirty },
  } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema),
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

        // Find categories on the campaign that are not in the approved list (e.g. suggested/pending categories)
        const extraCats = (campaign.categories || []).filter(
          (cc) => !approvedCategories.some((ac) => ac.id === cc.id),
        );
        setSuggestedCategories((prev) => {
          const newCats = extraCats.map((c) => ({ ...c, description: c.description || null }));
          const combined = [...prev, ...newCats];
          return combined.filter((c, idx, self) => self.findIndex((x) => x.id === c.id) === idx);
        });

        reset({
          title: campaign.title,
          description: campaign.description || '',
          categories: (campaign.categories || []).map((c) => c.id),
          acceptsMoney: campaign.acceptsMoney,
          acceptsGoods: campaign.acceptsGoods,
          target: campaign.target || '',
          startDate: campaign.startDate ? campaign.startDate.slice(0, 10) : '',
          endDate: campaign.endDate ? campaign.endDate.slice(0, 10) : '',
          priority: campaign.priority,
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
    }
  }, [isOpen, campaign, approvedCategories, reset]);

  // Fetch campaign details to get media list when activeId changes
  useEffect(() => {
    if (activeId) {
      campaignApi
        .getCampaignById(activeId)
        .then((detail) => {
          const mediaList = detail.media || detail.medias;
          if (mediaList) {
            const mapped = mediaList.map((m: any) => ({
              id: m.id,
              url: m.url || m.mediaUrl || '',
              mediaType: m.mediaType || m.type || 'IMAGE',
              isCover: typeof m.isCover === 'boolean' ? m.isCover : m.cover || false,
            }));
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

  // Click-outside handler removed because it is managed inside the Combobox component now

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

  const handleSuggestCategory = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;

    // Check case-insensitive duplicate in current options
    const allCats = [...approvedCategories, ...suggestedCategories].filter(
      (c, idx, self) => self.findIndex((x) => x.id === c.id) === idx,
    );
    const exists = allCats.some((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      toast.error('Category already exists in list');
      return;
    }

    suggestCategoryMutation.mutate(
      { name: trimmed },
      {
        onSuccess: (newCat) => {
          toast.success(`Category "${newCat.name}" suggested successfully!`);
          setSuggestedCategories((prev) => [...prev, newCat]);
          setValue('categories', [...selectedCategoryIds, newCat.id], { shouldDirty: true });
          clearErrors('categories');
        },
        onError: (err) => {
          toast.error(err.message || 'Failed to suggest category');
        },
      },
    );
  };

  const handleMediaUpload = async (file: File, mediaType: 'image' | 'video') => {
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
        priority: currentValues.priority || 'NORMAL',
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
      toast.success(`${mediaType === 'image' ? 'Cover image' : 'Video'} uploaded successfully!`);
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

  const handleAction = async (isSubmit: boolean) => {
    setSubmittingType(isSubmit ? 'PENDING' : 'DRAFT');
    handleSubmit(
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
          if (!values.description?.trim()) {
            setError('description', { message: 'Description is required for submission' });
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
          priority: values.priority,
        };

        // 3. Execute Create/Update Mutation
        try {
          if (activeId) {
            // Edit Mode (PUT)
            const updated = await updateCampaignMutation.mutateAsync({
              id: activeId,
              data: payload,
            });
            if (isSubmit) {
              toast.success('Campaign idea submitted successfully!');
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
                priority: updated.priority,
              });
              onSuccess?.();
            }
          } else {
            // Create Mode (POST)
            const created = await createCampaignMutation.mutateAsync(payload);
            if (isSubmit) {
              toast.success('Campaign idea submitted successfully!');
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

  const allCategories = [...approvedCategories, ...suggestedCategories].filter(
    (c, idx, self) => self.findIndex((x) => x.id === c.id) === idx,
  );

  return {
    register,
    control,
    errors,
    isSubmitting,
    isDirty,
    submittingType,
    selectedCategoryIds,
    handleToggleCategory,
    handleSuggestCategory,
    suggestCategoryMutation,
    handleAction,
    watch,
    setValue,
    activeId,
    uploadedMedia,
    isUploading,
    handleMediaUpload,
    handleMediaDelete,
    allCategories,
  };
}
