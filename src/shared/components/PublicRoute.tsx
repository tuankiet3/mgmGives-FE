import { Outlet } from 'react-router-dom';

// import { Navigate, Outlet } from 'react-router-dom';
// import { ROUTES } from '@/shared/constants/routes';
// import { useAuthUser } from '@/features/auth/hooks/useAuthUser';

const PublicRoute = () => {
  // const { data: user, isLoading } = useAuthUser();

  // if (isLoading) {
  //   return (
  //     <div className="flex h-screen items-center justify-center">
  //       <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  //     </div>
  //   );
  // }

  // Mock user
  const user = { id: 1, email: 'mock@example.com', name: 'Mock User' };

  if (user) {
    // return <Navigate to={ROUTES.DEFAULT} replace />;
  }

  return <Outlet />;
};

export default PublicRoute;
