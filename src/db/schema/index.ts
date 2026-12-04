import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	integer,
	jsonb,
	numeric,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

// --- ENUMS ---
export const roleEnum = pgEnum("workspace_role", ["owner", "admin", "member"]);
export const projectStatusEnum = pgEnum("project_status", [
	"planning",
	"active",
	"on_hold",
	"completed",
	"archived",
]);
export const taskStatusEnum = pgEnum("task_status", [
	"backlog",
	"todo",
	"in_progress",
	"in_review",
	"done",
	"cancelled",
]);
export const taskPriorityEnum = pgEnum("task_priority", [
	"low",
	"medium",
	"high",
	"urgent",
]);
export const transferStatusEnum = pgEnum("transfer_status", [
	"pending",
	"accepted",
	"rejected",
	"cancelled",
]);
export const invitationStatusEnum = pgEnum("invitation_status", [
	"pending",
	"accepted",
	"declined",
	"expired",
]);
export const paymentMethodEnum = pgEnum("payment_method", [
	"cash",
	"bank_transfer",
	"digital_wallet",
	"other",
]);

// --- 1. USER PROFILES ---
export const userProfiles = pgTable(
	"user_profiles",
	{
		id: uuid("id").primaryKey(), // maps to auth.users id
		email: varchar("email", { length: 255 }).notNull().unique(),
		fullName: varchar("full_name", { length: 255 }).notNull(),
		avatarUrl: text("avatar_url"),
		phoneNumber: varchar("phone_number", { length: 50 }),
		jobTitle: varchar("job_title", { length: 100 }),
		timezone: varchar("timezone", { length: 100 }).notNull().default("UTC"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [index("user_profiles_email_idx").on(table.email)],
);

// --- 2. WORKSPACES ---
export const workspaces = pgTable(
	"workspaces",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		name: varchar("name", { length: 255 }).notNull(),
		slug: varchar("slug", { length: 255 }).notNull().unique(),
		currency: varchar("currency", { length: 10 }).notNull().default("NPR"),
		createdBy: uuid("created_by")
			.notNull()
			.references(() => userProfiles.id),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [index("workspaces_slug_idx").on(table.slug)],
);

// --- 3. WORKSPACE MEMBERS ---
export const workspaceMembers = pgTable(
	"workspace_members",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		userId: uuid("user_id")
			.notNull()
			.references(() => userProfiles.id, { onDelete: "cascade" }),
		role: roleEnum("role").notNull().default("member"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("workspace_members_user_unique_idx").on(
			table.workspaceId,
			table.userId,
		),
		index("workspace_members_user_idx").on(table.userId),
		index("workspace_members_workspace_idx").on(table.workspaceId),
	],
);

// --- 4. WORKSPACE INVITATIONS ---
export const workspaceInvitations = pgTable(
	"workspace_invitations",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		email: varchar("email", { length: 255 }).notNull(),
		role: roleEnum("role").notNull().default("member"),
		token: varchar("token", { length: 255 }).notNull().unique(),
		invitedBy: uuid("invited_by")
			.notNull()
			.references(() => userProfiles.id),
		status: invitationStatusEnum("status").notNull().default("pending"),
		expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("workspace_invitations_token_idx").on(table.token),
		index("workspace_invitations_workspace_idx").on(table.workspaceId),
		index("workspace_invitations_email_idx").on(table.email),
	],
);

// --- 5. PROJECTS ---
export const projects = pgTable(
	"projects",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		name: varchar("name", { length: 255 }).notNull(),
		description: text("description"),
		status: projectStatusEnum("status").notNull().default("planning"),
		managerId: uuid("manager_id").references(() => userProfiles.id, {
			onDelete: "set null",
		}),
		startDate: timestamp("start_date", { withTimezone: true }),
		dueDate: timestamp("due_date", { withTimezone: true }),
		createdBy: uuid("created_by")
			.notNull()
			.references(() => userProfiles.id),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("projects_workspace_idx").on(table.workspaceId),
		index("projects_status_idx").on(table.workspaceId, table.status),
	],
);

// --- 6. TASKS ---
export const tasks = pgTable(
	"tasks",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		referenceNum: integer("reference_num").notNull(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		projectId: uuid("project_id").references(() => projects.id, {
			onDelete: "set null",
		}),
		title: varchar("title", { length: 255 }).notNull(),
		description: text("description"),
		status: taskStatusEnum("status").notNull().default("backlog"),
		priority: taskPriorityEnum("priority").notNull().default("medium"),
		boardPosition: integer("board_position").notNull().default(0),
		createdBy: uuid("created_by")
			.notNull()
			.references(() => userProfiles.id),
		assigneeId: uuid("assignee_id").references(() => userProfiles.id, {
			onDelete: "set null",
		}),
		reviewerId: uuid("reviewer_id").references(() => userProfiles.id, {
			onDelete: "set null",
		}),
		startDate: timestamp("start_date", { withTimezone: true }),
		dueDate: timestamp("due_date", { withTimezone: true }),
		completedDate: timestamp("completed_date", { withTimezone: true }),
		archivedAt: timestamp("archived_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		uniqueIndex("tasks_workspace_reference_unique_idx").on(
			table.workspaceId,
			table.referenceNum,
		),
		index("tasks_workspace_status_idx").on(table.workspaceId, table.status),
		index("tasks_assignee_status_idx").on(table.assigneeId, table.status),
		index("tasks_project_idx").on(table.projectId),
		index("tasks_due_date_idx").on(table.workspaceId, table.dueDate),
	],
);

// --- 7. SUBTASKS ---
export const subtasks = pgTable(
	"subtasks",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		taskId: uuid("task_id")
			.notNull()
			.references(() => tasks.id, { onDelete: "cascade" }),
		title: varchar("title", { length: 255 }).notNull(),
		isCompleted: boolean("is_completed").notNull().default(false),
		sortOrder: integer("sort_order").notNull().default(0),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("subtasks_task_sort_idx").on(table.taskId, table.sortOrder),
	],
);

// --- 8. TASK TRANSFERS ---
export const taskTransfers = pgTable(
	"task_transfers",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		taskId: uuid("task_id")
			.notNull()
			.references(() => tasks.id, { onDelete: "cascade" }),
		fromUserId: uuid("from_user_id")
			.notNull()
			.references(() => userProfiles.id),
		toUserId: uuid("to_user_id")
			.notNull()
			.references(() => userProfiles.id),
		reason: text("reason"),
		status: transferStatusEnum("status").notNull().default("pending"),
		respondedAt: timestamp("responded_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("task_transfers_task_status_idx").on(table.taskId, table.status),
		index("task_transfers_to_user_status_idx").on(table.toUserId, table.status),
		index("task_transfers_workspace_idx").on(table.workspaceId),
	],
);

// --- 9. TASK COMMENTS ---
export const taskComments = pgTable(
	"task_comments",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		taskId: uuid("task_id")
			.notNull()
			.references(() => tasks.id, { onDelete: "cascade" }),
		userId: uuid("user_id")
			.notNull()
			.references(() => userProfiles.id),
		content: text("content").notNull(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("task_comments_task_idx").on(table.taskId, table.createdAt),
	],
);

// --- 10. TASK ACTIVITY AUDIT LOG ---
export const taskActivity = pgTable(
	"task_activity",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		taskId: uuid("task_id").references(() => tasks.id, {
			onDelete: "cascade",
		}),
		actorId: uuid("actor_id")
			.notNull()
			.references(() => userProfiles.id),
		entityType: varchar("entity_type", { length: 50 }).notNull(), // 'task' | 'transfer' | 'payment' | 'project'
		entityId: uuid("entity_id").notNull(),
		action: varchar("action", { length: 100 }).notNull(),
		metadata: jsonb("metadata"),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("task_activity_task_idx").on(table.taskId, table.createdAt),
		index("task_activity_workspace_idx").on(table.workspaceId, table.createdAt),
	],
);

// --- 11. PAYMENT OBLIGATIONS ---
export const paymentObligations = pgTable(
	"payment_obligations",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		taskId: uuid("task_id")
			.notNull()
			.references(() => tasks.id, { onDelete: "cascade" }),
		payerName: varchar("payer_name", { length: 255 }).notNull(),
		payeeName: varchar("payee_name", { length: 255 }).notNull(),
		payerUserId: uuid("payer_user_id").references(() => userProfiles.id, {
			onDelete: "set null",
		}),
		payeeUserId: uuid("payee_user_id").references(() => userProfiles.id, {
			onDelete: "set null",
		}),
		agreedAmount: numeric("agreed_amount", {
			precision: 14,
			scale: 2,
		}).notNull(),
		currency: varchar("currency", { length: 10 }).notNull().default("NPR"),
		dueDate: timestamp("due_date", { withTimezone: true }),
		notes: text("notes"),
		createdBy: uuid("created_by")
			.notNull()
			.references(() => userProfiles.id),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("payment_obligations_workspace_idx").on(table.workspaceId),
		index("payment_obligations_task_idx").on(table.taskId),
	],
);

// --- 12. PAYMENT RECORDS ---
export const paymentRecords = pgTable(
	"payment_records",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		obligationId: uuid("obligation_id")
			.notNull()
			.references(() => paymentObligations.id, { onDelete: "cascade" }),
		amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
		paymentDate: timestamp("payment_date", { withTimezone: true }).notNull(),
		paymentMethod: paymentMethodEnum("payment_method").notNull(),
		transactionReference: varchar("transaction_reference", { length: 255 }),
		notes: text("notes"),
		isReversed: boolean("is_reversed").notNull().default(false),
		reversalReason: text("reversal_reason"),
		reversedAt: timestamp("reversed_at", { withTimezone: true }),
		reversedBy: uuid("reversed_by").references(() => userProfiles.id, {
			onDelete: "set null",
		}),
		recordedBy: uuid("recorded_by")
			.notNull()
			.references(() => userProfiles.id),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("payment_records_obligation_idx").on(table.obligationId),
		index("payment_records_workspace_idx").on(table.workspaceId),
	],
);

// --- 13. NOTIFICATIONS ---
export const notifications = pgTable(
	"notifications",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		recipientId: uuid("recipient_id")
			.notNull()
			.references(() => userProfiles.id, { onDelete: "cascade" }),
		type: varchar("type", { length: 100 }).notNull(),
		title: varchar("title", { length: 255 }).notNull(),
		message: text("message").notNull(),
		entityType: varchar("entity_type", { length: 50 }),
		entityId: uuid("entity_id"),
		data: jsonb("data"),
		isRead: boolean("is_read").notNull().default(false),
		readAt: timestamp("read_at", { withTimezone: true }),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("notifications_recipient_read_idx").on(
			table.recipientId,
			table.isRead,
			table.createdAt,
		),
		index("notifications_workspace_idx").on(table.workspaceId),
	],
);

// --- 14. CLIENTS ---
export const clients = pgTable(
	"clients",
	{
		id: uuid("id").defaultRandom().primaryKey(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspaces.id, { onDelete: "cascade" }),
		name: varchar("name", { length: 255 }).notNull(),
		contactNumber: varchar("contact_number", { length: 50 }).notNull(),
		panNumber: varchar("pan_number", { length: 50 }).notNull(),
		password: varchar("password", { length: 255 }).notNull(),
		email: varchar("email", { length: 255 }),
		address: text("address"),
		notes: text("notes"),
		createdBy: uuid("created_by")
			.notNull()
			.references(() => userProfiles.id),
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(table) => [
		index("clients_workspace_idx").on(table.workspaceId),
		index("clients_pan_idx").on(table.workspaceId, table.panNumber),
	],
);

// --- RELATIONS ---
export const userProfilesRelations = relations(userProfiles, ({ many }) => ({
	workspaceMemberships: many(workspaceMembers),
	createdWorkspaces: many(workspaces),
	assignedTasks: many(tasks, { relationName: "taskAssignee" }),
	receivedTransfers: many(taskTransfers, { relationName: "transferRecipient" }),
	sentTransfers: many(taskTransfers, { relationName: "transferSender" }),
	notifications: many(notifications),
}));

export const workspacesRelations = relations(workspaces, ({ one, many }) => ({
	creator: one(userProfiles, {
		fields: [workspaces.createdBy],
		references: [userProfiles.id],
	}),
	members: many(workspaceMembers),
	projects: many(projects),
	tasks: many(tasks),
	paymentObligations: many(paymentObligations),
	invitations: many(workspaceInvitations),
	clients: many(clients),
}));

export const workspaceMembersRelations = relations(
	workspaceMembers,
	({ one }) => ({
		workspace: one(workspaces, {
			fields: [workspaceMembers.workspaceId],
			references: [workspaces.id],
		}),
		user: one(userProfiles, {
			fields: [workspaceMembers.userId],
			references: [userProfiles.id],
		}),
	}),
);

export const projectsRelations = relations(projects, ({ one, many }) => ({
	workspace: one(workspaces, {
		fields: [projects.workspaceId],
		references: [workspaces.id],
	}),
	manager: one(userProfiles, {
		fields: [projects.managerId],
		references: [userProfiles.id],
	}),
	tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
	workspace: one(workspaces, {
		fields: [tasks.workspaceId],
		references: [workspaces.id],
	}),
	project: one(projects, {
		fields: [tasks.projectId],
		references: [projects.id],
	}),
	creator: one(userProfiles, {
		fields: [tasks.createdBy],
		references: [userProfiles.id],
	}),
	assignee: one(userProfiles, {
		fields: [tasks.assigneeId],
		references: [userProfiles.id],
		relationName: "taskAssignee",
	}),
	reviewer: one(userProfiles, {
		fields: [tasks.reviewerId],
		references: [userProfiles.id],
	}),
	subtasks: many(subtasks),
	transfers: many(taskTransfers),
	comments: many(taskComments),
	activity: many(taskActivity),
	paymentObligations: many(paymentObligations),
}));

export const subtasksRelations = relations(subtasks, ({ one }) => ({
	task: one(tasks, {
		fields: [subtasks.taskId],
		references: [tasks.id],
	}),
}));

export const taskTransfersRelations = relations(taskTransfers, ({ one }) => ({
	workspace: one(workspaces, {
		fields: [taskTransfers.workspaceId],
		references: [workspaces.id],
	}),
	task: one(tasks, {
		fields: [taskTransfers.taskId],
		references: [tasks.id],
	}),
	fromUser: one(userProfiles, {
		fields: [taskTransfers.fromUserId],
		references: [userProfiles.id],
		relationName: "transferSender",
	}),
	toUser: one(userProfiles, {
		fields: [taskTransfers.toUserId],
		references: [userProfiles.id],
		relationName: "transferRecipient",
	}),
}));

export const paymentObligationsRelations = relations(
	paymentObligations,
	({ one, many }) => ({
		workspace: one(workspaces, {
			fields: [paymentObligations.workspaceId],
			references: [workspaces.id],
		}),
		task: one(tasks, {
			fields: [paymentObligations.taskId],
			references: [tasks.id],
		}),
		records: many(paymentRecords),
	}),
);

export const paymentRecordsRelations = relations(paymentRecords, ({ one }) => ({
	obligation: one(paymentObligations, {
		fields: [paymentRecords.obligationId],
		references: [paymentObligations.id],
	}),
	recorder: one(userProfiles, {
		fields: [paymentRecords.recordedBy],
		references: [userProfiles.id],
	}),
}));

export const clientsRelations = relations(clients, ({ one }) => ({
	workspace: one(workspaces, {
		fields: [clients.workspaceId],
		references: [workspaces.id],
	}),
	creator: one(userProfiles, {
		fields: [clients.createdBy],
		references: [userProfiles.id],
	}),
}));
