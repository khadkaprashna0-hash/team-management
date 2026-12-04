"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Building2, ImagePlus, Save, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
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

export function WorkspaceBrandingCard() {
	const queryClient = useQueryClient();
	const { workspace } = useCurrentUser();

	const [appName, setAppName] = useState("TeamFlow");
	const [workspaceName, setWorkspaceName] = useState("TeamFlow Studio");
	const [slug, setSlug] = useState("teamflow-studio");
	const [currency, setCurrency] = useState("NPR");
	const [logoUrl, setLogoUrl] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (workspace) {
			setAppName(workspace.appName || "TeamFlow");
			setWorkspaceName(workspace.name || "TeamFlow Studio");
			setSlug(workspace.slug || "teamflow-studio");
			setCurrency(workspace.currency || "NPR");
			setLogoUrl(workspace.logoUrl || null);
		}
	}, [workspace]);

	const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;
		if (file.size > 1024 * 1024) {
			toast.error("Logo image must be under 1 MB.");
			return;
		}
		const reader = new FileReader();
		reader.onload = () => {
			if (typeof reader.result === "string") {
				setLogoUrl(reader.result);
			}
		};
		reader.readAsDataURL(file);
	};

	const handleSave = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!workspaceName.trim()) {
			toast.error("Workspace name is required.");
			return;
		}
		setSaving(true);
		try {
			const res = await fetch("/api/workspaces", {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					appName: appName.trim() || "TeamFlow",
					name: workspaceName.trim(),
					slug: slug.trim(),
					currency,
					logoUrl,
				}),
			});
			const data = await res.json();
			if (!res.ok) {
				throw new Error(data.error || "Failed to update workspace settings");
			}
			queryClient.invalidateQueries({ queryKey: ["current-user"] });
			queryClient.invalidateQueries({ queryKey: ["workspaces"] });
			toast.success("App & workspace branding updated!");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Failed to save settings",
			);
		} finally {
			setSaving(false);
		}
	};

	return (
		<Card>
			<form onSubmit={handleSave}>
				<CardHeader>
					<CardTitle className="text-base flex items-center gap-2">
						<Building2 className="h-4 w-4 text-primary" />
						App & Workspace Branding
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					{/* Logo Upload */}
					<div className="space-y-2">
						<label
							htmlFor="ws-logo"
							className="text-xs font-semibold text-foreground block"
						>
							App / Workspace Logo
						</label>
						<div className="flex flex-wrap items-center gap-4">
							<div className="flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-muted/30 overflow-hidden shrink-0">
								{logoUrl ? (
									<img
										src={logoUrl}
										alt="Workspace logo"
										className="h-full w-full object-cover"
									/>
								) : (
									<span className="text-sm font-bold text-primary">
										{(appName || "TF").slice(0, 2).toUpperCase()}
									</span>
								)}
							</div>
							<div className="flex flex-wrap items-center gap-2">
								<label
									htmlFor="ws-logo"
									className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent transition-colors"
								>
									<ImagePlus className="h-3.5 w-3.5 text-primary" />
									Upload Logo
								</label>
								<input
									id="ws-logo"
									type="file"
									accept="image/*"
									onChange={handleLogoChange}
									className="hidden"
								/>
								{logoUrl && (
									<Button
										type="button"
										variant="ghost"
										size="sm"
										className="text-xs text-destructive hover:text-destructive"
										onClick={() => setLogoUrl(null)}
									>
										<Trash2 className="mr-1 h-3.5 w-3.5" />
										Remove
									</Button>
								)}
							</div>
						</div>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div className="space-y-1.5">
							<label
								htmlFor="app-name"
								className="text-xs font-semibold text-foreground"
							>
								App Name *
							</label>
							<Input
								id="app-name"
								value={appName}
								onChange={(e) => setAppName(e.target.value)}
								placeholder="e.g. TeamFlow"
								required
							/>
						</div>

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
								placeholder="e.g. TeamFlow Studio"
								required
							/>
						</div>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
						</div>
					</div>
				</CardContent>
				<CardFooter className="flex justify-end">
					<Button type="submit" disabled={saving}>
						<Save className="mr-2 h-4 w-4" />
						{saving ? "Saving..." : "Save Branding & Settings"}
					</Button>
				</CardFooter>
			</form>
		</Card>
	);
}
