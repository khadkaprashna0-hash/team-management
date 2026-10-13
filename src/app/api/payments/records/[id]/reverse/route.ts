import { NextResponse } from "next/server";
import { getErrorStatusCode } from "@/server/auth/errors";
import { getSessionContext } from "@/server/auth/session";
import { paymentService } from "@/server/services";

export const POST = async (
	request: Request,
	{ params }: { params: Promise<{ id: string }> },
) => {
	try {
		const { id: recordId } = await params;
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const { reason } = await request.json();
		const reversed = await paymentService.reversePayment(
			user.id,
			workspace.id,
			recordId,
			reason || "Manual adjustment",
		);
		return NextResponse.json(reversed);
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};
