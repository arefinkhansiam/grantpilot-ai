import Link from "next/link";
import { BrandMark } from "./ui/BrandMark";

export function PublicInfoLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
            <BrandMark className="h-7 w-7" />
            <span>GrantPilot AI</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/auth"
              className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Role Demos
            </Link>
            <Link
              href="/app"
              className="rounded-md bg-teal-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Open Workspace
            </Link>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 space-y-8">
        <div className="space-y-2 border-b border-slate-200 pb-6">
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900">{title}</h1>
          <p className="text-slate-600 text-sm sm:text-base">{subtitle}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
