'use client';

import React from 'react';
import JobEditorWorkspace from '@/components/admin_components/JobEditorWorkspace';
import AdminRouteGuard from '@/components/admin_components/AdminRouteGuard';

export default function AdminNewJobPage() {
  return (
    <AdminRouteGuard>
      <JobEditorWorkspace isNew />
    </AdminRouteGuard>
  );
}
