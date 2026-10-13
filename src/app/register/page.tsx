"use client";

import { ArrowRight, Lock, Mail, User } from "lucide-react";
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

export default function RegisterPage() {
	const router = useRouter();
	const [fullName, setFullName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);

	const handleRegister = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!fullName || !email || !password) {
			toast.error("Please fill in all required fields.");
			return;
		}

		setLoading(true);
		try {
			await new Promise((resolve) => setTimeout(resolve, 600));
			toast.success("Account created successfully! Welcome to TeamFlow.");
			router.push("/dashboard");
		} catch {
			toast.error("Failed to register. Please try again.");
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
						Create your Workspace
					</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Start collaborating on tasks and payment tracking
					</p>
				</div>

				<Card className="border-border shadow-lg">
					<CardHeader className="space-y-1">
						<CardTitle className="text-lg">Sign Up</CardTitle>
						<CardDescription>
							Enter your profile details to create an account
						</CardDescription>
					</CardHeader>
					<form onSubmit={handleRegister}>
						<CardContent className="space-y-4">
							<div className="space-y-2">
								<label
									htmlFor="name"
									className="text-xs font-semibold text-foreground"
								>
									Full Name
								</label>
								<div className="relative">
									<User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
									<Input
										id="name"
										type="text"
										placeholder="Alex Rivera"
										value={fullName}
										onChange={(e) => setFullName(e.target.value)}
										className="pl-9"
										required
									/>
								</div>
							</div>

							<div className="space-y-2">
								<label
									htmlFor="email"
									className="text-xs font-semibold text-foreground"
								>
									Work Email
								</label>
								<div className="relative">
									<Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
									<Input
										id="email"
										type="email"
										placeholder="name@company.com"
										value={email}
										onChange={(e) => setEmail(e.target.value)}
										className="pl-9"
										required
									/>
								</div>
							</div>

							<div className="space-y-2">
								<label
									htmlFor="password"
									className="text-xs font-semibold text-foreground"
								>
									Password (min. 8 characters)
								</label>
								<div className="relative">
									<Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
									<Input
										id="password"
										type="password"
										placeholder="••••••••"
										value={password}
										onChange={(e) => setPassword(e.target.value)}
										className="pl-9"
										minLength={8}
										required
									/>
								</div>
							</div>
						</CardContent>

						<CardFooter className="flex flex-col space-y-4">
							<Button type="submit" className="w-full" disabled={loading}>
								{loading ? "Creating workspace..." : "Create Account"}
								<ArrowRight className="ml-2 h-4 w-4" />
							</Button>

							<p className="text-center text-xs text-muted-foreground">
								Already registered?{" "}
								<Link
									href="/login"
									className="font-semibold text-primary hover:underline"
								>
									Sign in here
								</Link>
							</p>
						</CardFooter>
					</form>
				</Card>
			</div>
		</div>
	);
}
