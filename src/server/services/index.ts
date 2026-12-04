import {
	canCreateTask,
	canDeleteTask,
	canInitiateTransfer,
	canManageClients,
	canManageFinancials,
	canManageMembers,
	canManageProjects,
	canRespondToTransfer,
	canUpdateTaskStatus,
	canViewFinancials,
	isMemberAssignedToProject,
} from "@/server/permissions";
import {
	activityRepository,
	clientRepository,
	dashboardRepository,
	notificationRepository,
	paymentRepository,
	projectRepository,
	taskRepository,
	transferRepository,
	userRepository,
	workspaceBackupRepository,
	workspaceRepository,
} from "@/server/repositories";
import type {
	Client,
	DashboardMetrics,
	Notification,
	PaymentObligation,
	PaymentObligationWithSummary,
	PaymentRecord,
	Project,
	Subtask,
	Task,
	TaskActivity,
	TaskComment,
	TaskStatus,
	TaskTransfer,
	UserProfile,
	Workspace,
	WorkspaceMember,
	WorkspaceRole,
} from "@/types";

// Helper to authenticate user workspace context
export const getAuthenticatedContext = async (
	userId: string,
	workspaceId?: string,
): Promise<{
	user: UserProfile;
	workspace: Workspace;
	membership: WorkspaceMember;
}> => {
	const user = await userRepository.getById(userId);
	if (!user) throw new Error("Unauthorized: User not found.");

	const targetWorkspaceId =
		workspaceId || (await workspaceRepository.listForUser(userId))[0]?.id;
	if (!targetWorkspaceId) {
		throw new Error("No active workspace found for user.");
	}

	const workspace = await workspaceRepository.getById(targetWorkspaceId);
	if (!workspace) throw new Error("Workspace not found.");

	const membership = await workspaceRepository.getMember(
		targetWorkspaceId,
		userId,
	);
	if (!membership)
		throw new Error("Forbidden: Not a member of this workspace.");

	return { user, workspace, membership };
};

// --- WORKSPACE SERVICE ---
export const workspaceService = {
	getUserWorkspaces: async (userId: string): Promise<Workspace[]> => {
		return workspaceRepository.listForUser(userId);
	},
	getWorkspace: async (
		userId: string,
		workspaceId: string,
	): Promise<{ workspace: Workspace; membership: WorkspaceMember }> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);
		return { workspace, membership };
	},
	createWorkspace: async (
		userId: string,
		data: { name: string; slug: string; currency?: string },
	): Promise<Workspace> => {
		const user = await userRepository.getById(userId);
		if (!user) throw new Error("User not found.");

		return workspaceRepository.create({
			name: data.name,
			slug: data.slug,
			currency: data.currency || "NPR",
			createdBy: userId,
		});
	},
	listMembers: async (
		userId: string,
		workspaceId: string,
	): Promise<WorkspaceMember[]> => {
		await getAuthenticatedContext(userId, workspaceId);
		return workspaceRepository.listMembers(workspaceId);
	},
	inviteMember: async (
		userId: string,
		workspaceId: string,
		email: string,
		role: WorkspaceRole = "member",
		fullName?: string,
	): Promise<WorkspaceMember> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageMembers({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Only owners and admins can invite members.");
		}
		if (role === "owner") {
			throw new Error(
				"Cannot add another owner. Only admin or member roles can be added.",
			);
		}

		// Find or provision user
		const cleanName = fullName?.trim();
		const firstToken =
			cleanName
				?.split(/\s+/)[0]
				?.toLowerCase()
				.replace(/[^a-z0-9._-]/g, "") || "";
		const resolvedEmail =
			email?.trim() ||
			(firstToken ? `${firstToken}@taxcare.com.np` : "");
		if (!resolvedEmail) {
			throw new Error("Member email or name is required.");
		}
		let targetUser = await userRepository.getByEmail(resolvedEmail);
		if (!targetUser) {
			targetUser = await userRepository.upsertProfile({
				id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
				email: resolvedEmail,
				fullName: cleanName || resolvedEmail.split("@")[0] || "New Member",
			});
		} else if (cleanName && targetUser.fullName !== cleanName) {
			targetUser = await userRepository.upsertProfile({
				id: targetUser.id,
				email: targetUser.email,
				fullName: cleanName,
			});
		}

		return workspaceRepository.addMember({
			workspaceId,
			userId: targetUser.id,
			role,
		});
	},
	updateMemberRole: async (
		userId: string,
		workspaceId: string,
		targetUserId: string,
		newRole: WorkspaceRole,
	): Promise<WorkspaceMember | null> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageMembers({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Cannot modify roles.");
		}
		if (targetUserId === userId && newRole !== "owner") {
			throw new Error("Cannot demote yourself from owner.");
		}
		if (newRole === "owner" && targetUserId !== userId) {
			throw new Error(
				"Cannot assign owner role. Only admin or member roles can be assigned.",
			);
		}
		return workspaceRepository.updateMemberRole(
			workspaceId,
			targetUserId,
			newRole,
		);
	},
	updateWorkspace: async (
		userId: string,
		workspaceId: string,
		data: {
			name?: string;
			appName?: string | null;
			logoUrl?: string | null;
			slug?: string;
			currency?: string;
		},
	): Promise<Workspace> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);
		if (membership.role !== "owner" && membership.role !== "admin") {
			throw new Error(
				"Forbidden: Only administrators can update workspace settings.",
			);
		}
		if (data.name !== undefined && !data.name.trim()) {
			throw new Error("Workspace name is required.");
		}
		const updated = await workspaceRepository.update(workspace.id, {
			name: data.name?.trim(),
			appName:
				data.appName !== undefined ? data.appName?.trim() || null : undefined,
			logoUrl: data.logoUrl,
			slug: data.slug?.trim(),
			currency: data.currency?.trim(),
		});
		if (!updated) {
			throw new Error("Workspace not found.");
		}
		return updated;
	},
	updateMemberDetails: async (
		userId: string,
		workspaceId: string,
		targetUserId: string,
		data: {
			fullName?: string;
			email?: string;
			jobTitle?: string | null;
			phoneNumber?: string | null;
			role?: WorkspaceRole;
		},
	): Promise<WorkspaceMember> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);
		if (
			!canManageMembers({
				userId,
				workspaceId: workspace.id,
				role: membership.role,
			})
		) {
			throw new Error(
				"Forbidden: Only administrators can edit team member details.",
			);
		}
		const targetMember = await workspaceRepository.getMember(
			workspace.id,
			targetUserId,
		);
		if (
			targetUserId === "usr-admin" ||
			targetMember?.user?.email?.toLowerCase() === "master@taxcare.com.np"
		) {
			throw new Error("Master admin details cannot be modified.");
		}
		if (targetUserId === userId && data.role && data.role !== "owner") {
			throw new Error("Cannot demote yourself from owner.");
		}
		if (data.role === "owner") {
			throw new Error(
				"Cannot assign owner role. Only admin or member roles can be assigned.",
			);
		}
		if (data.fullName !== undefined && !data.fullName.trim()) {
			throw new Error("Member full name is required.");
		}
		if (data.email !== undefined && !data.email.trim()) {
			throw new Error("Member email is required.");
		}
		const updated = await workspaceRepository.updateMemberDetails(
			workspace.id,
			targetUserId,
			{
				fullName: data.fullName?.trim(),
				email: data.email?.trim(),
				jobTitle:
					data.jobTitle !== undefined
						? data.jobTitle?.trim() || null
						: undefined,
				phoneNumber:
					data.phoneNumber !== undefined
						? data.phoneNumber?.trim() || null
						: undefined,
				role: data.role,
			},
		);
		if (!updated) {
			throw new Error("Member not found.");
		}
		return updated;
	},
	removeMember: async (
		userId: string,
		workspaceId: string,
		targetUserId: string,
	): Promise<boolean> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);
		if (
			!canManageMembers({
				userId,
				workspaceId: workspace.id,
				role: membership.role,
			})
		) {
			throw new Error(
				"Forbidden: Only administrators can remove team members.",
			);
		}
		if (targetUserId === userId) {
			throw new Error("Cannot remove yourself from the workspace.");
		}
		const targetMember = await workspaceRepository.getMember(
			workspace.id,
			targetUserId,
		);
		if (!targetMember) {
			throw new Error("Member not found.");
		}
		if (targetMember.role === "owner") {
			throw new Error("Cannot remove the workspace owner.");
		}
		return workspaceRepository.removeMember(workspace.id, targetUserId);
	},
};

// --- PROJECT SERVICE ---
export const projectService = {
	listProjects: async (
		userId: string,
		workspaceId: string,
	): Promise<Project[]> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		const allProjects = await projectRepository.list(workspaceId);
		if (membership.role === "owner" || membership.role === "admin") {
			return allProjects;
		}
		// Team Member: only projects they are assigned to
		const allTasks = await taskRepository.list(workspaceId);
		return allProjects.filter((p) =>
			isMemberAssignedToProject(userId, p, allTasks),
		);
	},
	getProject: async (
		userId: string,
		workspaceId: string,
		projectId: string,
	): Promise<Project | null> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		const project = await projectRepository.getById(workspaceId, projectId);
		if (!project) return null;
		if (membership.role === "owner" || membership.role === "admin") {
			return project;
		}
		const allTasks = await taskRepository.list(workspaceId);
		if (!isMemberAssignedToProject(userId, project, allTasks)) {
			throw new Error("Forbidden: You are not assigned to this project.");
		}
		return project;
	},
	createProject: async (
		userId: string,
		workspaceId: string,
		data: {
			name: string;
			description?: string | null;
			status?: Project["status"];
			managerId?: string | null;
			memberIds?: string[];
			startDate?: string | null;
			dueDate?: string | null;
		},
	): Promise<Project> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageProjects({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Only administrators can create projects.");
		}
		return projectRepository.create({
			workspaceId,
			name: data.name,
			description: data.description || null,
			status: data.status || "planning",
			managerId: data.managerId || null,
			memberIds: data.memberIds || [],
			startDate: data.startDate || null,
			dueDate: data.dueDate || null,
			createdBy: userId,
		});
	},
	updateProject: async (
		userId: string,
		workspaceId: string,
		projectId: string,
		data: Partial<Project>,
	): Promise<Project | null> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageProjects({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Only administrators can update projects.");
		}
		return projectRepository.update(workspaceId, projectId, data);
	},
	deleteProject: async (
		userId: string,
		workspaceId: string,
		projectId: string,
	): Promise<boolean> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageProjects({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Only administrators can delete projects.");
		}
		return projectRepository.delete(workspaceId, projectId);
	},
};

// --- TASK SERVICE ---
export const taskService = {
	listTasks: async (
		userId: string,
		workspaceId: string,
		filters?: {
			projectId?: string;
			assigneeId?: string;
			status?: TaskStatus;
			priority?: string;
			search?: string;
		},
	): Promise<Task[]> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		const effectiveFilters = { ...filters };
		if (membership.role === "member") {
			// Team member can ONLY view tasks assigned to them
			effectiveFilters.assigneeId = userId;
		}
		const tasks = await taskRepository.list(workspaceId, effectiveFilters);
		// Strip payment obligations for non-admins
		if (!canManageFinancials({ userId, workspaceId, role: membership.role })) {
			for (const t of tasks) {
				t.paymentObligation = null;
			}
		}
		return tasks;
	},
	getTask: async (
		userId: string,
		workspaceId: string,
		taskId: string,
	): Promise<Task | null> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		const task = await taskRepository.getById(workspaceId, taskId);
		if (!task) return null;

		if (membership.role === "member" && task.assigneeId !== userId) {
			throw new Error("Forbidden: You can only view tasks assigned to you.");
		}

		// Mask financial obligation if unauthorized
		if (!canManageFinancials({ userId, workspaceId, role: membership.role })) {
			task.paymentObligation = null;
		}
		return task;
	},
	createTask: async (
		userId: string,
		workspaceId: string,
		data: {
			projectId?: string | null;
			clientName?: string | null;
			title: string;
			description?: string | null;
			status?: TaskStatus;
			priority?: Task["priority"];
			assigneeId?: string | null;
			reviewerId?: string | null;
			startDate?: string | null;
			dueDate?: string | null;
		},
	): Promise<Task> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canCreateTask({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Only administrators can create tasks.");
		}
		return taskRepository.create({
			workspaceId,
			projectId: data.projectId,
			clientName: data.clientName,
			title: data.title,
			description: data.description,
			status: data.status,
			priority: data.priority,
			assigneeId: data.assigneeId,
			reviewerId: data.reviewerId,
			startDate: data.startDate,
			dueDate: data.dueDate,
			createdBy: userId,
		});
	},
	deleteTask: async (
		userId: string,
		workspaceId: string,
		taskId: string,
	): Promise<boolean> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canDeleteTask({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Only administrators can delete tasks.");
		}
		return taskRepository.delete(workspaceId, taskId);
	},
	updateTask: async (
		userId: string,
		workspaceId: string,
		taskId: string,
		data: Partial<Task>,
	): Promise<Task | null> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		const existing = await taskRepository.getById(workspaceId, taskId);
		if (!existing) return null;

		if (membership.role === "member") {
			if (existing.assigneeId !== userId) {
				throw new Error(
					"Forbidden: You can only update tasks assigned to you.",
				);
			}
			// Cannot change restricted fields: assigneeId, projectId, createdBy
			if (data.assigneeId && data.assigneeId !== existing.assigneeId) {
				throw new Error("Forbidden: Team members cannot reassign tasks.");
			}
			if (data.projectId && data.projectId !== existing.projectId) {
				throw new Error(
					"Forbidden: Team members cannot change project association.",
				);
			}
			if (data.createdBy && data.createdBy !== existing.createdBy) {
				throw new Error(
					"Forbidden: Team members cannot change task ownership.",
				);
			}
		}
		return taskRepository.update(workspaceId, taskId, data);
	},
	updateTaskStatus: async (
		userId: string,
		workspaceId: string,
		taskId: string,
		status: TaskStatus,
		position = 0,
	): Promise<Task | null> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		const existing = await taskRepository.getById(workspaceId, taskId);
		if (!existing) return null;

		if (
			!canUpdateTaskStatus(
				{ userId, workspaceId, role: membership.role },
				existing,
			)
		) {
			throw new Error(
				"Forbidden: You can only update the status of tasks assigned to you.",
			);
		}

		return taskRepository.updateStatusAndPosition(
			workspaceId,
			taskId,
			status,
			position,
		);
	},
	addSubtask: async (
		userId: string,
		workspaceId: string,
		taskId: string,
		title: string,
	): Promise<Subtask> => {
		await getAuthenticatedContext(userId, workspaceId);
		return taskRepository.createSubtask(taskId, title);
	},
	toggleSubtask: async (
		userId: string,
		workspaceId: string,
		subtaskId: string,
		isCompleted: boolean,
	): Promise<Subtask | null> => {
		await getAuthenticatedContext(userId, workspaceId);
		return taskRepository.toggleSubtask(subtaskId, isCompleted);
	},
	deleteSubtask: async (
		userId: string,
		workspaceId: string,
		subtaskId: string,
	): Promise<boolean> => {
		await getAuthenticatedContext(userId, workspaceId);
		return taskRepository.deleteSubtask(subtaskId);
	},
	getComments: async (
		userId: string,
		workspaceId: string,
		taskId: string,
	): Promise<TaskComment[]> => {
		await getAuthenticatedContext(userId, workspaceId);
		return taskRepository.listComments(taskId);
	},
	addComment: async (
		userId: string,
		workspaceId: string,
		taskId: string,
		content: string,
	): Promise<TaskComment> => {
		await getAuthenticatedContext(userId, workspaceId);
		return taskRepository.addComment(workspaceId, taskId, userId, content);
	},
};

// --- TRANSFER SERVICE ---
export const transferService = {
	listWorkspaceTransfers: async (
		userId: string,
		workspaceId: string,
	): Promise<TaskTransfer[]> => {
		await getAuthenticatedContext(userId, workspaceId);
		return transferRepository.listForWorkspace(workspaceId);
	},
	requestTransfer: async (
		userId: string,
		workspaceId: string,
		taskId: string,
		toUserId: string,
		reason?: string | null,
	): Promise<TaskTransfer> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		const task = await taskRepository.getById(workspaceId, taskId);
		if (!task) throw new Error("Task not found.");

		// Verify eligibility
		if (
			!canInitiateTransfer({ userId, workspaceId, role: membership.role }, task)
		) {
			throw new Error("Forbidden: Not authorized to transfer this task.");
		}

		if (userId === toUserId) {
			throw new Error("You cannot transfer a task to yourself.");
		}

		// Verify recipient membership
		const targetMember = await workspaceRepository.getMember(
			workspaceId,
			toUserId,
		);
		if (!targetMember) {
			throw new Error("Recipient is not a member of this workspace.");
		}

		// Check active pending transfer
		const activeTransfer =
			await transferRepository.getActivePendingForTask(taskId);
		if (activeTransfer) {
			throw new Error("This task already has a pending transfer.");
		}

		return transferRepository.create({
			workspaceId,
			taskId,
			fromUserId: userId,
			toUserId,
			reason,
		});
	},
	respondToTransfer: async (
		userId: string,
		workspaceId: string,
		transferId: string,
		action: "accept" | "reject",
	): Promise<TaskTransfer> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		const transfer = await transferRepository.getById(transferId);
		if (!transfer) throw new Error("Transfer not found.");

		if (
			!canRespondToTransfer(
				{ userId, workspaceId, role: membership.role },
				transfer,
			)
		) {
			throw new Error("Forbidden: Only the intended recipient can respond.");
		}

		if (action === "accept") {
			const { transfer: updated } = await transferRepository.accept(
				transferId,
				userId,
			);
			return updated;
		}
		return transferRepository.reject(transferId, userId);
	},
	cancelTransfer: async (
		userId: string,
		workspaceId: string,
		transferId: string,
	): Promise<TaskTransfer> => {
		await getAuthenticatedContext(userId, workspaceId);
		return transferRepository.cancel(transferId, userId);
	},
};

// --- PAYMENT SERVICE ---
export const paymentService = {
	listObligations: async (
		userId: string,
		workspaceId: string,
	): Promise<PaymentObligationWithSummary[]> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageFinancials({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Financial records restricted to admins.");
		}
		return paymentRepository.listObligations(workspaceId);
	},
	getObligation: async (
		userId: string,
		workspaceId: string,
		obligationId: string,
	): Promise<PaymentObligationWithSummary | null> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageFinancials({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Financial records restricted to admins.");
		}
		return paymentRepository.getObligationById(obligationId);
	},
	createObligation: async (
		userId: string,
		workspaceId: string,
		data: {
			taskId?: string | null;
			clientId?: string | null;
			payerName: string;
			payeeName: string;
			agreedAmount: string;
			dueDate?: string | null;
			notes?: string | null;
		},
	): Promise<PaymentObligation> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);
		if (!canManageFinancials({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Cannot create payment obligations.");
		}
		return paymentRepository.createObligation({
			workspaceId,
			taskId: data.taskId || null,
			clientId: data.clientId || null,
			payerName: data.payerName,
			payeeName: data.payeeName,
			agreedAmount: data.agreedAmount,
			currency: workspace.currency,
			dueDate: data.dueDate,
			notes: data.notes,
			createdBy: userId,
		});
	},
	updateObligation: async (
		userId: string,
		workspaceId: string,
		obligationId: string,
		data: Partial<{
			payerName: string;
			payeeName: string;
			agreedAmount: string;
			dueDate: string | null;
			notes: string | null;
		}>,
	): Promise<PaymentObligation> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageFinancials({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Cannot update payment obligations.");
		}
		const existing = await paymentRepository.getObligationById(obligationId);
		if (!existing || existing.workspaceId !== workspaceId) {
			throw new Error("Payment obligation not found.");
		}
		const updated = await paymentRepository.updateObligation(
			obligationId,
			data,
		);
		if (!updated) {
			throw new Error("Payment obligation not found.");
		}
		return updated;
	},
	deleteObligation: async (
		userId: string,
		workspaceId: string,
		obligationId: string,
	): Promise<boolean> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageFinancials({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Cannot delete payment obligations.");
		}
		const existing = await paymentRepository.getObligationById(obligationId);
		if (!existing || existing.workspaceId !== workspaceId) {
			throw new Error("Payment obligation not found.");
		}
		return paymentRepository.deleteObligation(obligationId);
	},
	recordPayment: async (
		userId: string,
		workspaceId: string,
		data: {
			obligationId: string;
			amount: string;
			paymentDate: string;
			paymentMethod: PaymentRecord["paymentMethod"];
			transactionReference?: string | null;
			notes?: string | null;
		},
	): Promise<PaymentRecord> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageFinancials({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Cannot record payments.");
		}
		return paymentRepository.recordPayment({
			workspaceId,
			obligationId: data.obligationId,
			amount: data.amount,
			paymentDate: data.paymentDate,
			paymentMethod: data.paymentMethod,
			transactionReference: data.transactionReference,
			notes: data.notes,
			recordedBy: userId,
		});
	},
	reversePayment: async (
		userId: string,
		workspaceId: string,
		recordId: string,
		reason: string,
	): Promise<PaymentRecord> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		if (!canManageFinancials({ userId, workspaceId, role: membership.role })) {
			throw new Error("Forbidden: Cannot reverse payments.");
		}
		return paymentRepository.reversePayment(recordId, reason, userId);
	},
};

// --- NOTIFICATION SERVICE ---
export const notificationService = {
	listNotifications: async (
		userId: string,
		workspaceId: string,
	): Promise<Notification[]> => {
		await getAuthenticatedContext(userId, workspaceId);
		return notificationRepository.listForUser(workspaceId, userId);
	},
	markAsRead: async (
		userId: string,
		notificationId: string,
	): Promise<boolean> => {
		return notificationRepository.markAsRead(notificationId, userId);
	},
	markAllAsRead: async (
		userId: string,
		workspaceId: string,
	): Promise<number> => {
		await getAuthenticatedContext(userId, workspaceId);
		return notificationRepository.markAllAsRead(workspaceId, userId);
	},
};

// --- DASHBOARD SERVICE ---
export const dashboardService = {
	getDashboard: async (
		userId: string,
		workspaceId: string,
	): Promise<DashboardMetrics> => {
		const { membership } = await getAuthenticatedContext(userId, workspaceId);
		const hasFinancialAccess = canManageFinancials({
			userId,
			workspaceId,
			role: membership.role,
		});
		return dashboardRepository.getMetrics(
			workspaceId,
			userId,
			hasFinancialAccess,
		);
	},
};

// --- CLIENT SERVICE ---
const maskClientForMember = (client: Client): Client => ({
	...client,
	panNumber: "",
	password: "",
	email: null,
	notes: null,
});

export const clientService = {
	listClients: async (
		userId: string,
		workspaceId?: string,
	): Promise<Client[]> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);
		const list = await clientRepository.listByWorkspace(workspace.id);
		if (
			canManageClients({
				userId,
				workspaceId: workspace.id,
				role: membership.role,
			})
		) {
			return list;
		}
		return list.map(maskClientForMember);
	},

	getClient: async (
		userId: string,
		workspaceId: string | undefined,
		clientId: string,
	): Promise<Client | null> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);
		const client = await clientRepository.getById(clientId);
		if (!client || client.workspaceId !== workspace.id) {
			return null;
		}
		if (
			canManageClients({
				userId,
				workspaceId: workspace.id,
				role: membership.role,
			})
		) {
			return client;
		}
		return maskClientForMember(client);
	},

	createClient: async (
		userId: string,
		workspaceId: string | undefined,
		data: {
			name: string;
			contactNumber: string;
			panNumber: string;
			password: string;
			email?: string | null;
			address?: string | null;
			notes?: string | null;
		},
	): Promise<Client> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);

		if (
			!canManageClients({
				userId,
				workspaceId: workspace.id,
				role: membership.role,
			})
		) {
			throw new Error("Forbidden: Only administrators can add client details.");
		}

		if (!data.name || !data.name.trim()) {
			throw new Error("Client name is required.");
		}
		if (!data.contactNumber || !data.contactNumber.trim()) {
			throw new Error("Contact number is required.");
		}
		if (!data.panNumber || !data.panNumber.trim()) {
			throw new Error("PAN number is required.");
		}
		if (!data.password || !data.password.trim()) {
			throw new Error("Password is required.");
		}

		return clientRepository.create({
			workspaceId: workspace.id,
			name: data.name.trim(),
			contactNumber: data.contactNumber.trim(),
			panNumber: data.panNumber.trim(),
			password: data.password.trim(),
			email: data.email?.trim() || null,
			address: data.address?.trim() || null,
			notes: data.notes?.trim() || null,
			createdBy: userId,
		});
	},

	updateClient: async (
		userId: string,
		workspaceId: string | undefined,
		clientId: string,
		data: Partial<{
			name: string;
			contactNumber: string;
			panNumber: string;
			password: string;
			email: string | null;
			address: string | null;
			notes: string | null;
		}>,
	): Promise<Client> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);

		if (
			!canManageClients({
				userId,
				workspaceId: workspace.id,
				role: membership.role,
			})
		) {
			throw new Error(
				"Forbidden: Only administrators can update client details.",
			);
		}

		const existing = await clientRepository.getById(clientId);
		if (!existing || existing.workspaceId !== workspace.id) {
			throw new Error("Client not found.");
		}

		const updated = await clientRepository.update(clientId, data);
		if (!updated) {
			throw new Error("Client not found.");
		}

		return updated;
	},

	deleteClient: async (
		userId: string,
		workspaceId: string | undefined,
		clientId: string,
	): Promise<boolean> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);

		if (
			!canManageClients({
				userId,
				workspaceId: workspace.id,
				role: membership.role,
			})
		) {
			throw new Error(
				"Forbidden: Only administrators can delete client details.",
			);
		}

		const existing = await clientRepository.getById(clientId);
		if (!existing || existing.workspaceId !== workspace.id) {
			throw new Error("Client not found.");
		}

		return clientRepository.delete(clientId);
	},
};

// --- ACTIVITY SERVICE ---
export const activityService = {
	listActivities: async (
		userId: string,
		workspaceId?: string,
		filters?: { entityType?: string; clientId?: string },
	): Promise<TaskActivity[]> => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);

		const hasFinancialAccess = canViewFinancials({
			userId,
			workspaceId: workspace.id,
			role: membership.role,
		});

		if (!hasFinancialAccess && filters?.entityType === "payment") {
			return [];
		}

		return activityRepository.listByWorkspace(workspace.id, {
			entityType: filters?.entityType,
			clientId: filters?.clientId,
			excludeEntityTypes: hasFinancialAccess ? [] : ["payment"],
		});
	},

	createActivity: async (
		userId: string,
		workspaceId: string | undefined,
		data: {
			title: string;
			category?: string | null;
			notes?: string | null;
			clientId?: string | null;
			taskId?: string | null;
		},
	): Promise<TaskActivity> => {
		const { workspace } = await getAuthenticatedContext(userId, workspaceId);

		if (!data.title || !data.title.trim()) {
			throw new Error("Activity title is required.");
		}

		if (data.clientId) {
			const client = await clientRepository.getById(data.clientId);
			if (!client || client.workspaceId !== workspace.id) {
				throw new Error("Client not found.");
			}
		}

		if (data.taskId) {
			const task = await taskRepository.getById(workspace.id, data.taskId);
			if (!task || task.workspaceId !== workspace.id) {
				throw new Error("Task not found.");
			}
		}

		return activityRepository.create({
			workspaceId: workspace.id,
			actorId: userId,
			title: data.title.trim(),
			category: data.category?.trim() || null,
			notes: data.notes?.trim() || null,
			clientId: data.clientId || null,
			taskId: data.taskId || null,
		});
	},

	toggleActivityComplete: async (
		userId: string,
		workspaceId: string | undefined,
		activityId: string,
		isCompleted: boolean,
	): Promise<TaskActivity> => {
		const { workspace } = await getAuthenticatedContext(userId, workspaceId);
		const updated = await activityRepository.toggleComplete(
			workspace.id,
			activityId,
			isCompleted,
		);
		if (!updated) {
			throw new Error("Activity not found.");
		}
		return updated;
	},

	deleteActivity: async (
		userId: string,
		workspaceId: string | undefined,
		activityId: string,
	): Promise<boolean> => {
		const { workspace } = await getAuthenticatedContext(userId, workspaceId);
		return activityRepository.delete(workspace.id, activityId);
	},

	clearActivities: async (
		userId: string,
		workspaceId: string | undefined,
	): Promise<number> => {
		const { workspace } = await getAuthenticatedContext(userId, workspaceId);
		return activityRepository.clearByWorkspace(workspace.id);
	},
};

export const workspaceAdminService = {
	exportBackup: async (userId: string, workspaceId: string | undefined) => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);
		if (membership.role !== "owner" && membership.role !== "admin") {
			throw new Error(
				"Forbidden: Only workspace administrators can backup workspace data.",
			);
		}
		return workspaceBackupRepository.exportByWorkspace(workspace.id);
	},

	resetWorkspaceData: async (
		userId: string,
		workspaceId: string | undefined,
	) => {
		const { workspace, membership } = await getAuthenticatedContext(
			userId,
			workspaceId,
		);
		if (membership.role !== "owner" && membership.role !== "admin") {
			throw new Error(
				"Forbidden: Only workspace administrators can reset workspace data.",
			);
		}
		return workspaceBackupRepository.resetByWorkspace(workspace.id);
	},
};
