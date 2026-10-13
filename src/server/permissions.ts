import type { Task, TaskTransfer, WorkspaceRole } from "@/types";

export interface UserContext {
	userId: string;
	workspaceId: string;
	role: WorkspaceRole;
}

export const canManageWorkspace = (context: UserContext): boolean => {
	return context.role === "owner";
};

export const canManageMembers = (context: UserContext): boolean => {
	return context.role === "owner" || context.role === "admin";
};

export const canManageProjects = (context: UserContext): boolean => {
	return context.role === "owner" || context.role === "admin";
};

export const canManageFinancials = (context: UserContext): boolean => {
	return context.role === "owner" || context.role === "admin";
};

export const canViewFinancials = (
	context: UserContext,
	task?: Task | null,
): boolean => {
	if (context.role === "owner" || context.role === "admin") {
		return true;
	}
	// A member can see financial obligations specifically attached to a task assigned to them
	if (task && task.assigneeId === context.userId) {
		return true;
	}
	return false;
};

export const canCreateTask = (context: UserContext): boolean => {
	// All active workspace members can create tasks
	return !!context.workspaceId;
};

export const canEditTask = (
	context: UserContext,
	task: Pick<Task, "workspaceId" | "createdBy" | "assigneeId">,
): boolean => {
	if (context.workspaceId !== task.workspaceId) return false;
	if (context.role === "owner" || context.role === "admin") return true;
	return (
		context.userId === task.createdBy || context.userId === task.assigneeId
	);
};

export const canInitiateTransfer = (
	context: UserContext,
	task: Pick<Task, "workspaceId" | "assigneeId" | "status" | "archivedAt">,
): boolean => {
	if (context.workspaceId !== task.workspaceId) return false;
	if (task.archivedAt) return false;
	if (task.status === "done" || task.status === "cancelled") return false;
	if (context.role === "owner" || context.role === "admin") return true;
	return context.userId === task.assigneeId;
};

export const canRespondToTransfer = (
	context: UserContext,
	transfer: Pick<TaskTransfer, "workspaceId" | "toUserId" | "status">,
): boolean => {
	if (context.workspaceId !== transfer.workspaceId) return false;
	if (transfer.status !== "pending") return false;
	// Only intended recipient or admin/owner override
	return (
		context.userId === transfer.toUserId ||
		context.role === "owner" ||
		context.role === "admin"
	);
};

export const canCancelTransfer = (
	context: UserContext,
	transfer: Pick<TaskTransfer, "workspaceId" | "fromUserId" | "status">,
): boolean => {
	if (context.workspaceId !== transfer.workspaceId) return false;
	if (transfer.status !== "pending") return false;
	return (
		context.userId === transfer.fromUserId ||
		context.role === "owner" ||
		context.role === "admin"
	);
};
