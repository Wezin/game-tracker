import Link from "next/link";
import { redirect } from "next/navigation";
import { signUpAction } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/currentUser";

export default async function signUpPage(){

    return(
        <div className="mx-auto flex min-h-[calc(100vh-73px)] w-full max-w-sm flex-col justify-center px-6 py-10">
            <div className="text-center"> {/* Header */}
                <h1 className="text-3xl font-bold tracking-tight">Welcome To Your Game's Library</h1>
                <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>Register</p>
            </div>
            <form action={signUpAction} className="card mt-8 space-y-4 p-6">
                <div> {/* Name */}
                    <label className="field-label">Name</label>
                    <input
                        type="text"
                        name="name"
                        placeholder="John Doe"
                        className="input"
                        required
                    />
                </div>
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
                    Sign Up
                </button>
            </form>
            <div className="mt-6 text-center text-sm"> {/* Sign up button */}
                <span style={{ color: "var(--muted)" }}>Already have an account? </span>
                <Link className="btn-text" href={"/sign-in"}>Sign in</Link>
            </div>
        </div>

    )

}