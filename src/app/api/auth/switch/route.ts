import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { userRepository } from "@/server/repositories";

export const POST = async (request: Request) => {
	try {
		const { userId } = await request.json();
		const validUserId = userId === "usr-member" ? "usr-member" : "usr-admin";

		const cookieStore = await cookies();
		const prevUserId = cookieStore.get("teamflow_active_user")?.value;
		if (
			(!prevUserId || prevUserId === "usr-admin") &&
			validUserId === "usr-member"
		) {
			return NextResponse.json(
				{ error: "Administrators cannot switch to a member account." },
				{ status: 403 },
			);
		}
		if (prevUserId && prevUserId !== validUserId) {
			await userRepository.recordPresence(prevUserId, "logout");
		}
		await userRepository.recordPresence(validUserId, "login");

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
