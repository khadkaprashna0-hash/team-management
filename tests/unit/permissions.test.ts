import { describe, expect, it } from "vitest";
import {
	canAssignTask,
	canCreateTask,
	canDeleteTask,
	canInitiateTransfer,
	canManageFinancials,
	canManageMembers,
	canManageProjects,
	canManageWorkspace,
	canRespondToTransfer,
	canUpdateTaskStatus,
	canViewFinancials,
	canViewProject,
	canViewTask,
	isMemberAssignedToProject,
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

	it("enforces financial management and visibility to owners and admins only", () => {
		expect(canManageFinancials(ownerContext)).toBe(true);
		expect(canManageFinancials(adminContext)).toBe(true);
		expect(canManageFinancials(memberContext)).toBe(false);

		const ownTask = {
			workspaceId: "ws-1",
			assigneeId: "u-member",
		} as Task;
		const otherTask = {
			workspaceId: "ws-1",
			assigneeId: "u-other",
		} as Task;

		// Members cannot view financials even for own task
		expect(canViewFinancials(memberContext, ownTask)).toBe(false);
		expect(canViewFinancials(memberContext, otherTask)).toBe(false);
		expect(canViewFinancials(adminContext, otherTask)).toBe(true);
		expect(canViewFinancials(ownerContext, otherTask)).toBe(true);
	});

	it("restricts task creation, deletion, and assignment to admins", () => {
		expect(canCreateTask(ownerContext)).toBe(true);
		expect(canCreateTask(adminContext)).toBe(true);
		expect(canCreateTask(memberContext)).toBe(false);

		expect(canDeleteTask(ownerContext)).toBe(true);
		expect(canDeleteTask(adminContext)).toBe(true);
		expect(canDeleteTask(memberContext)).toBe(false);

		expect(canAssignTask(ownerContext)).toBe(true);
		expect(canAssignTask(adminContext)).toBe(true);
		expect(canAssignTask(memberContext)).toBe(false);
	});

	it("allows members to update status and view only assigned tasks", () => {
		const ownTask = {
			workspaceId: "ws-1",
			assigneeId: "u-member",
		} as Task;
		const otherTask = {
			workspaceId: "ws-1",
			assigneeId: "u-other",
		} as Task;

		expect(canUpdateTaskStatus(memberContext, ownTask)).toBe(true);
		expect(canUpdateTaskStatus(memberContext, otherTask)).toBe(false);
		expect(canUpdateTaskStatus(adminContext, otherTask)).toBe(true);

		expect(canViewTask(memberContext, ownTask)).toBe(true);
		expect(canViewTask(memberContext, otherTask)).toBe(false);
		expect(canViewTask(adminContext, otherTask)).toBe(true);
	});

	it("verifies project membership and access control", () => {
		const assignedProject = {
			id: "proj-1",
			workspaceId: "ws-1",
			managerId: "u-admin",
			memberIds: ["u-member"],
		};
		const unassignedProject = {
			id: "proj-2",
			workspaceId: "ws-1",
			managerId: "u-admin",
			memberIds: [],
		};

		expect(isMemberAssignedToProject("u-member", assignedProject)).toBe(true);
		expect(isMemberAssignedToProject("u-member", unassignedProject)).toBe(
			false,
		);
		expect(canViewProject(memberContext, assignedProject)).toBe(true);
		expect(canViewProject(memberContext, unassignedProject)).toBe(false);
		expect(canViewProject(adminContext, unassignedProject)).toBe(true);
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
