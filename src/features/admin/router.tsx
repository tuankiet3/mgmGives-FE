import type { RouteObject } from 'react-router-dom';
import AdminLayout from './components/AdminLayout';
import CategoriesPage from './pages/CategoriesPage';

export const adminRoutes: RouteObject[] = [
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      {
        index: true,
        element: <h1>Admin Dashboard</h1>,
      },
      {
        path: 'categories',
        element: <CategoriesPage />,
      },
    ],
  },
];
