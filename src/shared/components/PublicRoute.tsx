import { Navigate, Outlet } from 'react-router-dom';
import { useAuthUser } from '@/features/auth/hooks';
import { ROLES } from '@/shared/constants/role';
import { ROUTES } from '@/shared/constants/routes';

const PublicRoute = () => {
  const { data: user, isLoading } = useAuthUser();

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="text-muted-foreground font-medium animate-pulse text-lg">Loading...</div>
      </div>
    );
  }

  if (user) {
    if (user.role === ROLES.ADMIN || user.role === ROLES.CAMPAIGN_ADMIN) {
      return <Navigate to={ROUTES.ADMIN} replace />;
    }
    return <Navigate to={ROUTES.DEFAULT} replace />;
  }

  return <Outlet />;
};

export default PublicRoute;
