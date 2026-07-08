import { useDroppable } from '@dnd-kit/core';
import { ArrowLeft, FileQuestion, MoreHorizontal, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { BoardLabel, Task, TaskUser } from './mockData';
import { TaskCard } from './TaskCard';
import { getColorblindPattern } from './TaskLabel';

// Maximum number of cards displayed before the column list becomes scrollable
const SCROLL_THRESHOLD = 10;

interface TaskColumnProps {
  /** Column identifier — one of 'TODO' | 'IN_PROGRESS' | 'DONE' */
  id: string;
  title: string;
  tasks: Task[];
  isCampaignAdmin: boolean;
  currentUser: TaskUser | null;
  boardLabels: BoardLabel[];
  isColorblindMode?: boolean;
  theme: {
    bg: string;
    text: string;
    border: string;
    badge: string;
  };
  onEdit?: (task: Task) => void;
  onDelete?: (taskId: string) => void;
  onAddClick?: () => void;
  onMoveAllTasks?: (sourceColumnId: string, targetColumnId: string) => void;
  onSortTasks?: (
    columnId: string,
    sortBy: 'date-newest' | 'date-oldest' | 'label',
    priorityLabelId?: string,
  ) => void;
  onCardClick?: (task: Task) => void;
  isMenuOpen?: boolean;
  onMenuOpenChange?: (isOpen: boolean) => void;
}

export function TaskColumn({
  id,
  title,
  tasks,
  isCampaignAdmin,
  currentUser,
  boardLabels,
  isColorblindMode = false,
  theme,
  onEdit,
  onDelete,
  onAddClick,
  onMoveAllTasks,
  onSortTasks,
  onCardClick,
  isMenuOpen = false,
  onMenuOpenChange,
}: TaskColumnProps) {
  const { isOver, setNodeRef } = useDroppable({ id });

  const [menuView, setMenuView] = useState<'main' | 'move-all' | 'sort' | 'sort-by-label'>('main');

  useEffect(() => {
    if (!isMenuOpen) {
      setMenuView('main');
    }
  }, [isMenuOpen]);

  // Build the list of valid target columns for "Move all cards"
  const getMoveTargets = () => {
    const targets: { id: string; label: string }[] = [];
    if (id !== 'TODO') targets.push({ id: 'TODO', label: 'To Do (TODO)' });
    if (id !== 'IN_PROGRESS')
      targets.push({ id: 'IN_PROGRESS', label: 'In Progress (IN PROGRESS)' });
    if (id !== 'DONE') targets.push({ id: 'DONE', label: 'Done (DONE)' });
    return targets;
  };

  // Scroll is enabled once the card count exceeds SCROLL_THRESHOLD
  const listClassName = [
    'flex-1 flex flex-col gap-3 pr-0.5 custom-scrollbar',
    tasks.length > SCROLL_THRESHOLD ? 'overflow-y-auto max-h-[680px]' : 'overflow-visible',
  ].join(' ');

  return (
    <div
      ref={setNodeRef}
      className={[
        'flex flex-col w-full min-h-[500px] rounded-2xl p-4 border transition-all duration-300',
        isOver
          ? 'bg-slate-200/50 border-slate-300 shadow-inner scale-[1.01]'
          : 'bg-slate-100/80 border-slate-200/80 shadow-[0_4px_16px_rgba(0,0,0,0.015)]',
      ].join(' ')}
    >
      {/* ── Column header ── */}
      <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200/40 relative">
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${theme.bg}`} />
          <h3 className="font-extrabold text-slate-800 text-sm">{title}</h3>
          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${theme.badge}`}>
            {tasks.length}
          </span>
          {tasks.length > SCROLL_THRESHOLD && (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-slate-200/80 text-slate-500 border border-slate-200">
              scroll
            </span>
          )}
        </div>

        {/* ── Three-dot menu (Trello style) ── */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              onMenuOpenChange?.(!isMenuOpen);
            }}
            className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 transition-colors duration-150 cursor-pointer"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {isMenuOpen && (
            <>
              <button
                type="button"
                aria-label="Close menu"
                className="fixed inset-0 z-[90] w-full h-full cursor-default bg-transparent border-none p-0 focus:outline-hidden"
                onClick={(e) => {
                  e.stopPropagation();
                  onMenuOpenChange?.(false);
                }}
              />
              <div
                className={[
                  'absolute mt-2 w-64 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-150',
                  'shadow-[0_20px_50px_rgba(0,0,0,0.12)] p-3.5 z-[100] text-slate-800',
                  'animate-in fade-in zoom-in-95 duration-100',
                  id.toUpperCase() === 'DONE' ? 'right-0' : 'left-0',
                ].join(' ')}
              >
                {/* VIEW 1 — Main actions */}
                {menuView === 'main' && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                      <span className="text-xs font-bold text-slate-800">Actions</span>
                      <button
                        type="button"
                        onClick={() => onMenuOpenChange?.(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onAddClick?.();
                          onMenuOpenChange?.(false);
                        }}
                        className="w-full text-xs font-semibold text-left py-2 px-2.5 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        Add card...
                      </button>
                      <button
                        type="button"
                        onClick={() => setMenuView('move-all')}
                        className="w-full text-xs font-semibold text-left py-2 px-2.5 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        Move all cards in list...
                      </button>
                      <button
                        type="button"
                        onClick={() => setMenuView('sort')}
                        className="w-full text-xs font-semibold text-left py-2 px-2.5 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        Sort by...
                      </button>
                    </div>
                  </div>
                )}

                {/* VIEW 2 — Move all cards */}
                {menuView === 'move-all' && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                      <button
                        type="button"
                        onClick={() => setMenuView('main')}
                        className="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center text-xs font-bold"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                      </button>
                      <span className="text-xs font-bold text-slate-800">Move List</span>
                      <button
                        type="button"
                        onClick={() => onMenuOpenChange?.(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-extrabold text-slate-450 tracking-wider uppercase block">
                        Select destination column
                      </span>
                      <div className="flex flex-col gap-1">
                        {getMoveTargets().map((target) => (
                          <button
                            key={target.id}
                            type="button"
                            onClick={() => {
                              onMoveAllTasks?.(id, target.id);
                              onMenuOpenChange?.(false);
                            }}
                            className="w-full text-xs font-semibold text-left py-2 px-2.5 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                          >
                            {target.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* VIEW 3 — Sort options */}
                {menuView === 'sort' && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                      <button
                        type="button"
                        onClick={() => setMenuView('main')}
                        className="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center text-xs font-bold"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                      </button>
                      <span className="text-xs font-bold text-slate-800">Sort List</span>
                      <button
                        type="button"
                        onClick={() => onMenuOpenChange?.(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onSortTasks?.(id, 'date-newest');
                          onMenuOpenChange?.(false);
                        }}
                        className="w-full text-xs font-semibold text-left py-2 px-2.5 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        Due date (earliest first)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSortTasks?.(id, 'date-oldest');
                          onMenuOpenChange?.(false);
                        }}
                        className="w-full text-xs font-semibold text-left py-2 px-2.5 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        Due date (latest first)
                      </button>
                      <button
                        type="button"
                        onClick={() => setMenuView('sort-by-label')}
                        className="w-full text-xs font-semibold text-left py-2 px-2.5 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        Sort by Label...
                      </button>
                    </div>
                  </div>
                )}

                {/* VIEW 4 — Priority label picker */}
                {menuView === 'sort-by-label' && (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                      <button
                        type="button"
                        onClick={() => setMenuView('sort')}
                        className="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center text-xs font-bold"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                      </button>
                      <span className="text-xs font-bold text-slate-800">Priority Label</span>
                      <button
                        type="button"
                        onClick={() => onMenuOpenChange?.(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="max-h-48 overflow-y-auto pr-0.5 custom-scrollbar flex flex-col gap-1.5">
                      {boardLabels.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => {
                            onSortTasks?.(id, 'label', l.id);
                            onMenuOpenChange?.(false);
                          }}
                          style={{ backgroundColor: l.color }}
                          className="w-full text-[10px] font-bold text-white uppercase tracking-wider py-2 px-3 rounded-[4px] shadow-2xs hover:brightness-95 flex items-center gap-1.5 cursor-pointer transition-all text-left"
                        >
                          {isColorblindMode && (
                            <span className="w-3.5 h-3.5 -ml-1 flex items-center justify-center scale-75 shrink-0 opacity-90 select-none">
                              {getColorblindPattern(l.color)}
                            </span>
                          )}
                          <span>{l.title || 'Untitled label'}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Card list — scrollable when > SCROLL_THRESHOLD cards ── */}
      <div className={listClassName}>
        {tasks.length > 0 ? (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              isCampaignAdmin={isCampaignAdmin}
              currentUser={currentUser}
              boardLabels={boardLabels}
              isColorblindMode={isColorblindMode}
              onEdit={onEdit}
              onDelete={onDelete}
              onClick={() => onCardClick?.(task)}
            />
          ))
        ) : (
          /* Empty state */
          <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-200/60 rounded-xl p-6 text-center bg-white/40">
            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-2">
              <FileQuestion className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-slate-400 mb-0.5">No tasks yet</p>
            <p className="text-[10px] text-slate-400 leading-normal max-w-[150px] mx-auto">
              Drag cards here or click "Add card" to get started.
            </p>
          </div>
        )}
      </div>

      {/* ── Quick "Add card" button at the bottom of TODO column ── */}
      {id === 'TODO' && isCampaignAdmin && (
        <button
          type="button"
          onClick={onAddClick}
          className="flex items-center gap-1.5 w-full mt-3 py-2 px-2.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors text-xs font-semibold text-left cursor-pointer"
        >
          <Plus className="h-4 w-4 text-slate-450 shrink-0" />
          <span>Add a card...</span>
        </button>
      )}
    </div>
  );
}
