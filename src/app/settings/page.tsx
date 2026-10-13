"use client";

import { Globe, User } from "lucide-react";
import Link from "next/link";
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
						Settings & Configuration
					</h1>
					<p className="text-sm text-muted-foreground mt-1">
						Manage account preferences and system parameters.
					</p>
				</div>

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
							<Button asChild variant="outline" size="sm" className="w-full">
								<Link href="/settings/account">Manage Account</Link>
							</Button>
						</CardContent>
					</Card>

					{isAdmin && (
						<Card className="hover:border-primary/40 transition-colors">
							<CardHeader>
								<div className="flex items-center gap-2.5">
									<div className="rounded-lg bg-primary/10 p-2 text-primary">
										<Globe className="h-5 w-5" />
									</div>
									<div>
										<CardTitle className="text-base">
											Workspace Details
										</CardTitle>
										<CardDescription className="text-xs">
											Workspace name, slug, default currency, and members
										</CardDescription>
									</div>
								</div>
							</CardHeader>
							<CardContent>
								<Button asChild variant="outline" size="sm" className="w-full">
									<Link href="/settings/workspace">Workspace Settings</Link>
								</Button>
							</CardContent>
						</Card>
					)}
				</div>
			</div>
		</AppShell>
	);
}
