'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboardIcon,
  UsersIcon,
  ReceiptTextIcon,
  MessagesSquareIcon,
  ArrowLeftIcon,
  ContactRoundIcon,
  GaugeIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';

// Deliberately its own, plainer sidebar rather than reusing AppSidebar
// (components/dashboard/app-sidebar.tsx) -- that one carries member-only
// concerns (the mentor-chat-collapse effect, the animated active pill,
// Account/Upgrade links) that have no place in an admin shell, and
// keeping this file standalone means none of its own code -- or the
// admin pages that import it -- ever ends up in a regular member's
// bundle (see dashboard/admin/layout.tsx).
const navItems = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboardIcon },
  { href: '/admin/leads', label: 'Leads', icon: ContactRoundIcon },
  { href: '/admin/users', label: 'Users', icon: UsersIcon },
  { href: '/admin/payments', label: 'Payments', icon: ReceiptTextIcon },
  { href: '/admin/conversations', label: 'Conversations', icon: MessagesSquareIcon },
  { href: '/admin/token-usage', label: 'Token usage', icon: GaugeIcon },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="gap-3 px-4 py-4">
        <span className="text-sm font-semibold leading-relaxed group-data-[collapsible=icon]:hidden">
          Admin
        </span>
      </SidebarHeader>

      <SidebarContent className="gap-4 py-2">
        <SidebarGroup className="px-3">
          <SidebarGroupContent>
            <SidebarMenu className="gap-2">
              {navItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.label}>
                      <Link href={item.href}>
                        <item.icon className={cn(isActive && 'text-primary-foreground')} />
                        <span>{item.label}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-4 py-4">
        <SidebarMenuButton asChild>
          <Link href="/dashboard">
            <ArrowLeftIcon />
            <span>Back to dashboard</span>
          </Link>
        </SidebarMenuButton>
      </SidebarFooter>
    </Sidebar>
  );
}
