'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider, useSession } from 'next-auth/react';
import { ThemeProvider } from 'next-themes';
import { useState, useEffect } from 'react';
import { setApiToken } from '@/lib/api';

function AuthSync() {
  const { data: session } = useSession();
  useEffect(() => {
    setApiToken((session as any)?.accessToken ?? null);
  }, [(session as any)?.accessToken]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({
      defaultOptions: {
        queries: { staleTime: 30 * 1000, gcTime: 10 * 60 * 1000, retry: 1 },
        mutations: { retry: 0 },
      },
    })
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <SessionProvider>
        <AuthSync />
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
