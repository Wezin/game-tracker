//Only ever redirect to a path inside this app - never to an attacker-supplied external URL (open-redirect protection)
//Default fallback is /profile (the unified workspace) since that's where signed-in use now happens.
export function getSafeRedirect(next: string | null | undefined, fallback = "/profile"): string {
    if (!next) return fallback;

    //Must be a same-app relative path: starts with a single "/" and is not
    //protocol-relative ("//evil.com") or an absolute URL ("https://evil.com", "javascript:...")
    if (!next.startsWith("/") || next.startsWith("//")) return fallback;
    if (next.includes("://")) return fallback;

    return next;
}
