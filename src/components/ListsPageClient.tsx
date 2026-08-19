"use client";

import { useState } from "react";
import { SortableLists, type ListCardData } from "./SortableLists";

//Thin client bridge for the standalone /lists route, mirroring LibraryPageClient:
//SortableLists is now fully controlled, so this page just owns its own local
//copy of the list (no onDelete/onSelectList - falls back to the original
//redirecting-delete / navigating-link behaviour).
export function ListsPageClient({ initialLists }: { initialLists: ListCardData[] }) {
    const [lists, setLists] = useState(initialLists);
    return <SortableLists lists={lists} onListsChange={setLists} />;
}
