import { NextResponse } from "next/server";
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
		return NextResponse.json({ success: true, user: updated });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};
