"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Calendar, ChevronRight, Plus, User } from "lucide-react";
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
	CardFooter,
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
import { Textarea } from "@/components/ui/textarea";
import { useCurrentUser } from "@/lib/hooks/use-current-user";
import type { Project, WorkspaceMember } from "@/types";

export default function ProjectsPage() {
	const queryClient = useQueryClient();
	const { isAdmin, isMember } = useCurrentUser();
	const [dialogOpen, setDialogOpen] = useState(false);
	const [name, setName] = useState("");
	const [description, setDescription] = useState("");
	const [managerId, setManagerId] = useState<string>("none");
	const [selectedMemberIds, _setSelectedMemberIds] = useState<string[]>([]);
	const [startDate, setStartDate] = useState("");
	const [dueDate, setDueDate] = useState("");

	// Fetch projects
	const { data: projects, isLoading } = useQuery<Project[]>({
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

	// Create project mutation
	const createMutation = useMutation({
		mutationFn: async (data: Record<string, unknown>) => {
			const res = await fetch("/api/projects", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(data),
			});
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to create project");
			}
			return res.json();
		},
		onSuccess: () => {
			toast.success("Project created successfully!");
			setDialogOpen(false);
			setName("");
			setDescription("");
			setStartDate("");
			setDueDate("");
			queryClient.invalidateQueries({ queryKey: ["projects"] });
		},
		onError: (err: Error) => {
			toast.error(err.message);
		},
	});

	const handleCreate = (e: React.FormEvent) => {
		e.preventDefault();
		if (!name.trim()) {
			toast.error("Please enter a project name.");
			return;
		}

		createMutation.mutate({
			name: name.trim(),
			description: description.trim() || null,
			managerId: managerId !== "none" ? managerId : null,
			memberIds: selectedMemberIds,
			startDate: startDate ? new Date(startDate).toISOString() : null,
			dueDate: dueDate ? new Date(dueDate).toISOString() : null,
		});
	};

	return (
		<AppShell>
			<div className="space-y-6">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
							{isMember ? "My Assigned Projects" : "Projects"}
						</h1>
						<p className="text-sm text-muted-foreground mt-1">
							{isMember
								? "Initiatives and collaborative projects assigned to you."
								: "Organize tasks into structured projects with deadlines and progress metrics."}
						</p>
					</div>

					{/* Create Project Modal - Admin Only */}
					{isAdmin && (
						<Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
							<DialogTrigger asChild>
								<Button>
									<Plus className="mr-2 h-4 w-4" />
									New Project
								</Button>
							</DialogTrigger>
							<DialogContent>
								<form onSubmit={handleCreate}>
									<DialogHeader>
										<DialogTitle>Create Project</DialogTitle>
										<DialogDescription>
											Set up a new initiative for your workspace.
										</DialogDescription>
									</DialogHeader>

									<div className="space-y-4 py-4">
										<div className="space-y-1.5">
											<label
												htmlFor="proj-name"
												className="text-xs font-semibold text-foreground"
											>
												Project Name *
											</label>
											<Input
												id="proj-name"
												placeholder="e.g. Mobile Banking App"
												value={name}
												onChange={(e) => setName(e.target.value)}
												required
											/>
										</div>

										<div className="space-y-1.5">
											<label
												htmlFor="proj-manager"
												className="text-xs font-semibold text-foreground"
											>
												Project Manager
											</label>
											<Select value={managerId} onValueChange={setManagerId}>
												<SelectTrigger id="proj-manager">
													<SelectValue placeholder="Select Manager" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="none">Unassigned</SelectItem>
													{members?.map((m) => (
														<SelectItem key={m.userId} value={m.userId}>
															{m.user?.fullName} ({m.role})
														</SelectItem>
													))}
												</SelectContent>
											</Select>
										</div>

										<div className="grid grid-cols-2 gap-3">
											<div className="space-y-1.5">
												<label
													htmlFor="proj-start"
													className="text-xs font-semibold text-foreground"
												>
													Start Date
												</label>
												<Input
													id="proj-start"
													type="date"
													value={startDate}
													onChange={(e) => setStartDate(e.target.value)}
												/>
											</div>

											<div className="space-y-1.5">
												<label
													htmlFor="proj-due"
													className="text-xs font-semibold text-foreground"
												>
													Due Date
												</label>
												<Input
													id="proj-due"
													type="date"
													value={dueDate}
													onChange={(e) => setDueDate(e.target.value)}
												/>
											</div>
										</div>

										<div className="space-y-1.5">
											<label
												htmlFor="proj-desc"
												className="text-xs font-semibold text-foreground"
											>
												Description
											</label>
											<Textarea
												id="proj-desc"
												placeholder="Scope, objectives, and deliverables..."
												value={description}
												onChange={(e) => setDescription(e.target.value)}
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
										<Button type="submit" disabled={createMutation.isPending}>
											{createMutation.isPending ? "Creating..." : "Create"}
										</Button>
									</DialogFooter>
								</form>
							</DialogContent>
						</Dialog>
					)}
				</div>

				{/* Projects Grid */}
				{isLoading ? (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
						<Skeleton className="h-48 w-full rounded-xl" />
						<Skeleton className="h-48 w-full rounded-xl" />
					</div>
				) : projects?.length === 0 ? (
					<Card className="p-12 text-center">
						<Briefcase className="mx-auto h-8 w-8 text-muted-foreground" />
						<h3 className="mt-4 text-base font-semibold text-foreground">
							No projects yet
						</h3>
						<p className="mt-1 text-sm text-muted-foreground">
							Create your first project to organize related tasks.
						</p>
					</Card>
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
						{projects?.map((proj) => (
							<Card
								key={proj.id}
								className="flex flex-col justify-between hover:border-primary/40 hover:shadow-sm transition-all"
							>
								<CardHeader className="p-5 pb-3">
									<div className="flex items-start justify-between gap-2">
										<CardTitle className="text-base font-semibold leading-tight line-clamp-1">
											{proj.name}
										</CardTitle>
										<Badge variant="outline" className="text-xs capitalize">
											{proj.status.replace("_", " ")}
										</Badge>
									</div>
									<CardDescription className="text-xs line-clamp-2 mt-1">
										{proj.description || "No description provided."}
									</CardDescription>
								</CardHeader>

								<CardContent className="p-5 pt-0 space-y-4">
									{/* Progress Bar */}
									<div className="space-y-1.5">
										<div className="flex justify-between text-xs text-muted-foreground">
											<span>Progress</span>
											<span className="font-semibold text-foreground">
												{proj.taskStats?.progressPercentage || 0}%
											</span>
										</div>
										<div className="h-2 w-full rounded-full bg-muted overflow-hidden">
											<div
												className="h-full bg-primary rounded-full transition-all"
												style={{
													width: `${proj.taskStats?.progressPercentage || 0}%`,
												}}
											/>
										</div>
										<p className="text-[11px] text-muted-foreground">
											{proj.taskStats?.completed || 0} of{" "}
											{proj.taskStats?.total || 0} tasks done
										</p>
									</div>

									<div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/60">
										<div className="flex items-center gap-1.5">
											<User className="h-3.5 w-3.5 text-muted-foreground" />
											<span>{proj.manager?.fullName || "Unassigned"}</span>
										</div>

										{proj.dueDate && (
											<div className="flex items-center gap-1.5">
												<Calendar className="h-3.5 w-3.5 text-muted-foreground" />
												<span>
													{new Date(proj.dueDate).toLocaleDateString()}
												</span>
											</div>
										)}
									</div>
								</CardContent>

								<CardFooter className="p-4 pt-0 border-t border-border/40">
									<Button
										asChild
										variant="ghost"
										size="sm"
										className="w-full text-xs"
									>
										<Link href={`/tasks?projectId=${proj.id}`}>
											View Project Tasks
											<ChevronRight className="ml-1 h-3.5 w-3.5" />
										</Link>
									</Button>
								</CardFooter>
							</Card>
						))}
					</div>
				)}
			</div>
		</AppShell>
	);
}
