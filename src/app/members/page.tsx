"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, UserPlus, Users } from "lucide-react";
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
import type { WorkspaceMember, WorkspaceRole } from "@/types";

export default function MembersPage() {
	const queryClient = useQueryClient();
	const { isMember } = useCurrentUser();
	const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
	const [inviteEmail, setInviteEmail] = useState("");
	const [inviteRole, setInviteRole] = useState<WorkspaceRole>("member");

	// Fetch members
	const { data: members, isLoading } = useQuery<WorkspaceMember[]>({
		queryKey: ["members"],
		queryFn: async () => {
			const res = await fetch("/api/workspaces/members");
			if (!res.ok) throw new Error("Failed to load members");
			return res.json();
		},
	});

	// Invite mutation
	const inviteMutation = useMutation({
		mutationFn: async (data: { email: string; role: WorkspaceRole }) => {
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
			toast.success("Invitation sent and member added!");
			setInviteDialogOpen(false);
			setInviteEmail("");
			queryClient.invalidateQueries({ queryKey: ["members"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const handleInvite = (e: React.FormEvent) => {
		e.preventDefault();
		if (!inviteEmail.trim()) {
			toast.error("Please enter a valid email address.");
			return;
		}

		inviteMutation.mutate({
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
								Invite Member
							</Button>
						</DialogTrigger>
						<DialogContent>
							<form onSubmit={handleInvite}>
								<DialogHeader>
									<DialogTitle>Invite Team Member</DialogTitle>
									<DialogDescription>
										Add a collaborator to this workspace by email.
									</DialogDescription>
								</DialogHeader>

								<div className="space-y-4 py-4">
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
											placeholder="colleague@company.com"
											value={inviteEmail}
											onChange={(e) => setInviteEmail(e.target.value)}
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
										{inviteMutation.isPending ? "Inviting..." : "Send Invite"}
									</Button>
								</DialogFooter>
							</form>
						</DialogContent>
					</Dialog>
				</div>

				{/* Members Table */}
				<Card>
					<CardHeader className="p-5 pb-3">
						<CardTitle className="text-base font-semibold flex items-center gap-2">
							<Users className="h-4 w-4 text-primary" />
							Active Members ({members?.length || 0})
						</CardTitle>
						<CardDescription className="text-xs">
							Members who can view projects, take assigned tasks, and
							participate in handovers.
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
								{members?.map((m) => (
									<div
										key={m.id}
										className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:px-6 hover:bg-muted/10 transition-colors gap-3"
									>
										<div className="flex items-center gap-3">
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
											<div>
												<p className="text-sm font-semibold text-foreground">
													{m.user?.fullName || "Member"}
												</p>
												<p className="text-xs text-muted-foreground">
													{m.user?.email} • {m.user?.jobTitle || "Collaborator"}
												</p>
											</div>
										</div>

										<div className="flex items-center gap-3">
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

											<span className="text-xs text-muted-foreground">
												Joined {new Date(m.createdAt).toLocaleDateString()}
											</span>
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
