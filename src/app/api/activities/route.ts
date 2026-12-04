import { NextResponse } from "next/server";
import { getErrorStatusCode } from "@/server/auth/errors";
import { getSessionContext } from "@/server/auth/session";
import { activityService } from "@/server/services";

export const GET = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const entityType = searchParams.get("entityType") || undefined;
		const clientId = searchParams.get("clientId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const activities = await activityService.listActivities(
			user.id,
			workspace.id,
			{ entityType, clientId },
		);
		return NextResponse.json(activities);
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
		const activity = await activityService.createActivity(
			user.id,
			workspace.id,
			body,
		);
		return NextResponse.json(activity, { status: 201 });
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
		const activityId = searchParams.get("id") || undefined;
		if (!activityId) {
			return NextResponse.json(
				{ error: "Activity ID is required." },
				{ status: 400 },
			);
		}
		const body = await request.json();
		const isCompleted = Boolean(body?.isCompleted);
		const { user, workspace } = await getSessionContext(requestedWs);
		const updated = await activityService.toggleActivityComplete(
			user.id,
			workspace.id,
			activityId,
			isCompleted,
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
		const activityId = searchParams.get("id") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		if (activityId) {
			const deleted = await activityService.deleteActivity(
				user.id,
				workspace.id,
				activityId,
			);
			return NextResponse.json({ deleted });
		}

		const clearedCount = await activityService.clearActivities(
			user.id,
			workspace.id,
		);
		return NextResponse.json({ clearedCount });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};
