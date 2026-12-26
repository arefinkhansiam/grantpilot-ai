import React, { Suspense } from "react";
import { WorkspaceProvider } from "@/components/WorkspaceProvider";
import { AppShell } from "@/components/AppShell";

export default function AppWorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WorkspaceProvider>
      <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading workspace...</div>}>
        <AppShell>{children}</AppShell>
      </Suspense>
    </WorkspaceProvider>
  );
}
