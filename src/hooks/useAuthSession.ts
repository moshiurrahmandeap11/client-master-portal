'use client';

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchWithAuth } from '@/lib/axios';
import { storage } from '@/lib/store';

export interface AuthSessionData {
  isLoggedIn: boolean;
  role?: 'candidate' | 'admin' | null;
  user?: any;
  impersonatingName?: string | null;
}

export function useAuthSession() {
  const queryClient = useQueryClient();

  const query = useQuery<AuthSessionData>({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      try {
        const localAuth = storage.getAuth();
        const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
        if (pathname.startsWith('/admin')) {
          return { isLoggedIn: false };
        }
        const isPrivateRoute =
          pathname.startsWith('/dashboard') ||
          pathname.startsWith('/apply');
        if (!localAuth.isLoggedIn && !isPrivateRoute) {
          return { isLoggedIn: false };
        }
        const res = await fetchWithAuth('/api/auth/me');
        if (!res.ok) {
          return { isLoggedIn: false };
        }
        const data = await res.json();
        return {
          isLoggedIn: !!data?.isLoggedIn,
          role: data?.role || null,
          user: data?.user || null,
          impersonatingName: data?.impersonatingName || null,
        };
      } catch {
        return { isLoggedIn: false };
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes cache
    gcTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: 1,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleAuthChange = () => {
      const auth = storage.getAuth();
      if (!auth.isLoggedIn) {
        queryClient.setQueryData(['auth', 'me'], { isLoggedIn: false });
      } else {
        const current = queryClient.getQueryData<AuthSessionData>(['auth', 'me']);
        if (current?.isLoggedIn && current?.user?.id && current.user.id === auth.userId) {
          return;
        }
        queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      }
    };
    window.addEventListener('cs_auth_changed', handleAuthChange);
    return () => window.removeEventListener('cs_auth_changed', handleAuthChange);
  }, [queryClient]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['auth'] });

  return {
    ...query,
    session: query.data || { isLoggedIn: false },
    invalidate,
  };
}

export default useAuthSession;
