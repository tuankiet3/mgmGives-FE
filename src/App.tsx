import { Suspense } from 'react';
import { RouterProvider } from 'react-router/dom';
import { Providers } from '@/app/providers';
import { router } from '@/app/router';
import RouteLoadingFallback from '@/shared/components/RouteLoadingFallback';

function App() {
  return (
    <Providers>
      <Suspense fallback={<RouteLoadingFallback />}>
        <RouterProvider router={router} />
      </Suspense>
    </Providers>
  );
}

export default App;
