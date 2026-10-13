"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	ArrowLeftRight,
	Briefcase,
	Calendar,
	CheckCircle2,
	ChevronRight,
	Clock,
	FolderKanban,
	ListFilter,
	Sparkles,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type {
	Project,
	Task,
	TaskStatus,
	TaskTransfer,
	UserProfile,
	WorkspaceRole,
} from "@/types";

interface TeamMemberDashboardProps {
	currentUser?: {
		user?: UserProfile | null;
		role?: WorkspaceRole;
		isAdmin?: boolean;
		isMember?: boolean;
	};
}

export const TeamMemberDashboard = ({
	currentUser,
}: TeamMemberDashboardProps) => {
	const queryClient = useQueryClient();
	const user = currentUser?.user;

	// Fetch member's tasks
	const { data: tasks, isLoading: tasksLoading } = useQuery<Task[]>({
		queryKey: ["tasks"],
		queryFn: async () => {
			const res = await fetch("/api/tasks");
			if (!res.ok) throw new Error("Failed to load tasks");
			return res.json();
		},
	});

	// Fetch member's assigned projects
	const { data: projects, isLoading: projectsLoading } = useQuery<Project[]>({
		queryKey: ["projects"],
		queryFn: async () => {
			const res = await fetch("/api/projects");
			if (!res.ok) throw new Error("Failed to load projects");
			return res.json();
		},
	});

	// Fetch incoming transfers
	const { data: transfers } = useQuery<TaskTransfer[]>({
		queryKey: ["transfers"],
		queryFn: async () => {
			const res = await fetch("/api/transfers");
			if (!res.ok) throw new Error("Failed to load transfers");
			return res.json();
		},
	});

	// Status mutation for inline updates
	const statusMutation = useMutation({
		mutationFn: async ({
			taskId,
			status,
		}: {
			taskId: string;
			status: TaskStatus;
		}) => {
			const res = await fetch(`/api/tasks/${taskId}/status`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ status, position: 0 }),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to update status");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Task progress updated!");
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	// Transfer respond mutation
	const transferMutation = useMutation({
		mutationFn: async ({
			id,
			action,
		}: {
			id: string;
			action: "accept" | "reject";
		}) => {
			const res = await fetch(`/api/transfers/${id}/respond`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ action }),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to respond");
			}
			return res.json();
		},
		onSuccess: (_, vars) => {
			toast.success(
				vars.action === "accept"
					? "Task transfer accepted!"
					: "Task transfer rejected.",
			);
			queryClient.invalidateQueries({ queryKey: ["transfers"] });
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	// Derived calculations
	const myTasks = tasks || [];
	const inProgressTasks = myTasks.filter((t) => t.status === "in_progress");
	const completedTasks = myTasks.filter((t) => t.status === "done");
	const pendingTasks = myTasks.filter(
		(t) => t.status === "todo" || t.status === "backlog",
	);
	const _inReviewTasks = myTasks.filter((t) => t.status === "in_review");
	const totalTasks = myTasks.length;
	const completionRate =
		totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;

	// Deadlines sorting: incomplete tasks with due date
	const upcomingTasks = myTasks
		.filter((t) => t.status !== "done" && t.dueDate)
		.sort(
			(a, b) =>
				new Date(a.dueDate || "").getTime() -
				new Date(b.dueDate || "").getTime(),
		)
		.slice(0, 5);

	const pendingIncomingTransfers =
		transfers?.filter((t) => t.status === "pending") || [];

	return (
		<div className="space-y-8">
			{/* Welcome Banner */}
			<div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-background border border-border p-6 sm:p-8">
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div className="space-y-1.5">
						<div className="flex items-center gap-2.5">
							<Badge
								variant="outline"
								className="bg-primary/10 text-primary border-primary/20 text-xs px-2.5 py-0.5"
							>
								<Sparkles className="mr-1 h-3 w-3" /> Team Member Workspace
							</Badge>
						</div>
						<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
							Welcome back, {user?.fullName || "Member"}!
						</h1>
						<p className="text-sm text-muted-foreground max-w-xl">
							Focus on your assigned deliverables, track upcoming deadlines, and
							update your progress.
						</p>
					</div>

					<div className="flex items-center gap-2.5">
						<Button asChild variant="outline" className="shadow-xs">
							<Link href="/tasks/board">
								<FolderKanban className="mr-2 h-4 w-4" />
								My Kanban
							</Link>
						</Button>
						<Button asChild className="shadow-xs">
							<Link href="/tasks">
								<ListFilter className="mr-2 h-4 w-4" />
								My Task List
							</Link>
						</Button>
					</div>
				</div>

				{/* Progress bar inside banner */}
				<div className="mt-6 pt-5 border-t border-border/60">
					<div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
						<span className="font-medium text-foreground">
							Overall Task Completion
						</span>
						<span className="font-semibold text-primary">
							{completedTasks.length} of {totalTasks} tasks completed (
							{completionRate}%)
						</span>
					</div>
					<Progress value={completionRate} className="h-2 w-full" />
				</div>
			</div>

			{/* Incoming Transfers Alert Banner */}
			{pendingIncomingTransfers.length > 0 && (
				<Card className="border-amber-500/40 bg-amber-500/10 shadow-xs">
					<CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
						<div className="flex items-center gap-3">
							<div className="rounded-full bg-amber-500/20 p-2 text-amber-600 dark:text-amber-400">
								<ArrowLeftRight className="h-5 w-5" />
							</div>
							<div>
								<h3 className="text-sm font-semibold text-foreground">
									Task Handover Request
								</h3>
								<p className="text-xs text-muted-foreground">
									You have {pendingIncomingTransfers.length} incoming task
									transfer waiting for your acceptance.
								</p>
							</div>
						</div>

						<div className="flex items-center gap-2">
							{pendingIncomingTransfers.map((tr) => (
								<div key={tr.id} className="flex items-center gap-2">
									<Button
										size="sm"
										variant="outline"
										onClick={() =>
											transferMutation.mutate({ id: tr.id, action: "reject" })
										}
										disabled={transferMutation.isPending}
										className="h-8 text-xs cursor-pointer"
									>
										Decline
									</Button>
									<Button
										size="sm"
										onClick={() =>
											transferMutation.mutate({ id: tr.id, action: "accept" })
										}
										disabled={transferMutation.isPending}
										className="h-8 text-xs cursor-pointer"
									>
										Accept Handover
									</Button>
								</div>
							))}
						</div>
					</CardContent>
				</Card>
			)}

			{/* Task Progress & Metric Cards */}
			<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
				<Card>
					<CardHeader className="p-4 pb-2">
						<CardDescription className="text-xs">
							My Assigned Tasks
						</CardDescription>
						<CardTitle className="text-2xl font-bold">
							{tasksLoading ? <Skeleton className="h-7 w-12" /> : totalTasks}
						</CardTitle>
					</CardHeader>
					<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground flex items-center gap-1">
						<Clock className="h-3 w-3 text-primary" /> Active workload
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="p-4 pb-2">
						<CardDescription className="text-xs">In Progress</CardDescription>
						<CardTitle className="text-2xl font-bold text-sky-600 dark:text-sky-400">
							{tasksLoading ? (
								<Skeleton className="h-7 w-12" />
							) : (
								inProgressTasks.length
							)}
						</CardTitle>
					</CardHeader>
					<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground flex items-center gap-1">
						<Clock className="h-3 w-3 text-sky-500" /> Currently working
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="p-4 pb-2">
						<CardDescription className="text-xs">
							To Do / Queued
						</CardDescription>
						<CardTitle className="text-2xl font-bold text-amber-600 dark:text-amber-400">
							{tasksLoading ? (
								<Skeleton className="h-7 w-12" />
							) : (
								pendingTasks.length
							)}
						</CardTitle>
					</CardHeader>
					<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground flex items-center gap-1">
						<Calendar className="h-3 w-3 text-amber-500" /> Pending starts
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="p-4 pb-2">
						<CardDescription className="text-xs">Completed</CardDescription>
						<CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
							{tasksLoading ? (
								<Skeleton className="h-7 w-12" />
							) : (
								completedTasks.length
							)}
						</CardTitle>
					</CardHeader>
					<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground flex items-center gap-1">
						<CheckCircle2 className="h-3 w-3 text-emerald-500" /> Finished tasks
					</CardContent>
				</Card>
			</div>

			{/* Main Grid: My Tasks & Upcoming Deadlines */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
				{/* Left 2 Cols: My Active Tasks with quick status changer */}
				<div className="lg:col-span-2 space-y-6">
					<Card>
						<CardHeader className="p-5 pb-3">
							<div className="flex items-center justify-between">
								<div>
									<CardTitle className="text-base font-semibold">
										My Assigned Work Queue
									</CardTitle>
									<CardDescription className="text-xs mt-0.5">
										Click a status pill to quickly transition task progress
									</CardDescription>
								</div>
								<Button asChild variant="ghost" size="sm" className="text-xs">
									<Link href="/tasks">View All</Link>
								</Button>
							</div>
						</CardHeader>
						<CardContent className="p-5 pt-0 space-y-3">
							{tasksLoading ? (
								<div className="space-y-2">
									<Skeleton className="h-16 w-full rounded-lg" />
									<Skeleton className="h-16 w-full rounded-lg" />
								</div>
							) : myTasks.length === 0 ? (
								<div className="rounded-lg border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
									No tasks assigned to you right now. Enjoy your clean queue!
								</div>
							) : (
								myTasks.slice(0, 6).map((task) => {
									const isDone = task.status === "done";
									return (
										<div
											key={task.id}
											className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-lg border border-border/80 bg-card hover:border-primary/30 transition-all gap-3"
										>
											<div className="space-y-1 min-w-0">
												<div className="flex items-center gap-2">
													<Badge
														variant="outline"
														className="text-[10px] font-mono px-1 py-0"
													>
														TASK-{task.referenceNum}
													</Badge>
													<Badge
														variant={
															task.priority === "urgent"
																? "destructive"
																: task.priority === "high"
																	? "warning"
																	: task.priority === "medium"
																		? "info"
																		: "secondary"
														}
														className="text-[10px] px-1.5 py-0 capitalize"
													>
														{task.priority}
													</Badge>
													{task.project && (
														<span className="text-[11px] text-muted-foreground flex items-center gap-1 truncate max-w-[150px]">
															<Briefcase className="h-3 w-3 shrink-0" />
															{task.project.name}
														</span>
													)}
												</div>

												<Link
													href={`/tasks/${task.id}`}
													className={`text-sm font-medium hover:text-primary transition-colors block truncate ${
														isDone
															? "line-through text-muted-foreground"
															: "text-foreground"
													}`}
												>
													{task.title}
												</Link>
											</div>

											{/* Quick Status Buttons */}
											<div className="flex items-center gap-1 shrink-0 self-end sm:self-auto">
												<span className="text-[10px] text-muted-foreground mr-1 hidden sm:inline">
													Status:
												</span>
												{(
													[
														{ id: "todo", label: "To Do" },
														{ id: "in_progress", label: "In Prog" },
														{ id: "done", label: "Done" },
													] as const
												).map((st) => (
													<button
														key={st.id}
														type="button"
														onClick={() =>
															statusMutation.mutate({
																taskId: task.id,
																status: st.id,
															})
														}
														className={`rounded px-2 py-1 text-[10px] font-medium transition-colors cursor-pointer ${
															task.status === st.id
																? "bg-primary text-primary-foreground font-semibold shadow-xs"
																: "bg-muted/70 text-muted-foreground hover:bg-muted"
														}`}
													>
														{st.label}
													</button>
												))}
											</div>
										</div>
									);
								})
							)}
						</CardContent>
					</Card>

					{/* My Assigned Projects Section */}
					<Card>
						<CardHeader className="p-5 pb-3">
							<div className="flex items-center justify-between">
								<div>
									<CardTitle className="text-base font-semibold">
										My Assigned Projects
									</CardTitle>
									<CardDescription className="text-xs mt-0.5">
										Initiatives you are participating in
									</CardDescription>
								</div>
								<Button asChild variant="ghost" size="sm" className="text-xs">
									<Link href="/projects">View Projects</Link>
								</Button>
							</div>
						</CardHeader>
						<CardContent className="p-5 pt-0">
							{projectsLoading ? (
								<Skeleton className="h-28 w-full rounded-lg" />
							) : projects?.length === 0 ? (
								<div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
									You have not been assigned to any projects yet.
								</div>
							) : (
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
									{projects?.map((proj) => (
										<div
											key={proj.id}
											className="rounded-lg border border-border p-4 bg-muted/20 space-y-3"
										>
											<div className="flex items-start justify-between gap-2">
												<h4 className="text-sm font-semibold text-foreground truncate">
													{proj.name}
												</h4>
												<Badge
													variant="outline"
													className="text-[10px] capitalize"
												>
													{proj.status.replace("_", " ")}
												</Badge>
											</div>

											<div className="space-y-1">
												<div className="flex justify-between text-[11px] text-muted-foreground">
													<span>Project Progress</span>
													<span className="font-medium text-foreground">
														{proj.taskStats?.progressPercentage || 0}%
													</span>
												</div>
												<Progress
													value={proj.taskStats?.progressPercentage || 0}
													className="h-1.5"
												/>
											</div>

											<div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px] text-muted-foreground">
												<span>
													{proj.taskStats?.completed || 0} /{" "}
													{proj.taskStats?.total || 0} tasks done
												</span>
												<Button
													asChild
													size="sm"
													variant="ghost"
													className="h-6 text-[10px] px-1.5"
												>
													<Link href={`/tasks?projectId=${proj.id}`}>
														Tasks <ChevronRight className="h-3 w-3 ml-0.5" />
													</Link>
												</Button>
											</div>
										</div>
									))}
								</div>
							)}
						</CardContent>
					</Card>
				</div>

				{/* Right Col: Upcoming Deadlines & Activity */}
				<div className="space-y-6">
					<Card>
						<CardHeader className="p-5 pb-3">
							<CardTitle className="text-base font-semibold flex items-center gap-2">
								<Clock className="h-4 w-4 text-primary" /> Upcoming Deadlines
							</CardTitle>
							<CardDescription className="text-xs">
								Tasks approaching due dates
							</CardDescription>
						</CardHeader>
						<CardContent className="p-5 pt-0 space-y-3">
							{upcomingTasks.length === 0 ? (
								<div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
									No upcoming deadlines. You're on track!
								</div>
							) : (
								upcomingTasks.map((t) => {
									const isOverdue =
										t.dueDate && new Date(t.dueDate).getTime() < Date.now();
									return (
										<Link
											key={t.id}
											href={`/tasks/${t.id}`}
											className="block p-3 rounded-lg border border-border/80 bg-card hover:border-primary/40 transition-colors"
										>
											<div className="flex items-center justify-between gap-2 mb-1">
												<Badge
													variant={isOverdue ? "destructive" : "outline"}
													className="text-[10px] px-1.5 py-0"
												>
													{isOverdue ? "Overdue" : "Due Soon"}
												</Badge>
												<span className="text-[11px] text-muted-foreground flex items-center gap-1">
													<Calendar className="h-3 w-3" />
													{new Date(t.dueDate || "").toLocaleDateString(
														undefined,
														{ month: "short", day: "numeric" },
													)}
												</span>
											</div>
											<p className="text-xs font-medium text-foreground truncate">
												{t.title}
											</p>
											{t.project && (
												<p className="text-[10px] text-muted-foreground mt-0.5 truncate">
													{t.project.name}
												</p>
											)}
										</Link>
									);
								})
							)}
						</CardContent>
					</Card>

					{/* Profile Quick Info Card */}
					<Card className="border-border bg-card">
						<CardHeader className="p-5 pb-3">
							<CardTitle className="text-base font-semibold">
								My Profile Summary
							</CardTitle>
						</CardHeader>
						<CardContent className="p-5 pt-0 space-y-3 text-xs">
							<div className="flex items-center gap-3">
								<Avatar className="h-10 w-10">
									<AvatarFallback className="bg-primary/10 text-primary font-bold">
										{user?.fullName
											? user.fullName
													.split(" ")
													.map((n) => n[0])
													.join("")
											: "M"}
									</AvatarFallback>
								</Avatar>
								<div>
									<p className="font-semibold text-foreground text-sm">
										{user?.fullName || "Member"}
									</p>
									<p className="text-muted-foreground text-[11px]">
										{user?.email}
									</p>
								</div>
							</div>

							<div className="pt-2 border-t border-border/60 space-y-1.5 text-muted-foreground text-[11px]">
								<div className="flex justify-between">
									<span>Account Role:</span>
									<span className="font-medium text-foreground">
										Team Member
									</span>
								</div>
								<div className="flex justify-between">
									<span>Timezone:</span>
									<span className="font-medium text-foreground">
										{user?.timezone || "Asia/Kathmandu"}
									</span>
								</div>
							</div>
						</CardContent>
						<CardFooter className="p-4 pt-0 border-t border-border/40">
							<Button
								asChild
								variant="outline"
								size="sm"
								className="w-full text-xs"
							>
								<Link href="/settings/account">Edit Profile</Link>
							</Button>
						</CardFooter>
					</Card>
				</div>
			</div>
		</div>
	);
};
