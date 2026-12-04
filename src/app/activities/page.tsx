"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	Activity,
	ArrowLeftRight,
	Briefcase,
	Check,
	CheckSquare,
	Clock,
	ContactRound,
	CreditCard,
	ExternalLink,
	FileText,
	Plus,
	Search,
	Trash2,
	X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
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
import type { Client, TaskActivity } from "@/types";

const CATEGORY_LABELS: Record<string, string> = {
	general: "General Update",
	client_call: "Client Call / Meeting",
	follow_up: "Follow-up",
	documentation: "Document / PAN",
	milestone: "Milestone",
};

const formatActionLabel = (activity: TaskActivity): string => {
	const meta = activity.metadata || {};
	switch (activity.action) {
		case "custom_activity":
			return meta.title ? String(meta.title) : "Custom activity logged";
		case "created_task":
			return meta.title
				? `Created task "${String(meta.title)}"`
				: "Created a new task";
		case "updated_task":
			return meta.status
				? `Updated task status to ${String(meta.status).replace("_", " ")}`
				: "Updated task details";
		case "deleted_task":
			return "Deleted a task";
		case "transfer_requested":
			return meta.to
				? `Requested task transfer to ${String(meta.to)}`
				: "Requested a task transfer";
		case "transfer_accepted":
			return "Accepted task transfer";
		case "transfer_rejected":
			return "Rejected task transfer";
		case "transfer_cancelled":
			return "Cancelled task transfer";
		case "recorded_payment":
			return meta.amount
				? `Recorded payment of NPR ${Number(meta.amount).toLocaleString()}`
				: "Recorded a payment";
		case "reversed_payment":
			return meta.amount
				? `Reversed payment of NPR ${Number(meta.amount).toLocaleString()}`
				: "Reversed a payment";
		case "created_client":
			return meta.name
				? `Added client "${String(meta.name)}"`
				: "Added new client details";
		case "created_project":
			return meta.name
				? `Created project "${String(meta.name)}"`
				: "Created a new project";
		default:
			return activity.action.replaceAll("_", " ");
	}
};

const getEntityIcon = (entityType: string) => {
	switch (entityType) {
		case "transfer":
			return <ArrowLeftRight className="h-4 w-4 text-sky-600" />;
		case "payment":
			return <CreditCard className="h-4 w-4 text-emerald-600" />;
		case "client":
			return <ContactRound className="h-4 w-4 text-violet-600" />;
		case "project":
			return <Briefcase className="h-4 w-4 text-amber-600" />;
		case "custom":
			return <FileText className="h-4 w-4 text-indigo-600" />;
		default:
			return <CheckSquare className="h-4 w-4 text-primary" />;
	}
};

const getEntityBadgeVariant = (
	entityType: string,
): "default" | "secondary" | "outline" | "info" | "success" => {
	switch (entityType) {
		case "payment":
			return "success";
		case "transfer":
			return "info";
		default:
			return "secondary";
	}
};

function ActivitiesContent() {
	const queryClient = useQueryClient();
	const searchParams = useSearchParams();
	const urlClientId = searchParams.get("clientId") || "all";
	const [categoryFilter, setCategoryFilter] = useState("all");
	const [clientFilter, setClientFilter] = useState(urlClientId);
	const [searchQuery, setSearchQuery] = useState("");

	// Add Own Activity section state
	const [showAddForm, setShowAddForm] = useState(true);
	const [selectedFormClientId, setSelectedFormClientId] = useState<string>(
		urlClientId !== "all" ? urlClientId : "",
	);
	const [title, setTitle] = useState("");
	const [category, setCategory] = useState("");
	const [notes, setNotes] = useState("");

	// Fetch clients for filtering
	const { data: clients } = useQuery<Client[]>({
		queryKey: ["clients"],
		queryFn: async () => {
			const res = await fetch("/api/clients");
			if (!res.ok) throw new Error("Failed to load clients");
			return res.json();
		},
	});

	useEffect(() => {
		setClientFilter(urlClientId);
		if (urlClientId !== "all") {
			setSelectedFormClientId(urlClientId);
			const matched = clients?.find((c) => c.id === urlClientId);
			if (matched) setTitle(matched.name);
		}
	}, [urlClientId, clients]);

	// Fetch activities (keep all entity types loaded so summary card counts stay accurate)
	const { data: activities, isLoading } = useQuery<TaskActivity[]>({
		queryKey: ["activities", clientFilter],
		queryFn: async () => {
			const params = new URLSearchParams();
			if (clientFilter !== "all") {
				params.set("clientId", clientFilter);
			}
			const qs = params.toString();
			const res = await fetch(`/api/activities${qs ? `?${qs}` : ""}`);
			if (!res.ok) throw new Error("Failed to load activities");
			return res.json();
		},
	});

	// Create custom activity mutation (supports single item or batch for All Clients)
	const createActivityMutation = useMutation({
		mutationFn: async (items: Array<Record<string, unknown>>) => {
			const results = [];
			for (const data of items) {
				const res = await fetch("/api/activities", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(data),
				});
				if (!res.ok) {
					const err = await res.json();
					throw new Error(err.error || "Failed to add activity");
				}
				results.push(await res.json());
			}
			return results;
		},
		onSuccess: (results) => {
			toast.success(
				results.length > 1
					? `Activity added for all ${results.length} clients!`
					: "Activity added successfully!",
			);
			setSelectedFormClientId("");
			setTitle("");
			setCategory("");
			setNotes("");
			queryClient.invalidateQueries({ queryKey: ["activities"] });
			queryClient.invalidateQueries({ queryKey: ["clients"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const deleteActivityMutation = useMutation({
		mutationFn: async (activityId: string) => {
			const res = await fetch(`/api/activities?id=${activityId}`, {
				method: "DELETE",
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to delete activity");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Activity removed.");
			queryClient.invalidateQueries({ queryKey: ["activities"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const toggleCompleteMutation = useMutation({
		mutationFn: async ({
			activityId,
			isCompleted,
		}: {
			activityId: string;
			isCompleted: boolean;
		}) => {
			const res = await fetch(`/api/activities?id=${activityId}`, {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ isCompleted }),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to update activity status");
			}
			return res.json();
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["activities"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const handleAddActivity = (e: React.FormEvent) => {
		e.preventDefault();

		if (selectedFormClientId === "all") {
			if (!clients || clients.length === 0) {
				toast.error("No registered clients found.");
				return;
			}
			const items = clients.map((c) => ({
				title: c.name,
				category: category.trim() || null,
				notes: notes.trim() || null,
				clientId: c.id,
				taskId: null,
			}));
			createActivityMutation.mutate(items);
			return;
		}

		if (!title.trim()) {
			toast.error("Please select or enter a client name.");
			return;
		}

		const resolvedClientId =
			selectedFormClientId && selectedFormClientId !== "custom"
				? selectedFormClientId
				: clientFilter !== "all"
					? clientFilter
					: null;

		createActivityMutation.mutate([
			{
				title: title.trim(),
				category: category.trim() || null,
				notes: notes.trim() || null,
				clientId: resolvedClientId,
				taskId: null,
			},
		]);
	};

	const activeClient =
		clientFilter !== "all"
			? clients?.find((c) => c.id === clientFilter) || null
			: null;

	const customActivities = (activities || []).filter(
		(a) => a.action === "custom_activity",
	);

	const availableCategories = Array.from(
		new Set(
			customActivities
				.map((a) =>
					a.metadata?.category ? String(a.metadata.category).trim() : "",
				)
				.filter(Boolean),
		),
	).sort((a, b) => a.localeCompare(b));

	const filteredActivities = customActivities.filter((act) => {
		if (categoryFilter !== "all") {
				const actCat = act.metadata?.category
					? String(act.metadata.category).trim()
					: "";
				if (actCat !== categoryFilter) {
					return false;
				}
			}
			const q = searchQuery.toLowerCase().trim();
			if (!q) return true;
			const actionText = formatActionLabel(act).toLowerCase();
			const actorName = act.actor?.fullName?.toLowerCase() || "";
			const taskTitle = act.task?.title?.toLowerCase() || "";
			const clientName = act.client?.name?.toLowerCase() || "";
			const actNotes = act.metadata?.notes
				? String(act.metadata.notes).toLowerCase()
				: "";
			return (
				actionText.includes(q) ||
				actorName.includes(q) ||
				taskTitle.includes(q) ||
				clientName.includes(q) ||
				actNotes.includes(q) ||
				act.entityType.toLowerCase().includes(q)
			);
		});

	const pendingCategoryClients =
		categoryFilter !== "all"
			? (clients || []).filter((c) => {
					if (clientFilter !== "all" && c.id !== clientFilter) {
						return false;
					}
					const alreadyListed = filteredActivities.some(
						(act) => act.clientId === c.id || act.client?.id === c.id,
					);
					if (alreadyListed) return false;
					const q = searchQuery.toLowerCase().trim();
					if (!q) return true;
					return (
						c.name.toLowerCase().includes(q) ||
						(c.panNumber || "").toLowerCase().includes(q)
					);
				})
			: [];

	return (
		<AppShell>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
							<Activity className="h-7 w-7 text-primary" />
							Activities
						</h1>
						<p className="text-sm text-muted-foreground mt-1">
							Log your own updates, track client interactions, and monitor
							workspace events.
						</p>
					</div>

					<Button
						onClick={() => setShowAddForm((prev) => !prev)}
						variant={showAddForm ? "outline" : "default"}
					>
						{showAddForm ? (
							<>
								<X className="mr-2 h-4 w-4" />
								Hide Log Form
							</>
						) : (
							<>
								<Plus className="mr-2 h-4 w-4" />
								Add Activity
							</>
						)}
					</Button>
				</div>

				{/* Active Client Banner when filtered by client */}
				{activeClient && (
					<Card className="border-primary/30 bg-primary/5">
						<CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
							<div className="flex items-center gap-3">
								<div className="rounded-lg bg-primary/10 p-2 text-primary">
									<ContactRound className="h-5 w-5" />
								</div>
								<div>
									<p className="text-sm font-semibold text-foreground">
										Showing activities for {activeClient.name}
									</p>
									<p className="text-xs text-muted-foreground">
										PAN: {activeClient.panNumber} • Contact:{" "}
										{activeClient.contactNumber}
									</p>
								</div>
							</div>
							<div className="flex items-center gap-2">
								<Button asChild variant="outline" size="sm" className="text-xs">
									<Link href="/clients">View Client Details</Link>
								</Button>
								<Button
									variant="ghost"
									size="sm"
									className="text-xs"
									onClick={() => {
										setClientFilter("all");
									}}
								>
									Show All Clients
								</Button>
							</div>
						</CardContent>
					</Card>
				)}

				{/* Add Own Activity Section */}
				{showAddForm && (
					<Card className="border-primary/20 shadow-xs">
						<CardHeader className="p-5 pb-3">
							<CardTitle className="text-base font-semibold flex items-center gap-2">
								<Plus className="h-4 w-4 text-primary" />
								Add Custom Activity
							</CardTitle>
							<CardDescription className="text-xs">
								Log a call, meeting, follow-up, or custom note on your own and
								optionally link it to a client or task.
							</CardDescription>
						</CardHeader>
						<CardContent className="p-5 pt-0">
							<form onSubmit={handleAddActivity} className="space-y-4">
								<div className="grid grid-cols-1 md:grid-cols-3 gap-3">
									<div className="md:col-span-2 space-y-1.5">
										<label
											htmlFor="act-client-select"
											className="text-xs font-semibold text-foreground"
										>
											Client Name *
										</label>
										<Select
											value={selectedFormClientId}
											onValueChange={(val) => {
												setSelectedFormClientId(val);
												if (val === "all") {
													setTitle("All Clients");
												} else {
													const found = clients?.find((c) => c.id === val);
													setTitle(found?.name || "");
												}
											}}
										>
											<SelectTrigger id="act-client-select">
												<SelectValue placeholder="Select Client Name" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="all">All Clients</SelectItem>
												{clients?.map((c) => (
													<SelectItem key={c.id} value={c.id}>
														{c.name}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="act-category"
											className="text-xs font-semibold text-foreground"
										>
											Category (Optional)
										</label>
										<Input
											id="act-category"
											placeholder="e.g. Call, Meeting, Follow-up..."
											value={category}
											onChange={(e) => setCategory(e.target.value)}
										/>
									</div>
								</div>

								<div className="space-y-1.5">
									<label
										htmlFor="act-notes"
										className="text-xs font-semibold text-foreground"
									>
										Details / Notes (Optional)
									</label>
									<Textarea
										id="act-notes"
										placeholder="Add extra context, next steps, or outcomes..."
										value={notes}
										onChange={(e) => setNotes(e.target.value)}
										rows={2}
									/>
								</div>

								<div className="flex justify-end">
									<Button
										type="submit"
										disabled={createActivityMutation.isPending}
									>
										<Plus className="mr-1.5 h-4 w-4" />
										{createActivityMutation.isPending
											? "Saving..."
											: "Log Activity"}
									</Button>
								</div>
							</form>
						</CardContent>
					</Card>
				)}

				{/* Search & Filter Bar */}
				<div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
					<div className="relative w-full sm:w-80">
						<Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
						<Input
							placeholder="Search activities by actor, client, task..."
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className="pl-9 h-9 text-xs"
						/>
					</div>

					<div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
						<Select value={clientFilter} onValueChange={setClientFilter}>
							<SelectTrigger className="w-full sm:w-[200px] h-9 text-xs">
								<SelectValue placeholder="Filter by client" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Clients</SelectItem>
								{clients?.map((c) => (
									<SelectItem key={c.id} value={c.id}>
										{c.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>

						<Select value={categoryFilter} onValueChange={setCategoryFilter}>
							<SelectTrigger className="w-full sm:w-[170px] h-9 text-xs">
								<SelectValue placeholder="Category" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Categories</SelectItem>
								{availableCategories.map((cat) => (
									<SelectItem key={cat} value={cat}>
										{CATEGORY_LABELS[cat] || cat}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				</div>

				{/* Activity Feed */}
				<Card>
					<CardContent className="p-0">
						{isLoading ? (
							<div className="p-6 space-y-3">
								<Skeleton className="h-16 w-full" />
								<Skeleton className="h-16 w-full" />
								<Skeleton className="h-16 w-full" />
							</div>
						) : filteredActivities.length === 0 &&
						  pendingCategoryClients.length === 0 ? (
							<div className="p-12 text-center text-sm text-muted-foreground">
								<Activity className="mx-auto h-9 w-9 text-muted-foreground/60 mb-3" />
								<p className="font-semibold text-foreground">
									No activities found
								</p>
								<p className="text-xs mt-1">
									{searchQuery ||
									categoryFilter !== "all" ||
									clientFilter !== "all"
										? "Try adjusting your search or filter criteria."
										: "Log a custom activity above or collaborate on tasks and clients."}
								</p>
							</div>
						) : (
							<div className="divide-y divide-border">
								{filteredActivities.map((act) => {
									const actorName = act.actor?.fullName || "System";
									const initials = actorName
										.split(" ")
										.map((n) => n[0])
										.join("")
										.slice(0, 2)
										.toUpperCase();
									const categoryKey = act.metadata?.category
										? String(act.metadata.category)
										: null;
									const actNotes = act.metadata?.notes
										? String(act.metadata.notes)
										: null;

									return (
										<div
											key={act.id}
											className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/10 transition-colors"
										>
											<div className="flex items-start gap-3.5">
												<div className="rounded-full bg-muted p-2 shrink-0 mt-0.5">
													{getEntityIcon(act.entityType)}
												</div>

												<div className="space-y-1 min-w-0">
													<div className="flex flex-wrap items-center gap-2">
														<span className="text-sm font-semibold text-foreground">
															{formatActionLabel(act)}
														</span>
														{act.client ? (
															<>
																<Badge
																	variant={getEntityBadgeVariant(
																		act.entityType,
																	)}
																	className="text-[10px] px-1.5 py-0"
																>
																	{act.client.name}
																</Badge>
																{act.client.panNumber && (
																	<Badge
																		variant="outline"
																		className="font-mono text-[10px] px-1.5 py-0"
																	>
																		PAN: {act.client.panNumber}
																	</Badge>
																)}
															</>
														) : (
															<Badge
																variant={getEntityBadgeVariant(act.entityType)}
																className="capitalize text-[10px] px-1.5 py-0"
															>
																{act.entityType}
															</Badge>
														)}
														{categoryKey && (
															<Badge
																variant="outline"
																className="text-[10px] px-1.5 py-0"
															>
																{CATEGORY_LABELS[categoryKey] || categoryKey}
															</Badge>
														)}
													</div>

													{actNotes && (
														<p className="text-xs text-muted-foreground bg-muted/30 px-2.5 py-1.5 rounded border border-border/50">
															{actNotes}
														</p>
													)}

													<div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
														<div className="flex items-center gap-1.5">
															<Avatar className="h-4 w-4">
																<AvatarFallback className="text-[8px] bg-primary/10 text-primary font-semibold">
																	{initials}
																</AvatarFallback>
															</Avatar>
															<span className="font-medium text-foreground/80">
																{actorName}
															</span>
														</div>

														{act.client && (
															<>
																<span>•</span>
																<Link
																	href={`/activities?clientId=${act.client.id}`}
																	className="inline-flex items-center gap-1 text-violet-600 dark:text-violet-400 hover:underline font-medium"
																>
																	<ContactRound className="h-3 w-3" />
																	{act.client.name}
																</Link>
															</>
														)}

														{act.task && (
															<>
																<span>•</span>
																<Link
																	href={`/tasks/${act.task.id}`}
																	className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
																>
																	TASK-{act.task.referenceNum}: {act.task.title}
																	<ExternalLink className="h-3 w-3" />
																</Link>
															</>
														)}
													</div>
												</div>
											</div>

											<div className="flex items-center gap-2 text-[11px] text-muted-foreground shrink-0 self-end sm:self-center">
												<Clock className="h-3 w-3" />
												<span>{new Date(act.createdAt).toLocaleString()}</span>
												<button
													type="button"
													onClick={() =>
														toggleCompleteMutation.mutate({
															activityId: act.id,
															isCompleted: !Boolean(act.metadata?.isCompleted),
														})
													}
													disabled={toggleCompleteMutation.isPending}
													title={
														act.metadata?.isCompleted
															? "Completed (click to undo)"
															: "Mark as completed"
													}
													className={`inline-flex h-7 w-7 items-center justify-center rounded-md border transition-colors ${
														act.metadata?.isCompleted
															? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
															: "border-border text-muted-foreground hover:border-emerald-500/50 hover:text-emerald-600"
													}`}
												>
													<Check className="h-3.5 w-3.5" />
												</button>
												<Button
													variant="ghost"
													size="icon"
													className="h-7 w-7 text-muted-foreground hover:text-destructive"
													onClick={() => deleteActivityMutation.mutate(act.id)}
													disabled={deleteActivityMutation.isPending}
													title="Remove activity"
												>
													<Trash2 className="h-3.5 w-3.5" />
												</Button>
											</div>
										</div>
									);
								})}
								{pendingCategoryClients.map((client) => (
									<div
										key={`pending-${client.id}`}
										className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/20 transition-colors"
									>
										<div className="flex items-start gap-3">
											<div className="mt-0.5 rounded-full p-2 shrink-0 bg-muted text-muted-foreground">
												<ContactRound className="h-4 w-4" />
											</div>

											<div className="space-y-1">
												<div className="flex flex-wrap items-center gap-2">
													<span className="text-sm font-medium text-foreground">
														{client.name}
													</span>
													{client.panNumber && (
														<Badge
															variant="outline"
															className="font-mono text-[10px] px-1.5 py-0"
														>
															PAN: {client.panNumber}
														</Badge>
													)}
													<Badge
														variant="outline"
														className="text-[10px] px-1.5 py-0"
													>
														{CATEGORY_LABELS[categoryFilter] || categoryFilter}
													</Badge>
												</div>
												<div className="text-xs text-muted-foreground">
													Not done yet
												</div>
											</div>
										</div>

										<div className="flex items-center gap-2 text-[11px] text-muted-foreground shrink-0 self-end sm:self-center">
											<button
												type="button"
												onClick={() =>
													createActivityMutation.mutate([
														{
															title: client.name,
															category: categoryFilter,
															notes: null,
															clientId: client.id,
															taskId: null,
														},
													])
												}
												disabled={createActivityMutation.isPending}
												title="Mark as completed"
												className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:border-emerald-500/50 hover:text-emerald-600 transition-colors"
											>
												<Check className="h-3.5 w-3.5" />
											</button>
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

export default function ActivitiesPage() {
	return (
		<Suspense
			fallback={
				<AppShell>
					<div className="space-y-4">
						<Skeleton className="h-10 w-48" />
						<Skeleton className="h-40 w-full rounded-xl" />
						<Skeleton className="h-64 w-full rounded-xl" />
					</div>
				</AppShell>
			}
		>
			<ActivitiesContent />
		</Suspense>
	);
}
