import { Outlet } from 'react-router-dom';
import { Header } from './ui';

export default function UserLayout() {
  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col">
      {/* Top Header for regular users */}
      <Header isAdmin={false} />

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto p-8">
        <Outlet />
      </main>
    </div>
  );
}
