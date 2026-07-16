export type LeftActionType = 'cancel' | 'previous';
export type SecondaryActionType = 'save_draft' | 'save_draft_step4';
export type TertiaryActionType = 'save_changes';
export type PrimaryActionType = 'next' | 'submit' | 'back_to_campaigns';

export interface FooterActionState<T> {
  type: T;
  label: string;
  isVisible: boolean;
  disabled: boolean;
  isLoading: boolean;
}

export interface FooterState {
  left: FooterActionState<LeftActionType>;
  tertiary?: FooterActionState<TertiaryActionType>;
  secondary?: FooterActionState<SecondaryActionType>;
  primary: FooterActionState<PrimaryActionType>;
}

interface GetFooterStateParams {
  isEditMode: boolean;
  isEditable: boolean;
  currentStep: number;
  isDirty: boolean;
  isPending: boolean;
  isSubmitting: boolean;
  submittingType: 'DRAFT' | 'PENDING' | null;
}

export function getFooterState({
  isEditMode,
  isEditable,
  currentStep,
  isDirty,
  isPending,
  isSubmitting,
  submittingType,
}: GetFooterStateParams): FooterState {
  // 1. Left Action
  const left: FooterActionState<LeftActionType> =
    currentStep === 1
      ? {
          type: 'cancel',
          label: isEditMode ? 'Back to My Campaigns' : 'Cancel',
          isVisible: true,
          disabled: false,
          isLoading: false,
        }
      : {
          type: 'previous',
          label: 'Previous',
          isVisible: true,
          disabled: false,
          isLoading: false,
        };

  // 2. Tertiary Action: "Save changes" for PENDING campaigns (steps 1-3)
  let tertiary: FooterActionState<TertiaryActionType> | undefined;
  if (isEditMode && isEditable && isPending && currentStep < 4) {
    tertiary = {
      type: 'save_changes',
      label: 'Save changes',
      isVisible: true,
      disabled: isSubmitting,
      isLoading: isSubmitting && submittingType === 'DRAFT',
    };
  }

  // 3. Secondary Action (Optional)
  let secondary: FooterActionState<SecondaryActionType> | undefined;

  if (isEditMode && isEditable && currentStep < 4) {
    secondary = {
      type: 'save_draft',
      label: isPending ? 'Unsubmit and save draft' : 'Save changes',
      isVisible: isPending ? isDirty : true,
      disabled: isSubmitting,
      isLoading: isSubmitting && submittingType === 'DRAFT',
    };
  } else if (isEditable && currentStep === 4) {
    let label = 'Save as draft';
    if (isEditMode) {
      label = isPending ? 'Unsubmit & save changes' : 'Save changes';
    }
    secondary = {
      type: 'save_draft_step4',
      label,
      isVisible: true,
      disabled: isSubmitting,
      isLoading: isSubmitting && submittingType === 'DRAFT',
    };
  }

  // 4. Primary Action
  let primary: FooterActionState<PrimaryActionType>;

  if (currentStep < 4) {
    primary = {
      type: 'next',
      label: 'Next',
      isVisible: true,
      disabled: false,
      isLoading: false,
    };
  } else if (isEditable) {
    primary = {
      type: 'submit',
      label: isEditMode ? 'Submit changes for approval' : 'Submit for approval',
      isVisible: true,
      disabled: isSubmitting,
      isLoading: isSubmitting && submittingType === 'PENDING',
    };
  } else {
    primary = {
      type: 'back_to_campaigns',
      label: 'Back to My Campaigns',
      isVisible: true,
      disabled: false,
      isLoading: false,
    };
  }

  return {
    left,
    tertiary,
    secondary,
    primary,
  };
}
