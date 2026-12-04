"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
	AlertTriangle,
	CheckCircle2,
	Download,
	KeyRound,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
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

export function DatabaseBackupResetSection() {
	const queryClient = useQueryClient();
	const [resetDialogOpen, setResetDialogOpen] = useState(false);
	const [backupDownloaded, setBackupDownloaded] = useState(false);
	const [backingUp, setBackingUp] = useState(false);
	const [adminPassword, setAdminPassword] = useState("");
	const [resetting, setResetting] = useState(false);

	const handleDownloadBackup = async () => {
		setBackingUp(true);
		try {
			const res = await fetch("/api/workspaces/backup");
			if (!res.ok) {
				const err = await res.json();
				throw new Error(err.error || "Failed to generate backup");
			}
			const blob = await res.blob();
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = `teamflow-backup-${new Date().toISOString().split("T")[0]}.json`;
			a.click();
			URL.revokeObjectURL(url);
			setBackupDownloaded(true);
			toast.success("Database backup downloaded!");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Failed to download backup",
			);
		} finally {
			setBackingUp(false);
		}
	};

	const handleResetAllData = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!adminPassword.trim()) {
			toast.error("Please enter your admin password.");
			return;
		}
		setResetting(true);
		try {
			const res = await fetch("/api/workspaces/reset", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ password: adminPassword }),
			});
			const data = await res.json();
			if (!res.ok) {
				throw new Error(data.error || "Failed to clear workspace data");
			}
			toast.success("All workspace data has been cleared.");
			setResetDialogOpen(false);
			setAdminPassword("");
			setBackupDownloaded(false);
			queryClient.invalidateQueries();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Failed to reset data",
			);
		} finally {
			setResetting(false);
		}
	};

	return (
		<>
			<Card className="border-destructive/30">
				<CardHeader>
					<CardTitle className="text-base flex items-center gap-2 text-destructive">
						<AlertTriangle className="h-4 w-4" />
						Database Backup & Reset
					</CardTitle>
					<CardDescription className="text-xs">
						Download a full JSON backup of your workspace or permanently clear
						all operational data (clients, tasks, projects, activities, and
						payments).
					</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
					<Button
						type="button"
						variant="outline"
						onClick={handleDownloadBackup}
						disabled={backingUp}
					>
						<Download className="mr-2 h-4 w-4" />
						{backingUp ? "Preparing Backup..." : "Backup Database"}
					</Button>

					<Button
						type="button"
						variant="destructive"
						onClick={() => {
							setBackupDownloaded(false);
							setAdminPassword("");
							setResetDialogOpen(true);
						}}
					>
						<Trash2 className="mr-2 h-4 w-4" />
						Clear All Data
					</Button>
				</CardContent>
			</Card>

			<Dialog
				open={resetDialogOpen}
				onOpenChange={(open) => {
					setResetDialogOpen(open);
					if (!open) {
						setAdminPassword("");
					}
				}}
			>
				<DialogContent className="max-w-md">
					<form onSubmit={handleResetAllData}>
						<DialogHeader>
							<DialogTitle className="flex items-center gap-2 text-destructive">
								<AlertTriangle className="h-5 w-5" />
								Clear All Workspace Data
							</DialogTitle>
							<DialogDescription>
								This will permanently delete all clients, tasks, subtasks,
								projects, activities, and payment records. Admin and member
								accounts will be preserved.
							</DialogDescription>
						</DialogHeader>

						<div className="space-y-4 py-4">
							<div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-2.5">
								<div className="flex items-center justify-between gap-2">
									<span className="text-xs font-semibold text-foreground">
										1. Backup Database Before Resetting
									</span>
									{backupDownloaded && (
										<span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
											<CheckCircle2 className="h-3.5 w-3.5" />
											Backup Saved
										</span>
									)}
								</div>
								<p className="text-[11px] text-muted-foreground">
									Recommended: Save a full backup file before clearing all data.
								</p>
								<Button
									type="button"
									variant="outline"
									size="sm"
									className="w-full"
									onClick={handleDownloadBackup}
									disabled={backingUp}
								>
									<Download className="mr-2 h-3.5 w-3.5" />
									{backingUp
										? "Downloading Backup..."
										: backupDownloaded
											? "Download Backup Again"
											: "Download Database Backup (.json)"}
								</Button>
							</div>

							<div className="space-y-1.5">
								<label
									htmlFor="reset-admin-password"
									className="text-xs font-semibold text-foreground flex items-center gap-1.5"
								>
									<KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
									2. Enter Admin Password to Confirm *
								</label>
								<Input
									id="reset-admin-password"
									type="password"
									placeholder="Enter admin password"
									value={adminPassword}
									onChange={(e) => setAdminPassword(e.target.value)}
									required
								/>
							</div>
						</div>

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => setResetDialogOpen(false)}
							>
								Cancel
							</Button>
							<Button
								type="submit"
								variant="destructive"
								disabled={resetting || !adminPassword.trim()}
							>
								<Trash2 className="mr-2 h-4 w-4" />
								{resetting ? "Clearing Data..." : "Confirm & Clear All Data"}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}
