import {
  // Bell,
  FileText,
  Grid,
  LayoutDashboard,
  Megaphone,
  // Search,
  Users,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
// import { Input } from '@/shared/components/ui/Input';
import { Toaster } from 'sonner';
import { Badge } from '@/shared/components/ui/Badge';
import { Logo } from '@/shared/components/ui/Logo';
import { cn } from '@/shared/utils/cn';

const navItems = [
  { name: 'Overview', to: '/admin/overview', icon: LayoutDashboard },
  { name: 'Users & Roles', to: '/admin/users', icon: Users },
  { name: 'Categories', to: '/admin/categories', icon: Grid },
  { name: 'Campaigns', to: '/admin/campaigns', icon: Megaphone },
  { name: 'Reports', to: '/admin/reports', icon: FileText },
];

export default function AdminLayout() {
  return (
    <div className="flex h-screen bg-gray-50/50">
      {/* Sidebar */}
      <aside className="w-64 flex flex-col border-r bg-white h-full shrink-0">
        <div className="h-16 flex items-center px-6 border-b shrink-0">
          <Logo className="h-8" />
        </div>

        <div className="px-6 py-4">
          <Badge
            variant="secondary"
            className="bg-blue-100 text-blue-700 hover:bg-blue-100 rounded-md py-1"
          >
            <span className="flex items-center gap-1.5 font-medium">
              <svg
                aria-hidden="true"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 16L16 12L12 8"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M8 12H16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Admin
            </span>
          </Badge>
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-2">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                )
              }
            >
              <item.icon className="h-5 w-5 shrink-0" />
              {item.name}
            </NavLink>
          ))}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        {/*<header className="h-16 flex items-center justify-between px-8 border-b bg-white shrink-0">*/}
        {/*  <div className="flex items-center gap-8 flex-1">*/}
        {/*    <div>*/}
        {/*      <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">*/}
        {/*        Platform Settings*/}
        {/*      </div>*/}
        {/*      <div className="text-lg font-semibold text-gray-900 leading-tight">System Admin</div>*/}
        {/*    </div>*/}
        {/*    <div className="max-w-md w-full relative">*/}
        {/*      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">*/}
        {/*        <Search className="h-4 w-4 text-gray-400" />*/}
        {/*      </div>*/}
        {/*      <Input*/}
        {/*        type="text"*/}
        {/*        placeholder="Search users, campaigns, donations..."*/}
        {/*        className="pl-10 w-full bg-gray-50 border-gray-200 rounded-full h-10"*/}
        {/*      />*/}
        {/*    </div>*/}
        {/*  </div>*/}

        {/*  <div className="flex items-center gap-6 ml-4">*/}
        {/*    <button*/}
        {/*      type="button"*/}
        {/*      className="relative text-gray-400 hover:text-gray-600 transition-colors"*/}
        {/*    >*/}
        {/*      <Bell className="h-5 w-5" />*/}
        {/*      <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-orange-500 ring-2 ring-white"></span>*/}
        {/*    </button>*/}
        {/*    <div className="flex items-center gap-3">*/}
        {/*      <div className="h-9 w-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-semibold text-sm">*/}
        {/*        BN*/}
        {/*      </div>*/}
        {/*      <div className="hidden md:block">*/}
        {/*        <div className="text-sm font-semibold text-gray-900">Bao Nguyen</div>*/}
        {/*        <div className="text-xs text-gray-500">Admin</div>*/}
        {/*      </div>*/}
        {/*    </div>*/}
        {/*  </div>*/}
        {/*</header>*/}

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-8">
          <Outlet />
        </main>
      </div>
      <Toaster position="top-right" richColors />
    </div>
  );
}
