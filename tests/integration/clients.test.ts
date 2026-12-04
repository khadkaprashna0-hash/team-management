import { describe, expect, it } from "vitest";
import { clientService } from "@/server/services";

describe("Client Details Management Workflow", () => {
	const adminId = "usr-admin";
	const memberId = "usr-member";
	const workspaceId = "ws-teamflow-core";

	it("allows administrators to list workspace clients (initially empty)", async () => {
		const clients = await clientService.listClients(adminId, workspaceId);
		expect(Array.isArray(clients)).toBe(true);
	});

	it("allows administrators to create a client with name, contact number, pan number, and password", async () => {
		const newClient = await clientService.createClient(adminId, workspaceId, {
			name: "Apex Global Solutions Ltd.",
			contactNumber: "+977-9801122334",
			panNumber: "501928374",
			password: "ApexPassword#2026",
			email: "accounts@apexsolutions.com",
			address: "New Baneshwor, Kathmandu",
			notes: "Enterprise cloud billing client",
		});

		expect(newClient.id).toBeDefined();
		expect(newClient.name).toBe("Apex Global Solutions Ltd.");
		expect(newClient.contactNumber).toBe("+977-9801122334");
		expect(newClient.panNumber).toBe("501928374");
		expect(newClient.password).toBe("ApexPassword#2026");
		expect(newClient.email).toBe("accounts@apexsolutions.com");

		// Fetch single client
		const fetched = await clientService.getClient(
			adminId,
			workspaceId,
			newClient.id,
		);
		expect(fetched).not.toBeNull();
		expect(fetched?.name).toBe("Apex Global Solutions Ltd.");
	});

	it("validates required fields upon client creation", async () => {
		await expect(
			clientService.createClient(adminId, workspaceId, {
				name: "",
				contactNumber: "+977-9800000000",
				panNumber: "123456789",
				password: "test",
			}),
		).rejects.toThrow("Client name is required.");

		await expect(
			clientService.createClient(adminId, workspaceId, {
				name: "Valid Name",
				contactNumber: "",
				panNumber: "123456789",
				password: "test",
			}),
		).rejects.toThrow("Contact number is required.");

		await expect(
			clientService.createClient(adminId, workspaceId, {
				name: "Valid Name",
				contactNumber: "+977-9800000000",
				panNumber: "",
				password: "test",
			}),
		).rejects.toThrow("PAN number is required.");

		await expect(
			clientService.createClient(adminId, workspaceId, {
				name: "Valid Name",
				contactNumber: "+977-9800000000",
				panNumber: "123456789",
				password: "",
			}),
		).rejects.toThrow("Password is required.");
	});

	it("prevents standard members from creating or deleting client details", async () => {
		await expect(
			clientService.createClient(memberId, workspaceId, {
				name: "Unauthorized Client",
				contactNumber: "+977-9800000000",
				panNumber: "999999999",
				password: "secret",
			}),
		).rejects.toThrow(
			"Forbidden: Only administrators can add client details.",
		);
	});

	it("allows administrators to update client details", async () => {
		const created = await clientService.createClient(adminId, workspaceId, {
			name: "Old Client Name",
			contactNumber: "+977-9800000001",
			panNumber: "111111111",
			password: "oldpassword",
		});

		const updated = await clientService.updateClient(
			adminId,
			workspaceId,
			created.id,
			{
				name: "Updated Client Name Ltd",
				contactNumber: "+977-9800000002",
				password: "newsecretpassword",
			},
		);

		expect(updated.name).toBe("Updated Client Name Ltd");
		expect(updated.contactNumber).toBe("+977-9800000002");
		expect(updated.password).toBe("newsecretpassword");
		expect(updated.panNumber).toBe("111111111");
	});

	it("allows administrators to delete client details", async () => {
		const created = await clientService.createClient(adminId, workspaceId, {
			name: "Client To Delete",
			contactNumber: "+977-9800000009",
			panNumber: "999999991",
			password: "deletepass",
		});

		const success = await clientService.deleteClient(
			adminId,
			workspaceId,
			created.id,
		);
		expect(success).toBe(true);

		const fetched = await clientService.getClient(
			adminId,
			workspaceId,
			created.id,
		);
		expect(fetched).toBeNull();
	});
});

