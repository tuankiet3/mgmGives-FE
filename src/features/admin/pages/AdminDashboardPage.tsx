import { LayoutDashboard } from 'lucide-react';

export default function AdminDashboardPage() {
  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="h-9 w-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Admin Dashboard</h1>
        </div>
        <p className="text-sm text-gray-500 mt-1">Platform overview and system statistics.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {['Total Users', 'Active Campaigns', 'Categories', 'Reports'].map((label) => (
          <div key={label} className="rounded-xl border border-border bg-white p-5 shadow-card">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">{label}</p>
            <div className="mt-2 h-7 w-24 rounded bg-gray-100 animate-pulse" />
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-white p-8 shadow-card text-center">
        <p className="text-gray-400 text-sm">Admin dashboard content coming soon.</p>
      </div>
    </div>
  );
}
