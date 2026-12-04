import fs from "node:fs";
import path from "node:path";
import {
	calculatePaymentSummary,
	calculateSubtaskProgress,
	canAcceptPayment,
} from "@/lib/calculations";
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
	WorkspaceInvitation,
	WorkspaceMember,
	WorkspaceRole,
} from "@/types";

// Seed user profiles: Admin and Member accounts
export const SEED_USERS: UserProfile[] = [
	{
		id: "usr-admin",
		email: "master@taxcare.com.np",
		fullName: "Admin",
		jobTitle: "System Administrator",
		timezone: "Asia/Kathmandu",
		createdAt: "2026-01-01T00:00:00Z",
		updatedAt: "2026-01-01T00:00:00Z",
	},
	{
		id: "usr-member",
		email: "member@teamflow.io",
		fullName: "Member",
		jobTitle: "Team Member",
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
	createdBy: "usr-admin",
	createdAt: "2026-01-01T00:00:00Z",
	updatedAt: "2026-01-01T00:00:00Z",
};

// In-Memory Data Store for fast local development and hermetic testing
class MemoryDataStore {
	users: UserProfile[] = [...SEED_USERS];
	workspaces: Workspace[] = [SEED_WORKSPACE];
	members: WorkspaceMember[] = [
		{
			id: "wm-admin",
			workspaceId: SEED_WORKSPACE.id,
			userId: "usr-admin",
			role: "owner",
			createdAt: "2026-01-01T00:00:00Z",
			updatedAt: "2026-01-01T00:00:00Z",
		},
		{
			id: "wm-member",
			workspaceId: SEED_WORKSPACE.id,
			userId: "usr-member",
			role: "member",
			createdAt: "2026-01-01T00:00:00Z",
			updatedAt: "2026-01-01T00:00:00Z",
		},
	];
	invitations: WorkspaceInvitation[] = [];
	projects: Project[] = [];
	tasks: Task[] = [];
	subtasks: Subtask[] = [];
	transfers: TaskTransfer[] = [];
	comments: TaskComment[] = [];
	activities: TaskActivity[] = [];
	paymentObligations: PaymentObligation[] = [];
	paymentRecords: PaymentRecord[] = [];
	notifications: Notification[] = [];
	clients: Client[] = [];

	private getStoreFilePath(): string {
		return path.join(process.cwd(), ".data", "teamflow-store.json");
	}

	private isPersistenceEnabled(): boolean {
		return process.env.NODE_ENV !== "test" && !process.env.VITEST;
	}

	constructor() {
		this.load();
	}

	load(): void {
		if (!this.isPersistenceEnabled()) return;
		try {
			const filePath = this.getStoreFilePath();
			if (!fs.existsSync(filePath)) return;
			const raw = fs.readFileSync(filePath, "utf8");
			if (!raw.trim()) return;
			const parsed = JSON.parse(raw) as Partial<MemoryDataStore>;
			if (Array.isArray(parsed.users) && parsed.users.length > 0) {
				this.users = parsed.users;
			}
			if (Array.isArray(parsed.workspaces) && parsed.workspaces.length > 0) {
				this.workspaces = parsed.workspaces;
			}
			if (Array.isArray(parsed.members) && parsed.members.length > 0) {
				this.members = parsed.members;
			}
			if (Array.isArray(parsed.invitations)) {
				this.invitations = parsed.invitations;
			}
			if (Array.isArray(parsed.projects)) this.projects = parsed.projects;
			if (Array.isArray(parsed.tasks)) this.tasks = parsed.tasks;
			if (Array.isArray(parsed.subtasks)) this.subtasks = parsed.subtasks;
			if (Array.isArray(parsed.transfers)) this.transfers = parsed.transfers;
			if (Array.isArray(parsed.comments)) this.comments = parsed.comments;
			if (Array.isArray(parsed.activities)) this.activities = parsed.activities;
			if (Array.isArray(parsed.paymentObligations)) {
				this.paymentObligations = parsed.paymentObligations;
			}
			if (Array.isArray(parsed.paymentRecords)) {
				this.paymentRecords = parsed.paymentRecords;
			}
			if (Array.isArray(parsed.notifications)) {
				this.notifications = parsed.notifications;
			}
			if (Array.isArray(parsed.clients)) this.clients = parsed.clients;
		} catch {
			// Ignore corrupted or unreadable store file
		}
	}

	save(): void {
		if (!this.isPersistenceEnabled()) return;
		try {
			const filePath = this.getStoreFilePath();
			const dir = path.dirname(filePath);
			if (!fs.existsSync(dir)) {
				fs.mkdirSync(dir, { recursive: true });
			}
			fs.writeFileSync(
				filePath,
				JSON.stringify(
					{
						users: this.users,
						workspaces: this.workspaces,
						members: this.members,
						invitations: this.invitations,
						projects: this.projects,
						tasks: this.tasks,
						subtasks: this.subtasks,
						transfers: this.transfers,
						comments: this.comments,
						activities: this.activities,
						paymentObligations: this.paymentObligations,
						paymentRecords: this.paymentRecords,
						notifications: this.notifications,
						clients: this.clients,
					},
					null,
					2,
				),
				"utf8",
			);
		} catch {
			// Ignore write errors in read-only environments
		}
	}
}

const globalForStore = globalThis as unknown as {
	__teamflowStore?: MemoryDataStore;
};
const store = globalForStore.__teamflowStore ?? new MemoryDataStore();
globalForStore.__teamflowStore = store;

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
			appName: "TeamFlow",
			logoUrl: null,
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
		store.save();
		return newMember;
	},
	update: async (
		id: string,
		data: {
			name?: string;
			appName?: string | null;
			logoUrl?: string | null;
			slug?: string;
			currency?: string;
		},
	): Promise<Workspace | null> => {
		const ws = store.workspaces.find((w) => w.id === id);
		if (!ws) return null;
		if (data.name !== undefined) ws.name = data.name;
		if (data.appName !== undefined) ws.appName = data.appName;
		if (data.logoUrl !== undefined) ws.logoUrl = data.logoUrl;
		if (data.slug !== undefined) ws.slug = data.slug;
		if (data.currency !== undefined) ws.currency = data.currency;
		ws.updatedAt = new Date().toISOString();
		store.save();
		return ws;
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
		store.save();
		return member;
	},
	updateMemberDetails: async (
		workspaceId: string,
		targetUserId: string,
		data: {
			fullName?: string;
			email?: string;
			jobTitle?: string | null;
			phoneNumber?: string | null;
			role?: WorkspaceRole;
		},
	): Promise<WorkspaceMember | null> => {
		const member = store.members.find(
			(m) => m.workspaceId === workspaceId && m.userId === targetUserId,
		);
		if (!member) return null;

		const user = store.users.find((u) => u.id === targetUserId);
		if (user) {
			if (data.fullName !== undefined) user.fullName = data.fullName;
			if (data.email !== undefined) user.email = data.email;
			if (data.jobTitle !== undefined) user.jobTitle = data.jobTitle;
			if (data.phoneNumber !== undefined) user.phoneNumber = data.phoneNumber;
			user.updatedAt = new Date().toISOString();
		}

		if (data.role !== undefined) {
			member.role = data.role;
		}
		member.updatedAt = new Date().toISOString();
		store.save();

		return {
			...member,
			user: user || undefined,
		};
	},
	removeMember: async (
		workspaceId: string,
		userId: string,
	): Promise<boolean> => {
		const initialLength = store.members.length;
		store.members = store.members.filter(
			(m) => !(m.workspaceId === workspaceId && m.userId === userId),
		);
		const removed = store.members.length < initialLength;
		if (removed) store.save();
		return removed;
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
	recordPresence: async (
		userId: string,
		action: "heartbeat" | "login" | "logout",
	): Promise<UserProfile | null> => {
		const user = store.users.find((u) => u.id === userId);
		if (!user) return null;
		const now = new Date().toISOString();
		if (action === "login") {
			user.isOnline = true;
			user.lastLoginAt = now;
			user.lastActiveAt = now;
		} else if (action === "heartbeat") {
			user.isOnline = true;
			user.lastActiveAt = now;
			if (!user.lastLoginAt) {
				user.lastLoginAt = now;
			}
		} else if (action === "logout") {
			user.isOnline = false;
			user.lastLogoutAt = now;
		}
		user.updatedAt = now;
		store.save();
		return user;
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
		store.save();
		return newUser;
	},
};

// --- PROJECT REPOSITORY ---
const populateProject = (p: Project): Project => {
	const projectTasks = store.tasks.filter((t) => t.projectId === p.id);
	const completed = projectTasks.filter((t) => t.status === "done").length;
	const total = projectTasks.length;
	const memberIds = p.memberIds || [];
	const members = store.users.filter((u) => memberIds.includes(u.id));
	return {
		...p,
		memberIds,
		members,
		manager: store.users.find((u) => u.id === p.managerId) || null,
		taskStats: {
			total,
			completed,
			progressPercentage: total > 0 ? Math.round((completed / total) * 100) : 0,
		},
	};
};

export const projectRepository = {
	list: async (workspaceId: string): Promise<Project[]> => {
		return store.projects
			.filter((p) => p.workspaceId === workspaceId)
			.map(populateProject);
	},
	getById: async (
		workspaceId: string,
		projectId: string,
	): Promise<Project | null> => {
		const p = store.projects.find(
			(proj) => proj.workspaceId === workspaceId && proj.id === projectId,
		);
		if (!p) return null;
		return populateProject(p);
	},
	create: async (
		data: Omit<Project, "id" | "createdAt" | "updatedAt">,
	): Promise<Project> => {
		const newProj: Project = {
			...data,
			memberIds: data.memberIds || [],
			id: `proj-${Date.now()}`,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		store.projects.push(newProj);
		store.save();
		return populateProject(newProj);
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
		return populateProject(store.projects[index]);
	},
	delete: async (workspaceId: string, projectId: string): Promise<boolean> => {
		const index = store.projects.findIndex(
			(p) => p.workspaceId === workspaceId && p.id === projectId,
		);
		if (index === -1) return false;
		store.projects.splice(index, 1);
		return true;
	},
};

// --- TASK REPOSITORY ---
const populateTask = (t: Task): Task => {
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
};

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

		return list.map(populateTask);
	},
	getById: async (
		workspaceId: string,
		taskId: string,
	): Promise<Task | null> => {
		const t = store.tasks.find(
			(task) => task.workspaceId === workspaceId && task.id === taskId,
		);
		if (!t) return null;
		return populateTask(t);
	},
	create: async (data: {
		workspaceId: string;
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
		createdBy: string;
	}): Promise<Task> => {
		const highestRef = store.tasks
			.filter((t) => t.workspaceId === data.workspaceId)
			.reduce((max, t) => Math.max(max, t.referenceNum), 100);

		const newTask: Task = {
			id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			referenceNum: highestRef + 1,
			workspaceId: data.workspaceId,
			projectId: data.projectId || null,
			clientName: data.clientName || null,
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

		store.save();
		return populateTask(newTask);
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
		return populateTask(updated);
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
		store.save();
		return populateTask(task);
	},
	delete: async (workspaceId: string, taskId: string): Promise<boolean> => {
		const index = store.tasks.findIndex(
			(t) => t.workspaceId === workspaceId && t.id === taskId,
		);
		if (index === -1) return false;
		store.tasks.splice(index, 1);
		store.subtasks = store.subtasks.filter((s) => s.taskId !== taskId);
		store.transfers = store.transfers.filter((tr) => tr.taskId !== taskId);
		store.comments = store.comments.filter((c) => c.taskId !== taskId);
		const removedObligationIds = new Set(
			store.paymentObligations
				.filter((o) => o.taskId === taskId)
				.map((o) => o.id),
		);
		store.paymentObligations = store.paymentObligations.filter(
			(o) => o.taskId !== taskId,
		);
		if (removedObligationIds.size > 0) {
			store.paymentRecords = store.paymentRecords.filter(
				(r) => !removedObligationIds.has(r.obligationId),
			);
		}
		store.save();
		return true;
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
		store.save();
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
		store.save();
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
		store.save();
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
			const task = o.taskId ? store.tasks.find((t) => t.id === o.taskId) : null;
			const project = task?.projectId
				? store.projects.find((p) => p.id === task.projectId)
				: null;
			return {
				...o,
				...summary,
				records: records.map((r) => ({
					...r,
					recorder: store.users.find((u) => u.id === r.recordedBy),
				})),
				taskTitle: task?.title || o.payerName || "Client Retainer",
				projectName: project?.name || task?.title || null,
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
		const task = o.taskId ? store.tasks.find((t) => t.id === o.taskId) : null;
		const project = task?.projectId
			? store.projects.find((p) => p.id === task.projectId)
			: null;
		return {
			...o,
			...summary,
			records: records.map((r) => ({
				...r,
				recorder: store.users.find((u) => u.id === r.recordedBy),
			})),
			taskTitle: task?.title || o.payerName || "Client Retainer",
			projectName: project?.name || task?.title || null,
		};
	},
	createObligation: async (data: {
		workspaceId: string;
		taskId?: string | null;
		clientId?: string | null;
		payerName: string;
		payeeName: string;
		agreedAmount: string;
		currency?: string;
		dueDate?: string | null;
		notes?: string | null;
		createdBy: string;
	}): Promise<PaymentObligation> => {
		const newObligation: PaymentObligation = {
			id: `po-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			workspaceId: data.workspaceId,
			taskId: data.taskId || null,
			clientId: data.clientId || null,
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
			id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			workspaceId: data.workspaceId,
			taskId: data.taskId || null,
			clientId: data.clientId || null,
			actorId: data.createdBy,
			entityType: "payment",
			entityId: newObligation.id,
			action: "created_payment_obligation",
			metadata: { amount: newObligation.agreedAmount },
			createdAt: new Date().toISOString(),
		});

		store.save();
		return newObligation;
	},
	updateObligation: async (
		obligationId: string,
		data: Partial<{
			payerName: string;
			payeeName: string;
			agreedAmount: string;
			dueDate: string | null;
			notes: string | null;
		}>,
	): Promise<PaymentObligation | null> => {
		const idx = store.paymentObligations.findIndex(
			(o) => o.id === obligationId,
		);
		if (idx === -1) return null;

		const current = store.paymentObligations[idx];
		if (data.agreedAmount !== undefined) {
			const records = store.paymentRecords.filter(
				(r) => r.obligationId === obligationId,
			);
			const summary = calculatePaymentSummary(
				data.agreedAmount,
				records,
				data.dueDate !== undefined ? data.dueDate : current.dueDate,
			);
			if (Number(data.agreedAmount) < Number(summary.totalPaid)) {
				throw new Error(
					"Agreed amount cannot be less than the total already settled.",
				);
			}
		}

		store.paymentObligations[idx] = {
			...current,
			...data,
			updatedAt: new Date().toISOString(),
		};
		store.save();
		return store.paymentObligations[idx];
	},
	deleteObligation: async (obligationId: string): Promise<boolean> => {
		const existing = store.paymentObligations.find(
			(o) => o.id === obligationId,
		);
		if (!existing) return false;

		store.paymentObligations = store.paymentObligations.filter(
			(o) => o.id !== obligationId,
		);
		store.paymentRecords = store.paymentRecords.filter(
			(r) => r.obligationId !== obligationId,
		);
		store.save();
		return true;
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
			id: `pr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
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
			id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			workspaceId: data.workspaceId,
			taskId: obligation.taskId || null,
			clientId: obligation.clientId || null,
			actorId: data.recordedBy,
			entityType: "payment",
			entityId: newRecord.id,
			action: "recorded_payment",
			metadata: { amount: newRecord.amount, method: newRecord.paymentMethod },
			createdAt: new Date().toISOString(),
		});

		store.save();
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

		store.save();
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

// --- CLIENT REPOSITORY ---
const countClientActivities = (clientId: string) =>
	store.activities.filter(
		(a) =>
			a.clientId === clientId ||
			(a.entityType === "client" && a.entityId === clientId),
	).length;

export const clientRepository = {
	listByWorkspace: async (workspaceId: string): Promise<Client[]> => {
		return store.clients
			.filter((c) => c.workspaceId === workspaceId)
			.map((c) => ({
				...c,
				creator: store.users.find((u) => u.id === c.createdBy) || null,
				activityCount: countClientActivities(c.id),
			}))
			.sort(
				(a, b) =>
					new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
			);
	},

	getById: async (id: string): Promise<Client | null> => {
		const client = store.clients.find((c) => c.id === id);
		if (!client) return null;
		return {
			...client,
			creator: store.users.find((u) => u.id === client.createdBy) || null,
			activityCount: countClientActivities(client.id),
		};
	},

	create: async (data: {
		workspaceId: string;
		name: string;
		contactNumber: string;
		panNumber: string;
		password: string;
		email?: string | null;
		address?: string | null;
		notes?: string | null;
		createdBy: string;
	}): Promise<Client> => {
		const newClient: Client = {
			id: `client-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			workspaceId: data.workspaceId,
			name: data.name,
			contactNumber: data.contactNumber,
			panNumber: data.panNumber,
			password: data.password,
			email: data.email || null,
			address: data.address || null,
			notes: data.notes || null,
			createdBy: data.createdBy,
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
		};
		store.clients.unshift(newClient);
		store.activities.push({
			id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			workspaceId: data.workspaceId,
			taskId: null,
			clientId: newClient.id,
			actorId: data.createdBy,
			entityType: "client",
			entityId: newClient.id,
			action: "created_client",
			metadata: { name: newClient.name, panNumber: newClient.panNumber },
			createdAt: new Date().toISOString(),
		});
		store.save();
		return {
			...newClient,
			creator: store.users.find((u) => u.id === newClient.createdBy) || null,
			activityCount: countClientActivities(newClient.id),
		};
	},

	update: async (
		id: string,
		data: Partial<{
			name: string;
			contactNumber: string;
			panNumber: string;
			password: string;
			email: string | null;
			address: string | null;
			notes: string | null;
		}>,
	): Promise<Client | null> => {
		const idx = store.clients.findIndex((c) => c.id === id);
		if (idx === -1) return null;
		store.clients[idx] = {
			...store.clients[idx],
			...data,
			updatedAt: new Date().toISOString(),
		};
		store.save();
		return {
			...store.clients[idx],
			creator:
				store.users.find((u) => u.id === store.clients[idx].createdBy) || null,
		};
	},

	delete: async (id: string): Promise<boolean> => {
		const prevCount = store.clients.length;
		store.clients = store.clients.filter((c) => c.id !== id);
		store.save();
		return store.clients.length < prevCount;
	},
};

// --- ACTIVITY REPOSITORY ---
export const activityRepository = {
	listByWorkspace: async (
		workspaceId: string,
		options?: {
			entityType?: string;
			clientId?: string;
			excludeEntityTypes?: string[];
		},
	): Promise<TaskActivity[]> => {
		const workspaceClients = store.clients.filter(
			(c) => c.workspaceId === workspaceId,
		);
		if (workspaceClients.length > 0) {
			const legacyAllClients = store.activities.filter(
				(a) =>
					a.workspaceId === workspaceId &&
					a.action === "custom_activity" &&
					!a.clientId &&
					String(a.metadata?.title || "")
						.trim()
						.toLowerCase() === "all clients",
			);
			if (legacyAllClients.length > 0) {
				const legacyIds = new Set(legacyAllClients.map((a) => a.id));
				const expanded: TaskActivity[] = [];
				for (const orig of legacyAllClients) {
					for (const client of workspaceClients) {
						const expandedId = `${orig.id}-${client.id}`;
						expanded.push({
							...orig,
							id: expandedId,
							entityId: expandedId,
							clientId: client.id,
							metadata: {
								...(orig.metadata ?? {}),
								title: client.name,
							},
						});
					}
				}
				store.activities = [
					...store.activities.filter((a) => !legacyIds.has(a.id)),
					...expanded,
				];
				store.save();
			}
		}

		let list = store.activities.filter((a) => a.workspaceId === workspaceId);

		if (options?.entityType && options.entityType !== "all") {
			list = list.filter((a) => a.entityType === options.entityType);
		}
		if (options?.clientId && options.clientId !== "all") {
			list = list.filter(
				(a) =>
					a.clientId === options.clientId ||
					(a.entityType === "client" && a.entityId === options.clientId),
			);
		}
		if (options?.excludeEntityTypes?.length) {
			list = list.filter(
				(a) => !options.excludeEntityTypes?.includes(a.entityType),
			);
		}

		return list
			.map((a) => {
				const linkedTask = a.taskId
					? store.tasks.find((t) => t.id === a.taskId)
					: null;
				const resolvedClientId =
					a.clientId || (a.entityType === "client" ? a.entityId : null);
				const linkedClient = resolvedClientId
					? store.clients.find((c) => c.id === resolvedClientId)
					: null;
				return {
					...a,
					clientId: resolvedClientId,
					actor: store.users.find((u) => u.id === a.actorId),
					task: linkedTask
						? {
								id: linkedTask.id,
								referenceNum: linkedTask.referenceNum,
								title: linkedTask.title,
							}
						: null,
					client: linkedClient
						? {
								id: linkedClient.id,
								name: linkedClient.name,
								panNumber: linkedClient.panNumber,
							}
						: null,
				};
			})
			.sort(
				(a, b) =>
					new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
			);
	},

	create: async (data: {
		workspaceId: string;
		actorId: string;
		title: string;
		category?: string | null;
		notes?: string | null;
		clientId?: string | null;
		taskId?: string | null;
	}): Promise<TaskActivity> => {
		const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
		const newActivity: TaskActivity = {
			id,
			workspaceId: data.workspaceId,
			taskId: data.taskId || null,
			clientId: data.clientId || null,
			actorId: data.actorId,
			entityType: data.clientId ? "client" : "custom",
			entityId: data.clientId || data.taskId || id,
			action: "custom_activity",
			metadata: {
				title: data.title,
				category: data.category || null,
				notes: data.notes || null,
				isCompleted: true,
			},
			createdAt: new Date().toISOString(),
		};
		store.activities.push(newActivity);
		store.save();

		const linkedTask = newActivity.taskId
			? store.tasks.find((t) => t.id === newActivity.taskId)
			: null;
		const linkedClient = newActivity.clientId
			? store.clients.find((c) => c.id === newActivity.clientId)
			: null;

		return {
			...newActivity,
			actor: store.users.find((u) => u.id === newActivity.actorId),
			task: linkedTask
				? {
						id: linkedTask.id,
						referenceNum: linkedTask.referenceNum,
						title: linkedTask.title,
					}
				: null,
			client: linkedClient
				? {
						id: linkedClient.id,
						name: linkedClient.name,
						panNumber: linkedClient.panNumber,
					}
				: null,
		};
	},

	toggleComplete: async (
		workspaceId: string,
		activityId: string,
		isCompleted: boolean,
	): Promise<TaskActivity | null> => {
		const activity = store.activities.find(
			(a) => a.workspaceId === workspaceId && a.id === activityId,
		);
		if (!activity) return null;
		activity.metadata = {
			...(activity.metadata ?? {}),
			isCompleted,
		};
		store.save();
		return activity;
	},

	delete: async (workspaceId: string, activityId: string): Promise<boolean> => {
		const prevLen = store.activities.length;
		store.activities = store.activities.filter(
			(a) => !(a.workspaceId === workspaceId && a.id === activityId),
		);
		const removed = store.activities.length < prevLen;
		if (removed) store.save();
		return removed;
	},

	clearByWorkspace: async (workspaceId: string): Promise<number> => {
		const prevLen = store.activities.length;
		store.activities = store.activities.filter(
			(a) => a.workspaceId !== workspaceId,
		);
		const removedCount = prevLen - store.activities.length;
		if (removedCount > 0) store.save();
		return removedCount;
	},
};

export const workspaceBackupRepository = {
	exportByWorkspace: async (workspaceId: string) => {
		const workspace =
			store.workspaces.find((w) => w.id === workspaceId) || null;
		const tasks = store.tasks.filter((t) => t.workspaceId === workspaceId);
		const taskIds = new Set(tasks.map((t) => t.id));
		const obligations = store.paymentObligations.filter(
			(o) => o.workspaceId === workspaceId,
		);
		const obligationIds = new Set(obligations.map((o) => o.id));

		return {
			exportedAt: new Date().toISOString(),
			workspace,
			clients: store.clients.filter((c) => c.workspaceId === workspaceId),
			projects: store.projects.filter((p) => p.workspaceId === workspaceId),
			tasks,
			subtasks: store.subtasks.filter((s) => taskIds.has(s.taskId)),
			transfers: store.transfers.filter((tr) => tr.workspaceId === workspaceId),
			comments: store.comments.filter((cm) => taskIds.has(cm.taskId)),
			activities: store.activities.filter((a) => a.workspaceId === workspaceId),
			paymentObligations: obligations,
			paymentRecords: store.paymentRecords.filter((r) =>
				obligationIds.has(r.obligationId),
			),
			notifications: store.notifications.filter(
				(n) => n.workspaceId === workspaceId,
			),
			invitations: store.invitations.filter(
				(inv) => inv.workspaceId === workspaceId,
			),
		};
	},

	resetByWorkspace: async (workspaceId: string) => {
		const taskIdsToRemove = new Set(
			store.tasks.filter((t) => t.workspaceId === workspaceId).map((t) => t.id),
		);
		const obligationIdsToRemove = new Set(
			store.paymentObligations
				.filter((o) => o.workspaceId === workspaceId)
				.map((o) => o.id),
		);

		const removed = {
			clients: store.clients.filter((c) => c.workspaceId === workspaceId)
				.length,
			projects: store.projects.filter((p) => p.workspaceId === workspaceId)
				.length,
			tasks: taskIdsToRemove.size,
			activities: store.activities.filter((a) => a.workspaceId === workspaceId)
				.length,
			paymentObligations: obligationIdsToRemove.size,
		};

		store.clients = store.clients.filter((c) => c.workspaceId !== workspaceId);
		store.projects = store.projects.filter(
			(p) => p.workspaceId !== workspaceId,
		);
		store.tasks = store.tasks.filter((t) => t.workspaceId !== workspaceId);
		store.subtasks = store.subtasks.filter(
			(s) => !taskIdsToRemove.has(s.taskId),
		);
		store.transfers = store.transfers.filter(
			(tr) => tr.workspaceId !== workspaceId,
		);
		store.comments = store.comments.filter(
			(cm) => !taskIdsToRemove.has(cm.taskId),
		);
		store.activities = store.activities.filter(
			(a) => a.workspaceId !== workspaceId,
		);
		store.paymentObligations = store.paymentObligations.filter(
			(o) => o.workspaceId !== workspaceId,
		);
		store.paymentRecords = store.paymentRecords.filter(
			(r) => !obligationIdsToRemove.has(r.obligationId),
		);
		store.notifications = store.notifications.filter(
			(n) => n.workspaceId !== workspaceId,
		);
		store.invitations = store.invitations.filter(
			(inv) => inv.workspaceId !== workspaceId,
		);

		store.save();
		return removed;
	},
};
