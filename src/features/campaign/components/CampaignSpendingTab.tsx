import { ImageIcon, Loader2, Pencil, Plus, Trash2, Wallet, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { Dialog } from '@/shared/components/ui/Dialog';
import { Fancybox } from '@/shared/components/ui/Fancybox';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { formatCurrency } from '@/shared/utils/currency';
import { formatDate, formatNumberWithCommas } from '@/shared/utils/format';
import { getMediaUrl } from '@/shared/utils/media';
import {
  useCampaignSpendings,
  useCreateCampaignSpending,
  useDeleteCampaignSpending,
  useRemoveSpendingPhoto,
  useUpdateCampaignSpending,
  useUploadSpendingPhoto,
} from '../hooks/useCampaignSpending';
import type { CampaignStatus } from '../types';
import type { Spending } from '../types/campaignSpending';

interface CampaignSpendingTabProps {
  campaignId: number;
  campaignStatus: CampaignStatus;
  campaignStartDate: string | null;
  isCampaignAdmin: boolean;
}

interface SpendingFormState {
  amount: string;
  description: string;
  spentAt: string;
}

interface PendingPhoto {
  file: File;
  previewUrl: string;
}

const emptyForm: SpendingFormState = { amount: '', description: '', spentAt: '' };

const MAX_SPENDING_AMOUNT = 500_000_000_000;
const MAX_DESCRIPTION_LENGTH = 5000;

/** Position in `formatted` right after the `digitsBeforeCursor`-th digit, used to keep the
 * caret in place when a comma-formatted number reflows around it as the user types. */
const cursorPositionForDigitCount = (formatted: string, digitsBeforeCursor: number): number => {
  let digitCount = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted.charAt(i))) digitCount++;
    if (digitCount === digitsBeforeCursor) return i + 1;
  }
  return formatted.length;
};

export function CampaignSpendingTab({
  campaignId,
  campaignStatus,
  campaignStartDate,
  isCampaignAdmin,
}: CampaignSpendingTabProps) {
  const { data, isLoading } = useCampaignSpendings(campaignId);
  const minSpentAt = campaignStartDate ? campaignStartDate.slice(0, 10) : undefined;
  const maxSpentAt = new Date().toISOString().slice(0, 10);
  const createMutation = useCreateCampaignSpending(campaignId);
  const updateMutation = useUpdateCampaignSpending(campaignId);
  const deleteMutation = useDeleteCampaignSpending(campaignId);
  const uploadPhotoMutation = useUploadSpendingPhoto(campaignId);
  const removePhotoMutation = useRemoveSpendingPhoto(campaignId);

  const canLogSpending = isCampaignAdmin && campaignStatus === 'IN_PROGRESS';
  const canDeleteSpending = isCampaignAdmin && campaignStatus === 'IN_PROGRESS';

  const [editingSpending, setEditingSpending] = useState<Spending | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [form, setForm] = useState<SpendingFormState>(emptyForm);
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([]);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingFileInputRef = useRef<HTMLInputElement>(null);

  const amountInputRef = useRef<HTMLInputElement>(null);
  const pendingAmountCursorDigits = useRef<number | null>(null);

  useEffect(() => {
    const digitsBeforeCursor = pendingAmountCursorDigits.current;
    if (digitsBeforeCursor === null || !amountInputRef.current) return;
    const pos = cursorPositionForDigitCount(
      formatNumberWithCommas(form.amount),
      digitsBeforeCursor,
    );
    amountInputRef.current.setSelectionRange(pos, pos);
    pendingAmountCursorDigits.current = null;
  }, [form.amount]);

  const clearPendingPhotos = () => {
    for (const photo of pendingPhotos) URL.revokeObjectURL(photo.previewUrl);
    setPendingPhotos([]);
  };

  const openCreateForm = () => {
    setEditingSpending(null);
    setForm({ ...emptyForm, spentAt: maxSpentAt });
    clearPendingPhotos();
    setIsFormOpen(true);
  };

  const openEditForm = (spending: Spending) => {
    setEditingSpending(spending);
    setForm({
      amount: String(spending.amount),
      description: spending.description,
      spentAt: spending.spentAt,
    });
    clearPendingPhotos();
    setIsFormOpen(true);
  };

  // Only hides the dialog — editingSpending/form/pendingPhotos are intentionally left as-is
  // rather than reset here. Headless UI keeps the dialog rendered during its closing fade-out,
  // so clearing them synchronously with isFormOpen made the title (and content) flash to the
  // "create" state for a moment before the dialog fully disappeared. The next openCreateForm/
  // openEditForm call already sets fresh state, so there's nothing to reset on close.
  const closeForm = () => {
    setIsFormOpen(false);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const cursor = input.selectionStart ?? input.value.length;
    const rawValue = input.value.replace(/\D/g, '');

    if (rawValue !== '' && Number(rawValue) > MAX_SPENDING_AMOUNT) {
      toast.error(`Amount cannot exceed ${formatCurrency(MAX_SPENDING_AMOUNT)}.`, {
        id: 'spending-amount-max',
      });
      // Reject the keystroke: re-set the unchanged amount so React reverts the DOM value
      // back to what it was (a controlled input only re-syncs the DOM when state changes).
      setForm((prev) => ({ ...prev }));
      return;
    }

    pendingAmountCursorDigits.current = input.value.slice(0, cursor).replace(/\D/g, '').length;
    setForm((prev) => ({ ...prev, amount: rawValue }));
  };

  const addPendingPhotos = (files: FileList) => {
    const newPhotos = Array.from(files).map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setPendingPhotos((prev) => [...prev, ...newPhotos]);
  };

  const removePendingPhoto = (index: number) => {
    setPendingPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!amount || amount <= 0) {
      toast.error('Enter an amount greater than zero.');
      return;
    }
    if (amount > MAX_SPENDING_AMOUNT) {
      toast.error(`Amount cannot exceed ${formatCurrency(MAX_SPENDING_AMOUNT)}.`);
      return;
    }
    if (!form.description.trim()) {
      toast.error('Description is required.');
      return;
    }
    if (form.description.length > MAX_DESCRIPTION_LENGTH) {
      toast.error(`Description cannot exceed ${MAX_DESCRIPTION_LENGTH} characters.`);
      return;
    }
    if (!form.spentAt) {
      toast.error('Spent date is required.');
      return;
    }
    if (form.spentAt > maxSpentAt) {
      toast.error('Spent date cannot be in the future.');
      return;
    }
    if (minSpentAt && form.spentAt < minSpentAt) {
      toast.error('Spent date cannot be before the campaign start date.');
      return;
    }

    try {
      if (editingSpending) {
        await updateMutation.mutateAsync({
          spendingId: editingSpending.id,
          request: { amount, description: form.description.trim(), spentAt: form.spentAt },
        });
        toast.success('Spending updated.');
      } else {
        const created = await createMutation.mutateAsync({
          amount,
          description: form.description.trim(),
          spentAt: form.spentAt,
        });
        for (const pending of pendingPhotos) {
          await uploadPhotoMutation.mutateAsync({
            spendingId: created.id,
            file: pending.file,
          });
        }
        toast.success('Spending logged.');
      }
      closeForm();
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to save the spending entry.'));
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await deleteMutation.mutateAsync(deletingId);
      toast.success('Spending deleted.');
      setDeletingId(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to delete the spending entry.'));
    }
  };

  const handlePhotoUpload = async (spendingId: number, files: FileList) => {
    try {
      for (const file of Array.from(files)) {
        const updated = await uploadPhotoMutation.mutateAsync({ spendingId, file });
        setEditingSpending(updated);
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to upload the photo.'));
    }
  };

  const handlePhotoRemove = async (spendingId: number, mediaId: number) => {
    try {
      const updated = await removePhotoMutation.mutateAsync({ spendingId, mediaId });
      setEditingSpending(updated);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to remove the photo.'));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const items = data?.items ?? [];
  const totalRaised = data?.totalRaised ?? 0;
  const totalSpent = data?.totalSpent ?? 0;
  const remainingFunds = data?.remainingFunds ?? 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-blue-100/80 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Total Raised
          </p>
          <p className="mt-1 text-xl font-bold text-[#102820]">{formatCurrency(totalRaised)}</p>
        </div>
        <div className="rounded-2xl border border-blue-100/80 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Spent</p>
          <p className="mt-1 text-xl font-bold text-[#102820]">{formatCurrency(totalSpent)}</p>
        </div>
        <div className="rounded-2xl border border-blue-100/80 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Remaining Funds
          </p>
          <p
            className={`mt-1 text-xl font-bold ${remainingFunds < 0 ? 'text-red-600' : 'text-[#102820]'}`}
          >
            {formatCurrency(remainingFunds)}
          </p>
        </div>
      </div>

      {canLogSpending && (
        <div className="flex justify-end">
          <Button onClick={openCreateForm} className="flex items-center gap-1.5">
            <Plus className="h-4 w-4" />
            Log Spending
          </Button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-blue-200 bg-white/60 p-10 text-center text-sm text-gray-500">
          No spending has been logged for this campaign yet.
        </div>
      ) : (
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-blue-100/80 bg-white px-4 py-2.5 shadow-[0_4px_12px_rgba(37,99,235,0.03)]"
            >
              <span className="shrink-0 text-sm font-bold text-[#102820]">
                {formatCurrency(item.amount)}
              </span>
              <span
                className="min-w-0 flex-1 truncate text-sm text-gray-700"
                title={item.description}
              >
                {item.description}
              </span>
              {item.isEdited && (
                <span className="shrink-0 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                  Edited
                </span>
              )}
              {item.photos.length > 0 && (
                <Fancybox options={{ Carousel: { infinite: false } }}>
                  <div className="flex shrink-0 items-center -space-x-1.5">
                    {item.photos.map((photo) => (
                      <a
                        key={photo.id}
                        href={getMediaUrl(photo.url)}
                        data-fancybox={`spending-${item.id}`}
                        className="block h-6 w-6 shrink-0 cursor-zoom-in overflow-hidden rounded-full border-2 border-white ring-1 ring-blue-100"
                      >
                        <img
                          src={getMediaUrl(photo.url)}
                          alt="Spending proof"
                          className="h-full w-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </Fancybox>
              )}
              <span className="shrink-0 text-xs text-gray-400">{formatDate(item.spentAt)}</span>
              {isCampaignAdmin && (
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-blue-50 hover:text-primary"
                    aria-label="Edit spending"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {canDeleteSpending && (
                    <button
                      type="button"
                      onClick={() => setDeletingId(item.id)}
                      className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                      aria-label="Delete spending"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog
        isOpen={isFormOpen}
        onClose={closeForm}
        title={editingSpending ? 'Edit Spending' : 'Log Spending'}
        className="max-w-lg"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="spending-amount" className="text-xs font-semibold text-gray-600">
              Amount (VND) <span className="text-red-500">*</span>
            </label>
            <input
              ref={amountInputRef}
              id="spending-amount"
              type="text"
              inputMode="numeric"
              placeholder="e.g. 1,000,000"
              value={formatNumberWithCommas(form.amount)}
              onChange={handleAmountChange}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="spending-description" className="text-xs font-semibold text-gray-600">
                Description <span className="text-red-500">*</span>
              </label>
              <span
                className={`text-[11px] ${form.description.length > MAX_DESCRIPTION_LENGTH ? 'text-red-500' : 'text-gray-400'}`}
              >
                {form.description.length}/{MAX_DESCRIPTION_LENGTH}
              </span>
            </div>
            <textarea
              id="spending-description"
              rows={3}
              maxLength={MAX_DESCRIPTION_LENGTH}
              placeholder="What was this money used for?"
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="spending-date" className="text-xs font-semibold text-gray-600">
              Spent on <span className="text-red-500">*</span>
            </label>
            <input
              id="spending-date"
              type="date"
              min={minSpentAt}
              max={maxSpentAt}
              value={form.spentAt}
              onChange={(e) => setForm((prev) => ({ ...prev, spentAt: e.target.value }))}
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/10"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-gray-600">Supporting photos</span>
            {editingSpending ? (
              <Fancybox options={{ Carousel: { infinite: false } }}>
                <div className="flex flex-wrap gap-2">
                  {editingSpending.photos.map((photo) => (
                    <div key={photo.id} className="group relative h-16 w-16">
                      <a
                        href={getMediaUrl(photo.url)}
                        data-fancybox={`spending-edit-${editingSpending.id}`}
                        className="block h-16 w-16 cursor-zoom-in"
                      >
                        <img
                          src={getMediaUrl(photo.url)}
                          alt="Spending proof"
                          className="h-16 w-16 rounded-lg border border-gray-200 object-cover"
                        />
                      </a>
                      <button
                        type="button"
                        onClick={() => handlePhotoRemove(editingSpending.id, photo.id)}
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white opacity-0 transition-opacity group-hover:opacity-100"
                        aria-label="Remove photo"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadPhotoMutation.isPending}
                    className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-gray-300 text-gray-400 transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                    aria-label="Add photo"
                  >
                    {uploadPhotoMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ImageIcon className="h-5 w-5" />
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const { files } = e.target;
                      if (files && files.length > 0)
                        void handlePhotoUpload(editingSpending.id, files);
                      e.target.value = '';
                    }}
                  />
                </div>
              </Fancybox>
            ) : (
              <Fancybox options={{ Carousel: { infinite: false } }}>
                <div className="flex flex-wrap gap-2">
                  {pendingPhotos.map((photo, index) => (
                    <div key={photo.previewUrl} className="group relative h-16 w-16">
                      <a
                        href={photo.previewUrl}
                        data-fancybox="spending-pending"
                        className="block h-16 w-16 cursor-zoom-in"
                      >
                        <img
                          src={photo.previewUrl}
                          alt="Spending proof preview"
                          className="h-16 w-16 rounded-lg border border-gray-200 object-cover"
                        />
                      </a>
                      <button
                        type="button"
                        onClick={() => removePendingPhoto(index)}
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white opacity-0 transition-opacity group-hover:opacity-100"
                        aria-label="Remove photo"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => pendingFileInputRef.current?.click()}
                    className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-gray-300 text-gray-400 transition-colors hover:border-primary hover:text-primary"
                    aria-label="Add photo"
                  >
                    <ImageIcon className="h-5 w-5" />
                  </button>
                  <input
                    ref={pendingFileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const { files } = e.target;
                      if (files && files.length > 0) addPendingPhotos(files);
                      e.target.value = '';
                    }}
                  />
                </div>
              </Fancybox>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={closeForm}>
              Cancel
            </Button>
            <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Wallet className="h-4 w-4" />
              )}
              {editingSpending ? 'Save Changes' : 'Log Spending'}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        isOpen={deletingId !== null}
        onClose={() => setDeletingId(null)}
        onConfirm={handleDelete}
        title="Delete spending entry"
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        isPending={deleteMutation.isPending}
      >
        This will permanently remove this spending entry. This action cannot be undone.
      </ConfirmDialog>
    </div>
  );
}
