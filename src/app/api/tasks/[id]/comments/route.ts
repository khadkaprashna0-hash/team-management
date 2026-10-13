import { NextResponse } from "next/server";
import { getSessionContext } from "@/server/auth/session";
import { taskService } from "@/server/services";

export const GET = async (
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) => {
	try {
		const { id: taskId } = await params;
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const comments = await taskService.getComments(
			user.id,
			workspace.id,
			taskId,
		);
		return NextResponse.json(comments);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};

export const POST = async (
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) => {
	try {
		const { id: taskId } = await params;
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const { content } = await request.json();
		const comment = await taskService.addComment(
			user.id,
			workspace.id,
			taskId,
			content,
		);
		return NextResponse.json(comment, { status: 201 });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};
