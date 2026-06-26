import { Calendar, Check, ChevronDown, Loader2, Plus, Search, Upload, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Controller } from 'react-hook-form';
import { Button } from '@/shared/components/ui/Button';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { Dialog } from '@/shared/components/ui/Dialog';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/Select';
import { cn } from '@/shared/utils/cn';
import { formatNumberWithCommas } from '@/shared/utils/format';
import { useCampaignForm } from '../hooks/useCampaignForm';
import type { CampaignResponse } from '../types';

interface CampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  campaign?: CampaignResponse | null;
  onSuccess?: () => void;
}

export function CampaignModal({ isOpen, onClose, campaign, onSuccess }: CampaignModalProps) {
  const {
    register,
    control,
    errors,
    isSubmitting,
    categorySearch,
    setCategorySearch,
    isCategoryDropdownOpen,
    setIsCategoryDropdownOpen,
    submittingType,
    selectedCategories,
    selectedCategoryIds,
    filteredCategories,
    handleToggleCategory,
    handleSuggestCategory,
    suggestCategoryMutation,
    handleAction,
    dropdownRef,
    watch,
    activeId,
  } = useCampaignForm({ isOpen, onClose, campaign, onSuccess });

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCategoryDropdownOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isCategoryDropdownOpen]);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={activeId ? 'Edit campaign' : 'Create a new campaign'}
      className="max-w-xl"
    >
      <form
        onSubmit={(e) => e.preventDefault()}
        className="space-y-4 mt-2 max-h-[80vh] overflow-y-auto pr-1"
      >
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

        {/* Categories Search & MultiSelect */}
        <div className="space-y-1">
          <Label htmlFor="categories-select">Category</Label>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: this container handles blur and keyboard Escape to close dropdown */}
          <div
            className="relative"
            ref={dropdownRef}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setIsCategoryDropdownOpen(false);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setIsCategoryDropdownOpen(false);
              }
            }}
          >
            {/* biome-ignore lint/a11y/useSemanticElements: Multi-select container must be a div to avoid nesting button elements */}
            <div
              id="categories-select"
              role="button"
              tabIndex={0}
              onClick={() => setIsCategoryDropdownOpen((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsCategoryDropdownOpen((prev) => !prev);
                }
              }}
              className="min-h-11 w-full rounded-lg border border-gray-200 bg-white p-2 text-sm flex items-center justify-between cursor-pointer focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-colors"
            >
              <div className="flex flex-wrap gap-1.5 items-center flex-1">
                {selectedCategories.length === 0 ? (
                  <span className="text-gray-400 pl-1">Select category</span>
                ) : (
                  selectedCategories.map((c) => (
                    <span
                      key={c.id}
                      className="inline-flex items-center gap-1 bg-blue-50 text-blue-600 text-xs font-semibold px-2 py-1 rounded-md"
                    >
                      {c.name}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleCategory(c.id);
                        }}
                        className="hover:text-blue-800 focus:outline-none"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
              <ChevronDown className="h-4 w-4 text-gray-400 shrink-0 ml-2" />
            </div>
            {errors.categories && (
              <p className="text-xs text-red-500">{errors.categories.message}</p>
            )}

            {/* Creatable Search Dropdown Popup */}
            {isCategoryDropdownOpen && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-50 p-2 space-y-2">
                <div className="flex items-center border border-gray-100 bg-gray-50 rounded-lg px-2 py-1">
                  <Search className="h-4 w-4 text-gray-400 mr-2" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Search categories..."
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    className="w-full bg-transparent border-0 text-sm focus:outline-none focus:ring-0 p-1 text-gray-900"
                  />
                </div>

                <div className="max-h-40 overflow-y-auto space-y-0.5">
                  {filteredCategories.map((c) => {
                    const isChecked = selectedCategoryIds.includes(c.id);
                    return (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => handleToggleCategory(c.id)}
                        className="w-full flex items-center justify-between text-left text-sm text-gray-700 hover:bg-gray-50 px-2 py-2 rounded-lg transition-colors cursor-pointer"
                      >
                        {c.name}
                        {isChecked && <Check className="h-4 w-4 text-blue-600" />}
                      </button>
                    );
                  })}

                  {filteredCategories.length === 0 && categorySearch.trim().length >= 2 && (
                    <button
                      type="button"
                      onClick={handleSuggestCategory}
                      disabled={suggestCategoryMutation.isPending}
                      className="w-full flex items-center gap-2 text-left text-sm text-blue-600 hover:bg-blue-50 px-2 py-2.5 rounded-lg transition-colors cursor-pointer font-semibold"
                    >
                      {suggestCategoryMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      Suggest "{categorySearch.trim()}" as a new category
                    </button>
                  )}

                  {filteredCategories.length === 0 && !categorySearch.trim() && (
                    <p className="text-xs text-gray-400 text-center py-2">No categories found.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Goal Amount & Priority side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Goal amount (VND) */}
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

          {/* Priority */}
          <div className="space-y-1">
            <Label htmlFor="priority">Priority</Label>
            <Controller
              control={control}
              name="priority"
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value} modal={false}>
                  <SelectTrigger
                    id="priority"
                    className="h-11 w-full bg-white border border-gray-200 rounded-lg"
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

        {/* Start date & End date side by side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label htmlFor="startDate">Start date</Label>
            <Input
              id="startDate"
              type="date"
              {...register('startDate')}
              className={errors.startDate ? 'border-red-500' : ''}
              error={!!errors.startDate}
              endAdornment={<Calendar className="h-4 w-4 text-gray-400 pointer-events-none" />}
            />
            {errors.startDate && <p className="text-xs text-red-500">{errors.startDate.message}</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="endDate">End date</Label>
            <Input
              id="endDate"
              type="date"
              {...register('endDate')}
              className={errors.endDate ? 'border-red-500' : ''}
              error={!!errors.endDate}
              endAdornment={<Calendar className="h-4 w-4 text-gray-400 pointer-events-none" />}
            />
            {errors.endDate && <p className="text-xs text-red-500">{errors.endDate.message}</p>}
          </div>
        </div>

        {/* Description Plain Text Textarea */}
        <div className="space-y-1">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description"
            {...register('description')}
            rows={4}
            placeholder="Describe the cause, the plan, and the impact..."
            className={cn(
              'flex w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none',
              errors.description
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                : 'border-gray-200 focus:border-primary focus:ring-primary/20',
            )}
          />
          {errors.description && (
            <p className="text-xs text-red-500">{errors.description.message}</p>
          )}
        </div>

        {/* Accepts Money / Accepts Goods */}
        <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-xl p-4">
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

        {/* Footer Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => handleAction(false)}
          >
            {isSubmitting && submittingType === 'DRAFT' ? (
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
            ) : null}
            Save draft
          </Button>
          <Button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleAction(true)}
            className="flex items-center gap-1.5"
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
    </Dialog>
  );
}
