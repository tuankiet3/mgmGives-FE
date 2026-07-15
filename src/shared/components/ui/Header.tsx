import {
  Bell,
  Compass,
  Gift,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  Star,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuthUser, useLogoutMutation } from '@/features/auth/hooks';
import { NotificationDropdown } from '@/features/notification/components/NotificationDropdown';
import { useUnreadNotificationsCountQuery } from '@/features/notification/hooks';
import { ROLES } from '@/shared/constants/role';
import { ROUTES } from '@/shared/constants/routes';
import { getAvatarUrl } from '@/shared/utils/media';
import { Input } from './Input';
import { Logo } from './Logo';

interface HeaderProps {
  isAdmin?: boolean;
  isScrolled?: boolean;
}

export default function Header({ isAdmin = false, isScrolled = true }: HeaderProps) {
  const { data: user } = useAuthUser();
  const logoutMutation = useLogoutMutation();
  const { pathname } = useLocation();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);

  const isInactive = user?.status === 'INACTIVE';
  const { data: unreadCount = 0 } = useUnreadNotificationsCountQuery({
    enabled: !isInactive && !!user,
  });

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

  const appNavItems = [
    { label: 'Dashboard', to: ROUTES.DASHBOARD },
    { label: 'Campaigns', to: ROUTES.CAMPAIGNS },
    { label: 'Join', to: ROUTES.JOINED_CAMPAIGNS },
  ];

  const isAppNavActive = (to: string) => {
    if (to === ROUTES.DASHBOARD) return pathname === ROUTES.DASHBOARD || pathname === '/';
    if (to === ROUTES.CAMPAIGNS) return pathname.startsWith(ROUTES.CAMPAIGNS);
    if (to === ROUTES.JOINED_CAMPAIGNS) {
      return pathname.startsWith(ROUTES.JOINED_CAMPAIGNS);
    }
    if (to === ROUTES.MY_CAMPAIGNS) return pathname.startsWith(ROUTES.MY_CAMPAIGNS);
    if (to === ROUTES.MY_DONATIONS) return pathname.startsWith(ROUTES.MY_DONATIONS);
    return pathname.startsWith(to);
  };

  const formatRole = (role?: string) => {
    if (!role) return '';
    return role.charAt(0).toUpperCase() + role.slice(1).toLowerCase();
  };

  if (isAdmin) {
    return (
      <header className="h-16 flex items-center justify-between px-8 border-b bg-white shrink-0 z-30">
        {!isInactive && (
          <div className="max-w-md w-full relative">
            <Input
              type="text"
              placeholder="Search users, campaigns, donations..."
              startAdornment={<Search className="h-4 w-4 text-gray-400" />}
              className="w-full bg-gray-50 border-gray-200 rounded-full h-10"
            />
          </div>
        )}

        <div className={`flex items-center gap-6 ${isInactive ? 'ml-auto' : 'ml-4'}`}>
          {!isInactive && (
            <div className="relative" ref={notificationRef}>
              <button
                type="button"
                onClick={() => {
                  setIsNotificationOpen((prev) => !prev);
                  setIsDropdownOpen(false);
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-50 hover:text-gray-600 cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {isNotificationOpen && (
                <NotificationDropdown onClose={() => setIsNotificationOpen(false)} />
              )}
            </div>
          )}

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

            {isDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl border border-gray-100 shadow-lg py-2 z-50">
                <div className="px-4 py-2 border-b border-gray-100">
                  <div className="text-sm font-semibold text-gray-900">{user?.fullName}</div>
                  <div className="text-xs text-gray-500 truncate mt-0.5">{user?.email}</div>
                </div>

                <div className="mt-1">
                  {!isInactive ? (
                    <>
                      {(user?.role === ROLES.ADMIN || user?.role === ROLES.CAMPAIGN_ADMIN) && (
                        <>
                          <Link
                            to={ROUTES.DASHBOARD}
                            onClick={() => setIsDropdownOpen(false)}
                            className="w-full text-left px-4 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer text-blue-600 hover:bg-blue-50"
                          >
                            <Compass className="h-4 w-4 text-blue-500" />
                            User Portal
                          </Link>
                          <div className="border-t border-gray-100 my-1"></div>
                        </>
                      )}

                      <Link
                        to={ROUTES.ADMIN_PROFILE}
                        onClick={() => setIsDropdownOpen(false)}
                        className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <User className="h-4 w-4 text-gray-400" />
                        Profile
                      </Link>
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

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 border-b transition-all duration-300 ${
        isScrolled
          ? 'border-slate-100 bg-white/95 shadow-sm backdrop-blur'
          : 'border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link
          to={isAdmin ? ROUTES.ADMIN : ROUTES.DASHBOARD}
          className="flex shrink-0 items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          aria-label={isAdmin ? 'Go to Admin Dashboard' : 'Go to Dashboard'}
        >
          <Logo className="h-10 w-40" />
        </Link>

        {!isInactive && !isAdmin && (
          <nav className="hidden items-center gap-7 text-sm font-semibold text-slate-600 lg:flex">
            {appNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={() =>
                  `transition-colors hover:text-primary ${
                    isAppNavActive(item.to) ? 'text-primary' : ''
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2 text-sm font-bold">
          {/* Notification Bell */}
          {!isInactive && (
            <div className="relative" ref={notificationRef}>
              <button
                type="button"
                onClick={() => {
                  setIsNotificationOpen((prev) => !prev);
                  setIsDropdownOpen(false);
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-white/70 hover:text-primary cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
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
              className="flex items-center gap-2 rounded-full bg-primary px-3 py-2 text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer"
            >
              {user?.avatarUrl ? (
                <img
                  src={getAvatarUrl(user.avatarUrl) || undefined}
                  alt={user.fullName ?? 'User avatar'}
                  className="h-6 w-6 rounded-full border border-white/40 object-cover"
                />
              ) : (
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-xs font-semibold text-white">
                  {getInitials(user?.fullName)}
                </div>
              )}
              <span className="hidden max-w-36 truncate sm:inline">{user?.fullName}</span>
            </button>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <div className="absolute right-0 mt-3 w-64 bg-white rounded-xl border border-blue-100 shadow-xl shadow-blue-950/10 py-2 z-50">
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
                            to={ROUTES.MY_CAMPAIGNS}
                            onClick={() => setIsDropdownOpen(false)}
                            className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 cursor-pointer"
                          >
                            <Star className="h-4 w-4 text-gray-400" />
                            My Campaigns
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
      </div>
    </header>
  );
}
