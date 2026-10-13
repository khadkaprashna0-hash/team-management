import { describe, expect, it } from "vitest";
import {
	paymentService,
	projectService,
	taskService,
	transferService,
} from "@/server/services";

describe("Services Integration Tests", () => {
	const ownerId = "usr-admin";
	const memberId = "usr-member";
	const workspaceId = "ws-teamflow-core";

	describe("Task and Transfer Workflows", () => {
		it("creates, retrieves, and transfers a task end-to-end", async () => {
			// 1. Create a task assigned to member
			const created = await taskService.createTask(ownerId, workspaceId, {
				title: "Implement Realtime Dashboard Sync",
				description: "Verify optimistic websocket updates and fallbacks.",
				status: "in_progress",
				priority: "high",
				assigneeId: memberId,
			});

			expect(created.id).toBeDefined();
			expect(created.title).toBe("Implement Realtime Dashboard Sync");
			expect(created.assigneeId).toBe(memberId);

			// 2. Member initiates transfer to Admin
			const transfer = await transferService.requestTransfer(
				memberId,
				workspaceId,
				created.id,
				ownerId,
				"Need Admin to review and accept handover.",
			);

			expect(transfer.status).toBe("pending");
			expect(transfer.toUserId).toBe(ownerId);
			expect(transfer.fromUserId).toBe(memberId);

			// 3. Prevent duplicate transfer while pending
			await expect(
				transferService.requestTransfer(
					memberId,
					workspaceId,
					created.id,
					ownerId,
				),
			).rejects.toThrow("already has a pending transfer");

			// 4. Prevent unauthorized member from accepting (cannot accept outgoing transfer)
			await expect(
				transferService.respondToTransfer(
					memberId, // Member is not the recipient
					workspaceId,
					transfer.id,
					"accept",
				),
			).rejects.toThrow("Forbidden");

			// 5. Admin accepts the transfer
			const accepted = await transferService.respondToTransfer(
				ownerId,
				workspaceId,
				transfer.id,
				"accept",
			);

			expect(accepted.status).toBe("accepted");

			// 6. Verify task assignee is now atomically updated to Admin
			const updatedTask = await taskService.getTask(
				ownerId,
				workspaceId,
				created.id,
			);
			expect(updatedTask?.assigneeId).toBe(ownerId);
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
			const _sub2 = await taskService.addSubtask(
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
				paymentService.listObligations(memberId, workspaceId),
			).rejects.toThrow("Forbidden");
		});
	});

	describe("Role-Based Access Control (Admin vs Team Member)", () => {
		it("enforces project permissions: admin can create/delete; member is forbidden", async () => {
			// Member cannot create project
			await expect(
				projectService.createProject(memberId, workspaceId, {
					name: "Unauthorized Project",
				}),
			).rejects.toThrow("Forbidden: Only administrators can create projects.");

			// Admin can create project
			const project = await projectService.createProject(ownerId, workspaceId, {
				name: "Mobile App Initiative",
				description: "Client mobile client build",
				memberIds: [memberId],
			});
			expect(project.id).toBeDefined();
			expect(project.memberIds).toContain(memberId);

			// Member can view project because they are assigned
			const memberProjects = await projectService.listProjects(
				memberId,
				workspaceId,
			);
			expect(memberProjects.some((p) => p.id === project.id)).toBe(true);

			// Member cannot delete project
			await expect(
				projectService.deleteProject(memberId, workspaceId, project.id),
			).rejects.toThrow("Forbidden: Only administrators can delete projects.");

			// Admin can delete project
			const deleted = await projectService.deleteProject(
				ownerId,
				workspaceId,
				project.id,
			);
			expect(deleted).toBe(true);
		});

		it("enforces task permissions: member cannot create/delete; can only update assigned status", async () => {
			// Member cannot create task
			await expect(
				taskService.createTask(memberId, workspaceId, {
					title: "Unauthorized Task",
					priority: "low",
				}),
			).rejects.toThrow("Forbidden: Only administrators can create tasks.");

			// Admin creates task assigned to Member
			const task = await taskService.createTask(ownerId, workspaceId, {
				title: "Security Hardening",
				assigneeId: memberId,
				priority: "urgent",
			});
			expect(task.id).toBeDefined();

			// Member can update their own task status
			const updatedStatus = await taskService.updateTaskStatus(
				memberId,
				workspaceId,
				task.id,
				"in_progress",
			);
			expect(updatedStatus?.status).toBe("in_progress");

			// Member cannot reassign task
			await expect(
				taskService.updateTask(memberId, workspaceId, task.id, {
					assigneeId: "usr-other",
				}),
			).rejects.toThrow("Forbidden: Team members cannot reassign tasks.");

			// Member cannot delete task
			await expect(
				taskService.deleteTask(memberId, workspaceId, task.id),
			).rejects.toThrow("Forbidden: Only administrators can delete tasks.");

			// Admin can delete task
			const deleted = await taskService.deleteTask(
				ownerId,
				workspaceId,
				task.id,
			);
			expect(deleted).toBe(true);
		});

		it("completely denies team member access to financial APIs and obligations", async () => {
			await expect(
				paymentService.listObligations(memberId, workspaceId),
			).rejects.toThrow("Forbidden");

			await expect(
				paymentService.createObligation(memberId, workspaceId, {
					taskId: "task-1",
					payerName: "Client",
					payeeName: "Agency",
					agreedAmount: "10000.00",
				}),
			).rejects.toThrow("Forbidden");

			await expect(
				paymentService.recordPayment(memberId, workspaceId, {
					obligationId: "ob-1",
					amount: "5000.00",
					paymentDate: new Date().toISOString(),
					paymentMethod: "bank_transfer",
				}),
			).rejects.toThrow("Forbidden");
		});
	});
});
