import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getSessionContext } from "@/server/auth/session";
import { userRepository } from "@/server/repositories";

export const POST = async (request: Request) => {
	try {
		const { user } = await getSessionContext();
		const body = await request.json().catch(() => ({}));
		const action =
			body?.action === "login" || body?.action === "logout"
				? body.action
				: "heartbeat";

		const updated = await userRepository.recordPresence(user.id, action);

		if (action === "logout") {
			const cookieStore = await cookies();
			cookieStore.delete("teamflow_active_user");
			try {
				if (
					process.env.NEXT_PUBLIC_SUPABASE_URL &&
					process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
				) {
					const supabase = await createServerSupabaseClient();
					await supabase.auth.signOut();
				}
			} catch {
				// Ignore Supabase signout errors in local mode
			}
		}

		return NextResponse.json({ success: true, user: updated });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};
