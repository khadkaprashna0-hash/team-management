import { NextResponse } from "next/server";
import { getSessionContext } from "@/server/auth/session";
import { userRepository, workspaceRepository } from "@/server/repositories";

export const GET = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const activeUser =
			(await userRepository.recordPresence(user.id, "heartbeat")) || user;

		const membership = await workspaceRepository.getMember(
			workspace.id,
			activeUser.id,
		);

		const role = membership?.role || "member";
		const isAdmin = role === "owner" || role === "admin";
		const isMember = role === "member";

		return NextResponse.json({
			user: activeUser,
			workspace,
			membership,
			role,
			isAdmin,
			isMember,
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 401 });
	}
};
