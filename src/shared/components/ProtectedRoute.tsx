import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthUser } from '@/features/auth/hooks';
import { NotificationSocketProvider } from '@/features/notification/components/NotificationSocketProvider.tsx';
import { ROUTES } from '@/shared/constants/routes';

type ProtectedRouteProps = {
  adminOnly?: boolean;
};

const ProtectedRoute = ({ adminOnly = false }: ProtectedRouteProps) => {
  const { data: user, isLoading } = useAuthUser();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="text-muted-foreground font-medium animate-pulse text-lg">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (user.status === 'BANNED') {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (adminOnly && user.role !== 'ADMIN') {
    return <Navigate to={ROUTES.DEFAULT} replace />;
  }

  if (user.status === 'INACTIVE' && location.pathname !== ROUTES.DASHBOARD) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  if (user.status === 'INACTIVE') {
    return <Outlet />;
  }

  return (
    <NotificationSocketProvider>
      <Outlet />
    </NotificationSocketProvider>
  );
};

export default ProtectedRoute;
