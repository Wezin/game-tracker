import Link from "next/link";
import { signInAction } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";

export default async function signUpDisplay(){
    const user = await getCurrentUser();
    if(user) redirect("/home");


    return(
        <div className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-sm flex-col justify-center px-6 py-10">
            <div className="text-center"> {/* Header */}
                <h1 className="text-3xl font-bold tracking-tight">Game's Library</h1>
                <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>Welcome back</p>
            </div>
            <form action={signInAction} className="card mt-8 space-y-4 p-6">
                <div> {/* Email */}
                    <label className="field-label">Email</label>
                    <input
                        type="text"
                        name="email"
                        placeholder="gamelibrary@example.com"
                        className="input"
                        required
                    />
                </div>

                <div> {/* Password */}
                    <label className="field-label">Password</label>
                    <input
                        type="password"
                        name="password"
                        className="input"
                        required
                    />
                </div>
                <button
                    type="submit"
                    className="btn btn-primary w-full"
                >
                    Sign In
                </button>
            </form>
            <div className="mt-6 text-center text-sm"> {/* Sign up button */}
                <span style={{ color: "var(--muted)" }}>Don't have an account? </span>
                <Link className="btn-text" href={"/sign-up"}>Sign up</Link>
            </div>
        </div>
    )
}