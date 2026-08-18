"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type NavLink = { href: string; label: string };

//Kept deliberately tiny and side-effect free (no fetch, no auth state) so it
//renders instantly on hydration with zero loading flash - the only thing it
//needs client-side is the current pathname, for the active-link underline.
export default function NavLinks({ links, mobile = false }: { links: NavLink[]; mobile?: boolean }) {
    const pathname = usePathname();

    return (
        <div
            className={
                mobile
                    ? "flex items-center gap-5 overflow-x-auto"
                    : "hidden flex-1 items-center gap-6 sm:flex"
            }
        >
            {links.map((link) => {
                const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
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
    );
}
