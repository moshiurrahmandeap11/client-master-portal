'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import UniversalUserWorkspace from '@/components/admin_components/UniversalUserWorkspace';

export default function AdminCandidateDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const candidateId = params?.id || null;

  return (
    <div className="min-h-screen bg-slate-50/70">
      <div className="w-full max-w-7xl mx-auto p-2.5 sm:p-4 lg:p-6">
        <UniversalUserWorkspace
          isOpen={true}
          candidateId={candidateId}
          onClose={() => router.push('/admin?tab=candidate-directory')}
          onSaveSuccess={() => {}}
        />
      </div>
    </div>
  );
}
