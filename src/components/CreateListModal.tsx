"use client";

import { useState, type FormEvent } from "react";

//Replaces navigating to /lists/add from inside the unified workspace - same
//createListInline action as the standalone flow, just returned to the caller
//instead of redirecting.
export function CreateListModal({
    onCreate,
    onClose,
}: {
    onCreate: (name: string, description: string) => Promise<void>;
    onClose: () => void;
}) {
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        setSaving(true);
        setError(null);
        try {
            await onCreate(name, description);
        } catch {
            setError("Couldn't create the list. Try again.");
            setSaving(false);
        }
    }

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-panel max-w-md" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4" style={{ borderBottom: "1px solid var(--border)" }}>
                    <h2 className="text-lg font-semibold">Create List</h2>
                    <button type="button" className="btn-text" onClick={onClose}>Cancel</button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 p-4">
                    <div>
                        <label className="field-label">List Name</label>
                        <input
                            className="input"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Favourite Action Games"
                            autoFocus
                            required
                        />
                    </div>
                    <div>
                        <label className="field-label">Description</label>
                        <textarea
                            className="textarea"
                            rows={3}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Games I believe have the best action"
                        />
                    </div>
                    {error && <p className="text-sm" style={{ color: "var(--status-backlog-fg)" }}>{error}</p>}
                    <button type="submit" className="btn btn-primary w-full" disabled={saving}>
                        {saving ? "Creating…" : "Create List"}
                    </button>
                </form>
            </div>
        </div>
    );
}
