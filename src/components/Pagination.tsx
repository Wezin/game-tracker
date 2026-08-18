"use client";

//Builds a Google-style page list: 1 … 4 5 [6] 7 8 … 20, always keeping the
//first/last page and a small window around the current one.
function buildPageList(current: number, total: number): (number | "…")[] {
    const pages = new Set<number>([1, total, current, current - 1, current - 2, current + 1, current + 2]);
    const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);

    const result: (number | "…")[] = [];
    let prev = 0;
    for (const p of sorted) {
        if (prev && p - prev > 1) result.push("…");
        result.push(p);
        prev = p;
    }
    return result;
}

export function Pagination({
    page,
    totalPages,
    onChange,
}: {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}) {
    if (totalPages <= 1) return null;

    return (
        <nav className="mt-8 flex flex-wrap items-center justify-center gap-1.5" aria-label="Pagination">
            <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={page <= 1}
                onClick={() => onChange(page - 1)}
            >
                ← Prev
            </button>

            {buildPageList(page, totalPages).map((p, i) =>
                p === "…" ? (
                    <span key={`ellipsis-${i}`} className="px-1 text-sm" style={{ color: "var(--muted-2)" }}>…</span>
                ) : (
                    <button
                        key={p}
                        type="button"
                        onClick={() => onChange(p)}
                        className={`btn btn-sm ${p === page ? "btn-primary" : "btn-ghost"}`}
                        aria-current={p === page ? "page" : undefined}
                    >
                        {p}
                    </button>
                )
            )}

            <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={page >= totalPages}
                onClick={() => onChange(page + 1)}
            >
                Next →
            </button>
        </nav>
    );
}
