import { AdminSidebar } from '@/components/dashboard/admin-sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { requireAdmin } from '@/lib/actions/admin-actions';

// A top-level sibling of /dashboard, not nested under it -- same reason
// /dev/rag-lab (src/app/dev/) lives outside /dashboard too: this needs
// its own layout/sidebar, not another branch grafted onto
// dashboard/layout.tsx's AppSidebar/SidebarProvider tree. Nesting it
// under /dashboard/admin would put a second SidebarProvider/SidebarInset
// inside the member shell's own SidebarInset -- a real, broken double
// shell, not just a style mismatch. requireAdmin() is the one gate behind
// every /admin/* route; individual pages don't repeat it.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <SidebarProvider
      style={
        {
          '--sidebar-width': '14rem',
          backgroundColor: 'var(--page-canvas)',
        } as React.CSSProperties
      }
    >
      <AdminSidebar />
      <SidebarInset className="md:peer-data-[variant=inset]:rounded-3xl! md:peer-data-[variant=inset]:shadow-none! md:peer-data-[variant=inset]:mt-4!">
        <div className="h-[100svh] w-full overflow-y-auto">
          <div className="mx-auto max-w-6xl p-6">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
