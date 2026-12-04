import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const PUBLIC_PATHS = ["/login", "/register", "/forgot-password"];

const hasAuthSession = (request: NextRequest): boolean => {
	if (request.cookies.get("teamflow_active_user")?.value) {
		return true;
	}
	return request.cookies
		.getAll()
		.some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
};

export function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl;

	// Allow static assets and Next.js internals
	if (
		pathname.startsWith("/_next") ||
		pathname === "/favicon.ico" ||
		pathname.startsWith("/api/auth")
	) {
		return NextResponse.next();
	}

	const isAuthenticated = hasAuthSession(request);

	// Allow public auth pages
	if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
		return NextResponse.next();
	}

	// Root route: redirect based on auth status
	if (pathname === "/") {
		return NextResponse.redirect(
			new URL(isAuthenticated ? "/dashboard" : "/login", request.url),
		);
	}

	// Protect API routes
	if (pathname.startsWith("/api/")) {
		if (!isAuthenticated) {
			return NextResponse.json(
				{ error: "Unauthorized: Please sign in." },
				{ status: 401 },
			);
		}
		return NextResponse.next();
	}

	// Protect all application pages
	if (!isAuthenticated) {
		const loginUrl = new URL("/login", request.url);
		loginUrl.searchParams.set("redirect", pathname);
		return NextResponse.redirect(loginUrl);
	}

	return NextResponse.next();
}

export const config = {
	matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
