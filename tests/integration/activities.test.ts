import { describe, expect, it } from "vitest";
import {
	activityService,
	clientService,
	paymentService,
} from "@/server/services";

describe("Workspace Activities Feed", () => {
	const adminId = "usr-admin";
	const memberId = "usr-member";
	const workspaceId = "ws-teamflow-core";

	it("returns workspace activities including payment events for admins", async () => {
		await paymentService.createObligation(adminId, workspaceId, {
			payerName: "Seed Check Client",
			payeeName: "TeamFlow Studio",
			agreedAmount: "10000.00",
		});
		const activities = await activityService.listActivities(
			adminId,
			workspaceId,
		);
		expect(Array.isArray(activities)).toBe(true);
		expect(activities.length).toBeGreaterThanOrEqual(1);
		expect(activities.some((a) => a.entityType === "payment")).toBe(true);
	});

	it("excludes payment activities for standard team members", async () => {
		const activities = await activityService.listActivities(
			memberId,
			workspaceId,
		);
		expect(Array.isArray(activities)).toBe(true);
		expect(activities.some((a) => a.entityType === "payment")).toBe(false);

		const paymentOnly = await activityService.listActivities(
			memberId,
			workspaceId,
			{ entityType: "payment" },
		);
		expect(paymentOnly).toEqual([]);
	});

	it("filters activities by entityType and records new client creations", async () => {
		await clientService.createClient(adminId, workspaceId, {
			name: "Activity Tracked Client",
			contactNumber: "+977-9800001234",
			panNumber: "405060708",
			password: "TrackPassword#1",
		});

		const clientActivities = await activityService.listActivities(
			adminId,
			workspaceId,
			{ entityType: "client" },
		);
		expect(clientActivities.length).toBeGreaterThanOrEqual(1);
		expect(
			clientActivities.some(
				(a) =>
					a.action === "created_client" &&
					a.metadata?.name === "Activity Tracked Client",
			),
		).toBe(true);
	});

	it("allows creating custom activities linked to a client and filters by clientId", async () => {
		const client = await clientService.createClient(adminId, workspaceId, {
			name: "Linked Activity Client",
			contactNumber: "+977-9800005678",
			panNumber: "708090102",
			password: "LinkedPassword#1",
		});

		const customAct = await activityService.createActivity(
			memberId,
			workspaceId,
			{
				title: "Completed PAN verification call",
				category: "client_call",
				notes: "Client confirmed registration number over phone.",
				clientId: client.id,
			},
		);

		expect(customAct.id).toBeDefined();
		expect(customAct.action).toBe("custom_activity");
		expect(customAct.clientId).toBe(client.id);
		expect(customAct.client?.name).toBe("Linked Activity Client");

		const clientFeed = await activityService.listActivities(
			memberId,
			workspaceId,
			{ clientId: client.id },
		);
		expect(clientFeed.length).toBe(2); // created_client + custom_activity
		expect(
			clientFeed.some(
				(a) => a.metadata?.title === "Completed PAN verification call",
			),
		).toBe(true);

		const updatedClient = await clientService.getClient(
			adminId,
			workspaceId,
			client.id,
		);
		expect(updatedClient?.activityCount).toBe(2);
	});

	it("validates required title when creating a custom activity", async () => {
		await expect(
			activityService.createActivity(adminId, workspaceId, {
				title: "   ",
				category: "general",
			}),
		).rejects.toThrow("Activity title is required.");
	});

	it("defaults metadata.isCompleted to true on creation and toggles it", async () => {
		const created = await activityService.createActivity(adminId, workspaceId, {
			title: "Monthly VAT Return",
			category: "monthly",
		});
		expect(created.metadata?.isCompleted).toBe(true);

		const reverted = await activityService.toggleActivityComplete(
			adminId,
			workspaceId,
			created.id,
			false,
		);
		expect(reverted.metadata?.isCompleted).toBe(false);

		const completed = await activityService.toggleActivityComplete(
			adminId,
			workspaceId,
			created.id,
			true,
		);
		expect(completed.metadata?.isCompleted).toBe(true);
	});

	it("expands legacy All Clients custom activity into per-client activities", async () => {
		await activityService.createActivity(adminId, workspaceId, {
			title: "All Clients",
			category: "monthly",
		});

		const list = await activityService.listActivities(adminId, workspaceId);
		const allClientsRows = list.filter(
			(a) =>
				a.action === "custom_activity" &&
				!a.clientId &&
				a.metadata?.title === "All Clients",
		);
		expect(allClientsRows.length).toBe(0);

		const monthlyClientRows = list.filter(
			(a) =>
				a.action === "custom_activity" &&
				a.metadata?.category === "monthly" &&
				a.clientId !== null,
		);
		expect(monthlyClientRows.length).toBeGreaterThanOrEqual(2);
	});
});
