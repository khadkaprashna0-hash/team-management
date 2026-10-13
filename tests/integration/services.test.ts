import { describe, expect, it } from "vitest";
import {
	paymentService,
	taskService,
	transferService,
	workspaceService,
} from "@/server/services";

describe("Services Integration Tests", () => {
	const ownerId = "usr-alex-owner";
	const memberElenaId = "usr-elena-member";
	const memberDavidId = "usr-david-member";
	const workspaceId = "ws-teamflow-core";

	describe("Task and Transfer Workflows", () => {
		it("creates, retrieves, and transfers a task end-to-end", async () => {
			// 1. Create a task
			const created = await taskService.createTask(ownerId, workspaceId, {
				title: "Implement Realtime Dashboard Sync",
				description: "Verify optimistic websocket updates and fallbacks.",
				status: "in_progress",
				priority: "high",
				assigneeId: memberElenaId,
			});

			expect(created.id).toBeDefined();
			expect(created.title).toBe("Implement Realtime Dashboard Sync");
			expect(created.assigneeId).toBe(memberElenaId);

			// 2. Elena initiates transfer to David
			const transfer = await transferService.requestTransfer(
				memberElenaId,
				workspaceId,
				created.id,
				memberDavidId,
				"David specializes in sync engines.",
			);

			expect(transfer.status).toBe("pending");
			expect(transfer.toUserId).toBe(memberDavidId);
			expect(transfer.fromUserId).toBe(memberElenaId);

			// 3. Prevent duplicate transfer while pending
			await expect(
				transferService.requestTransfer(
					memberElenaId,
					workspaceId,
					created.id,
					ownerId,
				),
			).rejects.toThrow("already has a pending transfer");

			// 4. Prevent unauthorized member from accepting
			await expect(
				transferService.respondToTransfer(
					memberElenaId, // Elena cannot accept her own outgoing transfer
					workspaceId,
					transfer.id,
					"accept",
				),
			).rejects.toThrow("Forbidden");

			// 5. David accepts the transfer
			const accepted = await transferService.respondToTransfer(
				memberDavidId,
				workspaceId,
				transfer.id,
				"accept",
			);

			expect(accepted.status).toBe("accepted");

			// 6. Verify task assignee is now atomically updated to David
			const updatedTask = await taskService.getTask(
				ownerId,
				workspaceId,
				created.id,
			);
			expect(updatedTask?.assigneeId).toBe(memberDavidId);
		});

		it("manages subtasks and computes progress accurately", async () => {
			const task = await taskService.createTask(ownerId, workspaceId, {
				title: "Subtask Progress Test",
				status: "todo",
			});

			const sub1 = await taskService.addSubtask(
				ownerId,
				workspaceId,
				task.id,
				"Step 1",
			);
			const sub2 = await taskService.addSubtask(
				ownerId,
				workspaceId,
				task.id,
				"Step 2",
			);

			await taskService.toggleSubtask(ownerId, workspaceId, sub1.id, true);

			const fetched = await taskService.getTask(ownerId, workspaceId, task.id);
			expect(fetched?.subtasks?.length).toBe(2);
			expect(fetched?.subtaskProgress).toBe(50);
		});
	});

	describe("Payment Ledger Workflows", () => {
		it("creates obligation, records partial payment, and enforces limits", async () => {
			const task = await taskService.createTask(ownerId, workspaceId, {
				title: "Financial Ledger Integration Task",
			});

			// 1. Create obligation for NPR 20,000.00
			const obligation = await paymentService.createObligation(
				ownerId,
				workspaceId,
				{
					taskId: task.id,
					payerName: "Client Global Corp",
					payeeName: "TeamFlow Agency",
					agreedAmount: "20000.00",
					notes: "Initial deposit 50%, remaining upon completion",
				},
			);

			expect(obligation.agreedAmount).toBe("20000.00");

			// 2. Record partial payment of 8,000.00
			const payment1 = await paymentService.recordPayment(
				ownerId,
				workspaceId,
				{
					obligationId: obligation.id,
					amount: "8000.00",
					paymentDate: new Date().toISOString(),
					paymentMethod: "bank_transfer",
					transactionReference: "TXN-001",
				},
			);

			expect(payment1.amount).toBe("8000.00");

			// 3. Inspect balance and status
			const summary = await paymentService.getObligation(
				ownerId,
				workspaceId,
				obligation.id,
			);
			expect(summary?.totalPaid).toBe("8000.00");
			expect(summary?.outstandingBalance).toBe("12000.00");
			expect(summary?.status).toBe("partially_paid");

			// 4. Attempting to record 15,000.00 should fail (exceeds 12,000.00 balance)
			await expect(
				paymentService.recordPayment(ownerId, workspaceId, {
					obligationId: obligation.id,
					amount: "15000.00",
					paymentDate: new Date().toISOString(),
					paymentMethod: "cash",
				}),
			).rejects.toThrow("exceeds outstanding balance");

			// 5. Reversing payment1 restores the balance
			await paymentService.reversePayment(
				ownerId,
				workspaceId,
				payment1.id,
				"Duplicate bank notification",
			);

			const afterReversal = await paymentService.getObligation(
				ownerId,
				workspaceId,
				obligation.id,
			);
			expect(afterReversal?.totalPaid).toBe("0.00");
			expect(afterReversal?.outstandingBalance).toBe("20000.00");
			expect(afterReversal?.status).toBe("unpaid");
		});

		it("blocks members without financial permission from viewing ledger", async () => {
			await expect(
				paymentService.listObligations(memberElenaId, workspaceId),
			).rejects.toThrow("Forbidden");
		});
	});
});
