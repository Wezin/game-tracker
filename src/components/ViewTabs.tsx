"use client";

export type WorkspaceView = "library" | "lists" | "search";

const TABS: { value: WorkspaceView; label: string; icon: string }[] = [
    { value: "library", label: "Library", icon: "▦" },
    { value: "lists", label: "Lists", icon: "🔖" },
    { value: "search", label: "Search", icon: "🔍" },
];

//Instagram's Posts/Saved/Tagged row, repurposed as Library/Lists/Search -
//swaps ActiveView content in MainWorkspace, no navigation.
export function ViewTabs({ active, onChange }: { active: WorkspaceView; onChange: (view: WorkspaceView) => void }) {
    return (
        <div className="view-tabs" role="tablist">
            {TABS.map((tab) => (
                <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active === tab.value}
                    className={`view-tab ${active === tab.value ? "view-tab-active" : ""}`}
                    onClick={() => onChange(tab.value)}
                >
                    <span aria-hidden="true">{tab.icon}</span>
                    {tab.label}
                </button>
            ))}
        </div>
    );
}
