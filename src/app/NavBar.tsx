import Link from "next/link";
import { getCurrentUser } from "@/lib/currentUser";
import { signOutAction } from "./actions/auth";
import NavLinks from "./NavLinks";
import { GlobalGameSearch } from "@/components/GlobalGameSearch";

const LINKS = [
    { href: "/home", label: "Home" },
    { href: "/library", label: "Library" },
    { href: "/games/search", label: "Search" },
    { href: "/lists", label: "Lists" },
    { href: "/profile", label: "Profile" },
];

//A server component: auth state is read once per request via the session
//cookie, so the correct signed-in/signed-out UI is present in the very first
//HTML response - no client fetch, no flash of the wrong state.
export default async function NavBar() {
    const user = await getCurrentUser();

    return (
        <header className="sticky top-0 z-50 border-b backdrop-blur-md" style={{ background: "var(--overlay)" }}>
            <nav className="mx-auto flex max-w-6xl items-center gap-8 px-6 py-4 sm:px-8">
                <Link href="/home" className="text-sm font-bold tracking-tight">
                    GameTracker
                </Link>

                <NavLinks links={LINKS} />

                <div className="ml-auto">
                    <GlobalGameSearch signedIn={Boolean(user)} />
                </div>

                {user ? (
                    <div className="ml-4 flex items-center gap-3">
                        <Link href="/profile" className="nav-link">
                            {user.name || "Account"}
                        </Link>
                        <form action={signOutAction}>
                            <button className="btn btn-ghost btn-sm">Sign out</button>
                        </form>
                    </div>
                ) : (
                    <div className="ml-4 flex items-center gap-3">
                        <Link href="/sign-in" className="btn-text">
                            Sign in
                        </Link>
                        <Link href="/sign-up" className="btn btn-primary btn-sm">
                            Sign up
                        </Link>
                    </div>
                )}
            </nav>

            <div className="border-t px-6 py-3 sm:hidden">
                <NavLinks links={LINKS} mobile />
            </div>
        </header>
    );
}
