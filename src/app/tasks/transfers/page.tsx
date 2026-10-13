"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	ArrowLeftRight,
	Check,
	CheckCircle2,
	Clock,
	History,
	X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TaskTransfer } from "@/types";

export default function TransfersPage() {
	const queryClient = useQueryClient();
	const [activeTab, setActiveTab] = useState("pending");

	// Fetch transfers
	const { data: transfers, isLoading } = useQuery<TaskTransfer[]>({
		queryKey: ["transfers"],
		queryFn: async () => {
			const res = await fetch("/api/transfers");
			if (!res.ok) throw new Error("Failed to load transfers");
			return res.json();
		},
	});

	// Transfer action mutation
	const respondMutation = useMutation({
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
					: "Task transfer declined.",
			);
			queryClient.invalidateQueries({ queryKey: ["transfers"] });
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			queryClient.invalidateQueries({ queryKey: ["dashboard-metrics"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const pendingTransfers =
		transfers?.filter((t) => t.status === "pending") || [];
	const resolvedTransfers =
		transfers?.filter((t) => t.status !== "pending") || [];

	return (
		<AppShell>
			<div className="space-y-6">
				{/* Header */}
				<div>
					<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
						Task Handover & Transfers
					</h1>
					<p className="text-sm text-muted-foreground mt-1">
						Auditable transfer system ensuring unambiguous task accountability
						and history.
					</p>
				</div>

				<Tabs value={activeTab} onValueChange={setActiveTab}>
					<TabsList>
						<TabsTrigger value="pending" className="gap-2">
							<Clock className="h-4 w-4" />
							Pending Requests ({pendingTransfers.length})
						</TabsTrigger>
						<TabsTrigger value="history" className="gap-2">
							<History className="h-4 w-4" />
							Transfer Audit History ({resolvedTransfers.length})
						</TabsTrigger>
					</TabsList>

					{/* Pending Tab */}
					<TabsContent value="pending" className="space-y-4 mt-6">
						{isLoading ? (
							<div className="space-y-3">
								<Skeleton className="h-24 w-full" />
								<Skeleton className="h-24 w-full" />
							</div>
						) : pendingTransfers.length === 0 ? (
							<Card className="p-12 text-center">
								<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
									<CheckCircle2 className="h-6 w-6 text-muted-foreground" />
								</div>
								<h3 className="mt-4 text-base font-semibold text-foreground">
									No pending transfers
								</h3>
								<p className="mt-1 text-sm text-muted-foreground">
									All task assignments are currently active and up to date.
								</p>
							</Card>
						) : (
							pendingTransfers.map((tr) => (
								<Card key={tr.id} className="border-border shadow-xs">
									<CardHeader className="p-5 pb-3">
										<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
											<div className="space-y-1">
												<div className="flex items-center gap-2">
													<Badge
														variant="outline"
														className="text-[10px] font-mono"
													>
														TASK-{tr.task?.referenceNum || "REF"}
													</Badge>
													<Link
														href={`/tasks/${tr.taskId}`}
														className="text-base font-semibold text-foreground hover:text-primary transition-colors"
													>
														{tr.task?.title || "Task"}
													</Link>
												</div>
												<p className="text-xs text-muted-foreground">
													Requested:{" "}
													{new Date(tr.createdAt).toLocaleString(undefined, {
														dateStyle: "medium",
														timeStyle: "short",
													})}
												</p>
											</div>

											<Badge variant="warning" className="w-fit text-xs">
												Pending Handover
											</Badge>
										</div>
									</CardHeader>
									<CardContent className="p-5 pt-0 space-y-4">
										{/* Handover flow representation */}
										<div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3 text-xs">
											<div className="flex items-center gap-2">
												<Avatar className="h-6 w-6">
													<AvatarFallback className="text-[10px]">
														{tr.fromUser?.fullName
															?.split(" ")
															.map((n) => n[0])
															.join("")}
													</AvatarFallback>
												</Avatar>
												<div>
													<span className="text-muted-foreground block text-[10px]">
														Current Assignee
													</span>
													<span className="font-semibold text-foreground">
														{tr.fromUser?.fullName}
													</span>
												</div>
											</div>

											<ArrowLeftRight className="h-4 w-4 text-primary shrink-0" />

											<div className="flex items-center gap-2">
												<Avatar className="h-6 w-6">
													<AvatarFallback className="text-[10px]">
														{tr.toUser?.fullName
															?.split(" ")
															.map((n) => n[0])
															.join("")}
													</AvatarFallback>
												</Avatar>
												<div>
													<span className="text-muted-foreground block text-[10px]">
														Proposed Assignee
													</span>
													<span className="font-semibold text-foreground">
														{tr.toUser?.fullName}
													</span>
												</div>
											</div>
										</div>

										{tr.reason && (
											<div className="text-xs text-foreground bg-accent/30 rounded-lg p-3">
												<span className="font-semibold text-muted-foreground block mb-0.5">
													Reason:
												</span>
												"{tr.reason}"
											</div>
										)}

										{/* Action buttons */}
										<div className="flex items-center justify-end gap-2 pt-2 border-t border-border/50">
											<Button
												size="sm"
												variant="outline"
												className="text-xs text-destructive hover:bg-destructive/10"
												onClick={() =>
													respondMutation.mutate({
														id: tr.id,
														action: "reject",
													})
												}
												disabled={respondMutation.isPending}
											>
												<X className="mr-1 h-3.5 w-3.5" />
												Decline Handover
											</Button>
											<Button
												size="sm"
												className="text-xs"
												onClick={() =>
													respondMutation.mutate({
														id: tr.id,
														action: "accept",
													})
												}
												disabled={respondMutation.isPending}
											>
												<Check className="mr-1 h-3.5 w-3.5" />
												Accept Handover
											</Button>
										</div>
									</CardContent>
								</Card>
							))
						)}
					</TabsContent>

					{/* History Tab */}
					<TabsContent value="history" className="space-y-3 mt-6">
						{resolvedTransfers.length === 0 ? (
							<Card className="p-8 text-center text-sm text-muted-foreground">
								No prior transfer records found.
							</Card>
						) : (
							resolvedTransfers.map((tr) => (
								<div
									key={tr.id}
									className="flex flex-col sm:flex-row sm:items-center justify-between rounded-lg border border-border p-4 gap-3 bg-card"
								>
									<div className="space-y-1">
										<p className="text-sm font-semibold text-foreground">
											{tr.task?.title || "Task"}
										</p>
										<p className="text-xs text-muted-foreground">
											Handed over from{" "}
											<span className="font-medium text-foreground">
												{tr.fromUser?.fullName}
											</span>{" "}
											to{" "}
											<span className="font-medium text-foreground">
												{tr.toUser?.fullName}
											</span>{" "}
											• {new Date(tr.createdAt).toLocaleDateString()}
										</p>
									</div>

									<Badge
										variant={
											tr.status === "accepted"
												? "success"
												: tr.status === "rejected"
													? "destructive"
													: "secondary"
										}
										className="capitalize text-xs font-medium"
									>
										{tr.status}
									</Badge>
								</div>
							))
						)}
					</TabsContent>
				</Tabs>
			</div>
		</AppShell>
	);
}
