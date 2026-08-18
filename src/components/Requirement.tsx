//Small live checklist row used under password fields (e.g. "At least 12 characters").
export function Requirement({ met, children }: { met: boolean; children: React.ReactNode }) {
    return (
        <li className="flex items-center gap-1.5" style={{ color: met ? "var(--foreground)" : "var(--muted-2)" }}>
            <span aria-hidden="true">{met ? "✓" : "○"}</span>
            {children}
        </li>
    );
}
