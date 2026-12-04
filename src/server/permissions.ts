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

export const canManageClients = (context: UserContext): boolean => {
	return context.role === "owner" || context.role === "admin";
};

export const canViewClients = (_context: UserContext): boolean => {
	return true;
};

export const canViewFinancials = (
	context: UserContext,
	_task?: Task | null,
): boolean => {
	// Payment and financial tracking strictly restricted to Workspace Administrators and Owners
	return context.role === "owner" || context.role === "admin";
};

export const canCreateTask = (context: UserContext): boolean => {
	// Only admins and owners can create tasks
	return context.role === "owner" || context.role === "admin";
};

export const canDeleteTask = (context: UserContext): boolean => {
	// Only admins and owners can delete tasks
	return context.role === "owner" || context.role === "admin";
};

export const canAssignTask = (context: UserContext): boolean => {
	// Only admins and owners can assign or reassign tasks
	return context.role === "owner" || context.role === "admin";
};

export const canUpdateTaskStatus = (
	context: UserContext,
	task: Pick<Task, "workspaceId" | "assigneeId">,
): boolean => {
	if (context.workspaceId !== task.workspaceId) return false;
	if (context.role === "owner" || context.role === "admin") return true;
	return context.userId === task.assigneeId;
};

export const isMemberAssignedToProject = (
	userId: string,
	project: { managerId?: string | null; memberIds?: string[]; id?: string },
	tasks: Pick<Task, "projectId" | "assigneeId">[] = [],
): boolean => {
	if (project.managerId === userId) return true;
	if (project.memberIds?.includes(userId)) return true;
	if (
		project.id &&
		tasks.some((t) => t.projectId === project.id && t.assigneeId === userId)
	) {
		return true;
	}
	return false;
};

export const canViewProject = (
	context: UserContext,
	project: {
		workspaceId: string;
		managerId?: string | null;
		memberIds?: string[];
		id?: string;
	},
	tasks: Pick<Task, "projectId" | "assigneeId">[] = [],
): boolean => {
	if (context.workspaceId !== project.workspaceId) return false;
	if (context.role === "owner" || context.role === "admin") return true;
	return isMemberAssignedToProject(context.userId, project, tasks);
};

export const canViewTask = (
	context: UserContext,
	task: Pick<Task, "workspaceId" | "assigneeId">,
): boolean => {
	if (context.workspaceId !== task.workspaceId) return false;
	if (context.role === "owner" || context.role === "admin") return true;
	return context.userId === task.assigneeId;
};

export const canEditTask = (
	context: UserContext,
	task: Pick<Task, "workspaceId" | "createdBy" | "assigneeId">,
): boolean => {
	if (context.workspaceId !== task.workspaceId) return false;
	if (context.role === "owner" || context.role === "admin") return true;
	// Members can only edit status or details if they are the assignee
	return context.userId === task.assigneeId;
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
