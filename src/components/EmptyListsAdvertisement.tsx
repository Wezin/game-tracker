const EXAMPLE_LIST_IDEAS = [
    "Favourite Games of the Year",
    "Favourite RPGs",
    "Games to Play This Year",
    "Couldn't Finish",
    "Best Co-op Games",
    "Comfort Replays",
];

//Shown instead of a flat "you have no lists" message - a list is only useful
//once you can picture what you'd put in one, so this leads with ideas.
export function EmptyListsAdvertisement() {
    return (
        <div className="empty-state mt-6" style={{ borderStyle: "dashed" }}>
            <p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>
                Create a custom list to organize games from your library
            </p>
            <p className="mt-1 text-xs" style={{ color: "var(--muted-2)" }}>For example:</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
                {EXAMPLE_LIST_IDEAS.map((idea) => (
                    <span
                        key={idea}
                        className="rounded-full px-3 py-1 text-xs"
                        style={{ border: "1px solid var(--border-strong)", color: "var(--muted)" }}
                    >
                        {idea}
                    </span>
                ))}
            </div>
        </div>
    );
}
