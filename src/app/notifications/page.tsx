"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	ArrowLeftRight,
	Bell,
	CheckCheck,
	CheckSquare,
	CreditCard,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Notification } from "@/types";

export default function NotificationsPage() {
	const queryClient = useQueryClient();

	const { data: notifications, isLoading } = useQuery<Notification[]>({
		queryKey: ["notifications"],
		queryFn: async () => {
			const res = await fetch("/api/notifications");
			if (!res.ok) throw new Error("Failed to load notifications");
			return res.json();
		},
	});

	// Mark read mutation
	const markReadMutation = useMutation({
		mutationFn: async ({
			notificationId,
			markAll,
		}: {
			notificationId?: string;
			markAll?: boolean;
		}) => {
			const res = await fetch("/api/notifications", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ notificationId, markAll }),
			});
			if (!res.ok) throw new Error("Failed to update notification");
			return res.json();
		},
		onSuccess: () => {
			toast.success("Notifications updated");
			queryClient.invalidateQueries({ queryKey: ["notifications"] });
		},
	});

	const unreadCount = notifications?.filter((n) => !n.isRead).length || 0;

	return (
		<AppShell>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
							Notifications
						</h1>
						<p className="text-sm text-muted-foreground mt-1">
							Stay updated with task assignments, transfer requests, and
							milestone events.
						</p>
					</div>

					{unreadCount > 0 && (
						<Button
							variant="outline"
							onClick={() => markReadMutation.mutate({ markAll: true })}
							disabled={markReadMutation.isPending}
						>
							<CheckCheck className="mr-2 h-4 w-4" />
							Mark All as Read
						</Button>
					)}
				</div>

				{/* Notifications List */}
				<Card>
					<CardContent className="p-0">
						{isLoading ? (
							<div className="p-6 space-y-3">
								<Skeleton className="h-16 w-full" />
								<Skeleton className="h-16 w-full" />
							</div>
						) : notifications?.length === 0 ? (
							<div className="p-12 text-center text-sm text-muted-foreground">
								<Bell className="mx-auto h-8 w-8 text-muted-foreground/60 mb-2" />
								No notifications received yet.
							</div>
						) : (
							<div className="divide-y divide-border">
								{notifications?.map((notif) => (
									<div
										key={notif.id}
										className={`p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors ${
											notif.isRead ? "bg-card" : "bg-primary/5"
										}`}
									>
										<div className="flex items-start gap-3">
											<div className="rounded-full bg-primary/10 p-2 text-primary shrink-0 mt-0.5">
												{notif.type.includes("transfer") ? (
													<ArrowLeftRight className="h-4 w-4" />
												) : notif.type.includes("payment") ? (
													<CreditCard className="h-4 w-4" />
												) : (
													<CheckSquare className="h-4 w-4" />
												)}
											</div>

											<div className="space-y-1">
												<div className="flex items-center gap-2">
													<p className="text-sm font-semibold text-foreground">
														{notif.title}
													</p>
													{!notif.isRead && (
														<span className="h-2 w-2 rounded-full bg-primary" />
													)}
												</div>
												<p className="text-xs text-muted-foreground leading-relaxed">
													{notif.message}
												</p>
												<p className="text-[11px] text-muted-foreground/70">
													{new Date(notif.createdAt).toLocaleString()}
												</p>
											</div>
										</div>

										<div className="flex items-center gap-2 shrink-0">
											{notif.entityType === "transfer" ? (
												<Button
													asChild
													size="sm"
													variant="outline"
													className="text-xs"
												>
													<Link href="/tasks/transfers">Review</Link>
												</Button>
											) : null}

											{!notif.isRead && (
												<Button
													size="sm"
													variant="ghost"
													className="text-xs"
													onClick={() =>
														markReadMutation.mutate({
															notificationId: notif.id,
														})
													}
												>
													Dismiss
												</Button>
											)}
										</div>
									</div>
								))}
							</div>
						)}
					</CardContent>
				</Card>
			</div>
		</AppShell>
	);
}
