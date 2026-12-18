import { NavLink } from "react-router-dom";

import logoUrl from "@/assets/logo-v2.png";
import { executiveNavigationItems, navigationItems } from "@/components/layout/nav-items";
import { useAuth } from "@/features/auth/hooks";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const { logout, user } = useAuth();
  const canViewExecutive = user?.system_role === "executive_management";

  return (
    <aside className="hidden h-screen w-64 shrink-0 bg-[#000000] text-white lg:sticky lg:top-0 lg:flex lg:flex-col">
      <div className="flex h-[82px] items-center gap-3 border-b border-white/10 px-5">
        <SensesMark />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">SENSES</p>
          <p className="truncate text-xs text-white/75">Community, connected</p>
        </div>
      </div>
      <div className="px-5 pb-2 pt-7 text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">Workspace</div>
      <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3">
        {navigationItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cn("flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-white/85 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50", isActive && "bg-white/15 text-white shadow-sm")}>
            <item.icon className="size-4" aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      {canViewExecutive ? <div className="mt-5 border-t border-white/10 px-5 pb-2 pt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">Executive Management</div> : null}
      {canViewExecutive ? <nav aria-label="Executive Management navigation" className="space-y-1 px-3">{executiveNavigationItems.map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cn("flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-white/85 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50", isActive && "bg-white/15 text-white")}><item.icon className="size-4" aria-hidden="true" /><span>{item.label}</span></NavLink>)}</nav> : null}
      <nav aria-label="Secondary navigation" className="space-y-1 px-3 pb-4">
        <button type="button" onClick={logout} className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-white/85 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50">
          <span className="w-4 text-center">↪</span><span>Logout</span>
        </button>
      </nav>
      <div className="mt-auto border-t border-white/10 px-5 py-4"><p className="text-xs text-white/65">Project workspace</p></div>
    </aside>
  );
}

export function SensesMark() {
  return <img src={logoUrl} alt="Senses Hub logo" className="size-9 shrink-0 rounded-xl bg-white object-contain p-1" />;
}
