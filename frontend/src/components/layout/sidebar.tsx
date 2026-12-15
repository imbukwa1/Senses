import { NavLink } from "react-router-dom";

import { navigationItems } from "@/components/layout/nav-items";
import { useAuth } from "@/features/auth/hooks";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const { logout } = useAuth();

  return (
    <aside className="hidden h-screen w-64 shrink-0 bg-[#10243e] text-white lg:sticky lg:top-0 lg:flex lg:flex-col">
      <div className="flex h-[82px] items-center gap-3 border-b border-white/10 px-5">
        <SensesMark />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">SENSES</p>
          <p className="truncate text-xs text-slate-300">Community, connected</p>
        </div>
      </div>
      <div className="px-5 pb-2 pt-7 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</div>
      <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3">
        {navigationItems.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => cn("flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-300 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50", isActive && "bg-[#21415f] text-white shadow-sm")}>
            <item.icon className="size-4" aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      <nav aria-label="Secondary navigation" className="space-y-1 px-3 pb-4">
        <button type="button" onClick={logout} className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-slate-300 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/50">
          <span className="w-4 text-center">↪</span><span>Logout</span>
        </button>
      </nav>
      <div className="mt-auto border-t border-white/10 px-5 py-4"><p className="text-xs text-slate-400">Project workspace</p></div>
    </aside>
  );
}

export function SensesMark() {
  return <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#d9504e] to-[#7fc0e2] text-lg font-extrabold text-white" aria-hidden="true">C</div>;
}
