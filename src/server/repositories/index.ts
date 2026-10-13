import {
	calculatePaymentSummary,
	calculateSubtaskProgress,
	canAcceptPayment,
} from "@/lib/calculations";
import type {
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
	WorkspaceInvitation,
	WorkspaceMember,
	WorkspaceRole,
} from "@/types";

// Seed user profiles
export const SEED_USERS: UserProfile[] = [
	{
		id: "usr-alex-owner",
		email: "alex@teamflow.io",
		fullName: "Alex Rivera",
		jobTitle: "Founder & Product Lead",
		timezone: "Asia/Kathmandu",
		createdAt: "2026-01-01T00:00:00Z",
		updatedAt: "2026-01-01T00:00:00Z",
	},
	{
		id: "usr-sarah-admin",
		email: "sarah@teamflow.io",
		fullName: "Sarah Chen",
		jobTitle: "Engineering Director",
		timezone: "Asia/Kathmandu",
		createdAt: "2026-01-01T00:00:00Z",
		updatedAt: "2026-01-01T00:00:00Z",
	},
	{
		id: "usr-david-member",
		email: "david@teamflow.io",
		fullName: "David Kim",
		jobTitle: "Senior Frontend Engineer",
		timezone: "Asia/Kathmandu",
		createdAt: "2026-01-01T00:00:00Z",
		updatedAt: "2026-01-01T00:00:00Z",
	},
	{
		id: "usr-elena-member",
		email: "elena@teamflow.io",
		fullName: "Elena Rostova",
		jobTitle: "UI/UX Designer",
		timezone: "Asia/Kathmandu",
		createdAt: "2026-01-01T00:00:00Z",
		updatedAt: "2026-01-01T00:00:00Z",
	},
];

// Seed workspace
export const SEED_WORKSPACE: Workspace = {
	id: "ws-teamflow-core",
	name: "TeamFlow Studio",
	slug: "teamflow-studio",
	currency: "NPR",
	createdBy: "usr-alex-owner",
	createdAt: "2026-01-01T00:00:00Z",
	updatedAt: "2026-01-01T00:00:00Z",
};

// In-Memory Data Store for fast local development and hermetic testing
class MemoryDataStore {
	users: UserProfile[] = [...SEED_USERS];
	workspaces: Workspace[] = [SEED_WORKSPACE];
	members: WorkspaceMember[] = [
		{
			id: "wm-1",
			workspaceId: SEED_WORKSPACE.id,
			userId: "usr-alex-owner",
			role: "owner",
			createdAt: "2026-01-01T00:00:00Z",
			updatedAt: "2026-01-01T00:00:00Z",
		},
		{
			id: "wm-2",
			workspaceId: SEED_WORKSPACE.id,
			userId: "usr-sarah-admin",
			role: "admin",
			createdAt: "2026-01-01T00:00:00Z",
			updatedAt: "2026-01-01T00:00:00Z",
		},
		{
			id: "wm-3",
			workspaceId: SEED_WORKSPACE.id,
			userId: "usr-david-member",
			role: "member",
			createdAt: "2026-01-01T00:00:00Z",
			updatedAt: "2026-01-01T00:00:00Z",
		},
		{
			id: "wm-4",
			workspaceId: SEED_WORKSPACE.id,
			userId: "usr-elena-member",
			role: "member",
			createdAt: "2026-01-01T00:00:00Z",
			updatedAt: "2026-01-01T00:00:00Z",
		},
	];
	invitations: WorkspaceInvitation[] = [];
	projects: Project[] = [
		{
			id: "proj-ecommerce",
			workspaceId: SEED_WORKSPACE.id,
			name: "Brand E-Commerce Portal",
			description:
				"Next-generation customer storefront and administrative portal.",
			status: "active",
			managerId: "usr-sarah-admin",
			startDate: "2026-01-10T00:00:00Z",
			dueDate: "2026-04-30T00:00:00Z",
			createdBy: "usr-alex-owner",
			createdAt: "2026-01-01T00:00:00Z",
			updatedAt: "2026-01-01T00:00:00Z",
		},
		{
			id: "proj-mobile-app",
			workspaceId: SEED_WORKSPACE.id,
			name: "Mobile Companion App",
			description: "Cross-platform mobile experience with offline sync.",
			status: "active",
			managerId: "usr-alex-owner",
			startDate: "2026-02-01T00:00:00Z",
			dueDate: "2026-06-15T00:00:00Z",
			createdBy: "usr-alex-owner",
			createdAt: "2026-01-01T00:00:00Z",
			updatedAt: "2026-01-01T00:00:00Z",
		},
	];
	tasks: Task[] = [
		{
			id: "task-101",
			referenceNum: 101,
			workspaceId: SEED_WORKSPACE.id,
			projectId: "proj-ecommerce",
			title: "Design Responsive Product Grid & Detail Pages",
			description:
				"Create accessible, fluid grid layouts with micro-animations for product previews.",
			status: "in_progress",
			priority: "high",
			boardPosition: 0,
			createdBy: "usr-alex-owner",
			assigneeId: "usr-elena-member",
			reviewerId: "usr-sarah-admin",
			startDate: "2026-02-15T00:00:00Z",
			dueDate: "2026-03-30T00:00:00Z",
			completedDate: null,
			archivedAt: null,
			createdAt: "2026-02-15T00:00:00Z",
			updatedAt: "2026-02-15T00:00:00Z",
		},
		{
			id: "task-102",
			referenceNum: 102,
			workspaceId: SEED_WORKSPACE.id,
			projectId: "proj-ecommerce",
			title: "Implement Secure Payment Settlement Ledger",
			description:
				"Record partial obligations, milestone tracking, and reversal workflows.",
			status: "todo",
			priority: "urgent",
			boardPosition: 0,
			createdBy: "usr-sarah-admin",
			assigneeId: "usr-david-member",
			reviewerId: "usr-alex-owner",
			startDate: "2026-03-01T00:00:00Z",
			dueDate: "2026-04-10T00:00:00Z",
			completedDate: null,
			archivedAt: null,
			createdAt: "2026-02-20T00:00:00Z",
			updatedAt: "2026-02-20T00:00:00Z",
		},
		{
			id: "task-103",
			referenceNum: 103,
			workspaceId: SEED_WORKSPACE.id,
			projectId: "proj-mobile-app",
			title: "Setup Biometric Auth & Token Rotation",
			description:
				"Integrate secure enclave biometric unlocks and seamless refresh token flows.",
			status: "done",
			priority: "high",
			boardPosition: 0,
			createdBy: "usr-alex-owner",
			assigneeId: "usr-david-member",
			reviewerId: "usr-sarah-admin",
			startDate: "2026-01-15T00:00:00Z",
			dueDate: "2026-02-25T00:00:00Z",
			completedDate: "2026-02-24T18:00:00Z",
			archivedAt: null,
			createdAt: "2026-01-15T00:00:00Z",
			updatedAt: "2026-02-24T18:00:00Z",
		},
		{
			id: "task-104",
			referenceNum: 104,
			workspaceId: SEED_WORKSPACE.id,
			projectId: "proj-ecommerce",
			title: "Accessibility Review & Screen Reader Testing",
			description:
				"Audit keyboard navigation, focus management, and WCAG AA contrast compliance.",
			status: "in_review",
			priority: "medium",
			boardPosition: 0,
			createdBy: "usr-sarah-admin",
			assigneeId: "usr-elena-member",
			reviewerId: "usr-alex-owner",
			startDate: "2026-03-05T00:00:00Z",
			dueDate: "2026-04-05T00:00:00Z",
			completedDate: null,
			archivedAt: null,
			createdAt: "2026-03-05T00:00:00Z",
			updatedAt: "2026-03-05T00:00:00Z",
		},
		{
			id: "task-105",
			referenceNum: 105,
			workspaceId: SEED_WORKSPACE.id,
			projectId: "proj-mobile-app",
			title: "Offline Sync Engine Architecture",
			description:
				"Queue mutations during network outages and resolve schema diffs safely.",
			status: "backlog",
			priority: "low",
			boardPosition: 0,
			createdBy: "usr-alex-owner",
			assigneeId: null,
			reviewerId: null,
			startDate: null,
			dueDate: "2026-05-15T00:00:00Z",
			completedDate: null,
			archivedAt: null,
			createdAt: "2026-03-10T00:00:00Z",
			updatedAt: "2026-03-10T00:00:00Z",
		},
	];
	subtasks: Subtask[] = [
		{
			id: "sub-1",
			taskId: "task-101",
			title: "Design desktop layout in Figma",
			isCompleted: true,
			sortOrder: 0,
			createdAt: "2026-02-15T00:00:00Z",
			updatedAt: "2026-02-16T00:00:00Z",
		},
		{
			id: "sub-2",
			taskId: "task-101",
			title: "Generate mobile breakpoints tokens",
			isCompleted: true,
			sortOrder: 1,
			createdAt: "2026-02-15T00:00:00Z",
			updatedAt: "2026-02-17T00:00:00Z",
		},
		{
			id: "sub-3",
			taskId: "task-101",
			title: "Review typography scale with team",
			isCompleted: false,
			sortOrder: 2,
			createdAt: "2026-02-15T00:00:00Z",
			updatedAt: "2026-02-15T00:00:00Z",
		},
		{
			id: "sub-4",
			taskId: "task-102",
			title: "Define decimal calculation helpers",
			isCompleted: true,
			sortOrder: 0,
			createdAt: "2026-02-20T00:00:00Z",
			updatedAt: "2026-02-21T00:00:00Z",
		},
		{
			id: "sub-5",
			taskId: "task-102",
			title: "Integrate idempotent payment record mutations",
			isCompleted: false,
			sortOrder: 1,
			createdAt: "2026-02-20T00:00:00Z",
			updatedAt: "2026-02-20T00:00:00Z",
		},
	];
	transfers: TaskTransfer[] = [
		{
			id: "trans-1",
			workspaceId: SEED_WORKSPACE.id,
			taskId: "task-101",
			fromUserId: "usr-elena-member",
			toUserId: "usr-david-member",
			reason:
				"Need David to implement frontend component code while Elena works on mobile wireframes.",
			status: "pending",
			respondedAt: null,
			createdAt: "2026-03-12T10:00:00Z",
			updatedAt: "2026-03-12T10:00:00Z",
		},
	];
	comments: TaskComment[] = [
		{
			id: "cm-1",
			workspaceId: SEED_WORKSPACE.id,
			taskId: "task-101",
			userId: "usr-elena-member",
			content:
				"Initial wireframes are uploaded and reviewed. Initiating transfer to David for React component styling.",
			createdAt: "2026-03-12T09:45:00Z",
			updatedAt: "2026-03-12T09:45:00Z",
		},
	];
	activities: TaskActivity[] = [
		{
			id: "act-1",
			workspaceId: SEED_WORKSPACE.id,
			taskId: "task-101",
			actorId: "usr-alex-owner",
			entityType: "task",
			entityId: "task-101",
			action: "created_task",
			metadata: { title: "Design Responsive Product Grid" },
			createdAt: "2026-02-15T00:00:00Z",
		},
		{
			id: "act-2",
			workspaceId: SEED_WORKSPACE.id,
			taskId: "task-101",
			actorId: "usr-elena-member",
			entityType: "transfer",
			entityId: "trans-1",
			action: "requested_transfer",
			metadata: { toUser: "David Kim" },
			createdAt: "2026-03-12T10:00:00Z",
		},
	];
	paymentObligations: PaymentObligation[] = [
		{
			id: "po-1",
			workspaceId: SEED_WORKSPACE.id,
			taskId: "task-101",
			payerName: "Apex Retail Client",
			payeeName: "TeamFlow Agency",
			payerUserId: null,
			payeeUserId: "usr-alex-owner",
			agreedAmount: "35000.00",
			currency: "NPR",
			dueDate: "2026-04-15T00:00:00Z",
			notes: "Milestone 1: UX Wireframes & Prototype delivery",
			createdBy: "usr-alex-owner",
			createdAt: "2026-02-15T00:00:00Z",
			updatedAt: "2026-02-15T00:00:00Z",
		},
		{
			id: "po-2",
			workspaceId: SEED_WORKSPACE.id,
			taskId: "task-103",
			payerName: "FinTech Partners Ltd",
			payeeName: "TeamFlow Agency",
			payerUserId: null,
			payeeUserId: "usr-alex-owner",
			agreedAmount: "50000.00",
			currency: "NPR",
			dueDate: "2026-02-28T00:00:00Z",
			notes: "Security Audit & Biometric Auth completion",
			createdBy: "usr-alex-owner",
			createdAt: "2026-01-15T00:00:00Z",
			updatedAt: "2026-01-15T00:00:00Z",
		},
	];
	paymentRecords: PaymentRecord[] = [
		{
			id: "pr-1",
			workspaceId: SEED_WORKSPACE.id,
			obligationId: "po-1",
			amount: "15000.00",
			paymentDate: "2026-02-20T00:00:00Z",
			paymentMethod: "bank_transfer",
			transactionReference: "TXN-BANK-88921",
			notes: "First installment upon initial mockup signoff.",
			isReversed: false,
			reversalReason: null,
			reversedAt: null,
			reversedBy: null,
			recordedBy: "usr-sarah-admin",
			createdAt: "2026-02-20T00:00:00Z",
		},
		{
			id: "pr-2",
			workspaceId: SEED_WORKSPACE.id,
			obligationId: "po-2",
			amount: "50000.00",
			paymentDate: "2026-02-26T00:00:00Z",
			paymentMethod: "bank_transfer",
			transactionReference: "TXN-BANK-99120",
			notes: "Full payment settlement upon verification.",
			isReversed: false,
			reversalReason: null,
			reversedAt: null,
			reversedBy: null,
			recordedBy: "usr-alex-owner",
			createdAt: "2026-02-26T00:00:00Z",
		},
	];
	notifications: Notification[] = [
		{
			id: "notif-1",
			workspaceId: SEED_WORKSPACE.id,
			recipientId: "usr-david-member",
			type: "transfer_requested",
			title: "Task Transfer Requested",
			message:
				'Elena Rostova requested to transfer task "Design Responsive Product Grid & Detail Pages" to you.',
			entityType: "transfer",
			entityId: "trans-1",
			data: { taskId: "task-101" },
			isRead: false,
			readAt: null,
			createdAt: "2026-03-12T10:00:00Z",
		},
	];
}

const store = new MemoryDataStore();

// --- WORKSPACE REPOSITORY ---
export const workspaceRepository = {
	getById: async (id: string): Promise<Workspace | null> => {
		return store.workspaces.find((w) => w.id === id) || null;
	},
	getBySlug: async (slug: string): Promise<Workspace | null> => {
		return store.workspaces.find((w) => w.slug === slug) || null;
	},
	listForUser: async (userId: string): Promise<Workspace[]> => {
		const memberWorkspaceIds = store.members
			.filter((m) => m.userId === userId)
			.map((m) => m.workspaceId);
		return store.workspaces.filter((w) => memberWorkspaceIds.includes(w.id));
	},
	create: async (data: {
		name: string;
		slug: string;
		currency?: string;
		createdBy: string;
	}): Promise<Workspace> => {
		const newWs: Workspace = {
			id: `ws-${Date.now()}`,
			name: data.name,
			slug: data.slug,
			currency: data.currency || "NPR",
			createdBy: data.createdBy,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		store.workspaces.push(newWs);
		// Automatically add creator as owner
		store.members.push({
			id: `wm-${Date.now()}`,
			workspaceId: newWs.id,
			userId: data.createdBy,
			role: "owner",
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		});
		return newWs;
	},
	update: async (
		id: string,
		data: Partial<Pick<Workspace, "name" | "currency">>,
	): Promise<Workspace | null> => {
		const index = store.workspaces.findIndex((w) => w.id === id);
		if (index === -1) return null;
		store.workspaces[index] = {
			...store.workspaces[index],
			...data,
			updatedAt: new Date().toISOString(),
		};
		return store.workspaces[index];
	},
	getMember: async (
		workspaceId: string,
		userId: string,
	): Promise<WorkspaceMember | null> => {
		const m = store.members.find(
			(mem) => mem.workspaceId === workspaceId && mem.userId === userId,
		);
		if (!m) return null;
		const user = store.users.find((u) => u.id === userId);
		return { ...m, user };
	},
	listMembers: async (workspaceId: string): Promise<WorkspaceMember[]> => {
		return store.members
			.filter((m) => m.workspaceId === workspaceId)
			.map((m) => ({
				...m,
				user: store.users.find((u) => u.id === m.userId),
			}));
	},
	addMember: async (data: {
		workspaceId: string;
		userId: string;
		role: WorkspaceRole;
	}): Promise<WorkspaceMember> => {
		const existing = store.members.find(
			(m) => m.workspaceId === data.workspaceId && m.userId === data.userId,
		);
		if (existing) {
			existing.role = data.role;
			existing.updatedAt = new Date().toISOString();
			return existing;
		}
		const newMember: WorkspaceMember = {
			id: `wm-${Date.now()}`,
			workspaceId: data.workspaceId,
			userId: data.userId,
			role: data.role,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
			user: store.users.find((u) => u.id === data.userId),
		};
		store.members.push(newMember);
		return newMember;
	},
	updateMemberRole: async (
		workspaceId: string,
		userId: string,
		role: WorkspaceRole,
	): Promise<WorkspaceMember | null> => {
		const member = store.members.find(
			(m) => m.workspaceId === workspaceId && m.userId === userId,
		);
		if (!member) return null;
		member.role = role;
		member.updatedAt = new Date().toISOString();
		return member;
	},
	removeMember: async (
		workspaceId: string,
		userId: string,
	): Promise<boolean> => {
		const initialLength = store.members.length;
		store.members = store.members.filter(
			(m) => !(m.workspaceId === workspaceId && m.userId === userId),
		);
		return store.members.length < initialLength;
	},
};

// --- USER REPOSITORY ---
export const userRepository = {
	getById: async (id: string): Promise<UserProfile | null> => {
		return store.users.find((u) => u.id === id) || null;
	},
	getByEmail: async (email: string): Promise<UserProfile | null> => {
		return (
			store.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ||
			null
		);
	},
	upsertProfile: async (data: {
		id: string;
		email: string;
		fullName: string;
		avatarUrl?: string | null;
		phoneNumber?: string | null;
		jobTitle?: string | null;
		timezone?: string;
	}): Promise<UserProfile> => {
		const index = store.users.findIndex((u) => u.id === data.id);
		if (index !== -1) {
			store.users[index] = {
				...store.users[index],
				...data,
				timezone: data.timezone || store.users[index].timezone,
				updatedAt: new Date().toISOString(),
			};
			return store.users[index];
		}
		const newUser: UserProfile = {
			id: data.id,
			email: data.email,
			fullName: data.fullName,
			avatarUrl: data.avatarUrl || null,
			phoneNumber: data.phoneNumber || null,
			jobTitle: data.jobTitle || null,
			timezone: data.timezone || "Asia/Kathmandu",
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		store.users.push(newUser);
		return newUser;
	},
};

// --- PROJECT REPOSITORY ---
export const projectRepository = {
	list: async (workspaceId: string): Promise<Project[]> => {
		return store.projects
			.filter((p) => p.workspaceId === workspaceId)
			.map((p) => {
				const projectTasks = store.tasks.filter((t) => t.projectId === p.id);
				const completed = projectTasks.filter(
					(t) => t.status === "done",
				).length;
				const total = projectTasks.length;
				return {
					...p,
					manager: store.users.find((u) => u.id === p.managerId) || null,
					taskStats: {
						total,
						completed,
						progressPercentage:
							total > 0 ? Math.round((completed / total) * 100) : 0,
					},
				};
			});
	},
	getById: async (
		workspaceId: string,
		projectId: string,
	): Promise<Project | null> => {
		const p = store.projects.find(
			(proj) => proj.workspaceId === workspaceId && proj.id === projectId,
		);
		if (!p) return null;
		const projectTasks = store.tasks.filter((t) => t.projectId === p.id);
		const completed = projectTasks.filter((t) => t.status === "done").length;
		const total = projectTasks.length;
		return {
			...p,
			manager: store.users.find((u) => u.id === p.managerId) || null,
			taskStats: {
				total,
				completed,
				progressPercentage:
					total > 0 ? Math.round((completed / total) * 100) : 0,
			},
		};
	},
	create: async (
		data: Omit<Project, "id" | "createdAt" | "updatedAt">,
	): Promise<Project> => {
		const newProj: Project = {
			...data,
			id: `proj-${Date.now()}`,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		store.projects.push(newProj);
		return newProj;
	},
	update: async (
		workspaceId: string,
		projectId: string,
		data: Partial<Project>,
	): Promise<Project | null> => {
		const index = store.projects.findIndex(
			(p) => p.workspaceId === workspaceId && p.id === projectId,
		);
		if (index === -1) return null;
		store.projects[index] = {
			...store.projects[index],
			...data,
			updatedAt: new Date().toISOString(),
		};
		return store.projects[index];
	},
};

// --- TASK REPOSITORY ---
export const taskRepository = {
	list: async (
		workspaceId: string,
		filters?: {
			projectId?: string;
			assigneeId?: string;
			status?: TaskStatus;
			priority?: string;
			search?: string;
		},
	): Promise<Task[]> => {
		let list = store.tasks.filter(
			(t) => t.workspaceId === workspaceId && !t.archivedAt,
		);

		if (filters?.projectId) {
			list = list.filter((t) => t.projectId === filters.projectId);
		}
		if (filters?.assigneeId) {
			list = list.filter((t) => t.assigneeId === filters.assigneeId);
		}
		if (filters?.status) {
			list = list.filter((t) => t.status === filters.status);
		}
		if (filters?.priority) {
			list = list.filter((t) => t.priority === filters.priority);
		}
		if (filters?.search) {
			const q = filters.search.toLowerCase();
			list = list.filter(
				(t) =>
					t.title.toLowerCase().includes(q) ||
					t.description?.toLowerCase().includes(q),
			);
		}

		return list.map((t) => {
			const subs = store.subtasks.filter((s) => s.taskId === t.id);
			const activeTransfer =
				store.transfers.find(
					(tr) => tr.taskId === t.id && tr.status === "pending",
				) || null;
			return {
				...t,
				project: store.projects.find((p) => p.id === t.projectId) || null,
				assignee: store.users.find((u) => u.id === t.assigneeId) || null,
				creator: store.users.find((u) => u.id === t.createdBy) || null,
				subtasks: subs,
				subtaskProgress: calculateSubtaskProgress(subs),
				activeTransfer,
			};
		});
	},
	getById: async (
		workspaceId: string,
		taskId: string,
	): Promise<Task | null> => {
		const t = store.tasks.find(
			(task) => task.workspaceId === workspaceId && task.id === taskId,
		);
		if (!t) return null;
		const subs = store.subtasks.filter((s) => s.taskId === t.id);
		const activeTransfer =
			store.transfers.find(
				(tr) => tr.taskId === t.id && tr.status === "pending",
			) || null;
		const obligation = store.paymentObligations.find((o) => o.taskId === t.id);
		let paymentObligation: PaymentObligationWithSummary | null = null;
		if (obligation) {
			const records = store.paymentRecords.filter(
				(r) => r.obligationId === obligation.id,
			);
			const summary = calculatePaymentSummary(
				obligation.agreedAmount,
				records,
				obligation.dueDate,
			);
			paymentObligation = {
				...obligation,
				...summary,
				records,
				taskTitle: t.title,
			};
		}
		return {
			...t,
			project: store.projects.find((p) => p.id === t.projectId) || null,
			assignee: store.users.find((u) => u.id === t.assigneeId) || null,
			creator: store.users.find((u) => u.id === t.createdBy) || null,
			subtasks: subs,
			subtaskProgress: calculateSubtaskProgress(subs),
			activeTransfer,
			paymentObligation,
		};
	},
	create: async (data: {
		workspaceId: string;
		projectId?: string | null;
		title: string;
		description?: string | null;
		status?: TaskStatus;
		priority?: Task["priority"];
		assigneeId?: string | null;
		reviewerId?: string | null;
		startDate?: string | null;
		dueDate?: string | null;
		createdBy: string;
	}): Promise<Task> => {
		const highestRef = store.tasks
			.filter((t) => t.workspaceId === data.workspaceId)
			.reduce((max, t) => Math.max(max, t.referenceNum), 100);

		const newTask: Task = {
			id: `task-${Date.now()}`,
			referenceNum: highestRef + 1,
			workspaceId: data.workspaceId,
			projectId: data.projectId || null,
			title: data.title,
			description: data.description || null,
			status: data.status || "backlog",
			priority: data.priority || "medium",
			boardPosition: 0,
			createdBy: data.createdBy,
			assigneeId: data.assigneeId || null,
			reviewerId: data.reviewerId || null,
			startDate: data.startDate || null,
			dueDate: data.dueDate || null,
			completedDate: null,
			archivedAt: null,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		store.tasks.push(newTask);

		// Record activity
		store.activities.push({
			id: `act-${Date.now()}`,
			workspaceId: data.workspaceId,
			taskId: newTask.id,
			actorId: data.createdBy,
			entityType: "task",
			entityId: newTask.id,
			action: "created_task",
			metadata: { title: newTask.title },
			createdAt: new Date().toISOString(),
		});

		return newTask;
	},
	update: async (
		workspaceId: string,
		taskId: string,
		data: Partial<Task>,
	): Promise<Task | null> => {
		const index = store.tasks.findIndex(
			(t) => t.workspaceId === workspaceId && t.id === taskId,
		);
		if (index === -1) return null;

		const current = store.tasks[index];
		const updated: Task = {
			...current,
			...data,
			completedDate:
				data.status === "done" && current.status !== "done"
					? new Date().toISOString()
					: data.status && data.status !== "done"
						? null
						: current.completedDate,
			updatedAt: new Date().toISOString(),
		};
		store.tasks[index] = updated;
		return updated;
	},
	updateStatusAndPosition: async (
		workspaceId: string,
		taskId: string,
		status: TaskStatus,
		newPosition: number,
	): Promise<Task | null> => {
		const task = store.tasks.find(
			(t) => t.workspaceId === workspaceId && t.id === taskId,
		);
		if (!task) return null;
		task.status = status;
		task.boardPosition = newPosition;
		task.completedDate = status === "done" ? new Date().toISOString() : null;
		task.updatedAt = new Date().toISOString();
		return task;
	},
	createSubtask: async (
		taskId: string,
		title: string,
		sortOrder = 0,
	): Promise<Subtask> => {
		const newSub: Subtask = {
			id: `sub-${Date.now()}`,
			taskId,
			title,
			isCompleted: false,
			sortOrder,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		store.subtasks.push(newSub);
		return newSub;
	},
	toggleSubtask: async (
		subtaskId: string,
		isCompleted: boolean,
	): Promise<Subtask | null> => {
		const sub = store.subtasks.find((s) => s.id === subtaskId);
		if (!sub) return null;
		sub.isCompleted = isCompleted;
		sub.updatedAt = new Date().toISOString();
		return sub;
	},
	deleteSubtask: async (subtaskId: string): Promise<boolean> => {
		const len = store.subtasks.length;
		store.subtasks = store.subtasks.filter((s) => s.id !== subtaskId);
		return store.subtasks.length < len;
	},
	listComments: async (taskId: string): Promise<TaskComment[]> => {
		return store.comments
			.filter((c) => c.taskId === taskId)
			.map((c) => ({
				...c,
				user: store.users.find((u) => u.id === c.userId),
			}))
			.sort(
				(a, b) =>
					new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
			);
	},
	addComment: async (
		workspaceId: string,
		taskId: string,
		userId: string,
		content: string,
	): Promise<TaskComment> => {
		const newComment: TaskComment = {
			id: `cm-${Date.now()}`,
			workspaceId,
			taskId,
			userId,
			content,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
			user: store.users.find((u) => u.id === userId),
		};
		store.comments.push(newComment);
		return newComment;
	},
	listActivity: async (
		workspaceId: string,
		taskId?: string,
	): Promise<TaskActivity[]> => {
		let list = store.activities.filter((a) => a.workspaceId === workspaceId);
		if (taskId) {
			list = list.filter((a) => a.taskId === taskId);
		}
		return list
			.map((a) => ({
				...a,
				actor: store.users.find((u) => u.id === a.actorId),
			}))
			.sort(
				(a, b) =>
					new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
			);
	},
};

// --- TRANSFER REPOSITORY ---
export const transferRepository = {
	getById: async (transferId: string): Promise<TaskTransfer | null> => {
		const tr = store.transfers.find((t) => t.id === transferId);
		if (!tr) return null;
		return {
			...tr,
			fromUser: store.users.find((u) => u.id === tr.fromUserId),
			toUser: store.users.find((u) => u.id === tr.toUserId),
			task: store.tasks.find((t) => t.id === tr.taskId),
		};
	},
	getActivePendingForTask: async (
		taskId: string,
	): Promise<TaskTransfer | null> => {
		const tr = store.transfers.find(
			(t) => t.taskId === taskId && t.status === "pending",
		);
		return tr || null;
	},
	listForWorkspace: async (workspaceId: string): Promise<TaskTransfer[]> => {
		return store.transfers
			.filter((t) => t.workspaceId === workspaceId)
			.map((t) => ({
				...t,
				fromUser: store.users.find((u) => u.id === t.fromUserId),
				toUser: store.users.find((u) => u.id === t.toUserId),
				task: store.tasks.find((task) => task.id === t.taskId),
			}))
			.sort(
				(a, b) =>
					new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
			);
	},
	create: async (data: {
		workspaceId: string;
		taskId: string;
		fromUserId: string;
		toUserId: string;
		reason?: string | null;
	}): Promise<TaskTransfer> => {
		const newTransfer: TaskTransfer = {
			id: `trans-${Date.now()}`,
			workspaceId: data.workspaceId,
			taskId: data.taskId,
			fromUserId: data.fromUserId,
			toUserId: data.toUserId,
			reason: data.reason || null,
			status: "pending",
			respondedAt: null,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
			fromUser: store.users.find((u) => u.id === data.fromUserId),
			toUser: store.users.find((u) => u.id === data.toUserId),
		};
		store.transfers.push(newTransfer);

		// Record activity
		store.activities.push({
			id: `act-${Date.now()}`,
			workspaceId: data.workspaceId,
			taskId: data.taskId,
			actorId: data.fromUserId,
			entityType: "transfer",
			entityId: newTransfer.id,
			action: "transfer_requested",
			metadata: {
				from: newTransfer.fromUser?.fullName,
				to: newTransfer.toUser?.fullName,
				reason: data.reason,
			},
			createdAt: new Date().toISOString(),
		});

		// Create notification for recipient
		const task = store.tasks.find((t) => t.id === data.taskId);
		store.notifications.push({
			id: `notif-${Date.now()}`,
			workspaceId: data.workspaceId,
			recipientId: data.toUserId,
			type: "transfer_requested",
			title: "Task Handover Requested",
			message: `${newTransfer.fromUser?.fullName || "A team member"} requested to transfer task "${task?.title || "Task"}" to you.`,
			entityType: "transfer",
			entityId: newTransfer.id,
			data: { taskId: data.taskId },
			isRead: false,
			readAt: null,
			createdAt: new Date().toISOString(),
		});

		return newTransfer;
	},
	accept: async (
		transferId: string,
		actorId: string,
	): Promise<{ transfer: TaskTransfer; task: Task }> => {
		const transfer = store.transfers.find((t) => t.id === transferId);
		if (!transfer) throw new Error("Transfer not found.");
		if (transfer.status !== "pending")
			throw new Error("Transfer is no longer pending.");

		const task = store.tasks.find((t) => t.id === transfer.taskId);
		if (!task) throw new Error("Task not found.");

		// Atomic update
		transfer.status = "accepted";
		transfer.respondedAt = new Date().toISOString();
		transfer.updatedAt = new Date().toISOString();

		task.assigneeId = transfer.toUserId;
		task.updatedAt = new Date().toISOString();

		// Record activity
		store.activities.push({
			id: `act-${Date.now()}`,
			workspaceId: transfer.workspaceId,
			taskId: task.id,
			actorId,
			entityType: "transfer",
			entityId: transfer.id,
			action: "transfer_accepted",
			metadata: { newAssigneeId: transfer.toUserId },
			createdAt: new Date().toISOString(),
		});

		// Notify original sender
		store.notifications.push({
			id: `notif-${Date.now()}`,
			workspaceId: transfer.workspaceId,
			recipientId: transfer.fromUserId,
			type: "transfer_accepted",
			title: "Task Handover Accepted",
			message: `Your task transfer request for "${task.title}" was accepted.`,
			entityType: "transfer",
			entityId: transfer.id,
			data: { taskId: task.id },
			isRead: false,
			readAt: null,
			createdAt: new Date().toISOString(),
		});

		return { transfer, task };
	},
	reject: async (
		transferId: string,
		actorId: string,
	): Promise<TaskTransfer> => {
		const transfer = store.transfers.find((t) => t.id === transferId);
		if (!transfer) throw new Error("Transfer not found.");
		if (transfer.status !== "pending")
			throw new Error("Transfer is no longer pending.");

		transfer.status = "rejected";
		transfer.respondedAt = new Date().toISOString();
		transfer.updatedAt = new Date().toISOString();

		const task = store.tasks.find((t) => t.id === transfer.taskId);

		// Record activity
		store.activities.push({
			id: `act-${Date.now()}`,
			workspaceId: transfer.workspaceId,
			taskId: transfer.taskId,
			actorId,
			entityType: "transfer",
			entityId: transfer.id,
			action: "transfer_rejected",
			createdAt: new Date().toISOString(),
		});

		// Notify original sender
		store.notifications.push({
			id: `notif-${Date.now()}`,
			workspaceId: transfer.workspaceId,
			recipientId: transfer.fromUserId,
			type: "transfer_rejected",
			title: "Task Handover Rejected",
			message: `Your task transfer request for "${task?.title || "Task"}" was declined.`,
			entityType: "transfer",
			entityId: transfer.id,
			data: { taskId: transfer.taskId },
			isRead: false,
			readAt: null,
			createdAt: new Date().toISOString(),
		});

		return transfer;
	},
	cancel: async (
		transferId: string,
		actorId: string,
	): Promise<TaskTransfer> => {
		const transfer = store.transfers.find((t) => t.id === transferId);
		if (!transfer) throw new Error("Transfer not found.");
		if (transfer.status !== "pending")
			throw new Error("Transfer is no longer pending.");

		transfer.status = "cancelled";
		transfer.respondedAt = new Date().toISOString();
		transfer.updatedAt = new Date().toISOString();

		store.activities.push({
			id: `act-${Date.now()}`,
			workspaceId: transfer.workspaceId,
			taskId: transfer.taskId,
			actorId,
			entityType: "transfer",
			entityId: transfer.id,
			action: "transfer_cancelled",
			createdAt: new Date().toISOString(),
		});

		return transfer;
	},
};

// --- PAYMENT REPOSITORY ---
export const paymentRepository = {
	listObligations: async (
		workspaceId: string,
	): Promise<PaymentObligationWithSummary[]> => {
		const obligations = store.paymentObligations.filter(
			(o) => o.workspaceId === workspaceId,
		);
		return obligations.map((o) => {
			const records = store.paymentRecords.filter(
				(r) => r.obligationId === o.id,
			);
			const summary = calculatePaymentSummary(
				o.agreedAmount,
				records,
				o.dueDate,
			);
			const task = store.tasks.find((t) => t.id === o.taskId);
			return {
				...o,
				...summary,
				records: records.map((r) => ({
					...r,
					recorder: store.users.find((u) => u.id === r.recordedBy),
				})),
				taskTitle: task?.title || "Task",
			};
		});
	},
	getObligationById: async (
		obligationId: string,
	): Promise<PaymentObligationWithSummary | null> => {
		const o = store.paymentObligations.find((ob) => ob.id === obligationId);
		if (!o) return null;
		const records = store.paymentRecords.filter((r) => r.obligationId === o.id);
		const summary = calculatePaymentSummary(o.agreedAmount, records, o.dueDate);
		const task = store.tasks.find((t) => t.id === o.taskId);
		return {
			...o,
			...summary,
			records: records.map((r) => ({
				...r,
				recorder: store.users.find((u) => u.id === r.recordedBy),
			})),
			taskTitle: task?.title || "Task",
		};
	},
	createObligation: async (data: {
		workspaceId: string;
		taskId: string;
		payerName: string;
		payeeName: string;
		agreedAmount: string;
		currency?: string;
		dueDate?: string | null;
		notes?: string | null;
		createdBy: string;
	}): Promise<PaymentObligation> => {
		const newObligation: PaymentObligation = {
			id: `po-${Date.now()}`,
			workspaceId: data.workspaceId,
			taskId: data.taskId,
			payerName: data.payerName,
			payeeName: data.payeeName,
			agreedAmount: data.agreedAmount,
			currency: data.currency || "NPR",
			dueDate: data.dueDate || null,
			notes: data.notes || null,
			createdBy: data.createdBy,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		store.paymentObligations.push(newObligation);

		store.activities.push({
			id: `act-${Date.now()}`,
			workspaceId: data.workspaceId,
			taskId: data.taskId,
			actorId: data.createdBy,
			entityType: "payment",
			entityId: newObligation.id,
			action: "created_payment_obligation",
			metadata: { amount: newObligation.agreedAmount },
			createdAt: new Date().toISOString(),
		});

		return newObligation;
	},
	recordPayment: async (data: {
		workspaceId: string;
		obligationId: string;
		amount: string;
		paymentDate: string;
		paymentMethod: PaymentRecord["paymentMethod"];
		transactionReference?: string | null;
		notes?: string | null;
		recordedBy: string;
	}): Promise<PaymentRecord> => {
		const obligation = store.paymentObligations.find(
			(o) => o.id === data.obligationId,
		);
		if (!obligation) throw new Error("Payment obligation not found.");

		const existingRecords = store.paymentRecords.filter(
			(r) => r.obligationId === data.obligationId,
		);
		const validation = canAcceptPayment(
			obligation.agreedAmount,
			existingRecords,
			data.amount,
		);
		if (!validation.valid) {
			throw new Error(validation.error || "Payment exceeds balance.");
		}

		const newRecord: PaymentRecord = {
			id: `pr-${Date.now()}`,
			workspaceId: data.workspaceId,
			obligationId: data.obligationId,
			amount: data.amount,
			paymentDate: data.paymentDate,
			paymentMethod: data.paymentMethod,
			transactionReference: data.transactionReference || null,
			notes: data.notes || null,
			isReversed: false,
			reversalReason: null,
			reversedAt: null,
			reversedBy: null,
			recordedBy: data.recordedBy,
			createdAt: new Date().toISOString(),
			recorder: store.users.find((u) => u.id === data.recordedBy),
		};
		store.paymentRecords.push(newRecord);

		store.activities.push({
			id: `act-${Date.now()}`,
			workspaceId: data.workspaceId,
			taskId: obligation.taskId,
			actorId: data.recordedBy,
			entityType: "payment",
			entityId: newRecord.id,
			action: "recorded_payment",
			metadata: { amount: newRecord.amount, method: newRecord.paymentMethod },
			createdAt: new Date().toISOString(),
		});

		return newRecord;
	},
	reversePayment: async (
		recordId: string,
		reason: string,
		reversedBy: string,
	): Promise<PaymentRecord> => {
		const record = store.paymentRecords.find((r) => r.id === recordId);
		if (!record) throw new Error("Payment record not found.");
		if (record.isReversed) throw new Error("Payment is already reversed.");

		record.isReversed = true;
		record.reversalReason = reason;
		record.reversedAt = new Date().toISOString();
		record.reversedBy = reversedBy;

		const obligation = store.paymentObligations.find(
			(o) => o.id === record.obligationId,
		);

		store.activities.push({
			id: `act-${Date.now()}`,
			workspaceId: record.workspaceId,
			taskId: obligation?.taskId || null,
			actorId: reversedBy,
			entityType: "payment",
			entityId: record.id,
			action: "reversed_payment",
			metadata: { amount: record.amount, reason },
			createdAt: new Date().toISOString(),
		});

		return record;
	},
};

// --- NOTIFICATION REPOSITORY ---
export const notificationRepository = {
	listForUser: async (
		workspaceId: string,
		userId: string,
	): Promise<Notification[]> => {
		return store.notifications
			.filter((n) => n.workspaceId === workspaceId && n.recipientId === userId)
			.sort(
				(a, b) =>
					new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
			);
	},
	markAsRead: async (
		notificationId: string,
		userId: string,
	): Promise<boolean> => {
		const notif = store.notifications.find(
			(n) => n.id === notificationId && n.recipientId === userId,
		);
		if (!notif) return false;
		notif.isRead = true;
		notif.readAt = new Date().toISOString();
		return true;
	},
	markAllAsRead: async (
		workspaceId: string,
		userId: string,
	): Promise<number> => {
		let count = 0;
		for (const n of store.notifications) {
			if (
				n.workspaceId === workspaceId &&
				n.recipientId === userId &&
				!n.isRead
			) {
				n.isRead = true;
				n.readAt = new Date().toISOString();
				count++;
			}
		}
		return count;
	},
};

// --- DASHBOARD REPOSITORY ---
export const dashboardRepository = {
	getMetrics: async (
		workspaceId: string,
		userId: string,
		canViewFinancials: boolean,
	): Promise<DashboardMetrics> => {
		const tasks = store.tasks.filter(
			(t) => t.workspaceId === workspaceId && !t.archivedAt,
		);
		const myAssignedTasks = tasks.filter((t) => t.assigneeId === userId).length;
		const inProgressTasks = tasks.filter(
			(t) => t.status === "in_progress",
		).length;
		const completedTasks = tasks.filter((t) => t.status === "done").length;
		const overdueTasks = tasks.filter((t) => {
			if (t.status === "done" || !t.dueDate) return false;
			return new Date(t.dueDate).getTime() < Date.now();
		}).length;

		const pendingTransfersCount = store.transfers.filter(
			(tr) =>
				tr.workspaceId === workspaceId &&
				tr.toUserId === userId &&
				tr.status === "pending",
		).length;

		let financialSummary = null;
		if (canViewFinancials) {
			const obligations = await paymentRepository.listObligations(workspaceId);
			let totalAgreed = BigInt(0);
			let totalPaid = BigInt(0);
			let outstanding = BigInt(0);
			let overdue = BigInt(0);

			for (const o of obligations) {
				const summary = calculatePaymentSummary(
					o.agreedAmount,
					o.records,
					o.dueDate,
				);
				const agreed = BigInt(Math.round(Number(o.agreedAmount) * 100));
				const paid = BigInt(Math.round(Number(summary.totalPaid) * 100));
				const bal = BigInt(
					Math.round(Number(summary.outstandingBalance) * 100),
				);

				totalAgreed += agreed;
				totalPaid += paid;
				outstanding += bal;
				if (summary.isOverdue) {
					overdue += bal;
				}
			}

			financialSummary = {
				currency: "NPR",
				totalAgreed: (Number(totalAgreed) / 100).toFixed(2),
				totalPaid: (Number(totalPaid) / 100).toFixed(2),
				outstanding: (Number(outstanding) / 100).toFixed(2),
				overdue: (Number(overdue) / 100).toFixed(2),
			};
		}

		return {
			totalActiveTasks: tasks.filter((t) => t.status !== "done").length,
			myAssignedTasks,
			inProgressTasks,
			completedTasks,
			overdueTasks,
			pendingTransfersCount,
			financialSummary,
		};
	},
};
