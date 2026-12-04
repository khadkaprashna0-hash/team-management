import { describe, expect, it } from "vitest";
import {
	activityService,
	clientService,
	paymentService,
	workspaceAdminService,
} from "@/server/services";

describe("Workspace Backup and Reset", () => {
	const adminId = "usr-admin";
	const memberId = "usr-member";
	const workspaceId = "ws-teamflow-core";

	it("blocks standard team members from backing up or resetting workspace data", async () => {
		await expect(
			workspaceAdminService.exportBackup(memberId, workspaceId),
		).rejects.toThrow("Forbidden");

		await expect(
			workspaceAdminService.resetWorkspaceData(memberId, workspaceId),
		).rejects.toThrow("Forbidden");
	});

	it("exports a full workspace backup and resets operational data while preserving workspace", async () => {
		const client = await clientService.createClient(adminId, workspaceId, {
			name: "Backup Test Client",
			contactNumber: "+977-9800001122",
			panNumber: "321654987",
			password: "ClientPass#1",
		});

		await activityService.createActivity(adminId, workspaceId, {
			title: client.name,
			category: "monthly",
			clientId: client.id,
		});

		await paymentService.createObligation(adminId, workspaceId, {
			clientId: client.id,
			payerName: client.name,
			payeeName: "TeamFlow Studio",
			agreedAmount: "5000.00",
		});

		const backup = await workspaceAdminService.exportBackup(
			adminId,
			workspaceId,
		);
		expect(backup.workspace?.id).toBe(workspaceId);
		expect(backup.clients.some((c) => c.id === client.id)).toBe(true);
		expect(backup.activities.length).toBeGreaterThanOrEqual(1);
		expect(backup.paymentObligations.length).toBeGreaterThanOrEqual(1);

		await workspaceAdminService.resetWorkspaceData(adminId, workspaceId);

		const remainingClients = await clientService.listClients(
			adminId,
			workspaceId,
		);
		const remainingActivities = await activityService.listActivities(
			adminId,
			workspaceId,
		);
		const remainingObligations = await paymentService.listObligations(
			adminId,
			workspaceId,
		);

		expect(remainingClients).toEqual([]);
		expect(remainingActivities).toEqual([]);
		expect(remainingObligations).toEqual([]);

		// Workspace and admin access remain intact after reset
		const postResetBackup = await workspaceAdminService.exportBackup(
			adminId,
			workspaceId,
		);
		expect(postResetBackup.workspace?.id).toBe(workspaceId);
	});
});
