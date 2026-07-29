"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOutAction } from "./actions/auth";

const LINKS = [
  { href: "/home", label: "Home" },
  { href: "/library", label: "Library" },
  { href: "/games/search", label: "Search" },
  { href: "/lists", label: "Lists" },
  { href: "/profile", label: "Profile" },
];

export default function NavBar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b backdrop-blur-md" style={{ background: "var(--overlay)" }}>
      <nav className="mx-auto flex max-w-6xl items-center gap-8 px-6 py-4 sm:px-8">
        <Link href="/home" className="text-sm font-bold tracking-tight">
          GameTracker
        </Link>

        <div className="hidden flex-1 items-center gap-6 sm:flex">
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(link.href + "/");
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-link ${active ? "nav-link-active" : ""}`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="ml-auto hidden text-xs font-medium tracking-wide sm:block" style={{ color: "var(--muted-2)" }}>
          Single-User Demo Version
        </div>

        <form action={signOutAction} className="ml-4">
          <button className="btn btn-ghost btn-sm">Log Out</button>
        </form>
      </nav>

      <div className="flex items-center gap-5 overflow-x-auto border-t px-6 py-3 sm:hidden">
        {LINKS.map((link) => {
          const active = pathname === link.href || pathname.startsWith(link.href + "/");
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`nav-link whitespace-nowrap ${active ? "nav-link-active" : ""}`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
