import { NextResponse } from "next/server";
import { getErrorStatusCode } from "@/server/auth/errors";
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

export const PATCH = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const body = await request.json();
		const updated = await workspaceService.updateWorkspace(
			user.id,
			workspace.id,
			{
				name: body.name,
				appName: body.appName,
				logoUrl: body.logoUrl,
				slug: body.slug,
				currency: body.currency,
			},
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
