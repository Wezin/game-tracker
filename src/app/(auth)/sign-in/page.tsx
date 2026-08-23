import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";
import { getSafeRedirect } from "@/lib/safeRedirect";
import SignInForm from "./SignInForm";

export default async function SignInPage(
    { searchParams }: { searchParams: Promise<{ next?: string }> }
) {
    const user = await getCurrentUser();
    const { next } = await searchParams;
    if (user) redirect(getSafeRedirect(next));

    const signUpHref = next ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up";

    return (
        <div className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-sm flex-col justify-center px-6 py-10">
            <div className="text-center">
                <h1 className="text-3xl font-bold tracking-tight">Game Library</h1>
                <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>Welcome back</p>
            </div>

            <div className="card mt-8 space-y-5 p-6">
                <SignInForm next={next} />
            </div>

            <div className="mt-6 text-center text-sm">
                <span style={{ color: "var(--muted)" }}>Don&apos;t have an account? </span>
                <Link className="btn-text" href={signUpHref}>Sign up</Link>
            </div>

            <div className="mt-4 flex items-center gap-3" aria-hidden="true">
                <div className="h-px flex-1" style={{ background: "var(--border)" }} />
                <span className="text-xs uppercase tracking-wide" style={{ color: "var(--muted-2)" }}>or</span>
                <div className="h-px flex-1" style={{ background: "var(--border)" }} />
            </div>

            <Link href="/" className="btn btn-ghost btn-sm mt-4 w-full">
                Continue as guest
            </Link>
        </div>
    );
}
