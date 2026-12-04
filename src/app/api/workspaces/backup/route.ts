import { NextResponse } from "next/server";
import { getErrorStatusCode } from "@/server/auth/errors";
import { getSessionContext } from "@/server/auth/session";
import { workspaceAdminService } from "@/server/services";

export const GET = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const backup = await workspaceAdminService.exportBackup(
			user.id,
			workspace.id,
		);

		const filename = `teamflow-backup-${new Date().toISOString().split("T")[0]}.json`;
		return new NextResponse(JSON.stringify(backup, null, 2), {
			status: 200,
			headers: {
				"Content-Type": "application/json; charset=utf-8",
				"Content-Disposition": `attachment; filename="${filename}"`,
			},
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};
