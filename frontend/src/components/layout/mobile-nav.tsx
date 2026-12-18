import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { NavLink } from "react-router-dom";

import { executiveNavigationItems, navigationItems } from "@/components/layout/nav-items";
import { SensesMark } from "@/components/layout/sidebar";
import { useAuth } from "@/features/auth/hooks";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const { logout, user } = useAuth();
  const canViewExecutive = user?.system_role === "executive_management";

  return (
    <Dialog.Root>
      <Dialog.Trigger className="inline-flex size-10 items-center justify-center rounded-md border bg-surface text-foreground shadow-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden">
        <Menu className="size-5" aria-hidden="true" />
        <span className="sr-only">Open navigation</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-foreground/25" />
        <Dialog.Content className="fixed inset-y-0 left-0 z-50 flex w-[min(20rem,calc(100vw-3rem))] flex-col border-r border-white/10 bg-[#000000] text-white shadow-lg focus-visible:outline-none">
          <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
            <Dialog.Title className="flex items-center gap-3 text-sm font-semibold text-white">
              <SensesMark />
              Senses Hub
            </Dialog.Title>
            <Dialog.Close className="inline-flex size-9 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50">
              <X className="size-5" aria-hidden="true" />
              <span className="sr-only">Close navigation</span>
            </Dialog.Close>
          </div>
          {!canViewExecutive ? <nav aria-label="Mobile primary navigation" className="space-y-1 px-3 py-4">
            {navigationItems.map((item) => (
              <Dialog.Close asChild key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      "flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-white/85 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50",
                      isActive && "bg-white/15 text-white",
                    )
                  }
                >
                  <item.icon className="size-4" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              </Dialog.Close>
            ))}
          </nav> : null}
          {canViewExecutive ? <div className="border-t border-white/10 px-5 pb-2 pt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">Executive Management</div> : null}
          {canViewExecutive ? <nav aria-label="Mobile Executive Management navigation" className="space-y-1 px-3">{executiveNavigationItems.map((item) => <Dialog.Close asChild key={item.to}><NavLink to={item.to} end={item.end} className={({ isActive }) => cn("flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium text-white/85 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50", isActive && "bg-white/15 text-white")}><item.icon className="size-4" aria-hidden="true" /><span>{item.label}</span></NavLink></Dialog.Close>)}</nav> : null}
          <button type="button" onClick={logout} className="mx-3 mt-auto mb-5 flex h-11 items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white">
            <span className="w-4 text-center">↪</span><span>Logout</span>
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
