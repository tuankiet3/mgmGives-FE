import {
  FileBarChart,
  FolderHeart,
  HandCoins,
  LayoutGrid,
  ShieldCheck,
  Tag,
  Users,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { Badge } from '@/shared/components/ui/Badge';
import { Logo } from '@/shared/components/ui/Logo';
import { ROUTES } from '@/shared/constants/routes';
import { cn } from '@/shared/utils/cn';

const navItems = [
  { label: 'Overview', to: ROUTES.ADMIN, icon: LayoutGrid, end: true },
  { label: 'Users & Roles', to: ROUTES.ADMIN_USERS, icon: Users },
  { label: 'Categories', to: ROUTES.ADMIN_CATEGORIES, icon: Tag },
  { label: 'Campaigns', to: ROUTES.ADMIN_CAMPAIGNS, icon: FolderHeart },
  { label: 'Donations', to: ROUTES.ADMIN_DONATIONS, icon: HandCoins },
  { label: 'Reports', to: ROUTES.ADMIN_REPORTS, icon: FileBarChart },
];

export default function AdminSidebar() {
  return (
    <aside
      className="w-64 flex flex-col bg-white border-r border-border h-full shrink-0"
      aria-label="Admin navigation"
    >
      {/* Logo Area */}
      <div className="h-16 flex items-center px-5 border-b border-border shrink-0">
        <Link
          to={ROUTES.ADMIN}
          className="flex flex-col gap-0.5 outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md"
          aria-label="Go to Admin Dashboard"
        >
          <Logo className="h-9 w-auto" />
          <span className="text-[10px] text-gray-400 font-medium tracking-wider uppercase pl-0.5">
            Charity Platform
          </span>
        </Link>
      </div>

      {/* Admin Badge */}
      <div className="px-5 py-3 border-b border-border/60">
        <Badge
          variant="secondary"
          className="bg-blue-50 text-blue-600 hover:bg-blue-50 rounded-full py-1.5 px-3 font-medium border-none shadow-none text-xs flex items-center gap-1.5 w-fit"
        >
          <ShieldCheck className="h-4 w-4 text-blue-500" />
          Admin
        </Badge>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto" aria-label="Admin sidebar navigation">
        <ul className="space-y-0.5">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-200'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                  )
                }
                aria-label={item.label}
              >
                <item.icon
                  className={cn('h-5 w-5 shrink-0', 'text-gray-500')}
                  style={{ color: 'inherit' }}
                  aria-hidden="true"
                />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
