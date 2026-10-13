import { NextResponse } from "next/server";
import { getSessionContext } from "@/server/auth/session";
import { notificationService } from "@/server/services";

export const GET = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const notifications = await notificationService.listNotifications(
			user.id,
			workspace.id,
		);
		return NextResponse.json(notifications);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};

export const POST = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const { notificationId, markAll } = await request.json();
		if (markAll) {
			const count = await notificationService.markAllAsRead(
				user.id,
				workspace.id,
			);
			return NextResponse.json({ count });
		}
		const ok = await notificationService.markAsRead(user.id, notificationId);
		return NextResponse.json({ success: ok });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};
