"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	AlertTriangle,
	ArrowLeftRight,
	ArrowUpRight,
	Briefcase,
	CheckCircle2,
	Clock,
	CreditCard,
	ListFilter,
	Plus,
} from "lucide-react";
import Link from "next/link";
import {
	Bar,
	BarChart,
	Cell,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { toast } from "sonner";
import { TeamMemberDashboard } from "@/components/dashboard/team-member-dashboard";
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
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/calculations";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import type { DashboardMetrics, Project, Task, TaskTransfer } from "@/types";

export default function DashboardPage() {
	const queryClient = useQueryClient();
	const currentUser = useCurrentUser();
	const { isMember } = currentUser;

	// Fetch dashboard metrics
	const { data: metrics, isLoading: metricsLoading } =
		useQuery<DashboardMetrics>({
			queryKey: ["dashboard-metrics"],
			queryFn: async () => {
				const res = await fetch("/api/dashboard");
				if (!res.ok) throw new Error("Failed to load metrics");
				return res.json();
			},
		});

	// Fetch tasks for "My Tasks"
	const { data: tasks, isLoading: _tasksLoading } = useQuery<Task[]>({
		queryKey: ["tasks"],
		queryFn: async () => {
			const res = await fetch("/api/tasks");
			if (!res.ok) throw new Error("Failed to load tasks");
			return res.json();
		},
	});

	// Fetch projects
	const { data: projects, isLoading: projectsLoading } = useQuery<Project[]>({
		queryKey: ["projects"],
		queryFn: async () => {
			const res = await fetch("/api/projects");
			if (!res.ok) throw new Error("Failed to load projects");
			return res.json();
		},
	});

	// Fetch transfers
	const { data: transfers } = useQuery<TaskTransfer[]>({
		queryKey: ["transfers"],
		queryFn: async () => {
			const res = await fetch("/api/transfers");
			if (!res.ok) throw new Error("Failed to load transfers");
			return res.json();
		},
	});

	// Transfer action mutation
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
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const pendingIncomingTransfers =
		transfers?.filter((t) => t.status === "pending") || [];
	const _myTasks =
		tasks?.filter((t) => t.assigneeId === "usr-admin" || !t.assigneeId) || [];
	const upcomingTasks =
		tasks
			?.filter((t) => t.dueDate && t.status !== "done")
			.sort(
				(a, b) =>
					new Date(a.dueDate || 0).getTime() -
					new Date(b.dueDate || 0).getTime(),
			)
			.slice(0, 4) || [];

	// Chart distribution data
	const statusDistribution = [
		{
			name: "Backlog",
			count: tasks?.filter((t) => t.status === "backlog").length || 0,
			color: "#94a3b8",
		},
		{
			name: "Todo",
			count: tasks?.filter((t) => t.status === "todo").length || 0,
			color: "#38bdf8",
		},
		{
			name: "In Progress",
			count: tasks?.filter((t) => t.status === "in_progress").length || 0,
			color: "#0284c7",
		},
		{
			name: "In Review",
			count: tasks?.filter((t) => t.status === "in_review").length || 0,
			color: "#f59e0b",
		},
		{
			name: "Done",
			count: tasks?.filter((t) => t.status === "done").length || 0,
			color: "#10b981",
		},
	];

	if (isMember) {
		return (
			<AppShell>
				<TeamMemberDashboard currentUser={currentUser} />
			</AppShell>
		);
	}

	return (
		<AppShell>
			<div className="space-y-8">
				{/* Welcome Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
							Executive Dashboard
						</h1>
						<p className="text-sm text-muted-foreground mt-1">
							Overview of tasks, pending handovers, project progress, and
							settlement obligations.
						</p>
					</div>

					<div className="flex items-center gap-2">
						<Button asChild variant="outline">
							<Link href="/tasks/board">
								<ListFilter className="mr-2 h-4 w-4" />
								Kanban Board
							</Link>
						</Button>
						<Button asChild>
							<Link href="/tasks">
								<Plus className="mr-2 h-4 w-4" />
								New Task
							</Link>
						</Button>
					</div>
				</div>

				{/* Metric KPI Cards */}
				<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">
								Active Tasks
							</CardDescription>
							<CardTitle className="text-2xl font-bold">
								{metricsLoading ? (
									<Skeleton className="h-7 w-12" />
								) : (
									(metrics?.totalActiveTasks ?? 0)
								)}
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground flex items-center gap-1">
							<Clock className="h-3 w-3 text-primary" /> In workflow
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">My Assigned</CardDescription>
							<CardTitle className="text-2xl font-bold text-primary">
								{metricsLoading ? (
									<Skeleton className="h-7 w-12" />
								) : (
									(metrics?.myAssignedTasks ?? 0)
								)}
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground flex items-center gap-1">
							<CheckCircle2 className="h-3 w-3 text-primary" /> Assigned to you
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">In Progress</CardDescription>
							<CardTitle className="text-2xl font-bold text-sky-600 dark:text-sky-400">
								{metricsLoading ? (
									<Skeleton className="h-7 w-12" />
								) : (
									(metrics?.inProgressTasks ?? 0)
								)}
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground">
							Active focus
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">Completed</CardDescription>
							<CardTitle className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
								{metricsLoading ? (
									<Skeleton className="h-7 w-12" />
								) : (
									(metrics?.completedTasks ?? 0)
								)}
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground">
							Delivered work
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">
								Pending Transfers
							</CardDescription>
							<CardTitle className="text-2xl font-bold text-amber-600 dark:text-amber-400">
								{metricsLoading ? (
									<Skeleton className="h-7 w-12" />
								) : (
									pendingIncomingTransfers.length
								)}
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-muted-foreground flex items-center gap-1">
							<ArrowLeftRight className="h-3 w-3 text-amber-500" /> Action
							needed
						</CardContent>
					</Card>

					<Card>
						<CardHeader className="p-4 pb-2">
							<CardDescription className="text-xs">Overdue</CardDescription>
							<CardTitle className="text-2xl font-bold text-destructive">
								{metricsLoading ? (
									<Skeleton className="h-7 w-12" />
								) : (
									(metrics?.overdueTasks ?? 0)
								)}
							</CardTitle>
						</CardHeader>
						<CardContent className="p-4 pt-0 text-[11px] text-destructive flex items-center gap-1">
							<AlertTriangle className="h-3 w-3" /> Past deadline
						</CardContent>
					</Card>
				</div>

				{/* Financial Overview (if authorized) */}
				{metrics?.financialSummary && (
					<Card className="border-primary/20 bg-primary/5">
						<CardHeader className="p-6 pb-4">
							<div className="flex items-center justify-between">
								<div className="flex items-center gap-2">
									<div className="rounded-lg bg-primary/10 p-2 text-primary">
										<CreditCard className="h-5 w-5" />
									</div>
									<div>
										<CardTitle className="text-base font-semibold">
											Financial Obligations & Ledger Summary
										</CardTitle>
										<CardDescription className="text-xs">
											Aggregated from verified task milestone obligations (
											{metrics.financialSummary.currency})
										</CardDescription>
									</div>
								</div>
								<Button asChild variant="outline" size="sm">
									<Link href="/payments">
										View Full Ledger
										<ArrowUpRight className="ml-1 h-3.5 w-3.5" />
									</Link>
								</Button>
							</div>
						</CardHeader>
						<CardContent className="p-6 pt-0">
							<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
								<div className="rounded-lg border border-border bg-card p-3.5">
									<p className="text-xs text-muted-foreground">Total Agreed</p>
									<p className="text-lg font-bold text-foreground mt-0.5">
										{formatCurrency(
											metrics.financialSummary.totalAgreed,
											metrics.financialSummary.currency,
										)}
									</p>
								</div>
								<div className="rounded-lg border border-border bg-card p-3.5">
									<p className="text-xs text-muted-foreground">
										Settled Payments
									</p>
									<p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
										{formatCurrency(
											metrics.financialSummary.totalPaid,
											metrics.financialSummary.currency,
										)}
									</p>
								</div>
								<div className="rounded-lg border border-border bg-card p-3.5">
									<p className="text-xs text-muted-foreground">
										Outstanding Balance
									</p>
									<p className="text-lg font-bold text-sky-600 dark:text-sky-400 mt-0.5">
										{formatCurrency(
											metrics.financialSummary.outstanding,
											metrics.financialSummary.currency,
										)}
									</p>
								</div>
								<div className="rounded-lg border border-border bg-card p-3.5">
									<p className="text-xs text-muted-foreground">
										Overdue Amount
									</p>
									<p className="text-lg font-bold text-destructive mt-0.5">
										{formatCurrency(
											metrics.financialSummary.overdue,
											metrics.financialSummary.currency,
										)}
									</p>
								</div>
							</div>
						</CardContent>
					</Card>
				)}

				{/* Two-column layout: Pending Transfers & Upcoming Tasks */}
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Pending Handover Requests */}
					<Card>
						<CardHeader className="flex flex-row items-center justify-between pb-3">
							<div>
								<CardTitle className="text-base flex items-center gap-2">
									<ArrowLeftRight className="h-4 w-4 text-primary" />
									Pending Handover Requests
								</CardTitle>
								<CardDescription className="text-xs">
									Tasks waiting for review or recipient acceptance
								</CardDescription>
							</div>
							<Badge variant="outline" className="text-xs">
								{pendingIncomingTransfers.length} pending
							</Badge>
						</CardHeader>
						<CardContent className="space-y-3 pt-0">
							{pendingIncomingTransfers.length === 0 ? (
								<div className="py-8 text-center text-sm text-muted-foreground">
									No incoming transfer requests pending your action.
								</div>
							) : (
								pendingIncomingTransfers.map((tr) => (
									<div
										key={tr.id}
										className="rounded-lg border border-border bg-muted/20 p-3.5 space-y-2"
									>
										<div className="flex items-start justify-between">
											<div>
												<p className="text-sm font-semibold text-foreground">
													{tr.task?.title || "Task Handover"}
												</p>
												<p className="text-xs text-muted-foreground mt-0.5">
													From:{" "}
													<span className="font-medium text-foreground">
														{tr.fromUser?.fullName}
													</span>{" "}
													→ To:{" "}
													<span className="font-medium text-foreground">
														{tr.toUser?.fullName}
													</span>
												</p>
											</div>
											<Badge variant="warning" className="text-[10px]">
												Pending
											</Badge>
										</div>

										{tr.reason && (
											<p className="text-xs italic text-muted-foreground bg-background/50 rounded p-2">
												"{tr.reason}"
											</p>
										)}

										<div className="flex items-center justify-end gap-2 pt-1">
											<Button
												size="sm"
												variant="outline"
												className="h-7 text-xs text-destructive hover:bg-destructive/10"
												onClick={() =>
													transferMutation.mutate({
														id: tr.id,
														action: "reject",
													})
												}
												disabled={transferMutation.isPending}
											>
												Decline
											</Button>
											<Button
												size="sm"
												className="h-7 text-xs"
												onClick={() =>
													transferMutation.mutate({
														id: tr.id,
														action: "accept",
													})
												}
												disabled={transferMutation.isPending}
											>
												Accept Handover
											</Button>
										</div>
									</div>
								))
							)}
						</CardContent>
					</Card>

					{/* Upcoming Deadlines */}
					<Card>
						<CardHeader className="flex flex-row items-center justify-between pb-3">
							<div>
								<CardTitle className="text-base flex items-center gap-2">
									<Clock className="h-4 w-4 text-primary" />
									Upcoming Task Deadlines
								</CardTitle>
								<CardDescription className="text-xs">
									Milestones scheduled in the active workspace
								</CardDescription>
							</div>
							<Button asChild variant="ghost" size="sm" className="text-xs">
								<Link href="/tasks">View All</Link>
							</Button>
						</CardHeader>
						<CardContent className="space-y-3 pt-0">
							{upcomingTasks.length === 0 ? (
								<div className="py-8 text-center text-sm text-muted-foreground">
									No upcoming deadlines recorded.
								</div>
							) : (
								upcomingTasks.map((t) => {
									const isOverdue =
										t.dueDate && new Date(t.dueDate).getTime() < Date.now();
									return (
										<div
											key={t.id}
											className="flex items-center justify-between rounded-lg border border-border p-3 hover:bg-accent/40 transition-colors"
										>
											<div className="space-y-1">
												<div className="flex items-center gap-2">
													<Badge
														variant="outline"
														className="text-[10px] uppercase font-mono"
													>
														TASK-{t.referenceNum}
													</Badge>
													<p className="text-sm font-medium text-foreground line-clamp-1">
														{t.title}
													</p>
												</div>
												<div className="flex items-center gap-3 text-xs text-muted-foreground">
													<span>
														Due:{" "}
														{t.dueDate
															? new Date(t.dueDate).toLocaleDateString()
															: "N/A"}
													</span>
													<span>•</span>
													<span>{t.assignee?.fullName || "Unassigned"}</span>
												</div>
											</div>

											<Badge
												variant={
													isOverdue
														? "destructive"
														: t.priority === "urgent"
															? "destructive"
															: t.priority === "high"
																? "warning"
																: "secondary"
												}
												className="capitalize text-xs"
											>
												{isOverdue ? "Overdue" : t.priority}
											</Badge>
										</div>
									);
								})
							)}
						</CardContent>
					</Card>
				</div>

				{/* Projects Progress & Status Distribution */}
				<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
					{/* Active Projects */}
					<Card className="lg:col-span-2">
						<CardHeader className="flex flex-row items-center justify-between pb-3">
							<div>
								<CardTitle className="text-base flex items-center gap-2">
									<Briefcase className="h-4 w-4 text-primary" />
									Active Projects
								</CardTitle>
								<CardDescription className="text-xs">
									Deliverable status and task progress tracking
								</CardDescription>
							</div>
							<Button asChild variant="outline" size="sm" className="text-xs">
								<Link href="/projects">Manage Projects</Link>
							</Button>
						</CardHeader>
						<CardContent className="space-y-4 pt-0">
							{projectsLoading ? (
								<Skeleton className="h-24 w-full" />
							) : (
								projects?.map((proj) => (
									<div
										key={proj.id}
										className="rounded-lg border border-border p-4 space-y-2.5"
									>
										<div className="flex items-center justify-between">
											<div>
												<h4 className="font-semibold text-sm text-foreground">
													{proj.name}
												</h4>
												<p className="text-xs text-muted-foreground">
													Manager: {proj.manager?.fullName || "Unassigned"}
												</p>
											</div>
											<Badge variant="outline" className="capitalize text-xs">
												{proj.status.replace("_", " ")}
											</Badge>
										</div>

										{/* Progress Bar */}
										<div className="space-y-1">
											<div className="flex items-center justify-between text-xs text-muted-foreground">
												<span>Task Completion</span>
												<span className="font-semibold text-foreground">
													{proj.taskStats?.progressPercentage || 0}% (
													{proj.taskStats?.completed || 0}/
													{proj.taskStats?.total || 0})
												</span>
											</div>
											<div className="h-2 w-full rounded-full bg-muted overflow-hidden">
												<div
													className="h-full bg-primary rounded-full transition-all duration-300"
													style={{
														width: `${proj.taskStats?.progressPercentage || 0}%`,
													}}
												/>
											</div>
										</div>
									</div>
								))
							)}
						</CardContent>
					</Card>

					{/* Task Distribution Chart */}
					<Card>
						<CardHeader className="pb-2">
							<CardTitle className="text-base">Task Distribution</CardTitle>
							<CardDescription className="text-xs">
								Workflow stage breakdown
							</CardDescription>
						</CardHeader>
						<CardContent className="h-64 flex items-center justify-center pt-0">
							<ResponsiveContainer width="100%" height="100%">
								<BarChart data={statusDistribution}>
									<XAxis
										dataKey="name"
										stroke="#888888"
										fontSize={11}
										tickLine={false}
										axisLine={false}
									/>
									<YAxis
										stroke="#888888"
										fontSize={11}
										tickLine={false}
										axisLine={false}
									/>
									<Tooltip />
									<Bar dataKey="count" radius={[4, 4, 0, 0]}>
										{statusDistribution.map((entry) => (
											<Cell key={entry.name} fill={entry.color} />
										))}
									</Bar>
								</BarChart>
							</ResponsiveContainer>
						</CardContent>
					</Card>
				</div>
			</div>
		</AppShell>
	);
}
