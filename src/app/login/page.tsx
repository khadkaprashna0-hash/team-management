"use client";

import { ArrowRight, CheckCircle2, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function LoginPage() {
	const router = useRouter();
	const [email, setEmail] = useState("master@taxcare.com.np");
	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);

	const handleLogin = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!email || !password) {
			toast.error("Please provide both email and password.");
			return;
		}

		setLoading(true);
		try {
			const normalizedEmail = email.trim().toLowerCase();
			if (normalizedEmail === "master@taxcare.com.np") {
				if (password !== "cmwte4so77@") {
					toast.error("Invalid master admin password.");
					return;
				}
				await fetch("/api/auth/switch", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ userId: "usr-admin" }),
				});
				toast.success("Welcome back, Master Admin!");
				router.push("/dashboard");
				return;
			}

			await new Promise((resolve) => setTimeout(resolve, 400));
			toast.success("Signed in successfully!");
			router.push("/dashboard");
		} catch {
			toast.error("Failed to authenticate. Please check your credentials.");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-12">
			<div className="w-full max-w-md space-y-6">
				<div className="flex flex-col items-center text-center">
					<div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-xl shadow-md">
						TF
					</div>
					<h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
						Sign in to TeamFlow
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Manage tasks, team handovers, and payment obligations
					</p>
				</div>

				<Card className="border-border shadow-lg">
					<CardHeader className="space-y-1">
						<CardTitle className="text-lg">Account Login</CardTitle>
						<CardDescription>
							Enter your credentials below or use the seeded demo profile
						</CardDescription>
					</CardHeader>
					<form onSubmit={handleLogin}>
						<CardContent className="space-y-4">
							<div className="space-y-2">
								<label
									htmlFor="email"
									className="text-xs font-semibold text-foreground"
								>
									Email Address
								</label>
								<div className="relative">
									<Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
									<Input
										id="email"
										type="email"
										placeholder="master@taxcare.com.np"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										className="pl-9"
										required
									/>
								</div>
							</div>

							<div className="space-y-2">
								<div className="flex items-center justify-between">
									<label
										htmlFor="password"
										className="text-xs font-semibold text-foreground"
									>
										Password
									</label>
									<Link
										href="/forgot-password"
										className="text-xs font-medium text-primary hover:underline"
									>
										Forgot password?
									</Link>
								</div>
								<div className="relative">
									<Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
									<Input
										id="password"
										type="password"
										value={password}
										onChange={(e) => setPassword(e.target.value)}
										className="pl-9"
										required
									/>
								</div>
							</div>

							{/* Master admin credential helper */}
							<div className="rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
								<div className="flex items-center gap-1.5 font-medium text-foreground mb-1">
									<CheckCircle2 className="h-3.5 w-3.5 text-primary" />
									<span>Master Admin Account</span>
								</div>
								<p>master@taxcare.com.np (Workspace Owner)</p>
							</div>
						</CardContent>

						<CardFooter className="flex flex-col space-y-4">
							<Button type="submit" className="w-full" disabled={loading}>
								{loading ? "Authenticating..." : "Sign in to Dashboard"}
								<ArrowRight className="ml-2 h-4 w-4" />
							</Button>

							<p className="text-center text-xs text-muted-foreground">
								Don't have an account?{" "}
								<Link
									href="/register"
									className="font-semibold text-primary hover:underline"
								>
									Create workspace account
								</Link>
							</p>
						</CardFooter>
					</form>
				</Card>
			</div>
		</div>
	);
}
