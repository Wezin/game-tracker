"use client";
import "./globals.css"

export default function GlobalError({ error, reset }: {error: Error; reset: ()=> void}) {
    
    return (
        <html lang="en">
            <body>
                <div className="page">
                    <div className="card mx-auto max-w-xl p-6">
                        <h1 className="page-title">
                            Something went wrong
                        </h1>
                        <p className="page-subtitle">
                            Please try again.
                        </p>
                        <button
                            type="button"
                            onClick={() => reset()} //re-render the route
                            className="btn btn-primary btn-sm mt-4"
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            </body>
        </html>
    );
}