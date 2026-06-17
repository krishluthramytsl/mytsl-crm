'use client';

import { QueryClient, QueryClientProvider, MutationCache } from '@tanstack/react-query';
import { SessionProvider, useSession } from 'next-auth/react';
import { ThemeProvider } from 'next-themes';
import { useState, useEffect } from 'react';
import { setApiToken } from '@/lib/api';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';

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
      mutationCache: new MutationCache({
        onError: (error: any) => {
          const msg =
            error?.response?.data?.error ??
            error?.response?.data?.message ??
            error?.message ??
            'Something went wrong';
          toast.error(msg);
        },
      }),
    })
  );

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <SessionProvider>
        <AuthSync />
        <QueryClientProvider client={queryClient}>
          {children}
          <Toaster position="top-right" richColors closeButton />
        </QueryClientProvider>
      </SessionProvider>
    </ThemeProvider>
  );
}
