import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const POST = async (request: Request) => {
	try {
		const { userId } = await request.json();
		const validUserId = userId === "usr-member" ? "usr-member" : "usr-admin";

		const cookieStore = await cookies();
		cookieStore.set("teamflow_active_user", validUserId, {
			path: "/",
			maxAge: 31536000,
			sameSite: "lax",
		});

		return NextResponse.json({ success: true, activeUserId: validUserId });
	} catch {
		return NextResponse.json(
			{ error: "Failed to switch user" },
			{ status: 400 },
		);
	}
};
