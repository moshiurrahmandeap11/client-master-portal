'use client';
import React, { createContext, useContext, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { usePlatformSettings, useHomePageCms } from '@/hooks/usePlatformQueries';
import Navbar from '@/components/shared/Navbar';
import Footer from '@/components/shared/Footer';
import MobileBottomNav from '@/components/shared/MobileBottomNav';
import { CandidateDataProvider } from '@/components/shared/CandidateDataProvider';

export interface PlatformContextType {
  settings: any;
  homeHero: any;
  homeSections: any[];
  initialJobs: any[];
  siteContainerClass: string;
}

const DEFAULT_SITE_CONTAINER = 'w-full lg:w-10/12 lg:mx-auto';

export const PlatformContext = createContext<PlatformContextType>({
  settings: null,
  homeHero: null,
  homeSections: [],
  initialJobs: [],
  siteContainerClass: DEFAULT_SITE_CONTAINER,
});

export const usePlatformContext = () => useContext(PlatformContext);

export default function ConditionalLayout({ 
  children,
  initialSettings,
  initialHomeHero,
  initialHomeSections,
  initialJobs = [],
  siteContainerClass = DEFAULT_SITE_CONTAINER,
}: { 
  children: React.ReactNode;
  initialSettings?: any;
  initialHomeHero?: any;
  initialHomeSections?: any[];
  initialJobs?: any[];
  siteContainerClass?: string;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');
  const isDashboard = pathname?.startsWith('/dashboard');

  const queryClient = useQueryClient();
  const { data: settings } = usePlatformSettings(initialSettings);
  const { data: homePageData } = useHomePageCms(initialHomeSections);
  const homeSections = Array.isArray(homePageData?.sections)
    ? homePageData.sections
    : (initialHomeSections || []);
  const homeHero =
    homeSections.find((s: any) => s.type === 'hero' && s.isVisible !== false) ||
    initialHomeHero ||
    null;

  useEffect(() => {
    const handleSettingsChanged = () => {
      queryClient.invalidateQueries({ queryKey: ['platform-settings'] });
      queryClient.invalidateQueries({ queryKey: ['cms-home-page'] });
    };
    const handlePageChanged = () => {
      queryClient.invalidateQueries({ queryKey: ['cms-home-page'] });
    };

    window.addEventListener('cs_settings_changed', handleSettingsChanged);
    window.addEventListener('cs_page_changed', handlePageChanged);
    return () => {
      window.removeEventListener('cs_settings_changed', handleSettingsChanged);
      window.removeEventListener('cs_page_changed', handlePageChanged);
    };
  }, [queryClient]);

  if (isAdmin) {
    return <div className="min-h-screen bg-slate-100">{children}</div>;
  }

  if (isDashboard) {
    return (
      <PlatformContext.Provider value={{ settings, homeHero, homeSections, initialJobs: initialJobs || [], siteContainerClass }}>
        <CandidateDataProvider>
          <Navbar initialSettings={settings} />
          <main className="flex-grow h-[calc(100vh-4rem)] sm:h-[calc(100vh-5rem)] overflow-hidden flex flex-col pb-16 md:pb-0">
            {children}
          </main>
          <MobileBottomNav />
        </CandidateDataProvider>
      </PlatformContext.Provider>
    );
  }

  return (
    <PlatformContext.Provider value={{ settings, homeHero, homeSections, initialJobs: initialJobs || [], siteContainerClass }}>
      <CandidateDataProvider>
        <div className="min-h-screen flex flex-col pb-16 md:pb-0">
          <Navbar initialSettings={settings} />
          <div className={`${siteContainerClass} flex-grow flex flex-col`}>
            <main className="flex-grow">
              {children}
            </main>
          </div>
          <Footer initialSettings={settings} />
          <MobileBottomNav />
        </div>
      </CandidateDataProvider>
    </PlatformContext.Provider>
  );
}
