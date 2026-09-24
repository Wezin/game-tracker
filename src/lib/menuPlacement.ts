//Shared by GridStatusMenu and GridHoverInfo to decide whether a popup menu
//has room to open toward its default side before doing it. Checking against
//the raw browser viewport isn't enough here - the unified workspace's tab
//body (.workspace-content) scrolls internally while the page window itself
//never does, so a card can have plenty of blank *viewport* space above it
//(the profile header/tabs area) while having almost no room left within its
//own actual scroll container. These walk up to find that real clipping
//boundary and measure against it instead.

function getScrollParent(el: HTMLElement): HTMLElement | null {
    let node = el.parentElement;
    while (node) {
        const overflowY = window.getComputedStyle(node).overflowY;
        if (overflowY === "auto" || overflowY === "scroll") return node;
        node = node.parentElement;
    }
    return null; // no scrollable ancestor - the browser viewport is the real boundary
}

export function spaceAbove(el: HTMLElement): number {
    const rect = el.getBoundingClientRect();
    const scrollParent = getScrollParent(el);
    const boundsTop = scrollParent ? scrollParent.getBoundingClientRect().top : 0;
    return rect.top - boundsTop;
}

export function spaceBelow(el: HTMLElement): number {
    const rect = el.getBoundingClientRect();
    const scrollParent = getScrollParent(el);
    const boundsBottom = scrollParent ? scrollParent.getBoundingClientRect().bottom : window.innerHeight;
    return boundsBottom - rect.bottom;
}
