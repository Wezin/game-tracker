"use client";

import { useState, useTransition } from "react";
import { updateUserGameDates } from "@/app/actions/library";
import { useLibraryActionsContext } from "@/lib/workspaceActions";

//Renders/edits one date field (dateStarted or dateFinished) on a library row.
//Blank is always a valid value - this never auto-fills, only what the user sets.
export function DateCell({
    userGameId,
    field,
    value,
    onChange,
}: {
    userGameId: string;
    field: "dateStarted" | "dateFinished";
    value: string | null; // ISO string or null
    onChange: (value: string | null) => void;
}) {
    const [, startTransition] = useTransition();
    const [saving, setSaving] = useState(false);
    //No Provider (every route but the guest workspace) -> today's exact
    //behaviour, unchanged.
    const ctx = useLibraryActionsContext();
    const persistDate = ctx?.updateDates ?? updateUserGameDates;

    const inputValue = value ? value.slice(0, 10) : "";

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        const raw = e.target.value; // "YYYY-MM-DD" or ""
        const next = raw || null;
        const prev = value;

        onChange(next); //optimistic
        setSaving(true);
        startTransition(async () => {
            try {
                await persistDate(userGameId, field, next);
            } catch {
                onChange(prev);
            } finally {
                setSaving(false);
            }
        });
    }

    return (
        <input
            type="date"
            className="date-cell-input"
            value={inputValue}
            onChange={handleChange}
            disabled={saving}
            aria-label={field === "dateStarted" ? "Date started" : "Date finished"}
        />
    );
}
