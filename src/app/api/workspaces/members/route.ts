import { NextResponse } from "next/server";
import { getErrorStatusCode } from "@/server/auth/errors";
import { getSessionContext } from "@/server/auth/session";
import { workspaceService } from "@/server/services";

export const GET = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const members = await workspaceService.listMembers(user.id, workspace.id);
		return NextResponse.json(members);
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
		const member = await workspaceService.inviteMember(
			user.id,
			workspace.id,
			body.email,
			body.role,
			body.fullName,
		);
		return NextResponse.json(member, { status: 201 });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};

export const PATCH = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const body = await request.json();
		const updated = await workspaceService.updateMemberDetails(
			user.id,
			workspace.id,
			body.targetUserId,
			{
				fullName: body.fullName,
				email: body.email,
				jobTitle: body.jobTitle,
				phoneNumber: body.phoneNumber,
				role: body.role,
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

export const DELETE = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		let targetUserId = searchParams.get("targetUserId") || "";
		if (!targetUserId) {
			const body = await request.json().catch(() => ({}));
			targetUserId = body?.targetUserId || "";
		}
		if (!targetUserId) {
			return NextResponse.json(
				{ error: "Target user ID is required." },
				{ status: 400 },
			);
		}
		const { user, workspace } = await getSessionContext(requestedWs);
		const deleted = await workspaceService.removeMember(
			user.id,
			workspace.id,
			targetUserId,
		);
		return NextResponse.json({ deleted });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};
