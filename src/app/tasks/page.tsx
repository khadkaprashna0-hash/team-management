"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	ArrowLeftRight,
	Briefcase,
	CheckSquare,
	ChevronRight,
	FolderKanban,
	Plus,
	Search,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import type {
	Project,
	Task,
	TaskPriority,
	TaskStatus,
	WorkspaceMember,
} from "@/types";

export default function TasksPage() {
	const queryClient = useQueryClient();
	const { isAdmin, isMember } = useCurrentUser();

	// Filters
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [priorityFilter, setPriorityFilter] = useState<string>("all");
	const [searchQuery, setSearchQuery] = useState("");

	// Create Task dialog state
	const [dialogOpen, setDialogOpen] = useState(false);
	const [newTitle, setNewTitle] = useState("");
	const [newDescription, setNewDescription] = useState("");
	const [newPriority, setNewPriority] = useState<TaskPriority>("medium");
	const [newStatus, setNewStatus] = useState<TaskStatus>("todo");
	const [newProjectId, setNewProjectId] = useState<string>("none");
	const [newAssigneeId, setNewAssigneeId] = useState<string>("none");
	const [newDueDate, setNewDueDate] = useState("");

	// Handover dialog state
	const [transferDialogOpen, setTransferDialogOpen] = useState(false);
	const [selectedTaskForTransfer, setSelectedTaskForTransfer] =
		useState<Task | null>(null);
	const [transferToUserId, setTransferToUserId] = useState<string>("");
	const [transferReason, setTransferReason] = useState("");

	// Fetch tasks
	const { data: tasks, isLoading: tasksLoading } = useQuery<Task[]>({
		queryKey: ["tasks"],
		queryFn: async () => {
			const res = await fetch("/api/tasks");
			if (!res.ok) throw new Error("Failed to load tasks");
			return res.json();
		},
	});

	// Fetch projects
	const { data: projects } = useQuery<Project[]>({
		queryKey: ["projects"],
		queryFn: async () => {
			const res = await fetch("/api/projects");
			if (!res.ok) throw new Error("Failed to load projects");
			return res.json();
		},
	});

	// Fetch members
	const { data: members } = useQuery<WorkspaceMember[]>({
		queryKey: ["members"],
		queryFn: async () => {
			const res = await fetch("/api/workspaces/members");
			if (!res.ok) throw new Error("Failed to load members");
			return res.json();
		},
	});

	// Create task mutation
	const createTaskMutation = useMutation({
		mutationFn: async (taskData: Record<string, unknown>) => {
			const res = await fetch("/api/tasks", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(taskData),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to create task");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Task created successfully!");
			setDialogOpen(false);
			setNewTitle("");
			setNewDescription("");
			setNewDueDate("");
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	// Transfer request mutation
	const transferMutation = useMutation({
		mutationFn: async (data: {
			taskId: string;
			toUserId: string;
			reason?: string;
		}) => {
			const res = await fetch("/api/transfers", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to request transfer");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Handover request initiated successfully!");
			setTransferDialogOpen(false);
			setSelectedTaskForTransfer(null);
			setTransferReason("");
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			queryClient.invalidateQueries({ queryKey: ["transfers"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const handleCreateTask = (e: React.FormEvent) => {
		e.preventDefault();
		if (!newTitle.trim()) {
			toast.error("Please enter a task title.");
			return;
		}

		createTaskMutation.mutate({
			title: newTitle.trim(),
			description: newDescription.trim() || null,
			priority: newPriority,
			status: newStatus,
			projectId: newProjectId !== "none" ? newProjectId : null,
			assigneeId: newAssigneeId !== "none" ? newAssigneeId : null,
			dueDate: newDueDate ? new Date(newDueDate).toISOString() : null,
		});
	};

	const handleRequestTransfer = (e: React.FormEvent) => {
		e.preventDefault();
		if (!selectedTaskForTransfer || !transferToUserId) {
			toast.error("Please select a target member.");
			return;
		}

		transferMutation.mutate({
			taskId: selectedTaskForTransfer.id,
			toUserId: transferToUserId,
			reason: transferReason.trim() || undefined,
		});
	};

	// Filter tasks
	const filteredTasks =
		tasks?.filter((t) => {
			if (statusFilter !== "all" && t.status !== statusFilter) return false;
			if (priorityFilter !== "all" && t.priority !== priorityFilter)
				return false;
			if (searchQuery) {
				const q = searchQuery.toLowerCase();
				const matchTitle = t.title.toLowerCase().includes(q);
				const matchDesc = t.description?.toLowerCase().includes(q);
				if (!matchTitle && !matchDesc) return false;
			}
			return true;
		}) || [];

	return (
		<AppShell>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
							{isMember ? "My Assigned Tasks" : "Task Management"}
						</h1>
						<p className="text-sm text-muted-foreground mt-1">
							{isMember
								? "Track, review, and advance tasks assigned to you."
								: "Plan, assign, transfer, and track deliverables with subtasks and audit histories."}
						</p>
					</div>

					<div className="flex items-center gap-2">
						<Button asChild variant="outline">
							<Link href="/tasks/board">
								<FolderKanban className="mr-2 h-4 w-4" />
								Kanban Board
							</Link>
						</Button>

						{/* Create Task Dialog - Admin Only */}
						{isAdmin && (
							<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
								<DialogTrigger asChild>
									<Button>
										<Plus className="mr-2 h-4 w-4" />
										Create Task
									</Button>
								</DialogTrigger>
								<DialogContent className="max-w-md">
									<form onSubmit={handleCreateTask}>
										<DialogHeader>
											<DialogTitle>Create New Task</DialogTitle>
											<DialogDescription>
												Add a new task to your workspace workflow.
											</DialogDescription>
										</DialogHeader>

										<div className="space-y-4 py-4">
											<div className="space-y-1.5">
												<label
													htmlFor="task-title"
													className="text-xs font-semibold text-foreground"
												>
													Task Title *
												</label>
												<Input
													id="task-title"
													placeholder="e.g. Design Payment Reconciliation Modal"
													value={newTitle}
													onChange={(e) => setNewTitle(e.target.value)}
													required
												/>
											</div>

											<div className="grid grid-cols-2 gap-3">
												<div className="space-y-1.5">
													<label
														htmlFor="task-priority"
														className="text-xs font-semibold text-foreground"
													>
														Priority
													</label>
													<Select
														value={newPriority}
														onValueChange={(val) =>
															setNewPriority(val as TaskPriority)
														}
													>
														<SelectTrigger id="task-priority">
															<SelectValue placeholder="Priority" />
														</SelectTrigger>
														<SelectContent>
															<SelectItem value="low">Low</SelectItem>
															<SelectItem value="medium">Medium</SelectItem>
															<SelectItem value="high">High</SelectItem>
															<SelectItem value="urgent">Urgent</SelectItem>
														</SelectContent>
													</Select>
												</div>

												<div className="space-y-1.5">
													<label
														htmlFor="task-status"
														className="text-xs font-semibold text-foreground"
													>
														Initial Status
													</label>
													<Select
														value={newStatus}
														onValueChange={(val) =>
															setNewStatus(val as TaskStatus)
														}
													>
														<SelectTrigger id="task-status">
															<SelectValue placeholder="Status" />
														</SelectTrigger>
														<SelectContent>
															<SelectItem value="backlog">Backlog</SelectItem>
															<SelectItem value="todo">Todo</SelectItem>
															<SelectItem value="in_progress">
																In Progress
															</SelectItem>
															<SelectItem value="in_review">
																In Review
															</SelectItem>
															<SelectItem value="done">Done</SelectItem>
														</SelectContent>
													</Select>
												</div>
											</div>

											<div className="grid grid-cols-2 gap-3">
												<div className="space-y-1.5">
													<label
														htmlFor="task-project"
														className="text-xs font-semibold text-foreground"
													>
														Project
													</label>
													<Select
														value={newProjectId}
														onValueChange={setNewProjectId}
													>
														<SelectTrigger id="task-project">
															<SelectValue placeholder="Select Project" />
														</SelectTrigger>
														<SelectContent>
															<SelectItem value="none">Standalone</SelectItem>
															{projects?.map((p) => (
																<SelectItem key={p.id} value={p.id}>
																	{p.name}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												</div>

												<div className="space-y-1.5">
													<label
														htmlFor="task-assignee"
														className="text-xs font-semibold text-foreground"
													>
														Assignee
													</label>
													<Select
														value={newAssigneeId}
														onValueChange={setNewAssigneeId}
													>
														<SelectTrigger id="task-assignee">
															<SelectValue placeholder="Assign To" />
														</SelectTrigger>
														<SelectContent>
															<SelectItem value="none">Unassigned</SelectItem>
															{members?.map((m) => (
																<SelectItem key={m.userId} value={m.userId}>
																	{m.user?.fullName || m.userId}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												</div>
											</div>

											<div className="space-y-1.5">
												<label
													htmlFor="task-due-date"
													className="text-xs font-semibold text-foreground"
												>
													Due Date
												</label>
												<Input
													id="task-due-date"
													type="date"
													value={newDueDate}
													onChange={(e) => setNewDueDate(e.target.value)}
												/>
											</div>

											<div className="space-y-1.5">
												<label
													htmlFor="task-desc"
													className="text-xs font-semibold text-foreground"
												>
													Description
												</label>
												<Textarea
													id="task-desc"
													placeholder="Context, specifications, and acceptance criteria..."
													value={newDescription}
													onChange={(e) => setNewDescription(e.target.value)}
													rows={3}
												/>
											</div>
										</div>

										<DialogFooter>
											<Button
												type="button"
												variant="outline"
												onClick={() => setDialogOpen(false)}
											>
												Cancel
											</Button>
											<Button
												type="submit"
												disabled={createTaskMutation.isPending}
											>
												{createTaskMutation.isPending
													? "Creating..."
													: "Create Task"}
											</Button>
										</DialogFooter>
									</form>
								</DialogContent>
							</Dialog>
						)}
					</div>
				</div>

				{/* Search & Filters */}
				<Card className="p-4">
					<div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
						<div className="relative flex-1 max-w-sm">
							<Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
							<Input
								placeholder="Search tasks by title or keyword..."
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
								className="pl-9"
							/>
						</div>

						<div className="flex items-center gap-2">
							<Select value={statusFilter} onValueChange={setStatusFilter}>
								<SelectTrigger className="w-[130px]">
									<SelectValue placeholder="Status" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Statuses</SelectItem>
									<SelectItem value="backlog">Backlog</SelectItem>
									<SelectItem value="todo">Todo</SelectItem>
									<SelectItem value="in_progress">In Progress</SelectItem>
									<SelectItem value="in_review">In Review</SelectItem>
									<SelectItem value="done">Done</SelectItem>
								</SelectContent>
							</Select>

							<Select value={priorityFilter} onValueChange={setPriorityFilter}>
								<SelectTrigger className="w-[130px]">
									<SelectValue placeholder="Priority" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Priorities</SelectItem>
									<SelectItem value="urgent">Urgent</SelectItem>
									<SelectItem value="high">High</SelectItem>
									<SelectItem value="medium">Medium</SelectItem>
									<SelectItem value="low">Low</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
				</Card>

				{/* Tasks List */}
				<div className="space-y-3">
					{tasksLoading ? (
						<div className="space-y-3">
							<Skeleton className="h-16 w-full" />
							<Skeleton className="h-16 w-full" />
							<Skeleton className="h-16 w-full" />
						</div>
					) : filteredTasks.length === 0 ? (
						<Card className="p-12 text-center">
							<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
								<CheckSquare className="h-6 w-6 text-muted-foreground" />
							</div>
							<h3 className="mt-4 text-base font-semibold text-foreground">
								No tasks found
							</h3>
							<p className="mt-1 text-sm text-muted-foreground">
								Try adjusting your filters or create a new task.
							</p>
						</Card>
					) : (
						filteredTasks.map((t) => {
							const isOverdue =
								t.dueDate &&
								new Date(t.dueDate).getTime() < Date.now() &&
								t.status !== "done";

							return (
								<div
									key={t.id}
									className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-border bg-card p-4 hover:border-primary/40 hover:shadow-xs transition-all gap-4"
								>
									{/* Left: Ref, Title, Project, Subtasks */}
									<div className="space-y-1.5 flex-1">
										<div className="flex items-center gap-2">
											<Badge
												variant="outline"
												className="font-mono text-[10px] uppercase font-bold"
											>
												TASK-{t.referenceNum}
											</Badge>

											<Link
												href={`/tasks/${t.id}`}
												className="font-semibold text-foreground hover:text-primary transition-colors text-sm sm:text-base line-clamp-1"
											>
												{t.title}
											</Link>
										</div>

										<div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
											{t.project && (
												<span className="flex items-center gap-1 font-medium text-foreground">
													<Briefcase className="h-3 w-3 text-muted-foreground" />
													{t.project.name}
												</span>
											)}

											{t.subtasks && t.subtasks.length > 0 && (
												<span>
													Subtasks:{" "}
													{t.subtasks.filter((s) => s.isCompleted).length}/
													{t.subtasks.length} ({t.subtaskProgress}%)
												</span>
											)}

											{t.dueDate && (
												<span
													className={
														isOverdue ? "text-destructive font-semibold" : ""
													}
												>
													Due: {new Date(t.dueDate).toLocaleDateString()}
												</span>
											)}
										</div>
									</div>

									{/* Right: Badges, Assignee, Actions */}
									<div className="flex items-center gap-3 shrink-0">
										<Badge
											variant={
												t.priority === "urgent"
													? "destructive"
													: t.priority === "high"
														? "warning"
														: t.priority === "medium"
															? "info"
															: "secondary"
											}
											className="capitalize text-xs font-medium"
										>
											{t.priority}
										</Badge>

										<Badge
											variant={
												t.status === "done"
													? "success"
													: t.status === "in_progress"
														? "default"
														: "secondary"
											}
											className="capitalize text-xs"
										>
											{t.status.replace("_", " ")}
										</Badge>

										{/* Assignee Avatar */}
										<div className="flex items-center gap-1.5 text-xs text-muted-foreground">
											<Avatar className="h-7 w-7">
												<AvatarFallback className="text-[10px] bg-muted font-semibold">
													{t.assignee
														? t.assignee.fullName
																.split(" ")
																.map((n) => n[0])
																.join("")
														: "?"}
												</AvatarFallback>
											</Avatar>
										</div>

										{/* Handover Button */}
										<Button
											size="sm"
											variant="outline"
											className="h-8 text-xs cursor-pointer"
											onClick={() => {
												setSelectedTaskForTransfer(t);
												setTransferDialogOpen(true);
											}}
										>
											<ArrowLeftRight className="mr-1 h-3.5 w-3.5 text-primary" />
											Handover
										</Button>

										<Button
											asChild
											size="sm"
											variant="ghost"
											className="h-8 w-8 p-0"
										>
											<Link href={`/tasks/${t.id}`}>
												<ChevronRight className="h-4 w-4" />
											</Link>
										</Button>
									</div>
								</div>
							);
						})
					)}
				</div>

				{/* Handover Dialog */}
				<Dialog open={transferDialogOpen} onOpenChange={setTransferDialogOpen}>
					<DialogContent>
						<form onSubmit={handleRequestTransfer}>
							<DialogHeader>
								<DialogTitle>Transfer Task Responsibility</DialogTitle>
								<DialogDescription>
									Initiate a verified handover request. The current assignee
									remains responsible until the recipient accepts.
								</DialogDescription>
							</DialogHeader>

							{selectedTaskForTransfer && (
								<div className="space-y-4 py-4">
									<div className="rounded-lg border border-border bg-muted/40 p-3">
										<p className="text-xs font-semibold text-foreground">
											Task: {selectedTaskForTransfer.title}
										</p>
										<p className="text-xs text-muted-foreground mt-0.5">
											Current Assignee:{" "}
											{selectedTaskForTransfer.assignee?.fullName ||
												"Unassigned"}
										</p>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="handover-recipient"
											className="text-xs font-semibold text-foreground"
										>
											Select Receiving Member *
										</label>
										<Select
											value={transferToUserId}
											onValueChange={setTransferToUserId}
										>
											<SelectTrigger id="handover-recipient">
												<SelectValue placeholder="Choose Workspace Member" />
											</SelectTrigger>
											<SelectContent>
												{members
													?.filter(
														(m) =>
															m.userId !== selectedTaskForTransfer.assigneeId,
													)
													.map((m) => (
														<SelectItem key={m.userId} value={m.userId}>
															{m.user?.fullName} ({m.role})
														</SelectItem>
													))}
											</SelectContent>
										</Select>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="handover-reason"
											className="text-xs font-semibold text-foreground"
										>
											Transfer Reason (Optional)
										</label>
										<Textarea
											id="handover-reason"
											placeholder="Why is this task being handed over?"
											value={transferReason}
											onChange={(e) => setTransferReason(e.target.value)}
											rows={3}
										/>
									</div>
								</div>
							)}

							<DialogFooter>
								<Button
									type="button"
									variant="outline"
									onClick={() => setTransferDialogOpen(false)}
								>
									Cancel
								</Button>
								<Button type="submit" disabled={transferMutation.isPending}>
									{transferMutation.isPending
										? "Submitting..."
										: "Send Handover Request"}
								</Button>
							</DialogFooter>
						</form>
					</DialogContent>
				</Dialog>
			</div>
		</AppShell>
	);
}
