import type { GameStatus } from "@prisma/client";

export const STATUS_LABEL: Record<GameStatus, string> = {
    BACKLOG: "Backlogged",
    PLAYING: "Playing",
    COMPLETED: "Completed",
    PLATINUMED: "Platinumed",
};

const STATUS_CLASS: Record<GameStatus, string> = {
    BACKLOG: "status-backlog",
    PLAYING: "status-playing",
    COMPLETED: "status-completed",
    PLATINUMED: "status-platinumed",
};

export const STATUS_ORDER: GameStatus[] = ["PLAYING", "PLATINUMED", "COMPLETED", "BACKLOG"];

//One universal symbol per status, reused everywhere a status is shown as an
//icon rather than a text label (grid card badges, quick-add buttons) - so the
//same glyph always means the same thing across the app.
export const STATUS_ICON: Record<GameStatus, string> = {
    BACKLOG: "📚", // a stack of books - queued up to read/play
    PLAYING: "▶",
    COMPLETED: "✓",
    PLATINUMED: "🏆",
};

//Theme-aware text colour per status, for highlighting status words inline
//(e.g. the profile activity feed) without the full pill background/shape.
export const STATUS_FG_VAR: Record<GameStatus, string> = {
    BACKLOG: "var(--status-backlog-fg)",
    PLAYING: "var(--status-playing-fg)",
    COMPLETED: "var(--status-completed-fg)",
    PLATINUMED: "var(--status-platinumed-fg)",
};

//`solid` uses a theme-independent high-contrast chip, for overlaying on top
//of cover art (the default translucent dark-mode colours can disappear there).
export function StatusPill({ status, solid = false }: { status: GameStatus; solid?: boolean }) {
    return (
        <span className={`status-pill ${STATUS_CLASS[status]} ${solid ? "status-pill-solid" : ""}`}>
            {STATUS_LABEL[status]}
        </span>
    );
}

export function statusClassName(status: GameStatus) {
    return STATUS_CLASS[status];
}

//Circular icon badge (top-right corner of a cover, typically) - the compact
//alternative to the full StatusPill for card grids where a text pill reads as
//clutter. Reuses the same theme-independent "solid" colours as the pill so it
//stays legible over any cover art.
export function StatusBadge({ status }: { status: GameStatus }) {
    return (
        <span
            className={`status-badge-circle status-pill-solid ${STATUS_CLASS[status]}`}
            title={STATUS_LABEL[status]}
            aria-label={STATUS_LABEL[status]}
        >
            {STATUS_ICON[status]}
        </span>
    );
}
