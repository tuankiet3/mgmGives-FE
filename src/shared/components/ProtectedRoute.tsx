import { Navigate, Outlet } from 'react-router-dom';
import { useAuthUser } from '@/features/auth/hooks';
import { ROUTES } from '@/shared/constants/routes';

const ProtectedRoute = () => {
  const { data: user, isLoading } = useAuthUser();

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

  // Banned users are kicked out
  if (user.status === 'BANNED') {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  // INACTIVE users are allowed in — dashboard shows activation banner
  return <Outlet />;
};

export default ProtectedRoute;
