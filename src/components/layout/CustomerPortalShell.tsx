"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { CustomerSidebar } from "./CustomerSidebar";
import { CustomerHeader } from "./CustomerHeader";
import { CustomerMobileNav } from "./CustomerMobileNav";
import type { CustomerNotification, CustomerUser } from "@/lib/customerApi";

export function CustomerPortalShell({
  user,
  notifications,
  children,
}: {
  user?: CustomerUser | null;
  notifications?: CustomerNotification[];
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex shrink-0">
        <CustomerSidebar />
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full w-64 max-w-[80vw] shadow-2xl">
            <CustomerSidebar onNavigate={() => setMobileOpen(false)} />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-background/90 border border-border text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <CustomerHeader
          user={user}
          notifications={notifications}
          onMenuClick={() => setMobileOpen(true)}
        />
        <main className="flex-1 p-4 pb-24 sm:p-6 md:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
        <CustomerMobileNav />
      </div>
    </div>
  );
}
