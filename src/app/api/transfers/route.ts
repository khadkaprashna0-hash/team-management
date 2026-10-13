import { NextResponse } from "next/server";
import { getSessionContext } from "@/server/auth/session";
import { transferService } from "@/server/services";

export const GET = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const transfers = await transferService.listWorkspaceTransfers(
			user.id,
			workspace.id,
		);
		return NextResponse.json(transfers);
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

		const { taskId, toUserId, reason } = await request.json();
		const transfer = await transferService.requestTransfer(
			user.id,
			workspace.id,
			taskId,
			toUserId,
			reason,
		);
		return NextResponse.json(transfer, { status: 201 });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};
