import { NextResponse } from "next/server";
import { getSessionContext } from "@/server/auth/session";
import { transferService } from "@/server/services";

export const POST = async (
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) => {
	try {
		const { id: transferId } = await params;
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const { action } = await request.json(); // "accept" | "reject"
		const result = await transferService.respondToTransfer(
			user.id,
			workspace.id,
			transferId,
			action,
		);
		return NextResponse.json(result);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json({ error: message }, { status: 400 });
	}
};
