import { Settings, Tag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/shared/constants/routes';

export function DashboardHeader() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Platform overview</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage users, campaigns, categories, and the entire campaign portfolio.
        </p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => navigate(ROUTES.ADMIN_USERS)}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm cursor-pointer"
        >
          <Settings className="h-4 w-4 text-gray-500" />
          Manage users
        </button>
        <button
          type="button"
          onClick={() => navigate(ROUTES.ADMIN_CATEGORIES)}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl text-sm transition-all shadow-sm hover:shadow-md cursor-pointer"
        >
          <Tag className="h-4 w-4" />
          Categories
        </button>
      </div>
    </div>
  );
}
