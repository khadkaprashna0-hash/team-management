"use client";

import { ArrowRight, User, Users } from "lucide-react";
import Link from "next/link";
import { DatabaseBackupResetSection } from "@/components/admin/database-backup-reset";
import { WorkspaceBrandingCard } from "@/components/admin/workspace-branding-card";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { useCurrentUser } from "@/lib/hooks/use-current-user";

export default function SettingsIndexPage() {
	const { isAdmin } = useCurrentUser();

	return (
		<AppShell>
			<div className="space-y-6 max-w-4xl">
				<div>
					<h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
						Settings & Setup
					</h1>
					<p className="text-sm text-muted-foreground mt-1">
						Manage your account profile, app branding, workspace configuration,
						and database controls.
					</p>
				</div>

				{/* Quick Navigation Cards */}
				<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
					<Card className="hover:border-primary/40 transition-colors">
						<CardHeader>
							<div className="flex items-center gap-2.5">
								<div className="rounded-lg bg-primary/10 p-2 text-primary">
									<User className="h-5 w-5" />
								</div>
								<div>
									<CardTitle className="text-base">Account Profile</CardTitle>
									<CardDescription className="text-xs">
										Personal information, timezone, and contact details
									</CardDescription>
								</div>
							</div>
						</CardHeader>
						<CardContent>
							<Button
								asChild
								variant="outline"
								size="sm"
								className="w-full justify-between"
							>
								<Link href="/settings/account">
									Manage Account
									<ArrowRight className="h-3.5 w-3.5" />
								</Link>
							</Button>
						</CardContent>
					</Card>

					{isAdmin && (
						<Card className="hover:border-primary/40 transition-colors">
							<CardHeader>
								<div className="flex items-center gap-2.5">
									<div className="rounded-lg bg-primary/10 p-2 text-primary">
										<Users className="h-5 w-5" />
									</div>
									<div>
										<CardTitle className="text-base">
											Team Members & Roles
										</CardTitle>
										<CardDescription className="text-xs">
											Invite members, edit member details, and manage roles
										</CardDescription>
									</div>
								</div>
							</CardHeader>
							<CardContent>
								<Button
									asChild
									variant="outline"
									size="sm"
									className="w-full justify-between"
								>
									<Link href="/members">
										Manage Team Members
										<ArrowRight className="h-3.5 w-3.5" />
									</Link>
								</Button>
							</CardContent>
						</Card>
					)}
				</div>

				{/* Admin App & Workspace Customization + Database Backup/Reset */}
				{isAdmin && (
					<div className="space-y-6">
						<WorkspaceBrandingCard />
						<DatabaseBackupResetSection />
					</div>
				)}
			</div>
		</AppShell>
	);
}
