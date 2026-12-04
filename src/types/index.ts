export type WorkspaceRole = "owner" | "admin" | "member";

export type ProjectStatus =
	| "planning"
	| "active"
	| "on_hold"
	| "completed"
	| "archived";

export type TaskStatus =
	| "backlog"
	| "todo"
	| "in_progress"
	| "in_review"
	| "done"
	| "cancelled";

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export type TransferStatus = "pending" | "accepted" | "rejected" | "cancelled";

export type InvitationStatus = "pending" | "accepted" | "declined" | "expired";

export type PaymentMethod =
	| "cash"
	| "bank_transfer"
	| "digital_wallet"
	| "other";

export type DerivedPaymentStatus = "unpaid" | "partially_paid" | "paid";

export interface UserProfile {
	id: string;
	email: string;
	fullName: string;
	avatarUrl?: string | null;
	phoneNumber?: string | null;
	jobTitle?: string | null;
	timezone: string;
	isOnline?: boolean;
	lastActiveAt?: string | null;
	lastLoginAt?: string | null;
	lastLogoutAt?: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface Workspace {
	id: string;
	name: string;
	appName?: string | null;
	logoUrl?: string | null;
	slug: string;
	currency: string;
	createdBy: string;
	createdAt: string;
	updatedAt: string;
}

export interface WorkspaceMember {
	id: string;
	workspaceId: string;
	userId: string;
	role: WorkspaceRole;
	createdAt: string;
	updatedAt: string;
	user?: UserProfile;
}

export interface WorkspaceInvitation {
	id: string;
	workspaceId: string;
	email: string;
	role: WorkspaceRole;
	token: string;
	invitedBy: string;
	status: InvitationStatus;
	expiresAt: string;
	createdAt: string;
}

export interface Project {
	id: string;
	workspaceId: string;
	name: string;
	description?: string | null;
	status: ProjectStatus;
	managerId?: string | null;
	memberIds?: string[];
	startDate?: string | null;
	dueDate?: string | null;
	createdBy: string;
	createdAt: string;
	updatedAt: string;
	manager?: UserProfile | null;
	members?: UserProfile[];
	taskStats?: {
		total: number;
		completed: number;
		progressPercentage: number;
	};
}

export interface Subtask {
	id: string;
	taskId: string;
	title: string;
	isCompleted: boolean;
	sortOrder: number;
	createdAt: string;
	updatedAt: string;
}

export interface Task {
	id: string;
	referenceNum: number;
	workspaceId: string;
	projectId?: string | null;
	clientName?: string | null;
	title: string;
	description?: string | null;
	status: TaskStatus;
	priority: TaskPriority;
	boardPosition: number;
	createdBy: string;
	assigneeId?: string | null;
	reviewerId?: string | null;
	startDate?: string | null;
	dueDate?: string | null;
	completedDate?: string | null;
	archivedAt?: string | null;
	createdAt: string;
	updatedAt: string;

	// Relations / aggregates
	project?: Project | null;
	assignee?: UserProfile | null;
	creator?: UserProfile | null;
	subtasks?: Subtask[];
	subtaskProgress?: number; // 0 to 100
	activeTransfer?: TaskTransfer | null;
	paymentObligation?: PaymentObligationWithSummary | null;
}

export interface TaskTransfer {
	id: string;
	workspaceId: string;
	taskId: string;
	fromUserId: string;
	toUserId: string;
	reason?: string | null;
	status: TransferStatus;
	respondedAt?: string | null;
	createdAt: string;
	updatedAt: string;
	fromUser?: UserProfile;
	toUser?: UserProfile;
	task?: Task;
}

export interface TaskComment {
	id: string;
	workspaceId: string;
	taskId: string;
	userId: string;
	content: string;
	createdAt: string;
	updatedAt: string;
	user?: UserProfile;
}

export interface TaskActivity {
	id: string;
	workspaceId: string;
	taskId?: string | null;
	clientId?: string | null;
	actorId: string;
	entityType: string;
	entityId: string;
	action: string;
	metadata?: Record<string, unknown> | null;
	createdAt: string;
	actor?: UserProfile;
	task?: {
		id: string;
		referenceNum: number;
		title: string;
	} | null;
	client?: {
		id: string;
		name: string;
		panNumber: string;
	} | null;
}

export interface PaymentObligation {
	id: string;
	workspaceId: string;
	taskId?: string | null;
	clientId?: string | null;
	payerName: string;
	payeeName: string;
	payerUserId?: string | null;
	payeeUserId?: string | null;
	agreedAmount: string; // Exact decimal string
	currency: string;
	dueDate?: string | null;
	notes?: string | null;
	createdBy: string;
	createdAt: string;
	updatedAt: string;
}

export interface PaymentRecord {
	id: string;
	workspaceId: string;
	obligationId: string;
	amount: string; // Exact decimal string
	paymentDate: string;
	paymentMethod: PaymentMethod;
	transactionReference?: string | null;
	notes?: string | null;
	isReversed: boolean;
	reversalReason?: string | null;
	reversedAt?: string | null;
	reversedBy?: string | null;
	recordedBy: string;
	createdAt: string;
	recorder?: UserProfile;
}

export interface PaymentObligationWithSummary extends PaymentObligation {
	totalPaid: string;
	outstandingBalance: string;
	status: DerivedPaymentStatus;
	isOverdue: boolean;
	records: PaymentRecord[];
	taskTitle?: string;
	projectName?: string | null;
}

export interface Notification {
	id: string;
	workspaceId: string;
	recipientId: string;
	type: string;
	title: string;
	message: string;
	entityType?: string | null;
	entityId?: string | null;
	data?: Record<string, unknown> | null;
	isRead: boolean;
	readAt?: string | null;
	createdAt: string;
}

export interface DashboardMetrics {
	totalActiveTasks: number;
	myAssignedTasks: number;
	inProgressTasks: number;
	completedTasks: number;
	overdueTasks: number;
	pendingTransfersCount: number;
	financialSummary?: {
		currency: string;
		totalAgreed: string;
		totalPaid: string;
		outstanding: string;
		overdue: string;
	} | null;
}

export interface Client {
	id: string;
	workspaceId: string;
	name: string;
	contactNumber: string;
	panNumber: string;
	password: string;
	email?: string | null;
	address?: string | null;
	notes?: string | null;
	createdBy: string;
	createdAt: string;
	updatedAt: string;
	creator?: UserProfile | null;
	activityCount?: number;
}
