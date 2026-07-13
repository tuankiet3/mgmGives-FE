import { Navigate, Outlet } from 'react-router-dom';
import { useAuthUser } from '@/features/auth/hooks';
import { ROUTES } from '@/shared/constants/routes';

// GuestRoute: only accessible when NOT authenticated.
// Renders immediately — redirects after auth check resolves if user is logged in.
const GuestRoute = () => {
  const { data: user } = useAuthUser();

  if (user) {
    const redirectTo = user.role === 'ADMIN' ? ROUTES.ADMIN : ROUTES.DASHBOARD;
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
};

export default GuestRoute;
