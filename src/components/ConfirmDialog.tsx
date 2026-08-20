"use client";

//Generic in-app replacement for window.confirm() - used anywhere a
//destructive action (remove from library, delete a list) needs a "are you
//sure" step that matches the rest of the workspace instead of a browser-native
//dialog.
export function ConfirmDialog({
    title,
    message,
    confirmLabel = "Remove",
    onConfirm,
    onCancel,
}: {
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    return (
        <div className="modal-overlay" onClick={onCancel}>
            <div className="modal-panel max-w-sm" onClick={(e) => e.stopPropagation()}>
                <div className="p-5">
                    <h2 className="text-base font-semibold">{title}</h2>
                    <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>{message}</p>
                    <div className="mt-5 flex justify-end gap-2">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
                            Cancel
                        </button>
                        <button
                            type="button"
                            className="btn btn-sm"
                            style={{ background: "var(--status-backlog-fg)", color: "white" }}
                            onClick={onConfirm}
                        >
                            {confirmLabel}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
