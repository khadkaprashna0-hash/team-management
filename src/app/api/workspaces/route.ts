import { NextResponse } from "next/server";
import { getSessionContext } from "@/server/auth/session";
import { workspaceService } from "@/server/services";

export const GET = async () => {
	try {
		const { user } = await getSessionContext();
		const workspaces = await workspaceService.getUserWorkspaces(user.id);
		return NextResponse.json(workspaces);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};

export const POST = async (request: Request) => {
	try {
		const { user } = await getSessionContext();
		const body = await request.json();
		const workspace = await workspaceService.createWorkspace(user.id, body);
		return NextResponse.json(workspace, { status: 201 });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};
