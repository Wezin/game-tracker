"use client";

import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "theme";

type Theme = "black" | "white" | "gray" | "blue";

const THEMES: { value: Theme; label: string; swatch: string }[] = [
    { value: "black", label: "Black", swatch: "#0e0e0e" },
    { value: "white", label: "White", swatch: "#ffffff" },
    { value: "gray", label: "Gray", swatch: "#2b2b2f" },
    { value: "blue", label: "Dark Blue", swatch: "#10162a" },
];

//Small floating control (bottom-right, out of the way of everything else) for
//manually overriding the site's colours - the actual palettes live in
//globals.css as html[data-theme="..."] blocks; this just toggles the
//attribute and remembers the choice. A blocking inline script in layout.tsx
//applies the saved choice before first paint, so there's no flash of the
//wrong theme (same technique any dark-mode toggle uses).
export function ThemeSwitcher() {
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState<Theme | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    //Reads whatever the blocking script in layout.tsx already applied to
    //<html>, purely so this button can highlight the current choice - it
    //doesn't set the theme itself here, just mirrors what's already active.
    useEffect(() => {
        const current = document.documentElement.getAttribute("data-theme") as Theme | null;
        // eslint-disable-next-line react-hooks/set-state-in-effect -- mirrors the DOM attribute the blocking script in layout.tsx already set
        if (current) setActive(current);
    }, []);

    useEffect(() => {
        if (!open) return;
        function handleClick(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [open]);

    function selectTheme(theme: Theme) {
        document.documentElement.setAttribute("data-theme", theme);
        window.localStorage.setItem(STORAGE_KEY, theme);
        setActive(theme);
        setOpen(false);
    }

    return (
        <div ref={containerRef}>
            <button
                type="button"
                className="theme-switcher-toggle"
                onClick={() => setOpen((o) => !o)}
                title="Change theme"
                aria-label="Change theme"
                aria-expanded={open}
            >
                🎨
            </button>

            {open && (
                <div className="theme-switcher-menu" role="menu">
                    {THEMES.map((t) => (
                        <button
                            key={t.value}
                            type="button"
                            role="menuitemradio"
                            aria-checked={active === t.value}
                            data-active={active === t.value}
                            className="theme-switcher-option"
                            onClick={() => selectTheme(t.value)}
                        >
                            <span className="theme-switcher-swatch" style={{ background: t.swatch }} />
                            {t.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
