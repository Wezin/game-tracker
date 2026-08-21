import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

//Account-specific pages: a signed-out visitor should never see these, even
//briefly. "/" is deliberately NOT here - it's the unified workspace, which
//now renders a Guest Mode for signed-out visitors (see src/app/page.tsx)
//instead of requiring a session. "/profile" itself is also excluded - it's
//just a redirect stub to "/" with no data of its own.
const PROTECTED_PREFIXES = ["/library", "/lists", "/profile/edit"];

export function proxy(request: NextRequest) {
    const { pathname, search } = request.nextUrl;

    const isProtected = PROTECTED_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
    if (!isProtected) return NextResponse.next();

    //Cheap cookie-presence check only (no DB round trip) - safe for the edge runtime.
    //The page itself still calls requireCurrentUser() for the authoritative check,
    //so a stale/forged cookie that passes this check gets caught there too.
    const sessionCookie = getSessionCookie(request);
    if (sessionCookie) return NextResponse.next();

    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("next", pathname + search);
    return NextResponse.redirect(signInUrl);
}

export const config = {
    matcher: ["/library/:path*", "/lists/:path*", "/profile/edit/:path*"],
};
