"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	ArrowLeft,
	ArrowLeftRight,
	CheckSquare,
	CreditCard,
	MessageSquare,
	Plus,
	Send,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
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
import { formatCurrency } from "@/lib/calculations";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import type { Task, TaskComment, TaskStatus, WorkspaceMember } from "@/types";

export function TaskDetailClient({ taskId }: { taskId: string }) {
	const queryClient = useQueryClient();
	const { isAdmin } = useCurrentUser();

	const [newSubtaskTitle, setNewSubtaskTitle] = useState("");
	const [newCommentContent, setNewCommentContent] = useState("");

	// Handover state
	const [transferDialogOpen, setTransferDialogOpen] = useState(false);
	const [transferToUserId, setTransferToUserId] = useState("");
	const [transferReason, setTransferReason] = useState("");

	// Fetch task details
	const { data: task, isLoading: taskLoading } = useQuery<Task>({
		queryKey: ["task", taskId],
		queryFn: async () => {
			const res = await fetch(`/api/tasks/${taskId}`);
			if (!res.ok) throw new Error("Failed to load task");
			return res.json();
		},
	});

	// Fetch members for transfer
	const { data: members } = useQuery<WorkspaceMember[]>({
		queryKey: ["members"],
		queryFn: async () => {
			const res = await fetch("/api/workspaces/members");
			if (!res.ok) throw new Error("Failed to load members");
			return res.json();
		},
	});

	// Fetch comments
	const { data: comments, isLoading: commentsLoading } = useQuery<
		TaskComment[]
	>({
		queryKey: ["task-comments", taskId],
		queryFn: async () => {
			const res = await fetch(`/api/tasks/${taskId}/comments`);
			if (!res.ok) throw new Error("Failed to load comments");
			return res.json();
		},
	});

	// Update status mutation
	const updateStatusMutation = useMutation({
		mutationFn: async (status: TaskStatus) => {
			const res = await fetch(`/api/tasks/${taskId}/status`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ status, position: 0 }),
			});
			if (!res.ok) {
				const text = await res.text();
				let errorMsg = "Failed to update status";
				try {
					const json = JSON.parse(text);
					errorMsg = json.error || errorMsg;
				} catch {
					if (text) errorMsg = text;
				}
				throw new Error(errorMsg);
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Task status updated");
			queryClient.invalidateQueries({ queryKey: ["task", taskId] });
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
		},
	});

	// Add subtask mutation
	const addSubtaskMutation = useMutation({
		mutationFn: async (title: string) => {
			const res = await fetch(`/api/tasks/${taskId}/subtasks`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ title }),
			});
			if (!res.ok) throw new Error("Failed to add subtask");
			return res.json();
		},
		onSuccess: () => {
			toast.success("Subtask added");
			setNewSubtaskTitle("");
			queryClient.invalidateQueries({ queryKey: ["task", taskId] });
		},
	});

	// Toggle subtask mutation
	const toggleSubtaskMutation = useMutation({
		mutationFn: async ({
			subtaskId,
			isCompleted,
		}: {
			subtaskId: string;
			isCompleted: boolean;
		}) => {
			const res = await fetch(`/api/tasks/${taskId}/subtasks`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ subtaskId, isCompleted }),
			});
			if (!res.ok) throw new Error("Failed to toggle subtask");
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["task", taskId] });
		},
	});

	// Add comment mutation
	const addCommentMutation = useMutation({
		mutationFn: async (content: string) => {
			const res = await fetch(`/api/tasks/${taskId}/comments`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ content }),
			});
			if (!res.ok) throw new Error("Failed to post comment");
			return res.json();
		},
		onSuccess: () => {
			toast.success("Comment added");
			setNewCommentContent("");
			queryClient.invalidateQueries({ queryKey: ["task-comments", taskId] });
		},
	});

	// Transfer mutation
	const transferMutation = useMutation({
		mutationFn: async () => {
			const res = await fetch("/api/transfers", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					taskId,
					toUserId: transferToUserId,
					reason: transferReason || undefined,
				}),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to initiate transfer");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Handover request initiated successfully!");
			setTransferDialogOpen(false);
			setTransferReason("");
			queryClient.invalidateQueries({ queryKey: ["task", taskId] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	if (taskLoading) {
		return (
			<AppShell>
				<div className="space-y-4">
					<Skeleton className="h-8 w-48" />
					<Skeleton className="h-64 w-full" />
				</div>
			</AppShell>
		);
	}

	if (!task) {
		return (
			<AppShell>
				<div className="py-12 text-center">
					<h2 className="text-lg font-bold">Task not found</h2>
					<Button asChild className="mt-4">
						<Link href="/tasks">Back to Tasks</Link>
					</Button>
				</div>
			</AppShell>
		);
	}

	const isOverdue =
		task.dueDate &&
		new Date(task.dueDate).getTime() < Date.now() &&
		task.status !== "done";

	return (
		<AppShell>
			<div className="space-y-6">
				{/* Back link */}
				<div>
					<Link
						href="/tasks"
						className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground transition-colors"
					>
						<ArrowLeft className="mr-1 h-3.5 w-3.5" />
						Back to Tasks list
					</Link>
				</div>

				{/* Title & Actions Bar */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div className="space-y-1">
						<div className="flex items-center gap-2">
							<Badge
								variant="outline"
								className="font-mono text-xs uppercase font-bold"
							>
								TASK-{task.referenceNum}
							</Badge>
							<Badge
								variant={
									task.priority === "urgent"
										? "destructive"
										: task.priority === "high"
											? "warning"
											: "secondary"
								}
								className="capitalize text-xs font-semibold"
							>
								{task.priority}
							</Badge>
						</div>
						<h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
							{task.title}
						</h1>
					</div>

					<div className="flex items-center gap-2">
						{/* Status Dropdown */}
						<Select
							value={task.status}
							onValueChange={(val) =>
								updateStatusMutation.mutate(val as TaskStatus)
							}
						>
							<SelectTrigger className="w-[140px]">
								<SelectValue placeholder="Status" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="backlog">Backlog</SelectItem>
								<SelectItem value="todo">Todo</SelectItem>
								<SelectItem value="in_progress">In Progress</SelectItem>
								<SelectItem value="in_review">In Review</SelectItem>
								<SelectItem value="done">Done</SelectItem>
							</SelectContent>
						</Select>

						<Button
							variant="outline"
							onClick={() => setTransferDialogOpen(true)}
						>
							<ArrowLeftRight className="mr-2 h-4 w-4 text-primary" />
							Handover
						</Button>
					</div>
				</div>

				{/* Active Handover Banner */}
				{task.activeTransfer && (
					<div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-center justify-between">
						<div className="space-y-0.5">
							<p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
								Pending Handover In Progress
							</p>
							<p className="text-xs text-muted-foreground">
								Transferred to{" "}
								{task.activeTransfer.toUser?.fullName || "member"}. The current
								assignee remains accountable until accepted.
							</p>
						</div>
						<Button asChild size="sm" variant="outline">
							<Link href="/tasks/transfers">View Transfer</Link>
						</Button>
					</div>
				)}

				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
					{/* Left 2 Cols: Description, Subtasks, Comments */}
					<div className="lg:col-span-2 space-y-6">
						{/* Description */}
						<Card>
							<CardHeader className="pb-3">
								<CardTitle className="text-base font-semibold">
									Description & Specifications
								</CardTitle>
							</CardHeader>
							<CardContent>
								<p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
									{task.description || "No description provided for this task."}
								</p>
							</CardContent>
						</Card>

						{/* Subtasks */}
						<Card>
							<CardHeader className="flex flex-row items-center justify-between pb-3">
								<div>
									<CardTitle className="text-base font-semibold flex items-center gap-2">
										<CheckSquare className="h-4 w-4 text-primary" />
										Subtasks Checklist
									</CardTitle>
									<CardDescription className="text-xs">
										{task.subtasks?.length || 0} subtasks •{" "}
										{task.subtaskProgress || 0}% completed
									</CardDescription>
								</div>
							</CardHeader>
							<CardContent className="space-y-4">
								{/* Progress bar */}
								<div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
									<div
										className="h-full bg-primary rounded-full transition-all"
										style={{ width: `${task.subtaskProgress || 0}%` }}
									/>
								</div>

								{/* Subtasks list */}
								<div className="space-y-2">
									{task.subtasks?.map((sub) => (
										<div
											key={sub.id}
											className="flex items-center gap-3 rounded-lg border border-border p-2.5 hover:bg-accent/30 transition-colors"
										>
											<input
												type="checkbox"
												checked={sub.isCompleted}
												onChange={(e) =>
													toggleSubtaskMutation.mutate({
														subtaskId: sub.id,
														isCompleted: e.target.checked,
													})
												}
												className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
											/>
											<span
												className={`text-sm flex-1 ${
													sub.isCompleted
														? "line-through text-muted-foreground"
														: "text-foreground font-medium"
												}`}
											>
												{sub.title}
											</span>
										</div>
									))}
								</div>

								{/* Add subtask input */}
								<form
									onSubmit={(e) => {
										e.preventDefault();
										if (newSubtaskTitle.trim()) {
											addSubtaskMutation.mutate(newSubtaskTitle.trim());
										}
									}}
									className="flex items-center gap-2 pt-2"
								>
									<Input
										placeholder="Add new subtask item..."
										value={newSubtaskTitle}
										onChange={(e) => setNewSubtaskTitle(e.target.value)}
										className="h-9 text-sm"
									/>
									<Button
										type="submit"
										size="sm"
										disabled={addSubtaskMutation.isPending}
									>
										<Plus className="h-4 w-4 mr-1" />
										Add
									</Button>
								</form>
							</CardContent>
						</Card>

						{/* Comments */}
						<Card>
							<CardHeader className="pb-3">
								<CardTitle className="text-base font-semibold flex items-center gap-2">
									<MessageSquare className="h-4 w-4 text-primary" />
									Comments & Discussion
								</CardTitle>
							</CardHeader>
							<CardContent className="space-y-4">
								<div className="space-y-3">
									{commentsLoading ? (
										<Skeleton className="h-16 w-full" />
									) : comments?.length === 0 ? (
										<p className="text-xs text-muted-foreground py-4 text-center">
											No comments yet. Start the conversation.
										</p>
									) : (
										comments?.map((c) => (
											<div
												key={c.id}
												className="rounded-lg border border-border bg-muted/20 p-3 space-y-1.5"
											>
												<div className="flex items-center justify-between text-xs">
													<span className="font-semibold text-foreground">
														{c.user?.fullName || "Member"}
													</span>
													<span className="text-muted-foreground">
														{new Date(c.createdAt).toLocaleTimeString([], {
															hour: "2-digit",
															minute: "2-digit",
														})}
													</span>
												</div>
												<p className="text-xs text-foreground/90 whitespace-pre-wrap">
													{c.content}
												</p>
											</div>
										))
									)}
								</div>

								{/* Add comment form */}
								<form
									onSubmit={(e) => {
										e.preventDefault();
										if (newCommentContent.trim()) {
											addCommentMutation.mutate(newCommentContent.trim());
										}
									}}
									className="space-y-2 pt-2"
								>
									<Textarea
										placeholder="Leave an update or feedback for the team..."
										value={newCommentContent}
										onChange={(e) => setNewCommentContent(e.target.value)}
										rows={2}
									/>
									<div className="flex justify-end">
										<Button
											type="submit"
											size="sm"
											disabled={addCommentMutation.isPending}
										>
											<Send className="h-3.5 w-3.5 mr-1" />
											Post Comment
										</Button>
									</div>
								</form>
							</CardContent>
						</Card>
					</div>

					{/* Right 1 Col: Metadata & Payment */}
					<div className="space-y-6">
						{/* Meta details */}
						<Card>
							<CardHeader className="pb-3">
								<CardTitle className="text-sm font-semibold">
									Task Details
								</CardTitle>
							</CardHeader>
							<CardContent className="space-y-3.5 text-xs">
								<div className="flex items-center justify-between py-1 border-b border-border/50">
									<span className="text-muted-foreground">Assignee</span>
									<span className="font-medium text-foreground">
										{task.assignee?.fullName || "Unassigned"}
									</span>
								</div>

								<div className="flex items-center justify-between py-1 border-b border-border/50">
									<span className="text-muted-foreground">Created By</span>
									<span className="font-medium text-foreground">
										{task.creator?.fullName || "Unknown"}
									</span>
								</div>

								<div className="flex items-center justify-between py-1 border-b border-border/50">
									<span className="text-muted-foreground">Project</span>
									<span className="font-medium text-foreground">
										{task.project?.name || "Standalone"}
									</span>
								</div>

								<div className="flex items-center justify-between py-1 border-b border-border/50">
									<span className="text-muted-foreground">Due Date</span>
									<span
										className={`font-medium ${
											isOverdue
												? "text-destructive font-bold"
												: "text-foreground"
										}`}
									>
										{task.dueDate
											? new Date(task.dueDate).toLocaleDateString()
											: "None"}
									</span>
								</div>

								<div className="flex items-center justify-between py-1">
									<span className="text-muted-foreground">Created</span>
									<span className="text-muted-foreground">
										{new Date(task.createdAt).toLocaleDateString()}
									</span>
								</div>
							</CardContent>
						</Card>

						{/* Payment Obligation (strictly Admin only) */}
						{isAdmin && task.paymentObligation && (
							<Card className="border-primary/30 bg-primary/5">
								<CardHeader className="pb-2">
									<CardTitle className="text-sm font-semibold flex items-center gap-2">
										<CreditCard className="h-4 w-4 text-primary" />
										Payment Obligation
									</CardTitle>
								</CardHeader>
								<CardContent className="space-y-3 text-xs">
									<div className="rounded-lg bg-card p-3 space-y-1.5 border border-border">
										<div className="flex justify-between">
											<span className="text-muted-foreground">
												Agreed Amount
											</span>
											<span className="font-bold text-foreground">
												{formatCurrency(
													task.paymentObligation.agreedAmount,
													task.paymentObligation.currency,
												)}
											</span>
										</div>
										<div className="flex justify-between">
											<span className="text-muted-foreground">Paid so far</span>
											<span className="font-bold text-emerald-600 dark:text-emerald-400">
												{formatCurrency(
													task.paymentObligation.totalPaid,
													task.paymentObligation.currency,
												)}
											</span>
										</div>
										<div className="flex justify-between pt-1 border-t border-border/60">
											<span className="text-muted-foreground">
												Outstanding Balance
											</span>
											<span className="font-bold text-sky-600 dark:text-sky-400">
												{formatCurrency(
													task.paymentObligation.outstandingBalance,
													task.paymentObligation.currency,
												)}
											</span>
										</div>
									</div>

									<div className="flex items-center justify-between">
										<span className="text-muted-foreground">Status</span>
										<Badge
											variant={
												task.paymentObligation.status === "paid"
													? "success"
													: task.paymentObligation.status === "partially_paid"
														? "info"
														: "secondary"
											}
											className="capitalize"
										>
											{task.paymentObligation.status.replace("_", " ")}
										</Badge>
									</div>

									<Button
										asChild
										size="sm"
										variant="outline"
										className="w-full"
									>
										<Link href="/payments">Manage in Ledger</Link>
									</Button>
								</CardContent>
							</Card>
						)}
					</div>
				</div>

				{/* Handover Dialog */}
				<Dialog open={transferDialogOpen} onOpenChange={setTransferDialogOpen}>
					<DialogContent>
						<DialogHeader>
							<DialogTitle>Transfer Task</DialogTitle>
							<DialogDescription>
								Request a responsibility transfer to another workspace member.
							</DialogDescription>
						</DialogHeader>

						<div className="space-y-4 py-4">
							<div className="space-y-1.5">
								<label
									htmlFor="recipient-select"
									className="text-xs font-semibold text-foreground"
								>
									Receiving Member *
								</label>
								<Select
									value={transferToUserId}
									onValueChange={setTransferToUserId}
								>
									<SelectTrigger id="recipient-select">
										<SelectValue placeholder="Choose Member" />
									</SelectTrigger>
									<SelectContent>
										{members
											?.filter((m) => m.userId !== task.assigneeId)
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
									htmlFor="transfer-reason"
									className="text-xs font-semibold text-foreground"
								>
									Handover Reason (Optional)
								</label>
								<Textarea
									id="transfer-reason"
									placeholder="Context, blockers, or specific instructions for recipient..."
									value={transferReason}
									onChange={(e) => setTransferReason(e.target.value)}
									rows={3}
								/>
							</div>
						</div>

						<DialogFooter>
							<Button
								variant="outline"
								onClick={() => setTransferDialogOpen(false)}
							>
								Cancel
							</Button>
							<Button
								onClick={() => transferMutation.mutate()}
								disabled={transferMutation.isPending || !transferToUserId}
							>
								{transferMutation.isPending ? "Sending..." : "Send Request"}
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>
		</AppShell>
	);
}
