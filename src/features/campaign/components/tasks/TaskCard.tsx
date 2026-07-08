import { useDraggable } from '@dnd-kit/core';
import { Calendar, Lock, Pencil, Trash2, User } from 'lucide-react';
import { useState } from 'react';
import { AssigneeAvatarGroup } from './AssigneeAvatarGroup';
import type { BoardLabel, Task, TaskUser } from './mockData';
import { TaskLabel } from './TaskLabel';

interface TaskCardProps {
  task: Task;
  isCampaignAdmin: boolean;
  currentUser: TaskUser | null;
  boardLabels: BoardLabel[];
  isColorblindMode?: boolean;
  /** When true the card renders as a static DragOverlay clone (no drag hooks). */
  isOverlay?: boolean;
  onEdit?: (task: Task) => void;
  onDelete?: (taskId: string) => void;
  onClick?: () => void;
}

// ─── Due-date badge helper ─────────────────────────────────────────────────────

function getDueDateStatus(dateStr: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dateStr);
  due.setHours(0, 0, 0, 0);

  const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { text: 'Overdue', bg: 'bg-rose-50 text-rose-600 border-rose-100' };
  if (diffDays === 0) return { text: 'Today', bg: 'bg-amber-50 text-amber-600 border-amber-100' };
  if (diffDays <= 3)
    return { text: `${diffDays}d left`, bg: 'bg-orange-50 text-orange-600 border-orange-100' };
  return { text: dateStr, bg: 'bg-slate-50 text-slate-500 border-slate-100' };
}

// ─── Inline delete-confirmation dialog ────────────────────────────────────────

interface DeleteConfirmProps {
  taskTitle: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function DeleteConfirmDialog({ taskTitle, onConfirm, onCancel }: DeleteConfirmProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Delete confirmation"
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/30 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onCancel();
      }}
    >
      <div className="bg-white rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.15)] border border-slate-100 p-6 max-w-sm w-full space-y-4 animate-in zoom-in-95 duration-200">
        <div className="space-y-1.5">
          <h3 className="text-sm font-bold text-slate-800">Delete Task</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-slate-700">"{taskTitle}"</span>? This action cannot
            be undone.
          </p>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="text-xs px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold cursor-pointer transition-all active:scale-95"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="text-xs px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer transition-all active:scale-95 shadow-md shadow-rose-200"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export function TaskCard({
  task,
  isCampaignAdmin,
  currentUser,
  boardLabels,
  isColorblindMode = false,
  isOverlay = false,
  onEdit,
  onDelete,
  onClick,
}: TaskCardProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Only campaign admins or task assignees may drag cards
  const isAssignee = currentUser ? task.assignees.some((u) => u.id === currentUser.id) : false;
  const canDrag = isCampaignAdmin || isAssignee;

  // Always call useDraggable unconditionally (Rules of Hooks)
  // When rendering as a DragOverlay clone, the hook result is ignored in favour of the static fallback below
  const draggable = useDraggable({ id: task.id, disabled: !canDrag || isOverlay });

  // Use the real draggable bindings for normal cards; use a static no-op for overlay clones
  const { attributes, listeners, setNodeRef, isDragging } = isOverlay
    ? {
        attributes: {} as ReturnType<typeof useDraggable>['attributes'],
        listeners: undefined,
        setNodeRef: (_el: HTMLElement | null) => {},
        isDragging: false,
      }
    : draggable;

  const style: React.CSSProperties = {
    opacity: isDragging ? 0.35 : 1,
    zIndex: isDragging ? 1000 : 'auto',
  };

  const dateStatus = getDueDateStatus(task.dueDate);

  const cardClassName = isOverlay
    ? 'bg-white rounded-2xl p-4 border border-slate-200 shadow-[0_16px_36px_rgba(0,0,0,0.08)] cursor-grabbing'
    : [
        'group bg-white rounded-2xl p-4 border border-slate-100',
        'shadow-[0_1px_3px_rgba(0,0,0,0.03),0_4px_12px_rgba(0,0,0,0.015)]',
        'transition-all duration-300',
        'hover:shadow-[0_10px_28px_rgba(149,157,165,0.08)] hover:border-slate-200/90',
        canDrag ? 'cursor-grab' : 'cursor-default',
        isDragging ? 'cursor-grabbing opacity-25' : '',
      ].join(' ');

  return (
    <>
      {/* Delete confirmation dialog (portal-style, rendered above everything) */}
      {showDeleteConfirm && (
        <DeleteConfirmDialog
          taskTitle={task.summary}
          onConfirm={() => {
            setShowDeleteConfirm(false);
            onDelete?.(task.id);
          }}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}

      <article
        ref={setNodeRef}
        style={style}
        {...(!isOverlay && canDrag ? listeners : {})}
        {...(!isOverlay && canDrag ? attributes : {})}
        onClick={(e) => {
          // Do not trigger card click when an action button was pressed
          if ((e.target as HTMLElement).closest('button')) return;
          onClick?.();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            onClick?.();
          }
        }}
        className={cardClassName}
      >
        {/* ── Header: Labels + action buttons ── */}
        <div className="flex justify-between items-start gap-2 mb-2.5">
          <div className="flex flex-wrap gap-1 max-w-[75%]">
            {task.labels.map((labelId) => {
              const label = boardLabels.find((l) => l.id === labelId);
              if (!label) return null;
              return <TaskLabel key={labelId} label={label} isColorblindMode={isColorblindMode} />;
            })}
          </div>

          {/* Edit & Delete — visible only on hover, admin only */}
          <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            {!isOverlay && isCampaignAdmin && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit?.(task);
                }}
                className="text-slate-350 hover:text-primary hover:bg-slate-100 p-0.5 rounded transition-all duration-150 cursor-pointer"
                title="Edit task"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}
            {!isOverlay && isCampaignAdmin && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDeleteConfirm(true);
                }}
                className="text-slate-350 hover:text-rose-600 hover:bg-slate-100 p-0.5 rounded transition-all duration-150 cursor-pointer"
                title="Delete task"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Lock icon — shown when the current user has no drag permission */}
          {!isOverlay && !isCampaignAdmin && !canDrag && (
            <div
              className="text-slate-300 p-0.5 shrink-0"
              title="Only admins or assignees can drag this card"
            >
              <Lock className="h-3.5 w-3.5" />
            </div>
          )}
        </div>

        {/* ── Task title ── */}
        <h4 className="font-bold text-slate-800 text-sm mb-3.5 leading-snug line-clamp-2">
          {task.summary}
        </h4>

        {/* Description is intentionally hidden on the board card to keep the layout compact. */}

        {/* ── Footer: Due date + Reporter + Assignees ── */}
        <div className="flex flex-col gap-2.5 pt-3 border-t border-slate-100/70">
          <div className="flex items-center justify-between gap-2">
            {/* Due-date badge */}
            <div
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded-lg border text-[10px] font-semibold tracking-wide ${dateStatus.bg}`}
            >
              <Calendar className="h-3 w-3 shrink-0" />
              <span>{dateStatus.text}</span>
            </div>

            {/* Reporter */}
            <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium">
              <User className="h-3 w-3 shrink-0" />
              <span>Reporter:&nbsp;</span>
              <span className="font-semibold text-slate-550">
                {task.reporter.name.split(' ').pop()}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-400 font-medium">Assignees:</span>
            {task.assignees.length > 0 ? (
              <AssigneeAvatarGroup assignees={task.assignees} />
            ) : (
              <span className="text-[10px] text-slate-400 italic">Unassigned</span>
            )}
          </div>
        </div>
      </article>
    </>
  );
}
