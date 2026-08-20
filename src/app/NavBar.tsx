import Link from "next/link";
import { getCurrentUser } from "@/lib/currentUser";

//A server component: auth state is read once per request via the session
//cookie, so the correct signed-in/signed-out UI is present in the very first
//HTML response - no client fetch, no flash of the wrong state.
//
//Signed-in users get almost nothing here - Library/Lists/Search/Profile/sign
//out all moved into the unified /profile workspace (ViewTabs and
//ProfileHeader). This is deliberately just a thin identity strip, not a nav.
export default async function NavBar() {
    const user = await getCurrentUser();

    if (user) {
        return (
            <header className="border-b py-3 text-center" style={{ background: "var(--overlay)" }}>
                <Link href="/profile" className="text-sm font-bold tracking-tight">
                    GameTracker
                </Link>
            </header>
        );
    }

    return (
        <header className="sticky top-0 z-50 border-b backdrop-blur-md" style={{ background: "var(--overlay)" }}>
            <nav className="mx-auto flex max-w-6xl items-center gap-8 px-6 py-4 sm:px-8">
                <Link href="/" className="text-sm font-bold tracking-tight">
                    GameTracker
                </Link>

                <div className="ml-auto flex items-center gap-3">
                    <Link href="/sign-in" className="btn-text">
                        Sign in
                    </Link>
                    <Link href="/sign-up" className="btn btn-primary btn-sm">
                        Sign up
                    </Link>
                </div>
            </nav>
        </header>
    );
}
