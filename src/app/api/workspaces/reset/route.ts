import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getErrorStatusCode } from "@/server/auth/errors";
import { getSessionContext } from "@/server/auth/session";
import { workspaceAdminService } from "@/server/services";

export const POST = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const body = await request.json();
		const password =
			typeof body?.password === "string" ? body.password.trim() : "";

		if (!password) {
			return NextResponse.json(
				{ error: "Admin password is required to reset workspace data." },
				{ status: 400 },
			);
		}

		// Verify admin password before allowing destructive reset
		const isDevFallbackUser = user.id.startsWith("usr-");
		const hasSupabaseConfig = Boolean(
			process.env.NEXT_PUBLIC_SUPABASE_URL &&
				process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
		);

		if (!isDevFallbackUser && hasSupabaseConfig) {
			const supabase = await createServerSupabaseClient();
			const { error: authError } = await supabase.auth.signInWithPassword({
				email: user.email,
				password,
			});
			if (authError) {
				return NextResponse.json(
					{ error: "Incorrect password. Data reset cancelled." },
					{ status: 401 },
				);
			}
		} else {
			const expectedPassword =
				process.env.ADMIN_RESET_PASSWORD || "cmwte4so77@";
			if (password !== expectedPassword) {
				return NextResponse.json(
					{ error: "Incorrect password. Data reset cancelled." },
					{ status: 401 },
				);
			}
		}

		const removed = await workspaceAdminService.resetWorkspaceData(
			user.id,
			workspace.id,
		);

		return NextResponse.json({
			reset: true,
			removed,
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};
