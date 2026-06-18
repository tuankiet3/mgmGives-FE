import { Navigate, Outlet } from 'react-router-dom';
import { useAuthUser } from '@/features/auth/hooks';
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
    return <Navigate to={ROUTES.DEFAULT} replace />;
  }

  return <Outlet />;
};

export default PublicRoute;
