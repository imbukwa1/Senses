import { Bell, HelpCircle, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { MobileNav } from "@/components/layout/mobile-nav";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAuth } from "@/features/auth/hooks";

export function Topbar() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const initials = getInitials(user?.name ?? user?.email ?? "Student");

  return <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between gap-3 border-b border-border/80 bg-surface/95 px-4 shadow-soft backdrop-blur sm:px-6 lg:px-8"><div className="flex min-w-0 items-center gap-3"><MobileNav /><p className="hidden text-sm text-muted-foreground sm:block">Workspace / <span className="font-semibold text-foreground">SENSES</span></p></div><div className="flex shrink-0 items-center gap-3"><Button type="button" variant="outline" size="icon" className="hidden rounded-xl sm:inline-flex" aria-label="Notifications"><Bell className="size-4 text-muted-foreground" /></Button><Button type="button" variant="outline" size="icon" className="hidden rounded-xl sm:inline-flex" aria-label="Help"><HelpCircle className="size-4 text-muted-foreground" /></Button><DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" className="rounded-full border bg-[#e8f3fb]" aria-label="Open account menu"><Avatar className="size-8"><AvatarFallback className="bg-transparent text-[#10243e]">{initials}</AvatarFallback></Avatar></Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-56"><div className="px-2 py-1.5"><p className="truncate text-sm font-medium text-foreground">{user?.name ?? "User"}</p><p className="truncate text-xs text-muted-foreground">{user?.email ?? "Authenticated"}</p></div><DropdownMenuSeparator className="my-1 h-px bg-border" /><DropdownMenuItem onSelect={() => { logout(); navigate("/login"); }}><LogOut className="mr-2 size-4" aria-hidden="true" />Log out</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div></header>;
}

function getInitials(value: string) { const parts = value.trim().split(/\s+/).filter(Boolean); return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : value.slice(0, 2).toUpperCase(); }
