"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
    children,
    pendingLabel,
    className = "btn btn-primary w-full",
    disabled = false,
}: {
    children: React.ReactNode;
    pendingLabel: string;
    className?: string;
    disabled?: boolean;
}) {
    const { pending } = useFormStatus();

    return (
        <button type="submit" className={className} disabled={pending || disabled} aria-busy={pending}>
            {pending ? pendingLabel : children}
        </button>
    );
}
