import { LayoutDashboard } from 'lucide-react';
import { useAuthUser } from '@/features/auth/hooks';
import { TempDashboard } from '@/features/auth/pages';

export default function DashboardPage() {
  const { data: user } = useAuthUser();

  if (user?.status === 'INACTIVE') {
    return <TempDashboard />;
  }

  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="h-9 w-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dashboard</h1>
        </div>
        <p className="text-sm text-gray-500 mt-1">Welcome back! Here's what's happening.</p>
      </div>

      {/* Placeholder content */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {['Total Campaigns', 'Active Donors', 'Funds Raised', 'Impact Score'].map((label) => (
          <div key={label} className="rounded-xl border border-border bg-white p-5 shadow-card">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">{label}</p>
            <div className="mt-2 h-7 w-24 rounded bg-gray-100 animate-pulse" />
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-white p-8 shadow-card text-center">
        <p className="text-gray-400 text-sm">Dashboard content coming soon.</p>
      </div>
    </div>
  );
}
