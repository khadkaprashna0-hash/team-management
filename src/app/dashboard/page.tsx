"use client";

import { useQuery } from "@tanstack/react-query";
import {
	AlertTriangle,
	ArrowLeftRight,
	ArrowUpRight,
	CheckCircle2,
	Clock,
	CreditCard,
	ListFilter,
	Plus,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { TeamMemberDashboard } from "@/components/dashboard/team-member-dashboard";
import { AppShell } from "@/components/layout/app-shell";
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
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/calculations";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import type {
	DashboardMetrics,
	PaymentObligationWithSummary,
	TaskTransfer,
} from "@/types";

export default function DashboardPage() {
	const currentUser = useCurrentUser();
	const { isMember } = currentUser;
	const [breakdownModal, setBreakdownModal] = useState<
		"total" | "received" | "remaining" | null
	>(null);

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

	// Fetch transfers
	const { data: transfers } = useQuery<TaskTransfer[]>({
		queryKey: ["transfers"],
		queryFn: async () => {
			const res = await fetch("/api/transfers");
			if (!res.ok) throw new Error("Failed to load transfers");
			return res.json();
		},
	});

	// Fetch payment obligations for Total Amount breakdown modal
	const { data: obligations, isLoading: obligationsLoading } = useQuery<
		PaymentObligationWithSummary[]
	>({
		queryKey: ["payment-obligations"],
		queryFn: async () => {
			const res = await fetch("/api/payments/obligations");
			if (!res.ok) throw new Error("Failed to load payment obligations");
			return res.json();
		},
		enabled: !isMember,
	});

	const pendingIncomingTransfers =
		transfers?.filter((t) => t.status === "pending") || [];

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
							<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
								<button
									type="button"
									onClick={() => setBreakdownModal("total")}
									className="rounded-lg border border-border bg-card p-3.5 text-left transition-all hover:border-primary/50 hover:shadow-xs cursor-pointer group"
								>
									<div className="flex items-center justify-between">
										<p className="text-xs text-muted-foreground group-hover:text-primary transition-colors">
											Total Amount
										</p>
										<ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
									</div>
									<p className="text-lg font-bold text-foreground mt-0.5">
										{formatCurrency(
											metrics.financialSummary.totalAgreed,
											metrics.financialSummary.currency,
										)}
									</p>
								</button>
								<button
									type="button"
									onClick={() => setBreakdownModal("received")}
									className="rounded-lg border border-border bg-card p-3.5 text-left transition-all hover:border-emerald-500/50 hover:shadow-xs cursor-pointer group"
								>
									<div className="flex items-center justify-between">
										<p className="text-xs text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
											Received Amount
										</p>
										<ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors" />
									</div>
									<p className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
										{formatCurrency(
											metrics.financialSummary.totalPaid,
											metrics.financialSummary.currency,
										)}
									</p>
								</button>
								<button
									type="button"
									onClick={() => setBreakdownModal("remaining")}
									className="rounded-lg border border-border bg-card p-3.5 text-left transition-all hover:border-sky-500/50 hover:shadow-xs cursor-pointer group"
								>
									<div className="flex items-center justify-between">
										<p className="text-xs text-muted-foreground group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
											Remaining Amount
										</p>
										<ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors" />
									</div>
									<p className="text-lg font-bold text-sky-600 dark:text-sky-400 mt-0.5">
										{formatCurrency(
											metrics.financialSummary.outstanding,
											metrics.financialSummary.currency,
										)}
									</p>
								</button>
							</div>
						</CardContent>
					</Card>
				)}

				{/* Financial Breakdown Modal (Total / Received / Remaining) */}
				<Dialog
					open={breakdownModal !== null}
					onOpenChange={(open) => {
						if (!open) setBreakdownModal(null);
					}}
				>
					<DialogContent className="max-w-2xl">
						<DialogHeader>
							<DialogTitle className="flex items-center gap-2">
								<CreditCard className="h-5 w-5 text-primary" />
								{breakdownModal === "received"
									? "Received Amount Breakdown"
									: breakdownModal === "remaining"
										? "Remaining Amount Breakdown"
										: "Total Amount Breakdown"}
							</DialogTitle>
							<DialogDescription>
								{breakdownModal === "received"
									? "Client names and received payments across all obligations."
									: breakdownModal === "remaining"
										? "Client names and remaining balances across all obligations."
										: "Client names, projects, and fixed agreed amounts across all obligations."}
							</DialogDescription>
						</DialogHeader>

						<div className="max-h-[60vh] overflow-y-auto py-2">
							{obligationsLoading ? (
								<div className="space-y-2">
									<Skeleton className="h-10 w-full" />
									<Skeleton className="h-10 w-full" />
								</div>
							) : !obligations || obligations.length === 0 ? (
								<div className="py-8 text-center text-sm text-muted-foreground">
									No payment obligations recorded yet.
								</div>
							) : (
								<div className="rounded-lg border border-border overflow-hidden">
									<table className="w-full text-left border-collapse text-xs">
										<thead>
											<tr className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
												<th className="py-2.5 px-4">Client Name</th>
												<th className="py-2.5 px-4">Project</th>
												<th className="py-2.5 px-4 text-right">
													{breakdownModal === "received"
														? "Received Amount"
														: breakdownModal === "remaining"
															? "Remaining Balance"
															: "Fixed Amount"}
												</th>
											</tr>
										</thead>
										<tbody className="divide-y divide-border">
											{obligations.map((ob) => {
												const rowAmount =
													breakdownModal === "received"
														? ob.totalPaid
														: breakdownModal === "remaining"
															? ob.outstandingBalance
															: ob.agreedAmount;
												const amountColor =
													breakdownModal === "received"
														? "text-emerald-600 dark:text-emerald-400"
														: breakdownModal === "remaining"
															? "text-sky-600 dark:text-sky-400"
															: "text-foreground";
												return (
													<tr key={ob.id} className="hover:bg-muted/10">
														<td className="py-3 px-4 font-semibold text-foreground">
															{ob.payerName}
														</td>
														<td className="py-3 px-4 text-muted-foreground">
															{ob.projectName || "Client Retainer"}
														</td>
														<td
															className={`py-3 px-4 text-right font-bold ${amountColor}`}
														>
															{formatCurrency(rowAmount, ob.currency)}
														</td>
													</tr>
												);
											})}
										</tbody>
										<tfoot>
											<tr className="border-t border-border bg-muted/30 font-bold">
												<td colSpan={2} className="py-2.5 px-4 text-foreground">
													{breakdownModal === "received"
														? "Total Received Amount"
														: breakdownModal === "remaining"
															? "Total Remaining Amount"
															: "Total Fixed Amount"}
												</td>
												<td
													className={`py-2.5 px-4 text-right ${
														breakdownModal === "received"
															? "text-emerald-600 dark:text-emerald-400"
															: breakdownModal === "remaining"
																? "text-sky-600 dark:text-sky-400"
																: "text-primary"
													}`}
												>
													{metrics?.financialSummary
														? formatCurrency(
																breakdownModal === "received"
																	? metrics.financialSummary.totalPaid
																	: breakdownModal === "remaining"
																		? metrics.financialSummary.outstanding
																		: metrics.financialSummary.totalAgreed,
																metrics.financialSummary.currency,
															)
														: "NPR 0.00"}
												</td>
											</tr>
										</tfoot>
									</table>
								</div>
							)}
						</div>

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setBreakdownModal(null)}
							>
								Close
							</Button>
							<Button asChild>
								<Link href="/payments">Go to Payments Ledger</Link>
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>
		</AppShell>
	);
}
