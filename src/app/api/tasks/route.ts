import { NextResponse } from "next/server";
import { getErrorStatusCode } from "@/server/auth/errors";
import { getSessionContext } from "@/server/auth/session";
import { taskService } from "@/server/services";
import type { TaskStatus } from "@/types";

export const GET = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const projectId = searchParams.get("projectId") || undefined;
		const assigneeId = searchParams.get("assigneeId") || undefined;
		const status = (searchParams.get("status") as TaskStatus) || undefined;
		const priority = searchParams.get("priority") || undefined;
		const search = searchParams.get("search") || undefined;

		const { user, workspace } = await getSessionContext(requestedWs);
		const tasks = await taskService.listTasks(user.id, workspace.id, {
			projectId,
			assigneeId,
			status,
			priority,
			search,
		});
		return NextResponse.json(tasks);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};

export const POST = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const body = await request.json();
		const task = await taskService.createTask(user.id, workspace.id, body);
		return NextResponse.json(task, { status: 201 });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};
