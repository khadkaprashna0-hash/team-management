import { NextResponse } from "next/server";
import { getErrorStatusCode } from "@/server/auth/errors";
import { getSessionContext } from "@/server/auth/session";
import { clientService } from "@/server/services";

export const GET = async (request: Request) => {
	try {
		const { searchParams } = new URL(request.url);
		const requestedWs = searchParams.get("workspaceId") || undefined;
		const { user, workspace } = await getSessionContext(requestedWs);

		const clients = await clientService.listClients(user.id, workspace.id);
		return NextResponse.json(clients);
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

		if (Array.isArray(body?.clients)) {
			const createdClients = [];
			const errors: string[] = [];
			for (let i = 0; i < body.clients.length; i++) {
				try {
					const created = await clientService.createClient(
						user.id,
						workspace.id,
						body.clients[i],
					);
					createdClients.push(created);
				} catch (err) {
					const msg = err instanceof Error ? err.message : "Invalid row";
					errors.push(`Row ${i + 1}: ${msg}`);
				}
			}
			return NextResponse.json(
				{
					createdCount: createdClients.length,
					clients: createdClients,
					errors,
				},
				{ status: 201 },
			);
		}

		const client = await clientService.createClient(
			user.id,
			workspace.id,
			body,
		);
		return NextResponse.json(client, { status: 201 });
	} catch (error) {
		const message = error instanceof Error ? error.message : "Internal error";
		return NextResponse.json(
			{ error: message },
			{ status: getErrorStatusCode(message) },
		);
	}
};

