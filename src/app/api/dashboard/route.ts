import { NextResponse } from "next/server";
import { getErrorStatusCode } from "@/server/auth/errors";
import { getSessionContext } from "@/server/auth/session";
import { dashboardService } from "@/server/services";

export const GET = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const metrics = await dashboardService.getDashboard(user.id, workspace.id);
		return NextResponse.json(metrics);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};
