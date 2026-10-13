import { NextResponse } from "next/server";
import { getSessionContext } from "@/server/auth/session";
import { taskService } from "@/server/services";

export const POST = async (
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) => {
	try {
		const { id: taskId } = await params;
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const { title } = await request.json();
		const subtask = await taskService.addSubtask(
			user.id,
			workspace.id,
			taskId,
			title,
		);
		return NextResponse.json(subtask, { status: 201 });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};

export const PATCH = async (
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) => {
	try {
		await params;
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const { subtaskId, isCompleted } = await request.json();
		const updated = await taskService.toggleSubtask(
			user.id,
			workspace.id,
			subtaskId,
			isCompleted,
		);
		return NextResponse.json(updated);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};
