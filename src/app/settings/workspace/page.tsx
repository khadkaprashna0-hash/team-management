"use client";

import { AlertTriangle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { DatabaseBackupResetSection } from "@/components/admin/database-backup-reset";
import { WorkspaceBrandingCard } from "@/components/admin/workspace-branding-card";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCurrentUser } from "@/lib/hooks/use-current-user";

export default function WorkspaceSettingsPage() {
	const { isMember } = useCurrentUser();

	if (isMember) {
		return (
			<AppShell>
				<Card className="border-destructive/30 bg-destructive/5 p-12 text-center max-w-xl mx-auto my-12">
					<AlertTriangle className="mx-auto h-10 w-10 text-destructive" />
					<h3 className="mt-4 text-xl font-bold text-foreground">
						Access Restricted
					</h3>
					<p className="text-sm text-muted-foreground mt-2">
						Workspace administration and organization parameters are restricted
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
			<div className="space-y-6 max-w-2xl">
				<div>
					<Link
						href="/settings"
						className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground"
					>
						<ArrowLeft className="mr-1 h-3.5 w-3.5" />
						Back to Settings
					</Link>
					<h1 className="text-2xl font-bold tracking-tight text-foreground mt-2">
						Workspace Settings
					</h1>
					<p className="text-xs text-muted-foreground">
						Configure app name, workspace name, logo, base currency, and
						database backup/reset.
					</p>
				</div>

				<WorkspaceBrandingCard />

				<DatabaseBackupResetSection />
			</div>
		</AppShell>
	);
}
