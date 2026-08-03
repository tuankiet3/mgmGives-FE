import { Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { getAvatarUrl } from '@/shared/utils/media';
import type { TaskUser } from '../../types/campaignTask';
import { useDismissPicker } from './useDismissPicker';

interface MemberSelectorProps {
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  members: TaskUser[];
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}

export function MemberSelector({
  selectedIds,
  onChange,
  members,
  isOpen: controlledIsOpen,
  onOpenChange,
}: MemberSelectorProps) {
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const isOpen = controlledIsOpen ?? uncontrolledIsOpen;
  const setIsOpen = onOpenChange ?? setUncontrolledIsOpen;
  const pickerRef = useDismissPicker(isOpen, setIsOpen);

  const addMember = (id: number) => onChange([...selectedIds, id]);
  const removeMember = (id: number) => onChange(selectedIds.filter((memberId) => memberId !== id));

  const selectedMembers = members.filter((member) => selectedIds.includes(member.id));
  const unselectedMembers = members.filter(
    (member) =>
      !selectedIds.includes(member.id) &&
      member.fullName.toLowerCase().includes(search.toLowerCase()),
  );

  const Avatar = ({ user, size = 'sm' }: { user: TaskUser; size?: 'sm' | 'md' }) => {
    const className = size === 'sm' ? 'h-5.5 w-5.5 text-[9px]' : 'h-6 w-6 text-[9px]';
    return user.avatarUrl ? (
      <img
        src={getAvatarUrl(user.avatarUrl) ?? undefined}
        alt={user.fullName}
        className={`${className} rounded-full object-cover shadow-2xs border border-white`}
      />
    ) : (
      <div
        className={`${className} rounded-full bg-slate-200 border border-white flex items-center justify-center font-bold text-slate-600`}
      >
        {user.fullName.charAt(0).toUpperCase()}
      </div>
    );
  };

  return (
    <div ref={pickerRef} className="relative">
      <div className="flex flex-wrap items-center gap-1.5 min-h-[38px] p-2 border border-slate-200/80 rounded-xl bg-white shadow-2xs transition-all duration-200">
        {selectedMembers.map((user) => (
          <button
            key={user.id}
            type="button"
            className="relative cursor-pointer group shrink-0 transition-transform duration-150 active:scale-90 rounded-full focus:outline-hidden focus:ring-2 focus:ring-primary/20"
            onClick={() => removeMember(user.id)}
            title={`Remove ${user.fullName}`}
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

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-72 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-150 shadow-[0_20px_50px_rgba(0,0,0,0.12)] p-4 z-[100] text-slate-800 animate-in fade-in zoom-in-95 duration-200">
          <div className="space-y-3.5">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-800">Members</span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Close member selector"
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
                onChange={(event) => setSearch(event.target.value)}
                className="w-full text-xs pl-8.5 pr-3 py-2.5 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-primary/10 focus:border-primary shadow-2xs bg-slate-50/30 focus:bg-white transition-all duration-200"
              />
            </div>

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
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') removeMember(user.id);
                      }}
                      className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 cursor-pointer select-none transition-colors group/member"
                    >
                      <div className="flex items-center gap-2">
                        <Avatar user={user} />
                        <span className="text-xs font-semibold text-slate-700">
                          {user.fullName}
                        </span>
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
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') addMember(user.id);
                      }}
                      className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-50 cursor-pointer select-none transition-colors"
                    >
                      <Avatar user={user} />
                      <div className="flex flex-col">
                        <span className="text-xs font-semibold text-slate-700">
                          {user.fullName}
                        </span>
                        <span className="text-[9px] text-slate-400">
                          {user.role === 'CAMPAIGN_ADMIN' ? 'Admin' : 'Volunteer'}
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
