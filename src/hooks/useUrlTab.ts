'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface UseUrlTabOptions<T extends string> {
  paramName?: string;
  validTabs?: readonly T[];
}

/**
 * Persists active tab state in URL query parameters (?tab=... or custom paramName)
 * so refreshing the page keeps the user on the same tab.
 */
export function useUrlTab<T extends string>(
  defaultTab: T,
  options?: UseUrlTabOptions<T>,
): [T, (next: T | ((prev: T) => T)) => void] {
  const paramName = options?.paramName || 'tab';
  const validTabs = options?.validTabs;
  const [activeTab, setActiveTabState] = useState<T>(defaultTab);
  const activeTabRef = useRef<T>(activeTab);
  activeTabRef.current = activeTab;

  const readFromUrl = useCallback((): T | null => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get(paramName);
    if (!raw) return null;
    if (validTabs && !validTabs.includes(raw as T)) return null;
    return raw as T;
  }, [paramName, validTabs]);

  useEffect(() => {
    const initial = readFromUrl();
    if (initial && initial !== activeTabRef.current) {
      setActiveTabState(initial);
    }

    const handlePopState = () => {
      const next = readFromUrl() || defaultTab;
      if (next !== activeTabRef.current) {
        setActiveTabState(next);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramName]);

  const setActiveTab = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved = typeof next === 'function' ? (next as (p: T) => T)(activeTabRef.current) : next;
      if (resolved !== activeTabRef.current) {
        activeTabRef.current = resolved;
        setActiveTabState(resolved);
      }

      if (typeof window !== 'undefined') {
        try {
          const url = new URL(window.location.href);
          const current = url.searchParams.get(paramName);
          if (resolved === defaultTab && !current) {
            return;
          }
          if (current === resolved) {
            return;
          }
          url.searchParams.set(paramName, resolved);
          window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
        } catch {
          // Ignore invalid URL errors in restricted environments
        }
      }
    },
    [defaultTab, paramName],
  );

  return [activeTab, setActiveTab];
}
