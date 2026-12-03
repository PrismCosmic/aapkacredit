"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, FilePlus2, Wallet, User } from "lucide-react";
import { cn } from "@/lib/utils";

const mobileTabs = [
  { name: "Home", href: "/user/dashboard", icon: LayoutDashboard },
  { name: "Apply", href: "/user/apply", icon: FilePlus2 },
  { name: "Loans", href: "/user/loans", icon: Wallet },
  { name: "Profile", href: "/user/profile", icon: User },
];

export function CustomerMobileNav() {
  const pathname = usePathname();

  // Hide during active 5-step loan wizard so its sticky bottom CTA bar has full space
  if (pathname === "/user/apply" || pathname === "/apply") {
    return null;
  }

  return (
    <nav
      aria-label="Mobile borrower navigation"
      className="fixed bottom-0 inset-x-0 z-30 md:hidden bg-white/95 backdrop-blur border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-lg"
    >
      {mobileTabs.map((tab) => {
        const active =
          pathname === tab.href ||
          (pathname.startsWith(`${tab.href}/`) && tab.href !== "/user/dashboard");
        return (
          <Link
            key={tab.name}
            href={tab.href}
            className={cn(
              "flex flex-col items-center justify-center min-w-[64px] py-1 px-2 rounded-xl text-[11px] font-semibold transition-colors",
              active ? "text-blue-600 bg-blue-50" : "text-slate-600 hover:text-blue-600"
            )}
          >
            <tab.icon className="w-5 h-5 mb-0.5" />
            <span>{tab.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
