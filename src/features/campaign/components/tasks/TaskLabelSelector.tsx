import { Check, Pencil, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import type { BoardLabel } from '../../types/campaignTask';
import { getColorblindPattern, TaskLabel } from './TaskLabel';
import { useDismissPicker } from './useDismissPicker';

const TRELLO_COLORS = [
  '#4DA379',
  '#DFAC34',
  '#E08550',
  '#E25C5F',
  '#9F72C6',
  '#5988D6',
  '#86BE54',
  '#E6739A',
  '#55B5CC',
  '#5C6F8E',
];

interface LabelSelectorProps {
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  boardLabels: BoardLabel[];
  isColorblindMode: boolean;
  onUpdateBoardLabel: (label: BoardLabel) => void;
  onDeleteBoardLabel: (id: number) => Promise<void>;
  onCreateBoardLabel: (label: Omit<BoardLabel, 'id'>) => Promise<BoardLabel>;
}

export function LabelSelector({
  selectedIds,
  onChange,
  isOpen: controlledIsOpen,
  onOpenChange,
  boardLabels,
  isColorblindMode,
  onUpdateBoardLabel,
  onDeleteBoardLabel,
  onCreateBoardLabel,
}: LabelSelectorProps) {
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [editingLabel, setEditingLabel] = useState<BoardLabel | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [tempTitle, setTempTitle] = useState('');
  const [tempColor, setTempColor] = useState('');
  const [labelPendingDeletion, setLabelPendingDeletion] = useState<BoardLabel | null>(null);
  const [isDeletingLabel, setIsDeletingLabel] = useState(false);
  const isOpen = controlledIsOpen ?? uncontrolledIsOpen;
  const setIsOpen = onOpenChange ?? setUncontrolledIsOpen;
  const pickerRef = useDismissPicker(isOpen, setIsOpen);

  const startEdit = (label: BoardLabel) => {
    setEditingLabel(label);
    setTempTitle(label.title);
    setTempColor(label.color);
  };

  const startCreate = () => {
    setIsCreating(true);
    setTempTitle('');
    setTempColor(TRELLO_COLORS[0] ?? '#61bd4f');
  };

  const saveEdit = () => {
    if (!editingLabel) return;
    onUpdateBoardLabel({ ...editingLabel, title: tempTitle.trim(), color: tempColor });
    setEditingLabel(null);
  };

  const saveCreate = async () => {
    if (!tempTitle.trim()) {
      toast.error('Label title is required.');
      return;
    }

    try {
      const newLabel = await onCreateBoardLabel({
        title: tempTitle.trim(),
        color: tempColor,
      });
      onChange([...selectedIds, newLabel.id]);
      setIsCreating(false);
    } catch {
      toast.error('Unable to create this label.');
    }
  };

  const confirmDeleteLabel = async () => {
    if (!labelPendingDeletion) return;
    setIsDeletingLabel(true);
    try {
      await onDeleteBoardLabel(labelPendingDeletion.id);
      onChange(selectedIds.filter((id) => id !== labelPendingDeletion.id));
      setEditingLabel(null);
      setLabelPendingDeletion(null);
      toast.success('Label deleted.');
    } catch {
      // The API mutation reports the failure; keep the confirmation dialog open for retry.
    } finally {
      setIsDeletingLabel(false);
    }
  };

  const back = () => {
    setEditingLabel(null);
    setIsCreating(false);
  };

  const filteredLabels = boardLabels.filter((label) =>
    label.title.toLowerCase().includes(search.toLowerCase()),
  );

  const toggleLabel = (labelId: number) => {
    onChange(
      selectedIds.includes(labelId)
        ? selectedIds.filter((id) => id !== labelId)
        : [...selectedIds, labelId],
    );
  };

  return (
    <div ref={pickerRef} className="relative">
      <div className="flex min-h-[38px] min-w-0 flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-2 shadow-2xs transition-all duration-200">
        {selectedIds.map((id) => {
          const label = boardLabels.find((candidate) => candidate.id === id);
          if (!label) return null;
          return <TaskLabel key={id} label={label} isColorblindMode={isColorblindMode} />;
        })}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="h-6 w-6 rounded-[4px] bg-slate-100 hover:bg-slate-200 border border-slate-250/60 flex items-center justify-center text-slate-500 cursor-pointer transition-all duration-150 shadow-2xs active:scale-90"
          title="Select labels"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {isOpen && (
        <div className="absolute right-0 md:left-0 mt-1.5 w-72 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-150 shadow-[0_20px_50px_rgba(0,0,0,0.12)] p-4 z-[100] text-slate-800 animate-in fade-in zoom-in-95 duration-200">
          {!editingLabel && !isCreating && (
            <div className="space-y-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-800">Labels</span>
                <button
                  type="button"
                  aria-label="Close label selector"
                  onClick={() => setIsOpen(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative flex items-center">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search labels..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="w-full text-xs pl-8.5 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-primary/10 focus:border-primary shadow-2xs bg-slate-50/30 focus:bg-white transition-all duration-200"
                />
              </div>

              <div className="max-h-40 space-y-1.5 overflow-y-auto overflow-x-hidden pr-0.5 custom-scrollbar">
                {filteredLabels.map((label) => {
                  const isChecked = selectedIds.includes(label.id);
                  return (
                    <div key={label.id} className="flex min-w-0 items-center gap-1.5">
                      <label className="relative flex min-w-0 flex-1 cursor-pointer select-none items-center gap-2 rounded-lg px-1 py-1 text-left transition-colors duration-150 hover:bg-slate-50">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          aria-label={`${isChecked ? 'Remove' : 'Add'} label ${label.title}`}
                          onChange={() => toggleLabel(label.id)}
                          className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                        />
                        <span
                          aria-hidden="true"
                          className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30 ${
                            isChecked
                              ? 'border-primary bg-primary text-white'
                              : 'border-slate-400 bg-white'
                          }`}
                        >
                          {isChecked && <Check className="h-3 w-3" />}
                        </span>
                        <div
                          style={{ backgroundColor: label.color }}
                          title={label.title}
                          className={`flex min-h-[26px] min-w-0 flex-1 items-center justify-between gap-1 overflow-hidden rounded-[4px] px-2.5 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider shadow-2xs transition-all hover:brightness-95 ${!label.title.trim() ? 'h-3.5' : ''}`}
                        >
                          <span className="flex min-w-0 flex-1 items-center gap-1.5">
                            {isColorblindMode && (
                              <span className="w-3.5 h-3.5 -ml-1 flex items-center justify-center scale-75 shrink-0 opacity-90 select-none">
                                {getColorblindPattern(label.color)}
                              </span>
                            )}
                            <span className="min-w-0 truncate">{label.title}</span>
                          </span>
                          {isChecked && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </div>
                      </label>
                      <button
                        type="button"
                        aria-label={`Edit label ${label.title}`}
                        onClick={() => startEdit(label)}
                        className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 cursor-pointer shrink-0 transition-colors"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={startCreate}
                className="w-full text-xs font-bold py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 transition-colors duration-150 cursor-pointer shadow-2xs"
              >
                Create a new label
              </button>
            </div>
          )}

          {(editingLabel || isCreating) && (
            <div className="space-y-3.5">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <button
                  type="button"
                  onClick={back}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer font-bold flex items-center text-xs"
                >
                  ←
                </button>
                <span className="text-xs font-bold text-slate-800">
                  {isCreating ? 'Create label' : 'Edit label'}
                </span>
                <button
                  type="button"
                  aria-label="Close label selector"
                  onClick={() => setIsOpen(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 flex items-center justify-center">
                <div
                  style={{ backgroundColor: tempColor || '#6b778c' }}
                  className="flex min-h-[34px] w-full min-w-0 items-center justify-center gap-1.5 overflow-hidden rounded-[4px] py-2.5 text-center text-xs font-bold text-white uppercase tracking-wider shadow-sm"
                >
                  {isColorblindMode && (
                    <span className="w-4 h-4 flex items-center justify-center scale-90 opacity-90 select-none">
                      {getColorblindPattern(tempColor || '#6b778c')}
                    </span>
                  )}
                  <span className="min-w-0 truncate">{tempTitle || '\u00A0'}</span>
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="label-title-edit"
                  className="text-[10px] font-bold text-slate-450 block uppercase tracking-wide"
                >
                  Title
                </label>
                <input
                  id="label-title-edit"
                  type="text"
                  placeholder="Enter label title..."
                  value={tempTitle}
                  maxLength={255}
                  onChange={(event) => setTempTitle(event.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-primary/10 focus:border-primary shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-450 block uppercase tracking-wide">
                  Select a color
                </span>
                <div className="grid grid-cols-5 gap-2 p-1.5 bg-slate-50 border border-slate-100 rounded-xl">
                  {TRELLO_COLORS.map((color) => {
                    const isSelected = tempColor === color;
                    return (
                      <button
                        key={color}
                        type="button"
                        aria-label={`Select color ${color}`}
                        style={{ backgroundColor: color }}
                        onClick={() => setTempColor(color)}
                        className="aspect-video w-full rounded-md hover:scale-105 active:scale-95 transition-all duration-150 flex items-center justify-center text-white cursor-pointer shadow-2xs border border-black/5"
                      >
                        {isColorblindMode ? (
                          <span className="w-full h-full flex items-center justify-center scale-[0.65] opacity-90 select-none">
                            {getColorblindPattern(color)}
                          </span>
                        ) : isSelected ? (
                          <Check className="h-3.5 w-3.5 shrink-0" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTempColor('#6b778c')}
                className="w-full text-[10px] font-bold py-2 border border-slate-200 rounded-xl text-slate-500 hover:bg-slate-50 flex items-center justify-center gap-1 transition-colors duration-150 cursor-pointer shadow-2xs"
              >
                <X className="h-3 w-3" /> Remove color
              </button>

              <div className="flex justify-between items-center gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={back}
                  className="text-xs px-3.5 py-1.5 rounded-lg border-slate-200"
                >
                  Cancel
                </Button>
                <div className="flex gap-1.5">
                  {!isCreating && (
                    <button
                      type="button"
                      onClick={() => editingLabel && setLabelPendingDeletion(editingLabel)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-semibold cursor-pointer transition-colors"
                    >
                      Delete
                    </button>
                  )}
                  <Button
                    type="button"
                    onClick={isCreating ? saveCreate : saveEdit}
                    className="text-xs px-4 py-1.5 rounded-lg bg-primary hover:bg-primary/95 text-white cursor-pointer font-bold"
                  >
                    Save
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog
        isOpen={!!labelPendingDeletion}
        onClose={() => !isDeletingLabel && setLabelPendingDeletion(null)}
        title="Delete label"
        className="max-w-sm"
      >
        <div className="space-y-5 pt-1">
          <p className="text-sm leading-relaxed text-slate-600">
            This will remove <strong>{labelPendingDeletion?.title}</strong> from all tasks. This
            action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isDeletingLabel}
              onClick={() => setLabelPendingDeletion(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isDeletingLabel}
              onClick={() => void confirmDeleteLabel()}
              className="bg-rose-600 text-white hover:bg-rose-700"
            >
              {isDeletingLabel ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
