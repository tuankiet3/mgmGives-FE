import { Outlet } from 'react-router-dom';
import { Toaster } from 'sonner';
import { Header } from '@/shared/components/ui';
import Sidebar from './Sidebar';

export default function AppLayout() {
  return (
    <div className="flex h-screen bg-gray-50/50 overflow-hidden">
      {/* Fixed Sidebar */}
      <Sidebar />

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Fixed Top Header */}
        <Header isAdmin={false} />

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-auto p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      <Toaster position="top-right" richColors />
    </div>
  );
}
