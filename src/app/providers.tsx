import React from 'react';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <React.Fragment>
      {/* 
        Add your providers here:
        <Provider store={store}>
          <QueryClientProvider client={queryClient}>
            {children}
          </QueryClientProvider>
        </Provider>
      */}
      {children}
    </React.Fragment>
  );
}
