import { NextResponse } from "next/server";
import { getErrorStatusCode } from "@/server/auth/errors";
import { getSessionContext } from "@/server/auth/session";
import { taskService } from "@/server/services";

export const PATCH = async (
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) => {
	try {
		const { id } = await params;
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const { status, position } = await request.json();
		const updated = await taskService.updateTaskStatus(
			user.id,
			workspace.id,
			id,
			status,
			position || 0,
		);
		return NextResponse.json(updated);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};

export const POST = PATCH;
