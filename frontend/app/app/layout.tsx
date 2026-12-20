import { AuthGate } from '@/components/layout/auth-gate'
import { WorkspaceTransition } from '@/components/layout/workspace-transition'
import { AppSidebar } from '@/components/navigation/app-sidebar'
import { AppTopbar } from '@/components/navigation/app-topbar'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <div className="min-h-svh bg-surface">
        <AppSidebar />
        <div className="flex min-h-svh flex-col lg:pl-64">
          <AppTopbar />
          <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 md:px-8 md:py-10">
            <WorkspaceTransition>{children}</WorkspaceTransition>
          </main>
        </div>
      </div>
    </AuthGate>
  )
}
