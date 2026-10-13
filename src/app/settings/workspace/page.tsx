"use client";

import { AlertTriangle, ArrowLeft, Building2, Save } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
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
import { useCurrentUser } from "@/lib/hooks/use-current-user";

export default function WorkspaceSettingsPage() {
	const { isMember } = useCurrentUser();
	const [workspaceName, setWorkspaceName] = useState("TeamFlow Studio");
	const [slug, setSlug] = useState("teamflow-studio");
	const [currency, setCurrency] = useState("NPR");
	const [saving, setSaving] = useState(false);

	const handleSave = (e: React.FormEvent) => {
		e.preventDefault();
		setSaving(true);
		setTimeout(() => {
			setSaving(false);
			toast.success("Workspace parameters updated successfully!");
		}, 400);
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
						Configure workspace identity, base accounting currency, and URL
						slug.
					</p>
				</div>

				<Card>
					<form onSubmit={handleSave}>
						<CardHeader>
							<CardTitle className="text-base flex items-center gap-2">
								<Building2 className="h-4 w-4 text-primary" />
								Workspace Identity
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="space-y-1.5">
								<label
									htmlFor="ws-name"
									className="text-xs font-semibold text-foreground"
								>
									Workspace Name *
								</label>
								<Input
									id="ws-name"
									value={workspaceName}
									onChange={(e) => setWorkspaceName(e.target.value)}
									required
								/>
							</div>

							<div className="space-y-1.5">
								<label
									htmlFor="ws-slug"
									className="text-xs font-semibold text-foreground"
								>
									Workspace Slug (URL namespace) *
								</label>
								<Input
									id="ws-slug"
									value={slug}
									onChange={(e) => setSlug(e.target.value)}
									required
								/>
							</div>

							<div className="space-y-1.5">
								<label
									htmlFor="ws-currency"
									className="text-xs font-semibold text-foreground"
								>
									Base Accounting Currency *
								</label>
								<Select value={currency} onValueChange={setCurrency}>
									<SelectTrigger id="ws-currency">
										<SelectValue placeholder="Select Currency" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="NPR">
											NPR — Nepalese Rupee (Rs.)
										</SelectItem>
										<SelectItem value="USD">USD — US Dollar ($)</SelectItem>
										<SelectItem value="EUR">EUR — Euro (€)</SelectItem>
										<SelectItem value="GBP">GBP — British Pound (£)</SelectItem>
									</SelectContent>
								</Select>
								<p className="text-[11px] text-muted-foreground">
									All task milestone obligations default to this workspace
									currency without arbitrary conversions.
								</p>
							</div>
						</CardContent>
						<CardFooter className="flex justify-end">
							<Button type="submit" disabled={saving}>
								<Save className="mr-2 h-4 w-4" />
								{saving ? "Saving..." : "Save Workspace Settings"}
							</Button>
						</CardFooter>
					</form>
				</Card>
			</div>
		</AppShell>
	);
}
