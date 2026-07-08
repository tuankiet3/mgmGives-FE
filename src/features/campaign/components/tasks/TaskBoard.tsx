import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { ArrowLeft, Calendar, Check, Filter, Pencil, Plus, Search, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { ROUTES } from '@/shared/constants/routes';
import {
  type BoardLabel,
  initialBoardLabels,
  initialMockTasks,
  mockCampaignUsers,
  type Task,
  type TaskStatus,
  type TaskUser,
} from './mockData';
import { TaskCard } from './TaskCard';
import { TaskColumn } from './TaskColumn';
import { getColorblindPattern, TaskLabel } from './TaskLabel';

// ─── Trello's 10 canonical colours (pastel versions) ──────────────────────────
const TRELLO_COLORS = [
  '#4DA379', // green
  '#DFAC34', // yellow
  '#E08550', // orange
  '#E25C5F', // red
  '#9F72C6', // purple
  '#5988D6', // blue
  '#86BE54', // lime
  '#E6739A', // pink
  '#55B5CC', // sky
  '#5C6F8E', // dark
];

// ─── LabelSelector ────────────────────────────────────────────────────────────

interface LabelSelectorProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  boardLabels: BoardLabel[];
  isColorblindMode: boolean;
  onToggleColorblindMode: () => void;
  onUpdateBoardLabel: (label: BoardLabel) => void;
  onDeleteBoardLabel: (id: string) => void;
  onCreateBoardLabel: (label: BoardLabel) => void;
}

export function LabelSelector({
  selectedIds,
  onChange,
  boardLabels,
  isColorblindMode,
  onToggleColorblindMode,
  onUpdateBoardLabel,
  onDeleteBoardLabel,
  onCreateBoardLabel,
}: LabelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [editingLabel, setEditingLabel] = useState<BoardLabel | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [tempTitle, setTempTitle] = useState('');
  const [tempColor, setTempColor] = useState('');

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

  const saveCreate = () => {
    const newLabel: BoardLabel = {
      id: `label-${Date.now()}`,
      title: tempTitle.trim(),
      color: tempColor,
    };
    onCreateBoardLabel(newLabel);
    onChange([...selectedIds, newLabel.id]);
    setIsCreating(false);
  };

  const deleteLabel = (id: string) => {
    onDeleteBoardLabel(id);
    onChange(selectedIds.filter((sid) => sid !== id));
    setEditingLabel(null);
  };

  const back = () => {
    setEditingLabel(null);
    setIsCreating(false);
  };

  const filteredLabels = boardLabels.filter((l) =>
    l.title.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="relative">
      {/* Selected label chips + add button */}
      <div className="flex flex-wrap items-center gap-1.5 min-h-[38px] p-2 border border-slate-200/80 rounded-xl bg-white shadow-2xs transition-all duration-200">
        {selectedIds.map((id) => {
          const lObj = boardLabels.find((l) => l.id === id);
          if (!lObj) return null;
          return <TaskLabel key={id} label={lObj} isColorblindMode={isColorblindMode} />;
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

      {/* Popover */}
      {isOpen && (
        <div className="absolute right-0 md:left-0 mt-1.5 w-72 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-150 shadow-[0_20px_50px_rgba(0,0,0,0.12)] p-4 z-[100] text-slate-800 animate-in fade-in zoom-in-95 duration-200">
          {/* VIEW: label list */}
          {!editingLabel && !isCreating && (
            <div className="space-y-3">
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-800">Labels</span>
                <button
                  type="button"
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
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full text-xs pl-8.5 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-primary/10 focus:border-primary shadow-2xs bg-slate-50/30 focus:bg-white transition-all duration-200"
                />
              </div>

              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5 custom-scrollbar">
                {filteredLabels.map((l) => {
                  const isChecked = selectedIds.includes(l.id);
                  return (
                    <div key={l.id} className="flex items-center justify-between gap-1.5">
                      <label className="flex-1 flex items-center gap-2 px-1 py-1 rounded-lg hover:bg-slate-50 cursor-pointer select-none transition-colors duration-150">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() =>
                            isChecked
                              ? onChange(selectedIds.filter((id) => id !== l.id))
                              : onChange([...selectedIds, l.id])
                          }
                          className="rounded border-slate-350 text-primary focus:ring-primary h-3.5 w-3.5 cursor-pointer shrink-0"
                        />
                        <div
                          style={{ backgroundColor: l.color }}
                          className={`flex-1 min-h-[26px] flex items-center justify-between px-2.5 py-0.5 rounded-[4px] text-[10px] font-bold text-white uppercase tracking-wider shadow-2xs hover:brightness-95 transition-all ${!l.title.trim() ? 'h-3.5' : ''}`}
                        >
                          <span className="flex items-center gap-1.5">
                            {isColorblindMode && (
                              <span className="w-3.5 h-3.5 -ml-1 flex items-center justify-center scale-75 shrink-0 opacity-90 select-none">
                                {getColorblindPattern(l.color)}
                              </span>
                            )}
                            <span>{l.title}</span>
                          </span>
                          {isChecked && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => startEdit(l)}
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

              {/* Colorblind mode toggle */}
              <button
                type="button"
                onClick={onToggleColorblindMode}
                className={`w-full text-[11px] font-extrabold py-2.5 border rounded-xl transition-all duration-200 cursor-pointer text-center shadow-xs active:scale-[0.98] ${
                  isColorblindMode
                    ? 'bg-amber-500 border-amber-600 text-white hover:bg-amber-600 shadow-md shadow-amber-100'
                    : 'bg-indigo-50/70 border-indigo-200/80 text-indigo-700 hover:bg-indigo-100/70 hover:text-indigo-800 hover:border-indigo-300/80'
                }`}
              >
                {isColorblindMode ? 'Disable colorblind mode' : 'Enable colorblind mode'}
              </button>
            </div>
          )}

          {/* VIEW: edit / create label */}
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
                  onClick={() => setIsOpen(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Preview */}
              <div className="bg-slate-50/50 p-2.5 rounded-xl border border-slate-100 flex items-center justify-center">
                <div
                  style={{ backgroundColor: tempColor || '#6b778c' }}
                  className="w-full text-center py-2.5 rounded-[4px] text-xs font-bold text-white uppercase tracking-wider shadow-sm min-h-[34px] flex items-center justify-center gap-1.5"
                >
                  {isColorblindMode && (
                    <span className="w-4 h-4 flex items-center justify-center scale-90 opacity-90 select-none">
                      {getColorblindPattern(tempColor || '#6b778c')}
                    </span>
                  )}
                  <span>{tempTitle || '\u00A0'}</span>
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
                  onChange={(e) => setTempTitle(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-primary/10 focus:border-primary shadow-2xs"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-450 block uppercase tracking-wide">
                  Select a color
                </span>
                <div className="grid grid-cols-5 gap-2 p-1.5 bg-slate-50 border border-slate-100 rounded-xl">
                  {TRELLO_COLORS.map((c) => {
                    const isSelected = tempColor === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        style={{ backgroundColor: c }}
                        onClick={() => setTempColor(c)}
                        className="aspect-video w-full rounded-md hover:scale-105 active:scale-95 transition-all duration-150 flex items-center justify-center text-white cursor-pointer shadow-2xs border border-black/5"
                      >
                        {isColorblindMode ? (
                          <span className="w-full h-full flex items-center justify-center scale-[0.65] opacity-90 select-none">
                            {getColorblindPattern(c)}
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
                      onClick={() => editingLabel && deleteLabel(editingLabel.id)}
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
    </div>
  );
}

// ─── MemberSelector ───────────────────────────────────────────────────────────

interface MemberSelectorProps {
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  members: TaskUser[];
}

export function MemberSelector({ selectedIds, onChange, members }: MemberSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');

  const addMember = (id: number) => onChange([...selectedIds, id]);
  const removeMember = (id: number) => onChange(selectedIds.filter((mid) => mid !== id));

  const selectedMembers = members.filter((m) => selectedIds.includes(m.id));
  const unselectedMembers = members.filter(
    (m) => !selectedIds.includes(m.id) && m.name.toLowerCase().includes(search.toLowerCase()),
  );

  const Avatar = ({ user, size = 'sm' }: { user: TaskUser; size?: 'sm' | 'md' }) => {
    const cls = size === 'sm' ? 'h-5.5 w-5.5 text-[9px]' : 'h-6 w-6 text-[9px]';
    return user.avatarUrl ? (
      <img
        src={user.avatarUrl}
        alt={user.name}
        className={`${cls} rounded-full object-cover shadow-2xs border border-white`}
      />
    ) : (
      <div
        className={`${cls} rounded-full bg-slate-200 border border-white flex items-center justify-center font-bold text-slate-600`}
      >
        {user.name.charAt(0).toUpperCase()}
      </div>
    );
  };

  return (
    <div className="relative">
      {/* Selected member avatars + add button */}
      <div className="flex flex-wrap items-center gap-1.5 min-h-[38px] p-2 border border-slate-200/80 rounded-xl bg-white shadow-2xs transition-all duration-200">
        {selectedMembers.map((user) => (
          <button
            key={user.id}
            type="button"
            className="relative cursor-pointer group shrink-0 transition-transform duration-150 active:scale-90 rounded-full focus:outline-hidden focus:ring-2 focus:ring-primary/20"
            onClick={() => removeMember(user.id)}
            title={`Remove ${user.name}`}
          >
            <Avatar user={user} size="md" />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 rounded-full flex items-center justify-center transition-opacity duration-150">
              <X className="h-2.5 w-2.5 text-white" />
            </div>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="h-6 w-6 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-250/60 flex items-center justify-center text-slate-500 hover:text-slate-800 transition-all cursor-pointer shadow-2xs active:scale-90"
          title="Select members"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Popover */}
      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-72 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-150 shadow-[0_20px_50px_rgba(0,0,0,0.12)] p-4 z-[100] text-slate-800 animate-in fade-in zoom-in-95 duration-200">
          <div className="space-y-3.5">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800">Members</span>
              <button
                type="button"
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
                placeholder="Search members..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full text-xs pl-8.5 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-primary/10 focus:border-primary shadow-2xs bg-slate-50/30 focus:bg-white transition-all duration-200"
              />
            </div>

            {/* Card members (assigned) */}
            <div className="space-y-1.5">
              <span className="text-[9px] font-extrabold text-slate-450 block uppercase tracking-wide">
                Card members
              </span>
              {selectedMembers.length > 0 ? (
                <div className="space-y-1 max-h-28 overflow-y-auto pr-0.5 custom-scrollbar">
                  {selectedMembers.map((user) => (
                    <div
                      key={user.id}
                      role="option"
                      aria-selected={true}
                      tabIndex={0}
                      onClick={() => removeMember(user.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') removeMember(user.id);
                      }}
                      className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 cursor-pointer select-none transition-colors group/member"
                    >
                      <div className="flex items-center gap-2">
                        <Avatar user={user} />
                        <span className="text-xs font-semibold text-slate-700">{user.name}</span>
                      </div>
                      <X className="h-3.5 w-3.5 text-slate-400 hover:text-rose-500 opacity-60 group-hover/member:opacity-100 shrink-0 transition-opacity" />
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-[10px] text-slate-400 italic block pl-1">
                  No members assigned yet
                </span>
              )}
            </div>

            {/* Board members (unassigned) */}
            <div className="space-y-1.5">
              <span className="text-[9px] font-extrabold text-slate-450 block uppercase tracking-wide">
                Board members
              </span>
              {unselectedMembers.length > 0 ? (
                <div className="space-y-1 max-h-36 overflow-y-auto pr-0.5 custom-scrollbar">
                  {unselectedMembers.map((user) => (
                    <div
                      key={user.id}
                      role="option"
                      aria-selected={false}
                      tabIndex={0}
                      onClick={() => addMember(user.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') addMember(user.id);
                      }}
                      className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-50 cursor-pointer select-none transition-colors"
                    >
                      <Avatar user={user} />
                      <div className="flex flex-col">
                        <span className="text-xs font-semibold text-slate-700">{user.name}</span>
                        <span className="text-[9px] text-slate-400">
                          {user.role === 'ADMIN' ? 'Admin' : 'Volunteer'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-[10px] text-slate-400 italic block pl-1">
                  No other members found
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── TaskBoard (main component) ───────────────────────────────────────────────

interface TaskBoardProps {
  campaignId: number;
  campaignTitle: string;
  isCampaignAdmin: boolean;
  currentUser: TaskUser | null;
}

export function TaskBoard({
  campaignId,
  campaignTitle,
  isCampaignAdmin,
  currentUser,
}: TaskBoardProps) {
  const navigate = useNavigate();

  // ── State ──────────────────────────────────────────────────────────────────
  const [tasks, setTasks] = useState<Task[]>([]);
  const [boardLabels, setBoardLabels] = useState<BoardLabel[]>(initialBoardLabels);
  const [isColorblindMode, setIsColorblindMode] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'my-tasks'>('all');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [createTaskStatus, setCreateTaskStatus] = useState<TaskStatus>('TODO');
  const [activeMenuColumnId, setActiveMenuColumnId] = useState<string | null>(null);

  // Viewing task (read-only detail dialog)
  const [viewingTask, setViewingTask] = useState<Task | null>(null);
  const [lastViewingTask, setLastViewingTask] = useState<Task | null>(null);

  useEffect(() => {
    if (viewingTask) {
      setLastViewingTask(viewingTask);
    }
  }, [viewingTask]);

  // Edit task form
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editSummary, setEditSummary] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editLabelIds, setEditLabelIds] = useState<string[]>([]);
  const [editAssigneeIds, setEditAssigneeIds] = useState<number[]>([]);

  // Create task form
  const [newSummary, setNewSummary] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [selectedLabelIds, setSelectedLabelIds] = useState<string[]>([]);
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<number[]>([]);

  // ── Bootstrap tasks for current campaign ──────────────────────────────────
  useEffect(() => {
    setTasks(initialMockTasks.map((t) => ({ ...t, campaignId })));
  }, [campaignId]);

  // ── DnD sensors ───────────────────────────────────────────────────────────
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 5 } }),
  );

  // ── Label management ──────────────────────────────────────────────────────
  const handleUpdateBoardLabel = (updated: BoardLabel) =>
    setBoardLabels((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));

  const handleDeleteBoardLabel = (labelId: string) => {
    setBoardLabels((prev) => prev.filter((l) => l.id !== labelId));
    setTasks((prev) =>
      prev.map((t) => ({ ...t, labels: t.labels.filter((id) => id !== labelId) })),
    );
  };

  const handleCreateBoardLabel = (newLabel: BoardLabel) =>
    setBoardLabels((prev) => [...prev, newLabel]);

  // ── DnD handlers ──────────────────────────────────────────────────────────
  const handleDragStart = (event: DragStartEvent) => {
    setActiveMenuColumnId(null);
    setActiveId(event.active.id as string);
  };
  const handleDragCancel = () => setActiveId(null);

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const activeTaskId = active.id as string;
    const overId = over.id as string;

    const destination: TaskStatus | null = ['TODO', 'IN_PROGRESS', 'DONE'].includes(overId)
      ? (overId as TaskStatus)
      : (tasks.find((t) => t.id === overId)?.status ?? null);

    if (!destination) return;

    const activeTask = tasks.find((t) => t.id === activeTaskId);
    if (!activeTask || activeTask.status === destination) return;

    const isAssignee = currentUser
      ? activeTask.assignees.some((u) => u.id === currentUser.id)
      : false;
    if (!isCampaignAdmin && !isAssignee) {
      toast.error('You do not have permission to move this task.');
      return;
    }

    setTasks((prev) =>
      prev.map((t) => (t.id === activeTaskId ? { ...t, status: destination } : t)),
    );
  };

  // ── Edit handler ──────────────────────────────────────────────────────────
  const handleEditClick = (task: Task) => {
    setActiveMenuColumnId(null);
    setEditingTask(task);
    setEditSummary(task.summary);
    setEditDescription(task.description);
    setEditDueDate(task.dueDate);
    setEditLabelIds(task.labels);
    setEditAssigneeIds(task.assignees.map((u) => u.id));
  };

  const handleCardClick = (task: Task) => {
    setActiveMenuColumnId(null);
    setViewingTask(task);
  };

  const handleUpdateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    if (!editSummary.trim()) {
      toast.error('Task title cannot be empty.');
      return;
    }

    setTasks((prev) =>
      prev.map((t) =>
        t.id === editingTask.id
          ? {
              ...t,
              summary: editSummary.trim(),
              description: editDescription.trim(),
              dueDate:
                editDueDate || new Date(Date.now() + 86400000 * 7).toISOString().substring(0, 10),
              labels: editLabelIds,
              assignees: mockCampaignUsers.filter((u) => editAssigneeIds.includes(u.id)),
            }
          : t,
      ),
    );
    setEditingTask(null);
  };

  // ── Delete handler ────────────────────────────────────────────────────────
  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (viewingTask?.id === taskId) setViewingTask(null);
  };

  // ── Create handler (with full validation) ─────────────────────────────────
  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newSummary.trim() ||
      !newDescription.trim() ||
      selectedLabelIds.length === 0 ||
      selectedAssigneeIds.length === 0 ||
      !newDueDate
    ) {
      toast.error('Please fill in all required fields.');
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(newDueDate);
    due.setHours(0, 0, 0, 0);
    if (due.getTime() < today.getTime()) {
      toast.error('Due date cannot be in the past.');
      return;
    }

    const newTask: Task = {
      id: `task-${Date.now()}`,
      campaignId,
      summary: newSummary.trim(),
      description: newDescription.trim(),
      dueDate: newDueDate,
      labels: selectedLabelIds,
      status: createTaskStatus,
      assignees: mockCampaignUsers.filter((u) => selectedAssigneeIds.includes(u.id)),
      reporter: currentUser || (mockCampaignUsers[0] as TaskUser),
      createdAt: new Date().toISOString(),
    };

    setTasks((prev) => [newTask, ...prev]);
    setNewSummary('');
    setNewDescription('');
    setNewDueDate('');
    setSelectedLabelIds([]);
    setSelectedAssigneeIds([]);
    setIsCreateDialogOpen(false);
  };

  // ── Column operations ──────────────────────────────────────────────────────
  const handleMoveAllTasks = (sourceId: string, targetId: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.status === sourceId ? { ...t, status: targetId as TaskStatus } : t)),
    );
    toast.success('All cards moved to the target column.');
  };

  const handleSortTasks = (
    columnId: string,
    sortBy: 'date-newest' | 'date-oldest' | 'label',
    priorityLabelId?: string,
  ) => {
    setTasks((prev) => {
      const others = prev.filter((t) => t.status !== columnId);
      const column = [...prev.filter((t) => t.status === columnId)];

      column.sort((a, b) => {
        if (sortBy === 'date-newest') {
          const tA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
          const tB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
          return tA - tB;
        }
        if (sortBy === 'date-oldest') {
          const tA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
          const tB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
          return tB - tA;
        }
        if (sortBy === 'label' && priorityLabelId) {
          const hA = a.labels.includes(priorityLabelId);
          const hB = b.labels.includes(priorityLabelId);
          return hA === hB ? 0 : hA ? -1 : 1;
        }
        return 0;
      });

      return [...column, ...others];
    });

    if (sortBy === 'label' && priorityLabelId) {
      const lbl = boardLabels.find((l) => l.id === priorityLabelId);
      toast.success(`Sorted by priority label: ${lbl?.title ?? 'Untitled'}`);
    } else {
      const labels: Record<string, string> = {
        'date-newest': 'Due date (earliest first)',
        'date-oldest': 'Due date (latest first)',
        label: 'By label',
      };
      toast.success(`Sorted by: ${labels[sortBy]}`);
    }
  };

  // ── Derived data ───────────────────────────────────────────────────────────
  const filtered =
    filterType === 'my-tasks' && currentUser
      ? tasks.filter((t) => t.assignees.some((u) => u.id === currentUser.id))
      : tasks;

  const todoTasks = filtered.filter((t) => t.status === 'TODO');
  const inProgressTasks = filtered.filter((t) => t.status === 'IN_PROGRESS');
  const doneTasks = filtered.filter((t) => t.status === 'DONE');

  const todayStr = new Date().toISOString().substring(0, 10);

  // Helper to compute due-date display for the detail modal
  const dueDateDisplay = (dateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dateStr);
    due.setHours(0, 0, 0, 0);
    const days = Math.ceil((due.getTime() - today.getTime()) / 86400000);
    if (days < 0)
      return { text: `${dateStr} (Overdue)`, color: 'text-rose-600 bg-rose-50 border-rose-100' };
    if (days === 0)
      return { text: `${dateStr} (Today)`, color: 'text-amber-600 bg-amber-50 border-amber-100' };
    if (days <= 3)
      return {
        text: `${dateStr} (${days}d left)`,
        color: 'text-orange-600 bg-orange-50 border-orange-100',
      };
    return { text: dateStr, color: 'text-slate-600 bg-slate-50 border-slate-100' };
  };

  // ── Shared column props ────────────────────────────────────────────────────
  const sharedColumnProps = {
    isCampaignAdmin,
    currentUser,
    boardLabels,
    isColorblindMode,
    onEdit: handleEditClick,
    onDelete: handleDeleteTask,
    onMoveAllTasks: handleMoveAllTasks,
    onSortTasks: handleSortTasks,
    onCardClick: handleCardClick,
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* ── Toolbar ─────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/80 backdrop-blur-md py-4 px-5 rounded-2xl border border-slate-150/50 shadow-[0_8px_30px_rgba(0,0,0,0.02)] animate-in fade-in duration-300">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(ROUTES.CAMPAIGN_DETAIL.replace(':id', String(campaignId)))}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all duration-200 active:scale-95 cursor-pointer"
            title="Back to campaign detail"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          <div>
            <span className="text-[10px] uppercase font-extrabold tracking-wider text-primary">
              Campaign task board
            </span>
            <h2 className="font-extrabold text-slate-800 text-base leading-snug line-clamp-1">
              {campaignTitle}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Filter toggle */}
          <div className="flex bg-slate-100/80 p-0.5 rounded-xl border border-slate-200/50">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${filterType === 'all' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <Filter className="h-3.5 w-3.5" /> All
            </button>
            <button
              type="button"
              disabled={!currentUser}
              onClick={() => setFilterType('my-tasks')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${filterType === 'my-tasks' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <Users className="h-3.5 w-3.5" /> My tasks
            </button>
          </div>

          {/* Create task button */}
          {isCampaignAdmin && (
            <button
              type="button"
              onClick={() => {
                setActiveMenuColumnId(null);
                setIsCreateDialogOpen(true);
              }}
              className="flex items-center gap-1.5 bg-primary hover:bg-primary/95 text-white font-bold py-2 px-3.5 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 active:scale-[0.97] text-xs cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Create Task
            </button>
          )}
        </div>
      </div>

      {/* ── Kanban board ────────────────────────────────────────────── */}
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          <TaskColumn
            {...sharedColumnProps}
            id="TODO"
            title="TO DO"
            tasks={todoTasks}
            isMenuOpen={activeMenuColumnId === 'TODO'}
            onMenuOpenChange={(isOpen) => setActiveMenuColumnId(isOpen ? 'TODO' : null)}
            onAddClick={() => {
              setActiveMenuColumnId(null);
              setCreateTaskStatus('TODO');
              setIsCreateDialogOpen(true);
            }}
            theme={{
              bg: 'bg-blue-500',
              text: 'text-blue-800',
              border: 'border-blue-100',
              badge: 'bg-blue-50 text-blue-700 border border-blue-100',
            }}
          />
          <TaskColumn
            {...sharedColumnProps}
            id="IN_PROGRESS"
            title="IN PROGRESS"
            tasks={inProgressTasks}
            isMenuOpen={activeMenuColumnId === 'IN_PROGRESS'}
            onMenuOpenChange={(isOpen) => setActiveMenuColumnId(isOpen ? 'IN_PROGRESS' : null)}
            onAddClick={() => {
              setActiveMenuColumnId(null);
              setCreateTaskStatus('IN_PROGRESS');
              setIsCreateDialogOpen(true);
            }}
            theme={{
              bg: 'bg-amber-500',
              text: 'text-amber-800',
              border: 'border-amber-100',
              badge: 'bg-amber-50 text-amber-700 border border-amber-100',
            }}
          />
          <TaskColumn
            {...sharedColumnProps}
            id="DONE"
            title="DONE"
            tasks={doneTasks}
            isMenuOpen={activeMenuColumnId === 'DONE'}
            onMenuOpenChange={(isOpen) => setActiveMenuColumnId(isOpen ? 'DONE' : null)}
            onAddClick={() => {
              setActiveMenuColumnId(null);
              setCreateTaskStatus('DONE');
              setIsCreateDialogOpen(true);
            }}
            theme={{
              bg: 'bg-emerald-500',
              text: 'text-emerald-800',
              border: 'border-emerald-100',
              badge: 'bg-emerald-50 text-emerald-700 border border-emerald-100',
            }}
          />
        </div>

        <DragOverlay adjustScale={false}>
          {activeId && (
            <div className="w-[320px] max-w-full rotate-2 scale-[1.02] shadow-[0_16px_36px_rgba(0,0,0,0.1)] rounded-xl cursor-grabbing">
              <TaskCard
                task={tasks.find((t) => t.id === activeId) as Task}
                isCampaignAdmin={isCampaignAdmin}
                currentUser={currentUser}
                boardLabels={boardLabels}
                isColorblindMode={isColorblindMode}
                isOverlay
              />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* ── Create task dialog ──────────────────────────────────────── */}
      <Dialog
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        title="Create New Task"
        className="max-w-2xl md:max-w-3xl !overflow-visible"
      >
        <form onSubmit={handleCreateTask} noValidate className="space-y-6 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            {/* Left — title & description */}
            <div className="md:col-span-2 space-y-5">
              <div className="space-y-1.5">
                <label
                  htmlFor="new-summary"
                  className="text-xs font-extrabold text-slate-450 tracking-wider uppercase block"
                >
                  Task title <span className="text-rose-500">*</span>
                </label>
                <input
                  id="new-summary"
                  type="text"
                  required
                  placeholder="Enter a short task title..."
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  className="w-full text-sm font-semibold px-4 py-3 border border-slate-200/80 rounded-2xl focus:outline-hidden focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all shadow-2xs bg-slate-50/20 focus:bg-white"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="new-description"
                  className="text-xs font-extrabold text-slate-450 tracking-wider uppercase block"
                >
                  Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="new-description"
                  required
                  placeholder="Describe the steps required for this task..."
                  rows={6}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full text-xs px-4 py-3.5 border border-slate-200/80 rounded-2xl focus:outline-hidden focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all resize-none shadow-2xs leading-relaxed text-slate-655 bg-slate-50/20 focus:bg-white"
                />
              </div>
            </div>

            {/* Right — metadata */}
            <div className="space-y-5 bg-slate-50/50 p-5 rounded-2xl border border-slate-150/40">
              <div className="space-y-1.5">
                <span className="text-[10px] font-extrabold text-slate-450 tracking-wider uppercase block">
                  Labels <span className="text-rose-500">*</span>
                </span>
                <LabelSelector
                  selectedIds={selectedLabelIds}
                  onChange={setSelectedLabelIds}
                  boardLabels={boardLabels}
                  isColorblindMode={isColorblindMode}
                  onToggleColorblindMode={() => setIsColorblindMode((v) => !v)}
                  onUpdateBoardLabel={handleUpdateBoardLabel}
                  onDeleteBoardLabel={handleDeleteBoardLabel}
                  onCreateBoardLabel={handleCreateBoardLabel}
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-[10px] font-extrabold text-slate-450 tracking-wider uppercase block">
                  Assignees <span className="text-rose-500">*</span>
                </span>
                <MemberSelector
                  selectedIds={selectedAssigneeIds}
                  onChange={setSelectedAssigneeIds}
                  members={mockCampaignUsers}
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="new-due-date"
                  className="text-[10px] font-extrabold text-slate-450 tracking-wider uppercase block"
                >
                  Due date <span className="text-rose-500">*</span>
                </label>
                <input
                  id="new-due-date"
                  type="date"
                  required
                  min={todayStr}
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full text-xs font-semibold px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white shadow-2xs text-slate-700 cursor-pointer transition-all"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCreateDialogOpen(false)}
              className="text-xs px-5 py-2.5 rounded-xl border-slate-250 font-bold cursor-pointer active:scale-95"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="text-xs px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold cursor-pointer active:scale-95 shadow-md shadow-primary/10"
            >
              Create Task
            </Button>
          </div>
        </form>
      </Dialog>

      {/* ── Edit task dialog ─────────────────────────────────────────── */}
      <Dialog
        isOpen={!!editingTask}
        onClose={() => setEditingTask(null)}
        title="Edit Task"
        className="max-w-2xl md:max-w-3xl !overflow-visible"
      >
        <form onSubmit={handleUpdateTask} noValidate className="space-y-6 pt-2">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            <div className="md:col-span-2 space-y-5">
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-summary"
                  className="text-xs font-extrabold text-slate-450 tracking-wider uppercase block"
                >
                  Task title <span className="text-rose-500">*</span>
                </label>
                <input
                  id="edit-summary"
                  type="text"
                  required
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  className="w-full text-sm font-semibold px-4 py-3 border border-slate-200/80 rounded-2xl focus:outline-hidden focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all shadow-2xs bg-slate-50/20 focus:bg-white"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-description"
                  className="text-xs font-extrabold text-slate-450 tracking-wider uppercase block"
                >
                  Description
                </label>
                <textarea
                  id="edit-description"
                  rows={6}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full text-xs px-4 py-3.5 border border-slate-200/80 rounded-2xl focus:outline-hidden focus:ring-4 focus:ring-primary/10 focus:border-primary transition-all resize-none shadow-2xs leading-relaxed text-slate-655 bg-slate-50/20 focus:bg-white"
                />
              </div>
            </div>
            <div className="space-y-5 bg-slate-50/50 p-5 rounded-2xl border border-slate-150/40">
              <div className="space-y-1.5">
                <span className="text-[10px] font-extrabold text-slate-450 tracking-wider uppercase block">
                  Labels
                </span>
                <LabelSelector
                  selectedIds={editLabelIds}
                  onChange={setEditLabelIds}
                  boardLabels={boardLabels}
                  isColorblindMode={isColorblindMode}
                  onToggleColorblindMode={() => setIsColorblindMode((v) => !v)}
                  onUpdateBoardLabel={handleUpdateBoardLabel}
                  onDeleteBoardLabel={handleDeleteBoardLabel}
                  onCreateBoardLabel={handleCreateBoardLabel}
                />
              </div>
              <div className="space-y-1.5">
                <span className="text-[10px] font-extrabold text-slate-450 tracking-wider uppercase block">
                  Assignees
                </span>
                <MemberSelector
                  selectedIds={editAssigneeIds}
                  onChange={setEditAssigneeIds}
                  members={mockCampaignUsers}
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-due-date"
                  className="text-[10px] font-extrabold text-slate-450 tracking-wider uppercase block"
                >
                  Due date
                </label>
                <input
                  id="edit-due-date"
                  type="date"
                  min={todayStr}
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full text-xs font-semibold px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white shadow-2xs text-slate-700 cursor-pointer transition-all"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingTask(null)}
              className="text-xs px-5 py-2.5 rounded-xl border-slate-250 font-bold cursor-pointer active:scale-95"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="text-xs px-6 py-2.5 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold cursor-pointer active:scale-95 shadow-md shadow-primary/10"
            >
              Save Changes
            </Button>
          </div>
        </form>
      </Dialog>

      {/* ── View-only task detail dialog ─────────────────────────────── */}
      <Dialog
        isOpen={!!viewingTask}
        onClose={() => setViewingTask(null)}
        title="Task Detail"
        className="max-w-2xl md:max-w-3xl !overflow-visible"
      >
        {lastViewingTask && (
          <div className="space-y-6 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              {/* Left — title & description */}
              <div className="md:col-span-2 space-y-6">
                <div className="space-y-1">
                  <span className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase block">
                    Task title
                  </span>
                  <h3 className="text-lg font-bold text-slate-800 leading-snug">
                    {lastViewingTask.summary}
                  </h3>
                </div>
                <div className="space-y-2">
                  <span className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase block">
                    Description
                  </span>
                  <div className="bg-slate-50/50 p-4 border border-slate-100 rounded-2xl text-xs text-slate-655 leading-relaxed min-h-[120px] whitespace-pre-wrap break-words overflow-hidden">
                    {lastViewingTask.description || (
                      <span className="italic text-slate-400">No description provided.</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right — metadata */}
              <div className="space-y-5 bg-slate-50/60 p-5 rounded-2xl border border-slate-150/40">
                {/* Status */}
                <div className="space-y-1.5">
                  <span className="text-[9px] font-extrabold text-slate-450 tracking-wider uppercase block">
                    Status
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      lastViewingTask.status === 'TODO'
                        ? 'bg-blue-50 text-blue-700 border border-blue-100'
                        : lastViewingTask.status === 'IN_PROGRESS'
                          ? 'bg-amber-50 text-amber-700 border border-amber-100'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    }`}
                  >
                    {lastViewingTask.status === 'TODO'
                      ? 'To Do'
                      : lastViewingTask.status === 'IN_PROGRESS'
                        ? 'In Progress'
                        : 'Done'}
                  </span>
                </div>

                {/* Labels */}
                <div className="space-y-1.5">
                  <span className="text-[9px] font-extrabold text-slate-450 tracking-wider uppercase block">
                    Labels
                  </span>
                  {lastViewingTask.labels.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {lastViewingTask.labels.map((labelId) => {
                        const lbl = boardLabels.find((l) => l.id === labelId);
                        if (!lbl) return null;
                        return (
                          <TaskLabel
                            key={labelId}
                            label={lbl}
                            isColorblindMode={isColorblindMode}
                          />
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">No labels</span>
                  )}
                </div>

                {/* Due date */}
                <div className="space-y-1.5">
                  <span className="text-[9px] font-extrabold text-slate-450 tracking-wider uppercase block">
                    Due date
                  </span>
                  {(() => {
                    const d = dueDateDisplay(lastViewingTask.dueDate);
                    return (
                      <div
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${d.color}`}
                      >
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>{d.text}</span>
                      </div>
                    );
                  })()}
                </div>

                {/* Assignees */}
                <div className="space-y-2">
                  <span className="text-[9px] font-extrabold text-slate-450 tracking-wider uppercase block">
                    Assignees
                  </span>
                  {lastViewingTask.assignees.length > 0 ? (
                    <div className="flex flex-col gap-2">
                      {lastViewingTask.assignees.map((user) => (
                        <div key={user.id} className="flex items-center gap-2">
                          {user.avatarUrl ? (
                            <img
                              src={user.avatarUrl}
                              alt={user.name}
                              className="h-6.5 w-6.5 rounded-full object-cover shadow-2xs border border-white"
                            />
                          ) : (
                            <div className="h-6.5 w-6.5 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-slate-700 leading-none">
                              {user.name}
                            </span>
                            <span className="text-[8px] text-slate-400 font-medium tracking-wide uppercase mt-0.5">
                              {user.role}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic">Unassigned</span>
                  )}
                </div>

                {/* Reporter */}
                <div className="space-y-1.5 pt-3.5 border-t border-slate-150/40">
                  <span className="text-[9px] font-extrabold text-slate-450 tracking-wider uppercase block">
                    Reporter
                  </span>
                  <div className="flex items-center gap-2">
                    {lastViewingTask.reporter.avatarUrl ? (
                      <img
                        src={lastViewingTask.reporter.avatarUrl}
                        alt={lastViewingTask.reporter.name}
                        className="h-6.5 w-6.5 rounded-full object-cover shadow-2xs"
                      />
                    ) : (
                      <div className="h-6.5 w-6.5 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-600">
                        {lastViewingTask.reporter.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-700 leading-none">
                        {lastViewingTask.reporter.name}
                      </span>
                      <span className="text-[8px] text-slate-400 font-medium uppercase mt-0.5">
                        Reporter
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer actions */}
            <div className="flex justify-end items-center gap-2.5 pt-4 border-t border-slate-150/60">
              <Button
                type="button"
                variant="outline"
                onClick={() => setViewingTask(null)}
                className="text-xs px-5 py-2.5 rounded-xl border-slate-250 font-bold cursor-pointer active:scale-95"
              >
                Close
              </Button>
              {isCampaignAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setViewingTask(null);
                    handleEditClick(lastViewingTask);
                  }}
                  className="text-xs px-5 py-2.5 rounded-xl bg-primary hover:bg-primary/95 text-white font-bold cursor-pointer transition-all active:scale-95 shadow-md shadow-primary/10 flex items-center gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" /> Edit Task
                </button>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
