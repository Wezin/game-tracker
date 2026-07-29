"use client"

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
    error, //thrown error object
    reset, //re-rendering
}: {
    error: Error & {digest?: string}; //Attach digest
    reset: () => void; //retry function
}) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <div className="page">
            <div className="card mx-auto max-w-xl p-6">
                <h1 className="page-title">Something went wrong</h1>

                <p className="page-subtitle">
                    Try again, or go back to a safe page.
                </p>

                <div className="mt-6 flex gap-3">
                    <button
                        type="button"
                        onClick={() => reset()} //re-render the route
                        className="btn btn-primary btn-sm"
                    >
                        Try Again
                    </button>

                    <Link
                        href="/"
                        className="btn btn-ghost btn-sm"
                    >
                        Home
                    </Link>
                </div>
                <div className="mt-6 break-words text-xs" style={{ color: "var(--muted-2)" }}>
                    {error.message}
                </div>
            </div>
        </div>
    );
}