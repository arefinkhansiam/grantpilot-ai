import React, { Suspense } from "react";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";
import { AppShell } from "@/components/AppShell";
import AdminPage from "@/app/app/admin/page";

export default function SettingsRoutePage() {
  return (
    <WorkspaceProvider>
      <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading settings...</div>}>
        <AppShell>
          <AdminPage />
        </AppShell>
      </Suspense>
    </WorkspaceProvider>
  );
}
