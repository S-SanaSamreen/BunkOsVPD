"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Fuel,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { useShell } from "@/components/layout/ShellContext";
import { getNavigationForRole, isRouteActive, NavItem } from "@/config/navigation";
import { ROLES } from "@/lib/constants/roles";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface SidebarProps {
  className?: string;
  onNavigate?: () => void;
}

export function Sidebar({ className, onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const { role, plane, sidebarCollapsed, toggleSidebar } = useShell();

  const navGroups = React.useMemo(() => {
    return getNavigationForRole(role, plane);
  }, [role, plane]);

  const roleMeta = ROLES[role] || { label: "User", plane: "WEB" };

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "relative flex flex-col h-full border-r border-border bg-card transition-all duration-200 z-20 select-none",
          sidebarCollapsed ? "w-16" : "w-64",
          className
        )}
      >
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-border px-3.5">
          <Link
            href="/"
            onClick={onNavigate}
            className="flex items-center gap-2.5 overflow-hidden focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-md p-1"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground font-bold shadow-xs">
              <Fuel className="h-4 w-4 text-white" />
            </div>
            {!sidebarCollapsed && (
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-sm tracking-tight text-foreground">
                    Bunk<span className="text-primary font-black">OS</span>
                  </span>
                  <Badge variant="outline" size="sm" className="text-[9px] px-1 py-0 font-mono">
                    v1.0
                  </Badge>
                </div>
                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider truncate">
                  {plane === "CONTROL" ? "Control Plane" : "Station Ops Platform"}
                </span>
              </div>
            )}
          </Link>

          {!sidebarCollapsed && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleSidebar}
              className="h-7 w-7 text-muted-foreground hover:text-foreground hidden md:flex"
              aria-label="Collapse Sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Role & Plane Pill (Desktop expanded only) */}
        {!sidebarCollapsed && (
          <div className="px-3 pt-3 pb-1">
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-muted/60 border border-border/60">
              <div className="flex items-center gap-1.5 truncate">
                <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="text-[11px] font-semibold text-foreground truncate">
                  {roleMeta.label}
                </span>
              </div>
              <span className="text-[9px] font-mono text-muted-foreground uppercase">
                {plane}
              </span>
            </div>
          </div>
        )}

        {/* Dynamic Navigation Groups */}
        <div className="flex-1 overflow-y-auto py-3 px-2 space-y-5">
          {navGroups.map((group) => (
            <div key={group.id} className="space-y-1">
              {!sidebarCollapsed && (
                <div className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80 mb-1.5">
                  {group.label}
                </div>
              )}

              {group.items.map((item: NavItem) => {
                const Icon = item.icon;
                const isActive = isRouteActive(pathname, item.href, item.exact);

                if (sidebarCollapsed) {
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          className={cn(
                            "flex h-9 w-9 items-center justify-center rounded-md mx-auto transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            isActive
                              ? "bg-primary text-primary-foreground shadow-xs"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground"
                          )}
                          aria-label={item.label}
                        >
                          <Icon className="h-4 w-4" />
                        </Link>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="font-medium text-xs">
                        <p>{item.label}</p>
                        {item.badge && (
                          <span className="text-[10px] opacity-80"> ({item.badge})</span>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  );
                }

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring select-none",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive
                          ? "text-primary-foreground"
                          : "text-muted-foreground group-hover:text-foreground"
                      )}
                    />
                    <span className="truncate flex-1">{item.label}</span>

                    {item.badge && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.2 text-[9px] font-bold uppercase",
                          item.badgeVariant === "success" && "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
                          item.badgeVariant === "warning" && "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
                          item.badgeVariant === "destructive" && "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
                          (!item.badgeVariant || item.badgeVariant === "default") && "bg-primary/20 text-primary"
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* Collapsed expand toggle button */}
        {sidebarCollapsed && (
          <div className="border-t border-border p-2 flex justify-center">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleSidebar}
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              aria-label="Expand Sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </aside>
    </TooltipProvider>
  );
}
