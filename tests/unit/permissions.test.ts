import { describe, expect, it } from "vitest";
import {
	canInitiateTransfer,
	canManageFinancials,
	canManageMembers,
	canManageProjects,
	canManageWorkspace,
	canRespondToTransfer,
	canViewFinancials,
} from "@/server/permissions";
import type { Task, TaskTransfer } from "@/types";

describe("permissions system", () => {
	const ownerContext = {
		userId: "u-owner",
		workspaceId: "ws-1",
		role: "owner" as const,
	};
	const adminContext = {
		userId: "u-admin",
		workspaceId: "ws-1",
		role: "admin" as const,
	};
	const memberContext = {
		userId: "u-member",
		workspaceId: "ws-1",
		role: "member" as const,
	};
	const outsiderContext = {
		userId: "u-outsider",
		workspaceId: "ws-2",
		role: "member" as const,
	};

	it("enforces workspace management to owner only", () => {
		expect(canManageWorkspace(ownerContext)).toBe(true);
		expect(canManageWorkspace(adminContext)).toBe(false);
		expect(canManageWorkspace(memberContext)).toBe(false);
	});

	it("enforces member and project management to owners and admins", () => {
		expect(canManageMembers(ownerContext)).toBe(true);
		expect(canManageMembers(adminContext)).toBe(true);
		expect(canManageMembers(memberContext)).toBe(false);

		expect(canManageProjects(ownerContext)).toBe(true);
		expect(canManageProjects(adminContext)).toBe(true);
		expect(canManageProjects(memberContext)).toBe(false);
	});

	it("enforces financial management to owners and admins", () => {
		expect(canManageFinancials(ownerContext)).toBe(true);
		expect(canManageFinancials(adminContext)).toBe(true);
		expect(canManageFinancials(memberContext)).toBe(false);
	});

	it("allows members to view financials only for their own assigned task", () => {
		const ownTask = {
			workspaceId: "ws-1",
			assigneeId: "u-member",
		} as Task;
		const otherTask = {
			workspaceId: "ws-1",
			assigneeId: "u-other",
		} as Task;

		expect(canViewFinancials(memberContext, ownTask)).toBe(true);
		expect(canViewFinancials(memberContext, otherTask)).toBe(false);
		expect(canViewFinancials(adminContext, otherTask)).toBe(true);
	});

	it("checks task transfer eligibility properly", () => {
		const activeTask: Pick<
			Task,
			"workspaceId" | "assigneeId" | "status" | "archivedAt"
		> = {
			workspaceId: "ws-1",
			assigneeId: "u-member",
			status: "in_progress",
			archivedAt: null,
		};
		const doneTask = { ...activeTask, status: "done" as const };
		const archivedTask = { ...activeTask, archivedAt: "2026-01-01T00:00:00Z" };

		expect(canInitiateTransfer(memberContext, activeTask)).toBe(true);
		expect(canInitiateTransfer(outsiderContext, activeTask)).toBe(false);
		expect(canInitiateTransfer(memberContext, doneTask)).toBe(false);
		expect(canInitiateTransfer(memberContext, archivedTask)).toBe(false);
	});

	it("allows only recipient or admins to respond to transfers", () => {
		const transfer: Pick<TaskTransfer, "workspaceId" | "toUserId" | "status"> =
			{
				workspaceId: "ws-1",
				toUserId: "u-member",
				status: "pending",
			};

		expect(canRespondToTransfer(memberContext, transfer)).toBe(true);
		expect(canRespondToTransfer(adminContext, transfer)).toBe(true);

		const otherMember = {
			userId: "u-other",
			workspaceId: "ws-1",
			role: "member" as const,
		};
		expect(canRespondToTransfer(otherMember, transfer)).toBe(false);
	});
});
