import { describe, expect, it } from "vitest";
import { paymentService } from "@/server/services";

describe("Payment Obligation Management", () => {
	const adminId = "usr-admin";
	const memberId = "usr-member";
	const workspaceId = "ws-teamflow-core";

	it("allows administrators to update and delete payment obligations", async () => {
		const ob = await paymentService.createObligation(adminId, workspaceId, {
			taskId: "task-admin-1",
			payerName: "Test Client Corp",
			payeeName: "TeamFlow Studio",
			agreedAmount: "50000.00",
			notes: "Initial retainer",
		});

		const updated = await paymentService.updateObligation(
			adminId,
			workspaceId,
			ob.id,
			{
				payerName: "Test Client Corp Ltd",
				agreedAmount: "65000.00",
				notes: "Updated scope retainer",
			},
		);
		expect(updated.payerName).toBe("Test Client Corp Ltd");
		expect(updated.agreedAmount).toBe("65000.00");

		// Record partial payment of 20000
		await paymentService.recordPayment(adminId, workspaceId, {
			obligationId: ob.id,
			amount: "20000.00",
			paymentDate: new Date().toISOString(),
			paymentMethod: "bank_transfer",
		});

		// Reject lowering agreedAmount below settled amount (20000)
		await expect(
			paymentService.updateObligation(adminId, workspaceId, ob.id, {
				agreedAmount: "15000.00",
			}),
		).rejects.toThrow(
			"Agreed amount cannot be less than the total already settled.",
		);

		// Delete obligation
		const deleted = await paymentService.deleteObligation(
			adminId,
			workspaceId,
			ob.id,
		);
		expect(deleted).toBe(true);

		const fetched = await paymentService.getObligation(
			adminId,
			workspaceId,
			ob.id,
		);
		expect(fetched).toBeNull();
	});

	it("prevents members from updating or deleting payment obligations", async () => {
		await expect(
			paymentService.updateObligation(memberId, workspaceId, "ob-seed-1", {
				payerName: "Hacked",
			}),
		).rejects.toThrow("Forbidden: Cannot update payment obligations.");

		await expect(
			paymentService.deleteObligation(memberId, workspaceId, "ob-seed-1"),
		).rejects.toThrow("Forbidden: Cannot delete payment obligations.");
	});

	it("supports client-level obligations with half paid (50%) and full paid (100%) settlements", async () => {
		const ob = await paymentService.createObligation(adminId, workspaceId, {
			clientId: "client-seed-1",
			payerName: "Himalayan Tech Innovations Pvt. Ltd.",
			payeeName: "TeamFlow Studio",
			agreedAmount: "100000.00",
			notes: "Client retainer",
		});

		expect(ob.clientId).toBe("client-seed-1");
		expect(ob.taskId).toBeNull();

		// Half Paid (50%)
		await paymentService.recordPayment(adminId, workspaceId, {
			obligationId: ob.id,
			amount: "50000.00",
			paymentDate: new Date().toISOString(),
			paymentMethod: "bank_transfer",
			notes: "Half payment (50%)",
		});

		const afterHalf = await paymentService.getObligation(
			adminId,
			workspaceId,
			ob.id,
		);
		expect(afterHalf?.status).toBe("partially_paid");
		expect(afterHalf?.totalPaid).toBe("50000.00");
		expect(afterHalf?.outstandingBalance).toBe("50000.00");

		// Full Paid (remaining 50%)
		await paymentService.recordPayment(adminId, workspaceId, {
			obligationId: ob.id,
			amount: "50000.00",
			paymentDate: new Date().toISOString(),
			paymentMethod: "bank_transfer",
			notes: "Full payment settlement",
		});

		const afterFull = await paymentService.getObligation(
			adminId,
			workspaceId,
			ob.id,
		);
		expect(afterFull?.status).toBe("paid");
		expect(afterFull?.totalPaid).toBe("100000.00");
		expect(afterFull?.outstandingBalance).toBe("0.00");
	});
});
