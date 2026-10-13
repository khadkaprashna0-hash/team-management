"use client";

import { ArrowLeft, Save } from "lucide-react";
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

export default function AccountSettingsPage() {
	const [fullName, setFullName] = useState("Alex Rivera");
	const [email, _setEmail] = useState("alex@teamflow.io");
	const [jobTitle, setJobTitle] = useState("Founder & Product Lead");
	const [timezone, setTimezone] = useState("Asia/Kathmandu");
	const [saving, setSaving] = useState(false);

	const handleSave = (e: React.FormEvent) => {
		e.preventDefault();
		setSaving(true);
		setTimeout(() => {
			setSaving(false);
			toast.success("Profile preferences saved successfully!");
		}, 400);
	};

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
						Account Profile
					</h1>
					<p className="text-xs text-muted-foreground">
						Update your identity, contact information, and local timezone.
					</p>
				</div>

				<Card>
					<form onSubmit={handleSave}>
						<CardHeader>
							<CardTitle className="text-base">Personal Details</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="space-y-1.5">
								<label
									htmlFor="acc-name"
									className="text-xs font-semibold text-foreground"
								>
									Full Name
								</label>
								<Input
									id="acc-name"
									value={fullName}
									onChange={(e) => setFullName(e.target.value)}
									required
								/>
							</div>

							<div className="space-y-1.5">
								<label
									htmlFor="acc-email"
									className="text-xs font-semibold text-foreground"
								>
									Email Address
								</label>
								<Input
									id="acc-email"
									type="email"
									value={email}
									disabled
									className="bg-muted/40 cursor-not-allowed"
								/>
								<p className="text-[11px] text-muted-foreground">
									Email address is linked to your authentication account.
								</p>
							</div>

							<div className="space-y-1.5">
								<label
									htmlFor="acc-job"
									className="text-xs font-semibold text-foreground"
								>
									Job Title
								</label>
								<Input
									id="acc-job"
									value={jobTitle}
									onChange={(e) => setJobTitle(e.target.value)}
								/>
							</div>

							<div className="space-y-1.5">
								<label
									htmlFor="acc-tz"
									className="text-xs font-semibold text-foreground"
								>
									Preferred Timezone
								</label>
								<Input
									id="acc-tz"
									value={timezone}
									onChange={(e) => setTimezone(e.target.value)}
								/>
							</div>
						</CardContent>
						<CardFooter className="flex justify-end">
							<Button type="submit" disabled={saving}>
								<Save className="mr-2 h-4 w-4" />
								{saving ? "Saving..." : "Save Changes"}
							</Button>
						</CardFooter>
					</form>
				</Card>
			</div>
		</AppShell>
	);
}
