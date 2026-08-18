import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";
import { getSafeRedirect } from "@/lib/safeRedirect";
import SignUpForm from "./SignUpForm";

export default async function SignUpPage(
    { searchParams }: { searchParams: Promise<{ next?: string }> }
) {
    const user = await getCurrentUser();
    const { next } = await searchParams;
    if (user) redirect(getSafeRedirect(next));

    const signInHref = next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in";

    return (
        <div className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-sm flex-col justify-center px-6 py-10">
            <div className="text-center">
                <h1 className="text-3xl font-bold tracking-tight">Your personal game library</h1>
                <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>Create an account</p>
            </div>

            <div className="card mt-8 space-y-5 p-6">
                <SignUpForm next={next} />
            </div>

            <div className="mt-6 text-center text-sm">
                <span style={{ color: "var(--muted)" }}>Already have an account? </span>
                <Link className="btn-text" href={signInHref}>Sign in</Link>
            </div>
        </div>
    );
}
