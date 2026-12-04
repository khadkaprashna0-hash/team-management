"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	Activity,
	AlertTriangle,
	CheckCircle2,
	Clock,
	Edit3,
	LogIn,
	LogOut,
	Trash2,
	UserPlus,
	Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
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
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import type {
	Task,
	TaskActivity,
	WorkspaceMember,
	WorkspaceRole,
} from "@/types";

const ONLINE_THRESHOLD_MS = 2 * 60 * 1000;

const isMemberOnline = (m: WorkspaceMember): boolean => {
	if (!m.user?.isOnline || !m.user?.lastActiveAt) return false;
	return (
		Date.now() - new Date(m.user.lastActiveAt).getTime() <= ONLINE_THRESHOLD_MS
	);
};

const formatDateTime = (iso?: string | null): string => {
	if (!iso) return "Never";
	return new Date(iso).toLocaleString();
};

export default function MembersPage() {
	const queryClient = useQueryClient();
	const { isMember, user: currentUser } = useCurrentUser();
	const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
	const [inviteName, setInviteName] = useState("");
	const [inviteEmail, setInviteEmail] = useState("");
	const [inviteEmailEdited, setInviteEmailEdited] = useState(false);
	const [inviteRole, setInviteRole] = useState<WorkspaceRole>("member");

	const buildDefaultEmail = (fullName: string): string => {
		const first =
			fullName
				.trim()
				.split(/\s+/)[0]
				?.toLowerCase()
				.replace(/[^a-z0-9._-]/g, "") || "";
		return first ? `${first}@taxcare.com.np` : "";
	};

	// Edit member details states
	const [editDialogOpen, setEditDialogOpen] = useState(false);
	const [editingMember, setEditingMember] = useState<WorkspaceMember | null>(
		null,
	);
	const [editFullName, setEditFullName] = useState("");
	const [editEmail, setEditEmail] = useState("");
	const [editJobTitle, setEditJobTitle] = useState("");
	const [editPhone, setEditPhone] = useState("");
	const [editRole, setEditRole] = useState<WorkspaceRole>("member");

	// Member activity & tasks modal state
	const [activityMember, setActivityMember] = useState<WorkspaceMember | null>(
		null,
	);
	const [deletingMember, setDeletingMember] = useState<WorkspaceMember | null>(
		null,
	);

	// Fetch members (auto-refresh every 30s for live online status)
	const { data: members, isLoading } = useQuery<WorkspaceMember[]>({
		queryKey: ["members"],
		queryFn: async () => {
			const res = await fetch("/api/workspaces/members");
			if (!res.ok) throw new Error("Failed to load members");
			return res.json();
		},
		refetchInterval: 30_000,
	});

	const { data: tasks } = useQuery<Task[]>({
		queryKey: ["tasks"],
		queryFn: async () => {
			const res = await fetch("/api/tasks");
			if (!res.ok) return [];
			return res.json();
		},
		refetchInterval: 30_000,
	});

	const { data: activities } = useQuery<TaskActivity[]>({
		queryKey: ["activities"],
		queryFn: async () => {
			const res = await fetch("/api/activities");
			if (!res.ok) return [];
			return res.json();
		},
		refetchInterval: 30_000,
	});

	// Invite mutation
	const inviteMutation = useMutation({
		mutationFn: async (data: {
			fullName?: string;
			email: string;
			role: WorkspaceRole;
		}) => {
			const res = await fetch("/api/workspaces/members", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to invite member");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Team member added successfully!");
			setInviteDialogOpen(false);
			setInviteName("");
			setInviteEmail("");
			setInviteEmailEdited(false);
			queryClient.invalidateQueries({ queryKey: ["members"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const updateMemberMutation = useMutation({
		mutationFn: async (data: {
			targetUserId: string;
			fullName: string;
			email: string;
			jobTitle: string | null;
			phoneNumber: string | null;
			role: WorkspaceRole;
		}) => {
			const res = await fetch("/api/workspaces/members", {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to update member details");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Team member details updated!");
			setEditDialogOpen(false);
			setEditingMember(null);
			queryClient.invalidateQueries({ queryKey: ["members"] });
			queryClient.invalidateQueries({ queryKey: ["current-user"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const deleteMemberMutation = useMutation({
		mutationFn: async (targetUserId: string) => {
			const res = await fetch(
				`/api/workspaces/members?targetUserId=${encodeURIComponent(targetUserId)}`,
				{ method: "DELETE" },
			);
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to remove member");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Team member removed from workspace.");
			setDeletingMember(null);
			queryClient.invalidateQueries({ queryKey: ["members"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const openEditMember = (m: WorkspaceMember) => {
		setEditingMember(m);
		setEditFullName(m.user?.fullName || "");
		setEditEmail(m.user?.email || "");
		setEditJobTitle(m.user?.jobTitle || "");
		setEditPhone(m.user?.phoneNumber || "");
		setEditRole(m.role);
		setEditDialogOpen(true);
	};

	const handleUpdateMember = (e: React.FormEvent) => {
		e.preventDefault();
		if (!editingMember || !editFullName.trim() || !editEmail.trim()) {
			toast.error("Name and email are required.");
			return;
		}
		updateMemberMutation.mutate({
			targetUserId: editingMember.userId,
			fullName: editFullName.trim(),
			email: editEmail.trim(),
			jobTitle: editJobTitle.trim() || null,
			phoneNumber: editPhone.trim() || null,
			role: editRole,
		});
	};

	const handleInvite = (e: React.FormEvent) => {
		e.preventDefault();
		if (!inviteEmail.trim()) {
			toast.error("Please enter a valid email address.");
			return;
		}

		inviteMutation.mutate({
			fullName: inviteName.trim() || undefined,
			email: inviteEmail.trim(),
			role: inviteRole,
		});
	};

	if (isMember) {
		return (
			<AppShell>
				<Card className="border-destructive/30 bg-destructive/5 p-12 text-center max-w-xl mx-auto my-12">
					<AlertTriangle className="mx-auto h-10 w-10 text-destructive" />
					<h3 className="mt-4 text-xl font-bold text-foreground">
						Access Restricted
					</h3>
					<p className="text-sm text-muted-foreground mt-2">
						Team member roster management and invitation controls are restricted
						to Workspace Administrators.
					</p>
					<Button asChild className="mt-6">
						<Link href="/dashboard">Return to Dashboard</Link>
					</Button>
				</Card>
			</AppShell>
		);
	}

	return (
		<AppShell>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
							Workspace Team Members
						</h1>
						<p className="text-sm text-muted-foreground mt-1">
							Manage member roles, permissions, and collaboration privileges in
							TeamFlow Studio.
						</p>
					</div>

					{/* Invite Member Dialog */}
					<Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
						<DialogTrigger asChild>
							<Button>
								<UserPlus className="mr-2 h-4 w-4" />
								Add Team Member
							</Button>
						</DialogTrigger>
						<DialogContent>
							<form onSubmit={handleInvite}>
								<DialogHeader>
									<DialogTitle>Add Team Member</DialogTitle>
									<DialogDescription>
										Add a new team member to this workspace.
									</DialogDescription>
								</DialogHeader>

								<div className="space-y-4 py-4">
									<div className="space-y-1.5">
										<label
											htmlFor="inv-name"
											className="text-xs font-semibold text-foreground"
										>
											Team Member Name *
										</label>
										<Input
											id="inv-name"
											placeholder="e.g. Aarav Sharma"
											value={inviteName}
											onChange={(e) => {
												const nextName = e.target.value;
												setInviteName(nextName);
												if (!inviteEmailEdited) {
													setInviteEmail(buildDefaultEmail(nextName));
												}
											}}
											required
										/>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="inv-email"
											className="text-xs font-semibold text-foreground"
										>
											Email Address *
										</label>
										<Input
											id="inv-email"
											type="email"
											placeholder="e.g. aarav@taxcare.com.np"
											value={inviteEmail}
											onChange={(e) => {
												const val = e.target.value;
												setInviteEmail(val);
												setInviteEmailEdited(val.trim().length > 0);
											}}
											required
										/>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="inv-role"
											className="text-xs font-semibold text-foreground"
										>
											Workspace Role *
										</label>
										<Select
											value={inviteRole}
											onValueChange={(val) =>
												setInviteRole(val as WorkspaceRole)
											}
										>
											<SelectTrigger id="inv-role">
												<SelectValue placeholder="Select Role" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="member">
													Member (Tasks & Comments)
												</SelectItem>
												<SelectItem value="admin">
													Admin (Tasks, Projects, Financials)
												</SelectItem>
											</SelectContent>
										</Select>
									</div>
								</div>

								<DialogFooter>
									<Button
										type="button"
										variant="outline"
										onClick={() => setInviteDialogOpen(false)}
									>
										Cancel
									</Button>
									<Button type="submit" disabled={inviteMutation.isPending}>
										{inviteMutation.isPending ? "Adding..." : "Add Team Member"}
									</Button>
								</DialogFooter>
							</form>
						</DialogContent>
					</Dialog>
				</div>

				{/* Members Table */}
				<Card>
					<CardHeader className="p-5 pb-3">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<CardTitle className="text-base font-semibold flex items-center gap-2">
								<Users className="h-4 w-4 text-primary" />
								Active Members ({members?.length || 0})
							</CardTitle>
							<Badge
								variant="outline"
								className="text-xs border-emerald-500/40 text-emerald-700 dark:text-emerald-400 bg-emerald-500/5"
							>
								<span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
								{(members || []).filter(isMemberOnline).length} Online Now
							</Badge>
						</div>
						<CardDescription className="text-xs">
							Monitor live online status, login/logout timestamps, and completed
							tasks per team member.
						</CardDescription>
					</CardHeader>
					<CardContent className="p-0">
						{isLoading ? (
							<div className="p-5 space-y-3">
								<Skeleton className="h-12 w-full" />
								<Skeleton className="h-12 w-full" />
							</div>
						) : (
							<div className="divide-y divide-border">
								{members?.map((m) => {
									const online = isMemberOnline(m);
									const memberTasks = (tasks || []).filter(
										(t) => t.assigneeId === m.userId,
									);
									const completedTasks = memberTasks.filter(
										(t) => t.status === "done",
									);
									const memberActivities = (activities || []).filter(
										(a) => a.actorId === m.userId,
									);

									return (
										<div
											key={m.id}
											className="flex flex-col lg:flex-row lg:items-center justify-between p-4 sm:px-6 hover:bg-muted/10 transition-colors gap-3"
										>
											<div className="flex items-start sm:items-center gap-3">
												<div className="relative">
													<Avatar className="h-9 w-9">
														<AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
															{m.user?.fullName
																? m.user.fullName
																		.split(" ")
																		.map((n) => n[0])
																		.join("")
																: "U"}
														</AvatarFallback>
													</Avatar>
													<span
														title={online ? "Online now" : "Offline"}
														className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background ${
															online
																? "bg-emerald-500"
																: "bg-muted-foreground/40"
														}`}
													/>
												</div>
												<div className="space-y-0.5">
													<div className="flex flex-wrap items-center gap-2">
														<p className="text-sm font-semibold text-foreground">
															{m.user?.fullName || "Member"}
														</p>
														<Badge
															variant={online ? "success" : "secondary"}
															className="text-[10px] px-1.5 py-0"
														>
															{online ? "Online" : "Offline"}
														</Badge>
													</div>
													<p className="text-xs text-muted-foreground">
														{m.user?.email} •{" "}
														{m.user?.jobTitle || "Collaborator"}
													</p>
													<div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground pt-0.5">
														<span className="inline-flex items-center gap-1">
															<LogIn className="h-3 w-3 text-emerald-600" />
															In: {formatDateTime(m.user?.lastLoginAt)}
														</span>
														<span className="inline-flex items-center gap-1">
															<LogOut className="h-3 w-3 text-amber-600" />
															Out: {formatDateTime(m.user?.lastLogoutAt)}
														</span>
													</div>
												</div>
											</div>

											<div className="flex flex-wrap items-center gap-2.5 self-end lg:self-center">
												<Button
													type="button"
													variant="outline"
													size="sm"
													className="h-7 text-xs gap-1.5"
													onClick={() => setActivityMember(m)}
												>
													<CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
													{completedTasks.length} Done
													<span className="text-muted-foreground">
														({memberActivities.length} logs)
													</span>
												</Button>

												<Badge
													variant={
														m.role === "owner"
															? "default"
															: m.role === "admin"
																? "info"
																: "secondary"
													}
													className="capitalize text-xs font-semibold"
												>
													{m.role}
												</Badge>

												{m.userId !== "usr-admin" &&
												m.user?.email?.toLowerCase() !==
													"master@taxcare.com.np" ? (
													<Button
														variant="ghost"
														size="icon"
														className="h-8 w-8 text-muted-foreground hover:text-primary"
														onClick={() => openEditMember(m)}
														title="Edit member details"
													>
														<Edit3 className="h-4 w-4" />
													</Button>
												) : (
													<Badge
														variant="outline"
														className="text-[10px] text-muted-foreground"
													>
														Protected
													</Badge>
												)}

												{m.role !== "owner" && m.userId !== currentUser?.id && (
													<Button
														variant="ghost"
														size="icon"
														className="h-8 w-8 text-muted-foreground hover:text-destructive"
														onClick={() => setDeletingMember(m)}
														title="Remove member"
													>
														<Trash2 className="h-4 w-4" />
													</Button>
												)}
											</div>
										</div>
									);
								})}
							</div>
						)}
					</CardContent>
				</Card>

				{/* Edit Member Details Modal */}
				<Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
					<DialogContent className="max-w-md">
						<form onSubmit={handleUpdateMember}>
							<DialogHeader>
								<DialogTitle className="flex items-center gap-2">
									<Edit3 className="h-5 w-5 text-primary" />
									Edit Team Member Details
								</DialogTitle>
								<DialogDescription>
									Update member profile information, job title, phone, or role.
								</DialogDescription>
							</DialogHeader>

							<div className="space-y-4 py-4">
								<div className="space-y-1.5">
									<label
										htmlFor="edit-member-name"
										className="text-xs font-semibold text-foreground"
									>
										Full Name *
									</label>
									<Input
										id="edit-member-name"
										value={editFullName}
										onChange={(e) => setEditFullName(e.target.value)}
										required
									/>
								</div>

								<div className="space-y-1.5">
									<label
										htmlFor="edit-member-email"
										className="text-xs font-semibold text-foreground"
									>
										Email Address *
									</label>
									<Input
										id="edit-member-email"
										type="email"
										value={editEmail}
										onChange={(e) => setEditEmail(e.target.value)}
										required
									/>
								</div>

								<div className="grid grid-cols-2 gap-3">
									<div className="space-y-1.5">
										<label
											htmlFor="edit-member-title"
											className="text-xs font-semibold text-foreground"
										>
											Job Title
										</label>
										<Input
											id="edit-member-title"
											placeholder="e.g. Tax Associate"
											value={editJobTitle}
											onChange={(e) => setEditJobTitle(e.target.value)}
										/>
									</div>

									<div className="space-y-1.5">
										<label
											htmlFor="edit-member-phone"
											className="text-xs font-semibold text-foreground"
										>
											Phone Number
										</label>
										<Input
											id="edit-member-phone"
											placeholder="e.g. +977-98..."
											value={editPhone}
											onChange={(e) => setEditPhone(e.target.value)}
										/>
									</div>
								</div>

								<div className="space-y-1.5">
									<label
										htmlFor="edit-member-role"
										className="text-xs font-semibold text-foreground"
									>
										Workspace Role
									</label>
									<Select
										value={editRole}
										onValueChange={(val) => setEditRole(val as WorkspaceRole)}
									>
										<SelectTrigger id="edit-member-role">
											<SelectValue placeholder="Select role" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="admin">Admin</SelectItem>
											<SelectItem value="member">Member</SelectItem>
										</SelectContent>
									</Select>
								</div>
							</div>

							<DialogFooter>
								<Button
									type="button"
									variant="outline"
									onClick={() => setEditDialogOpen(false)}
								>
									Cancel
								</Button>
								<Button type="submit" disabled={updateMemberMutation.isPending}>
									{updateMemberMutation.isPending
										? "Saving..."
										: "Save Changes"}
								</Button>
							</DialogFooter>
						</form>
					</DialogContent>
				</Dialog>

				{/* Member Tasks & Activity Modal */}
				<Dialog
					open={activityMember !== null}
					onOpenChange={(open) => {
						if (!open) setActivityMember(null);
					}}
				>
					<DialogContent className="max-w-2xl">
						<DialogHeader>
							<DialogTitle className="flex items-center gap-2">
								<Activity className="h-5 w-5 text-primary" />
								{activityMember?.user?.fullName || "Member"} — Activity & Tasks
							</DialogTitle>
							<DialogDescription>
								Session timestamps, completed tasks, and recent actions.
							</DialogDescription>
						</DialogHeader>

						{activityMember &&
							(() => {
								const online = isMemberOnline(activityMember);
								const memberTasks = (tasks || []).filter(
									(t) => t.assigneeId === activityMember.userId,
								);
								const memberActs = (activities || []).filter(
									(a) => a.actorId === activityMember.userId,
								);

								return (
									<div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
										<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
											<div className="rounded-lg border border-border p-3 bg-muted/20">
												<p className="text-[11px] text-muted-foreground">
													Status
												</p>
												<p className="text-sm font-semibold mt-0.5 flex items-center gap-1.5">
													<span
														className={`h-2 w-2 rounded-full ${
															online ? "bg-emerald-500" : "bg-muted-foreground"
														}`}
													/>
													{online ? "Online Now" : "Offline"}
												</p>
											</div>
											<div className="rounded-lg border border-border p-3 bg-muted/20">
												<p className="text-[11px] text-muted-foreground">
													Last Login
												</p>
												<p className="text-xs font-medium mt-0.5">
													{formatDateTime(activityMember.user?.lastLoginAt)}
												</p>
											</div>
											<div className="rounded-lg border border-border p-3 bg-muted/20">
												<p className="text-[11px] text-muted-foreground">
													Last Logout
												</p>
												<p className="text-xs font-medium mt-0.5">
													{formatDateTime(activityMember.user?.lastLogoutAt)}
												</p>
											</div>
										</div>

										<div className="space-y-2">
											<h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
												Assigned & Completed Tasks ({memberTasks.length})
											</h4>
											{memberTasks.length === 0 ? (
												<p className="text-xs text-muted-foreground py-2">
													No tasks assigned to this member yet.
												</p>
											) : (
												<div className="divide-y divide-border rounded-lg border border-border">
													{memberTasks.map((t) => (
														<div
															key={t.id}
															className="p-2.5 flex items-center justify-between gap-2 text-xs"
														>
															<Link
																href={`/tasks/${t.id}`}
																className="font-medium text-foreground hover:text-primary hover:underline truncate"
															>
																TASK-{t.referenceNum}: {t.title}
															</Link>
															<Badge
																variant={
																	t.status === "done" ? "success" : "secondary"
																}
																className="capitalize text-[10px] shrink-0"
															>
																{t.status.replace("_", " ")}
															</Badge>
														</div>
													))}
												</div>
											)}
										</div>

										<div className="space-y-2">
											<h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
												Recent Actions ({memberActs.length})
											</h4>
											{memberActs.length === 0 ? (
												<p className="text-xs text-muted-foreground py-2">
													No recorded actions yet.
												</p>
											) : (
												<div className="divide-y divide-border rounded-lg border border-border">
													{memberActs.slice(0, 15).map((a) => (
														<div
															key={a.id}
															className="p-2.5 flex items-center justify-between gap-2 text-xs"
														>
															<span className="text-foreground truncate">
																{String(
																	a.metadata?.title ||
																		a.action.replace(/_/g, " "),
																)}
															</span>
															<span className="text-[11px] text-muted-foreground inline-flex items-center gap-1 shrink-0">
																<Clock className="h-3 w-3" />
																{new Date(a.createdAt).toLocaleString()}
															</span>
														</div>
													))}
												</div>
											)}
										</div>
									</div>
								);
							})()}
					</DialogContent>
				</Dialog>

				{/* Delete Member Confirmation Modal */}
				<Dialog
					open={deletingMember !== null}
					onOpenChange={(open) => {
						if (!open) setDeletingMember(null);
					}}
				>
					<DialogContent className="max-w-md">
						<DialogHeader>
							<DialogTitle className="flex items-center gap-2 text-destructive">
								<Trash2 className="h-5 w-5" />
								Remove Team Member
							</DialogTitle>
							<DialogDescription>
								Are you sure you want to remove{" "}
								<span className="font-semibold text-foreground">
									{deletingMember?.user?.fullName ||
										deletingMember?.user?.email}
								</span>{" "}
								from this workspace? They will lose access to workspace tasks
								and clients.
							</DialogDescription>
						</DialogHeader>
						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setDeletingMember(null)}
							>
								Cancel
							</Button>
							<Button
								type="button"
								variant="destructive"
								disabled={deleteMemberMutation.isPending}
								onClick={() => {
									if (deletingMember) {
										deleteMemberMutation.mutate(deletingMember.userId);
									}
								}}
							>
								{deleteMemberMutation.isPending
									? "Removing..."
									: "Remove Member"}
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>
		</AppShell>
	);
}
