import { requireDashboard } from '@/lib/dashboard'
import { DashboardNav } from '@/components/dashboard/DashboardNav'
import { ThemeProvider } from '@/components/theme/ThemeProvider'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireDashboard()

  return (
    <ThemeProvider organization={ctx.organization}>
      <div className="min-h-screen">
        <DashboardNav
          organization={ctx.organization}
          role={ctx.role}
          email={ctx.email}
        />
        <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>
      </div>
    </ThemeProvider>
  )
}
