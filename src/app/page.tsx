import React from 'react';
import { serverApi } from '@/lib/server-api';
import HomePageClient from '@/components/home/HomePageClient';

export const revalidate = 60;

export default async function HomePage() {
  const [initialJobs, initialCategories, initialReviews] = await Promise.all([
    serverApi.getPublicJobs(200),
    serverApi.getCategories(),
    serverApi.getPublicReviews(),
  ]);

  return (
    <HomePageClient
      initialJobs={initialJobs}
      initialCategories={initialCategories}
      initialReviews={initialReviews}
    />
  );
}
