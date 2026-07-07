import { AlertTriangle, ArrowLeft, ArrowRight, Loader2, Lock, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { type NavigateFunction, useBlocker } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/shared/components/ui/Button';
import { ROUTES } from '@/shared/constants/routes';
// Types and Hooks
import { isEmptyHtml, useCampaignForm } from '../../hooks/useCampaignForm';
import type { CampaignResponse } from '../../types';
// Subcomponents
import { FormStepper } from './FormStepper';
import { Step1BasicInfo } from './Step1BasicInfo';
import { Step2Media } from './Step2Media';
import { Step3Donation } from './Step3Donation';
import { Step4Review } from './Step4Review';
import { UnsavedChangesBanner } from './UnsavedChangesBanner';

interface CampaignFormWizardProps {
  campaign?: CampaignResponse | null;
  campaignId: number | null;
  navigate: NavigateFunction;
}

export function CampaignFormWizard({ campaign, campaignId, navigate }: CampaignFormWizardProps) {
  const isEditMode = campaignId !== null;
  const isEditable = campaign ? campaign.isEditable : true;

  const {
    register,
    control,
    errors,
    isSubmitting,
    isDirty,
    dirtyFields,
    submittingType,
    handleToggleCategory,
    handleAction,
    getValues,
    watch,
    setValue,
    setError,
    trigger,
    activeId,
    uploadedMedia,
    isUploading,
    handleMediaUpload,
    handleMediaDelete,
    handleAutoSaveDraft,
    allCategories,
    hasAttemptedNext,
    setHasAttemptedNext,
  } = useCampaignForm({
    isOpen: true,
    onClose: () => navigate(ROUTES.MY_CAMPAIGNS),
    campaign,
  });

  // Wizard state
  const [currentStep, setCurrentStep] = useState(1);
  const [visitedSteps, setVisitedSteps] = useState<Set<number>>(new Set([1]));

  // Sync route replacement when draft gets created dynamically
  useEffect(() => {
    if (activeId && String(activeId) !== String(campaignId)) {
      navigate(ROUTES.EDIT_CAMPAIGN.replace(':id', String(activeId)), { replace: true });
    }
  }, [activeId, campaignId, navigate]);

  // browser beforeunload guard
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty && isEditable) {
        e.preventDefault();
        e.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, isEditable]);

  // SPA route change guard
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && isEditable && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state === 'blocked') {
      const confirm = window.confirm('You have unsaved changes. Are you sure you want to leave?');
      if (confirm) {
        blocker.proceed();
      } else {
        blocker.reset();
      }
    }
  }, [blocker]);

  // Derive dirty state per step
  const dirtySteps: Record<number, boolean> = {
    1: ['title', 'categories', 'startDate', 'endDate', 'priority'].some(
      (field) => dirtyFields[field as keyof typeof dirtyFields],
    ),
    2: !!dirtyFields.description, // Step 2 uses local form description, media is direct to DB
    3: ['acceptsMoney', 'acceptsGoods', 'target'].some(
      (field) => dirtyFields[field as keyof typeof dirtyFields],
    ),
    4: false,
  };

  // Derive completion state per step (for three-state stepper)
  const isStep1Valid = () => {
    const values = getValues();
    const hasBasicFields = !!(
      values.title?.trim() &&
      values.categories &&
      values.categories.length > 0 &&
      values.startDate &&
      values.endDate &&
      values.priority
    );
    if (!hasBasicFields) return false;
    return !(
      errors.title ||
      errors.categories ||
      errors.startDate ||
      errors.endDate ||
      errors.priority
    );
  };

  const isStep2Valid = () => {
    const values = getValues();
    const hasCoverImage = uploadedMedia.some((m) => m.isCover);
    const hasBasicFields = !!(
      hasCoverImage &&
      values.description &&
      !isEmptyHtml(values.description)
    );
    if (!hasBasicFields) return false;
    return !errors.description;
  };

  const isStep3Valid = () => {
    const values = getValues();
    const acceptsMoney = values.acceptsMoney;
    const acceptsGoods = values.acceptsGoods;
    const target = values.target;

    if (!acceptsMoney && !acceptsGoods) return false;
    if (acceptsMoney) {
      if (!target || Number(target) <= 0) return false;
      const method = values.donationMethod || 'PAYOS';
      if ((method === 'MANUAL_QR' || method === 'HYBRID') && !values.qrImageUrl) return false;
    }
    return !errors.target && !errors.qrImageUrl;
  };

  const stepStates: Record<number, 'unvisited' | 'incomplete' | 'complete'> = {
    1: visitedSteps.has(1) ? (isStep1Valid() ? 'complete' : 'incomplete') : 'unvisited',
    2: visitedSteps.has(2) ? (isStep2Valid() ? 'complete' : 'incomplete') : 'unvisited',
    3: visitedSteps.has(3) ? (isStep3Valid() ? 'complete' : 'incomplete') : 'unvisited',
    4: visitedSteps.has(4)
      ? isStep1Valid() && isStep2Valid() && isStep3Valid()
        ? 'complete'
        : 'incomplete'
      : 'unvisited',
  };

  // Navigation Logic
  const handleNext = async () => {
    // 1. Validate step 1 before moving forward
    if (currentStep === 1) {
      const isValid = await trigger(['title', 'categories', 'startDate', 'endDate', 'priority']);
      if (!isValid) {
        setHasAttemptedNext(true);
        toast.error('Please resolve Step 1 errors first.');
        return;
      }
    }

    // 2. Auto-save draft on step transition during creation
    if (!isEditMode) {
      await handleAutoSaveDraft();
    }

    // 3. Move to next step
    const nextStep = currentStep + 1;
    setVisitedSteps((prev) => new Set([...prev, nextStep]));
    setCurrentStep(nextStep);
  };

  const handlePrevious = async () => {
    if (currentStep > 1) {
      // Auto-save draft on step transition during creation
      if (!isEditMode) {
        await handleAutoSaveDraft();
      }
      setCurrentStep(currentStep - 1);
    }
  };

  const handleStepClick = async (step: number) => {
    // Validate only when leaving step 1
    if (currentStep === 1 && step !== 1) {
      const isValid = await trigger(['title', 'categories', 'startDate', 'endDate', 'priority']);
      if (!isValid) {
        setHasAttemptedNext(true);
        toast.error('Please resolve Step 1 errors first.');
        return;
      }
    }

    // Auto-save draft on step transition during creation
    if (!isEditMode) {
      await handleAutoSaveDraft();
    }

    setVisitedSteps((prev) => new Set([...prev, step]));
    setCurrentStep(step);
  };

  // Manual save for edit mode (steps 1-3)
  const handleSaveEdit = async () => {
    await handleAction(false); // saves draft without submitting/closing
  };

  // Manual save as draft on review page (step 4) with redirect
  const handleSaveDraftStep4 = async () => {
    await handleAction(false, true); // saves draft and closes/redirects
  };

  // Final submission handler
  const handleSubmitApproval = async () => {
    const hasCoverImage = uploadedMedia.some((m) => m.isCover);
    if (!hasCoverImage) {
      toast.error(
        'A cover image is required to submit campaign for approval. Please upload one in Step 2.',
      );
      setCurrentStep(2);
      return;
    }

    const isDescriptionEmpty = isEmptyHtml(getValues('description'));
    if (isDescriptionEmpty) {
      setError('description', { message: 'Description is required for submission' });
      toast.error('Description is required. Please add a story description in Step 2.');
      setCurrentStep(2);
      return;
    }

    const step1Valid = await trigger(['title', 'categories', 'startDate', 'endDate', 'priority']);
    if (!step1Valid) {
      toast.error('Please fix the errors in Step 1 before submitting.');
      setCurrentStep(1);
      return;
    }

    const step3Valid = await trigger(['acceptsMoney', 'acceptsGoods', 'target']);
    if (!step3Valid) {
      toast.error('Please fix the errors in Step 3 before submitting.');
      setCurrentStep(3);
      return;
    }

    // Call submit action
    await handleAction(true); // PENDING submit
  };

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

      {/* View-only mode warning banner */}
      {!isEditable && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-sm flex items-start gap-3 shadow-xs">
          <Lock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900">Campaign is view-only</p>
            <p className="text-xs mt-0.5 text-amber-700 leading-relaxed">
              This campaign has been approved or is in progress and cannot be edited.
            </p>
          </div>
        </div>
      )}

      {/* Warning Notification for PENDING edits */}
      {isPending && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-sm flex items-start gap-3 shadow-sm">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-900">Pending review warning</p>
            <p className="text-xs mt-0.5 text-amber-700 leading-relaxed">
              This campaign is currently pending review. Saving your changes will unsubmit it and
              revert it back to draft status.
            </p>
          </div>
        </div>
      )}

      {/* Stepper Indicator */}
      <FormStepper
        currentStep={currentStep}
        onStepClick={handleStepClick}
        stepStates={stepStates}
        dirtySteps={dirtySteps}
      />

      {/* Unsaved Changes Banner (Shows inline Save button for Edit mode) */}
      {isEditMode && isEditable && (
        <UnsavedChangesBanner
          isDirty={isDirty}
          onSave={handleSaveEdit}
          isSaving={isSubmitting && submittingType === 'DRAFT'}
        />
      )}

      {/* Step Components */}
      <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
        {currentStep === 1 && (
          <Step1BasicInfo
            register={register}
            control={control}
            errors={errors}
            watch={watch}
            setValue={setValue}
            allCategories={allCategories}
            handleToggleCategory={handleToggleCategory}
            trigger={trigger}
            hasAttemptedNext={hasAttemptedNext}
            disabled={!isEditable}
          />
        )}

        {currentStep === 2 && (
          <Step2Media
            uploadedMedia={uploadedMedia}
            isUploading={isUploading}
            handleMediaUpload={handleMediaUpload}
            handleMediaDelete={handleMediaDelete}
            control={control}
            errors={errors}
            trigger={trigger}
            hasAttemptedNext={hasAttemptedNext}
            disabled={!isEditable}
          />
        )}

        {currentStep === 3 && (
          <Step3Donation
            register={register}
            control={control}
            errors={errors}
            watch={watch}
            setValue={setValue}
            disabled={!isEditable}
          />
        )}

        {currentStep === 4 && (
          <Step4Review
            watch={watch}
            uploadedMedia={uploadedMedia}
            allCategories={allCategories}
            onJumpToStep={handleStepClick}
            disabled={!isEditable}
          />
        )}

        {/* Navigation / Action Footer */}
        <div className="flex justify-between items-center pt-4 border-t border-gray-100">
          {/* Left Buttons: Cancel / Previous */}
          <div className="flex gap-3">
            {currentStep === 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(ROUTES.MY_CAMPAIGNS)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={handlePrevious}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" /> Previous
              </Button>
            )}
          </div>

          {/* Right Buttons: Next / Save / Submit / Back */}
          <div className="flex gap-3">
            {/* Edit mode: explicit Save button available on steps 1-3 */}
            {isEditMode && isEditable && currentStep < 4 && (
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={handleSaveEdit}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                {isSubmitting && submittingType === 'DRAFT' ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                ) : null}
                {isPending ? 'Unsubmit and save draft' : 'Save draft'}
              </Button>
            )}

            {/* Save as draft on Step 4 (regardless of isEditMode, redirects back) */}
            {isEditable && currentStep === 4 && (
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={handleSaveDraftStep4}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                {isSubmitting && submittingType === 'DRAFT' ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                ) : null}
                Save as draft
              </Button>
            )}

            {/* Next or Submit or Back to Campaigns */}
            {currentStep < 4 ? (
              <Button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            ) : isEditable ? (
              <Button
                type="button"
                disabled={isSubmitting}
                onClick={handleSubmitApproval}
                className="flex items-center gap-1.5 cursor-pointer bg-primary hover:bg-primary/95 text-white"
              >
                {isSubmitting && submittingType === 'PENDING' ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                Submit for approval
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => navigate(ROUTES.MY_CAMPAIGNS)}
                className="flex items-center gap-1.5 cursor-pointer bg-primary hover:bg-primary/95 text-white"
              >
                Back to My Campaigns
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
