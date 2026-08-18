type AlertKind = "error" | "success" | "info";

const ICON: Record<AlertKind, string> = { error: "!", success: "✓", info: "i" };

//Kept strictly monochrome (no red/green) to match the app's black & white
//design system - kind is communicated through the icon glyph, not colour.
export function Alert({ kind = "info", children }: { kind?: AlertKind; children: React.ReactNode }) {
    return (
        <div
            role={kind === "error" ? "alert" : "status"}
            className="flex items-start gap-2.5 rounded-xl border p-3 text-sm"
            style={{ borderColor: "var(--border-strong)" }}
        >
            <span
                aria-hidden="true"
                className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                style={{ background: "var(--foreground)", color: "var(--background)" }}
            >
                {ICON[kind]}
            </span>
            <span>{children}</span>
        </div>
    );
}
