'use client';

import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSidebar } from '@/components/ui/sidebar';

// SidebarTrigger (ui/sidebar.tsx) hardcodes PanelLeftIcon as a literal JSX
// child, not read off its spread props -- there's no way to swap its icon
// without editing that shared file. This is a plain button calling the
// same toggleSidebar() directly instead, just with a real hamburger icon
// for this floating mobile-only trigger (see dashboard/layout.tsx).
//
// variant="default" (solid, filled) is deliberate against
// mentor-controls-rail.tsx's own floating toggle, which uses "outline" --
// this one opens the whole app's nav, the rail's own toggle only opens a
// panel scoped to the current page, so this is the one that should read
// as the higher-contrast, more important of the two floating buttons.
export function MobileSidebarTrigger({ className }: { className?: string }) {
  const { toggleSidebar } = useSidebar();
  return (
    <Button
      variant="default"
      size="icon-sm"
      onClick={toggleSidebar}
      aria-label="Toggle sidebar"
      className={className}
    >
      <Menu className="size-4" />
    </Button>
  );
}
