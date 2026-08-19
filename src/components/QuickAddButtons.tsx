"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { quickAddGameToLibrary } from "@/app/actions/library";
import { STATUS_ICON, STATUS_LABEL, STATUS_ORDER } from "./StatusPill";
import type { LibraryRow } from "./LibraryTable";

const OPTIONS = STATUS_ORDER.map((status) => ({
    status,
    icon: STATUS_ICON[status],
    label: STATUS_LABEL[status],
}));

export function QuickAddButtons({
    igdbId,
    inLibrary,
    signedIn,
    onAdded,
}: {
    igdbId: number;
    inLibrary: boolean;
    signedIn: boolean;
    //Passed the newly-created row (when one was actually created, not just
    //"already in library") so callers can splice it into shared state - e.g.
    //the unified workspace's Library rows - without a refetch.
    onAdded?: (row: LibraryRow | null) => void;
}) {
    const [pending, startTransition] = useTransition();
    const [addedLocally, setAddedLocally] = useState(false);
    const [busyStatus, setBusyStatus] = useState<string | null>(null);
    const [error, setError] = useState(false);

    if (!signedIn) {
        return (
            <Link href="/sign-in" className="btn-text text-xs whitespace-nowrap">
                Sign in to add
            </Link>
        );
    }

    if (inLibrary || addedLocally) {
        return (
            <span className="text-xs whitespace-nowrap" style={{ color: "var(--muted-2)" }}>
                Already in library
            </span>
        );
    }

    function handleAdd(status: string) {
        setBusyStatus(status);
        setError(false);
        startTransition(async () => {
            try {
                const result = await quickAddGameToLibrary(igdbId, status);
                setAddedLocally(true);
                onAdded?.(result.row);
            } catch {
                setError(true);
            } finally {
                setBusyStatus(null);
            }
        });
    }

    return (
        <div className="flex items-center gap-1">
            {OPTIONS.map((opt) => (
                <button
                    key={opt.status}
                    type="button"
                    title={`Add as ${opt.label}`}
                    aria-label={`Add as ${opt.label}`}
                    className="btn btn-ghost btn-sm px-2.5"
                    disabled={pending}
                    onClick={() => handleAdd(opt.status)}
                >
                    {busyStatus === opt.status ? "…" : opt.icon}
                </button>
            ))}
            {error && (
                <span className="text-xs" style={{ color: "var(--status-backlog-fg)" }}>
                    Failed
                </span>
            )}
        </div>
    );
}
