import { Bell, Compass, Gift, LayoutDashboard, LogOut, Search, Settings, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthUser, useLogoutMutation } from '@/features/auth/hooks';
import { NotificationDropdown } from '@/features/notification/components/NotificationDropdown';
import { useNotificationsQuery } from '@/features/notification/hooks';
import { ROLES } from '@/shared/constants/role';
import { ROUTES } from '@/shared/constants/routes';
// import {cn} from '@/shared/utils/cn';
import { getAvatarUrl } from '@/shared/utils/media';
import { Input } from './Input';

interface HeaderProps {
  isAdmin?: boolean;
}

export default function Header({ isAdmin = false }: HeaderProps) {
  const { data: user } = useAuthUser();
  const logoutMutation = useLogoutMutation();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  const isInactive = user?.status === 'INACTIVE';
  const { data: notificationsData } = useNotificationsQuery(0, 5, {
    enabled: !isInactive && !!user,
  });
  const unreadCount = notificationsData?.content.filter((n) => !n.isRead).length || 0;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setIsDropdownOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(target)) {
        setIsNotificationOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(/\s+/);
    const first = parts[0] ?? '';
    const last = parts[parts.length - 1] ?? '';
    if (parts.length === 1) return first.charAt(0).toUpperCase();
    return (first.charAt(0) + last.charAt(0)).toUpperCase();
  };

  const formatRole = (role?: string) => {
    if (!role) return '';
    return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
  };

  return (
    <header className="h-16 flex items-center justify-between px-8 border-b bg-white shrink-0 z-30">
      {/* Left Search Bar */}
      {!isInactive && (
        <div className="max-w-md w-full relative">
          <Input
            type="text"
            placeholder={
              isAdmin
                ? 'Search users, campaigns, donations...'
                : 'Search campaigns, announcements...'
            }
            startAdornment={<Search className="h-4 w-4 text-gray-400" />}
            className="w-full bg-gray-50 border-gray-200 rounded-full h-10"
          />
        </div>
      )}

      {/* Right User Actions */}
      <div className={`flex items-center gap-6 ${isInactive ? 'ml-auto' : 'ml-4'}`}>
        {/* Notification Bell */}
        {!isInactive && (
          <div className="relative" ref={notificationRef}>
            <button
              type="button"
              onClick={() => {
                setIsNotificationOpen((prev) => !prev);
                setIsDropdownOpen(false);
              }}
              className="relative text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 ring-2 ring-white text-[10px] text-white flex items-center justify-center font-bold">
                  {unreadCount}
                </span>
              )}
            </button>

            {isNotificationOpen && (
              <NotificationDropdown onClose={() => setIsNotificationOpen(false)} />
            )}
          </div>
        )}

        {/* Profile Dropdown Trigger */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => {
              setIsDropdownOpen((prev) => !prev);
              setIsNotificationOpen(false);
            }}
            className="flex items-center gap-3 hover:opacity-90 transition-opacity focus:outline-none cursor-pointer"
          >
            {user?.avatarUrl ? (
              <img
                src={getAvatarUrl(user.avatarUrl) || undefined}
                alt={user.fullName ?? 'User avatar'}
                className="h-9 w-9 rounded-full object-cover"
              />
            ) : (
              <div className="h-9 w-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold text-sm">
                {getInitials(user?.fullName)}
              </div>
            )}
            <div className="hidden md:block text-left">
              <div className="text-sm font-semibold text-gray-900 leading-none">
                {user?.fullName}
              </div>
              <div className="text-xs text-gray-500 mt-1.5 leading-none">
                {formatRole(user?.role)}
              </div>
            </div>
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl border border-gray-100 shadow-lg py-2 z-50">
              {/* User Identity Section */}
              <div className="px-4 py-2 border-b border-gray-100">
                <div className="text-sm font-semibold text-gray-900">{user?.fullName}</div>
                <div className="text-xs text-gray-500 truncate mt-0.5">{user?.email}</div>
              </div>

              {/* Navigation Options */}
              <div className="mt-1">
                {!isInactive ? (
                  <>
                    {/* Portal Switch Option in Dropdown */}
                    {(user?.role === ROLES.ADMIN || user?.role === ROLES.CAMPAIGN_ADMIN) && (
                      <>
                        <Link
                          to={isAdmin ? ROUTES.DASHBOARD : ROUTES.ADMIN}
                          onClick={() => setIsDropdownOpen(false)}
                          className="w-full text-left px-4 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer text-blue-600 hover:bg-blue-50"
                        >
                          {isAdmin ? (
                            <>
                              <Compass className="h-4 w-4 text-blue-500" />
                              User Portal
                            </>
                          ) : (
                            <>
                              <LayoutDashboard className="h-4 w-4 text-blue-500" />
                              Admin Portal
                            </>
                          )}
                        </Link>
                        <div className="border-t border-gray-100 my-1"></div>
                      </>
                    )}

                    {isAdmin ? (
                      <Link
                        to={ROUTES.ADMIN_PROFILE}
                        onClick={() => setIsDropdownOpen(false)}
                        className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <User className="h-4 w-4 text-gray-400" />
                        Profile
                      </Link>
                    ) : (
                      <>
                        <Link
                          to={ROUTES.PROFILE}
                          onClick={() => setIsDropdownOpen(false)}
                          className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 cursor-pointer"
                        >
                          <User className="h-4 w-4 text-gray-400" />
                          Profile
                        </Link>
                        <Link
                          to={ROUTES.MY_DONATIONS}
                          onClick={() => setIsDropdownOpen(false)}
                          className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 cursor-pointer"
                        >
                          <Gift className="h-4 w-4 text-gray-400" />
                          My Donations
                        </Link>
                        <Link
                          to={ROUTES.SETTINGS}
                          onClick={() => setIsDropdownOpen(false)}
                          className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 cursor-pointer"
                        >
                          <Settings className="h-4 w-4 text-gray-400" />
                          Settings
                        </Link>
                      </>
                    )}
                    <div className="border-t border-gray-100 my-1"></div>
                  </>
                ) : null}

                <button
                  type="button"
                  onClick={() => logoutMutation.mutate()}
                  disabled={logoutMutation.isPending}
                  className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50/50 hover:text-red-700 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4 text-red-500" />
                  {logoutMutation.isPending ? 'Signing out...' : 'Sign out'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
